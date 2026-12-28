// Remi: 7 kartu, ambil satu buang satu. Menang kalau semua kartu masuk seri atau kembar.
import type { BotLevel } from "./bots.js";
import { deck52 } from "./capsa.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny, slips } from "./ponder.js";
import type { GameEvent, PCard, RemiView } from "./protocol.js";

/** 2-14; di engine capsa kartu 2 ditulis 15 */
const num = (c: PCard) => (c.rank === 15 ? 2 : c.rank);
export const points = (c: PCard) => (c.rank === 14 ? 11 : Math.min(10, num(c)));

/** Susunan terbaik: kelompok yang jadi, dan sisa kartu yang belum masuk mana pun. */
export function arrange(cards: PCard[]): {
  melds: PCard[][];
  rest: PCard[];
  dead: number;
} {
  const masks: number[] = [];
  const bit = (cs: PCard[]) =>
    cs.reduce((m, c) => m | (1 << cards.indexOf(c)), 0);
  for (const r of new Set(cards.map((c) => c.rank))) {
    const g = cards.filter((c) => c.rank === r);
    if (g.length >= 3) masks.push(bit(g));
    if (g.length === 4)
      for (const x of g) masks.push(bit(g.filter((c) => c !== x)));
  }
  for (let s = 0; s < 4; s++) {
    const at = new Map<number, PCard>();
    for (const c of cards)
      if (c.suit === s) {
        at.set(num(c), c);
        if (c.rank === 14) at.set(1, c);
      }
    for (let lo = 1; lo <= 12; lo++) {
      const run: PCard[] = [];
      for (let n = lo; n <= 14 && at.has(n) && run.length < 13; n++) {
        run.push(at.get(n)!);
        if (run.length >= 3) masks.push(bit(run));
      }
    }
  }
  const pts = cards.map(points);
  const sum = (mask: number) =>
    pts.reduce((n, p, i) => (mask & (1 << i) ? n : n + p), 0);
  let best = { used: 0, picks: [] as number[], dead: sum(0) };
  const go = (from: number, used: number, picks: number[]) => {
    const dead = sum(used);
    if (dead < best.dead) best = { used, picks, dead };
    for (let i = from; i < masks.length; i++)
      if (!(used & masks[i])) go(i + 1, used | masks[i], [...picks, masks[i]]);
  };
  go(0, 0, []);
  const of = (m: number) =>
    cards
      .filter((_, i) => m & (1 << i))
      .sort((a, b) => num(a) - num(b) || a.suit - b.suit);
  const melds = best.picks.map(of).map((g) => {
    // A di seri bawah (A-2-3) ditaruh di depan
    const ace = g.findIndex((c) => c.rank === 14);
    return ace > 0 && num(g[0]) === 2 && g[0].suit === g[1].suit
      ? [g[ace], ...g.filter((_, i) => i !== ace)]
      : g;
  });
  const rest = cards
    .filter((_, i) => !(best.used & (1 << i)))
    .sort((a, b) => a.suit - b.suit || num(a) - num(b));
  return { melds, rest, dead: best.dead };
}

interface Player {
  id: string;
  hand: PCard[];
}

export class Remi implements Game {
  seq = 0;
  winner: string | null = null;
  phase: "draw" | "discard" = "draw";
  players: Player[];
  deck: PCard[];
  pile: PCard[];
  /** Buangan yang dipungut tiap pemain; semua orang melihatnya */
  private grabs: { p: string; c: PCard }[] = [];
  cur: number;
  private fresh: string | null = null;
  /** Kartu yang baru dipungut dari buangan tidak boleh langsung dibuang lagi */
  private taken: string | null = null;
  readonly clockMs = 35_000;

