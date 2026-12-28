import { describe, expect, it } from "vitest";
import { Permata } from "../src/permata.js";
import {
  boxOf,
  CARDS,
  EACH,
  fits,
  freeOf,
  KINDS,
  needOfCard,
  ORDERS,
  payGap,
  quote,
  total,
  TRAY_MAX,
  type Purse,
} from "../src/permata-cards.js";
import { seeded } from "./rng.js";

const ids = (n: number) => ["a", "b", "c", "d"].slice(0, n);
const purse = (x: Partial<Purse> = {}): Purse => ({
  gems: [0, 0, 0, 0, 0],
  cut: [0, 0, 0, 0, 0],
  perks: [],
  types: [0, 0, 0, 0],
  crew: 0,
  ...x,
});
/** Kartu dengan harga tertentu, tanpa peduli isinya yang lain */
const priced = (...cost: number[]) => ({
  ...CARDS.find((c) => c.row === 1)!,
  cost,
});

describe("harga", () => {
  it("potongan perajin, obral, lalu dua butir pengganti untuk tiap yang kurang", () => {
    const c = priced(3, 1, 0, 0, 0);
    expect(quote(c, purse({ gems: [3, 1, 0, 0, 0] }), 0)).toMatchObject({
      ok: true,
      pay: [3, 1, 0, 0, 0],
      extra: 0,
    });
    expect(
      quote(c, purse({ gems: [1, 1, 0, 0, 0], cut: [2, 0, 0, 0, 0] }), 0),
    ).toMatchObject({ ok: true, pay: [1, 1, 0, 0, 0] });
    expect(quote(c, purse({ gems: [2, 1, 2, 0, 0] }), 0)).toMatchObject({
      ok: true,
      pay: [2, 1, 2, 0, 0],
      extra: 2,
    });
    expect(quote(c, purse({ gems: [2, 1, 1, 0, 0] }), 0)).toMatchObject({
      ok: false,
      lack: 1,
    });
    expect(quote(c, purse({ gems: [2, 1, 1, 0, 0] }), 1)).toMatchObject({
      ok: true,
      pay: [2, 1, 0, 0, 0],
    });
    expect(
      quote(c, purse({ gems: [2, 1, 1, 0, 0], perks: ["penukar"] }), 0),
    ).toMatchObject({ ok: true, extra: 1 });
    expect(
      quote(c, purse({ gems: [3, 0, 0, 0, 0], perks: ["penawar"] }), 0),
    ).toMatchObject({ ok: true, pay: [3, 0, 0, 0, 0] });
  });
  it("usulan bayaran selalu sah, dan bayaran lain ditolak kalau tidak pas", () => {
    const rng = seeded(4),
      n = (k: number) => Math.floor(rng() * k);
    for (let i = 0; i < 4000; i++) {
      const p = purse({
          gems: KINDS.map(() => n(4)),
          cut: KINDS.map(() => n(3)),
          perks: n(2) ? ["penawar"] : n(2) ? ["penukar"] : [],
        }),
        c = CARDS[n(CARDS.length)],
        sale = n(4),
        q = quote(c, p, sale);
      if (!q.ok) {
        expect(q.lack).toBeGreaterThan(0);
        continue;
      }
      expect(payGap(c, p, sale, q.pay)).toBe(0);
      expect(q.pay.every((x, k) => x >= 0 && x <= p.gems[k])).toBe(true);
      expect(total(q.pay) - q.extra).toBeLessThanOrEqual(
        Math.max(0, total(needOfCard(c, p)) - freeOf(c, p, sale)),
      );
    }
    expect(
      payGap(
        priced(3, 0, 0, 0, 0),
        purse({ gems: [2, 5, 0, 0, 0] }),
        0,
        [2, 1, 0, 0, 0],
      ),
    ).toBe(1);
    expect(
      payGap(
        priced(3, 0, 0, 0, 0),
        purse({ gems: [2, 5, 0, 0, 0] }),
        0,
        [2, 3, 0, 0, 0],
      ),
    ).toBe(-1);
  });
});

