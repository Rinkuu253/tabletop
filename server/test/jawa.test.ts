import { describe, expect, it } from "vitest";
import type { Game } from "../src/game.js";
import { Macanan, MACANAN_MODES, readMacanan } from "../src/macanan.js";
import {
  at,
  champion,
  make,
  menLeft,
  moves,
  pounces,
  POINTS,
  SETUP,
  start,
} from "../src/macanan-board.js";
import { Surakarta } from "../src/surakarta.js";
import * as sk from "../src/surakarta-board.js";
import { seeded } from "./rng.js";

const ids = ["a", "b"];
function play(g: Game, check: () => void = () => {}) {
  let n = 0;
  while (!g.winner) {
    if (++n > 2000) throw new Error("macet");
    g.bot(g.actors[0]);
    check();
  }
  return n;
}

describe("macanan", () => {
  it("papan 37 titik; susunan awal", () => {
    expect(POINTS).toHaveLength(37);
    const one = start(1),
      two = start(2);
    expect([menLeft(one), one.hand, one.dens]).toEqual([21, 12, 1]);
    expect([menLeft(two), two.hand, two.dens]).toEqual([8, 8, 2]);
    expect(moves(one)).toHaveLength(37 - 9);
  });
  it("menerkam deretan ganjil atau genap, mendarat tepat sesudahnya", () => {
    const s = start(2),
      from = at(0, 2);
    s.cells[from] = 2;
    s.cells[at(1, 2)] = 1;
    expect(pounces(s.cells, from, true).map((m) => m.to)).toEqual([at(2, 2)]);
    expect(pounces(s.cells, from, false)).toEqual([]);
    s.cells[at(2, 2)] = 1;
    expect(pounces(s.cells, from, true)).toEqual([]);
    expect(pounces(s.cells, from, false)[0]).toEqual({
      from,
      to: at(3, 2),
      eat: [at(1, 2), at(2, 2)],
    });
    // Garis segitiga tersambung lurus ke diagonal kotak
    const t = start(1);
    t.cells.fill(0);
    t.cells[at(0, -2)] = 2;
    t.cells[at(1, -1)] = 1;
    expect(pounces(t.cells, at(0, -2), true)[0].to).toBe(at(2, 0));
  });
  it("membatalkan langkah mengembalikan papan persis", () => {
    const s = start(1),
      before = JSON.stringify(s);
    for (const m of moves(s)) {
      const undo = make(s, m);
      for (const r of moves(s)) make(s, r)();
      undo();
    }
    expect(JSON.stringify(s)).toBe(before);
  });
  it("peran bisa dipilih, atau diundi", () => {
    const tiger = (mode: string, first: number) =>
      new Macanan(ids, mode, first, seeded(1)).ids[0];
    expect([
      tiger("1-acak", 0),
      tiger("1-acak", 1),
      tiger("1-macan", 1),
      tiger("1-orang", 0),
    ]).toEqual(["a", "b", "a", "b"]);
    expect(MACANAN_MODES[0]).toBe("1-acak");
    for (const m of MACANAN_MODES)
      expect(`${readMacanan(m).tigers}-${readMacanan(m).role}`).toBe(m);
  });
  it("menolak langkah yang tidak sah", () => {
    const g = new Macanan(ids, "1-macan", 0, seeded(1));
    expect(() => g.act("b", { t: "move", from: -1, to: 0 })).toThrow(/giliran/);
    expect(() => g.act("a", { t: "move", from: -1, to: at(2, 2) })).toThrow(
      /tidak sah/,
    );
    g.act("a", { t: "move", from: -1, to: at(2, -1) });
    g.act("b", { t: "resign" });
    expect(g.winner).toBe("a");
  });
  it.each([1, 2] as const)(
    "bot lawan bot selalu selesai, %i macan",
    (n) => {
      for (const level of ["mudah", "sulit"] as const) {
        let tiger = 0,
          men = 0,
          slow = 0;
        for (let k = 0; k < 8; k++) {
          const g = new Macanan(ids, `${n}-macan`, 0, seeded(k));
          let plies = 0;
          while (!g.winner) {
            expect(++plies).toBeLessThan(600);
            const t = performance.now();
            g.bot(g.turn, level);
            slow = Math.max(slow, performance.now() - t);
            const v = g.view();
            expect(v.cells.filter((c) => c === 2).length + v.dens).toBe(n);
            expect(v.left).toBeLessThanOrEqual(SETUP[n].men);
          }
          if (g.winner === "a") tiger++;
          else if (g.winner === "b") men++;
        }
        console.log(
          "macanan",
          n,
          level,
          "macan",
          tiger,
          "orang",
          men,
          "seri",
          8 - tiger - men,
          "terlama",
          slow.toFixed(0),
          "ms",
        );
        expect(slow).toBeLessThan(400);
      }
    },
    120_000,
  );
  it("macan menang kalau orang tinggal sedikit", () => {
    const s = start(2);
    s.hand = 0;
    s.cells.fill(0);
    [0, 1, 2, 3].forEach((p) => (s.cells[p] = 1));
    s.cells[20] = 2;
    s.dens = 1;
    expect(champion(s)).toBe(0);
  });
});

