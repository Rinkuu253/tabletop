// Papan Balik Warna: kotak n x n, -1 = kosong, 0 dan 1 = keping pemain. Dipakai server dan client.
export const DIRS = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
] as const;

export function opening(n: number): number[] {
  const cells = new Array<number>(n * n).fill(-1),
    m = n / 2;
  cells[(m - 1) * n + m - 1] = cells[m * n + m] = 1;
  cells[(m - 1) * n + m] = cells[m * n + m - 1] = 0;
  return cells;
}
/** Keping lawan yang terjepit kalau p menaruh di `at`; kosong = tidak boleh di situ */
export function flips(
  cells: ArrayLike<number>,
  n: number,
  at: number,
  p: number,
): number[] {
  const out: number[] = [];
  if (cells[at] !== -1) return out;
  const x0 = at % n,
    y0 = Math.floor(at / n);
  for (const [dx, dy] of DIRS) {
    let x = x0 + dx,
      y = y0 + dy,
      k = 0;
    while (x >= 0 && y >= 0 && x < n && y < n && cells[y * n + x] === 1 - p) {
      x += dx;
      y += dy;
      k++;
    }
    if (k && x >= 0 && y >= 0 && x < n && y < n && cells[y * n + x] === p)
      for (let i = 1; i <= k; i++) out.push((y0 + dy * i) * n + x0 + dx * i);
  }
  return out;
}
export const movesOf = (cells: ArrayLike<number>, n: number, p: number) => {
  const out: number[] = [];
  for (let at = 0; at < n * n; at++)
    if (cells[at] === -1 && flips(cells, n, at, p).length) out.push(at);
  return out;
};
