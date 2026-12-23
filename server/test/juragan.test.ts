import { describe, expect, it } from "vitest";
import { BOARD, SALARY, SIZE, START_CASH, THEMES, type ThemeId } from "../src/juragan-data.js";
import { Juragan } from "../src/juragan.js";
import { seeded } from "./rng.js";

/** rng yang mengeluarkan dadu tertentu */
const dice = (...ds: number[]) => () => ((ds.length ? ds.shift()! : 1) - 0.5) / 6;
const game = (ds: number[], n = 2) => new Juragan(["a", "b", "c"].slice(0, n), "normal", 0, dice(...ds));

it.each(Object.values(THEMES))("tema $name lengkap dan namanya unik", (t) => {
  expect(t.tiles).toHaveLength(SIZE);
  expect(t.cards).toHaveLength(14);
  expect(t.cards.every((c) => c.text)).toBe(true);
  const names = t.tiles.filter((_, i) => "price" in BOARD[i]);
  expect(new Set(names).size).toBe(names.length);
  for (const n of t.tiles) expect(n.length).toBeLessThanOrEqual(20);
});

describe("jalannya game", () => {
  it("beli, sewa, lalu ambil alih", () => {
    const g = game([1, 2, 1, 2]);
    g.act("a", { t: "roll" }); // petak 3, harga 80
    expect(g.view("a").offer).toEqual({ tile: 3, price: 80, from: null });
    expect(() => g.act("b", { t: "buy" })).toThrow("giliran");
    g.act("a", { t: "buy" });
    expect([g.players[0].cash, g.turn]).toEqual([1420, "b"]);
    g.act("b", { t: "roll" });
    expect(g.players.map((p) => p.cash)).toEqual([1430, 1490]);
    expect(g.view("b").offer).toEqual({ tile: 3, price: 160, from: "a" });
    g.act("b", { t: "buy" });
    expect(g.own[3]).toEqual({ p: 1, level: 0 });
    expect(g.players.map((p) => p.cash)).toEqual([1590, 1330]);
  });
  it("sewa dobel kalau satu warna lengkap, dan bangun hanya kalau lengkap", () => {
    const g = game([]);
    g.own[1] = { p: 0, level: 0 };
    expect(() => g.act("a", { t: "build", tile: 1 })).toThrow("Belum bisa");
    const single = g.rent(1);
    g.own[3] = { p: 0, level: 0 };
    expect(g.rent(1)).toBeGreaterThanOrEqual(single * 2 - 5);
    g.act("a", { t: "build", tile: 1 });
    expect([g.own[1].level, g.players[0].cash]).toEqual([1, 1470]);
    expect(() => g.act("a", { t: "build", tile: 6 })).toThrow("Belum bisa");
  });
  it("angka kembar jalan lagi, tiga kali masuk penjara", () => {
    const g = game([2, 2, 2, 2, 5, 5]);
    for (let i = 0; i < 2; i++) { g.act("a", { t: "roll" }); if (g.phase === "offer") g.act("a", { t: "skip" }); expect(g.turn).toBe("a"); }
    g.act("a", { t: "roll" });
    expect([g.players[0].pos, g.players[0].jailed, g.turn]).toEqual([6, true, "b"]);
  });
  it("lewat start dapat gaji", () => {
    const g = game([1, 2]);
    g.players[0].pos = 22;
    g.act("a", { t: "roll" });
    expect(g.players[0].cash).toBe(START_CASH + SALARY);
  });
  it("tidak sanggup bayar: aset dijual dulu, baru bangkrut", () => {
    const g = game([1, 2]);
    g.players[0].cash = 10;
    g.own[1] = { p: 0, level: 0 };
    for (const i of [3]) g.own[i] = { p: 1, level: 3 };
    g.act("a", { t: "roll" });
    expect([g.players[0].out, g.own[1], g.winner]).toEqual([true, undefined, "b"]);
    expect(g.players[1].cash).toBe(1540); // 10 tunai + 30 hasil jual
  });
});

it("simulasi bot di semua tema selesai tanpa uang negatif", () => {
  let rounds = 0, ko = 0, n = 0;
  for (const theme of Object.keys(THEMES) as ThemeId[]) for (let i = 0; i < 100; i++) {
    const g = new Juragan(["a", "b", "c", "d", "e", "f"].slice(0, 2 + (i % 5)), theme, i, seeded(i * 13 + 5));
    for (let k = 0; !g.winner; k++) {
      if (k > 5000) throw new Error("macet");
      g.bot(g.turn);
      if (g.players.some((p) => p.cash < 0 || !Number.isInteger(p.cash))) throw new Error("uang aneh");
      if (Object.values(g.own).some((o) => g.players[o.p].out)) throw new Error("milik pemain bangkrut");
    }
    rounds += g.round; ko += g.players.filter((p) => p.out).length; n++;
  }
  console.log("rata-rata putaran", rounds / n, "bangkrut per game", ko / n);
});
