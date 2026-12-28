import { describe, expect, it } from "vitest";
import { Kereta } from "../src/kereta.js";
import {
  CITIES,
  COPIES,
  KERETA,
  LAUT,
  LINE_POINTS,
  LINES,
  MASINIS,
  NUMPANG,
  ownersMax,
  payments,
  PERON_MAX,
  PESANAN,
  reach,
  RUTE,
  total,
  widest,
  WILAYAH_POINTS,
  wrongPay,
} from "../src/kereta-map.js";
import { seeded } from "./rng.js";

const ids = (n: number) => "abcde".slice(0, n).split("");
const at = (name: string) => CITIES.findIndex((c) => c.name === name);
const lineOf = (a: string, b: string) =>
  LINES.findIndex(
    (l) => [l.a, l.b].includes(at(a)) && [l.a, l.b].includes(at(b)),
  );
const ruteOf = (a: string, b: string) =>
  RUTE.findIndex(
    (l) => [l.a, l.b].includes(at(a)) && [l.a, l.b].includes(at(b)),
  );
/** Semua sudah memilih rute, giliran a */
const make = (n = 2, mode = "normal") => {
  const g = new Kereta(ids(n), mode, 0, seeded(4));
  for (const p of g.players)
    g.act(p.id, { t: "keep", ids: p.offer.slice(0, 2) });
  return g;
};
const cards = (o: Record<number, number>) =>
  Array.from({ length: 7 }, (_, k) => o[k] ?? 0);

