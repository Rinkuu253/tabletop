// Harga pasar Jagat Rempah: harga bangunan, koin, tukaran, bantuan bank, dan Upeti menurut keadaan meja
import { describe, expect, it } from "vitest";
import { Jagat } from "../src/jagat.js";
import {
  coinsOf,
  FAIR,
  fairness,
  MARKET,
  marketCost,
  progressOf,
  shiftOf,
  swapOf,
} from "../src/jagat-pasar.js";
import { GAMES, hasMode } from "../src/games.js";
import { LEARNING } from "../src/jagat-data.js";
import { decode, encode } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const who = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

const BANDAR = [0, 2, 1, 0, 0, 2, 0];
/** Meja berempat yang sudah jalan sampai putaran itu, di giliran biasa */
function meja(round: number, seed = 3) {
  const g = new Jagat(who(4), 120, 0, seeded(seed), "segara", true) as any;
  while (g.round < round || g.phase !== "main") g.bot(g.actors[0]);
  return g;
}

describe("hitungan pasar", () => {
  it("kemajuan ronde: 0 sampai 1, dan makin jauh makin besar", () => {
    const awal = progressOf([0.05, 0.05, 0.02, 0.8]),
      tengah = progressOf([0.38, 0.27, 0.2, 9]),
      akhir = progressOf([0.95, 0.55, 0.4, 20]);
    expect([awal < 0.2, tengah > 0.4 && tengah < 0.7, akhir > 0.9]).toEqual([
      true,
      true,
      true,
    ]);
    // Sama dengan hasil model waktu dilatih
    expect(progressOf([0.0167, 0.0167, 0, 0])).toBeCloseTo(0.058, 2);
    for (const x of [0, 0.5, 1, 3])
      for (const y of [0, 0.5, 2]) {
        const k = progressOf([x, y, x, x * 20]);
        expect(k >= 0 && k <= 1).toBe(true);
      }
  });
  it("bahan langka turun, bahan melimpah naik, dan tambahannya tidak jatuh ke yang langka", () => {
    const pasok = [1, 0.3, 1, 1, 1, 2, 1];
    expect(shiftOf(pasok)).toEqual([0, -1, 0, 0, 0, 2, 0]);
    expect(marketCost(BANDAR, pasok, 0)).toEqual([0, 1, 1, 0, 0, 4, 0]);
    const naik = marketCost(BANDAR, pasok, 3);
    expect([naik[1], naik.reduce((a, b) => a + b, 0)]).toEqual([1, 9]);
    // Potongan tidak pernah membuat bahannya hilang
    expect(marketCost(BANDAR, pasok, -20)).toEqual([0, 1, 1, 0, 0, 1, 0]);
    expect(marketCost(BANDAR, Array(7).fill(1), 0)).toEqual(BANDAR);
  });
  it("tukar bolak-balik selalu rugi, berapa pun harganya", () => {
    const nilai = coinsOf([0, 0.2, 0.5, 1, 1.5, 3, 7]);
    expect([Math.min(...nilai), Math.max(...nilai)]).toEqual([
      MARKET.coinMin,
      MARKET.coinMax,
    ]);
    for (const r of [2, 3, 4])
      for (const a of nilai.keys())
        for (const b of nilai.keys())
          if (a !== b)
            expect(
              swapOf(r, nilai, a, b) * swapOf(r, nilai, b, a),
            ).toBeGreaterThanOrEqual(4);
  });
  it("kaya bayar lebih, miskin bayar kurang, mulai dari selisih 20%", () => {
    expect([-100, -45, -20, -19, 0, 19, 20, 30, 500].map(fairness)).toEqual([
      -6, -3, -1, 0, 0, 0, 1, 2, 6,
    ]);
  });
});

