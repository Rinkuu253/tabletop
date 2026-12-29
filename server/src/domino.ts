// Domino 28 batu untuk QiuQiu dan Ceme.
import type { Domino } from "./protocol.js";

export function deck28(): Domino[] {
  const all: Domino[] = [];
  for (let a = 0; a <= 6; a++)
    for (let b = a; b <= 6; b++) all.push({ id: `${a}-${b}`, a, b });
  return all;
}
export const pips = (ds: Domino[]) => ds.reduce((n, d) => n + d.a + d.b, 0);
export const isDouble = (d: Domino) => d.a === d.b;
/** Urutan satu batu: jumlah titik, lalu sisi terbesarnya. Tiap batu berbeda */
export const tileRank = (d: Domino) => (d.a + d.b) * 10 + Math.max(d.a, d.b);
