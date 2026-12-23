// Penghubung antara room (kursi, timer, socket) dan engine tiap game.
// Menambah game baru = satu class di sini, satu engine, satu layar di client.
import { applyCapsa, capsaBot, capsaTimeout, newCapsa, type CapsaState } from "./capsa.js";
import type { CapsaView, Color, GameEvent, GameId, Mode, SatuView } from "./protocol.js";
import {
  apply, botAction, canCall, canCatch, canDraw, canPass, canPlay, newGame, RuleError, topCard, type Rng, type State,
} from "./satu.js";

type Bare<T> = T extends unknown ? Omit<T, "remainingMs" | "totalMs"> : never;

export interface Game {
  readonly turn: string;
  readonly winner: string | null;
  /** Naik tiap langkah giliran; room memakainya untuk mengatur ulang timer */
  readonly seq: number;
  has(id: string): boolean;
  seat(id: string): { cards: number; called: boolean };
  view(id: string): Bare<SatuView> | Bare<CapsaView>;
  /** Pesan mentah dari client. Melempar RuleError kalau tidak sah. */
  act(id: string, msg: any): GameEvent[];
  /** Pemain di giliran ini kehabisan waktu */
  timeout(): GameEvent[];
  /** Bot memainkan satu langkah untuk pemain di giliran ini */
  bot(): GameEvent[];
  /** Kesempatan bot bereaksi di luar giliran */
  react?(botIds: string[]): (() => GameEvent[]) | null;
}

export const GAMES: Record<GameId, { maxSeats: number; turnMs: number; create(ids: string[], mode: Mode, round: number, rng: Rng): Game }> = {
  satu: { maxSeats: 6, turnMs: 25_000, create: (ids, mode, round, rng) => new Satu(newGame(ids, mode, rng, round), rng) },
  capsa: { maxSeats: 4, turnMs: 40_000, create: (ids, _mode, _round, rng) => new Capsa(newCapsa(ids, rng)) },
};

const indexOf = (players: { id: string }[], id: string) => {
  const p = players.findIndex((x) => x.id === id);
  if (p < 0) throw new RuleError("Kamu tidak ikut ronde ini");
  return p;
};

class Satu implements Game {
  constructor(private s: State, private rng: Rng) {}
  get turn() { return this.s.players[this.s.turn].id; }
  get winner() { return this.s.winner === null ? null : this.s.players[this.s.winner].id; }
  get seq() { return this.s.seq; }
  has(id: string) { return this.s.players.some((p) => p.id === id); }
  seat(id: string) {
    const p = this.s.players.find((x) => x.id === id);
    return { cards: p?.hand.length ?? 0, called: p?.called ?? false };
  }

  private do(p: number, a: Parameters<typeof apply>[2]) {
    const { state, events } = apply(this.s, p, a, this.rng);
    this.s = state;
    return events;
  }

  act(id: string, m: any) {
    const p = indexOf(this.s.players, id);
    if (m?.t === "play" && typeof m.cardId === "string") return this.do(p, { t: "play", cardId: m.cardId, color: m.color as Color });
    if (["draw", "pass", "call", "catch"].includes(m?.t)) return this.do(p, { t: m.t });
    throw new RuleError("Pesan tidak dikenal");
  }
  timeout() { return this.do(this.s.turn, this.s.drawnId ? { t: "pass" } : { t: "draw" }); }
  bot() {
    const p = this.s.turn;
    const a = botAction(this.s, p, this.rng);
    const called = a.t === "play" && canCall(this.s, p) && this.rng() < 0.8 ? this.do(p, { t: "call" }) : [];
    return [...called, ...this.do(p, a)];
  }
  react(botIds: string[]) {
    const who = botIds.filter((id) => this.has(id) && canCatch(this.s, indexOf(this.s.players, id)));
    if (!who.length) return null;
    const p = indexOf(this.s.players, who[Math.floor(this.rng() * who.length)]);
    return () => (canCatch(this.s, p) && this.rng() < 0.6 ? this.do(p, { t: "catch" }) : []);
  }

  view(id: string) {
    const g = this.s;
    const p = g.players.findIndex((x) => x.id === id);
    const me = g.players[p];
    return {
      kind: "satu" as const, turn: this.turn, winner: this.winner,
      top: topCard(g), color: g.color, dir: g.dir, pending: g.pending, deck: g.deck.length,
      hand: me?.hand ?? [],
      playable: me ? me.hand.filter((c) => canPlay(g, p, c)).map((c) => c.id) : [],
      drawnId: me && g.turn === p ? g.drawnId : null,
      canDraw: !!me && canDraw(g, p), canPass: !!me && canPass(g, p),
      canCall: !!me && canCall(g, p), canCatch: !!me && canCatch(g, p),
    };
  }
}

class Capsa implements Game {
  constructor(private s: CapsaState) {}
  get turn() { return this.s.players[this.s.turn].id; }
  get winner() { return this.s.winner === null ? null : this.s.players[this.s.winner].id; }
  get seq() { return this.s.seq; }
  has(id: string) { return this.s.players.some((p) => p.id === id); }
  seat(id: string) { return { cards: this.s.players.find((x) => x.id === id)?.hand.length ?? 0, called: false }; }

  private do(p: number, a: Parameters<typeof applyCapsa>[2]) {
    const { state, events } = applyCapsa(this.s, p, a);
    this.s = state;
    return events;
  }
  act(id: string, m: any) {
    const p = indexOf(this.s.players, id);
    if (m?.t === "pass") return this.do(p, { t: "pass" });
    if (m?.t === "play" && Array.isArray(m.cards) && m.cards.length <= 5 && m.cards.every((c: unknown) => typeof c === "string"))
      return this.do(p, { t: "play", cards: m.cards });
    throw new RuleError("Pesan tidak dikenal");
  }
  timeout() { return this.do(this.s.turn, capsaTimeout(this.s)); }
  bot() { return this.do(this.s.turn, capsaBot(this.s, this.s.turn)); }

  view(id: string) {
    const g = this.s;
    const me = g.players.find((x) => x.id === id);
    return {
      kind: "capsa" as const, turn: this.turn, winner: this.winner,
      hand: me?.hand ?? [],
      table: g.last && { by: g.players[g.last.by].id, cards: g.last.combo.cards, type: g.last.combo.type },
      open: !g.current,
      passed: g.passed.map((i) => g.players[i].id),
      must: me && this.turn === id ? g.must : null,
    };
  }
}
