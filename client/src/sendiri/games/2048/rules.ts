export type Dir = "up" | "down" | "left" | "right";
export const N = 4;
/** at: 0 kiri atas sampai 15 kanan bawah */
export interface Tile {
  id: number;
  v: number;
  at: number;
}
export interface Run {
  tiles: Tile[];
  score: number;
  seq: number;
  won: boolean;
  undo: number;
  prev: { tiles: Tile[]; score: number } | null;
}

const line = (dir: Dir, i: number) =>
  Array.from({ length: N }, (_, j) => {
    const k = dir === "left" || dir === "up" ? j : N - 1 - j;
    return dir === "left" || dir === "right" ? i * N + k : k * N + i;
  });

/** Geser semua kotak ke satu sisi. `ghosts`: kotak yang meluncur lalu melebur, hanya untuk digambar */
export function slide(tiles: Tile[], dir: Dir, seq: number) {
  const next: Tile[] = [],
    ghosts: Tile[] = [];
  let gain = 0,
    moved = false;
  for (let i = 0; i < N; i++) {
    const to = line(dir, i);
    const row = to
      .map((at) => tiles.find((t) => t.at === at))
      .filter((t) => !!t);
    for (let j = 0, k = 0; j < row.length; k++) {
      const a = row[j],
        b = row[j + 1],
        at = to[k];
      if (b && b.v === a.v) {
        ghosts.push({ ...a, at }, { ...b, at });
        next.push({ id: seq++, v: a.v * 2, at });
        gain += a.v * 2;
        moved = true;
        j += 2;
      } else {
        if (a.at !== at) moved = true;
        next.push({ ...a, at });
        j++;
      }
    }
  }
  return { tiles: next, ghosts, gain, moved, seq };
}

export function spawn(tiles: Tile[], seq: number, rand = Math.random): Tile[] {
  const free = Array.from({ length: N * N }, (_, i) => i).filter(
    (i) => !tiles.some((t) => t.at === i),
  );
  return free.length
    ? [
        ...tiles,
        {
          id: seq,
          v: rand() < 0.9 ? 2 : 4,
          at: free[Math.floor(rand() * free.length)],
        },
      ]
    : tiles;
}
export const stuck = (tiles: Tile[]) =>
  tiles.length === N * N &&
  (["left", "up"] as const).every((d) => !slide(tiles, d, 0).moved);
export function fresh(rand = Math.random): Run {
  const one = spawn([], 1, rand);
  return {
    tiles: spawn(one, 2, rand),
    score: 0,
    seq: 3,
    won: false,
    undo: 3,
    prev: null,
  };
}
export const okRun = (r: Run) =>
  Array.isArray(r?.tiles) &&
  r.tiles.length > 1 &&
  r.tiles.every((t) => t.v >= 2 && t.at >= 0 && t.at < N * N) &&
  typeof r.score === "number" &&
  typeof r.seq === "number";
