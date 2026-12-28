import { describe, expect, it } from "vitest";
import { Padang } from "../src/padang.js";
import {
  billOf,
  DISH_IDS,
  DISHES,
  PER_RICE,
  TRAY,
  type Dish,
} from "../src/padang-cards.js";
import { duel } from "./duel.js";
import { seeded } from "./rng.js";

const ids = (n: number) => "abcdef".slice(0, n).split("");
const total = (plate: Dish[], shared = false) => billOf(plate, shared).total;
/** Meja dengan isi baki yang ditentukan */
const make = (trays: Dish[][], rounds = 3) => {
  const g = new Padang(ids(trays.length), rounds, seeded(3));
  g.trays = trays.map((t, i) => ({
    seen: [ids(6)[i]],
    cards: t.map((kind, k) => ({ id: `${ids(6)[i]}${k}`, kind })),
  }));
  return g;
};
const pick = (g: Padang, id: string, ...cards: string[]) =>
  g.act(id, { t: "pick", ids: cards });

describe("hitungan piring", () => {
  it("lauk butuh nasi, dan yang paling mahal duluan yang kebagian", () => {
    expect(total([])).toBe(0);
    expect(total(["rendang", "ayam"])).toBe(9);
    expect(total(["ayam", "ayam", "rendang"])).toBe(4 + 5 + 1);
    expect(total(["ayam", "ayam", "rendang", "nasi"])).toBe(13);
    expect(billOf(["ayam", "ayam", "rendang"], false).seated).toHaveLength(
      PER_RICE,
    );
  });
  it("kepala kakap mahal kalau sendirian saja", () => {
    expect(total(["kakap"])).toBe(9);
    expect(total(["kakap"], true)).toBe(3);
  });
  it("sayur dihitung per macam, perkedel per tumpukan tiga", () => {
    expect([
      total(["timun"]),
      total(["timun", "nangka"]),
      total(["timun", "nangka", "singkong"]),
    ]).toEqual([1, 4, 9]);
    expect(total(["timun", "timun", "nangka"])).toBe(5);
    expect(
      [1, 2, 3, 4, 5].map((n) => total(Array(n).fill("perkedel"))),
    ).toEqual([1, 4, 9, 10, 13]);
  });
  it("sambal dan kerupuk mengikuti lauk yang kebagian nasi", () => {
    expect(total(["sambal", "kerupuk"])).toBe(0);
    expect(total(["rendang", "ayam", "ayam", "sambal"])).toBe(9 + 1 + 2);
    expect(total(["ayam", "ayam", "kerupuk"])).toBe(9);
    expect(total(["ayam", "rendang", "kerupuk"])).toBe(11);
  });
  it("lebih dari tiga cabai mengurangi poin, es teh mendinginkan", () => {
    expect(billOf(["dendeng", "rendang"], false)).toMatchObject({
      hot: 3,
      burn: 0,
      total: 12,
    });
    expect(billOf(["dendeng", "dendeng"], false)).toMatchObject({
      hot: 4,
      burn: 2,
      total: 12,
    });
    expect(billOf(["dendeng", "dendeng", "esteh"], false)).toMatchObject({
      hot: 2,
      burn: 0,
      total: 15,
    });
    expect(billOf(["esteh"], false).hot).toBe(0);
  });
  it("jumlah barisnya selalu sama dengan totalnya, dan tumpukannya cukup", () => {
    const rng = seeded(4);
    for (let i = 0; i < 300; i++) {
      const b = billOf(
        Array.from(
          { length: 1 + Math.floor(rng() * 10) },
          () => DISH_IDS[Math.floor(rng() * DISH_IDS.length)],
        ),
        rng() < 0.5,
      );
      expect(b.lines.reduce((a, l) => a + l.v, 0)).toBe(b.total);
    }
    const all = DISH_IDS.reduce((a, k) => a + DISHES[k].n, 0);
    for (const [n, size] of Object.entries(TRAY))
      expect(all).toBeGreaterThanOrEqual(Number(n) * size);
  });
});

