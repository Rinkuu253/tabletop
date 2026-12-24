// Game engine murni: tidak tahu soal socket, timer, atau room.
import { RuleError, shuffle, type Rng } from "./game.js";
import { rulesOf, type Rules } from "./uno-rules.js";
import type { Action, Card, Color, GameEvent, Mode, Value } from "./protocol.js";

export const COLORS: Color[] = ["cabai", "kunyit", "pandan", "telang"];
export const HAND_SIZE = 7;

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
  /** +4 yang baru dilempar dan masih bisa ditantang korbannya. guilty = pelemparnya waktu itu masih punya warnanya */
  bluff: { by: number; guilty: boolean } | null;
  /** Pemain yang lupa bilang "UNO!" */
  catchable: number | null;
  winner: number | null;
  /** Naik tiap ada langkah giliran; dipakai room untuk mengatur timer */
  seq: number;
}


const top = (s: State) => s.discard[s.discard.length - 1];
export const topCard = top;

export function buildDeck(rules: Rules): Card[] {
  const cards: Omit<Card, "id">[] = [];
  const add = (color: Color | null, value: Value, n: number) => {
    for (let i = 0; i < n; i++) cards.push({ color, value });
  };
  for (const c of COLORS) {
    add(c, "0", 1);
    for (let v = 1; v <= 9; v++) add(c, String(v) as Value, 2);
    add(c, "skip", 2);
    add(c, "reverse", rules.bounce ? 4 : 2);
    add(c, "draw2", 2);
  }
  add(null, "wild", 4);
  add(null, "wild4", 4);
  return cards.map((c, i) => ({ id: `k${i}`, ...c }));
}

export function newGame(ids: string[], mode: Mode, rng: Rng, first = 0): State {
  if (ids.length < 2) throw new RuleError("Minimal 2 pemain");
  const deck = shuffle(buildDeck(rulesOf(mode)), rng);
  const players = ids.map((id) => ({ id, hand: deck.splice(0, HAND_SIZE), called: false }));
  const i = deck.findIndex((c) => /^\d$/.test(c.value));
  const [start] = deck.splice(i, 1);
  return {
    mode, players, deck, discard: [start], color: start.color!, dir: 1,
    turn: first % ids.length, pending: 0, bluff: null, drawnId: null, catchable: null, winner: null, seq: 0,
  };
}

const at = (s: State, steps: number) => {
  const n = s.players.length;
  return (((s.turn + s.dir * steps) % n) + n) % n;
};

