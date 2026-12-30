import { describe, expect, it } from "vitest";
import {
  DRY,
  effectText,
  heat,
  KILAT,
  kilatWorth,
  LENGTHS,
  newsText,
  SALARY,
  SIZE,
  START_CASH,
  THEMES,
  type ThemeId,
} from "../src/juragan-data.js";
import { GAMES } from "../src/games.js";
import { Juragan } from "../src/juragan.js";
import { seeded } from "./rng.js";

/** rng yang mengeluarkan dadu tertentu */
const dice =
  (...ds: number[]) =>
  () =>
    ((ds.length ? ds.shift()! : 1) - 0.5) / 6;
const game = (ds: number[], n = 2) => {
  const g = new Juragan(
    ["a", "b", "c"].slice(0, n),
    "normal",
    0,
    seeded(1),
  ) as any;
  g.rng = dice(...ds);
  return g as Juragan & Record<string, any>;
};

it.each(Object.values(THEMES))("tema $name lengkap dan namanya unik", (t) => {
  expect(t.tiles).toHaveLength(SIZE);
  t.decks.forEach((_, k) => {
    expect(t.cards.filter((c) => c.deck === k)).toHaveLength(
      t.decks.length > 1 ? 20 : 18,
    );
    expect(t.board.some((x) => x.t === "card" && x.deck === k)).toBe(true);
  });
  expect(t.cards.every((c) => c.text)).toBe(true);
  for (const c of t.cards)
    expect(effectText(c.fx, t)).not.toMatch(/undefined|NaN/);
  expect(new Set(t.cards.map((c) => c.text)).size).toBe(t.cards.length);
  expect(t.news.length).toBeGreaterThanOrEqual(6);
  for (const x of t.news)
    expect(newsText(x.fx, t)).not.toMatch(/undefined|NaN| di $/);
  expect(t.board.filter((x) => x.t === "station").length).toBeLessThanOrEqual(
    4,
  ); // stationRent cuma sampai 4
  const names = t.tiles.filter((_, i) => "price" in t.board[i]);
  expect(new Set(names).size).toBe(names.length);
  for (const n of t.tiles) expect(n.length).toBeLessThanOrEqual(20);
});

