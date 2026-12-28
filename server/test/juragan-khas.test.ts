import { describe, expect, it } from "vitest";
import { THEMES, type ThemeId } from "../src/juragan-data.js";
import {
  areaRent,
  dayOf,
  inflation,
  seasonOf,
  springs,
  wade,
} from "../src/juragan-khas.js";
import { Juragan } from "../src/juragan.js";
import { decode, encode } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const dice =
  (...ds: number[]) =>
  () =>
    ((ds.length ? ds.shift()! : 1) - 0.5) / 6;
const game = (theme: ThemeId, n = 2) =>
  new Juragan(["a", "b", "c", "d"].slice(0, n), theme, 0, seeded(1)) as any;
/** Lempar 1 dan 2 dari tiga petak sebelum tujuan */
const step = (g: any, to: number) => {
  g.players[g.cur].pos = (to + 37) % 40;
  g.rng = dice(1, 2);
  return g.act(g.turn, { t: "roll" });
};
const cash = (g: any) => g.players.map((p: any) => p.cash);

describe("mekanik khas", () => {
  it("IT: petak down tanpa sewa, pemilik bayar hotfix, lawan memperbaiki dan dapat hadiah", () => {
    const g = game("it");
    g.own[39] = { p: 0, level: 1 };
    g.round = 3;
    g.dawn();
    expect([g.rent(39), g.view("a").khas.down, g.view("b").khas.fix]).toEqual([
      0,
      [39],
      [],
    ]);
    const { cost } = g.view("a").khas.fix[0];
    expect(() => g.act("a", { t: "fix", tile: 1 })).toThrow();
    g.act("a", { t: "fix", tile: 39 });
    expect([g.rent(39) > 0, g.players[0].cash, g.turn]).toEqual([
      true,
      1500 - cost,
      "a",
    ]);
    g.K.down[39] = 9;
    g.cur = 1;
    step(g, 39);
    expect([g.players[1].cash, g.view("a").khas.down]).toEqual([1575, []]);
  });
  it("IT: utilitas yang down menyeret lahan terdekat, dan pulih sendiri", () => {
    const g = game("it");
    g.own[3] = { p: 0, level: 0 };
    g.round = 3;
    g.rng = () => 0;
    g.dawn();
    expect(Object.keys(g.K.down)).toEqual(["3"]);
    g.K.down = {};
    g.own[2] = { p: 1, level: 0 };
    g.own[39] = { p: 1, level: 0 };
    g.incident();
    expect(Object.keys(g.K.down)).toEqual(["2", "3"]);
    g.round = 8;
    g.dawn();
    expect(g.K.down).toEqual({});
  });
  it("Jakarta: banjir menghabiskan 2 langkah, tidak pernah mundur", () => {
    expect([
      wade([12], 10, 7),
      wade([12], 10, 3),
      wade([12], 10, 2),
      wade([12, 13], 10, 7),
      wade([], 10, 7),
    ]).toEqual([5, 2, 2, 3, 7]);
    const g = game("jakarta");
    g.K.down = { 12: 9 };
    g.players[0].pos = 10;
    g.rng = dice(3, 4);
    g.act("a", { t: "roll" });
    expect(g.players[0].pos).toBe(15);
  });
  it("Anak Kos: kalender mengubah sewa, biaya bangun, dan pajak", () => {
    expect([1, 2, 3, 5, 6, 7].map((r) => [dayOf(r), seasonOf(r)])).toEqual([
      [1, "muda"],
      [6, "muda"],
      [11, "biasa"],
      [21, "tua"],
      [26, "tua"],
      [1, "muda"],
    ]);
    const g = game("kos"),
      usual = (i: number) => {
        g.own[i] = { p: 1, level: 0 };
        return g.rent(i);
      };
    g.round = 3;
    const food = usual(1),
      room = usual(39);
    g.round = 5;
    expect([g.rent(1), g.rent(39)]).toEqual([
      Math.round((food * 0.5) / 5) * 5,
      Math.round((room * 1.5) / 5) * 5,
    ]);
    step(
      g,
      THEMES.kos.board.findIndex((t) => t.t === "tax"),
    );
    expect(g.players[0].cash).toBe(1350);
    g.round = 1;
    expect(g.cost(39, 1)).toBe(160);
  });
  it("Anak Kos: kasbon menunda sewa, mengurangi kekayaan, dan dipotong waktu lewat Start", () => {
    const g = game("kos");
    g.round = 3;
    g.own[39] = { p: 1, level: 0 };
    g.own[1] = { p: 1, level: 0 };
    const [a, b] = [g.worth(0), g.worth(1)],
      n = g.rent(1);
    step(g, 1); // lewat Start dulu, jadi dapat gaji
    expect(g.view("a").rent).toEqual({
      n,
      to: "b",
      card: false,
      kasbon: n * 1.2,
    });
    expect(() => g.act("a", { t: "card" })).toThrow();
    g.act("a", { t: "kasbon" });
    expect([g.phase, g.turn, g.worth(0), g.worth(1)]).toEqual([
      "roll",
      "b",
      a + 200 - n * 1.2,
      b + n * 1.2,
    ]);
    g.cur = 0;
    step(g, 1);
    expect([g.K.kasbon[0], g.players[1].cash]).toEqual([null, 1500 + n * 1.2]);
  });
  it("Corporate: KPI cuma dilihat pemiliknya, lulus dapat bonus, gagal kena SP1", () => {
    const g = game("corporate");
    g.K.kpi = [
      { id: "tabung", goal: 500, from: 0 },
      { id: "bangun", goal: 1, from: 0 },
    ];
    expect(g.view("a").khas.kpi).toMatchObject({
      id: "tabung",
      have: 1500,
      until: 5,
    });
    expect(JSON.stringify(g.view("a"))).not.toContain('bangun"');
    g.round = 6;
    g.review();
    expect([cash(g), g.K.free, g.K.warned]).toEqual([
      [1700, 1500],
      [true, false],
      [false, true],
    ]);
    step(
      g,
      THEMES.corporate.board.findIndex((t) => t.t === "tax"),
    );
    // Kebetulan pajaknya di petak 2, jadi gaji ikut masuk dan pajaknya gratis
    expect([g.players[0].cash, g.K.free[0]]).toEqual([1900, false]);
    g.players[1].pos = 38;
    g.rng = dice(1, 1);
    g.cur = 1;
    g.phase = "roll";
    g.act("b", { t: "roll" });
    expect([g.players[1].cash, g.K.warned[1]]).toEqual([1600, false]);
  });
  it("WNI: inflasi menaikkan sewa, biaya, nilai bangunan, dan pajak", () => {
    expect([1, 4, 5, 15, 25, 90].map(inflation)).toEqual([
      1, 1, 1.2, 1.6, 2, 2,
    ]);
    const g = game("wni");
    g.own[39] = { p: 0, level: 1 };
    const rent = g.rent(39),
      build = g.assets(0).build,
      cost = g.cost(39, 2);
    g.round = 25;
    expect([g.rent(39), g.assets(0).build, g.cost(39, 2)]).toEqual([
      rent * 2,
      build * 2,
      cost * 2,
    ]);
  });
  it("WNI: pinjol dipotong tiap lewat Start, mengurangi kekayaan, dan disita kalau telat", () => {
    const g = game("wni");
    g.act("a", { t: "pinjol" });
    expect([g.players[0].cash, g.worth(0), g.turn]).toEqual([1300, 900, "a"]);
    expect(() => g.act("a", { t: "pinjol" })).toThrow();
    step(g, 2);
    if (g.phase === "offer") g.act("a", { t: "skip" });
    expect([g.players[0].cash, g.K.pinjol[0].left]).toEqual([1250, 200]);
    g.own[39] = { p: 0, level: 4 };
    g.own[37] = { p: 0, level: 1 };
    g.players[0].cash = 50;
    g.round = 10;
    g.dawn();
    expect([g.players[0].cash, g.K.pinjol[0], g.own[37], !!g.own[39]]).toEqual([
      0,
      null,
      undefined,
      true,
    ]);
  });
  it("WNI: pinjol bisa menutup tagihan", () => {
    const g = game("wni");
    g.own[39] = { p: 1, level: 0 };
    g.players[0].cash = 10;
    step(g, 39);
    expect([g.phase, g.view("a").khas.borrow, g.view("b").khas.borrow]).toEqual(
      ["debt", true, false],
    );
    const n = g.debt.n;
    g.act("a", { t: "pinjol" });
    expect([g.debt, g.players[0].cash]).toEqual([null, 310 - n]);
  });
  it("Arcade: taruhan menang dobel, kalah bayar, dan rekor pindah tangan", () => {
    const g = game("arcade"),
      mini = g.B.findIndex((t: any) => t.t === "mini");
    step(g, mini);
    g.act("a", { t: "stake" });
    expect(() => g.act("a", { t: "stake" })).toThrow();
    g.act("a", { t: "mini", score: 3 });
    expect([cash(g), g.live.tickets, g.view("b").khas.records]).toEqual([
      [2000, 1500],
      [3, 0],
      [{ tile: mini, id: "a" }],
    ]);
    step(g, mini);
    g.act("b", { t: "stake" });
    g.act("b", { t: "mini", score: 1 });
    expect([cash(g), g.live.tickets]).toEqual([
      [2030, 1650],
      [3, 0],
    ]);
    g.cur = 1;
    step(g, mini);
    g.act("b", { t: "mini", score: 3 });
    expect([g.live.tickets, g.K.record[g.N[mini]]]).toEqual([[3, 4], 1]);
  });
  it("Gunung: tanggul menghapus tanda, dan tetangga lava sewanya 1,5x", () => {
    const g = game("gunung");
    g.own[39] = { p: 0, level: 0 };
    g.live.warn = [39, 1];
    expect(() => g.act("a", { t: "dam", tile: 1 })).toThrow();
    g.act("a", { t: "dam", tile: 39 });
    expect([g.live.warn, g.players[0].cash]).toEqual([[1], 1425]);
    const usual = g.rent(39);
    g.erupt();
    expect([
      springs(g.B).sort((x, y) => x - y),
      g.rent(39),
      areaRent("gunung", g.B, 1, 39),
    ]).toEqual([[3, 39], usual * 1.5, 1.5]);
  });
  it("Bajak Laut: bintang menambah rampasan, dan habis kalau dirampok", () => {
    const g = game("bajak");
    g.live.treasure = 30;
    g.K.bounty = [2, 1];
    g.players[0].pos = 5;
    g.players[1].pos = 7;
    g.rng = dice(1, 2);
    g.act("a", { t: "roll" });
    expect([g.players[1].cash, g.K.bounty]).toEqual([
      1500 - 60 - 20 - 20,
      [3, 0],
    ]);
  });
  it("Zombie: demam sampai sembuh, sarang satu warna, dan vaksin di klinik lawan", () => {
    const g = game("zombie");
    g.live.sick = [1, 3];
    expect(g.view("a").khas.nest).toEqual([1, 3]);
    g.own[3] = { p: 1, level: 0 };
    step(g, 3);
    expect([g.players[0].cash, g.live.bitten[0], g.K.carry[0]]).toEqual([
      1500 - 100,
      true,
      true,
    ]);
    g.own[4] = { p: 1, level: 0 };
    g.cur = 0;
    g.phase = "roll";
    step(g, 4);
    expect(g.live.sick).toEqual([1, 3]); // klinik kebal
    g.cur = 0;
    g.phase = "roll";
    const [a, b] = cash(g);
    expect(g.view("a").khas.vaccine).toBe(true);
    g.act("a", { t: "vaccine" });
    expect([cash(g), g.live.bitten[0]]).toEqual([[a - 50, b + 50], false]);
    g.cur = 1;
    g.phase = "roll";
    const had = g.players[1].cash;
    step(g, 3);
    expect([g.live.sick, g.players[1].cash]).toEqual([[1], had - 50]);
  });
  it("Luar Angkasa: arah putaran sesuai pengumuman", () => {
    const g = game("orbit"),
      name = g.N[5];
    g.K.spin = -1;
    g.round = 2;
    expect(g.view("a").khas.spin).toEqual({ dir: -1, at: 3 });
    g.rotate();
    expect(g.N[2]).toBe(name);
  });
  it.each([
    "it",
    "jakarta",
    "kos",
    "corporate",
    "wni",
    "arcade",
    "gunung",
    "dungeon",
    "bajak",
    "zombie",
    "orbit",
  ] as const)(
    "%s: ronde lama tanpa mekanik khas tetap jalan, dan yang baru utuh setelah disimpan",
    (theme) => {
      const rng = seeded(9),
        g = new Juragan(["a", "b", "c"], theme, 0, rng) as any,
        go = (x: any, n: number) => {
          for (let i = 0; i < n && !x.winner; i++) {
            const a = x.actors[0];
            if (a) x.bot(a);
            else x.step();
          }
        };
      go(g, 60);
      const back = decode<any>(encode(g, rng), rng);
      expect(back.view("a")).toEqual(g.view("a"));
      delete back.khas;
      back.view("a");
      go(back, 2000);
      expect(back.winner).not.toBeNull();
    },
  );
});
