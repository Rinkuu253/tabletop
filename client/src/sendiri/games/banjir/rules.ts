// Banjir Warna: mulai dari pojok kiri atas, ganti warna sampai seluruh papan satu warna.
export const SIZES = [10, 14, 18] as const;
export const LIMIT: Record<number, number> = { 10: 20, 14: 28, 18: 36 };
export const COLORS = [
  "#e5533a",
  "#f2a01e",
  "#ffd34d",
  "#35b866",
  "#3d8fe0",
  "#8a55c8",
];
export interface Run {
  n: number;
  cells: number[];
  moves: number;
}
/** Petak yang sudah tersambung dengan pojok kiri atas */
export function blob(n: number, cells: number[]): number[] {
  const seen = new Set([0]),
    todo = [0];
  while (todo.length) {
    const i = todo.pop()!;
    for (const j of [
      i - n,
      i + n,
      i % n ? i - 1 : -1,
      i % n < n - 1 ? i + 1 : -1,
    ])
      if (j >= 0 && j < n * n && !seen.has(j) && cells[j] === cells[0]) {
        seen.add(j);
        todo.push(j);
      }
  }
  return [...seen];
}
export function pour(r: Run, color: number): Run {
  if (color === r.cells[0]) return r;
  const cells = r.cells.slice();
  for (const i of blob(r.n, r.cells)) cells[i] = color;
  return { ...r, cells, moves: r.moves + 1 };
}
export const won = (r: Run) => r.cells.every((c) => c === r.cells[0]);
export const fresh = (n: number, rnd: () => number = Math.random): Run => ({
  n,
  cells: Array.from({ length: n * n }, () => Math.floor(rnd() * COLORS.length)),
  moves: 0,
});
export const okRun = (r: Run) =>
  SIZES.includes(r?.n as 10) &&
  Array.isArray(r.cells) &&
  r.cells.length === r.n * r.n &&
  r.cells.every((c) => COLORS[c]) &&
  Number.isFinite(r.moves);
