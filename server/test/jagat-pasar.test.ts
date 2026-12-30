// Harga pasar Jagat Rempah: harga bangunan, koin, tukaran, bantuan bank, dan Upeti menurut keadaan meja
import { describe, expect, it } from "vitest";
import { Jagat } from "../src/jagat.js";
import {
  BARN,
  coinsOf,
  FAIR,
  helpOf,
  fairness,
  MARKET,
  marketCost,
  progressOf,
  shiftOf,
  supplyOf,
  surplus,
  swapOf,
  tightOf,
  titheOf,
} from "../src/jagat-pasar.js";
import { GAMES, hasMode } from "../src/games.js";
import {
  JAGAT_GOALS,
  jagatMode,
  LEARNING,
  readJagat,
} from "../src/jagat-data.js";
import { WORLDS } from "../src/rempah-map.js";
import { decode, encode } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const who = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

/** Ciri map yang biasa: titik darat, petak barang, dan timpangnya */
const PETA = [1.1, 2.1, 0.3];
const BANDAR = [0, 2, 1, 0, 0, 2, 0];
/** Meja berempat yang sudah jalan sampai putaran itu, di giliran biasa */
function meja(round: number, seed = 3) {
  const g = new Jagat(who(4), 120, 0, seeded(seed), "segara", true) as any;
  while (g.round < round || g.phase !== "main") g.bot(g.actors[0]);
  return g;
}

