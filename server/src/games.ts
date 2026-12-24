// Daftar game. Menambah game baru = satu class yang memenuhi kontrak Game (game.ts),
// satu baris di GAMES, dan satu layar di client.
import { Bola } from "./bola.js";
import { Blackjack } from "./blackjack.js";
import { Cangkul } from "./cangkul.js";
import { applyCapsa, capsaBot, capsaTimeout, newCapsa, type CapsaState } from "./capsa.js";
import { Congklak } from "./congklak.js";
import { RuleError, type Game, type Rng } from "./game.js";
import { Gaple } from "./gaple.js";
import { Holdem } from "./holdem.js";
import { LENGTHS, THEMES, type Length, type ThemeId } from "./juragan-data.js";
import { Juragan } from "./juragan.js";
import { Ludo } from "./ludo.js";
import { Mahjong } from "./mahjong.js";
import { MATCH_MODES, readMode } from "./pitch.js";
import { Pool } from "./pool.js";
import type { Color, GameId, Mode, XoxMode } from "./protocol.js";
import { Remi } from "./remi.js";
import {
  apply, botAction, canCall, canCatch, canDraw, canPass, canPlay, newGame, topCard, type State,
} from "./satu.js";
import { Ular } from "./ular.js";
import { Xox } from "./xox.js";

interface Entry {
  /** Pilihan pertama jadi bawaan */
  modes: string[];
  /** Sebutan pemain yang ditunjuk dadu pembuka; kosong = aturan gamenya sendiri yang menentukan */
  opener?: string;
  /** Untuk game yang kartunya sendiri menunjuk siapa yang mulai: alasannya */
  why?: string;
  /** first = kursi yang ditunjuk dadu */
  create(ids: string[], mode: string, first: number, rng: Rng): Game;
}
export const GAMES: Record<GameId, Entry> = {
  satu: { modes: ["normal", "reverse", "attack"], opener: "jalan duluan", create: (ids, mode, first, rng) => new Satu(newGame(ids, mode as Mode, rng, first), rng) },
  capsa: { modes: [], why: "Pemegang kartu terkecil jalan duluan", create: (ids, _m, _r, rng) => new Capsa(newCapsa(ids, rng)) },
  blackjack: { modes: [], create: (ids, _m, _r, rng) => new Blackjack(ids, rng) },
  juragan: { modes: Object.keys(THEMES).flatMap((t) => LENGTHS.map((l) => `${t}-${l}`)), opener: "jalan duluan", create: (ids, mode, first, rng) => new Juragan(ids, mode.split("-")[0] as ThemeId, first, rng, mode.split("-")[1] as Length) },
  mahjong: { modes: [], opener: "jadi bandar", create: (ids, _m, first, rng) => new Mahjong(ids, first, rng) },
  gaple: { modes: [], why: "Pemegang balak tertinggi jalan duluan", create: (ids, _m, _r, rng) => new Gaple(ids, rng) },
  remi: { modes: [], opener: "jalan duluan", create: (ids, _m, first, rng) => new Remi(ids, first, rng) },
  cangkul: { modes: [], opener: "jalan duluan", create: (ids, _m, first, rng) => new Cangkul(ids, first, rng) },
  poker: { modes: [], opener: "jadi dealer", create: (ids, _m, first, rng) => new Holdem(ids, first + 1, rng) },
  ludo: { modes: ["cepat", "normal"], opener: "jalan duluan", create: (ids, mode, first, rng) => new Ludo(ids, mode === "normal" ? 4 : 2, first, rng) },
  congklak: { modes: [], opener: "jalan duluan", create: (ids, _m, first, rng) => new Congklak(ids, first, rng) },
  xox: { modes: ["normal", "hilang", "luas"], opener: "jalan duluan", create: (ids, mode, first, rng) => new Xox(ids, mode as XoxMode, first, rng) },
  ular: { modes: [], opener: "jalan duluan", create: (ids, _m, first, rng) => new Ular(ids, first, rng) },
  pool: { modes: ["bo1", "bo3", "bo5"], opener: "break", create: (ids, mode, first, rng) => new Pool(ids, first, rng, Number(mode.slice(2)) || 1) },
  bola: { modes: MATCH_MODES, opener: "tendang duluan", create: (ids, mode, first, rng) => new Bola(ids, readMode(mode).firstTo, first, rng, readMode(mode).bestOf) },
};

const indexOf = (players: { id: string }[], id: string) => {
  const p = players.findIndex((x) => x.id === id);
  if (p < 0) throw new RuleError("Kamu tidak ikut ronde ini");
  return p;
};

class Satu implements Game {
  readonly clockMs = 25_000;
  constructor(private s: State, private rng: Rng) {}
  get turn() { return this.s.players[this.s.turn].id; }
  get winner() { return this.s.winner === null ? null : this.s.players[this.s.winner].id; }
  get actors() { return this.winner ? [] : [this.turn]; }
  get seq() { return this.s.seq; }
  seat(id: string) {
    const p = this.s.players.find((x) => x.id === id);
    return { cards: p?.hand.length ?? 0, called: p?.called ?? false, score: `sisa ${p?.hand.length ?? 0}` };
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
    const who = botIds.filter((id) => this.s.players.some((p) => p.id === id) && canCatch(this.s, indexOf(this.s.players, id)));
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
  readonly clockMs = 40_000;
  constructor(private s: CapsaState) {}
  get turn() { return this.s.players[this.s.turn].id; }
  get winner() { return this.s.winner === null ? null : this.s.players[this.s.winner].id; }
  get actors() { return this.winner ? [] : [this.turn]; }
  get seq() { return this.s.seq; }
  seat(id: string) {
    const cards = this.s.players.find((x) => x.id === id)?.hand.length ?? 0;
    return { cards, called: false, score: `sisa ${cards}` };
  }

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