describe("juragan permata", () => {
  it("mengambil nampan: isinya pindah, nampannya diisi 2, dan yang paling lama ditinggal dapat 1", () => {
    const g = new Permata(ids(2), "normal", 0, seeded(3)),
      before = [...g.players[0].gems],
      tray = [...g.trays[0]],
      rest = g.trays.slice(1).map(total);
    expect(() => g.act("b", { t: "take", at: 0 })).toThrow("Belum giliran");
    expect(() => g.act("a", { t: "take", at: 9 })).toThrow("nampan");
    g.act("a", { t: "take", at: 0 });
    expect(g.players[0].gems).toEqual(before.map((n, i) => n + tray[i]));
    expect(total(g.trays[0])).toBe(2);
    expect(g.trays.slice(1).map(total)).toEqual([rest[0] + 1, rest[1]]);
    expect(g.turn).toBe("b");
  });
  it("kotak penuh: harus mengembalikan butir yang lebih, tidak kurang dan tidak lebih", () => {
    const g = new Permata(ids(2), "normal", 0, seeded(3));
    g.players[0].gems = [8, 0, 0, 0, 0];
    g.trays[0] = [0, 3, 0, 0, 0];
    g.act("a", { t: "take", at: 0 });
    expect(g.phase).toBe("drop");
    expect(g.turn).toBe("a");
    for (const gems of [
      [1, 0, 0, 0, 0],
      [0, 0, 2, 0, 0],
      [3, 0, 0, 0, -1],
      "x",
    ])
      expect(() => g.act("a", { t: "drop", gems })).toThrow("Pilih 2 butir");
    g.act("a", { t: "drop", gems: [2, 0, 0, 0, 0] });
    expect(g.players[0].gems).toEqual([6, 3, 0, 0, 0]);
    expect(g.turn).toBe("b");
  });
  it("kartu paling kanan makin murah sampai laku, lalu potongannya mulai lagi dari 1", () => {
    const g = new Permata(ids(2), "normal", 0, seeded(5)),
      sale = () => g.view("a").sale;
    expect(sale()).toEqual([1, 1]);
    for (let i = 0; i < 2; i++) {
      g.players[g.cur].gems = [0, 0, 0, 0, 0];
      g.act(g.turn, { t: "take", at: 0 });
    }
    expect(sale()).toEqual([2, 2]);
    for (let i = 0; i < 8; i++) {
      g.players[g.cur].gems = [0, 0, 0, 0, 0];
      g.act(g.turn, { t: "take", at: 0 });
    }
    expect(sale()).toEqual([3, 3]);
    g.players[g.cur].gems = [2, 2, 2, 2, 1];
    g.act(g.turn, { t: "buy", row: 0, id: g.rows[0].at(-1) });
    expect(sale()).toEqual([1, 3]);
    expect(g.rows[0].length).toBe(4);
  });
  it("pesanan: yang pertama 4 poin, yang menyusul 2, dan yang rahasia cuma terlihat pemiliknya", () => {
    const g = new Permata(ids(2), "normal", 0, seeded(6)),
      [a, b] = g.players;
    g.orders = [{ k: 9, by: [] }];
    a.secret = 0;
    b.secret = 1; // 6 perajin
    for (const [p, n] of [
      [a, 4],
      [b, 2],
    ] as const) {
      p.crew = 5;
      p.gems = [3, 3, 3, 3, 3];
      const card = CARDS[g.rows[0].find((x) => !CARDS[x].perk)!],
        was = p.points;
      const ev = g.act(p.id, { t: "buy", row: 0, id: card.id });
      expect(p.points).toBe(was + card.points + n);
      expect(ev.some((e) => e.t === "permata" && e.do === "order")).toBe(true);
    }
    expect(g.view("a").players.map((p) => p.secret)).toEqual([0, null]);
    expect(g.view("b").players.map((p) => p.secret)).toEqual([null, 1]);
  });
  it("putaran terakhir diselesaikan dulu, dan poin seri dimenangkan yang kartunya lebih sedikit", () => {
    const g = new Permata(ids(3), "normal", 1, seeded(7));
    g.players[1].points = 40;
    g.players[0].points = 40;
    g.players[1].cards = [1, 2];
    g.players[0].cards = [3];
    g.players.forEach((p) => {
      p.gems = [0, 0, 0, 0, 0];
    });
    g.act("b", { t: "take", at: 0 });
    expect(g.last).toBe(true);
    expect(g.winner).toBe(null);
    g.act("c", { t: "take", at: 0 });
    expect(g.winner).toBe(null);
    g.act("a", { t: "take", at: 0 });
    expect(g.winner).toBe("a");
  });
  it("bot menyelesaikan permainan, dan butir permata tidak pernah hilang atau bertambah", () => {
    for (const mode of ["normal", "kilat"])
      for (let s = 0; s < 60; s++) {
        const n = 2 + (s % 3),
          g = new Permata(ids(n), mode, s, seeded(s));
        for (let k = 0; !g.winner; k++) {
          expect(k).toBeLessThan(600);
          s % 5 ? g.bot(g.turn, s % 2 ? "mudah" : "sedang") : g.timeout(g.turn);
          for (const i of KINDS)
            expect(
              g.bag[i] +
                g.trays.reduce((a, t) => a + t[i], 0) +
                g.players.reduce((a, p) => a + p.gems[i], 0),
            ).toBe(EACH);
          expect(
            g.trays.every((t) => total(t) > 0 && total(t) <= TRAY_MAX),
          ).toBe(true);
          for (const p of g.players)
            if (p.id !== g.turn)
              expect(total(p.gems)).toBeLessThanOrEqual(boxOf(p));
        }
        const all = [
          ...g.players.flatMap((p) => p.cards),
          ...g.rows.flat(),
          ...g.decks.flat(),
        ];
        expect(all.sort((a, b) => a - b)).toEqual(CARDS.map((c) => c.id));
        const top = g.players.find((p) => p.id === g.winner)!;
        for (const p of g.players) {
          expect(p.points).toBeLessThanOrEqual(top.points);
          expect(p.paid).toBe(p.cards.length > 0 && fits(ORDERS[p.secret], p));
        }
        if (s % 5) expect(g.round).toBeLessThan(40);
      }
  });
});
