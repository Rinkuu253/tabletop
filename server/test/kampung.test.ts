// Bangun Kampung: isi ubin, wilayah, poin, dan bot.
import { describe, expect, it } from "vitest";
import { Kampung } from "../src/kampung.js";
import {
  claims,
  edgeOf,
  fedBy,
  fits,
  keyOf,
  landOf,
  type Man,
  owners,
  type Placed,
  readKampung,
  region,
  SPOT,
  spots,
  STEP,
  TILES,
  TOTAL,
  turned,
  WARGA,
  worth,
} from "../src/kampung-tiles.js";
import { duel } from "./duel.js";
import { seeded } from "./rng.js";

const ids = (n: number) => Array.from({ length: n }, (_, i) => "abcde"[i]);
const put = (...ts: [number, number, number, number][]): Placed[] =>
  ts.map(([k, x, y, r]) => ({ k, x, y, r }));
/** Permainan dengan peta dan ubin yang diatur sendiri. next = ubin berikutnya, urut */
function rig(
  tiles: Placed[],
  men: Man[],
  now: number,
  next: number[] = [7, 7, 7],
  n = 2,
  mode = "normal",
) {
  const g = new Kampung(ids(n), mode, 0, seeded(1)) as any;
  g.land = landOf(tiles, men);
  g.now = now;
  g.deck = [...next].reverse();
  for (const m of men) g.sides.find((s: any) => s.id === m.p).men--;
  return g;
}

describe("ubin kampung", () => {
  it("tiap tepi punya satu isi, dan sawah menutup sisanya", () => {
    expect(TOTAL).toBe(64);
    TILES.forEach((t, k) => {
      const e = t.feats.flatMap((f) => (f.t === "k" || f.t === "j" ? f.e : []));
      expect(new Set(e).size, `ubin ${k}`).toBe(e.length);
      const field = [0, 1, 2, 3].flatMap((q) =>
        edgeOf(k, 0, q) === "k" ? [] : [2 * q, 2 * q + 1],
      );
      expect(
        t.feats.flatMap((f) => (f.t === "s" ? f.e : [])).sort(),
        `sawah ${k}`,
      ).toEqual(field);
      for (const f of t.feats)
        for (const n of f.near ?? []) expect(t.feats[n].t).toBe("k");
      expect(SPOT[k].length).toBe(t.feats.length);
    });
  });
  it("wilayah sama saja dilihat dari ubin mana pun", () => {
    const g = new Kampung(ids(3), "normal", 0, seeded(4)) as any;
    while (!g.winner) g.bot();
    const land = g.land;
    land.tiles.forEach((t: Placed, i: number) =>
      TILES[t.k].feats.forEach((f, n) => {
        const r = region(land, i, n),
          [a, b] = r.parts.at(-1)!,
          back = region(land, a, b);
        expect(back.parts.length).toBe(r.parts.length);
        expect(back.open.sort()).toEqual(r.open.sort());
        if (f.t !== "b")
          for (const e of f.e)
            expect(turned(f.t, e, t.r)).toBeLessThan(f.t === "s" ? 8 : 4);
      }),
    );
  });
  it("tepi yang beda tidak bisa disambung", () => {
    const land = landOf(put([0, 0, 0, 0]), []);
    expect(fits(land, 7, 0, -1, 2)).toBe(true); // kampung ketemu kampung
    expect(fits(land, 7, 0, -1, 0)).toBe(false);
    expect(fits(land, 7, 5, 5, 0)).toBe(false); // tidak menempel
    expect(fits(land, 7, 0, 0, 0)).toBe(false);
    for (const { x, y, rs } of spots(land, 5))
      for (const r of rs)
        STEP.forEach(([dx, dy], e) => {
          const n = land.at.get(keyOf(x + dx, y + dy));
          if (n !== undefined)
            expect(edgeOf(5, r, e)).toBe(
              edgeOf(land.tiles[n].k, land.tiles[n].r, (e + 2) % 4),
            );
        });
  });
});

