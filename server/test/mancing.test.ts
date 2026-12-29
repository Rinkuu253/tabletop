import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { Dompet } from "../src/dompet.js";
import { Kolam, weekOf } from "../src/kolam.js";
import {
  AFK_CAP,
  AFK_MS,
  fishOf,
  GACHA_PRICE,
  LEVEL_MAX,
  PITY,
  reelEnd,
  reelStart,
  reelStep,
  fighting,
  rodOf,
  RODS,
  SPOTS,
  TIERS,
} from "../src/mancing-data.js";
import { seeded } from "./rng.js";

const A = "a".repeat(20),
  B = "b".repeat(20);
const make = (seed = 1) => {
  const t = { now: Date.UTC(2026, 11, 29, 5) };
  const db = new DatabaseSync(":memory:");
  const d = new Dompet(db, seeded(seed), () => t.now);
  return { t, db, d, k: new Kolam(db, d, seeded(seed), () => t.now) };
};
const catchOne = (x: ReturnType<typeof make>, device: string) => {
  const { wait } = x.k.cast(device, "empang");
  x.t.now += wait + 4000;
  return x.k.reel(device, true)!;
};

describe("mancing", () => {
  it("32 ikan dengan id unik, tiap lokasi punya semua tingkat", () => {
    const all = SPOTS.flatMap((s) => s.fish);
    expect(new Set(all.map((f) => f.id)).size).toBe(32);
    for (const s of SPOTS)
      expect(new Set(s.fish.map((f) => f.tier)).size).toBe(TIERS.length);
  });

  it("tangkapan menambah koin, buku, dan papan; sampah tidak masuk papan", () => {
    const x = make();
    x.d.register(A, "Budi", "x");
    let coins = 0,
      fish = 0;
    for (let i = 0; i < 80; i++) {
      const got = catchOne(x, A);
      coins += got.coins;
      if (fishOf(got.fish)!.shape !== "sampah") fish++;
    }
    const k = x.k.look(A);
    expect(k.coins).toBe(coins);
    expect(k.caught).toBe(80);
    expect(x.k.board(true).count).toEqual([{ nama: "Budi", value: fish }]);
    expect(x.k.board(false).heavy[0].nama).toBe("Budi");
    x.t.now += 8 * 86_400_000;
    expect(x.k.board(true).count).toEqual([]);
    expect(x.k.board(false).count).toHaveLength(1);
  });

  it("minggu dimulai Senin WIB", () => {
    expect(weekOf(Date.UTC(2026, 11, 27, 16, 59))).toBe("2026-12-21");
    expect(weekOf(Date.UTC(2026, 11, 27, 17, 0))).toBe("2026-12-28");
  });

  it("ikan tidak bisa diangkat tanpa lempar, terlalu cepat, atau dua kali", () => {
    const x = make();
    expect(() => x.k.reel(A, true)).toThrow();
    x.k.cast(A, "empang");
    expect(() => x.k.reel(A, true)).toThrow();
    catchOne(x, A);
    expect(() => x.k.reel(A, true)).toThrow();
    expect(x.k.look(A).caught).toBe(1);
    expect(() => x.k.cast(A, "palung")).toThrow(/lagi/);
    expect(() => x.k.cast(A, "bulan")).toThrow();
  });

  it("AFK dihitung dari lamanya, ada batasnya, dan tidak masuk peringkat", () => {
    const x = make();
    x.d.register(A, "Budi", "x");
    x.k.afkStart(A, "empang");
    expect(() => x.k.cast(A, "empang")).toThrow(/AFK/);
    x.t.now += AFK_MS * 10 + 5;
    // Menyalakan lagi tidak mengulang hitungan
    x.k.afkStart(A, "empang");
    const haul = x.k.afkStop(A);
    expect(haul.n).toBe(10);
    expect(haul.fish.reduce((n, f) => n + f.n, 0)).toBe(10);
    expect(x.k.look(A)).toMatchObject({
      coins: haul.coins,
      caught: 10,
      afk: null,
    });
    expect(x.k.afkStop(A).n).toBe(0);
    x.k.afkStart(A, "empang");
    x.t.now += 7 * 86_400_000;
    expect(x.k.afkStop(A).n).toBe(AFK_CAP);
    expect(x.k.board(false).count).toEqual([]);
  });

  it("gacha memotong koin, menaikkan tingkat, dan menjamin epik", () => {
    const x = make(3);
    expect(() => x.k.gacha(A)).toThrow(/kurang/);
    x.k.afkStart(A, "empang");
    x.db.exec("UPDATE mancing SET koin = 100000000");
    let dry = 0,
      refunds = 0;
    for (let i = 0; i < 600; i++) {
      const p = x.k.gacha(A);
      dry = TIERS.indexOf(rodOf(p.rod)!.tier) >= 3 ? 0 : dry + 1;
      expect(dry).toBeLessThan(PITY);
      expect(p.level).toBeLessThanOrEqual(LEVEL_MAX);
      if (p.refund) refunds++;
    }
    const k = x.k.look(A);
    expect(Object.keys(k.rods)).toHaveLength(RODS.length);
    expect(refunds).toBeGreaterThan(0);
    expect(k.coins).toBe(100000000 - 600 * GACHA_PRICE + refunds * 100);
    expect(() => x.k.wear(A, "emas")).toThrow(/AFK/);
    x.k.afkStop(A);
    expect(x.k.wear(A, "emas").rod).toBe("emas");
    expect(() => x.k.wear(B, "emas")).toThrow();
  });

  it("isi kolam tamu ikut saat masuk akun", () => {
    const x = make();
    x.d.register(A, "Budi", "x");
    catchOne(x, A);
    catchOne(x, B);
    catchOne(x, B);
    const coins = x.k.look(A).coins + x.k.look(B).coins;
    const id = x.d.account("Budi")!.pemain;
    x.d.enter(B, id, true);
    expect(x.k.look(B)).toMatchObject({ coins, caught: 3, akun: "Budi" });
    expect(x.k.board(false).count).toHaveLength(1);
  });

  it("tarik-ulur: melepas saat berontak menang, ditahan terus putus", () => {
    const run = (fight: number, smart: boolean) => {
      let s = reelStart();
      for (let i = 0; i < 3000 && !reelEnd(s); i++)
        s = reelStep(s, !smart || !fighting(s.t, fight), 1 / 60, fight, 0);
      return { end: reelEnd(s), t: s.t };
    };
    for (const fight of [0.1, 0.5, 0.95]) {
      expect(run(fight, true).end).toBe("dapat");
      expect(run(fight, true).t).toBeGreaterThan(1.5);
    }
    expect(run(0.95, false).end).toBe("putus");
  });
});
