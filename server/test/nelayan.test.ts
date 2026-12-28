import { describe, expect, it } from "vitest";
import {
  BASE,
  canPay,
  capOf,
  LATER,
  meal,
  PLACES,
  START_COINS,
} from "../src/nelayan-data.js";
import { Nelayan, pointsOf } from "../src/nelayan.js";
import { seeded } from "./rng.js";

const ids = (n: number) => ["a", "b", "c", "d"].slice(0, n);
const make = (n = 2, mode = "normal", seed = 3) =>
  new Nelayan(ids(n), mode, 0, seeded(seed));
const go = (g: Nelayan, at: string, more: object = {}) =>
  g.act(g.turn, { t: "go", at, ...more });

describe("desa nelayan", () => {
  it("tempat yang sudah diisi tidak bisa dipakai orang lain, kecuali Pantai", () => {
    const g = make();
    go(g, "laut");
    expect(g.players[0].goods).toEqual([3, 1, 1]);
    expect(() => go(g, "laut")).toThrow("sudah diisi");
    go(g, "pantai", { good: 1 });
    go(g, "pantai", { good: 1 });
    expect(g.players[0].goods).toEqual([3, 2, 1]);
    expect(capOf("balai", 2)).toBe(1);
    expect(capOf("balai", 3)).toBe(2);
    expect(capOf("laut", 4)).toBe(2);
  });
  it("yang jalan belakangan mulai dengan koin lebih banyak", () => {
    for (const n of [2, 3, 4])
      expect(
        new Nelayan(ids(n), "normal", 1, seeded(1)).players.map(
          (_, i, all) => all[(1 + i) % n].coin,
        ),
      ).toEqual(START_COINS[n]);
  });
  it("malam hari warga makan, yang kurang mengurangi poin, dan tempat yang dibiarkan menumpuk", () => {
    const g = make();
    for (const p of g.players) p.goods = [0, 0, 0];
    const opened = g.spots.length;
    for (let i = 0; i < 6; i++) go(g, "pantai", { good: 1 });
    expect(g.round).toBe(2);
    expect(g.players.map((p) => p.hungry)).toEqual([3, 3]);
    expect(pointsOf(g.players[0])).toBe(-9);
    expect(g.spots.length).toBe(opened + 1);
    expect(g.spots.find((s) => s.id === "laut")!.pile).toEqual([1, 0, 0, 0]);
    expect(g.turn).toBe("b");
    g.act("b", { t: "go", at: "laut" });
    expect(g.players[1].goods).toEqual([3, 3, 0]);
    expect(meal([3, 0, 1], 3)).toMatchObject({ ikan: 2, padi: 1, short: 0 });
    expect(meal([1, 0, 0], 3)).toMatchObject({ ikan: 1, short: 2 });
  });
  it("membangun: bayar, rumah menambah warga mulai putaran depan, yang pertama dapat bonus", () => {
    const g = make();
    for (const p of g.players) p.goods = [9, 9, 9];
    go(g, "balai", { build: "rumah" });
    expect(g.players[0].goods).toEqual([9, 6, 8]);
    expect(pointsOf(g.players[0])).toBe(4);
    expect(g.players[0].free).toBe(2);
    expect(() => go(g, "balai", { build: "rumah" })).toThrow("sudah diisi");
    for (let i = 0; i < 5; i++) go(g, "pantai", { good: 0 });
    expect(g.players.map((p) => p.men)).toEqual([4, 3]);
    g.act("b", { t: "go", at: "balai", build: "rumah" });
    expect(pointsOf(g.players[1])).toBe(2);
  });
  it("menolak langkah yang tidak sah", () => {
    const g = make();
    expect(() => g.act("b", { t: "go", at: "laut" })).toThrow();
    expect(() => go(g, "pesta")).toThrow();
    expect(() => go(g, "pantai", { good: 3 })).toThrow();
    g.players[0].goods = [0, 0, 0];
    expect(() => go(g, "pasar", { good: 0 })).toThrow();
    expect(() => go(g, "balai", { build: "rumah" })).toThrow();
    expect(() => go(g, "balai", { build: "istana" })).toThrow();
  });
  it("bot Sulit tidak tahu urutan tempat yang belum dibuka", () => {
    const g = make(3);
    const was = [...g.later],
      seen = new Set<string>();
    for (let s = 0; s < 20; s++) {
      g.blur("a", seeded(s));
      seen.add(g.later.join());
      expect([...g.later].sort()).toEqual([...was].sort());
    }
    expect(seen.size).toBeGreaterThan(5);
  });
  it("bot menyelesaikan permainan tanpa barang minus", () => {
    for (const mode of ["normal", "kilat"])
      for (let s = 0; s < 60; s++) {
        const n = 2 + (s % 3),
          g = new Nelayan(ids(n), mode, s, seeded(s));
        for (let k = 0; !g.winner; k++) {
          expect(k).toBeLessThan(200);
          s % 5 ? g.bot(g.turn, s % 2 ? "mudah" : "sedang") : g.timeout(g.turn);
          for (const p of g.players) expect(canPay(p, [0, 0, 0, 0])).toBe(true);
        }
        expect(g.round).toBe(mode === "kilat" ? 6 : 8);
        expect(g.spots.length).toBe(BASE.length + g.round);
        for (const spot of g.spots)
          expect([...BASE, ...LATER]).toContain(spot.id);
        const top = g.players.find((p) => p.id === g.winner)!;
        for (const p of g.players)
          expect(pointsOf(p)).toBeLessThanOrEqual(pointsOf(top));
      }
    expect(Object.keys(PLACES)).toHaveLength(BASE.length + LATER.length);
  });
});