export function canPlay(s: State, p: number, card: Card): boolean {
  if (s.winner !== null || s.turn !== p) return false;
  if (s.drawnId && s.drawnId !== card.id) return false;
  const rules = rulesOf(s.mode);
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

/** Serobot: kembar persis dengan kartu teratas, dan tidak ada hukuman yang sedang ditunggu */
export function canJump(s: State, p: number, card: Card): boolean {
  if (s.winner !== null || s.turn === p || s.pending > 0 || !rulesOf(s.mode).jump || !card.color) return false;
  const t = top(s);
  return card.color === t.color && card.value === t.value;
}
export const canDare = (s: State, p: number) => s.winner === null && s.turn === p && !!s.bluff;
export const nextTurn = (s: State) => at(s, 1);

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
  const rules = rulesOf(s.mode);

  if (a.t === "call") {
    if (!canCall(s, p)) throw new RuleError("Belum bisa bilang UNO!");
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

  const jumped = a.t === "play" && s.turn !== p && me.hand.some((c) => c.id === a.cardId && canJump(s, p, c));
  if (s.turn !== p && !jumped) throw new RuleError("Belum giliran kamu");
  s.seq++;
  if (jumped) { s.turn = p; s.drawnId = null; events.push({ t: "jump", p: me.id }); }

  if (a.t === "dare") {
    if (!s.bluff) throw new RuleError("Tidak ada +4 yang bisa ditantang");
    const { by, guilty } = s.bluff, n = s.pending;
    s.bluff = null; s.pending = 0; s.catchable = null;
    events.push({ t: "dare", p: me.id, q: s.players[by].id, ok: guilty });
    // Terbukti: pelemparnya yang menanggung, dan giliranmu tetap jalan. Salah tuduh: tanggung semuanya plus 2.
    const v = guilty ? by : p, got = give(s, v, guilty ? n : n + 2, rng).length;
    events.push({ t: "draw", p: s.players[v].id, n: got, why: "hukuman" });
    if (!guilty) s.turn = at(s, 1);
    return { state: s, events };
  }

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
      s.pending = 0; s.bluff = null;
      s.turn = at(s, 1);
      return { state: s, events: [{ t: "draw", p: me.id, n, why: "hukuman" }] };
    }
    if (rules.machine) {
      const n = give(s, p, MACHINE[Math.floor(rng() * MACHINE.length)], rng).length;
      s.turn = at(s, 1);
      return { state: s, events: [{ t: "draw", p: me.id, n, why: "mesin" }] };
    }
    let [card] = give(s, p, 1, rng), n = card ? 1 : 0;
    while (rules.dig && card && !canPlay(s, p, card)) { [card] = give(s, p, 1, rng); if (card) n++; }
    events.push({ t: "draw", p: me.id, n, why: "ambil" });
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

  const seven = rules.swap && card.value === "7" && me.hand.length > 1;
  const target = seven ? (s.players.length === 2 ? 1 - p : s.players.findIndex((x) => x.id === a.target)) : -1;
  if (seven && (target < 0 || target === p)) throw new RuleError("Pilih lawan tukar tangan");

  // Yang dihitung warna sebelum +4 ini, dan hanya kalau +4 itu bukan balasan tumpukan
  const guilty = me.hand.some((c) => c.id !== card.id && c.color === s.color), fresh = s.pending === 0;
  s.catchable = null;
  s.drawnId = null;
  s.bluff = null;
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

  if (rules.swap && (seven || card.value === "0")) {
    const hands = s.players.map((x) => x.hand), len = hands.length;
    if (seven) {
      [me.hand, s.players[target].hand] = [s.players[target].hand, me.hand];
      events.push({ t: "swap", p: me.id, q: s.players[target].id });
    } else {
      const from = (k: number) => (((k - s.dir) % len) + len) % len;
      s.players.forEach((x, k) => { x.hand = hands[from(k)]; });
      events.push({ t: "shift", p: me.id, moves: s.players.map((x, k) => [s.players[from(k)].id, x.id]) });
    }
    // Dapat satu kartu karena tukar tangan bukan kelalaian, jadi tidak bisa ditangkap
    s.catchable = null;
    for (const x of s.players) x.called = x.hand.length === 1;
  }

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
      const dare = card.value === "wild4" && rules.dare && fresh;
      if (rules.stacking || rules.bounce || dare) {
        s.pending += n;
        if (dare) s.bluff = { by: p, guilty };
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
  // Makin banyak kartu di tangannya, makin mungkin dia masih punya warnanya
  if (canDare(s, p) && rng() < (s.players[s.bluff!.by].hand.length >= 5 ? 0.4 : 0.15)) return { t: "dare" };
  if (!options.length) return s.drawnId ? { t: "pass" } : { t: "draw" };

  const count = (c: Color) => me.hand.filter((x) => x.color === c).length;
  const best = [...COLORS].sort((a, b) => count(b) - count(a))[0];
  const danger = s.players[at(s, 1)].hand.length <= 2;
  const score = (c: Card) => {
    const action = !/^\d$/.test(c.value);
    let v = c.color ? 10 + count(c.color) : c.value === "wild" ? 2 : 0;
    if (action && c.color) v += danger ? 20 : 2;
    if (c.value === "wild4" && danger) v += 30;
    // Kartu 7 berharga kalau ada lawan yang tangannya lebih sedikit, dan merugikan kalau tangan kita sudah paling sedikit
    if (rulesOf(s.mode).swap && c.value === "7") v += (me.hand.length - 1 - fewest(s, p).hand.length) * 6;
    return v + rng();
  };
  const card = options.map((c) => ({ c, v: score(c) })).sort((a, b) => b.v - a.v)[0].c;
  return { t: "play", cardId: card.id, color: card.color ? undefined : best, target: fewest(s, p).id };
}
const fewest = (s: State, p: number) => s.players.filter((_, i) => i !== p).reduce((a, b) => (b.hand.length < a.hand.length ? b : a));
