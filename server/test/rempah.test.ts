import { describe, expect, it } from "vitest";
import { Rempah } from "../src/rempah.js";
import { GAMES } from "../src/games.js";
import { chance, COST, faults, GOODS, gridOf, islandAt, makeMap, readRempah, REMPAH_MODES, sailable, SIZE_IDS, SIZES, total } from "../src/rempah-map.js";
import { seeded } from "./rng.js";

const GRID = gridOf("sedang");
const ids = ["a", "b", "c", "d"];
const start = (n = 3, seed = 1, goal = 10) => { const g = new Rempah(ids.slice(0, n), goal, 0, seeded(seed)); while (g.phase === "town" || g.phase === "route") g.bot(g.turn); return g; };
/** Langsung ke fase membangun, tanpa bergantung pada dadu */
const main = (g: Rempah, goods = [0, 0, 0, 0, 0]) => { g.phase = "main"; g.players[g.cur].goods = goods; return g; };

describe("peta", () => {
  it.each(SIZE_IDS)("%s: jumlah tiap barang, angka, dan pelabuhan selalu sama, letaknya beda-beda", (size) => {
    const z = SIZES[size], grid = gridOf(size), seen = new Set<string>();
    // Euler: titik - sisi + petak = 1
    expect(grid.verts.length - grid.edges.length + grid.cells.length).toBe(1);
    expect(Object.values(z.nums).reduce((a, b) => a + b, 0)).toBe(z.per * GOODS.length);
    for (const [k, shape] of z.shapes.entries()) for (let i = 0; i < 40; i++) {
      const m = makeMap(seeded(k * 100 + i), size, shape);
      seen.add(`${m.island}${m.good}${m.num}`);
      expect(shape.isles.reduce((a, b) => a + b, 0)).toBe(z.per * GOODS.length);
      expect(shape.isles.map((_, k) => m.island.filter((x) => x === k).length).sort()).toEqual([...shape.isles].sort());
      for (const g of GOODS.keys()) expect(m.good.filter((x) => x === g).length).toBe(z.per);
      for (const [n, k] of Object.entries(z.nums)) expect(m.num.filter((x) => x === Number(n)).length).toBe(k);
      expect(m.ports.map((p) => p.good).sort()).toEqual([...GOODS.keys()].flatMap((g) => Array(z.own).fill(g)).concat(Array(z.any).fill(-1)).sort());
      for (const p of m.ports) expect(grid.edges[p.edge].cells.filter((c) => m.island[c] >= 0).length).toBe(1);
      expect(faults(grid, size, m.good, m.num)).toBe(0);
      // Isi hanya di darat, antar pulau selalu ada laut, dan 6/8 tidak berdempetan
      const wrong = m.island.flatMap((x, c) => ((m.good[c] >= 0) !== (x >= 0) || (m.num[c] > 0) !== (x >= 0)
        || grid.cells[c].near.some((d) => (x >= 0 && m.island[d] >= 0 && m.island[d] !== x) || (chance(m.num[c]) === 5 && chance(m.num[d]) === 5)) ? [c] : []));
      expect(wrong).toEqual([]);
      // Kecil dan Sedang satu daratan utuh
      expect(sailable(m)).toBe(size === "besar" || size === "kerajaan");
    }
    expect(seen.size).toBeGreaterThan(z.shapes.length * 35);
  });
  it("mode lobby: semua pilihan sah, dan mode lama jatuh ke bawaan", () => {
    expect(REMPAH_MODES.length).toBe(12);
    expect(readRempah(GAMES.rempah.modes[0])).toEqual({ size: "sedang", goal: 10 });
    expect(readRempah("10")).toEqual({ size: "sedang", goal: 10 });
    expect(readRempah("kerajaan-26")).toEqual({ size: "kerajaan", goal: 26 });
    for (const m of REMPAH_MODES) { const g = GAMES.rempah.create(["a", "b"], m, 0, seeded(1)) as Rempah; expect(`${g.map.size}-${g.goal}`).toBe(m); }
  });
});