describe("jalannya game", () => {
  it("beli, sewa, lalu ambil alih", () => {
    const g = game([1, 2, 1, 2]);
    g.act("a", { t: "roll" }); // petak 3, harga 60
    expect(g.view("a").offer).toEqual({
      tile: 3,
      price: 60,
      from: null,
      build: 0,
      card: false,
      sites: [],
    });
    expect(() => g.act("b", { t: "buy" })).toThrow("giliran");
    g.act("a", { t: "buy" });
    expect([g.players[0].cash, g.turn]).toEqual([1440, "b"]);
    g.act("b", { t: "roll" });
    expect(g.players.map((p) => p.cash)).toEqual([1465, 1475]);
    expect(g.view("b").offer).toEqual({
      tile: 3,
      price: 40,
      from: "a",
      build: 0,
      card: false,
      sites: [],
    });
    g.act("b", { t: "buy" });
    expect(g.own[3]).toEqual({ p: 1, level: 0 });
    expect(g.players.map((p) => p.cash)).toEqual([1505, 1435]);
  });
  it("bangun hanya di lahan sendiri tempat berhenti, satu tingkat tiap singgah", () => {
    const g = game([1, 2, 1, 2]);
    g.own[3] = { p: 0, level: 0 };
    g.own[1] = { p: 0, level: 0 };
    expect(() => g.act("a", { t: "build", tile: 1 })).toThrow();
    const single = g.rent(3);
    g.act("a", { t: "roll" });
    expect(g.view("a").offer).toEqual({
      tile: 3,
      price: 30,
      from: null,
      build: 1,
      card: false,
      sites: [],
    });
    g.act("a", { t: "buy" });
    expect([g.own[3].level, g.own[1].level, g.players[0].cash, g.turn]).toEqual(
      [1, 0, 1470, "b"],
    );
    expect(g.rent(3)).toBeGreaterThan(single);
    g.act("b", { t: "roll" }); // bayar sewa, lalu ambil alih 1,5x sewa (dobel, satu warna lengkap); rumahnya ikut
    expect(g.view("b").offer).toMatchObject({ price: 145, from: "a" });
    g.act("b", { t: "buy" });
    expect(g.own[3]).toEqual({ p: 1, level: 1 });
  });
  it("satu tingkat tiap giliran: baru beli belum boleh dibangun, dan angka kembar tidak menambah jatah", () => {
    const g = game([1, 1, 1, 1]);
    g.players[0].pos = 1;
    g.own[5] = { p: 0, level: 0 };
    g.act("a", { t: "roll" });
    g.act("a", { t: "buy" }); // kembar, beli petak 3
    g.players[0].pos = 1;
    g.act("a", { t: "roll" });
    expect(g.phase).toBe("roll"); // berhenti lagi di 3, tidak ditawari bangun
    const h = game([1, 1, 1, 1]) as any;
    h.own[3] = { p: 0, level: 0 };
    h.own[5] = { p: 0, level: 0 };
    h.own[6] = { p: 0, level: 0 };
    h.players[0].pos = 1;
    h.act("a", { t: "roll" });
    h.act("a", { t: "buy" });
    expect([h.own[3].level, h.turn]).toEqual([1, "a"]);
    h.players[0].pos = 4;
    h.act("a", { t: "roll" });
    expect(h.phase).toBe("roll");
  });
  it("berhenti pas di Start: pilih satu lahan sendiri untuk dibangun", () => {
    const g = game([1, 2]);
    g.players[0].pos = 37;
    g.own[3] = { p: 0, level: 1 };
    g.own[39] = { p: 0, level: 0 };
    g.own[1] = { p: 1, level: 0 };
    g.act("a", { t: "roll" });
    expect(g.view("a").offer).toMatchObject({ sites: [3, 39] });
    for (const tile of [1, 0, undefined, "3"])
      expect(() => g.act("a", { t: "buy", tile })).toThrow("Pilih lahanmu");
    g.act("a", { t: "buy", tile: 39 });
    expect([g.own[39].level, g.own[3].level, g.turn]).toEqual([1, 1, "b"]);
  });
  it("angka kembar lalu berhenti di petak penjara: giliran pindah", () => {
    for (const pos of [6, 26]) {
      const g = game([2, 2]);
      g.players[0].pos = pos;
      g.act("a", { t: "roll" });
      expect([g.players[0].pos, g.turn]).toEqual([10, "b"]);
    }
  });
  it("satu warna lengkap: sewa dobel", () => {
    const g = game([]);
    g.own[39] = { p: 0, level: 2 };
    const single = g.rent(39);
    g.own[37] = { p: 0, level: 0 };
    expect(Math.abs(g.rent(39) - single * 2)).toBeLessThanOrEqual(5);
  });
  it("tingkat tertinggi atau uang kurang: tidak ada tawaran bangun", () => {
    for (const [level, cash] of [
      [4, 1000],
      [0, 20],
    ]) {
      const g = game([1, 2]);
      g.own[3] = { p: 0, level };
      g.players[0].cash = cash;
      g.act("a", { t: "roll" });
      expect([g.phase, g.turn]).toEqual(["roll", "b"]);
    }
  });
  /** a mendarat di petak 3 milik b yang bangunannya tingkat 2 */
  const broke = (cash: number) => {
    const g = game([1, 2]);
    g.players[0].cash = cash;
    g.own[3] = { p: 1, level: 2 };
    return g;
  };
  it("uang kurang: jual petak 0,8x sewa sampai cukup, lalu boleh ambil alih", () => {
    const g = broke(30);
    g.own[39] = { p: 0, level: 1 };
    g.own[1] = { p: 0, level: 0 };
    g.own[6] = { p: 1, level: 0 };
    g.act("a", { t: "roll" });
    expect(g.view("b").debt).toMatchObject({
      n: 80,
      to: "b",
      loan: true,
      sell: [
        { tile: 1, price: 20 },
        { tile: 39, price: 255 },
      ],
    });
    for (const m of [
      { t: "roll" },
      { t: "skip" },
      { t: "sell", tile: 6 },
      { t: "sell" },
    ])
      expect(() => g.act("a", m)).toThrow();
    g.act("a", { t: "sell", tile: 1 });
    expect([g.phase, g.players[0].cash]).toEqual(["debt", 50]);
    g.act("a", { t: "sell", tile: 39 });
    expect([g.players[0].cash, g.players[1].cash, g.view("a").debt]).toEqual([
      225,
      1580,
      null,
    ]);
    expect(g.view("a").offer).toMatchObject({ tile: 3, price: 120, from: "b" });
  });
  it("pinjam: semua uang ke lawan, sisanya lunas, dan cuma sekali", () => {
    const g = broke(50);
    g.own[1] = { p: 0, level: 0 };
    g.act("a", { t: "roll" });
    g.act("a", { t: "loan" });
    expect([
      g.players[0].cash,
      g.players[1].cash,
      g.players[0].out,
      g.own[1],
      g.turn,
    ]).toEqual([0, 1550, false, { p: 0, level: 0 }, "b"]);
    const h = broke(50);
    h.players[0].loaned = true;
    h.own[1] = { p: 0, level: 0 };
    h.act("a", { t: "roll" }); // dijual pun tidak cukup: langsung bangkrut, petaknya hilang, uangnya ke b
    expect([
      h.players[0].out,
      h.players[0].cash,
      h.own[1],
      h.players[1].cash,
    ]).toEqual([true, 0, undefined, 1550]);
    h.step();
    expect(h.winner).toBe("b");
    const k = broke(50);
    k.players[0].loaned = true;
    k.own[1] = { p: 0, level: 0 };
    k.own[39] = { p: 0, level: 0 };
    k.act("a", { t: "roll" });
    expect(() => k.act("a", { t: "loan" })).toThrow("sekali");
    k.act("a", { t: "sell", tile: 1 });
    expect(k.phase).toBe("debt"); // masih kurang, pilih lagi
    k.act("a", { t: "sell", tile: 39 });
    expect([k.players[0].out, k.players[1].cash]).toEqual([false, 1580]);
  });
  it("waktu habis saat menunggak: pinjam dulu, baru jual otomatis kalau pinjaman sudah dipakai", () => {
    const owe = (loaned: boolean) => {
      const g = broke(30);
      g.players[0].loaned = loaned;
      for (const i of [1, 5, 39]) g.own[i] = { p: 0, level: 0 };
      g.act("a", { t: "roll" });
      g.timeout("a");
      return g;
    };
    const kept = (g: ReturnType<typeof owe>) =>
      [1, 5, 39].map((i) => !!g.own[i]);
    const g = owe(false);
    expect([
      g.view("a").debt,
      g.players[0].loaned,
      g.players[0].cash,
      g.players[1].cash,
    ]).toEqual([null, true, 0, 1530]);
    expect(kept(g)).toEqual([true, true, true]);
    const h = owe(true);
    expect([h.view("a").debt, h.players[1].cash]).toEqual([null, 1580]);
    expect(kept(h)).toEqual([true, true, false]);
  });
  it("jual otomatis: secukupnya, persis seperti yang ditawarkan", () => {
    const g = broke(5);
    g.own[3] = { p: 1, level: 4 };
    for (const i of [1, 5, 6, 8, 39]) g.own[i] = { p: 0, level: 0 };
    g.act("a", { t: "roll" });
    const d = g.view("a").debt!,
      auto = d.auto!;
    expect(g.view("b").debt!.auto).toBe(null);
    expect(Object.values(g.own).filter((o) => o.p === 0).length).toBe(5); // menghitung rencana tidak mengubah apa pun
    expect(auto.total).toBeGreaterThanOrEqual(d.n - 5);
    g.act("a", { t: "sellauto" });
    expect([g.view("a").debt, g.players[0].cash, g.players[0].loaned]).toEqual([
      null,
      5 + auto.total - d.n,
      false,
    ]);
    expect([1, 5, 6, 8, 39].filter((i) => !g.own[i]).sort()).toEqual(
      [...auto.tiles].sort(),
    );
    const k = broke(5);
    k.own[1] = { p: 0, level: 0 };
    k.act("a", { t: "roll" });
    expect(k.view("a").debt!.auto).toBe(null);
    expect(() => k.act("a", { t: "sellauto" })).toThrow();
  });
  it("angka kembar jalan lagi, tiga kali masuk penjara", () => {
    const g = game([2, 2, 2, 2, 5, 5]);
    for (let i = 0; i < 2; i++) {
      g.act("a", { t: "roll" });
      if (g.phase === "offer") g.act("a", { t: "skip" });
      expect(g.turn).toBe("a");
    }
    g.act("a", { t: "roll" });
    expect([g.players[0].pos, g.players[0].jailed, g.turn]).toEqual([
      10,
      true,
      "b",
    ]);
  });
  it("lewat start dapat gaji", () => {
    const g = game([1, 2]);
    g.players[0].pos = 38;
    g.act("a", { t: "roll" });
    expect(g.players[0].cash).toBe(START_CASH + SALARY);
    expect(g.players.map((p: any) => p.card)).toEqual([null, null]); // kartu aksi cuma dari petak kartu
  });
});

