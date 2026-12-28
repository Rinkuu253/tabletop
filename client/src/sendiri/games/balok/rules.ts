export const N = 8;
/** Bentuk balok: daftar [kolom, baris]. `w`: seberapa sering keluar */
const S = (rows: string, w: number) => ({
  cells: rows
    .split("/")
    .flatMap((r, y) =>
      [...r].flatMap((c, x) => (c === "#" ? [[x, y] as [number, number]] : [])),
    ),
  w,
});
export const SHAPES = [
  S("#", 3),
  S("##", 5),
  S("#/#", 5),
  S("###", 7),
  S("#/#/#", 7),
  S("####", 6),
  S("#/#/#/#", 6),
  S("#####", 3),
  S("#/#/#/#/#", 3),
  S("##/##", 9),
  S("###/###/###", 4),
  S("###/###", 5),
  S("##/##/##", 5),
  S("##/#.", 5),
  S("##/.#", 5),
  S("#./##", 5),
  S(".#/##", 5),
  S("###/#..", 3),
  S("###/..#", 3),
  S("#../###", 3),
  S("..#/###", 3),
  S("#./#./##", 3),
  S(".#/.#/##", 3),
  S("##/#./#.", 3),
  S("##/.#/.#", 3),
  S("###/#../#..", 2),
  S("###/..#/..#", 2),
  S("#../#../###", 2),
  S("..#/..#/###", 2),
  S("###/.#.", 3),
  S(".#./###", 3),
  S("#./##/#.", 3),
  S(".#/##/.#", 3),
  S("##./.##", 2),
  S(".##/##.", 2),
  S("#./##/.#", 2),
  S(".#/##/#.", 2),
];
export interface Piece {
  s: number;
  c: number;
}
/** grid: 0 kosong, 1 sampai 6 warna */
export interface Run {
  grid: number[];
  tray: (Piece | null)[];
  score: number;
  combo: number;
  dry: number;
}
export const COLORS = 6;

export const size = (s: number) =>
  [
    Math.max(...SHAPES[s].cells.map((c) => c[0])) + 1,
    Math.max(...SHAPES[s].cells.map((c) => c[1])) + 1,
  ] as const;
export const fits = (grid: number[], s: number, x: number, y: number) =>
  SHAPES[s].cells.every(
    ([a, b]) =>
      x + a >= 0 &&
      x + a < N &&
      y + b >= 0 &&
      y + b < N &&
      !grid[(y + b) * N + x + a],
  );
export function spots(grid: number[], s: number) {
  const out: [number, number][] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) if (fits(grid, s, x, y)) out.push([x, y]);
  return out;
}
/** Taruh balok lalu hapus baris dan kolom yang penuh. `gone`: petak yang hilang */
export function put(grid: number[], p: Piece, x: number, y: number) {
  const next = [...grid];
  for (const [a, b] of SHAPES[p.s].cells) next[(y + b) * N + x + a] = p.c;
  const gone = new Set<number>();
  let lines = 0;
  for (let i = 0; i < N; i++) {
    const row = Array.from({ length: N }, (_, j) => i * N + j),
      col = Array.from({ length: N }, (_, j) => j * N + i);
    for (const l of [row, col])
      if (l.every((k) => next[k])) {
        lines++;
        l.forEach((k) => gone.add(k));
      }
  }
  return {
    full: next,
    grid: next.map((v, k) => (gone.has(k) ? 0 : v)),
    gone: [...gone],
    lines,
  };
}

/** Ketiga balok bisa ditaruh semua dengan urutan yang pas. `budget` membatasi pencariannya */
export function solvable(
  grid: number[],
  pieces: Piece[],
  budget = { n: 1500 },
): boolean {
  if (!pieces.length) return true;
  return pieces.some((p, i) => {
    const rest = pieces.filter((_, j) => j !== i);
    return spots(grid, p.s).some(
      ([x, y]) =>
        budget.n-- > 0 && solvable(put(grid, p, x, y).grid, rest, budget),
    );
  });
}
function draw(score: number, rand: () => number): Piece {
  // Makin tinggi skornya, balok kecil makin jarang
  const w = SHAPES.map((s) =>
    s.cells.length <= 3 ? s.w * Math.max(0.45, 1.3 - score / 5000) : s.w,
  );
  let r = rand() * w.reduce((a, b) => a + b, 0);
  const s = w.findIndex((x) => (r -= x) < 0);
  return { s: s < 0 ? 0 : s, c: 1 + Math.floor(rand() * COLORS) };
}
/** Tiga balok baru. Diusahakan selalu ada urutan yang memuat ketiganya, jadi kalahnya karena susunan sendiri */
export function deal(
  grid: number[],
  score: number,
  rand = Math.random,
): Piece[] {
  for (let t = 0; t < 40; t++) {
    const three = [0, 1, 2].map(() => draw(score, rand));
    if (solvable(grid, three)) return three;
  }
  const one = SHAPES.findIndex((_, s) => spots(grid, s).length);
  return [{ s: Math.max(0, one), c: 1 }, draw(score, rand), draw(score, rand)];
}
export const fresh = (rand = Math.random): Run => {
  const grid = Array<number>(N * N).fill(0);
  return { grid, tray: deal(grid, 0, rand), score: 0, combo: 0, dry: 0 };
};
export const stuck = (r: Run) =>
  r.tray.every((p) => !p || !spots(r.grid, p.s).length);

/** Poin: 1 tiap petak yang ditaruh, dan 10, 30, 60, 100, ... untuk 1, 2, 3, 4 garis sekaligus, dikali kombo.
 *  Kombo naik tiap kali ada garis hilang, dan putus setelah tiga balok berturut-turut tanpa garis. */
export function play(
  r: Run,
  i: number,
  x: number,
  y: number,
  rand = Math.random,
) {
  const p = r.tray[i]!;
  const res = put(r.grid, p, x, y);
  const combo = res.lines ? r.combo + 1 : r.dry >= 2 ? 0 : r.combo,
    dry = res.lines ? 0 : r.dry + 1;
  const clean = res.lines > 0 && res.grid.every((v) => !v);
  const gain =
    SHAPES[p.s].cells.length +
    res.lines * (res.lines + 1) * 5 * Math.max(1, combo) +
    (clean ? 200 : 0);
  const left = r.tray.map((q, j) => (j === i ? null : q)),
    score = r.score + gain;
  const run: Run = {
    grid: res.grid,
    tray: left.some(Boolean) ? left : deal(res.grid, score, rand),
    score,
    combo,
    dry,
  };
  return { run, ...res, gain, clean };
}
export const okRun = (r: Run) =>
  Array.isArray(r?.grid) &&
  r.grid.length === N * N &&
  r.grid.every((v) => v >= 0 && v <= COLORS) &&
  r.tray?.length === 3 &&
  r.tray.every((p) => !p || (!!SHAPES[p.s] && p.c >= 1 && p.c <= COLORS)) &&
  r.tray.some(Boolean) &&
  typeof r.score === "number";
