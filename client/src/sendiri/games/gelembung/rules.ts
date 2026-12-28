// Tembak Gelembung: tiga atau lebih yang sewarna pecah, yang jadi menggantung ikut jatuh. Baris baru turun tiap beberapa tembakan.
export const COLS = 8,
  R = 6.25,
  W = COLS * R * 2,
  ROW = R * 1.732,
  ROWS = 13,
  COLORS = 5,
  H = ROWS * ROW + R * 6,
  GUN = { x: W / 2, y: H - R * 1.6 };
/** 0 = kosong, 1..COLORS = warna */
export interface Run {
  grid: number[][];
  /** Baris pertama menjorok setengah gelembung atau tidak; berganti tiap baris baru turun */
  odd: number;
  now: number;
  next: number;
  shots: number;
  score: number;
}
export const shifted = (odd: number, y: number) => (y + odd) % 2 === 1;
export const centre = (odd: number, x: number, y: number): [number, number] => [
  R + x * R * 2 + (shifted(odd, y) ? R : 0),
  R + y * ROW,
];
export const width = (odd: number, y: number) =>
  shifted(odd, y) ? COLS - 1 : COLS;
export function around(odd: number, x: number, y: number): [number, number][] {
  const d = shifted(odd, y) ? 0 : -1;
  return (
    [
      [x - 1, y],
      [x + 1, y],
      [x + d, y - 1],
      [x + d + 1, y - 1],
      [x + d, y + 1],
      [x + d + 1, y + 1],
    ] as [number, number][]
  ).filter(([a, b]) => b >= 0 && b <= ROWS && a >= 0 && a < width(odd, b));
}
/** Warna yang masih ada di papan, supaya pelurunya selalu berguna */
export const present = (grid: number[][]) => [
  ...new Set(grid.flat().filter(Boolean)),
];
const pick = (grid: number[][], rnd: () => number) => {
  const c = present(grid);
  return c.length
    ? c[Math.floor(rnd() * c.length)]
    : 1 + Math.floor(rnd() * COLORS);
};
const line = (odd: number, y: number, rnd: () => number) => {
  const out: number[] = [];
  // Cenderung mengelompok: lebih banyak yang bisa dipecahkan
  for (let x = 0; x < width(odd, y); x++)
    out.push(x && rnd() < 0.4 ? out[x - 1] : 1 + Math.floor(rnd() * COLORS));
  return out;
};
export function fresh(rnd = Math.random): Run {
  const grid = Array.from({ length: ROWS + 1 }, (_, y) =>
    y < 5 ? line(0, y, rnd) : new Array<number>(width(0, y)).fill(0),
  );
  return {
    grid,
    odd: 0,
    now: pick(grid, rnd),
    next: pick(grid, rnd),
    shots: 0,
    score: 0,
  };
}
/** Tembakan sebelum baris baru turun; makin lama makin sering */
export const every = (shots: number) => Math.max(3, 7 - Math.floor(shots / 40));

/** Jalur peluru dengan sudut `a` (radian, -PI/2 = lurus ke atas): titik pantulnya, dan petak tempat ia menempel */
export function aim(
  r: Run,
  a: number,
): { path: [number, number][]; cell: [number, number] } {
  let x = GUN.x,
    y = GUN.y,
    vx = Math.cos(a);
  const vy = Math.sin(a),
    path: [number, number][] = [[x, y]],
    step = R / 5;
  for (let i = 0; i < 4000; i++) {
    x += vx * step;
    y += vy * step;
    if (x < R || x > W - R) {
      x = x < R ? 2 * R - x : 2 * (W - R) - x;
      vx = -vx;
      path.push([x, y]);
    }
    if (
      y <= R ||
      r.grid.some((row, gy) =>
        row.some((c, gx) => {
          if (!c) return false;
          const [cx, cy] = centre(r.odd, gx, gy);
          return (cx - x) ** 2 + (cy - y) ** 2 < (R * 1.75) ** 2;
        }),
      )
    )
      break;
  }
  path.push([x, y]);
  // Menempel di petak kosong terdekat yang punya pegangan
  let best: [number, number] = [0, 0],
    near = Infinity;
  r.grid.forEach((row, gy) =>
    row.forEach((c, gx) => {
      if (
        c ||
        (gy > 0 && !around(r.odd, gx, gy).some(([a2, b2]) => r.grid[b2][a2]))
      )
        return;
      const [cx, cy] = centre(r.odd, gx, gy),
        d = (cx - x) ** 2 + (cy - y) ** 2;
      if (d < near) {
        near = d;
        best = [gx, gy];
      }
    }),
  );
  return { path, cell: best };
}
function group(
  grid: number[][],
  odd: number,
  start: [number, number],
  same: (c: number) => boolean,
): [number, number][] {
  const seen = new Set([start.join()]),
    out = [start];
  for (let i = 0; i < out.length; i++)
    for (const [x, y] of around(odd, ...out[i]))
      if (grid[y][x] && same(grid[y][x]) && !seen.has(`${x},${y}`)) {
        seen.add(`${x},${y}`);
        out.push([x, y]);
      }
  return out;
}
export interface Shot {
  run: Run;
  popped: [number, number, number][];
  fell: [number, number, number][];
  over: boolean;
  clear: boolean;
}
export function shoot(r: Run, cell: [number, number], rnd = Math.random): Shot {
  const grid = r.grid.map((row) => [...row]),
    [x, y] = cell;
  grid[y][x] = r.now;
  const popped: Shot["popped"] = [],
    fell: Shot["fell"] = [];
  const same = group(grid, r.odd, cell, (c) => c === r.now);
  let score = r.score,
    shots = r.shots + 1,
    odd = r.odd;
  if (same.length >= 3) {
    for (const [a, b] of same) {
      popped.push([a, b, grid[b][a]]);
      grid[b][a] = 0;
    }
    const held = new Set<string>();
    grid[0].forEach((c, a) => {
      if (c)
        group(grid, odd, [a, 0], () => true).forEach((p) => held.add(p.join()));
    });
    grid.forEach((row, b) =>
      row.forEach((c, a) => {
        if (c && !held.has(`${a},${b}`)) {
          fell.push([a, b, c]);
          row[a] = 0;
        }
      }),
    );
    score += popped.length * 10 + fell.length * 20;
  }
  const clear = !present(grid).length;
  if (clear) score += 500;
  // Papan bersih atau sudah waktunya: baris baru dari atas
  if (clear || shots % every(shots) === 0) {
    for (let k = clear ? 4 : 1; k; k--) {
      odd = 1 - odd;
      grid.pop();
      grid.unshift(line(odd, 0, rnd));
    }
    // Panjang baris mengikuti letaknya yang baru
    grid.forEach((row, b) => {
      while (row.length < width(odd, b)) row.push(0);
      row.length = width(odd, b);
    });
  }
  const over = grid[ROWS - 1].some(Boolean) || grid[ROWS].some(Boolean);
  const colors = present(grid),
    fix = (c: number) => (colors.includes(c) ? c : pick(grid, rnd));
  return {
    run: { grid, odd, shots, score, now: fix(r.next), next: pick(grid, rnd) },
    popped,
    fell,
    over,
    clear,
  };
}
export const okRun = (r: Run) =>
  Array.isArray(r?.grid) &&
  r.grid.length === ROWS + 1 &&
  r.grid.every((row, y) => row.length === width(r.odd, y)) &&
  Number.isFinite(r.score) &&
  r.now > 0 &&
  r.next > 0;