describe("kartu aksi dan landmark", () => {
  /** a mendarat di petak 3 milik b */
  const at3 = (
    level: number,
    card: string | null,
    foe: string | null = null,
  ) => {
    const g = game([1, 2]);
    g.own[3] = { p: 1, level };
    g.players[0].card = card as any;
    g.players[1].card = foe as any;
    g.act("a", { t: "roll" });
    return g;
  };
  it("bebas sewa dan diskon: bisa dipakai atau disimpan", () => {
    const free = at3(1, "gratis");
    expect(free.view("a").rent).toMatchObject({ n: 50, to: "b" });
    expect(free.view("b").rent).toBe(null);
    free.act("a", { t: "card" });
    expect([free.players[0].cash, free.players[0].card]).toEqual([1500, null]);
    const half = at3(1, "diskon");
    half.act("a", { t: "card" });
    expect(half.players[0].cash).toBe(1475);
    const keep = at3(1, "gratis");
    keep.act("a", { t: "pay" });
    expect([keep.players[0].cash, keep.players[0].card]).toEqual([
      1450,
      "gratis",
    ]);
  });
  it("3 rumah dan landmark hanya bisa diambil dengan kartunya", () => {
    expect(at3(3, null).phase).toBe("roll");
    expect(at3(4, "ambil3").phase).toBe("roll");
    expect(at3(3, "ambilmark").phase).toBe("roll");
    for (const [level, card] of [
      [3, "ambil3"],
      [4, "ambilmark"],
    ] as const) {
      const g = at3(level, card),
        before = g.players[0].cash;
      expect(g.view("a").offer).toMatchObject({ price: null, card: true });
      expect(g.view("b").offer).toMatchObject({ card: false });
      expect(() => g.act("a", { t: "buy" })).toThrow("uang");
      g.act("a", { t: "card" });
      expect([g.own[3], g.players[0].cash, g.players[0].card]).toEqual([
        { p: 0, level },
        before,
        null,
      ]);
    }
  });
  it("Tolak: korbannya ditanya, bisa menolak atau membiarkan", () => {
    for (const block of [true, false]) {
      const g = at3(1, null, "tolak"),
        cash = g.players[0].cash;
      g.act("a", { t: "buy" });
      expect([g.phase, g.actors]).toEqual(["react", ["b"]]);
      expect(g.view("b").attack).toEqual({
        by: "a",
        kind: "takeover",
        tile: 3,
      });
      expect(g.view("a").attack).toBe(null);
      expect(() => g.act("a", { t: "roll" })).toThrow("giliran");
      g.act("b", { t: block ? "block" : "allow" });
      expect([
        g.own[3].p,
        g.players[1].card,
        g.turn,
        g.players[0].cash === cash,
      ]).toEqual(block ? [1, null, "b", true] : [0, "tolak", "b", false]);
    }
    const quiet = at3(1, null, "palak");
    quiet.act("a", { t: "buy" });
    expect(quiet.own[3].p).toBe(0);
  });
  it("palak, lapor, gusur, langkah, dan bebas dipakai sebelum lempar dadu", () => {
    const hold = (card: string, f = (_: any) => {}) => {
      const g = game([1, 2]);
      g.players[0].card = card as any;
      f(g);
      return g;
    };
    const palak = hold("palak");
    expect(palak.view("a").canPlay).toBe(true);
    for (const target of ["a", "z", undefined])
      expect(() => palak.act("a", { t: "card", target })).toThrow("pemainnya");
    palak.act("a", { t: "card", target: "b" });
    expect([
      palak.players[0].cash,
      palak.players[1].cash,
      palak.view("a").canRoll,
    ]).toEqual([1700, 1300, true]);
    const lapor = hold("lapor");
    lapor.act("a", { t: "card", target: "b" });
    expect([lapor.players[1].jailed, lapor.players[1].pos, lapor.turn]).toEqual(
      [true, 10, "a"],
    );
    const gusur = hold("gusur", (g) => {
      g.own[3] = { p: 1, level: 2 };
      g.own[39] = { p: 1, level: 4 };
    });
    expect(() => gusur.act("a", { t: "card", tile: 39 })).toThrow();
    gusur.act("a", { t: "card", tile: 3 });
    expect(gusur.own[3].level).toBe(1);
    const step = hold("langkah");
    expect(() => step.act("a", { t: "card", steps: 7 })).toThrow();
    step.act("a", { t: "card", steps: 5 });
    expect([step.players[0].pos, step.phase]).toEqual([5, "offer"]);
    const free = hold("bebas", (g) => {
      g.players[0].jailed = true;
    });
    free.act("a", { t: "card" });
    expect([free.players[0].jailed, free.view("a").canRoll]).toEqual([
      false,
      true,
    ]);
    expect(hold("bebas").view("a").canPlay).toBe(false);
    expect(() => hold("tolak").act("a", { t: "card" })).toThrow("belum bisa");
  });
  it("Bangun Kilat naik dua tingkat, tapi tidak melewati landmark", () => {
    const g = game([1, 2]);
    g.own[3] = { p: 0, level: 2 };
    g.players[0].card = "kilat";
    g.act("a", { t: "roll" });
    g.act("a", { t: "card" });
    expect([g.own[3].level, g.players[0].cash]).toEqual([4, 1470]);
    const h = game([1, 2]);
    h.own[3] = { p: 0, level: 3 };
    h.players[0].card = "kilat";
    h.act("a", { t: "roll" });
    expect(h.view("a").offer).toMatchObject({
      build: 4,
      price: 60,
      card: false,
    });
    expect(() => h.act("a", { t: "card" })).toThrow();
  });
  it("cuma boleh menyimpan satu kartu, dan isinya rahasia", () => {
    const g = game([1, 1]);
    g.decks = [["palak"]];
    g.players[0].card = "tolak";
    g.act("a", { t: "roll" });
    expect(g.view("a")).toMatchObject({
      phase: "swap",
      hand: "tolak",
      swap: "palak",
    });
    expect(g.view("b")).toMatchObject({ swap: null, hand: null });
    expect(JSON.stringify(g.view("b"))).not.toContain("palak");
    g.act("a", { t: "keep", fresh: true });
    expect([g.players[0].card, g.turn]).toEqual(["palak", "a"]);
  });
  it("bebas dengan angka kembar, atau setelah dua giliran hangus", () => {
    const g = game([1, 2, 1, 2, 1, 2, 1, 2, 1, 2]);
    Object.assign(g.players[0], { pos: 10, jailed: true });
    g.players[1].pos = 21;
    expect(() => g.act("a", { t: "bail" })).toThrow();
    const pass = () => {
      while (g.turn === "b") g.timeout("b");
    };
    g.act("a", { t: "roll" });
    expect([g.players[0].pos, g.players[0].jailed, g.turn]).toEqual([
      10,
      true,
      "b",
    ]);
    pass();
    g.act("a", { t: "roll" });
    expect([g.players[0].pos, g.players[0].jailed, g.turn]).toEqual([
      10,
      false,
      "b",
    ]);
    pass();
    g.act("a", { t: "roll" });
    expect(g.players[0].pos).toBe(13);
    const h = game([4, 4]);
    Object.assign(h.players[0], { pos: 10, jailed: true });
    h.act("a", { t: "roll" });
    expect([h.players[0].pos, h.players[0].jailed]).toEqual([18, false]);
  });
  it("mulai putaran kedua, habis ambil alih boleh langsung bangun satu tingkat", () => {
    const take = (round: number) => {
      const g = game([1, 2]);
      g.round = round;
      g.own[3] = { p: 1, level: 1 };
      g.act("a", { t: "roll" });
      g.act("a", { t: "buy" });
      return g;
    };
    expect([take(1).turn, take(1).own[3]]).toEqual(["b", { p: 0, level: 1 }]);
    const g = take(2);
    expect([g.phase, g.turn]).toEqual(["offer", "a"]);
    expect(g.view("a").offer).toMatchObject({
      tile: 3,
      build: 2,
      price: 30,
      from: null,
    });
    g.act("a", { t: "buy" });
    expect([g.own[3], g.turn]).toEqual([{ p: 0, level: 2 }, "b"]);
    const skip = take(2);
    skip.act("a", { t: "skip" });
    expect([skip.own[3].level, skip.turn]).toEqual([1, "b"]);
  });
});

