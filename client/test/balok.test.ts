import { expect, test } from "vitest";
import { rng } from "../src/sendiri/save";
import {
  deal,
  fresh,
  N,
  play,
  put,
  SHAPES,
  solvable,
  spots,
  stuck,
  type Run,
} from "../src/sendiri/games/balok/rules";

const bar4 = SHAPES.findIndex(
    (s) => s.cells.length === 4 && s.cells.every((c) => c[1] === 0),
  ),
  dot = 0;
test("baris dan kolom penuh hilang bersamaan", () => {
  const g = Array<number>(64).fill(0);
  for (let i = 1; i < N; i++) {
    g[i] = 1;
    g[i * N] = 1;
  }
  const r = put(g, { s: dot, c: 2 }, 0, 0);
  expect(r.lines).toBe(2);
  expect(r.gone).toHaveLength(15);
  expect(r.grid.every((v) => !v)).toBe(true);
});
test("poin, kombo, dan papan bersih", () => {
  const g = Array<number>(64).fill(0);
  for (let i = 4; i < 8; i++) g[i] = 1;
  const r = play(
    {
      grid: g,
      tray: [{ s: bar4, c: 1 }, { s: dot, c: 1 }, null],
      score: 0,
      combo: 1,
      dry: 0,
    },
    0,
    0,
    0,
  );
  expect(r.gain).toBe(4 + 10 * 2 + 200);
  expect(r.run.combo).toBe(2);
  let x: Run = {
    ...r.run,
    tray: [
      { s: dot, c: 1 },
      { s: dot, c: 1 },
      { s: dot, c: 1 },
    ],
  };
  x = play(x, 0, 0, 0).run;
  x = play(x, 1, 2, 0).run;
  expect(x.combo).toBe(2);
  x = play(x, 2, 4, 0).run;
  expect(x.combo).toBe(0);
});
test("pembagian balok memuat ketiganya, dan permainan acak selalu berakhir wajar", () => {
  for (let seed = 1; seed <= 12; seed++) {
    const rand = rng(seed);
    let r = fresh(rand),
      n = 0;
    while (!stuck(r) && n++ < 3000) {
      const can = r.tray.flatMap((p, i) =>
          p ? spots(r.grid, p.s).map((s) => [i, ...s]) : [],
        ),
        [i, x, y] = can[Math.floor(rand() * can.length)];
      r = play(r, i, x, y, rand).run;
    }
    expect(stuck(r)).toBe(true);
    expect(r.grid.filter(Boolean).length).toBeGreaterThan(8);
  }
  expect(
    solvable(
      Array<number>(64).fill(0),
      deal(Array<number>(64).fill(0), 0, rng(5)),
    ),
  ).toBe(true);
});
