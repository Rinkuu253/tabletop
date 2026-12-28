// Sambung Pipa: putar tiap ubin sampai semua pipa tersambung ke sumber dan tidak ada ujung yang bocor.
// Sambungan satu ubin = bit: 1 atas, 2 kanan, 4 bawah, 8 kiri.
export const SIZES = [5, 7, 9] as const;
export interface Run {
  n: number;
  cells: number[];
  moves: number;
  ms: number;
}

export const turn = (c: number) => ((c << 1) | (c >> 3)) & 15;
const DIRS = [
  [0, -1, 1, 4],
  [1, 0, 2, 8],
  [0, 1, 4, 1],
  [-1, 0, 8, 2],
];
export const source = (n: number) => Math.floor(n / 2) * n + Math.floor(n / 2);
function neighbour(n: number, i: number, d: number) {
  const x = (i % n) + DIRS[d][0],
    y = Math.floor(i / n) + DIRS[d][1];
  return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
}

/** Petak yang kena air dari sumber */
export function wet(n: number, cells: number[]): Set<number> {
  const seen = new Set([source(n)]),
    todo = [source(n)];
  while (todo.length) {
    const i = todo.pop()!;
    for (let d = 0; d < 4; d++) {
      const j = neighbour(n, i, d);
      if (
        j >= 0 &&
        !seen.has(j) &&
        cells[i] & DIRS[d][2] &&
        cells[j] & DIRS[d][3]
      ) {
        seen.add(j);
        todo.push(j);
      }
    }
  }
  return seen;
}
export function solved(n: number, cells: number[]) {
  if (wet(n, cells).size !== n * n) return false;
  return cells.every((c, i) =>
    DIRS.every((d, k) => {
      const j = neighbour(n, i, k);
      return !(c & d[2]) || (j >= 0 && !!(cells[j] & d[3]));
    }),
  );
}

/** Pohon acak yang menyentuh semua petak: itulah jawabannya */
export function grow(n: number, rnd: () => number): number[] {
  const cells = new Array<number>(n * n).fill(0),
    seen = new Set([source(n)]),
    edge: [number, number][] = [0, 1, 2, 3].map((d) => [source(n), d]);
  while (edge.length) {
    const [i, d] = edge.splice(Math.floor(rnd() * edge.length), 1)[0],
      j = neighbour(n, i, d);
    // Tidak ada simpang empat: diputar pun bentuknya sama, jadi membosankan
    const ends = (c: number) => [1, 2, 4, 8].filter((b) => c & b).length;
    if (j < 0 || seen.has(j) || ends(cells[i]) >= 3) continue;
    cells[i] |= DIRS[d][2];
    cells[j] |= DIRS[d][3];
    seen.add(j);
    for (let k = 0; k < 4; k++) edge.push([j, k]);
  }
  // Petak yang terlewat karena dibatasi tiga cabang: ulang saja
  return seen.size === n * n ? cells : grow(n, rnd);
}
export function fresh(n: number, rnd: () => number = Math.random): Run {
  const answer = grow(n, rnd);
  let cells = answer;
  while (solved(n, cells))
    cells = answer.map((c) => {
      for (let k = Math.floor(rnd() * 4); k; k--) c = turn(c);
      return c;
    });
  return { n, cells, moves: 0, ms: 0 };
}
export const okRun = (r: Run) =>
  SIZES.includes(r?.n as 5) &&
  Array.isArray(r.cells) &&
  r.cells.length === r.n * r.n &&
  r.cells.every((c) => Number.isInteger(c) && c > 0 && c < 16) &&
  Number.isFinite(r.moves) &&
  Number.isFinite(r.ms);