describe("tukar petak", () => {
  const set = () => {
    const g = game([1, 2], 3);
    g.own[1] = { p: 0, level: 2 };
    g.own[3] = { p: 1, level: 0 };
    g.own[5] = { p: 1, level: 0 };
    return g;
  };
  it("diterima: petak, bangunan, dan uang berpindah, lalu tetap bisa lempar dadu", () => {
    const g = set();
    g.act("a", { t: "trade", target: "b", give: [1], get: [3, 5], cash: 100 });
    expect([g.phase, g.turn, g.actors]).toEqual(["trade", "a", ["b"]]);
    expect(g.view("c").trade).toEqual({
      by: "a",
      to: "b",
      give: [1],
      get: [3, 5],
      cash: 100,
    });
    expect(() => g.act("a", { t: "accept" })).toThrow();
    expect(() => g.act("b", { t: "roll" })).toThrow();
    g.act("b", { t: "accept" });
    expect([g.own[1], g.own[3], g.own[5]]).toEqual([
      { p: 1, level: 2 },
      { p: 0, level: 0 },
      { p: 0, level: 0 },
    ]);
    expect([g.players[0].cash, g.players[1].cash, g.phase]).toEqual([
      START_CASH - 100,
      START_CASH + 100,
      "roll",
    ]);
    g.act("a", { t: "roll" });
  });
  it("ditolak atau waktu habis tidak mengubah apa pun, dan maksimal 2 tawaran tiap giliran", () => {
    const g = set(),
      before = JSON.stringify(g.own),
      offer = { t: "trade", target: "b", give: [], get: [3], cash: 50 };
    g.act("a", offer);
    g.act("b", { t: "decline" });
    g.act("a", offer);
    g.timeout("b");
    expect(JSON.stringify(g.own)).toBe(before);
    expect([g.phase, g.view("a").canTrade]).toEqual(["roll", false]);
    expect(() => g.act("a", offer)).toThrow("2 kali");
  });
  it("tawaran yang tidak sah ditolak server", () => {
    const g = set();
    for (const bad of [
      { target: "a" },
      { target: "x" },
      { give: [3] },
      { get: [1] },
      { get: [3, 3] },
      { get: "3" },
      { get: [], give: [] },
      { cash: 9999 },
      { cash: -9999 },
      { cash: 1.5 },
      { cash: "50" },
      { cash: NaN },
    ])
      expect(() =>
        g.act("a", {
          t: "trade",
          target: "b",
          give: [],
          get: [3],
          cash: 0,
          ...bad,
        }),
      ).toThrow();
    expect(g.phase).toBe("roll");
  });
  it("bot menolak tawaran rugi dan menerima yang menguntungkan", () => {
    const ask = (cash: number) => {
      const g = set();
      g.act("a", { t: "trade", target: "b", give: [], get: [5], cash });
      g.bot("b");
      return g.own[5].p;
    };
    expect([ask(10), ask(600)]).toEqual([1, 0]);
  });
});

