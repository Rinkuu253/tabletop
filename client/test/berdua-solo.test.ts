import { expect, test } from "vitest";
import { soal } from "../src/berdua/langsung/soal";
import * as bata from "../src/sendiri/games/bata/rules";
import * as gel from "../src/sendiri/games/gelembung/rules";
import * as nono from "../src/sendiri/games/nono/rules";
import * as pipa from "../src/sendiri/games/pipa/rules";
import { rng } from "../src/sendiri/save";

test("tantangan Adu Cepat: satu jawaban benar, jenisnya tidak berulang", () => {
  const rnd = rng(7);
  let q = soal(rnd);
  for (let i = 0; i < 300; i++) {
    const next = soal(rnd, q.kind);
    expect(next.kind).not.toBe(q.kind);
    q = next;
    expect(q.options[q.answer]).toBeDefined();
    if (q.kind !== "beda")
      expect(new Set(q.options).size).toBe(q.options.length);
    else
      expect(q.options.filter((o) => o === q.options[q.answer])).toHaveLength(
        1,
      );
  }
});
test("pipa: pohon jawabannya tersambung penuh, soalnya belum", () => {
  for (const n of pipa.SIZES) {
    expect(pipa.solved(n, pipa.grow(n, rng(n)))).toBe(true);
    const run = pipa.fresh(n, rng(n + 1));
    expect(pipa.okRun(run)).toBe(true);
    expect(pipa.solved(n, run.cells)).toBe(false);
  }
});
test("nonogram: petunjuk dan soal yang bisa diselesaikan tanpa menebak", () => {
  expect(nono.clue([1, 1, 0, 1, 2])).toEqual([2, 1]);
  expect(nono.deduce([-1, -1, -1, -1, -1], [3])).toEqual([-1, -1, 1, -1, -1]);
  for (const n of nono.SIZES) {
    const a = nono.puzzle(n, rng(n)),
      ix = [...Array(n).keys()];
    expect(
      nono
        .solve(
          n,
          ix.map((y) => nono.clue(nono.rowOf(n, a, y))),
          ix.map((x) => nono.clue(nono.colOf(n, a, x))),
        )
        .join(""),
    ).toBe(a);
  }
});
test("pecah bata: bola yang lolos mengurangi nyawa, bata yang kena berkurang", () => {
  const r = bata.fresh();
  bata.launch(r, () => 0.5);
  for (let i = 0; i < 200 && r.score === 0; i++)
    bata.step(r, 1 / 60, () => 0.9);
  expect(r.score).toBe(10);
  bata.move(r, 0);
  for (let i = 0; i < 2000 && r.lives === bata.LIVES; i++)
    bata.step(r, 1 / 60, () => 0.9);
  expect(r.lives).toBe(bata.LIVES - 1);
  expect(r.ready).toBe(true);
});
test("gelembung: tiga sewarna pecah dan yang menggantung jatuh", () => {
  const r = gel.fresh(rng(1));
  r.grid = r.grid.map((row) => row.map(() => 0));
  r.grid[0][0] = 2;
  r.grid[0][1] = 1;
  r.grid[0][2] = 1;
  r.grid[1][1] = 3;
  r.now = 1;
  const s = gel.shoot(r, [3, 0], rng(2));
  expect(s.popped).toHaveLength(3);
  expect(s.fell).toEqual([[1, 1, 3]]);
  expect(s.over).toBe(false);
  expect(gel.okRun(s.run)).toBe(true);
});
test("gelembung: ratusan tembakan acak tidak merusak papan", () => {
  const rnd = rng(3);
  let r = gel.fresh(rnd);
  for (let i = 0; i < 300; i++) {
    const s = gel.shoot(r, gel.aim(r, -0.2 - rnd() * 2.7).cell, rnd);
    r = s.over ? gel.fresh(rnd) : s.run;
    expect(gel.okRun(r)).toBe(true);
  }
});
