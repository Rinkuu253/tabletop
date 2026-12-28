// Matikan Lampu: menekan satu lampu membalik lampu itu dan tetangganya. Tiap level dibuat dari papan gelap, jadi pasti bisa.
import { rng } from "../../save";
export interface Run {
  level: number;
  cells: number[];
  moves: number;
}
export const sizeOf = (level: number) =>
  level <= 3 ? 3 : level <= 8 ? 4 : level <= 20 ? 5 : 6;
export function press(n: number, cells: number[], i: number): number[] {
  const next = cells.slice(),
    x = i % n,
    y = Math.floor(i / n);
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const a = x + dx,
      b = y + dy;
    if (a >= 0 && b >= 0 && a < n && b < n) next[b * n + a] ^= 1;
  }
  return next;
}
export const dark = (cells: number[]) => cells.every((c) => !c);
export function puzzle(level: number): Run {
  const n = sizeOf(level),
    rnd = rng(level * 7919 + 13),
    want = Math.min(n * n - 2, 2 + Math.ceil(level / 2));
  let cells = new Array<number>(n * n).fill(0);
  while (dark(cells)) {
    const picked = new Set<number>();
    while (picked.size < want) picked.add(Math.floor(rnd() * n * n));
    cells = [...picked].reduce(
      (c, i) => press(n, c, i),
      new Array<number>(n * n).fill(0),
    );
  }
  return { level, cells, moves: 0 };
}
export const okRun = (r: Run) =>
  Number.isInteger(r?.level) &&
  r.level > 0 &&
  Array.isArray(r.cells) &&
  r.cells.length === sizeOf(r.level) ** 2 &&
  Number.isFinite(r.moves);
