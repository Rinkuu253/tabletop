// Nonogram: angka di tiap baris dan kolom menyebut panjang deretan kotak terisi.
// Soalnya diacak, lalu hanya dipakai kalau bisa diselesaikan baris demi baris tanpa menebak (jadi jawabannya pasti satu).
export const SIZES = [5, 10, 12] as const;
/** 0 kosong, 1 diisi, 2 disilang */
export interface Run {
  n: number;
  answer: string;
  marks: number[];
  ms: number;
  wrong: number;
}

export function clue(line: ArrayLike<number | string>): number[] {
  const out: number[] = [];
  let k = 0;
  for (let i = 0; i <= line.length; i++) {
    if (i < line.length && Number(line[i]) === 1) k++;
    else if (k) {
      out.push(k);
      k = 0;
    }
  }
  return out;
}
export const rowOf = (n: number, a: ArrayLike<number | string>, y: number) =>
  Array.from({ length: n }, (_, x) => Number(a[y * n + x]));
export const colOf = (n: number, a: ArrayLike<number | string>, x: number) =>
  Array.from({ length: n }, (_, y) => Number(a[y * n + x]));

/** Isi yang pasti di satu baris: -1 belum tahu, 0 kosong, 1 isi. null = tidak mungkin */
export function deduce(line: number[], runs: number[]): number[] | null {
  const n = line.length,
    can = [
      new Array<boolean>(n).fill(false),
      new Array<boolean>(n).fill(false),
    ];
  const memo = new Map<number, boolean>();
  const fit = (i: number, k: number): boolean => {
    if (i >= n) return k === runs.length;
    const key = i * 32 + k,
      seen = memo.get(key);
    if (seen !== undefined) return seen;
    let ok = false;
    if (line[i] !== 1 && fit(i + 1, k)) {
      can[0][i] = true;
      ok = true;
    }
    const len = runs[k];
    if (
      len !== undefined &&
      i + len <= n &&
      line.slice(i, i + len).every((c) => c !== 0) &&
      line[i + len] !== 1 &&
      fit(i + len + 1, k + 1)
    ) {
      for (let j = i; j < i + len; j++) can[1][j] = true;
      if (i + len < n) can[0][i + len] = true;
      ok = true;
    }
    memo.set(key, ok);
    return ok;
  };
  if (!fit(0, 0)) return null;
  return line.map((_, i) => (can[0][i] && can[1][i] ? -1 : can[1][i] ? 1 : 0));
}
/** Selesaikan hanya dengan logika per baris. Hasilnya penuh tanpa -1 kalau soalnya adil */
export function solve(n: number, rows: number[][], cols: number[][]): number[] {
  const g = new Array<number>(n * n).fill(-1);
  for (let changed = true; changed;) {
    changed = false;
    for (let k = 0; k < n * 2; k++) {
      const y = k < n,
        i = k % n,
        at = Array.from({ length: n }, (_, j) => (y ? i * n + j : j * n + i));
      const next = deduce(
        at.map((p) => g[p]),
        y ? rows[i] : cols[i],
      );
      if (!next) return g;
      next.forEach((v, j) => {
        if (v >= 0 && g[at[j]] < 0) {
          g[at[j]] = v;
          changed = true;
        }
      });
    }
  }
  return g;
}
export function puzzle(n: number, rnd: () => number = Math.random): string {
  for (;;) {
    const a = Array.from({ length: n * n }, () => (rnd() < 0.58 ? 1 : 0));
    const ix = [...Array(n).keys()];
    if (
      solve(
        n,
        ix.map((y) => clue(rowOf(n, a, y))),
        ix.map((x) => clue(colOf(n, a, x))),
      ).every((v) => v >= 0)
    )
      return a.join("");
  }
}
export const fresh = (n: number): Run => ({
  n,
  answer: puzzle(n),
  marks: new Array(n * n).fill(0),
  ms: 0,
  wrong: 0,
});
export const done = (r: Run) =>
  [...r.answer].every((c, i) => (c === "1") === (r.marks[i] === 1));
export const same = (a: number[], b: number[]) =>
  a.length === b.length && a.every((x, i) => x === b[i]);
export const okRun = (r: Run) =>
  SIZES.includes(r?.n as 5) &&
  typeof r.answer === "string" &&
  r.answer.length === r.n * r.n &&
  Array.isArray(r.marks) &&
  r.marks.length === r.n * r.n &&
  Number.isFinite(r.ms) &&
  Number.isFinite(r.wrong);