describe("jalannya babak", () => {
  it("dibuka bersamaan, lalu bakinya digeser", () => {
    const g = make([
      ["rendang", "timun"],
      ["ayam", "nasi"],
      ["kerupuk", "esteh"],
    ]);
    expect(g.actors).toEqual(["a", "b", "c"]);
    for (const m of [
      null,
      { t: "pick" },
      { t: "pick", ids: [] },
      { t: "pick", ids: ["b0"] },
      { t: "pick", ids: ["a0", "a0"] },
      { t: "ok" },
    ])
      expect(() => g.act("a", m)).toThrow();
    expect(() => pick(g, "z", "a0")).toThrow("tidak ikut");
    expect(pick(g, "a", "a0")).toEqual([]);
    pick(g, "a", "a1"); // berubah pikiran
    pick(g, "b", "b0");
    expect(g.actors).toEqual(["c"]);
    expect(g.players[0].plate).toEqual([]);
    const ev = pick(g, "c", "c0");
    expect(ev[0]).toMatchObject({ t: "padang", do: "serve" });
    expect(g.players.map((p) => p.plate[0].kind)).toEqual([
      "timun",
      "ayam",
      "kerupuk",
    ]);
    expect(g.view("b").tray.map((c) => c.kind)).toEqual(["rendang"]);
    expect(g.view("b").from).toBe("a");
    expect(g.view("b").to).toBe("c");
  });
  it("tambuah cuma sekali, dan baki yang habis duluan tidak membuat macet", () => {
    const g = make([
      ["rendang", "timun"],
      ["ayam", "nasi"],
    ]);
    pick(g, "a", "a0", "a1");
    pick(g, "b", "b0");
    expect(g.players[0].plate).toHaveLength(2);
    expect(g.actors).toEqual(["a"]); // bakinya b kosong
    expect(() => pick(g, "b", "b1")).toThrow();
    pick(g, "a", "b1");
    expect(g.phase).toBe("bill");
    g.step();
    expect(() =>
      g.act("a", {
        t: "pick",
        ids: g.trays[0].cards.slice(0, 2).map((c) => c.id),
      }),
    ).toThrow("Tambuah");
  });
  it("hitungan dilewati kalau semua orang sudah menekan lanjut; babak berikutnya berbalik arah", () => {
    const g = make([["rendang"], ["ayam"], ["nasi"]]);
    g.crew(["c"], []);
    pick(g, "a", "a0");
    pick(g, "b", "b0");
    pick(g, "c", "c0");
    expect(g.players.map((p) => p.scores)).toEqual([[5], [4], [0]]);
    expect(g.actors).toEqual([]);
    g.act("a", { t: "ok" });
    expect(g.round).toBe(1);
    g.act("b", { t: "ok" });
    expect(g.round).toBe(2);
    expect(g.view("a").to).toBe("c");
    expect(g.players.every((p) => !p.plate.length)).toBe(true);
  });
  it("seri: yang cabainya paling sedikit menang", () => {
    const g = make(
      [
        ["rendang", "dendeng"],
        ["ayam", "kakap"],
      ],
      1,
    );
    g.players[0].plate = [{ id: "x", kind: "rendang" }];
    g.players[1].plate = [
      { id: "y", kind: "ayam" },
      { id: "z", kind: "timun" },
    ];
    g.trays.forEach(
      (t) => (t.cards = [{ id: `${t.seen[0]}t`, kind: "timun" }]),
    );
    g.players[1].plate.pop();
    g.players[1].plate.push({ id: "z", kind: "esteh" });
    pick(g, "a", "at");
    pick(g, "b", "bt");
    expect(g.players.map((p) => p.scores[0])).toEqual([6, 6]);
    g.step();
    expect(g.winner).toBe("b");
  });
  it("pilihan yang belum dibuka dan isi baki lain tidak pernah terkirim", () => {
    const g = new Padang(ids(4), 3, seeded(8));
    g.bot("b");
    const seen = JSON.stringify(g.view("a"));
    const t = g.trays[1].cards,
      x = g.trays[2].cards;
    g.trays[1].cards = x;
    g.trays[2].cards = t;
    g.players[1].pick = [x[0].id];
    expect(JSON.stringify(g.view("a"))).toBe(seen);
  });
  it("selesai untuk 2 sampai 6 pemain, tidak ada kartu yang hilang", () => {
    for (let s = 0; s < 100; s++) {
      const n = 2 + (s % 5),
        g = new Padang(ids(n), s % 2 ? 3 : 2, seeded(s));
      let k = 0;
      for (; k < 500 && !g.winner; k++) {
        if (g.actors.length) {
          if (s % 7 === 0) g.timeout(g.actors[0]);
          else g.bot(g.actors[0], s % 3 ? "sedang" : "mudah");
        } else g.step();
        const cards = [
          ...g.players.flatMap((p) => p.plate),
          ...g.trays.flatMap((t) => t.cards),
        ];
        expect(cards).toHaveLength(n * TRAY[n]);
        expect(new Set(cards.map((c) => c.id)).size).toBe(cards.length);
      }
      expect(g.winner).toBeTruthy();
    }
  });
  it("Sedang lebih kuat dari Mudah", () =>
    expect(duel("padang", "sedang", "mudah", 200).share).toBeGreaterThan(0.33));
});
