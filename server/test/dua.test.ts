import { describe, expect, it } from "vitest";
import { flips, movesOf, opening } from "../src/balik-board.js";
import { Balik } from "../src/balik.js";
import { fenceError, links, start, steps } from "../src/labirin-board.js";
import { Labirin, MAX_PLY } from "../src/labirin.js";
import { seeded } from "./rng.js";

describe("pagar labirin", () => {
  it("lompat lurus, atau menyerong kalau di belakang lawan ada pagar", () => {
    const pawns = [4 * 9 + 4, 3 * 9 + 4];
    expect(steps(9, links(9, []), pawns, 0)).toContain(2 * 9 + 4);
    const walled = steps(
      9,
      links(9, [{ x: 4, y: 2, h: true, p: 0 }]),
      pawns,
      0,
    );
    expect(walled).not.toContain(2 * 9 + 4);
    expect(walled).toEqual(expect.arrayContaining([3 * 9 + 5, 3 * 9 + 3]));
  });
  it("pagar tidak boleh menimpa, menyilang, atau menutup semua jalan", () => {
    const plot = {
      n: 9,
      pawns: [start(9, 0), start(9, 1)],
      fences: [{ x: 3, y: 3, h: true, p: 0 }],
    };
    expect(fenceError(plot, { x: 3, y: 3, h: false })).toBe(
      "Di situ sudah ada pagar",
    );
    expect(fenceError(plot, { x: 4, y: 3, h: true })).toBe(
      "Menimpa pagar lain",
    );
    expect(fenceError(plot, { x: 8, y: 0, h: true })).toBe("Di luar papan");
    const row = [0, 2, 4, 6].map((x) => ({ x, y: 3, h: true, p: 0 }));
    // Tinggal kolom paling kanan yang terbuka; menutupnya dengan dua pagar lagi harus ditolak
    expect(
      fenceError(
        { ...plot, fences: [...row, { x: 7, y: 2, h: false, p: 1 }] },
        { x: 7, y: 1, h: true },
      ),
    ).toBe("Tidak boleh menutup semua jalan");
  });
  it("tiap tingkat bot menyelesaikan ronde", () => {
    for (const mode of ["normal", "kilat"])
      for (const level of ["mudah", "sedang", "sulit"] as const) {
        const g = new Labirin(["a", "b"], mode, 1, seeded(7));
        let n = 0;
        while (!g.winner) {
          g.bot(g.turn, level);
          expect(++n).toBeLessThanOrEqual(MAX_PLY);
        }
      }
  }, 60_000);
});

describe("balik warna", () => {
  it("pembukaan punya empat langkah, dan menjepit membalik", () => {
    const cells = opening(8);
    expect(movesOf(cells, 8, 0)).toHaveLength(4);
    expect(flips(cells, 8, movesOf(cells, 8, 0)[0], 0)).toHaveLength(1);
    expect(flips(cells, 8, 0, 0)).toHaveLength(0);
  });
  it("petak yang tidak menjepit ditolak, dan ronde selesai dengan pemenang", () => {
    for (const mode of ["8", "6"])
      for (let s = 0; s < 5; s++) {
        const g = new Balik(["a", "b"], mode, s % 2, seeded(s));
        expect(() => g.act(g.turn, { t: "put", at: 0 })).toThrow("terjepit");
        while (!g.winner) g.timeout(g.turn);
        const [a, b] = g.view().score;
        expect(g.winner).toBe(a === b ? "draw" : a > b ? "a" : "b");
        expect(g.view().legal).toEqual([]);
      }
  });
});
