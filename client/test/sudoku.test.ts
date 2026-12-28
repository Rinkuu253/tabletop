import { describe, expect, it } from "vitest";
import { BANK } from "../src/sendiri/games/sudoku/bank";
import {
  LEVELS,
  levelOf,
  nextStep,
  parse,
  PEERS,
  puzzle,
  solutions,
  solve,
} from "../src/sendiri/games/sudoku/rules";
import { rng } from "../src/sendiri/save";

describe("Sudoku", () => {
  for (const { id } of LEVELS)
    it(`semua soal ${id} punya satu jawaban dan tingkatnya benar`, () => {
      expect(new Set(BANK[id]).size).toBe(BANK[id].length);
      for (const s of BANK[id]) {
        const g = parse(s);
        expect(solutions(g)).toBe(1);
        expect(levelOf(g)).toBe(id);
      }
    });
  it("mengacak soal tidak mengubah tingkat dan jawaban tunggalnya", () => {
    const rnd = rng(9);
    for (const { id } of LEVELS)
      for (let i = 0; i < 25; i++) {
        const g = puzzle(id, rnd);
        expect(solutions(g)).toBe(1);
        expect(levelOf(g)).toBe(id);
      }
  });
  it("petunjuk selalu memberi angka yang benar sampai selesai", () => {
    const rnd = rng(4);
    for (const { id } of LEVELS)
      for (let i = 0; i < 10; i++) {
        const g = puzzle(id, rnd),
          answer = solve(g)!;
        while (g.includes(0)) {
          const s = nextStep(g)!;
          expect(answer[s.cell]).toBe(s.val);
          expect(g[s.cell]).toBe(0);
          g[s.cell] = s.val;
        }
        expect(
          g.every(
            (v, i) =>
              PEERS[i].length === 20 && PEERS[i].every((p) => g[p] !== v),
          ),
        ).toBe(true);
      }
  });
  it("angka bentrok berarti tidak ada jawaban", () => {
    const g = Array(81).fill(0);
    g[0] = g[8] = 5;
    expect(solutions(g)).toBe(0);
  });
});
