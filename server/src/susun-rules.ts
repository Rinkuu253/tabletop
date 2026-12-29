// Capsa Susun: nilai tiap baris dan hitungan poinnya. Tanpa import runtime, karena client juga memakainya.
import type { PCard } from "./protocol.js";

export const MODAL = 200;
/** Satu poin capsa sama dengan sekian chip */
export const CHIP = 5;
/** Depan 3, tengah 5, belakang 5 */
export const SIZES = [3, 5, 5];
export const ROW_NAME = ["Depan", "Tengah", "Belakang"];
export const HAND_NAME = [
  "Kartu tinggi",
  "Sepasang",
  "Dua pasang",
  "Tris",
  "Straight",
  "Flush",
  "Full house",
  "Four of a kind",
  "Straight flush",
];

/** [jenis, angka pembanding...]. Kartu 2 paling rendah, As paling tinggi; A-2-3-4-5 straight terkecil */
export function value(cards: PCard[]): number[] {
  const count = new Map<number, number>();
  for (const c of cards) count.set(c.rank, (count.get(c.rank) ?? 0) + 1);
  const groups = [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0]),
    ranks = groups.map((g) => g[0]),
    [n, m] = [groups[0][1], groups[1]?.[1] ?? 0];
  const five = cards.length === 5,
    flush = five && cards.every((c) => c.suit === cards[0].suit),
    wheel = five && ranks.length === 5 && ranks[0] === 14 && ranks[1] === 5,
    straight =
      five && ranks.length === 5 && (wheel || ranks[0] - ranks[4] === 4),
    top = wheel ? 5 : ranks[0];
  if (straight && flush) return [8, top];
  if (n === 4) return [7, ...ranks];
  if (n === 3 && m === 2) return [6, ...ranks];
  if (flush) return [5, ...ranks];
  if (straight) return [4, top];
  return [n === 3 ? 3 : n === 2 ? (m === 2 ? 2 : 1) : 0, ...ranks];
}
/** Positif kalau a lebih kuat, 0 kalau seri */
export function compare(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
}
/** Susunan sah: depan tidak lebih kuat dari tengah, tengah tidak lebih kuat dari belakang */
export function ordered(rows: PCard[][]) {
  const [a, b, c] = rows.map(value);
  return compare(a, b) <= 0 && compare(b, c) <= 0;
}
/** Poin yang didapat kalau baris ini menang */
export function worth(row: number, v: number[]) {
  if (row === 0 && v[0] === 3) return 4;
  if (row === 1) return { 6: 3, 7: 9, 8: 11 }[v[0]] ?? 1;
  if (row === 2) return { 7: 5, 8: 6 }[v[0]] ?? 1;
  return 1;
}
/** 13 angka berbeda, As sampai 2 */
export const naga = (hand: PCard[]) =>
  new Set(hand.map((c) => c.rank)).size === 13;
export const NAGA = 13;

export interface Versus {
  /** Tiap baris: poin untuk a, minus kalau b yang menang */ rows: number[];
  /** Menang di ketiga baris: poinnya dikali dua */ sweep: boolean;
  total: number;
}
/** Adu dua susunan, dari sisi a */
export function versus(a: PCard[][], b: PCard[][]): Versus {
  const dragon = [a, b].map((r) => naga(r.flat()));
  if (dragon[0] || dragon[1])
    return {
      rows: [0, 0, 0],
      sweep: false,
      total: NAGA * (Number(dragon[0]) - Number(dragon[1])),
    };
  const rows = [0, 1, 2].map((i) => {
    const x = value(a[i]),
      y = value(b[i]),
      d = compare(x, y);
    return d > 0 ? worth(i, x) : d < 0 ? -worth(i, y) : 0;
  });
  const sweep = rows.every((n) => n > 0) || rows.every((n) => n < 0),
    sum = rows.reduce((s, n) => s + n, 0);
  return { rows, sweep, total: sweep ? sum * 2 : sum };
}
