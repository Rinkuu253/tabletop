// Cari Pasangan: balik dua kartu; kalau sama, tetap terbuka.
import { shuffle } from "../../acak";
export const FACES = [
  "🍎",
  "🍌",
  "🍇",
  "🍉",
  "🍓",
  "🥥",
  "🍍",
  "🥭",
  "🌽",
  "🥕",
  "🐟",
  "🐔",
  "🐢",
  "🦋",
  "🌺",
  "⛵",
  "🔑",
  "🎈",
];
export const SIZES = [
  [3, 4],
  [4, 5],
  [5, 6],
] as const;
export interface Run {
  size: number;
  cards: number[];
  found: number[];
  open: number[];
  tries: number;
  ms: number;
}
export function fresh(size: number, rnd: () => number = Math.random): Run {
  const [w, h] = SIZES[size],
    faces = shuffle(
      FACES.map((_, i) => i),
      rnd,
    ).slice(0, (w * h) / 2);
  return {
    size,
    cards: shuffle([...faces, ...faces], rnd),
    found: [],
    open: [],
    tries: 0,
    ms: 0,
  };
}
export function flip(r: Run, i: number): Run {
  if (r.found.includes(i) || r.open.includes(i)) return r;
  if (r.open.length !== 1) return { ...r, open: [i] };
  const a = r.open[0],
    same = r.cards[a] === r.cards[i];
  return {
    ...r,
    tries: r.tries + 1,
    open: same ? [] : [a, i],
    found: same ? [...r.found, a, i] : r.found,
  };
}
export const done = (r: Run) => r.found.length === r.cards.length;
export const okRun = (r: Run) =>
  !!SIZES[r?.size] &&
  Array.isArray(r.cards) &&
  r.cards.length === SIZES[r.size][0] * SIZES[r.size][1] &&
  r.cards.every((c) => FACES[c]) &&
  Array.isArray(r.found) &&
  Array.isArray(r.open) &&
  Number.isFinite(r.tries) &&
  Number.isFinite(r.ms);
