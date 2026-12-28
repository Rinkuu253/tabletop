// Gaple: domino 28 batu, 7 per orang, tanpa ambil batu. Yang tidak punya otomatis lewat.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { Domino, GameEvent, GapleView } from "./protocol.js";

interface Player {
  id: string;
  hand: Domino[];
  /** Angka yang pasti tidak dia punya, ketahuan waktu dia lewat */ lack: number[];
}
const pips = (ds: Domino[]) => ds.reduce((n, d) => n + d.a + d.b, 0);

export class Gaple implements Game {
  seq = 0;
  winner: string | null = null;
  cur = 0;
  players: Player[];
  /** Kiri ke kanan, sudah diputar: b sebuah batu = a batu berikutnya */
  chain: Domino[] = [];
  /** Batu pertama ronde wajib ini */
  private must: string | null;
  private skipped: string[] = [];
  private blocked = false;
  readonly clockMs = 25_000;

  constructor(
    ids: string[],
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 4, "Gaple untuk 2-4 pemain");
    const all: Domino[] = [];
    for (let a = 0; a <= 6; a++)
      for (let b = a; b <= 6; b++) all.push({ id: `${a}-${b}`, a, b });
    shuffle(all, rng);
    this.players = ids.map((id) => ({
      id,
      hand: all.splice(0, 7).sort((x, y) => x.a - y.a || x.b - y.b),
      lack: [],
    }));
    // Balak tertinggi jalan duluan; kalau tidak ada balak, batu terberat
    const rank = (d: Domino) => (d.a === d.b ? 100 : 0) + d.a + d.b;
    let best = -1,
      id = "";
    this.players.forEach((p, i) =>
      p.hand.forEach((d) => {
        if (rank(d) > best) {
          best = rank(d);
          id = d.id;
          this.cur = i;
        }
      }),
    );
    this.must = id;
  }

  get turn() {
    return this.players[this.cur].id;
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }
  private sides(d: Domino): ("l" | "r")[] {
    if (!this.chain.length) return d.id === this.must ? ["r"] : [];
    const l = this.chain[0].a,
      r = this.chain[this.chain.length - 1].b;
    const out: ("l" | "r")[] = [];
    if (d.a === l || d.b === l) out.push("l");
    if (d.a === r || d.b === r) out.push("r");
    return out;
  }

  act(id: string, m: any): GameEvent[] {
    need(!this.winner, "Ronde sudah selesai");
    need(id === this.turn, "Belum giliran kamu");
    const me = this.players[this.cur];
    const d = me.hand.find((x) => x.id === m?.id);
    need(m?.t === "play" && d, "Batu itu tidak ada di tanganmu");
    const sides = this.sides(d);
    need(
      sides.length,
      this.chain.length
        ? "Batu itu tidak cocok"
        : "Mulai dengan batu tertinggi",
    );
    const side = sides.length === 1 ? sides[0] : m.side;
    need(sides.includes(side), "Pilih ujung kiri atau kanan");
    me.hand = me.hand.filter((x) => x !== d);
    const flip = { id: d.id, a: d.b, b: d.a };
    if (!this.chain.length) this.chain = [d];
    else if (side === "l")
      this.chain.unshift(d.b === this.chain[0].a ? d : flip);
    else
      this.chain.push(d.a === this.chain[this.chain.length - 1].b ? d : flip);
    this.must = null;
    this.skipped = [];
    this.seq++;
    const ev: GameEvent[] = [say(`{p} main ${d.a}-${d.b}`, id)];
    if (!me.hand.length) {
      this.winner = id;
      return [...ev, { t: "win", p: id }];
    }
    for (let i = 0; i < this.players.length; i++) {
      this.cur = (this.cur + 1) % this.players.length;
      const p = this.players[this.cur];
      if (p.hand.some((x) => this.sides(x).length)) return ev;
      p.lack.push(this.chain[0].a, this.chain[this.chain.length - 1].b);
      this.skipped.push(p.id);
      ev.push(say("{p} tidak punya, lewat", p.id));
    }
    // Buntu: titik paling sedikit menang
    const low = this.players.reduce((a, b) =>
      pips(b.hand) < pips(a.hand) ? b : a,
    );
    this.blocked = true;
    this.winner = low.id;
    return [
      ...ev,
      say(`Buntu! {p} paling ringan, ${pips(low.hand)} titik`, low.id),
      { t: "win", p: low.id },
    ];
  }

  private choose(rate: (d: Domino) => number) {
    const me = this.players[this.cur];
    const opts = me.hand.flatMap((d) =>
      this.sides(d).map((side) => ({ id: d.id, side, v: rate(d) })),
    );
    return opts.sort((a, b) => b.v - a.v)[0];
  }
  timeout(id: string) {
    return this.act(id, { t: "play", ...this.choose((d) => -d.a - d.b) });
  }
  /** Buang yang berat dan balak dulu, sambil menyisakan angka yang masih banyak temannya */
  bot(id: string, level: BotLevel = "sedang") {
    const { hand } = this.players[this.cur],
      all = hand.flatMap((d) =>
        this.sides(d).map((side) => ({ t: "play", id: d.id, side })),
      );
    if (slips(level, this.rng, 0.6))
      return this.act(id, pickAny(all, this.rng));
    if (level === "sulit")
      return this.act(id, ponder(this, id, all, this.rng, { steps: 4500 }));
    return this.act(id, { t: "play", ...this.choose(this.habit(hand)) });
  }
  private habit(hand: Domino[]) {
    const mates = (n: number) =>
      hand.filter((d) => d.a === n || d.b === n).length;
    return (d: Domino) =>
      d.a + d.b + (d.a === d.b ? 6 : 0) + (mates(d.a) + mates(d.b)) * 1.5;
  }
  /** Tangan lawan ditebak dari batu yang belum kelihatan, tanpa angka yang ketahuan tidak mereka punya */
  blur(id: string, rng: Rng) {
    const seen = new Set(
        [...this.chain, ...this.players.find((p) => p.id === id)!.hand].map(
          (d) => d.id,
        ),
      ),
      rest: Domino[] = [];
    for (let a = 0; a <= 6; a++)
      for (let b = a; b <= 6; b++)
        if (!seen.has(`${a}-${b}`)) rest.push({ id: `${a}-${b}`, a, b });
    const foes = this.players.filter((p) => p.id !== id),
      want = foes.map((p) => p.hand.length);
    for (let tries = 0; ; tries++) {
      const hands: Domino[][] = foes.map(() => []),
        can = (d: Domino) =>
          foes.flatMap((p, i) =>
            hands[i].length < want[i] &&
            (tries > 30 || (!p.lack.includes(d.a) && !p.lack.includes(d.b)))
              ? [i]
              : [],
          );
      // Batu yang tidak bisa dipegang siapa pun berarti tidak ikut dibagikan
      for (const d of shuffle([...rest], rng).sort(
        (x, y) => can(x).length - can(y).length,
      )) {
        const c = can(d);
        if (c.length) hands[pickAny(c, rng)].push(d);
      }
      if (hands.every((h, i) => h.length === want[i])) {
        foes.forEach((p, i) => {
          p.hand = hands[i];
        });
        return;
      }
    }
  }
  seat(id: string) {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [];
    return { cards: hand.length, called: false, score: `${pips(hand)} titik` };
  }
  view(id: string): Omit<GapleView, "remainingMs" | "totalMs"> {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [];
    const mine = this.turn === id && !this.winner;
    return {
      kind: "gaple",
      turn: this.turn,
      winner: this.winner,
      chain: this.chain,
      hand,
      skipped: this.skipped,
      blocked: this.blocked,
      sides: mine
        ? Object.fromEntries(hand.map((d) => [d.id, this.sides(d)]))
        : {},
    };
  }
}
