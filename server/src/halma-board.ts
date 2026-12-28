// Papan bintang halma, dipakai server dan client. Tiap lubang punya koordinat kubus x + y + z = 0.
export type Cube = [number, number, number];
export const HOLES: Cube[] = [];
for (let z = -8; z <= 8; z++)
  for (let x = -8; x <= 8; x++) {
    const y = -x - z;
    if (Math.min(x, y, z) >= -4 || Math.max(x, y, z) <= 4)
      HOLES.push([x, y, z]);
  }
const INDEX = new Map(HOLES.map(([x, , z], i) => [`${x},${z}`, i]));
export const holeAt = (x: number, z: number) => INDEX.get(`${x},${z}`) ?? -1;
const DIRS: Cube[] = [
  [1, -1, 0],
  [1, 0, -1],
  [0, 1, -1],
  [-1, 1, 0],
  [-1, 0, 1],
  [0, -1, 1],
];
/** Tetangga tiap lubang di 6 arah, -1 = di luar papan */
export const NEXT = HOLES.map(([x, , z]) =>
  DIRS.map(([dx, , dz]) => holeAt(x + dx, z + dz)),
);

/** Ujung keenam sudut, searah jarum jam mulai dari bawah */
export const TIPS: Cube[] = [
  [-4, -4, 8],
  [-8, 4, 4],
  [-4, 8, -4],
  [4, 4, -8],
  [8, -4, -4],
  [4, -8, 4],
];
export const away = (h: number, tip: number) =>
  Math.max(...HOLES[h].map((v, i) => Math.abs(v - TIPS[tip][i])));
export const opposite = (corner: number) => (corner + 3) % 6;
/** Lubang di sudut itu, sebanyak `men` pion (6 atau 10) dari ujungnya */
export const camp = (corner: number, men: number) => {
  const rows = men === 6 ? 3 : 4;
  return HOLES.map((_, h) => h).filter((h) => away(h, corner) < rows);
};
/** Sudut yang dipakai, menurut banyaknya pemain; berdua berhadapan, bertiga berselang */
export const CORNERS: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
  6: [0, 1, 2, 3, 4, 5],
};

/** Semua tujuan pion di `from`, beserta lubang yang diinjaknya di sepanjang jalan */
export function reach(
  taken: (h: number) => boolean,
  from: number,
): Map<number, number[]> {
  const out = new Map<number, number[]>(),
    full = (h: number) => h !== from && taken(h);
  const queue: number[][] = [[from]];
  for (const path of queue) {
    const h = path[path.length - 1];
    for (let d = 0; d < 6; d++) {
      const over = NEXT[h][d],
        land = over < 0 ? -1 : NEXT[over][d];
      if (
        land < 0 ||
        !full(over) ||
        full(land) ||
        land === from ||
        out.has(land)
      )
        continue;
      const next = [...path, land];
      out.set(land, next);
      queue.push(next);
    }
  }
  for (const n of NEXT[from]) if (n >= 0 && !full(n)) out.set(n, [from, n]);
  return out;
}
