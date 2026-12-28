// Cangkulan: ikuti lambang yang keluar; yang tidak punya harus mencangkul (mengambil dari tumpukan) sampai dapat.
import { deck52 } from "./capsa.js";
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { CangkulView, GameEvent, PCard, Suit } from "./protocol.js";

/** As tertinggi, 2 terendah; di deck52 kartu 2 ditulis 15 */
const num = (c: PCard) => (c.rank === 15 ? 2 : c.rank);
const SUITS = ["wajik", "keriting", "hati", "sekop"];
/** Setelah tumpukan habis kartu cuma berputar, jadi putarannya dibatasi */
const LATE = 24;

export class Cangkul implements Game {
  seq = 0;
  winner: string | null = null;
  players: { id: string; hand: PCard[] }[];
  deck: PCard[];
  /** Kartu di meja; p kosong = kartu pembuka dari tumpukan */
  trick: { p: string; card: PCard }[];
  cur: number;
  /** Putaran selesai, kartunya dibiarkan terlihat sebentar */
  private closing = false;
  private fresh: string[] = [];
  private late = 0;
  readonly clockMs = 25_000;
  readonly pauseMs = 1500;

  constructor(
    ids: string[],
    first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 5, "Cangkulan untuk 2-5 pemain");
    this.deck = shuffle(deck52(), rng);
    this.players = ids.map((id) => ({ id, hand: this.deck.splice(0, 7) }));
    this.trick = [{ p: "", card: this.deck.pop()! }];
    this.cur = first % ids.length;
  }
  get turn() {
    return this.winner || this.closing ? "" : this.players[this.cur].id;
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }
  get suit(): Suit | null {
    return this.trick[0]?.card.suit ?? null;
  }
  /** Yang harus dilakukan pemain di giliran ini */
  get must(): "play" | "draw" | "take" {
    const { hand } = this.players[this.cur];
    if (this.suit === null || hand.some((c) => c.suit === this.suit))
      return "play";
    return this.deck.length ? "draw" : "take";
  }
  private playable() {
    return this.players[this.cur].hand.filter(
      (c) => this.suit === null || c.suit === this.suit,
    );
  }
  private best() {
    return this.trick
      .filter((x) => x.p)
      .reduce((a, b) => (num(b.card) > num(a.card) ? b : a));
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    const me = this.players[this.cur],
      must = this.must;
    if (must === "draw") {
      need(m?.t === "draw", `Tidak punya ${SUITS[this.suit!]}, cangkul dulu`);
      this.fresh = [];
      let hit = false;
      while (this.deck.length && !hit) {
        const c = this.deck.pop()!;
        me.hand.push(c);
        this.fresh.push(c.id);
        hit = c.suit === this.suit;
      }
      this.seq++;
      return [
        say(
          `{p} cangkul ${this.fresh.length} kartu${hit ? "" : ", tumpukan habis"}`,
          id,
        ),
      ];
    }
    if (must === "take") {
      need(m?.t === "take", "Ambil kartu di meja");
      me.hand.push(...this.trick.map((x) => x.card));
      this.fresh = this.trick.map((x) => x.card.id);
      const n = this.trick.length;
      this.trick = [];
      this.seq++;
      this.next();
      return [say(`{p} ambil ${n} kartu di meja`, id), ...this.tired()];
    }
    need(m?.t === "play", "Pilih satu kartu");
    const c = me.hand.find((x) => x.id === m.id);
    need(c, "Kartu itu tidak ada di tanganmu");
    need(
      this.suit === null || c.suit === this.suit,
      `Harus ${SUITS[this.suit!]}`,
    );
    me.hand = me.hand.filter((x) => x !== c);
    this.trick.push({ p: id, card: c });
    this.fresh = [];
    this.seq++;
    const ev: GameEvent[] = [{ t: "toss", p: id, card: c }];
    if (!me.hand.length) {
      this.winner = id;
      return [...ev, { t: "win", p: id }];
    }
    if (this.trick.filter((x) => x.p).length === this.players.length)
      this.closing = true;
    else this.next();
    return ev;
  }
  private next() {
    this.cur = (this.cur + 1) % this.players.length;
  }
  /** Kartu berputar terus tanpa ada yang habis: yang paling sedikit menang */
  private tired(): GameEvent[] {
    if (this.deck.length || ++this.late < LATE) return [];
    const low = this.players.reduce((a, b) =>
      b.hand.length < a.hand.length ? b : a,
    );
    this.winner = low.id;
    return [
      say(
        `Terlalu lama. {p} menang dengan sisa ${low.hand.length} kartu`,
        low.id,
      ),
      { t: "win", p: low.id },
    ];
  }
  step(): GameEvent[] {
    const { p } = this.best();
    this.closing = false;
    this.seq++;
    this.trick = [];
    this.cur = this.players.findIndex((x) => x.id === p);
    return [say("{p} paling tinggi, bebas main", p), ...this.tired()];
  }

  timeout(id: string) {
    const must = this.must;
    return this.act(
      id,
      must === "play"
        ? {
            t: "play",
            id: this.playable().reduce((a, b) => (num(b) < num(a) ? b : a)).id,
          }
        : { t: must },
    );
  }
  blur(id: string, rng: Rng) {
    const foes = this.players.filter((p) => p.id !== id),
      pool = shuffle([...this.deck, ...foes.flatMap((p) => p.hand)], rng);
    for (const p of foes) p.hand = pool.splice(0, p.hand.length);
    this.deck = pool;
  }
  bot(id: string, level: BotLevel = "sedang") {
    if (this.must !== "play") return this.timeout(id);
    if (slips(level, this.rng, 0.7))
      return this.act(id, {
        t: "play",
        id: pickAny(this.playable(), this.rng).id,
      });
    if (level === "sulit")
      return this.act(
        id,
        ponder(
          this,
          id,
          this.playable().map((c) => ({ t: "play", id: c.id })),
          this.rng,
          { steps: 6000 },
        ),
      );
    const { hand } = this.players[this.cur],
      ok = this.playable();
    const count = (c: PCard) => hand.filter((x) => x.suit === c.suit).length;
    // Membuka: lambang yang paling banyak dipegang supaya giliran berikutnya aman. Mengikuti: yang tinggi, biar pegang kendali.
    const value = (c: PCard) =>
      (this.suit === null ? count(c) * 5 : 0) + num(c) + this.rng() * 4;
    return this.act(id, {
      t: "play",
      id: ok.map((c) => ({ c, v: value(c) })).sort((a, b) => b.v - a.v)[0].c.id,
    });
  }
  seat(id: string) {
    const n = this.players.find((p) => p.id === id)?.hand.length ?? 0;
    return { cards: n, called: false, score: `sisa ${n}` };
  }
  view(id: string): Omit<CangkulView, "remainingMs" | "totalMs"> {
    const hand = this.players.find((p) => p.id === id)?.hand ?? [],
      mine = this.turn === id;
    return {
      kind: "cangkul",
      turn: this.turn,
      winner: this.winner,
      deck: this.deck.length,
      trick: this.trick,
      suit: this.suit,
      top: this.closing ? this.best().p : null,
      hand: [...hand].sort((a, b) => a.suit - b.suit || num(a) - num(b)),
      must: mine ? this.must : null,
      playable:
        mine && this.must === "play" ? this.playable().map((c) => c.id) : [],
      fresh: hand.some((c) => this.fresh.includes(c.id))
        ? this.fresh.filter((f) => hand.some((c) => c.id === f))
        : [],
    };
  }
}
