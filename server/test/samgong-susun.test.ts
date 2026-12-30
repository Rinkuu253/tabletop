import { describe, expect, it } from "vitest";
import { compare as samgongCompare, total } from "../src/samgong-rules.js";
import { Samgong } from "../src/samgong.js";
import { Susun } from "../src/susun.js";
import { arrange } from "../src/susun-bot.js";
import { ordered, value, versus, worth } from "../src/susun-rules.js";
import type { PCard, SamgongView, Suit, SusunView } from "../src/protocol.js";
import { seeded } from "./rng.js";

const R: Record<string, number> = { J: 11, Q: 12, K: 13, A: 14 };
/** "2d 4c 10h As": d wajik, c keriting, h hati, s sekop */
const cs = (t: string): PCard[] =>
  t.split(" ").map((x) => {
    const rank = R[x.slice(0, -1)] ?? Number(x.slice(0, -1)),
      suit = "dchs".indexOf(x.at(-1)!) as Suit;
    return { id: `${rank}-${suit}`, rank, suit };
  });
const sum = (g: Samgong | Susun, ids: string[]) =>
  ids.reduce((n, id) => n + parseInt(g.seat(id).score), 0);

describe("samgong", () => {
  it("As 1, gambar 10, dan tidak pernah seri", () => {
    expect(total(cs("As 2d Kh"))).toBe(13);
    expect(total(cs("Js Qd Kh"))).toBe(30);
    expect(samgongCompare(cs("Kd 5c 5h"), cs("Qs Js 10s"))).toBeLessThan(0);
    // Sama-sama 20: K mengalahkan Q, lalu lambang
    expect(samgongCompare(cs("Kd 5c 5h"), cs("Qs 8c 2h"))).toBeGreaterThan(0);
    expect(samgongCompare(cs("Ks 5c 5h"), cs("Kh 8c 2h"))).toBeGreaterThan(0);
  });
  it("kartu ketiga dan tangan lawan rahasia sampai semua pasang", () => {
    const g = new Samgong(["a", "b", "c"], 1, 0, seeded(1)),
      view = (id: string) => g.view(id) as SamgongView;
    expect(g.actors).toEqual(["b", "c"]);
    expect(view("b").hand).toHaveLength(2);
    expect(view("b").players.every((p) => p.cards === null)).toBe(true);
    expect(() => g.act("a", { t: "bet", n: 10 })).toThrow();
    expect(() => g.act("b", { t: "bet", n: 500 })).toThrow();
    g.act("b", { t: "bet", n: 30 });
    g.act("c", { t: "bet", n: 10 });
    expect(view("b").hand).toHaveLength(3);
    expect(view("b").players.every((p) => p.cards?.length === 3)).toBe(true);
  });
  it("chip hanya berpindah, tidak pernah minus, dan permainannya selesai", () => {
    for (let seed = 1; seed < 60; seed++) {
      const ids = ["a", "b", "c", "d", "e", "f"].slice(0, 2 + (seed % 5)),
        g = new Samgong(ids, 3, 0, seeded(seed));
      for (let n = 0; !g.winner; n++) {
        expect(n).toBeLessThan(500);
        const id = g.actors[0];
        if (id) g.act(id, { t: "bet", n: 30 });
        else g.step();
        expect(sum(g, ids)).toBe(200 * ids.length);
        for (const p of ids)
          expect(parseInt(g.seat(p).score)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("capsa susun", () => {
  it("urutan jenis: 2 paling rendah, A-2-3-4-5 straight terkecil", () => {
    expect(value(cs("Ad 2c 3h 4s 5d"))).toEqual([4, 5]);
    expect(value(cs("10d Jc Qh Ks Ad"))).toEqual([4, 14]);
    expect(value(cs("2d 2c 3h"))[0]).toBe(1);
    expect(value(cs("4d 5c 6h"))[0]).toBe(0);
    expect(value(cs("9d 9c 9h 4s 4d"))[0]).toBe(6);
  });
  it("susunan terbalik ditolak", () => {
    const good = [cs("2d 4c 6h"), cs("8d 8c 3h 5s 7d"), cs("Kd Kc Kh 9s 9d")];
    expect(ordered(good)).toBe(true);
    expect(ordered([good[0], good[2], good[1]])).toBe(false);
    // Sepasang yang sama: kartu pendampingnya yang menentukan
    expect(ordered([cs("Kd Kc 2h"), cs("Kh Ks 3h 5s 7d"), good[2]])).toBe(true);
  });
  it("menang tiga baris dibayar dobel, dan baris istimewa lebih mahal", () => {
    const a = [cs("Ad Kc Qh"), cs("8d 8c 3h 5s 7d"), cs("Kd Ks Kh 9s 9d")],
      b = [cs("2d 4c 6h"), cs("2s 2c 3d 5d 9c"), cs("Jd Jc 4h 4s 7c")];
    expect(versus(a, b)).toEqual({ rows: [1, 1, 1], sweep: true, total: 6 });
    expect(versus(b, a).total).toBe(-6);
    expect(worth(0, value(cs("7d 7c 7h")))).toBe(4);
    expect(worth(1, value(cs("9d 9c 9h 4s 4d")))).toBe(3);
  });
  it("saran dan bot selalu sah", () => {
    for (let seed = 1; seed < 15; seed++) {
      const g = new Susun(["a", "b"], 3, seeded(seed)),
        hand = (g.view("a") as SusunView).hand;
      for (const level of ["mudah", "sedang", "sulit"] as const) {
        const rows = arrange(hand, level, seeded(seed));
        expect(rows.map((r) => r.length)).toEqual([3, 5, 5]);
        expect(new Set(rows.flat()).size).toBe(13);
        expect(ordered(rows)).toBe(true);
      }
    }
  });
  it("susunan lawan rahasia sampai diadu, lalu chip berpindah", () => {
    const ids = ["a", "b", "c", "d"],
      g = new Susun(ids, 3, seeded(7)),
      view = (id: string) => g.view(id) as SusunView;
    g.bot("b");
    expect(view("a").players[1]).toMatchObject({ ready: true, rows: null });
    expect(() => g.act("a", { t: "set", rows: [[], [], []] })).toThrow();
    for (let n = 0; !g.winner; n++) {
      expect(n).toBeLessThan(50);
      const id = g.actors[0];
      if (id) g.bot(id);
      else g.step();
      expect(sum(g, ids)).toBe(800);
    }
  });
});

it("hardcore: chip bawaan tiap kursi dipakai, dan taruhan yang belum dibuka tidak dihitung", () => {
  const g = new Samgong(["a", "b", "c"], 1, 0, seeded(2), [200, 60, 55]);
  g.act("b", { t: "bet", n: 30 });
  expect(g.chips()).toEqual({ a: 200, b: 30, c: 55 });
  g.timeout("c");
  const after = Object.values(g.chips()).reduce((n, x) => n + x, 0);
  expect(after).toBe(315);
  const s = new Susun(["a", "b"], 3, seeded(2), [100, 130]);
  expect(s.chips()).toEqual({ a: 100, b: 130 });
});

it("Lanjut melompati jeda setelah semua orang menekan; bot tidak ditunggu", () => {
  const g = new Susun(["a", "b", "c"], 3, seeded(4));
  g.crew(["c"], []);
  expect(() => g.act("a", { t: "next" })).toThrow();
  while (g.actors[0]) g.bot(g.actors[0], "mudah");
  g.act("a", { t: "next" });
  expect((g.view("a") as SusunView).ready).toEqual(["a"]);
  g.act("b", { t: "next" });
  expect(g.view("a") as SusunView).toMatchObject({
    phase: "set",
    round: 2,
    ready: [],
  });
});
