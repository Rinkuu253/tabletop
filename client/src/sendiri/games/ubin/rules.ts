// Geser Ubin: urutkan angka dengan menggeser ke petak kosong (0).
export const SIZES = [3, 4, 5] as const;
export interface Run {
  n: number;
  cells: number[];
  moves: number;
  ms: number;
}
export const solved = (cells: number[]) =>
  cells.every((c, i) => c === (i + 1) % cells.length);
/** Ketuk ubin di baris atau kolom yang sama dengan petak kosong: semua di antaranya ikut bergeser. null kalau tidak bisa */
export function slide(n: number, cells: number[], at: number): number[] | null {
  const hole = cells.indexOf(0),
    row = (i: number) => Math.floor(i / n);
  const d =
    row(at) === row(hole)
      ? Math.sign(at - hole)
      : at % n === hole % n
        ? Math.sign(at - hole) * n
        : 0;
  if (!d) return null;
  const next = cells.slice();
  for (let i = hole; i !== at; i += d) next[i] = next[i + d];
  next[at] = 0;
  return next;
}
/** Diacak dengan langkah sah dari posisi selesai, jadi selalu bisa diselesaikan */
export function fresh(n: number, rnd: () => number = Math.random): Run {
  let cells = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n)),
    last = -1;
  for (let k = 0; k < n * n * 25 || solved(cells); k++) {
    const hole = cells.indexOf(0);
    const near = [
      hole - n,
      hole + n,
      hole % n ? hole - 1 : -1,
      hole % n < n - 1 ? hole + 1 : -1,
    ].filter((i) => i >= 0 && i < n * n && i !== last);
    cells = slide(n, cells, near[Math.floor(rnd() * near.length)])!;
    last = hole;
  }
  return { n, cells, moves: 0, ms: 0 };
}
export const okRun = (r: Run) =>
  SIZES.includes(r?.n as 3) &&
  Array.isArray(r.cells) &&
  r.cells.length === r.n * r.n &&
  [...r.cells].sort((a, b) => a - b).every((c, i) => c === i) &&
  Number.isFinite(r.moves) &&
  Number.isFinite(r.ms);
