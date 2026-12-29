import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { Dompet } from "../src/dompet.js";
import { Kolam, weekOf } from "../src/kolam.js";
import {
  AFK_CAP,
  AFK_DAY,
  AFK_MS,
  fishOf,
  GACHA_PRICE,
  LEVEL_MAX,
  PITY,
  PITY_LEGEND,
  reelEnd,
  reelStart,
  reelStep,
  fighting,
  rodOf,
  RODS,
  SHARDS,
  SPOTS,
  TEN_PRICE,
  TIERS,
  upgradeCost,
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

  it("jatah AFK sehari tidak bisa diakali dengan sering mengangkat", () => {
    const x = make();
    let n = 0;
    for (let i = 0; i < 2; i++) {
      x.k.afkStart(A, "empang");
      expect(x.k.look(A).afk!.max).toBe(AFK_CAP);
      x.t.now += AFK_MS * (AFK_CAP + 6);
      n += x.k.afkStop(A).n;
    }
    expect(n).toBe(AFK_DAY);
    expect(x.k.look(A).afkLeft).toBe(0);
    expect(() => x.k.afkStart(A, "empang")).toThrow(/habis/);
    x.t.now += 86_400_000;
    expect(x.k.look(A).afkLeft).toBe(AFK_DAY);
    x.k.afkStart(A, "empang");
  });

  it("gacha: joran kembar jadi serpihan, epik dan legenda terjamin", () => {
    const x = make(3);
    expect(() => x.k.gacha(A)).toThrow(/kurang/);
    x.k.afkStart(A, "empang");
    x.db.exec("UPDATE mancing SET koin = 100000000");
    let dry = 0,
      noLegend = 0,
      shards = 0;
    for (let i = 0; i < 60; i++)
      for (const p of x.k.gacha(A, true)) {
        const rank = TIERS.indexOf(rodOf(p.rod)!.tier);
        dry = rank >= 3 ? 0 : dry + 1;
        noLegend = rank >= 4 ? 0 : noLegend + 1;
        expect(dry).toBeLessThan(PITY);
        expect(noLegend).toBeLessThan(PITY_LEGEND);
        if (p.shards) expect(p.shards).toBe(SHARDS[rodOf(p.rod)!.tier]);
        shards += p.shards;
      }
    x.k.gacha(A);
    const k = x.k.look(A);
    expect(Object.keys(k.rods)).toHaveLength(RODS.length);
    expect(Object.values(k.rods).every((l) => l === 1)).toBe(true);
    expect(k.shards).toBeGreaterThanOrEqual(shards);
    expect(k.coins).toBe(100000000 - 60 * TEN_PRICE - GACHA_PRICE);
    expect(() => x.k.wear(A, "emas")).toThrow(/AFK/);
    x.k.afkStop(A);
    expect(x.k.wear(A, "emas").rod).toBe("emas");
    expect(() => x.k.wear(B, "emas")).toThrow();

    const cost = upgradeCost(rodOf("emas")!, 1);
    const up = x.k.upgrade(A, "emas");
    expect(up.rods.emas).toBe(2);
    expect(up.shards).toBe(k.shards - cost);
    x.db.exec("UPDATE mancing SET serpihan = 100000");
    for (let i = 2; i < LEVEL_MAX; i++) x.k.upgrade(A, "emas");
    expect(() => x.k.upgrade(A, "emas")).toThrow(/maksimal/);
    x.k.afkStart(A, "empang");
    expect(() => x.k.upgrade(A, "bambu")).not.toThrow();
    expect(() => x.k.upgrade(B, "emas")).toThrow();
  });

  it("database lama dapat kolom baru tanpa kehilangan isi", () => {
    const x = make();
    catchOne(x, A);
    for (const c of ["serpihan", "sejak_legenda", "afk_hari", "afk_jumlah"])
      x.db.exec(`ALTER TABLE mancing DROP COLUMN ${c}`);
    const d = new Dompet(x.db, seeded(1), () => x.t.now);
    const k = new Kolam(x.db, d, seeded(1), () => x.t.now).look(A);
    expect(k).toMatchObject({ caught: 1, shards: 0, afkLeft: AFK_DAY });
  });

  it("isi kolam tamu ikut saat masuk akun", () => {
    const x = make();
    x.d.register(A, "Budi", "x");
    catchOne(x, A);
    catchOne(x, B);
    catchOne(x, B);
    const coins = x.k.look(A).coins + x.k.look(B).coins;
    const id = x.d.account("Budi")!.pemain;
    for (const device of [A, B]) {
      x.k.afkStart(device, "empang");
      x.t.now += AFK_MS * 3 + 5;
      x.k.afkStop(device);
    }
    const all = x.k.look(A).coins + x.k.look(B).coins;
    x.d.enter(B, id, true);
    expect(all).toBeGreaterThan(coins);
    expect(x.k.look(B)).toMatchObject({
      coins: all,
      caught: 9,
      akun: "Budi",
      afkLeft: AFK_DAY - 6,
    });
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