describe("jalur rempah", () => {
  it("awal: maju lalu mundur, dan kampung kedua langsung menghasilkan", () => {
    const g = new Rempah(ids.slice(0, 3), 10, 1, seeded(3)), seen: string[] = [];
    while (g.phase === "town" || g.phase === "route") { if (g.phase === "town") seen.push(g.turn); g.bot(g.turn); }
    expect(seen).toEqual(["b", "c", "a", "a", "c", "b"]);
    expect(g.turn).toBe("b");
    expect(g.towns.size).toBe(6);
    expect(g.players.every((p) => total(p.goods) >= 1 && total(p.goods) <= 3)).toBe(true);
  });
  it("kampung tidak boleh bersebelahan atau di tengah laut", () => {
    const g = new Rempah(["a", "b"], 10, 0, seeded(5)), v = g.townSpots(0)[0];
    g.act("a", { t: "town", v });
    for (const w of GRID.verts[v].near) expect(g.townSpots(1)).not.toContain(w);
    const sea = GRID.verts.findIndex((_, w) => islandAt(g.map, w) < 0);
    if (sea >= 0) expect(g.townSpots(1)).not.toContain(sea);
    expect(() => g.act("a", { t: "route", e: GRID.edges.findIndex((e) => e.a !== v && e.b !== v) })).toThrow();
  });
  it("jalur menyeberang laut hanya di peta kepulauan", () => {
    for (const size of SIZE_IDS) {
      const g = new Rempah(["a", "b"], 10, 0, seeded(3), size), grid = gridOf(size), wet = (e: number) => grid.edges[e].cells.every((c) => g.map.island[c] < 0);
      while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
      let sea = 0;
      for (let k = 0; k < g["size"].stock.jalur * 2; k++) { g.phase = "main"; const spots = g.routeSpots(g.cur); sea += spots.filter(wet).length; if (!spots.length) break; g.routes.set(spots[k % spots.length], g.cur); }
      expect(sea > 0).toBe(sailable(g.map));
    }
  });
  it("panen sesuai angka, yang tidak dapat apa-apa menerima kepeng, dan petak perompak tidak panen", () => {
    for (let seed = 0; seed < 60; seed++) {
      const g = start(3, seed);
      g.pirate = g.map.num.findIndex((n) => n === 6);
      const before = g.players.map((p) => total(p.goods)), ev = g.act(g.turn, { t: "roll" }), n = g.dice![0] + g.dice![1];
      if (n === 7) { expect(["pirate", "discard"]).toContain(g.phase); continue; }
      const want = g.players.map((_, p) => [...g.towns].reduce((a, [v, t]) => a + (t.p === p ? GRID.verts[v].cells.filter((c) => g.map.num[c] === n && c !== g.pirate).length : 0), 0));
      expect(g.players.map((p, i) => total(p.goods) - before[i])).toEqual(want);
      expect(g.players.map((p) => p.coins)).toEqual(want.map((x) => (x ? 0 : 1)));
      expect(ev.some((e) => e.t === "yield")).toBe(true);
    }
  });
  it("angka 7: yang memegang lebih dari 8 barang membuang separuh, lalu perompak merampas", () => {
    const g = start(3, 2);
    g.players[1].goods = [3, 3, 3, 0, 0]; g.players[2].goods = [8, 0, 0, 0, 0];
    let k = 0; (g as any).rng = () => [0.4, 0.6][k++] ?? 0; // 3 + 4
    g.act(g.turn, { t: "roll" });
    expect(g.actors).toEqual(["b"]);
    expect(() => g.act("b", { t: "discard", goods: [1, 0, 0, 0, 0] })).toThrow();
    g.act("b", { t: "discard", goods: [2, 2, 0, 0, 0] });
    expect(g.phase).toBe("pirate");
    const v = [...g.towns].find(([, t]) => t.p === 1)![0], tile = GRID.verts[v].cells.find((c) => g.map.island[c] >= 0)!, had = total(g.players[0].goods);
    g.act("a", { t: "pirate", tile, from: "b" });
    expect(g.pirate).toBe(tile);
    expect(total(g.players[0].goods)).toBe(had + 1);
    expect(g.phase).toBe("main");
  });
  it("harga dibayar, bandar menggantikan kampung, dan barang kurang ditolak", () => {
    const g = main(start(2, 4), [1, 1, 1, 2, 2]);
    const v = [...g.towns].find(([, t]) => t.p === g.cur)![0];
    g.act(g.turn, { t: "city", v });
    expect(g.towns.get(v)!.big).toBe(true);
    expect(g.players[g.cur].goods).toEqual([1, 1, 0, 0, 0]);
    expect(() => g.act(g.turn, { t: "buy" })).toThrow();
    g.act(g.turn, { t: "route", e: g.routeSpots(g.cur)[0] });
    expect(g.players[g.cur].goods).toEqual([0, 0, 0, 0, 0]);
  });
  it("jalur terpanjang: 5 ruas dapat 2 poin, diputus kampung lawan", () => {
    const g = main(start(2, 6));
    g.routes.clear(); g.towns.clear();
    // Enam sisi mengelilingi satu petak
    const cell = GRID.cells[14];
    cell.edges.slice(0, 4).forEach((e) => g.routes.set(e, 0));
    expect(g.length(0)).toBe(4);
    g.cur = 0;
    g.players[0].goods = [1, 1, 0, 0, 0];
    g.act("a", { t: "route", e: cell.edges[4] });
    expect(g.longest).toBe(0);
    expect(g.open(0)).toBe(2);
    g.towns.set(cell.verts[2], { p: 1, big: false });
    expect(g.length(0)).toBe(3);
  });
  it("kartu: tidak bisa dipakai di giliran membelinya, dan tiga kapal jaga jadi Laksamana", () => {
    const g = main(start(2, 7), [0, 0, 1, 1, 1]), id = g.turn, p = g.cur;
    (g as any).deck.push("jaga");
    g.act(id, { t: "buy" });
    expect(() => g.act(id, { t: "card", card: "jaga" })).toThrow(/giliran depan/);
    g.players[p].guards = 2; g.players[p].cards[0].turn = -1;
    g.act(id, { t: "card", card: "jaga" });
    expect(g.admiral).toBe(p);
    expect(g.phase).toBe("pirate");
    g.bot(id);
    expect(g.phase).toBe("main");
  });
  it("upeti, panen raya, dan angin muson", () => {
    const g = main(start(3, 8)), id = g.turn, p = g.cur, give = (card: any) => { g.players[p].cards = [{ id: card, turn: -1 }]; (g as any).played = false; };
    for (const q of g.players) q.goods = [3, 0, 0, 0, 0];
    give("upeti"); g.act(id, { t: "card", card: "upeti", good: 0 });
    expect(g.players[p].goods[0]).toBe(7);
    const tile = g.farms(p)[0], good = g.map.good[tile], had = g.players[p].goods[good];
    give("panen");
    expect(() => g.act(id, { t: "card", card: "panen", tile: g.map.island.indexOf(-1) })).toThrow();
    g.act(id, { t: "card", card: "panen", tile });
    expect(g.players[p].goods[good]).toBeGreaterThan(had);
    g.players[p].goods = [2, 0, 0, 0, 0];
    give("muson"); g.act(id, { t: "card", card: "muson" });
    g.act(id, { t: "bank", give: 0, get: 3 });
    expect(g.players[p].goods).toEqual([0, 0, 0, 1, 0]);
    g.act(id, { t: "end" });
    expect(g.rate(p, 0)).toBeGreaterThan(2 - 1);
    expect(g.view(id).wind).toBe(false);
  });
  it("barter: semua menjawab dulu, lalu penawar memilih", () => {
    const g = main(start(3, 9), [2, 0, 0, 0, 0]), id = g.turn, [b, c] = g.players.map((p) => p.id).filter((x) => x !== id);
    for (const p of g.players) if (p.id !== id) p.goods = [0, 1, 0, 0, 0];
    g.act(id, { t: "offer", give: [1, 0, 0, 0, 0], get: [0, 1, 0, 0, 0] });
    const seq = g.seq;
    expect(g.actors).toEqual([b, c]);
    g.act(b, { t: "accept" });
    expect(g.seq).toBe(seq); // waktu yang lain tidak diulang
    expect(() => g.act(id, { t: "deal", p: b })).toThrow();
    g.act(c, { t: "accept" });
    expect(g.actors).toEqual([id]);
    g.act(id, { t: "deal", p: c });
    expect(g.players.find((p) => p.id === c)!.goods).toEqual([1, 0, 0, 0, 0]);
    expect(g.players.find((p) => p.id === id)!.goods).toEqual([1, 1, 0, 0, 0]);
    expect(() => g.act(id, { t: "offer", give: [1, 0, 0, 0, 0], get: [1, 0, 0, 0, 0] })).toThrow();
  });
  it("view tidak membocorkan isi tangan, kartu, dan poin pusaka lawan", () => {
    const g = start(3, 10);
    g.players[1].cards = [{ id: "pusaka", turn: 0 }]; g.players[1].goods = [0, 7, 0, 0, 0];
    const v = g.view("a"), foe = v.players[1];
    expect(foe).toMatchObject({ goods: 7, cards: 1, points: g.open(1) });
    expect(JSON.stringify(v)).not.toContain("pusaka");
    expect(g.view("b").secret).toBe(1);
  });
  it("pesan ngawur tidak merusak apa pun", () => {
    const g = main(start(3, 11), [9, 9, 9, 9, 9]), before = JSON.stringify(g.view(g.turn));
    for (const m of [null, {}, { t: "town", v: "x" }, { t: "route", e: -1 }, { t: "city", v: 999 }, { t: "bank", give: 0, get: 9 }, { t: "bank", give: -1, get: 1 }, { t: "offer", give: [1], get: [1] }, { t: "offer", give: [-1, 0, 0, 0, 1], get: [0, 1, 0, 0, 0] }, { t: "coin", get: 1.5 }, { t: "card", card: "__proto__" }, { t: "discard", goods: [1, 0, 0, 0, 0] }])
      expect(() => g.act(g.turn, m)).toThrow();
    expect(JSON.stringify(g.view(g.turn))).toBe(before);
  });
  it.each(REMPAH_MODES)("simulasi %s: bot menyelesaikan permainan di semua jumlah pemain", (mode) => {
    const { size, goal } = readRempah(mode), last = SIZES[size].last;
    for (const n of [2, 3, 4]) {
      const rounds: number[] = [], firsts = [0, 0, 0, 0]; let capped = 0;
      for (let s = 0; s < 20; s++) {
        const g = new Rempah(ids.slice(0, n), goal, 0, seeded(s * 7 + n), size);
        for (let k = 0; !g.winner && k < 12_000; k++) {
          g.bot(g.actors[0]);
          expect(g.players.every((p) => p.goods.every((x) => x >= 0))).toBe(true);
        }
        expect(g.winner).not.toBeNull();
        const w = g.players.findIndex((p) => p.id === g.winner);
        if (g.round > last) capped++; else expect(g.points(w)).toBeGreaterThanOrEqual(goal);
        rounds.push(g.round); firsts[w]++;
      }
      rounds.sort((a, b) => a - b);
      console.log(`${mode}, ${n} pemain: putaran ${rounds[2]}/${rounds[10]}/${rounds[17]}, menang per kursi ${firsts.slice(0, n)}, mentok ${capped}`);
      expect(capped).toBeLessThan(3);
    }
    expect(total(COST.kampung)).toBe(4);
  }, 60_000);
});
