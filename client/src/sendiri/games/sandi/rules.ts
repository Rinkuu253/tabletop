// Bongkar Sandi: tebak urutan warna rahasia dari petunjuk tiap tebakan.
export const LENGTHS = [3, 4, 5] as const;
export const TRIES = 10,
  COLORS = 6;
export interface Run {
  code: number[];
  rows: number[][];
  draft: number[];
}
/** hit: warna dan tempatnya benar; near: warnanya ada tapi di tempat lain */
export function judge(
  code: number[],
  guess: number[],
): { hit: number; near: number } {
  const hit = guess.filter((g, i) => g === code[i]).length;
  let all = 0;
  for (let c = 0; c < COLORS; c++)
    all += Math.min(
      code.filter((x) => x === c).length,
      guess.filter((x) => x === c).length,
    );
  return { hit, near: all - hit };
}
export const fresh = (n: number, rnd: () => number = Math.random): Run => ({
  code: Array.from({ length: n }, () => Math.floor(rnd() * COLORS)),
  rows: [],
  draft: [],
});
export const won = (r: Run) =>
  r.rows.length > 0 &&
  judge(r.code, r.rows[r.rows.length - 1]).hit === r.code.length;
export const over = (r: Run) => won(r) || r.rows.length >= TRIES;
export function submit(r: Run): Run {
  return r.draft.length === r.code.length && !over(r)
    ? { ...r, rows: [...r.rows, r.draft], draft: [] }
    : r;
}
export const okRun = (r: Run) =>
  LENGTHS.includes(r?.code?.length as 4) &&
  Array.isArray(r.rows) &&
  r.rows.every((x) => x.length === r.code.length) &&
  Array.isArray(r.draft);
