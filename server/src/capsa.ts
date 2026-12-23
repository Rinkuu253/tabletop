// Capsa banting (Big Two). Pure, sama seperti satu.ts.
import { RuleError, shuffle, type Rng } from "./game.js";
import { beats, evaluate, legalPlays, power, type Combo } from "./combo.js";
import type { CapsaAction, GameEvent, PCard, Suit } from "./protocol.js";

export const HAND = 13;

export interface CapsaState {
  players: { id: string; hand: PCard[] }[];
  turn: number;
  /** Kombinasi yang harus dikalahkan; null = meja bebas */
  current: Combo | null;
  /** Kombinasi terakhir untuk ditampilkan */
  last: { by: number; combo: Combo } | null;
  /** Sudah lewat, tidak bisa main lagi sampai meja bebas */
  passed: number[];
  must: string | null;
  winner: number | null;
  seq: number;
}

export const deck52 = (): PCard[] =>
  Array.from({ length: 52 }, (_, i) => {
    const rank = 3 + Math.floor(i / 4), suit = (i % 4) as Suit;
    return { id: `${rank}-${suit}`, rank, suit };
  });

export function newCapsa(ids: string[], rng: Rng): CapsaState {
  if (ids.length < 2) throw new RuleError("Minimal 2 pemain");
  if (ids.length > 4) throw new RuleError("Capsa maksimal 4 pemain");
  const deck = shuffle(deck52(), rng);
  const players = ids.map((id) => ({ id, hand: deck.splice(0, HAND).sort((a, b) => power(a) - power(b)) }));
  // Pemegang kartu terendah yang terbagi (3 wajik kalau berempat) membuka
  const turn = players.reduce((m, p, i) => (power(p.hand[0]) < power(players[m].hand[0]) ? i : m), 0);
  return { players, turn, current: null, last: null, passed: [], must: players[turn].hand[0].id, winner: null, seq: 0 };
}

function advance(s: CapsaState, events: GameEvent[]) {
  const n = s.players.length;
  const owner = s.last!.by;
  if (s.passed.length >= n - 1) {
    s.passed = [];
    s.current = null;
    s.turn = owner;
    events.push({ t: "lead", p: s.players[owner].id });
    return;
  }
  do s.turn = (s.turn + 1) % n; while (s.passed.includes(s.turn));
}

export function applyCapsa(prev: CapsaState, p: number, a: CapsaAction): { state: CapsaState; events: GameEvent[] } {
  if (prev.winner !== null) throw new RuleError("Ronde sudah selesai");
  if (prev.turn !== p) throw new RuleError("Belum giliran kamu");
  const s = structuredClone(prev);
  const me = s.players[p];
  const events: GameEvent[] = [];

  if (a.t === "pass") {
    if (!s.current) throw new RuleError("Meja bebas, kamu harus main");
    s.passed.push(p);
    events.push({ t: "pass", p: me.id });
  } else {
    const ids = new Set(a.cards);
    const cards = me.hand.filter((c) => ids.has(c.id));
    if (!cards.length || cards.length !== a.cards.length) throw new RuleError("Kartu itu tidak ada di tanganmu");
    const combo = evaluate(cards);
    if (!combo) throw new RuleError("Itu bukan kombinasi capsa");
    if (s.must && !ids.has(s.must)) throw new RuleError("Langkah pertama harus pakai kartu terendahmu");
    if (s.current && combo.cards.length !== s.current.cards.length) throw new RuleError(`Harus ${s.current.cards.length} kartu`);
    if (s.current && !beats(combo, s.current)) throw new RuleError("Kurang tinggi");
    me.hand = me.hand.filter((c) => !ids.has(c.id));
    s.current = combo;
    s.last = { by: p, combo };
    s.must = null;
    events.push({ t: "combo", p: me.id, cards: combo.cards, type: combo.type });
    if (!me.hand.length) {
      s.winner = p;
      s.seq++;
      events.push({ t: "win", p: me.id });
      return { state: s, events };
    }
  }
  s.seq++;
  advance(s, events);
  return { state: s, events };
}

/** Kehabisan waktu: lewat kalau boleh, kalau tidak buka dengan kartu terendah. */
export const capsaTimeout = (s: CapsaState): CapsaAction =>
  s.current ? { t: "pass" } : { t: "play", cards: [s.players[s.turn].hand[0].id] };

/** Bot: pilih langkah yang membuat sisa tangannya paling cepat habis. Tidak mengintip tangan lawan. */
export function capsaBot(s: CapsaState, p: number): CapsaAction {
  const hand = s.players[p].hand;
  const plays = legalPlays(hand, s.current, s.must);
  if (!plays.length) return { t: "pass" };

  const fives = hand.length >= 5 ? legalPlays(hand, null, null).filter((c) => c.cards.length === 5) : [];
  const without = (cs: PCard[], out: PCard[]) => cs.filter((c) => !out.includes(c));
  const groups = (cs: PCard[]) => new Set(cs.map((c) => c.rank)).size;
  const turnsLeft = (cs: PCard[]) => {
    let best = groups(cs);
    for (const f of fives) if (f.cards.every((c) => cs.includes(c))) best = Math.min(best, 1 + groups(without(cs, f.cards)));
    return best;
  };

  const now = turnsLeft(hand);
  const others = s.players.filter((_, i) => i !== p && !s.passed.includes(i)).map((x) => x.hand.length);
  const danger = Math.min(...others) <= 3;
  const oneLeft = others.includes(1);
  const rated = plays.map((c) => {
    const rest = without(hand, c.cards);
    if (!rest.length) return { c, v: -1000 };
    let v = (turnsLeft(rest) - now) * 10;
    // Kartu tinggi disimpan untuk merebut meja, kecuali keadaan genting
    v += c.cards.reduce((x, k) => x + (k.rank === 15 ? 5 : k.rank === 14 ? 2 : 0), 0) * (danger ? 0.3 : 1);
    v += c.cards.reduce((x, k) => x + k.rank, 0) / c.cards.length / 10;
    if (!s.current) v -= c.cards.length;
    if (oneLeft && c.cards.length === 1) v += (60 - power(c.cards[0])) * 0.5; // jangan beri jalan ke yang sisa satu
    return { c, v };
  }).sort((a, b) => a.v - b.v);

  if (s.current && !danger && rated[0].v > 6) return { t: "pass" };
  return { t: "play", cards: rated[0].c.cards.map((c) => c.id) };
}