describe("kabar papan", () => {
  const hit = (theme: ThemeId, text: string) => {
    const g = new Juragan(["a", "b"], theme, 0, seeded(1)) as any;
    g.news = {
      i: THEMES[theme].news.findIndex((n) => n.text === text),
      until: 6,
    };
    return g;
  };
  it("keluar tiap 5 putaran, berlaku 2 putaran, dan tidak di putaran terakhir", () => {
    const g = new Juragan(["a", "b"], "normal", 0, seeded(5)) as any,
      seen: number[] = [];
    for (let k = 0; !g.winner && k < 5000; k++) {
      const ev = g.actors.length ? g.bot(g.actors[0]) : g.step();
      if (ev.some((e: any) => e.t === "news")) seen.push(g.round);
      if (g.news) {
        expect(g.news.until - g.round).toBeLessThan(2);
        expect(g.news.until).toBeGreaterThanOrEqual(g.round);
      }
    }
    expect(seen).toEqual([5, 10, 15, 20, 25]);
  });
  it("mengubah sewa, biaya bangun, dan gaji", () => {
    const a = hit("normal", "Musim mudik");
    a.own[5] = { p: 1, level: 0 };
    expect(a.rent(5)).toBe(100);
    const b = hit("normal", "Promo toko bangunan");
    b.own[3] = { p: 0, level: 0 };
    b.players[0].pos = 3;
    b.phase = "offer";
    expect(b.view("a").offer.price).toBe(15);
    const c = hit("wni", "Gaji dobel, bendaharanya lagi jatuh cinta");
    c.players[0].pos = 38;
    c.rng = dice(1, 2);
    expect(c.act("a", { t: "roll" })).toContainEqual({
      t: "pay",
      p: "",
      q: "a",
      n: THEMES.wni.salary * 2,
    });
  });
  it("gratis sewa: tidak bayar, dan ambil alih tetap bayar harga biasa", () => {
    const g = hit("normal", "Kereta mogok nasional");
    g.own[5] = { p: 1, level: 0 };
    g.rng = dice(1, 4);
    g.act("a", { t: "roll" });
    expect([g.players[0].cash, g.players[1].cash, g.turn]).toEqual([
      START_CASH,
      START_CASH,
      "b",
    ]);
    const h = hit("normal", "Musim mudik");
    h.T;
    h.own[3] = { p: 1, level: 1 };
    const usual = h.takeoverCost(3);
    const fx = THEMES.normal.news[3].fx as any,
      on = fx.on;
    fx.on = [0];
    h.news.i = 3;
    try {
      expect([h.rent(3), h.takeoverCost(3)]).toEqual([0, usual]);
    } finally {
      fx.on = on;
    }
  });
});

it("tiap perubahan uang punya event pay yang cocok, dan rekapnya lengkap", () => {
  for (const [k, len] of (["30", "x", "10"] as const).entries())
    for (let i = 0; i < 12; i++) {
      const ids = ["a", "b", "c", "d"].slice(0, 2 + (i % 3)),
        g = new Juragan(
          ids,
          (Object.keys(THEMES) as ThemeId[])[i % Object.keys(THEMES).length],
          i,
          seeded(i * 11 + k),
          len,
        );
      const cash = Object.fromEntries(g.players.map((p) => [p.id, p.cash]));
      for (let n = 0; !g.winner && n < 20000; n++)
        for (const e of g.actors.length ? g.bot(g.actors[0]) : g.step())
          if (e.t === "pay") {
            if (e.p) cash[e.p] -= e.n;
            if (e.q) cash[e.q] += e.n;
          }
      expect(g.players.map((p) => p.cash)).toEqual(ids.map((id) => cash[id]));
      const r = g.recap([...ids].reverse());
      expect(r.chart!.lines.map((l) => l.at(-1))).toEqual(
        [...g.players]
          .reverse()
          .map((p, q) => (p.out ? 0 : g.worth(ids.length - 1 - q))),
      );
      expect(new Set(r.chart!.lines.map((l) => l.length)).size).toBe(1);
      const sum = (label: string) =>
        r.rows.find((x) => x.label === label)!.v.reduce((a, b) => a! + b!, 0);
      expect(sum("Sewa diterima")).toBe(sum("Sewa dibayar"));
    }
});