describe("surakarta", () => {
  const p = (x: number, y: number) => y * 6 + x;
  it("lintasan 24 titik tersambung; pojok tidak ada di lintasan mana pun", () => {
    for (const t of sk.TRACKS) expect(t).toHaveLength(24);
    for (const c of [0, 5, 30, 35])
      expect(sk.TRACKS.flat().some((s) => s.p === c)).toBe(false);
  });
  it("tidak ada yang bisa makan di susunan awal", () => {
    const cells = sk.start();
    expect(sk.moves(cells, 1).filter((m) => m.route)).toEqual([]);
    expect(sk.moves(cells, 2).filter((m) => m.route)).toEqual([]);
  });
  it("makan harus lewat lingkaran, dan jalurnya harus kosong", () => {
    const cells = Array(36).fill(0);
    cells[p(1, 3)] = 1;
    cells[p(2, 1)] = 2;
    // Ke kiri lewat... naik lajur 1, atau ke kiri di baris 3: lewat lingkaran besar lalu lajur 2 ke atas
    expect(sk.captures(cells, p(1, 3)).map((m) => m.to)).toEqual([p(2, 1)]);
    cells[p(2, 3)] = 2; // bersebelahan, tapi tanpa lingkaran tidak bisa dimakan langsung
    expect(
      sk.captures(cells, p(1, 3)).every((m) => m.route!.some((s) => s.loop)),
    ).toBe(true);
    const block = Array(36).fill(0);
    block[p(0, 1)] = 1;
    block[p(1, 3)] = 2;
    expect(sk.captures(block, p(0, 1)).map((m) => m.to)).toEqual([p(1, 3)]);
    block[p(1, 1)] = 1;
    expect(sk.captures(block, p(0, 1))).toEqual([]);
  });
  it("canEat sama dengan captures di posisi acak", () => {
    const rng = seeded(5);
    for (let k = 0; k < 400; k++) {
      const cells = Array.from({ length: 36 }, () =>
        rng() < 0.4 ? 1 + Math.floor(rng() * 2) : 0,
      );
      cells.forEach((c, q) => {
        if (c)
          expect(sk.canEat(cells, q)).toBe(sk.captures(cells, q).length > 0);
      });
    }
  });
  it("geser satu titik ke delapan arah", () => {
    const cells = Array(36).fill(0);
    cells[p(2, 2)] = 1;
    expect(sk.steps(cells, p(2, 2))).toHaveLength(8);
  });
  it("bot lawan bot selalu selesai, Sulit lebih kuat, dan tidak menahan server", () => {
    let sulit = 0,
      slow = 0;
    for (let k = 0; k < 16; k++) {
      const g = new Surakarta(ids, k % 2, seeded(k)),
        hero = ids[(k >> 1) % 2];
      let n = 0;
      while (!g.winner) {
        expect(++n).toBeLessThan(2000);
        const level = g.turn === hero ? "sulit" : "mudah";
        const t = performance.now();
        g.bot(g.turn, level);
        slow = Math.max(slow, performance.now() - t);
      }
      sulit += g.winner === hero ? 1 : g.winner === "draw" ? 0.5 : 0;
    }
    console.log(
      "surakarta sulit",
      sulit,
      "dari 16, terlama",
      slow.toFixed(0),
      "ms",
    );
    expect(sulit).toBeGreaterThan(11);
    expect(slow).toBeLessThan(400);
  }, 120_000);
});
