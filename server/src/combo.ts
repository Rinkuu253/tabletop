// Kombinasi kartu capsa. Pure dan tanpa import runtime, karena client juga memakainya
// untuk memberi tahu apakah pilihan pemain sah. Keputusan akhir tetap di server.
import type { ComboType, PCard } from "./protocol.js";

export interface Combo {
  type: ComboType;
  cards: PCard[];
  /** Dibandingkan dari kiri ke kanan */ score: number[];
}

const FIVE: ComboType[] = [
  "straight",
  "flush",
  "fullhouse",
  "four",
  "straightflush",
];
export const power = (c: PCard) => c.rank * 4 + c.suit;
const same = (cs: PCard[]) => cs.every((c) => c.rank === cs[0].rank);

export function evaluate(input: PCard[]): Combo | null {
  const cards = [...input].sort((a, b) => power(a) - power(b));
  const n = cards.length;
  const top = cards[n - 1];
  if (n === 1) return { type: "single", cards, score: [power(top)] };
  if (n === 2)
    return same(cards) ? { type: "pair", cards, score: [power(top)] } : null;
  if (n === 3)
    return same(cards) ? { type: "triple", cards, score: [top.rank] } : null;
  if (n !== 5) return null;

  // Kartu 2 tidak boleh masuk straight, jadi straight tertinggi adalah 10-J-Q-K-A
  const straight =
    top.rank <= 14 &&
    cards.every((c, i) => !i || c.rank === cards[i - 1].rank + 1);
  const flush = cards.every((c) => c.suit === top.suit);
  if (straight && flush)
    return { type: "straightflush", cards, score: [power(top)] };
  if (same(cards.slice(0, 4)) || same(cards.slice(1)))
    return { type: "four", cards, score: [cards[2].rank] };
  if (
    (same(cards.slice(0, 3)) && same(cards.slice(3))) ||
    (same(cards.slice(0, 2)) && same(cards.slice(2)))
  )
    return { type: "fullhouse", cards, score: [cards[2].rank] };
  if (flush)
    return {
      type: "flush",
      cards,
      score: [...cards.map((c) => c.rank).reverse(), top.suit],
    };
  if (straight) return { type: "straight", cards, score: [power(top)] };
  return null;
}

function compare(a: Combo, b: Combo): number {
  const t = FIVE.indexOf(a.type) - FIVE.indexOf(b.type);
  if (t) return t;
  for (let i = 0; i < a.score.length; i++)
    if (a.score[i] !== b.score[i]) return a.score[i] - b.score[i];
  return 0;
}

/** Jumlah kartunya harus sama, dan lebih kuat. */
export const beats = (a: Combo, b: Combo) =>
  a.cards.length === b.cards.length && compare(a, b) > 0;

/** Semua kombinasi sah dari satu tangan, dari yang paling sedikit kartunya lalu paling lemah. */
export function legalPlays(
  hand: PCard[],
  current: Combo | null,
  must: string | null,
): Combo[] {
  const sizes = current ? [current.cards.length] : [1, 2, 3, 5];
  const out: Combo[] = [];
  const pick: PCard[] = [];
  const walk = (from: number, left: number) => {
    if (!left) {
      if (must && !pick.some((c) => c.id === must)) return;
      const combo = evaluate(pick);
      if (combo && (!current || beats(combo, current))) out.push(combo);
      return;
    }
    for (let i = from; i <= hand.length - left; i++) {
      pick.push(hand[i]);
      walk(i + 1, left - 1);
      pick.pop();
    }
  };
  for (const n of sizes) if (n <= hand.length) walk(0, n);
  return out.sort((a, b) => a.cards.length - b.cards.length || compare(a, b));
}
