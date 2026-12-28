import { describe, expect, it } from "vitest";
import { SEEDS } from "../src/sendiri/games/solitaire/deals";
import * as sol from "../src/sendiri/games/solitaire/rules";
import { rng } from "../src/sendiri/save";

const cardsOf = (s: sol.Solitaire) =>
  [
    ...s.tab.flat(),
    ...s.stock,
    ...s.waste,
    ...s.up.flatMap((n, k) => Array.from({ length: n }, (_, r) => r * 4 + k)),
  ].sort((a, b) => a - b);
describe("Solitaire", () => {
  const deck = Array.from({ length: 52 }, (_, i) => i);
  it("rencana petunjuk benar-benar menang lewat langkah yang sah", () => {
    for (const draw of [1, 3] as const)
      for (const seed of SEEDS[draw].slice(0, 60)) {
        let s = sol.deal(seed, draw);
        expect(cardsOf(s)).toEqual(deck);
        const h = sol.hint(s)!;
        expect(h.sure).toBe(true);
        for (const m of h.plan) {
          expect(sol.legal(s, m)).toBe(true);
          s = sol.apply(s, m);
        }
        expect(sol.won(s)).toBe(true);
      }
  });
  it("kartu tidak pernah hilang atau dobel, dan kolom selalu punya kartu terbuka", () => {
    const rnd = rng(3);
    for (let seed = 1; seed <= 40; seed++) {
      let s = sol.deal(seed, seed % 2 ? 1 : 3);
      const moves: string[] = [];
      for (let i = 0; i < 150; i++) {
        const piles = ["w", "f0", "f1", "f2", "f3", ..."0123456"],
          all = ["d"];
        for (const a of piles)
          for (let n = 1; n < 6; n++)
            for (const b of ["f", ..."0123456"]) all.push(sol.mv(a, n, b));
        const ok = all.filter((m) => sol.legal(s, m));
        if (!ok.length) break;
        moves.push(ok[Math.floor(rnd() * ok.length)]);
        s = sol.apply(s, moves.at(-1)!);
        expect(
          s.tab.every(
            (t, i) =>
              s.down[i] >= 0 &&
              (t.length ? s.down[i] < t.length : s.down[i] === 0),
          ),
        ).toBe(true);
      }
      expect(cardsOf(s)).toEqual(deck);
      expect(sol.replay(seed, seed % 2 ? 1 : 3, moves)).toEqual(s);
    }
  });
  it("membalik buangan mengembalikan urutan tumpukan", () => {
    for (const draw of [1, 3] as const) {
      const first = sol.deal(5, draw);
      let s = first;
      do s = sol.apply(s, "d");
      while (s.stock.length);
      expect(sol.apply(s, "d").stock).toEqual(first.stock);
    }
  });
  it("penyelesaian otomatis selalu sampai habis", () => {
    for (const seed of SEEDS[1].slice(0, 40)) {
      let s = sol.deal(seed, 1);
      for (const m of sol.hint(s)!.plan) {
        if (sol.canFinish(s)) break;
        s = sol.apply(s, m);
      }
      for (let i = 0; i < 400 && !sol.won(s); i++) {
        const m = sol.finishStep(s);
        expect(sol.legal(s, m)).toBe(true);
        s = sol.apply(s, m);
      }
      expect(sol.won(s)).toBe(true);
    }
  });
});
