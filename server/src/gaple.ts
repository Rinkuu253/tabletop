// Gaple: domino 28 batu, 7 per orang, tanpa ambil batu. Yang tidak punya otomatis lewat.
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { Domino, GameEvent, GapleView } from "./protocol.js";

interface Player { id: string; hand: Domino[] }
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

  constructor(ids: string[], rng: Rng) {
    need(ids.length >= 2 && ids.length <= 4, "Gaple untuk 2-4 pemain");
    const all: Domino[] = [];
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push({ id: `${a}-${b}`, a, b });
    shuffle(all, rng);
    this.players = ids.map((id) => ({ id, hand: all.splice(0, 7).sort((x, y) => x.a - y.a || x.b - y.b) }));
    // Balak tertinggi jalan duluan; kalau tidak ada balak, batu terberat
    const rank = (d: Domino) => (d.a === d.b ? 100 : 0) + d.a + d.b;
    let best = -1, id = "";
    this.players.forEach((p, i) => p.hand.forEach((d) => { if (rank(d) > best) { best = rank(d); id = d.id; this.cur = i; } }));
    this.must = id;
  }

  get turn() { return this.players[this.cur].id; }
  get actors() { return this.winner ? [] : [this.turn]; }
  private sides(d: Domino): ("l" | "r")[] {
    if (!this.chain.length) return d.id === this.must ? ["r"] : [];
    const l = this.chain[0].a, r = this.chain[this.chain.length - 1].b;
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
    need(sides.length, this.chain.length ? "Batu itu tidak cocok" : "Mulai dengan batu tertinggi");
    const side = sides.length === 1 ? sides[0] : m.side;
    need(sides.includes(side), "Pilih ujung kiri atau kanan");
    me.hand = me.hand.filter((x) => x !== d);
    const flip = { id: d.id, a: d.b, b: d.a };
    if (!this.chain.length) this.chain = [d];
    else if (side === "l") this.chain.unshift(d.b === this.chain[0].a ? d : flip);
    else this.chain.push(d.a === this.chain[this.chain.length - 1].b ? d : flip);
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
      this.skipped.push(p.id);
      ev.push(say("{p} tidak punya, lewat", p.id));
    }
    // Buntu: titik paling sedikit menang
    const low = this.players.reduce((a, b) => (pips(b.hand) < pips(a.hand) ? b : a));
    this.blocked = true;
    this.winner = low.id;
    return [...ev, say(`Buntu! {p} paling ringan, ${pips(low.hand)} titik`, low.id), { t: "win", p: low.id }];
  }

  private choose(rate: (d: Domino) => number) {
    const me = this.players[this.cur];
    const opts = me.hand.flatMap((d) => this.sides(d).map((side) => ({ id: d.id, side, v: rate(d) })));
    return opts.sort((a, b) => b.v - a.v)[0];
  }
  timeout(id: string) { return this.act(id, { t: "play", ...this.choose((d) => -d.a - d.b) }); }
  /** Buang yang berat dan balak dulu, sambil menyisakan angka yang masih banyak temannya */
  bot(id: string) {
    const hand = this.players[this.cur].hand;
    const mates = (n: number) => hand.filter((d) => d.a === n || d.b === n).length;
    return this.act(id, { t: "play", ...this.choose((d) => d.a + d.b + (d.a === d.b ? 6 : 0) + (mates(d.a) + mates(d.b)) * 1.5) });
  }
  seat(id: string) {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [];
    return { cards: hand.length, called: false, score: `${pips(hand)} titik` };
  }
  view(id: string): Omit<GapleView, "remainingMs" | "totalMs"> {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [];
    const mine = this.turn === id && !this.winner;
    return {
      kind: "gaple", turn: this.turn, winner: this.winner, chain: this.chain, hand, skipped: this.skipped, blocked: this.blocked,
      sides: mine ? Object.fromEntries(hand.map((d) => [d.id, this.sides(d)])) : {},
    };
  }
}