describe("peta", () => {
  it("semua kota tersambung, tidak ada jalur kembar, dan tidak ada jalur yang bersilangan", () => {
    expect(reach(0, () => true).size).toBe(CITIES.length);
    expect(
      new Set(LINES.map((l) => [l.a, l.b].sort((a, b) => a - b).join())).size,
    ).toBe(LINES.length);
    const turn = (p: number, q: number, r: number) => {
      const [a, b, c] = [p, q, r].map((x) => CITIES[x]);
      return Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
    };
    LINES.forEach((l, i) =>
      LINES.slice(i + 1).forEach((m) => {
        if ([l.a, l.b].some((c) => c === m.a || c === m.b)) return;
        expect(
          turn(l.a, l.b, m.a) !== turn(l.a, l.b, m.b) &&
            turn(m.a, m.b, l.a) !== turn(m.a, m.b, l.b),
          `${CITIES[l.a].name}-${CITIES[l.b].name} x ${CITIES[m.a].name}-${CITIES[m.b].name}`,
        ).toBe(false);
      }),
    );
  });
  it("tiap muatan diminta paling sedikit tiga jalur, dan jalur laut selalu antar wilayah", () => {
    for (let k = 0; k < MASINIS; k++)
      expect(LINES.filter((l) => l.k === k).length).toBeGreaterThanOrEqual(3);
    for (const l of LINES)
      expect(
        CITIES[l.a].w !== CITIES[l.b].w ||
          (CITIES[l.a].name === "Denpasar" && CITIES[l.b].name === "Kupang"),
      ).toBe(l.k === LAUT);
  });
  it("rute dan pesanan tidak kembar", () => {
    const key = (r: { a: number; b: number }) =>
        `${Math.min(r.a, r.b)}-${Math.max(r.a, r.b)}`,
      all = [...RUTE, ...PESANAN].map(key);
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("membayar", () => {
  const tomat = lineOf("Banda Aceh", "Medan"),
    bebas = lineOf("Jakarta", "Bandung"),
    laut = lineOf("Lampung", "Jakarta");
  it("jalur berwarna butuh muatannya, Masinis menggantikan apa pun", () => {
    expect(wrongPay(tomat, cards({ 0: 2 }), false)).toBe("");
    expect(wrongPay(tomat, cards({ 0: 1, 6: 1 }), false)).toBe("");
    expect(wrongPay(tomat, cards({ 6: 2 }), false)).toBe("");
    expect(wrongPay(tomat, cards({ 1: 2 }), false)).toContain("Tomat");
    expect(wrongPay(tomat, cards({ 0: 3 }), false)).toContain("2 kartu");
    expect(wrongPay(tomat, cards({ 0: 3 }), true)).toBe("");
    expect(wrongPay(bebas, cards({ 4: 1 }), false)).toBe("");
    expect(wrongPay(bebas, cards({ 4: 1, 5: 1 }), true)).toContain(
      "satu jenis",
    );
  });
  it("jalur laut boleh campur tapi satu kartu lebih banyak", () => {
    expect(wrongPay(laut, cards({ 0: 1, 3: 1 }), false)).toBe("");
    expect(wrongPay(laut, cards({ 0: 1 }), false)).not.toBe("");
  });
  it("semua usulan bayaran sah dan cukup kartunya", () => {
    const rng = seeded(9);
    for (let i = 0; i < 400; i++) {
      const hand = cards({}).map(() => Math.floor(rng() * 4)),
        l = i % LINES.length,
        second = i % 3 === 0;
      for (const p of payments(hand, l, second)) {
        expect(wrongPay(l, p, second)).toBe("");
        expect(p.every((n, k) => n <= hand[k])).toBe(true);
      }
    }
    expect(payments(cards({ 0: 1, 1: 3 }), tomat, false)).toEqual([]);
  });
});

describe("kereta nusantara", () => {
  it("memilih rute awal bersamaan, paling sedikit dua", () => {
    const g = new Kereta(ids(3), "normal", 1, seeded(1));
    expect(g.actors).toEqual(["a", "b", "c"]);
    expect(g.turn).toBe("");
    const [a] = g.players;
    expect(() => g.act("a", { t: "keep", ids: a.offer.slice(0, 1) })).toThrow(
      "paling sedikit 2",
    );
    expect(() => g.act("a", { t: "keep", ids: g.players[1].offer })).toThrow(
      "tidak ditawarkan",
    );
    expect(() => g.act("a", { t: "deck" })).toThrow();
    g.act("a", { t: "keep", ids: a.offer.slice(0, 3) });
    expect(() => g.act("a", { t: "keep", ids: [] })).toThrow("Tunggu");
    g.timeout("b");
    g.timeout("c");
    expect(g.phase).toBe("turn");
    expect(g.turn).toBe("b");
    expect(a.routes).toHaveLength(3);
    expect(g.players[1].routes).toHaveLength(2);
  });
  it("mengambil satu peron utuh, yang lain bertambah satu", () => {
    const g = make(),
      [p] = g.players,
      had = total(p.hand);
    expect(g.perons.map((x) => x.length)).toEqual([1, 2, 3]);
    g.act("a", { t: "peron", i: 2 });
    expect(total(p.hand)).toBe(had + 3);
    expect(g.perons.map((x) => x.length)).toEqual([2, 3, 1]);
    expect(() => g.act("a", { t: "deck" })).toThrow("giliran");
    g.act("b", { t: "deck" });
    expect(g.perons.map((x) => x.length)).toEqual([2, 3, 1]);
    expect(() => g.act("a", { t: "peron", i: 7 })).toThrow("kosong");
  });
  it("membangun memakai kartu dan rel, dan jalurnya tertutup untuk lawan", () => {
    const g = make(),
      [p, q] = g.players,
      l = lineOf("Banda Aceh", "Medan");
    p.hand = cards({ 0: 2 });
    q.hand = cards({ 0: 5 });
    expect(() =>
      g.act("a", { t: "build", line: l, pay: cards({ 0: 1, 6: 1 }) }),
    ).toThrow("tidak cukup");
    expect(() => g.act("a", { t: "build", line: l, pay: [2] })).toThrow();
    expect(() => g.act("a", { t: "build", line: 99, pay: [] })).toThrow();
    g.act("a", { t: "build", line: l, pay: cards({ 0: 2 }) });
    expect(p.rel).toBe(KERETA.normal.rel[2] - 2);
    expect(g.seat("a").score).toBe(`${LINE_POINTS[2]} poin`);
    expect(total(p.hand)).toBe(0);
    expect(() =>
      g.act("b", { t: "build", line: l, pay: cards({ 0: 3 }) }),
    ).toThrow("sudah diambil");
  });
  it("berempat jalurnya muat dua, yang kedua bayar satu lebih", () => {
    const g = make(4),
      l = lineOf("Banda Aceh", "Medan");
    for (const p of g.players) p.hand = cards({ 0: 5 });
    g.act("a", { t: "build", line: l, pay: cards({ 0: 2 }) });
    expect(() =>
      g.act("b", { t: "build", line: l, pay: cards({ 0: 2 }) }),
    ).toThrow("3 kartu");
    g.act("b", { t: "build", line: l, pay: cards({ 0: 3 }) });
    expect(() =>
      g.act("c", { t: "build", line: l, pay: cards({ 0: 4 }) }),
    ).toThrow("sudah diambil");
    expect(g.owners[l]).toEqual(["a", "b"]);
  });
  it("pesanan kilat untuk yang duluan menyambung, lalu diganti yang belum tersambung siapa pun", () => {
    const g = make(),
      [p] = g.players,
      no = PESANAN.findIndex(
        (o) => o.a === at("Jakarta") && o.b === at("Yogyakarta"),
      );
    g.orders = [no];
    g.orderDeck = [0, 1].filter((x) => x !== no);
    g.owners[lineOf("Jakarta", "Semarang")] = ["a"];
    p.hand = cards({ 6: 1 });
    g.act("a", {
      t: "build",
      line: lineOf("Semarang", "Yogyakarta"),
      pay: cards({ 6: 1 }),
    });
    expect(p.orders).toEqual([no]);
    expect(g.orders).toHaveLength(1);
    expect(g.orders).not.toContain(no);
    expect(g.seat("a").score).toBe(`${1 + PESANAN[no].v} poin`);
  });
  it("hitungan akhir: rute jadi, gagal, menumpang satu jalur lawan, dan wilayah", () => {
    const g = make(),
      [p, q] = g.players,
      good = ruteOf("Lampung", "Denpasar"),
      bad = ruteOf("Medan", "Palu");
    p.routes = [good, bad];
    q.routes = [];
    p.track = 0;
    q.track = 0;
    for (const [a, b] of [
      ["Lampung", "Jakarta"],
      ["Jakarta", "Semarang"],
      ["Surabaya", "Denpasar"],
    ])
      g.owners[lineOf(a, b)] = ["a"];
    g.last = 1;
    g.act("a", { t: "deck" });
    const r = g.result!;
    expect(r[0].routes.map((x) => x.ok)).toEqual([false, false]);
    expect(r[0].ride).toBe(0);
    const h = make(),
      [u, v] = h.players;
    u.routes = [good, bad];
    v.routes = [];
    h.owners = g.owners.map((x) => [...x]);
    h.owners[lineOf("Semarang", "Surabaya")] = ["b"];
    h.last = 1;
    h.act("a", { t: "deck" });
    const [x, y] = h.result!;
    expect(x.routes).toEqual([
      {
        r: good,
        v: RUTE[good].v,
        ok: true,
        via: lineOf("Semarang", "Surabaya"),
      },
      { r: bad, v: -RUTE[bad].v, ok: false, via: null },
    ]);
    expect([x.ride, y.ride]).toEqual([-NUMPANG, NUMPANG]);
    expect(x.wide).toBe(WILAYAH_POINTS[2]);
    expect(x.total).toBe(x.track + x.orders + x.secret + x.ride + x.wide);
  });
  it("peluit terakhir: putaran ini selesai, lalu satu putaran penuh", () => {
    const g = make(3);
    g.act("a", { t: "deck" });
    const q = g.players[1];
    q.rel = 3;
    q.hand = cards({ 6: 1 });
    g.act("b", {
      t: "build",
      line: lineOf("Jakarta", "Bandung"),
      pay: cards({ 6: 1 }),
    });
    const seen: string[] = [];
    while (!g.winner) {
      seen.push(g.turn);
      g.timeout(g.turn);
    }
    expect(seen).toEqual(["c", "a", "b", "c"]);
  });
  it("tangan, rute, dan tumpukan lawan tidak pernah terkirim", () => {
    const g = make(3),
      seen = JSON.stringify(g.view("a")),
      n = total(g.players[1].hand);
    g.players[1].hand = cards({ 5: n });
    g.players[1].routes = [40, 41];
    g.deck.reverse();
    g.routeDeck.reverse();
    g.orderDeck.reverse();
    expect(JSON.stringify(g.view("a"))).toBe(seen);
    g.act("a", { t: "rute" });
    expect(g.view("b").offer).toEqual([]);
    expect(g.view("a").offer).toHaveLength(3);
    expect(
      JSON.stringify(g.act("a", { t: "keep", ids: [g.players[0].offer[0]] })),
    ).not.toMatch(/Aceh|Jakarta/);
  });
  it("bot menyelesaikan permainan, kartu dan rel tidak pernah hilang", () => {
    const all = total(COPIES);
    for (let s = 1; s <= 160; s++) {
      const n = 2 + (s % 4),
        mode = s % 8 < 4 ? "normal" : "kilat",
        g = new Kereta(ids(n), mode, s, seeded(s));
      for (let k = 0; k < 4000 && !g.winner; k++) {
        const id = g.actors[0];
        if (s % 9 === 0 && id === "a") g.timeout(id);
        else g.bot(id, s % 5 === 0 ? "mudah" : "sedang");
        expect(
          g.deck.length +
            g.pile.length +
            total(g.perons.map((x) => x.length)) +
            total(g.players.map((p) => total(p.hand))),
        ).toBe(all);
        expect(
          g.routeDeck.length +
            total(g.players.map((p) => p.routes.length + p.offer.length)),
        ).toBe(RUTE.length);
        for (const p of g.players)
          expect(
            p.rel +
              total(
                g.owners.map((o, l) => (o.includes(p.id) ? LINES[l].n : 0)),
              ),
          ).toBe(KERETA[mode].rel[n]);
        expect(g.owners.every((o) => o.length <= ownersMax(n))).toBe(true);
        expect(g.perons.every((x) => x.length <= PERON_MAX)).toBe(true);
      }
      expect(g.winner).toBeTruthy();
      expect(g.round).toBeLessThan(60);
      expect(total(g.result!.map((x) => x.ride))).toBe(0);
      for (const x of g.result!)
        expect(x.wilayah).toBe(widest((l) => g.owners[l].includes(x.id)).size);
    }
  });
});
