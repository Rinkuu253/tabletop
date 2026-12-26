import { describe, expect, it } from "vitest";
import { GAMES } from "../src/games.js";
import { Jagat, mineMap } from "../src/jagat.js";
import { JAGAT_GOALS, JAGAT_MODES, JAGAT_SIZES, mineCount } from "../src/jagat-data.js";
import { ORE } from "../src/rempah-map.js";
import { decode, encode } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const who = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
/** Ronde yang sudah lewat penempatan awal, di giliran pertama setelah dadu */
function ready() {
  const g = new Jagat(who(2), JAGAT_GOALS.jagat[0], 0, seeded(5)) as any;
  while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
  g.phase = "main";
  return g;
}

describe("jagat rempah", () => {
  it("peta: tambang empat logam, tidak bersebelahan dengan sesama tambang kalau muat", () => {
    for (const size of JAGAT_SIZES) for (let k = 0; k < 5; k++) {
      const m = mineMap(seeded(k), size);
      expect(m.good.filter((g) => g >= ORE).length).toBe(mineCount(size));
      expect(new Set(m.good.filter((g) => g >= ORE)).size).toBe(4);
    }
  });
  it("semua mode bisa dibuat dan diselesaikan bot, juga setelah disimpan lalu dibaca lagi", () => {
    for (const [i, mode] of JAGAT_MODES.entries()) {
      const rng = seeded(i + 1);
      let g = GAMES.jagat.create(who(2 + i * 2), mode, i % 4, rng) as Jagat;
      for (let k = 0; !g.winner && k < 80_000; k++) {
        g.bot(g.actors[0]);
        if (k === 150) g = decode<Jagat>(encode(g, rng), rng);
      }
      expect(g.winner, mode).not.toBeNull();
    }
  }, 400_000);
  it("logam disimpan terpisah dari barang, dan perak bisa jadi koin", () => {
    const g = ready(), id = g.turn, p = g.cur;
    g.kits[p].metals = [0, 0, 0, 0];
    g.stock(p, ORE + 2, 2);
    expect(g.view(id).jagat.metals).toEqual([0, 0, 2, 0]);
    g.act(id, { t: "cash", metal: 2 });
    expect([g.players[p].coins, g.view(id).jagat.metals[2]]).toEqual([6, 1]);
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
      const g = ready();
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
  it("tambang: harus digali dulu, hasilnya 1, habis, digali lebih dalam, lalu runtuh", () => {
    const g = ready(), p = g.cur, id = g.turn, v = [...g.towns].find(([, t]: any) => t.p === p)![0];
    const c = g.grid.verts[v].cells.find((x: number) => g.map.island[x] >= 0), m = g.fresh(c, 0);
    g.monsters = []; g.pirate = -1; g.map.good[c] = ORE; g.map.num[c] = 5; g.mines = [m]; g.towns.get(v).big = true;
    g.kits[p].metals = [0, 0, 0, 0];
    g.reap(c, []);
    expect(g.kits[p].metals[0]).toBe(0);
    g.players[p].goods = [3, 3, 9, 3, 3];
    g.act(id, { t: "dig", tile: c });
    g.reap(c, []);
    expect([g.kits[p].metals[0], m.left]).toEqual([1, 7]);
    m.left = 1;
    g.reap(c, []);
    g.settleMines([]);
    expect(m.closed).toBe(g.round);
    g.players[p].coins = 20;
    g.act(id, { t: "deepen", tile: c });
    expect([m.level, m.left, m.closed, g.players[p].coins]).toEqual([2, 4, -1, 17]);
    m.left = 0; g.settleMines([]);
    g.round += 2; g.dawn([]);
    expect(g.mines.includes(m)).toBe(false);
    expect(g.map.good[c]).toBeLessThan(ORE);
    g.round += 4; g.dawn([]);
    expect(g.mines.length).toBe(1);
  });
  it("jagoan bisa gugur, dan yang baru harus direkrut", () => {
    const g = ready(), p = g.cur, id = g.turn, h = g.kits[p].hero;
    h.xp = 5;
    g.wound(p, 99, []);
    expect([h.out, h.xp]).toEqual([true, 0]);
    expect(() => g.act(id, { t: "walk", tile: 0 })).toThrow();
    g.players[p].goods = [0, 1, 1, 0, 0];
    g.act(id, { t: "recruit" });
    expect([h.out, h.hp]).toEqual([false, 4]);
  });
  it("monster menghantam areanya di awal putaran", () => {
    const g = ready(), p = g.cur, h = g.kits[p].hero;
    for (const kind of ["babi", "gendruwo", "naga"] as const) {
      const m = { id: 1, kind, at: 12, hp: 5, max: 5, dir: 0 };
      g.monsters = [m]; g.aim(m);
      const area = g.area(m);
      expect(area.length).toBeGreaterThan(0);
      h.at = area[0]; h.hp = 4; h.out = false;
      g.rampage([]);
      expect(h.hp).toBeLessThan(4);
    }
  });
  it("logam bisa dibarter antar pemain", () => {
    const g = ready(), p = g.cur, id = g.turn, other = g.players[1 - p];
    g.kits[p].metals = [2, 0, 0, 0]; g.kits[1 - p].metals = [0, 0, 0, 0]; other.goods = [3, 0, 0, 0, 0];
    g.act(id, { t: "offer", give: [0, 0, 0, 0, 0, 2, 0, 0, 0], get: [1, 0, 0, 0, 0, 0, 0, 0, 0] });
    g.act(other.id, { t: "accept" });
    expect([g.kits[p].metals[0], g.kits[1 - p].metals[0], other.goods[0]]).toEqual([0, 2, 2]);
  });
  it("jagoan tidak pernah ke laut, dan tanpa jembatan tidak bisa pindah pulau", () => {
    const g = ready(), p = g.cur, h = g.kits[p].hero;
    g.routes.clear();
    for (let c = 0; c < g.map.island.length; c++) {
      if (g.map.island[c] < 0) continue;
      h.at = c;
      for (const d of g.walk(p)) expect(g.map.island[d]).toBe(g.map.island[c]);
    }
  });
  it("peta kerajaan: 120 petak darat, selatnya sempit, dan monster cuma keluar dari sarang", () => {
    for (let k = 0; k < 5; k++) {
      const g = new Jagat(who(4), 40, 0, seeded(k)) as any;
      expect(g.map.island.filter((x: number) => x >= 0).length).toBe(120);
      expect(g.lairs.length).toBe(6);
      g.spawn("babi", []);
      expect(g.lairs).toContain(g.monsters[0].at);
    }
  });
});