describe("pasar di meja", () => {
  it("harga di layar sama dengan yang dibayar, dan tidak ada tambahan bebas lagi", () => {
    const g = meja(31),
      p = g.cur,
      j = g.view(g.turn).jagat,
      { bandar } = j.pasar.harga;
    expect(j.inflasi).toEqual({ add: 0, tilt: 0, next: null, rises: [] });
    const v = [...g.towns].find(
      ([, t]: any) => t.p === p && !t.big && !t.job,
    )?.[0];
    expect(v).toBeDefined();
    g.players[p].goods = [...bandar];
    g.kits[p].metals = [0, 0, 0, 0];
    g.act(g.turn, { t: "city", v });
    expect(g.players[p].goods).toEqual(Array(7).fill(0));
  });
  it("harganya cuma berubah waktu ganti musim", () => {
    const g = meja(6),
      lihat = () => [g.market.at, g.market.add, ...g.market.supply].join();
    let old = lihat(),
      at = g.round;
    const ganti = new Set<number>();
    while (g.round < 32) {
      g.bot(g.actors[0]);
      if (lihat() !== old) ganti.add(g.round);
      old = lihat();
      at = g.round;
    }
    expect(at).toBe(32);
    expect([...ganti].every((r) => (r - 1) % MARKET.every === 0)).toBe(true);
    expect(ganti.size).toBeGreaterThan(3);
  });
  it("koin dan tukaran bank mengikuti kelangkaan", () => {
    const g = meja(6),
      p = g.cur,
      me = g.players[p];
    g.market.supply = [2.5, 0.3, 1, 1, 1, 1, 1];
    const { koin } = g.view(g.turn).jagat.pasar;
    expect([koin[0], koin[1], koin[2]]).toEqual([2, 6, 3]);
    me.coins = koin[1];
    me.goods = Array(7).fill(0);
    g.act(g.turn, { t: "coin", get: 1 });
    expect([me.coins, me.goods[1]]).toEqual([0, 1]);
    const n = swapOf(g.rate(p, 0), koin, 0, 1);
    me.goods = [n - 1, 0, 0, 0, 0, 0, 0];
    expect(() => g.act(g.turn, { t: "bank", give: 0, get: 1 })).toThrow(
      `Butuh ${n}`,
    );
    me.goods = [n, 0, 0, 0, 0, 0, 0];
    g.act(g.turn, { t: "bank", give: 0, get: 1 });
    expect([me.goods[0], me.goods[1]]).toEqual([0, 1]);
  });
  it("yang panennya jauh di bawah rata-rata dapat bantuan bank, yang lain tidak", () => {
    const g = meja(12),
      isi = () =>
        g.players.map((x: any) =>
          x.goods.reduce((a: number, b: number) => a + b, 0),
        );
    // Satu pemain tinggal punya satu kampung
    const miskin = 2,
      punya = [...g.towns].filter(([, t]: any) => t.p === miskin);
    for (const [v] of punya.slice(1)) g.towns.delete(v);
    g.market.wealth = [0, 0, -90, 0];
    g.market.owed = [0, 0, 0, 0];
    g.round = 13;
    const old = isi();
    for (let k = 0; k < 3; k++) g.reprice([]);
    const beda = isi().map((n: number, i: number) => n - old[i]);
    expect(beda[miskin]).toBeGreaterThan(0);
    expect(beda.filter((_: number, i: number) => i !== miskin)).toEqual([
      0, 0, 0,
    ]);
    g.market.wealth[miskin] = 1 - FAIR.from;
    const lalu = isi();
    g.reprice([]);
    expect(isi()).toEqual(lalu);
  });
  it("Upeti cuma ditagih dari yang panennya lebih banyak", () => {
    const g = meja(12),
      p = g.cur;
    const hasil = [3, 1, 2, 4];
    g.yields = () =>
      [0, 1, 2, 3].map((i) => [hasil[(i - p + 4) % 4], 0, 0, 0, 0, 0, 0]);
    for (const x of g.players) x.goods = [0, 0, 3, 0, 0, 0, 0];
    const kartu = () => {
      g.played = false;
      g.players[p].cards = [{ id: "upeti", turn: -1 }];
    };
    kartu();
    g.act(g.turn, { t: "card", card: "upeti", good: 2 });
    // Cuma satu lawan yang lebih kaya
    expect(g.players[p].goods[2]).toBe(5);
    hasil[0] = 9;
    kartu();
    expect(() => g.act(g.turn, { t: "card", card: "upeti", good: 2 })).toThrow(
      "Panenmu paling banyak",
    );
  });
  it("ronde yang mulai sebelum ada pasar tetap memakai harga lama, dan ronde baru tersimpan utuh", () => {
    const g = meja(12),
      { rng } = g,
      ulang = (x: any) =>
        decode<any>(encode({ game: x, recap: null }, rng), rng).game;
    expect(ulang(g).market).toEqual(g.market);
    delete g.market;
    const lama = ulang(g),
      j = lama.view(lama.turn).jagat;
    expect([j.pasar, j.inflasi.rises.length > 0]).toEqual([null, true]);
    expect(lama.cost("bandar")).toEqual(BANDAR);
    expect(lama.price(0)).toBe(3);
  });
  it("cuma Rempah Learning yang memakai harga pasar; Jagat Rempah tetap jadwal inflasi", () => {
    const buka = (mode: string) =>
      GAMES.jagat.create(who(4), mode, 0, seeded(3)) as any;
    const biasa = buka("benua-100"),
      uji = buka("benua-100" + LEARNING);
    expect([biasa.market, biasa.view("p0").jagat.pasar]).toEqual([null, null]);
    expect(biasa.view("p0").jagat.inflasi.rises.length).toBeGreaterThan(1);
    expect(uji.view("p0").jagat.pasar).toBeTruthy();
    expect([uji.map.size, uji.goal]).toEqual(["benua", 100]);
    expect(hasMode("jagat", "benua-100" + LEARNING)).toBe(true);
  });
});
