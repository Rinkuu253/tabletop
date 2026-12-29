import { describe, expect, it } from "vitest";
import { Sevens } from "../src/sevens.js";
import { BAYAR, urutan } from "../src/sevens-rules.js";
import { seeded } from "./rng.js";

const play = (n: number, seed: number, stacks?: number[]) => {
  const g = new Sevens(
    Array.from({ length: n }, (_, i) => "abcdef"[i]),
    seeded(seed),
    stacks,
  );
  for (let i = 0; i < 400 && !g.winner; i++) g.bot(g.turn);
  return g;
};

describe("sevens", () => {
  it("semua ronde selesai, dan casual tanpa chip", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = play(3 + (seed % 4), seed);
      expect(g.winner).not.toBeNull();
      expect(g.pot).toBe(0);
      expect(g.players.every((p) => p.chips === 0)).toBe(true);
    }
  });
  it("hardcore: lewat membayar, pemenang mengambil semua, chip tidak bertambah", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = play(4, seed, [500, 500, 500, 30]),
        chips = g.chips();
      expect(Object.values(chips).reduce((a, b) => a + b)).toBe(1530);
      const win = g.players.find((p) => p.id === g.winner)!;
      const paid = g.players
        .filter((p) => p !== win)
        .reduce(
          (n, p) =>
            n + Math.min(p.passes * BAYAR, p.id === "d" ? 30 : Infinity),
          0,
        );
      const start = win.id === "d" ? 30 : 500;
      expect(win.chips).toBe(start + paid);
    }
  });
  it("kartu pertama harus 7 sekop, dan tidak boleh lewat kalau bisa jalan", () => {
    const g = new Sevens(["a", "b", "c"], seeded(3));
    const id = g.turn,
      hand = g.view(id).hand,
      seven = hand.find((c) => c.suit === 3 && urutan(c) === 7)!;
    expect(g.view(id).playable).toEqual([seven.id]);
    expect(() => g.act(id, { t: "pass" })).toThrow("bisa keluar");
    const other = hand.find((c) => c !== seven)!;
    expect(() => g.act(id, { t: "play", id: other.id })).toThrow("belum bisa");
  });
});