describe("kartu pasif", () => {
  const draw = (theme: ThemeId, kind: string, f = (_: any) => {}) => {
    const g = new Juragan(["a", "b", "c"], theme, 0, seeded(1)) as any;
    for (const p of g.players) p.card = null;
    const n = THEMES[theme].cards.findIndex((c) => kind in c.fx),
      deck = THEMES[theme].cards[n].deck,
      at = THEMES[theme].board.findIndex(
        (x) => x.t === "card" && x.deck === deck,
      );
    g.rng = dice(1, 2);
    g.decks[deck] = [n];
    g.players[0].pos = (at + 37) % 40;
    f(g);
    g.act("a", { t: "roll" });
    return g;
  };
  it("sewa dobel berakhir di giliranmu berikutnya", () => {
    const g = draw("wni", "boost", (x) => {
      x.own[39] = { p: 0, level: 0 };
    });
    expect([g.rent(39), g.turn]).toEqual([320, "b"]);
    for (const id of ["b", "c"]) {
      g.timeout(id);
      while (g.turn === id) g.timeout(id);
    }
    expect([g.turn, g.rent(39)]).toEqual(["a", 160]);
  });
  it("lewat giliran dan jalan lagi", () => {
    const g = draw("wni", "skip");
    expect(g.turn).toBe("b");
    for (const id of ["b", "c"]) while (g.turn === id) g.timeout(id);
    expect([g.turn, g.round]).toEqual(["b", 2]);
    expect(draw("wni", "again").turn).toBe("a");
  });
  it("tukar tempat, lahan kosong, dan uang antar pemain", () => {
    const s = draw("wni", "swap", (g) => {
      g.players[1].pos = 25;
      g.players[2].jailed = true;
    });
    expect([s.players[0].pos, s.players[1].pos]).toEqual([25, 1]);
    const v = draw("normal", "vacant", (g) => {
      g.own[3] = { p: 1, level: 0 };
    });
    expect([v.players[0].pos, v.phase]).toEqual([5, "offer"]);
    const rob = draw("corporate", "rob", (g) => {
      g.players[2].cash = 3000;
    });
    expect([rob.players[0].cash, rob.players[2].cash]).toEqual([1600, 2900]);
    const alms = draw("corporate", "alms", (g) => {
      g.players[1].cash = 10;
    });
    expect([alms.players[0].cash, alms.players[1].cash]).toEqual([1425, 85]);
    const all = draw("corporate", "all");
    expect([all.pot, ...all.players.map((p: any) => p.cash)]).toEqual([
      75, 1475, 1475, 1475,
    ]);
  });
  it("semua kehilangan satu rumah, landmark aman; kartu aksi bisa hilang atau didapat", () => {
    const q = draw("it", "quakeAll", (g) => {
      g.own[39] = { p: 0, level: 4 };
      g.own[37] = { p: 0, level: 2 };
      g.own[1] = { p: 1, level: 1 };
    });
    expect([q.own[39].level, q.own[37].level, q.own[1].level]).toEqual([
      4, 1, 0,
    ]);
    expect(
      draw("it", "drop", (g) => {
        g.players[0].card = "tolak";
      }).players[0].card,
    ).toBe(null);
    expect(draw("it", "action").players[0].card).toBeTruthy();
    expect(
      draw("it", "action", (g) => {
        g.players[0].card = "tolak";
      }).phase,
    ).toBe("swap");
  });
});

