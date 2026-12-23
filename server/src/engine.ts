// Game engine murni: tidak tahu soal socket, timer, atau room.
import type { Action, Card, Color, GameEvent, Mode, Value } from "./protocol.js";

export const COLORS: Color[] = ["cabai", "kunyit", "pandan", "telang"];
export const HAND_SIZE = 7;

export interface Rules {
  /** Jumlah kartu reverse per warna */
  reversePerColor: number;
  /** +2/+4 bisa ditumpuk ke pemain berikutnya */
  stacking: boolean;
  /** +2/+4 bisa dipantulkan dengan kartu reverse */
  bounce: boolean;
  /** Ambil kartu lewat mesin: jumlahnya acak, lalu giliran selesai */
  machine: boolean;
}

export const RULES: Record<Mode, Rules> = {
  normal: { reversePerColor: 2, stacking: false, bounce: false, machine: false },
  reverse: { reversePerColor: 4, stacking: false, bounce: true, machine: false },
  attack: { reversePerColor: 2, stacking: true, bounce: false, machine: true },
};

/** Isi mesin mode attack; satu nilai diambil acak. */
export const MACHINE = [0, 0, 0, 1, 1, 1, 2, 2, 3, 5];

export interface Player { id: string; hand: Card[]; called: boolean }

export interface State {
  mode: Mode;
  players: Player[];
  deck: Card[];
  discard: Card[];
  color: Color;
  dir: 1 | -1;
  turn: number;
  /** Akumulasi hukuman yang menunggu dijawab pemain di giliran ini */
  pending: number;
  /** Kartu yang baru ditarik; hanya kartu ini yang boleh dimainkan */
  drawnId: string | null;
  /** Pemain yang lupa bilang "SATU!" */
  catchable: number | null;
  winner: number | null;
  /** Naik tiap ada langkah giliran; dipakai room untuk mengatur timer */
  seq: number;
}

export type Rng = () => number;
export class RuleError extends Error {}

const top = (s: State) => s.discard[s.discard.length - 1];
export const topCard = top;

export function shuffle<T>(xs: T[], rng: Rng): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

export function buildDeck(rules: Rules): Card[] {
  const cards: Omit<Card, "id">[] = [];
  const add = (color: Color | null, value: Value, n: number) => {
    for (let i = 0; i < n; i++) cards.push({ color, value });
  };
  for (const c of COLORS) {
    add(c, "0", 1);
    for (let v = 1; v <= 9; v++) add(c, String(v) as Value, 2);
    add(c, "skip", 2);
    add(c, "reverse", rules.reversePerColor);
    add(c, "draw2", 2);
  }
  add(null, "wild", 4);
  add(null, "wild4", 4);
  return cards.map((c, i) => ({ id: `k${i}`, ...c }));
}

export function newGame(ids: string[], mode: Mode, rng: Rng, first = 0): State {
  if (ids.length < 2) throw new RuleError("Minimal 2 pemain");
  const deck = shuffle(buildDeck(RULES[mode]), rng);
  const players = ids.map((id) => ({ id, hand: deck.splice(0, HAND_SIZE), called: false }));
  const i = deck.findIndex((c) => /^\d$/.test(c.value));
  const [start] = deck.splice(i, 1);
  return {
    mode, players, deck, discard: [start], color: start.color!, dir: 1,
    turn: first % ids.length, pending: 0, drawnId: null, catchable: null, winner: null, seq: 0,
  };
}

const at = (s: State, steps: number) => {
  const n = s.players.length;
  return (((s.turn + s.dir * steps) % n) + n) % n;
};

export function canPlay(s: State, p: number, card: Card): boolean {
  if (s.winner !== null || s.turn !== p) return false;
  if (s.drawnId && s.drawnId !== card.id) return false;
  const rules = RULES[s.mode];
  const t = top(s);
  if (s.pending > 0) {
    if (rules.stacking) {
      if (card.value === "wild4") return true;
      if (card.value === "draw2") return t.value === "draw2";
    }
    if (rules.bounce && card.value === "reverse") {
      return card.color === s.color || t.value === "reverse";
    }
    return false;
  }
  return card.color === null || card.color === s.color || card.value === t.value;
}

export const canDraw = (s: State, p: number) => s.winner === null && s.turn === p && !s.drawnId;
export const canPass = (s: State, p: number) => s.winner === null && s.turn === p && !!s.drawnId;
export const canCall = (s: State, p: number) => {
  if (s.winner !== null || s.players[p].called) return false;
  const n = s.players[p].hand.length;
  return s.catchable === p || (n === 2 && s.turn === p && s.players[p].hand.some((c) => canPlay(s, p, c)));
};
export const canCatch = (s: State, p: number) =>
  s.winner === null && s.catchable !== null && s.catchable !== p;

function give(s: State, p: number, n: number, rng: Rng): Card[] {
  const got: Card[] = [];
  while (got.length < n) {
    if (!s.deck.length) {
      if (s.discard.length <= 1) break; // semua kartu ada di tangan pemain
      const keep = s.discard.pop()!;
      s.deck = shuffle(s.discard, rng);
      s.discard = [keep];
    }
    got.push(s.deck.pop()!);
  }
  if (got.length) {
    s.players[p].hand.push(...got);
    s.players[p].called = false;
    if (s.catchable === p) s.catchable = null;
  }
  return got;
}

