import { expect, test } from "vitest";
import { rng } from "../src/sendiri/save";
import {
  around,
  dig,
  fresh,
  hint,
  lay,
  LEVEL,
  mark,
  near,
  okRun,
  solvable,
  won,
  type Level,
  type Run,
} from "../src/sendiri/games/ranjau/rules";

test("petak pertama aman dan papannya selesai tanpa menebak, di semua tingkat", () => {
  for (const level of Object.keys(LEVEL) as Level[]) {
    const { w, h, mines } = LEVEL[level];
    for (let seed = 1; seed <= 25; seed++) {
      const rand = rng(seed),
        first = Math.floor(rand() * w * h),
        m = lay(level, first, rand);
      expect(new Set(m).size).toBe(mines);
      for (const k of [first, ...around(w, h)[first]])
        expect(m).not.toContain(k);
      expect(solvable(w, h, m, first)).toBe(true);
    }
  }
});
test("petunjuk saja cukup untuk menang", () => {
  let r = dig(fresh("sulit"), 77, rng(3));
  for (let i = 0; i < 200 && !won(r); i++) {
    const x = hint(r)!;
    expect(r.mines).not.toContain(x.at);
    r = dig(r, x.at);
    expect(okRun(r)).toBe(true);
  }
  expect(won(r)).toBe(true);
});
test("ketuk angka membuka sisanya, dan meledak kalau benderanya salah", () => {
  const r0: Run = {
      ...fresh("mudah"),
      mines: [0, 20, 30, 40, 50, 60, 70, 80, 85, 86, 87],
    },
    r1 = dig(r0, 1);
  expect(near(r1)[1]).toBe(1);
  expect(dig(r1, 1)).toBe(r1);
  expect(dig(mark(r1, 0), 1).boom).toBe(-1);
  expect(dig(mark(r1, 0), 1).open[9]).toBe(true);
  expect(dig(mark(r1, 9), 1).boom).toBe(0);
  expect(dig(mark(r1, 9), 9).open[9]).toBe(false);
});
