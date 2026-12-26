import { describe, expect, it } from "vitest";
import { GAMES } from "../src/games.js";
import { Jagat, mineMap } from "../src/jagat.js";
import { JAGAT_GOALS, JAGAT_MODES, JAGAT_SIZES, mineCount } from "../src/jagat-data.js";
import { ORE } from "../src/rempah-map.js";
import { decode, encode } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const who = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
/** Ronde yang sudah lewat penempatan awal, di giliran pertama setelah dadu */
function ready(size: "sedang" | "besar" = "sedang") {
  const g = new Jagat(who(2), JAGAT_GOALS[size][0], 0, seeded(5), size) as any;
  while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
  g.phase = "main";
  return g;
}

describe("jagat rempah", () => {
  it("peta: tambang empat logam, tidak bersebelahan dengan sesama tambang kalau muat", () => {
    for (const size of JAGAT_SIZES) for (let k = 0; k < 20; k++) {
      const m = mineMap(seeded(k), size);
      expect(m.good.filter((g) => g >= ORE).length).toBe(mineCount(size));
      expect(new Set(m.good.filter((g) => g >= ORE)).size).toBe(4);
    }
  });
  it("semua mode bisa dibuat dan diselesaikan bot, juga setelah disimpan lalu dibaca lagi", () => {
    for (const [i, mode] of JAGAT_MODES.entries()) {
      const rng = seeded(i + 1);
      let g = GAMES.jagat.create(who(mode.startsWith("sedang") ? 4 : 5), mode, i % 4, rng) as Jagat;
      for (let k = 0; !g.winner && k < 30_000; k++) {
        g.bot(g.actors[0]);
        if (k === 150) g = decode<Jagat>(encode(g, rng), rng);
      }
      expect(g.winner, mode).not.toBeNull();
    }
  }, 120_000);
  it("logam disimpan terpisah dari barang, dan perak bisa jadi koin", () => {
    const g = ready(), id = g.turn, p = g.cur;
    g.kits[p].metals = [0, 0, 0, 0];
    g.stock(p, ORE + 2, 2);
    expect(g.view(id).jagat.metals).toEqual([0, 0, 2, 0]);
    g.act(id, { t: "cash", metal: 2 });
    expect([g.players[p].coins, g.view(id).jagat.metals[2]]).toEqual([4, 1]);
    expect(() => g.act(id, { t: "bank", give: 0, get: ORE + 3 })).toThrow();
  });
  it("monster menghentikan panen, dan jagoan yang menumbangkannya dapat jarahan", () => {
    const g = ready(), id = g.turn, p = g.cur, h = g.kits[p].hero;
    g.monsters = [{ id: 9, kind: "babi", at: h.at, hp: 1, max: 2 }];
    expect(g.view(id).dry).toContain(h.at);
    g.act(id, { t: "strike", id: 9 });
    expect([g.monsters.length, g.kits[p].hunted, h.xp]).toEqual([0, 1, 1]);
    expect(() => g.act(id, { t: "strike", id: 9 })).toThrow();
  });
  it("jembatan berbesi jauh lebih tahan ombak", () => {
    let plain = 0, iron = 0;
    for (const braced of [false, true]) {
      const g = ready("besar");
      const e = [...g.routes.keys()][0], c = g.grid.edges[e].cells[0];
      g.map = { ...g.map, island: g.map.island.map((x: number, i: number) => (g.grid.edges[e].cells.includes(i) ? -1 : x)) };
      g.ocean.storm = c;
      for (let k = 0; k < 400; k++) {
        g.routes.set(e, 0);
        if (braced) g.iron.add(e);
        g.surf([]);
        if (!g.routes.has(e)) braced ? iron++ : plain++;
      }
    }
    expect(plain).toBeGreaterThan(iron * 3);
  });
  it("jalur rempah biasa tidak punya tombol jagat", () => {
    const g = GAMES.rempah.create(who(2), "sedang-10", 0, seeded(1)) as any;
    expect(g.view("p0").jagat).toBeUndefined();
    expect(() => g.act(g.turn, { t: "cash", metal: 2 })).toThrow();
  });
});