describe("Hidup Warga +62", () => {
  const draw = (kind: string, f = (_: any) => {}) => {
    const g = new Juragan(["a", "b", "c"], "wni", 0, seeded(1)) as any,
      t = THEMES.wni,
      n = t.cards.findIndex((c) => kind in c.fx),
      deck = t.cards[n].deck;
    g.players[0].pos =
      (t.board.findIndex((x) => x.t === "card" && x.deck === deck) + 37) % 40;
    g.rng = dice(1, 2, 4, 5, 6);
    g.decks[deck] = [n];
    f(g);
    return [g, g.act("a", { t: "roll" })] as const;
  };
  it("petak Nasib dan Keluh Kesah mengambil dari tumpukannya sendiri", () => {
    for (const deck of [0, 1]) {
      const g = new Juragan(["a", "b"], "wni", 0, seeded(3)) as any,
        pile = g.fill(deck).filter((c: any) => typeof c === "number");
      expect(pile).toHaveLength(20);
      expect(pile.every((c: number) => THEMES.wni.cards[c].deck === deck)).toBe(
        true,
      );
    }
    const [g, ev] = draw("seize");
    expect(ev).toContainEqual({
      t: "card",
      p: "a",
      text: THEMES.wni.cards.find((c) => "seize" in c.fx)!.text,
      deck: 1,
    });
    expect(g.decks[0]).toEqual([]);
  });
  it("Easy dan Hardcore: papan, kartu, modal, gaji, dan pajaknya beda", () => {
    const [easy, hard] = (["sawit", "wni"] as const).map(
      (x) => new Juragan(["a", "b"], x, 0, seeded(1)) as any,
    );
    expect(
      [easy, hard].map((g) => [
        g.players[0].cash,
        THEMES[g.theme as ThemeId].family,
      ]),
    ).toEqual([
      [2500, "Hidup Warga +62"],
      [1000, "Hidup Warga +62"],
    ]);
    for (const [g, tax] of [
      [easy, 50],
      [hard, 150],
    ] as const) {
      const t = THEMES[g.theme as ThemeId];
      g.players[0].pos = t.board.findIndex((x) => x.t === "tax") - 3;
      g.rng = dice(1, 2);
      g.act("a", { t: "roll" });
      expect([g.players[0].cash, g.pot]).toEqual([t.start - tax, tax]);
    }
    expect(GAMES.juragan.modes).toContain("sawit-10");
  });
  it("Hardcore: antre tiga giliran sebelum bebas sendiri", () => {
    const g = new Juragan(["a", "b"], "wni", 0, seeded(1)) as any;
    Object.assign(g.players[0], { pos: 10, jailed: true });
    const held = [1, 2, 3].map(() => {
      g.cur = 0;
      g.phase = "roll";
      g.rng = dice(1, 2);
      g.act("a", { t: "roll" });
      return g.players[0].jailed;
    });
    expect(held).toEqual([true, true, false]);
  });
  it("semua lawan dilewati, gilirannya kembali ke kamu", () => {
    const [g] = draw("freeze");
    expect([g.turn, g.round, g.players.map((p: any) => p.skip)]).toEqual([
      "a",
      2,
      [false, false, false],
    ]);
  });
  it("semua nyasar kecuali yang tertahan, tanpa bayar sewa", () => {
    const [g] = draw("scatter", (g) => {
      Object.assign(g.players[2], { pos: 10, jailed: true });
      for (let i = 1; i < 40; i++)
        if ("price" in THEMES.wni.board[i]) g.own[i] = { p: 1, level: 1 };
    });
    expect(g.players.map((p: any) => p.pos)).toEqual([23, 30, 10]);
    expect(g.players.map((p: any) => p.cash)).toEqual([1150, 1000, 1000]); // gaji karena kartunya di petak 1
  });
  it("uang dua pemain dibagi rata", () => {
    const [g] = draw("even", (g) => {
      g.players[1].cash = 100;
      g.players[2].cash = 501;
    }); // yang terpilih c
    expect(g.players.map((p: any) => p.cash)).toEqual([826, 100, 825]);
  });
  it("jalur tol mengambil petak kosong termurah, bangunan aman", () => {
    const [g] = draw("seize", (g) => {
      g.own[2] = { p: 0, level: 1 };
      g.own[39] = { p: 0, level: 0 };
      g.own[6] = { p: 0, level: 0 };
      g.own[4] = { p: 0, level: 0 };
    });
    expect(Object.keys(g.own)).toEqual(["2", "4", "39"]);
    expect(g.players[0].cash).toBe(1050);
  });
});

describe("mode Kilat", () => {
  const kilat = (theme: ThemeId, n: number, seed: number) =>
    new Juragan(["a", "b", "c", "d"].slice(0, n), theme, 0, seeded(seed), "10");
  it("tiap pemain dapat satu petak dari tiap kelas harga, dan kekayaan awalnya sama", () => {
    for (const theme of Object.keys(THEMES) as ThemeId[])
      for (let i = 0; i < 40; i++) {
        const n = 2 + (i % 3),
          g = kilat(theme, n, i),
          own = Object.entries(g.own);
        expect(own).toHaveLength(n * KILAT.deal.length);
        g.players.forEach((x, p) => {
          const groups = own
            .filter(([, o]) => o.p === p && o.level === 0)
            .map(([k]) => {
              const t = THEMES[theme].board[+k];
              return t.t === "prop" ? t.group : -1;
            })
            .sort((a, b) => a - b);
          expect(groups.map((v, k) => KILAT.deal[k].includes(v))).toEqual(
            KILAT.deal.map(() => true),
          );
          expect([g.worth(p), x.cash > 0]).toEqual([
            kilatWorth(THEMES[theme]),
            true,
          ]);
        });
      }
  });
  it("petaknya diundi, dan mode lain tetap mulai kosong dengan modal biasa", () => {
    expect(
      new Set(
        [1, 2, 3, 4, 5].map((s) => Object.keys(kilat("kos", 4, s).own).join()),
      ).size,
    ).toBeGreaterThan(1);
    for (const len of ["20", "30", "x"] as const) {
      const g = new Juragan(["a", "b"], "jakarta", 0, seeded(1), len);
      expect([
        Object.keys(g.own).length,
        ...g.players.map((p) => p.cash),
      ]).toEqual([0, START_CASH, START_CASH]);
    }
  });
  it("berhenti setelah 10 putaran, dan grafiknya mulai dari kekayaan awal", () => {
    for (const theme of Object.keys(THEMES) as ThemeId[]) {
      const g = kilat(theme, 4, 7);
      for (let k = 0; !g.winner; k++) {
        if (k > 2000) throw new Error("macet");
        if (g.actors.length) g.bot(g.actors[0]);
        else g.step();
      }
      const lines = g.recap(["a", "b", "c", "d"]).chart!.lines;
      // Dungeon boleh selesai lebih cepat kalau naganya tumbang
      const end = g.view("a").khas.naga?.slayer ? g.round : KILAT.rounds;
      expect([g.round, ...lines.map((l) => l[0]), lines[0].length]).toEqual([
        end,
        ...lines.map(() => kilatWorth(THEMES[theme])),
        end + 1,
      ]);
    }
  });
  it("lobby menerima tema baru dan Kilat, dan bawaannya tetap 30 putaran", () => {
    const { modes, create } = GAMES.juragan;
    expect(modes[0]).toBe("normal-30");
    for (const m of [
      "kos-30",
      "jakarta-30",
      "kos-10",
      "jakarta-10",
      "normal-10",
    ])
      expect(modes).toContain(m);
    expect(
      create(["a", "b"], "jakarta-10", 0, seeded(1)).view("a"),
    ).toMatchObject({ theme: "jakarta", rounds: KILAT.rounds });
  });
});