  constructor(
    ids: string[],
    first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 4, "Remi untuk 2-4 pemain");
    this.deck = shuffle(deck52(), rng);
    this.players = ids.map((id) => ({ id, hand: this.deck.splice(0, 7) }));
    this.pile = [this.deck.pop()!];
    this.cur = first % ids.length;
  }
  get turn() {
    return this.players[this.cur].id;
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }
  private closers(hand: PCard[]) {
    if (hand.length !== 8) return [];
    return hand
      .filter(
        (c) =>
          c.id !== this.taken &&
          arrange(hand.filter((x) => x !== c)).dead === 0,
      )
      .map((c) => c.id);
  }

  act(id: string, m: any): GameEvent[] {
    need(!this.winner, "Ronde sudah selesai");
    need(id === this.turn, "Belum giliran kamu");
    const me = this.players[this.cur];
    if (this.phase === "draw") {
      need(m?.t === "draw" || m?.t === "take", "Ambil kartu dulu");
      const c = m.t === "take" ? this.pile.pop() : this.deck.pop();
      need(c, "Kartunya habis");
      me.hand.push(c);
      this.fresh = c.id;
      if (m.t === "take") this.grabs.push({ p: id, c });
      this.taken = m.t === "take" ? c.id : null;
      this.phase = "discard";
      this.seq++;
      return [
        m.t === "take"
          ? say("{p} pungut buangan", id)
          : say("{p} ambil dari tumpukan", id),
      ];
    }
    need(m?.t === "discard" || m?.t === "close", "Buang satu kartu");
    const c = me.hand.find((x) => x.id === m.id);
    need(c, "Kartu itu tidak ada di tanganmu");
    need(
      c.id !== this.taken,
      "Kartu yang baru dipungut tidak boleh langsung dibuang",
    );
    if (m.t === "close")
      need(this.closers(me.hand).includes(c.id), "Belum bisa tutup");
    me.hand = me.hand.filter((x) => x !== c);
    this.pile.push(c);
    this.fresh = this.taken = null;
    this.phase = "draw";
    this.seq++;
    if (m.t === "close") {
      this.winner = id;
      return [say("{p} TUTUP!", id), { t: "win", p: id }];
    }
    this.cur = (this.cur + 1) % this.players.length;
    if (!this.deck.length) {
      const low = this.players
        .map((p) => ({ p, d: arrange(p.hand).dead }))
        .reduce((a, b) => (b.d < a.d ? b : a));
      this.winner = low.p.id;
      return [
        say(`Tumpukan habis. {p} menang dengan sisa ${low.d}`, low.p.id),
        { t: "win", p: low.p.id },
      ];
    }
    return [{ t: "toss", p: id, card: c }];
  }

  /** Kartu terbaik untuk dibuang: sisa paling kecil, lalu yang paling tidak punya teman. */
  private best(hand: PCard[]) {
    const mates = (c: PCard) =>
      hand.filter(
        (x) =>
          x !== c &&
          (x.rank === c.rank ||
            (x.suit === c.suit && Math.abs(num(x) - num(c)) <= 2)),
      ).length;
    return hand
      .filter((c) => c.id !== this.taken)
      .map((c) => ({
        c,
        dead: arrange(hand.filter((x) => x !== c)).dead,
        v: arrange(hand.filter((x) => x !== c)).dead + mates(c) * 7,
      }))
      .sort((a, b) => a.v - b.v)[0];
  }
  timeout(id: string) {
    return this.act(
      id,
      this.phase === "draw"
        ? { t: "draw" }
        : {
            t: "discard",
            id:
              this.fresh === this.taken
                ? this.best(this.players[this.cur].hand).c.id
                : this.fresh,
          },
    );
  }
  /** Tangan 7 kartu, makin kecil makin bagus: sisa sekarang ditambah rata-rata sisa setelah satu ambilan lagi */
  private outlook(hand: PCard[], unseen: PCard[]) {
    let sum = 0;
    for (const c of unseen) {
      const all = [...hand, c];
      let low = Infinity;
      for (const x of all) {
        low = Math.min(low, arrange(all.filter((y) => y !== x)).dead);
        if (!low) break;
      }
      sum += low ? low : -18;
    }
    return arrange(hand).dead * 0.35 + sum / Math.max(1, unseen.length);
  }
  private sharp(id: string): GameEvent[] {
    const me = this.players[this.cur],
      top = this.pile[this.pile.length - 1];
    const gone = new Set(
        [
          ...me.hand,
          ...this.pile,
          ...this.grabs.filter((g) => g.p !== id).map((g) => g.c),
        ].map((c) => c.id),
      ),
      unseen = deck52().filter((c) => !gone.has(c.id));
    const drop = (hand: PCard[], not: string | null) =>
      hand
        .filter((c) => c.id !== not)
        .map((c) => ({ c, dead: arrange(hand.filter((x) => x !== c)).dead }))
        .sort((a, b) => a.dead - b.dead)
        .slice(0, 4)
        .map(({ c }) => ({
          c,
          v:
            this.outlook(
              hand.filter((x) => x !== c),
              unseen,
            ) + this.gift(c),
        }))
        .sort((a, b) => a.v - b.v)[0];
    if (this.phase === "draw") {
      if (!top) return this.act(id, { t: "draw" });
      const all = [...me.hand, top];
      if (
        all.some(
          (c) => c !== top && arrange(all.filter((x) => x !== c)).dead === 0,
        )
      )
        return this.act(id, { t: "take" });
      const now = arrange(me.hand).dead,
        best = Math.min(
          ...me.hand.map((c) => arrange(all.filter((x) => x !== c)).dead),
        );
      if (best >= now) return this.act(id, { t: "draw" });
      // Memungut cuma kalau hasilnya lebih baik dari rata-rata ambilan tumpukan
      const take = arrange(
          drop(all, top.id).c
            ? all.filter((x) => x !== drop(all, top.id).c)
            : me.hand,
        ).dead,
        blind =
          unseen.reduce((n, c) => {
            const h = [...me.hand, c];
            return (
              n +
              Math.min(...h.map((x) => arrange(h.filter((y) => y !== x)).dead))
            );
          }, 0) / unseen.length;
      return this.act(id, { t: take < blind ? "take" : "draw" });
    }
    return this.act(id, { t: "discard", id: drop(me.hand, this.taken).c.id });
  }
  /** Rugi kecil kalau buangan ini cocok dengan yang pernah dipungut pemain berikutnya */
  private gift(c: PCard) {
    const next = this.players[(this.cur + 1) % this.players.length].id;
    return this.grabs.some(
      (g) =>
        g.p === next &&
        (g.c.rank === c.rank ||
          (g.c.suit === c.suit && Math.abs(num(g.c) - num(c)) <= 2)),
    )
      ? 3
      : 0;
  }
  bot(id: string, level: BotLevel = "sedang") {
    const me = this.players[this.cur];
    if (slips(level, this.rng, 0.4) && !this.closers(me.hand).length)
      return this.act(
        id,
        this.phase === "draw"
          ? { t: "draw" }
          : {
              t: "discard",
              id: pickAny(
                me.hand.filter((c) => c.id !== this.taken),
                this.rng,
              ).id,
            },
      );
    if (
      level === "sulit" &&
      !(this.phase === "discard" && this.closers(me.hand).length)
    )
      return this.sharp(id);
    if (this.phase === "draw") {
      const top = this.pile[this.pile.length - 1];
      if (!top) return this.act(id, { t: "draw" });
      const now = arrange(me.hand),
        next = arrange([...me.hand, top]);
      return this.act(id, {
        t:
          next.melds.flat().includes(top) && next.dead < now.dead
            ? "take"
            : "draw",
      });
    }
    const close = this.closers(me.hand)[0];
    return close
      ? this.act(id, { t: "close", id: close })
      : this.act(id, { t: "discard", id: this.best(me.hand).c.id });
  }
  seat(id: string) {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [];
    return {
      cards: hand.length,
      called: false,
      score: this.winner ? `sisa ${arrange(hand).dead}` : "",
    };
  }
  view(id: string): Omit<RemiView, "remainingMs" | "totalMs"> {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [];
    const mine = this.turn === id && !this.winner;
    const a = arrange(hand);
    return {
      kind: "remi",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      deck: this.deck.length,
      top: this.pile[this.pile.length - 1] ?? null,
      melds: a.melds,
      rest: a.rest,
      dead: a.dead,
      freshId: mine ? this.fresh : null,
      takenId: mine ? this.taken : null,
      closers: mine && this.phase === "discard" ? this.closers(hand) : [],
      reveal: this.winner
        ? this.players.map((p) => {
            const x = arrange(p.hand);
            return { id: p.id, melds: x.melds, rest: x.rest };
          })
        : null,
    };
  }
}