describe("poin kampung", () => {
  it("kampung jadi: 2 tiap ubin dan sumur, warganya pulang", () => {
    const g = rig(
      put([7, 0, 0, 1], [18, 1, 0, 0]),
      [{ p: "a", i: 0, f: 0 }],
      7,
    );
    g.act("a", { t: "ubin", x: 2, y: 0, r: 3, f: null });
    expect(g.view().players[0]).toMatchObject({
      id: "a",
      score: 8,
      men: WARGA,
    });
    expect(g.view().last.got).toMatchObject([{ p: "a", n: 8, t: "k" }]);
  });
  it("jalan jadi dengan warung, dan warga yang baru ditugaskan langsung dibayar", () => {
    const g = rig(put([5, 0, 0, 3], [24, 1, 0, 1]), [], 2);
    g.act("a", { t: "ubin", x: 2, y: 0, r: 1, f: 1 });
    expect(g.view().players[0]).toMatchObject({ score: 5, men: WARGA });
  });
  it("sama banyak dapat semua, yang kalah banyak tidak dapat", () => {
    // Dua kampung lawan disambung oleh ubin di tengah
    const men = [
        { p: "a", i: 0, f: 0 },
        { p: "b", i: 1, f: 0 },
      ],
      tie = rig(put([7, 0, 0, 1], [7, 2, 0, 3]), men, 17);
    tie.land.tiles.push({ k: 3, x: 1, y: -1, r: 1 });
    tie.land = landOf(tie.land.tiles, men);
    tie.act("a", { t: "ubin", x: 1, y: 0, r: 0, f: null });
    expect(tie.view().players.map((p: any) => [p.score, p.men])).toEqual([
      [6, WARGA],
      [6, WARGA],
    ]);
    expect(owners([...men, { p: "b", i: 2, f: 0 }])).toEqual(["b"]);
  });
  it("wilayah yang sudah dijaga tidak bisa ditempati, tapi potongan terpisah bisa", () => {
    const g = rig(put([0, 0, 0, 0]), [{ p: "b", i: 0, f: 0 }], 12);
    expect(claims(g.land, { k: 12, x: 0, y: -1, r: 2 }, true)).toEqual([1, 2]);
    expect(() => g.act("a", { t: "ubin", x: 0, y: -1, r: 2, f: 0 })).toThrow(
      "sudah ada yang jaga",
    );
    expect(() => g.act("b", { t: "ubin", x: 0, y: -1, r: 2, f: null })).toThrow(
      "Belum giliran",
    );
    expect(() => g.act("a", { t: "ubin", x: 0, y: -1, r: 0, f: null })).toThrow(
      "tidak nyambung",
    );
    expect(() => g.act("a", { t: "ubin", x: 0, y: -1, r: 2, f: 9 })).toThrow();
    for (const bad of [
      null,
      {},
      { t: "ubin", x: 0.5, y: 0, r: 0, f: null },
      { t: "ubin", x: 0, y: -1, r: 7, f: null },
      { t: "ubin", x: 0, y: -1, r: 2 },
    ])
      expect(() => g.act("a", bad)).toThrow("Pesan tidak dikenal");
    g.sides[0].men = 0;
    expect(() => g.act("a", { t: "ubin", x: 0, y: -1, r: 2, f: 1 })).toThrow(
      "sedang bertugas",
    );
  });
  it("balai desa penuh memberi 9, juga kalau yang menutup orang lain", () => {
    const ring = [
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
      [-1, 1],
      [0, 1],
    ].map(([x, y]): [number, number, number, number] => [1, x, y, 0]);
    const g = rig(put([1, 0, 0, 0], ...ring), [{ p: "b", i: 0, f: 0 }], 1);
    g.act("a", { t: "ubin", x: 1, y: 1, r: 0, f: null });
    expect(g.view().players[1]).toMatchObject({ score: 9, men: WARGA });
  });
  it("beringin memberi 1 tiap ubin di sekelilingnya", () => {
    const g = rig(put([1, 0, 0, 0], [1, 1, 0, 0], [1, 2, 0, 0]), [], 26);
    g.act("a", { t: "ubin", x: 1, y: 1, r: 0, f: null });
    expect(g.view().players[0].score).toBe(3);
  });
  it("hitungan akhir: yang belum jadi separuh, petani 3 tiap kampung jadi", () => {
    // Kampung dua ubin sudah jadi, menempel ke sawah di bawahnya; ubin terakhir ditaruh a
    const men = [
      { p: "a", i: 1, f: 1 },
      { p: "b", i: 2, f: 0 },
    ];
    const g = rig(put([7, 0, 0, 2], [7, 0, 1, 0], [18, 5, 5, 0]), men, 26, []);
    const land = landOf(g.land.tiles, men);
    expect(fedBy(land, region(land, 1, 1))).toHaveLength(1);
    expect(worth(land, region(land, 2, 0))).toBe(2);
    g.act("a", { t: "ubin", x: 0, y: 2, r: 0, f: null });
    // a: beringin 1 + petani 3; b: kampung belum jadi 1 ubin + 1 sumur
    expect(g.view().players.map((p: any) => p.score)).toEqual([4, 2]);
    expect(g.winner).toBe("a");
    expect(g.view().ending).toHaveLength(2);
  });
  it("mode kilat: 36 ubin tanpa petani", () => {
    const g = new Kampung(ids(2), "kilat", 0, seeded(2)) as any;
    expect(1 + 1 + g.deck.length).toBe(36);
    expect(readKampung("kilat").farm).toBe(false);
    expect(
      claims(landOf(put([0, 0, 0, 0]), []), { k: 1, x: 0, y: 1, r: 0 }, false),
    ).toEqual([0]);
  });
});

describe("jalannya kampung", () => {
  it("selalu selesai, warganya tidak hilang, dan isi tumpukan tidak bocor", () => {
    for (let seed = 0; seed < 24; seed++) {
      const n = 2 + (seed % 4),
        g = new Kampung(
          ids(n),
          seed % 3 ? "normal" : "kilat",
          seed % n,
          seeded(seed),
        ) as any,
        lv = ["mudah", "sedang", "sulit"] as const;
      let k = 0;
      while (!g.winner) {
        const v = g.view();
        for (const s of v.players)
          expect(s.men + v.men.filter((m: Man) => m.p === s.id).length).toBe(
            WARGA,
          );
        expect(JSON.stringify(v)).not.toContain("deck");
        if (k % 9 === 8) g.timeout(g.turn);
        else g.bot(g.turn, lv[k % 3]);
        expect(++k).toBeLessThan(TOTAL);
      }
      expect(g.land.at.size).toBe(g.land.tiles.length);
      const top = Math.max(...g.sides.map((s: any) => s.score));
      expect(
        g.winner === "draw"
          ? g.sides.filter((s: any) => s.score === top).length > 1
          : g.sides.find((s: any) => s.id === g.winner).score === top,
      ).toBe(true);
      const r = g.recap(ids(n));
      ids(n).forEach((id, i) =>
        expect(
          r.rows.reduce((sum: number, row: any) => sum + row.v[i], 0),
        ).toBe(g.sides.find((s: any) => s.id === id).score),
      );
    }
  });
  it("bot Sulit mengalahkan Sedang", () => {
    const d = duel("kampung", "sulit", "sedang", 160, { players: 2, seed: 7 });
    expect(d.share).toBeGreaterThan(0.54);
    expect(d.max).toBeLessThan(150);
  }, 60_000);
});