describe("akhir permainan", () => {
  it("tiap tema punya papan dan kartu sendiri, tapi pojok dan lahannya setara", () => {
    const all = Object.values(THEMES),
      maps = new Set<string>(),
      sets = new Set<string>();
    for (const t of all) {
      expect(t.board).toHaveLength(40);
      expect(t.tiles).toHaveLength(40);
      expect([0, 10, 20, 30].map((i) => t.board[i].t)).toEqual([
        "start",
        "jail",
        "free",
        "gotojail",
      ]);
      expect(
        t.board
          .filter((x) => x.t === "prop")
          .map((x) => (x.t === "prop" ? x.price : 0))
          .sort((a, b) => a - b),
      ).toEqual([
        60, 60, 100, 100, 120, 140, 140, 160, 180, 180, 200, 220, 220, 240, 260,
        260, 280, 300, 300, 320, 350, 400,
      ]);
      for (const kind of ["station", "util", "card", "tax"])
        expect(t.board.some((x) => x.t === kind)).toBe(true);
      for (const c of t.cards)
        if ("to" in c.fx) expect(c.fx.to).toBeGreaterThanOrEqual(0);
      maps.add(t.board.map((x) => x.t + ("group" in x ? x.group : "")).join());
      sets.add(JSON.stringify(t.cards.map((c) => c.fx)));
    }
    expect([maps.size, sets.size]).toEqual([all.length, all.length]);
    const texts = all.flatMap((t) => t.cards.map((c) => c.text));
    expect(new Set(texts).size).toBe(texts.length);
  });
  it("listrik dan air: sewa kelipatan dadu", () => {
    const g = game([5, 5, 1, 1]);
    g.own[12] = { p: 1, level: 0 };
    g.players[0].pos = 2;
    g.act("a", { t: "roll" });
    expect(g.players[1].cash).toBe(START_CASH + 40);
    expect(g.view("a").own[0].rent).toBe(4);
    g.own[28] = { p: 1, level: 0 };
    expect(g.rent(12)).toBe(100);
  });
  it("putaran habis: berhenti dulu, baru yang paling kaya diumumkan", () => {
    const g = game([1, 2, 1, 2]);
    (g as any).rounds = 20;
    g.round = 20;
    g.players[1].cash = 5000;
    g.act("a", { t: "roll" });
    g.act("a", { t: "skip" });
    g.act("b", { t: "roll" });
    g.act("b", { t: "skip" });
    expect([g.winner, g.actors.length]).toEqual([null, 0]);
    expect(() => g.act("a", { t: "roll" })).toThrow();
    g.step();
    expect(g.winner).toBe("b");
  });
  it("sampai bangkrut: gaji berhenti dan sewa naik", () => {
    expect([heat(DRY - 1), heat(DRY), heat(DRY + 5)]).toEqual([1, 2, 3]);
    const g = game([1, 2]);
    (g as any).rounds = null;
    g.round = DRY;
    g.players[0].pos = 38;
    g.own[5] = { p: 1, level: 0 };
    expect(g.rent(5)).toBe(100);
    g.act("a", { t: "roll" });
    expect(g.players[0].cash).toBe(START_CASH);
  });
});

it("simulasi bot di semua tema selesai tanpa uang negatif", () => {
  let rounds = 0,
    ko = 0,
    n = 0;
  for (const theme of Object.keys(THEMES) as ThemeId[])
    for (let i = 0; i < 100; i++) {
      const g = new Juragan(
        ["a", "b", "c", "d"].slice(0, 2 + (i % 3)),
        theme,
        i,
        seeded(i * 13 + 5),
        LENGTHS[i % LENGTHS.length],
      );
      for (let k = 0; !g.winner; k++) {
        if (k > 5000) throw new Error("macet");
        if (g.actors.length) {
          if (k % 11 === 5) g.timeout(g.actors[0]);
          else g.bot(g.actors[0]);
        } else g.step();
        if (Object.values(g.own).some((o) => o.level < 0 || o.level > 4))
          throw new Error("tingkat aneh");
        for (const p of g.players) {
          const v = JSON.stringify({ ...g.view(p.id), hand: null });
          if (/"hand":"/.test(v)) throw new Error("kartu bocor");
        }
        if (g.players.some((p) => p.cash < 0 || !Number.isInteger(p.cash)))
          throw new Error("uang aneh");
        if (Object.values(g.own).some((o) => g.players[o.p].out))
          throw new Error("milik pemain bangkrut");
      }
      if (g.rounds) expect(g.round).toBeLessThanOrEqual(g.rounds);
      else if (!g.view("a").khas.naga?.slayer)
        expect(g.players.filter((p) => !p.out)).toHaveLength(1);
      const w = g.players.findIndex((p) => p.id === g.winner);
      // Di Dungeon pukulan terakhir ke naga menang, sekaya apa pun lawannya
      if (g.view("a").khas.naga?.slayer) {
        expect(g.winner).toBe(g.view("a").khas.naga!.slayer);
        expect(g.live!.boss.hp).toBe(0);
      } else
        expect(g.worth(w)).toBe(
          Math.max(...g.players.map((p, k) => (p.out ? 0 : g.worth(k)))),
        );
      rounds += g.round;
      ko += g.players.filter((p) => p.out).length;
      n++;
    }
  console.log("rata-rata putaran", rounds / n, "bangkrut per game", ko / n);
}, 40_000);