describe("hitungan pasar", () => {
  it("kemajuan ronde: 0 sampai 1, dan makin jauh makin besar", () => {
    const awal = progressOf([0.05, 0.05, 0.02, 0.8, ...PETA]),
      tengah = progressOf([0.38, 0.27, 0.2, 9, ...PETA]),
      akhir = progressOf([0.95, 0.55, 0.4, 20, ...PETA]);
    expect([awal < 0.2, tengah > 0.4 && tengah < 0.7, akhir > 0.9]).toEqual([
      true,
      true,
      true,
    ]);
    // Sama dengan hasil model waktu dilatih
    expect(progressOf([0.0167, 0.0167, 0, 0, ...PETA])).toBeCloseTo(0.035, 2);
    for (const x of [0, 0.5, 1, 3])
      for (const y of [0, 0.5, 2]) {
        const k = progressOf([x, y, x, x * 20, ...PETA]);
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
  it("barang yang menumpuk di satu pemain tidak dianggap melimpah, koinnya tetap menurut jumlahnya", () => {
    const biasa = [1, 1, 1, 1, 1, 1, 1],
      tumpuk = supplyOf([
        [8, 1, 1, 1, 1, 1, 1],
        ...Array(3).fill([0, 1, 1, 1, 1, 1, 1]),
      ]),
      rata = supplyOf(Array(4).fill([3, 1, 1, 1, 1, 1, 1]));
    expect([tumpuk.total[0] > 1.5, tumpuk.even[0] < 1]).toEqual([true, true]);
    expect(shiftOf(rata.even)[0]).toBe(2);
    expect(supplyOf(Array(4).fill(biasa))).toEqual({
      total: biasa,
      even: biasa,
    });
  });
  it("map sempit naik lebih cepat, dan tarif Sedekah Bumi ikut ramalan jarak skor", () => {
    expect([tightOf(60), tightOf(130), tightOf(400)]).toEqual([1.6, 1, 0.8]);
    expect(surplus(1, tightOf(60))).toBeGreaterThan(surplus(1, tightOf(400)));
    expect([0, 0.2, 0.325, 0.9].map((g) => +titheOf(g).toFixed(2))).toEqual([
      0,
      0,
      BARN.rate / 2,
      BARN.rate,
    ]);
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
    expect(j.inflasi).toMatchObject({ add: 0, next: null, rises: [] });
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
  it("bantuan mengecil kalau poinnya mendekati rata-rata, dan habis kalau sudah setara", () => {
    expect([0, 9, 10, 11, 15].map((n) => helpOf(n, 10))).toEqual([
      1,
      1,
      expect.closeTo(0.5),
      0,
      0,
    ]);
    const g = meja(20),
      isi = () => g.players[3].goods.reduce((a: number, b: number) => a + b, 0),
      coba = (poin: number) => {
        g.yields = () => [8, 6, 6, 2].map((n) => [n, 0, 0, 0, 0, 0, 0]);
        g.open = (p: number) => [20, 20, 20, poin][p];
        g.market.wealth = [45, 9, 9, -64];
        g.market.owed = [0, 0, 0, 0];
        g.market.barn = [9, 0, 0, 0, 0, 0, 0];
        g.round = 13;
        const dulu = isi();
        g.reprice([]);
        const { bantuan, tilt } = g.view("p3").jagat.pasar;
        return [bantuan, tilt < 0, isi() > dulu];
      };
    expect(coba(5)).toEqual([true, true, true]);
    // Sengaja panen sedikit tapi poinnya memimpin: tidak dapat apa-apa
    expect(coba(40)).toEqual([false, false, false]);
    g.round = 21;
    g.reprice([]);
    expect(
      g.market.barn.reduce((a: number, b: number) => a + b, 0),
    ).toBeGreaterThanOrEqual(9);
    // Yang kaya tetap bayar lebih walau poinnya paling sedikit
    g.open = (p: number) => [5, 20, 20, 20][p];
    g.round = 22;
    g.reprice([]);
    expect(g.tilt(0)).toBeGreaterThan(0);
  });
  it("yang sedang dibantu tidak bisa menitipkan barang lewat barter", () => {
    const g = meja(12),
      me = g.cur,
      lain = (me + 1) % 4,
      id = g.turn;
    g.enter("main");
    g.offers = 0;
    g.players.forEach((x: any) => (x.goods = Array(7).fill(9)));
    const dibantu = (p: number) => {
        g.market.wealth = g.players.map((_: any, q: number) =>
          q === p ? -50 : 0,
        );
        g.market.help = [1, 1, 1, 1];
        g.market.lost = [0, 0, 0, 0];
      },
      tawar = (a: number, b: number) =>
        g.act(id, {
          t: "offer",
          give: [a, 0, 0, 0, 0, 0, 0],
          get: [0, b, 0, 0, 0, 0, 0],
        }),
      jawab = (yes: number) => {
        for (const q of [...g.waiting])
          g.act(q, { t: q === g.players[yes].id ? "accept" : "decline" });
      };
    dibantu(me);
    expect(() => tawar(3, 1)).toThrow("dibantu");
    tawar(2, 1);
    jawab(lain);
    expect(g.phase).toBe("main");
    // Jatah rugi putaran ini sudah habis
    expect(() => tawar(2, 1)).toThrow("dibantu");
    tawar(1, 1);
    jawab(lain);
    // Dari sisi yang menerima tawaran, termasuk bot
    dibantu(lain);
    g.offers = 0;
    tawar(1, 3);
    expect(() => g.act(g.players[lain].id, { t: "accept" })).toThrow("dibantu");
    expect(g.botTrade(lain)).toEqual({ t: "decline" });
    g.act(id, { t: "cancel" });
    dibantu(-1);
    tawar(1, 3);
    jawab(lain);
    expect(g.phase).toBe("main");
  });
  it("Sedekah Bumi cuma dari yang kaya, dan Festival membaginya ke yang kekurangan", () => {
    const g = meja(20),
      punya = [8, 5, 4, 1];
    g.yields = () => punya.map((n) => [n, 0, 0, 0, 0, 0, 0]);
    g.players.forEach((x: any, p: number) => {
      x.goods = p ? Array(7).fill(0) : [0, 0, 20, 0, 0, 0, 3];
    });
    g.market.barn = Array(7).fill(0);
    g.market.owed = [0, 0, 0, 0];
    g.open = (p: number) => [70, 40, 35, 10][p];
    const isi = (x: number[]) => x.reduce((a, b) => a + b, 0);
    // Putaran 26: dipungut, belum Festival
    g.round = 26;
    g.reprice([]);
    const { barn, tithe } = g.market;
    expect(tithe).toBeGreaterThan(0);
    expect(isi(barn)).toBeGreaterThan(0);
    // Dari barang terbanyaknya, paling banyak separuh tangan
    expect([barn[2] === isi(barn), isi(barn) <= 11]).toEqual([true, true]);
    expect(isi(g.players[0].goods)).toBe(23 - isi(barn));
    expect(isi(g.players[1].goods) + isi(g.players[2].goods)).toBe(0);
    // Putaran 31: Festival, Lumbung habis dan pemain kaya tidak dapat
    const kaya = isi(g.players[0].goods),
      semua = () => isi(g.players.map((x: any) => isi(x.goods))) + isi(barn);
    g.round = 31;
    g.market.wealth = [0, 0, 0, 0];
    const dulu = semua(),
      ev: any[] = [];
    g.reprice(ev);
    const bantuan = ev.filter((e) => /dapat bantuan/.test(e.text)).length;
    expect(isi(barn)).toBe(0);
    expect(isi(g.players[0].goods)).toBeLessThan(kaya);
    expect(isi(g.players[1].goods)).toBe(0);
    expect(isi(g.players[3].goods)).toBeGreaterThan(isi(g.players[2].goods));
    expect(semua() - dulu).toBeGreaterThanOrEqual(bantuan);
    expect(g.news.at(-1).kind).toBe("festival");
  });
  it("catatan grafik bertambah satu tiap ganti musim", () => {
    const g = meja(17),
      { catatan, lumbung } = g.view(g.turn).jagat.pasar;
    expect(catatan.map((x: any) => x.round)).toEqual([6, 11, 16]);
    for (const x of catatan)
      expect([
        x.coins.length,
        x.cost.length,
        x.wealth.length,
        x.points.length,
      ]).toEqual([7, 3, 4, 4]);
    expect(lumbung.festival).toBe(4);
  });
  it("ronde uji dari sebelum ada Lumbung tetap jalan tanpa Sedekah Bumi", () => {
    const g = meja(9);
    for (const k of ["even", "tithe", "barn", "log"]) delete g.market[k];
    const lama = decode<any>(
      encode({ game: g, recap: null }, g.rng),
      g.rng,
    ).game;
    while (lama.round < 23) lama.bot(lama.actors[0]);
    const { lumbung, catatan } = lama.view("p0").jagat.pasar;
    expect([lumbung, catatan.length]).toEqual([null, 3]);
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
  it("mode beta bisa dinyalakan di semua peta dan target yang ada di lobby", () => {
    for (const w of WORLDS)
      for (const n of JAGAT_GOALS[w]) {
        const biasa = jagatMode(w, n);
        expect([hasMode("jagat", biasa), readJagat(biasa).learning]).toEqual([
          true,
          false,
        ]);
        expect(hasMode("jagat", biasa + LEARNING)).toBe(true);
        expect(readJagat(biasa + LEARNING)).toEqual({
          size: w,
          goal: n,
          learning: true,
        });
      }
    expect(readJagat("").learning).toBe(false);
  });
  it("cuma mode beta yang memakai harga pasar; Jagat Rempah tetap jadwal inflasi", () => {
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