/** Mengembalikan state baru; state lama tidak diubah. Langkah ilegal melempar RuleError. */
export function apply(prev: State, p: number, a: Action, rng: Rng): { state: State; events: GameEvent[] } {
  if (prev.winner !== null) throw new RuleError("Ronde sudah selesai");
  const s = structuredClone(prev);
  const me = s.players[p];
  const events: GameEvent[] = [];
  const rules = RULES[s.mode];

  if (a.t === "call") {
    if (!canCall(s, p)) throw new RuleError("Belum bisa bilang SATU!");
    me.called = true;
    if (s.catchable === p) s.catchable = null;
    return { state: s, events: [{ t: "call", p: me.id }] };
  }
  if (a.t === "catch") {
    if (!canCatch(s, p)) throw new RuleError("Tidak ada yang bisa ditangkap");
    const v = s.catchable!;
    s.catchable = null;
    const n = give(s, v, 2, rng).length;
    const victim = s.players[v].id;
    return { state: s, events: [{ t: "catch", p: me.id, victim }, { t: "draw", p: victim, n, why: "hukuman" }] };
  }

  if (s.turn !== p) throw new RuleError("Belum giliran kamu");
  s.seq++;

  if (a.t === "pass") {
    if (!s.drawnId) throw new RuleError("Ambil kartu dulu");
    s.catchable = null;
    s.drawnId = null;
    s.turn = at(s, 1);
    return { state: s, events: [{ t: "pass", p: me.id }] };
  }

  if (a.t === "draw") {
    if (s.drawnId) throw new RuleError("Sudah ambil kartu");
    s.catchable = null;
    if (s.pending > 0) {
      const n = give(s, p, s.pending, rng).length;
      s.pending = 0;
      s.turn = at(s, 1);
      return { state: s, events: [{ t: "draw", p: me.id, n, why: "hukuman" }] };
    }
    if (rules.machine) {
      const n = give(s, p, MACHINE[Math.floor(rng() * MACHINE.length)], rng).length;
      s.turn = at(s, 1);
      return { state: s, events: [{ t: "draw", p: me.id, n, why: "mesin" }] };
    }
    const [card] = give(s, p, 1, rng);
    events.push({ t: "draw", p: me.id, n: card ? 1 : 0, why: "ambil" });
    if (card && canPlay(s, p, card)) s.drawnId = card.id;
    else s.turn = at(s, 1);
    return { state: s, events };
  }

  // play
  const i = me.hand.findIndex((c) => c.id === a.cardId);
  if (i < 0) throw new RuleError("Kartu itu tidak ada di tanganmu");
  const card = me.hand[i];
  if (!canPlay(s, p, card)) throw new RuleError("Kartu itu belum bisa dimainkan");
  if (card.color === null && !COLORS.includes(a.color as Color)) throw new RuleError("Pilih warna dulu");

  s.catchable = null;
  s.drawnId = null;
  me.hand.splice(i, 1);
  s.discard.push(card);
  s.color = card.color ?? a.color!;
  events.push({ t: "play", p: me.id, card, color: s.color });

  if (!me.hand.length) {
    s.winner = p;
    s.pending = 0;
    events.push({ t: "win", p: me.id });
    return { state: s, events };
  }
  if (me.hand.length === 1 && !me.called) s.catchable = p;
  if (me.hand.length > 1) me.called = false;

  switch (card.value) {
    case "skip":
      events.push({ t: "skip", p: s.players[at(s, 1)].id });
      s.turn = at(s, 2);
      break;
    case "reverse":
      s.dir = s.dir === 1 ? -1 : 1;
      if (s.pending > 0) {
        events.push({ t: "bounce", p: me.id, n: s.pending });
        s.turn = at(s, 1);
      } else {
        s.turn = s.players.length === 2 ? p : at(s, 1);
      }
      break;
    case "draw2":
    case "wild4": {
      const n = card.value === "draw2" ? 2 : 4;
      if (rules.stacking || rules.bounce) {
        s.pending += n;
        s.turn = at(s, 1);
      } else {
        const v = at(s, 1);
        const got = give(s, v, n, rng).length;
        events.push({ t: "draw", p: s.players[v].id, n: got, why: "hukuman" });
        s.turn = at(s, 2);
      }
      break;
    }
    default:
      s.turn = at(s, 1);
  }
  return { state: s, events };
}

/** Bot sederhana. Hanya melihat tangannya sendiri dan info publik. */
export function botAction(s: State, p: number, rng: Rng): Action {
  const me = s.players[p];
  const options = me.hand.filter((c) => canPlay(s, p, c));
  if (!options.length) return s.drawnId ? { t: "pass" } : { t: "draw" };

  const count = (c: Color) => me.hand.filter((x) => x.color === c).length;
  const best = [...COLORS].sort((a, b) => count(b) - count(a))[0];
  const danger = s.players[at(s, 1)].hand.length <= 2;
  const score = (c: Card) => {
    const action = !/^\d$/.test(c.value);
    let v = c.color ? 10 + count(c.color) : c.value === "wild" ? 2 : 0;
    if (action && c.color) v += danger ? 20 : 2;
    if (c.value === "wild4" && danger) v += 30;
    return v + rng();
  };
  const card = options.map((c) => ({ c, v: score(c) })).sort((a, b) => b.v - a.v)[0].c;
  return { t: "play", cardId: card.id, color: card.color ? undefined : best };
}
