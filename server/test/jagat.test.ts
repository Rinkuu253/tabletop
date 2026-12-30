import { describe, expect, it } from "vitest";
import { GAMES } from "../src/games.js";
import { Jagat, mineMap } from "../src/jagat.js";
import {
  DEPTHS,
  inflationAt,
  evenOut,
  ORDERS_COINS,
  JAGAT_GOALS,
  JAGAT_MODES,
  JAGAT_SIZES,
  mineCount,
  CARD_REFUND,
  OLD_RISES,
  RISE,
  risesFor,
} from "../src/jagat-data.js";
import { chartOf, scopeOf } from "../src/jagat-peta.js";
import {
  emptyCargo,
  GUARD_COINS,
  hop,
  KINDS,
  LOAD,
  PACE,
  roundsFor,
  sell,
  stepOf,
} from "../src/jagat-dagang.js";
import {
  BARE,
  DESERT_PAY,
  GUNUNG,
  GURUN,
  ICE,
  KUTUB,
  OASE,
  RIMBA,
  RIVERS,
  SAND,
  STEP,
} from "../src/jagat-lingkungan.js";
import { loadAt } from "../src/jagat-dagang.js";
import {
  ACTS,
  ALAM_LAST,
  BLESS,
  BLIGHT,
  SKY_LAST,
  WRECKS,
  effect,
  lateAt,
  QUAKE_PAIRS,
} from "../src/jagat-alam.js";
import {
  BATU,
  CENGKIH,
  chance,
  DOMBA,
  GARAM,
  GOODS,
  goodsOf,
  grows,
  gridOf,
  KAYU,
  ORE,
  PADI,
  PALA,
  tilesOf,
  VOID,
  cardCount,
  rulesOf,
  WORLDS,
} from "../src/rempah-map.js";
import { frozen } from "../src/rempah-laut.js";
import {
  FLEET_GAP,
  FLEET_LEAD,
  HERO_POINTS,
  HERO_TIE,
  MISSION_COUNT,
  MISSION_POINTS,
  MISSIONS,
  SHARE_COINS,
  shareOf,
} from "../src/jagat-armada.js";
import {
  eased,
  musimAt,
  swing,
  watered,
  YEAR_PART,
} from "../src/jagat-musim.js";
import {
  chartSea,
  DEEP,
  FISH_KINDS,
  floats,
  kindOf,
  SAIL,
  SHIP,
} from "../src/jagat-kapal.js";
import { decode, encode, stale } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const who = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
/** Monster cuma ada di Jagat Raya; aturannya diuji di peta lama supaya cepat */
class Wild extends Jagat {
  protected get wild() {
    return true;
  }
}
/** Ronde yang sudah lewat penempatan awal, di giliran pertama setelah dadu */
function ready(Kind = Jagat) {
  const g = new Kind(
    who(2),
    JAGAT_GOALS.segara[0],
    0,
    seeded(5),
    Kind === Wild ? "jagat" : "segara",
  ) as any;
  while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
  g.phase = "main";
  return g;
}

describe("jagat rempah", () => {
  it("peta: tambang empat logam, tidak bersebelahan dengan sesama tambang kalau muat", () => {
    for (const size of JAGAT_SIZES)
      for (let k = 0; k < 3; k++) {
        const m = mineMap(seeded(k), size);
        expect(m.good.filter((g) => g >= ORE).length).toBe(mineCount(size));
        expect(new Set(m.good.filter((g) => g >= ORE)).size).toBe(4);
      }
  }, 30_000);
  it("semua mode bisa dibuat dan diselesaikan bot, juga setelah disimpan lalu dibaca lagi", () => {
    // Peta lama cukup satu: cuma untuk ronde yang sudah jalan
    for (const [i, mode] of ["segara-60", "samudra-60", "jagat-30"].entries()) {
      const rng = seeded(i + 1);
      let g = GAMES.jagat.create(who(4 + i), mode, i % 4, rng) as Jagat;
      for (let k = 0; !g.winner && k < 80_000; k++) {
        g.bot(g.actors[0]);
        if (k === 150) g = decode<Jagat>(encode(g, rng), rng);
      }
      expect(g.winner, mode).not.toBeNull();
    }
  }, 400_000);
  it("logam disimpan terpisah dari barang, dan perak bisa jadi koin", () => {
    const g = ready(),
      id = g.turn,
      p = g.cur;
    g.kits[p].metals = [0, 0, 0, 0];
    g.stock(p, ORE + 2, 2);
    expect(g.view(id).jagat.metals).toEqual([0, 0, 2, 0]);
    g.act(id, { t: "cash", metal: 2 });
    expect([g.players[p].coins, g.view(id).jagat.metals[2]]).toEqual([6, 1]);
    expect(() => g.act(id, { t: "bank", give: 0, get: ORE + 3 })).toThrow();
  });
  it("monster menghentikan panen, dan jagoan yang menumbangkannya dapat jarahan", () => {
    const g = ready(Wild),
      id = g.turn,
      p = g.cur,
      h = g.kits[p].hero;
    g.monsters = [{ id: 9, kind: "babi", at: h.at, hp: 1, max: 2 }];
    expect(g.view(id).dry).toContain(h.at);
    g.act(id, { t: "strike", id: 9 });
    expect([g.monsters.length, g.kits[p].hunted, h.xp]).toEqual([0, 1, 1]);
    expect(() => g.act(id, { t: "strike", id: 9 })).toThrow();
  });
  it("badai: diumumkan dulu, jembatan tanpa besi hancur paling banyak 2 tiap pemain, yang berbesi selamat", () => {
    const g = ready(),
      sea = g.grid.edges.flatMap((e: any, i: number) =>
        e.cells.every((c: number) => g.map.island[c] === -1) ? [i] : [],
      ),
      c = g.grid.edges[sea[0]].cells[0];
    const inside = sea
      .filter((e: number) => g.grid.edges[e].cells.includes(c))
      .slice(0, 5);
    for (const e of inside) g.routes.set(e, 0);
    g.iron.add(inside[0]);
    g.ocean.storm = c;
    g.sky = {
      kind: "badai",
      at: g.round + 1,
      tiles: g.omen("badai"),
      edges: g.doomed(),
    };
    const doomed = [...g.sky.edges];
    expect(doomed.length).toBe(WRECKS);
    expect(doomed.every((e: number) => inside.slice(1).includes(e))).toBe(true);
    expect(g.view(g.turn).jagat.langit).toMatchObject({
      kind: "badai",
      on: false,
      left: 1,
      tiles: g.sky.tiles,
    });
    expect(g.view(g.turn).jagat.risk).toEqual(doomed);
    // Diperkuat setelah diumumkan: selamat, dan tidak ada gantinya
    g.iron.add(doomed[0]);
    g.round++;
    g.dawn([]);
    expect(inside.filter((e: number) => !g.routes.has(e))).toEqual([doomed[1]]);
    expect([g.view(g.turn).jagat.risk, g.view(g.turn).jagat.langit.on]).toEqual(
      [[], true],
    );
    g.round += SKY_LAST;
    g.dawn([]);
    expect([g.sky, g.ocean.storm]).toEqual([null, -1]);
  });
  it("cuaca: petaknya diumumkan dulu, hujan menggandakan dan badai menggagalkan tepat di situ, dan badai membagi ruginya rata", () => {
    const g = ready(),
      [v, t] = [...g.towns].find(([v]: any) =>
        g.grid.verts[v].cells.some((c: number) => g.shaky(c)),
      )!,
      tile = g.grid.verts[v].cells.find((c: number) => g.shaky(c));
    const count = (kind: string | null, tiles = [tile]) => {
      g.sky = kind && { kind, at: g.round, tiles, edges: [] };
      g.phase = "roll";
      const got: any[] = [],
        before = g.players[t.p].goods[g.map.good[tile]];
      g.reap(tile, got, t.p);
      const n = got.reduce((a, x) => a + x.n, 0);
      expect(g.players[t.p].goods[g.map.good[tile]] - before).toBe(n);
      return n;
    };
    const base = count(null);
    expect([
      count("hujan"),
      count("badai"),
      count("hujan", []),
      count("badai", []),
    ]).toEqual([base * 2, 0, base, base]);
    const big = GAMES.jagat.create(who(4), "segara-60", 0, seeded(3)) as any;
    while (big.round < 25) big.bot(big.actors[0]);
    big.players.forEach((_: any, p: number) => {
      const w = big.weights()[p],
        worth = (cs: number[]) =>
          cs.reduce((a, c) => a + chance(big.map.num[c]) * w[c], 0),
        all = w.flatMap((n: number, c: number) =>
          n && big.shaky(c) ? [c] : [],
        ),
        hit = big.omen("badai");
      expect(Math.abs(worth(hit) / worth(all) - BLIGHT)).toBeLessThan(0.3);
    });
    const v2 = [...big.towns].find(([, x]: any) => !x.big && !x.job)?.[0];
    if (v2 !== undefined) {
      big.towns.get(v2).job = "benteng";
      for (let k = 0; k < 20; k++)
        expect(
          big
            .omen("badai")
            .some((c: number) => big.grid.verts[v2].cells.includes(c)),
        ).toBe(false);
    }
    expect(BLIGHT).toBeLessThan(0.5);
  });
  it("hujan mengundi petak dari seluruh peta: yang kosong dan yang berkabut ikut, tanpa mengutamakan petak berpenghuni atau membocorkan isi kabut", () => {
    const g = GAMES.jagat.create(who(4), "segara-120", 0, seeded(3)) as any;
    while (g.round < 25) g.bot(g.actors[0]);
    const near = new Set(
        [...g.towns.keys()].flatMap((v: any) => g.grid.verts[v].cells),
      ),
      all = g.map.num.flatMap((_: any, c: number) =>
        g.dim(c) || (g.shaky(c) && c !== g.pirate) ? [c] : [],
      ) as number[],
      kinds = {
        kosong: (c: number) => !g.dim(c) && !near.has(c),
        dihuni: (c: number) => near.has(c),
        kabutDarat: (c: number) => g.dim(c) && g.map.good[c] >= 0,
        kabutLaut: (c: number) => g.dim(c) && g.map.island[c] < 0,
      },
      hits: number[] = [];
    for (let k = 0; k < 200; k++) hits.push(...g.omen("hujan"));
    expect(hits.length).toBe(200 * Math.round(all.length * BLESS));
    expect(hits.every((c) => all.includes(c))).toBe(true);
    for (const is of Object.values(kinds)) {
      const pool = all.filter(is).length;
      expect(pool).toBeGreaterThan(0);
      expect(
        Math.abs(hits.filter(is).length / 200 / pool - BLESS),
      ).toBeLessThan(0.05);
    }
    // Di layar: tanda di kabut kelihatan, isinya tidak, dan laut yang kabutnya sudah terbuka tidak ditandai
    const land = all.find((c) => kinds.kabutDarat(c) && g.shaky(c))!,
      water = all.find(kinds.kabutLaut)!;
    g.sky = { kind: "hujan", at: g.round, tiles: [land, water], edges: [] };
    const seen = g.view("p0");
    expect(seen.jagat.langit.tiles).toEqual([land, water]);
    expect([seen.map.good[land], seen.map.num[land]]).toEqual([
      seen.map.good[water],
      seen.map.num[water],
    ]);
    g.fog.delete(land);
    g.fog.delete(water);
    expect(g.view("p0").jagat.langit.tiles).toEqual([land]);
  });
  it("langit cerah: diumumkan dulu, satu putaran saja, dan cuma jenis petaknya yang terlihat", () => {
    const g = ready();
    // Undian badai belum ada di babak 1, jadi undian pertama itu langit cerah
    const rng = g.rng;
    Object.assign(g, { stage: 1, sky: null, shift: null, lastSky: "hujan" });
    g.skyAt = g.round;
    g.rng = () => 0;
    g.heavens([]);
    g.rng = rng;
    expect(g.sky).toMatchObject({ kind: "cerah", at: g.round + 1, tiles: [] });
    expect(g.view("p0").jagat.langit).toMatchObject({ on: false, peek: [] });
    const before = g.view("p0").map;
    g.round++;
    const { langit } = g.view("p1").jagat,
      land = [...g.fog].filter((c) => g.map.island[c as number] >= 0);
    expect(langit).toMatchObject({ on: true, left: 1 });
    expect(langit.peek.map((x: any) => x.c)).toEqual(land);
    for (const x of langit.peek) {
      expect(Object.keys(x).sort()).toEqual(["c", "good", "land"]);
      expect(x.good).toBe(g.map.good[x.c]);
    }
    // Petanya sendiri tetap tertutup, dan petaknya belum bisa dipakai
    expect(g.view("p0").map).toEqual(before);
    expect(g.fog.has(land[0])).toBe(true);
    g.round++;
    g.heavens([]);
    expect([g.sky, g.lastSky]).toEqual([null, "cerah"]);
    // Tidak dua kali berturut-turut, dan tidak kalau kabutnya tinggal sedikit
    const next = () => {
      g.sky = null;
      g.skyAt = g.round;
      g.rng = () => 0.1;
      g.heavens([]);
      g.rng = rng;
      return g.sky.kind;
    };
    expect(next()).toBe("hujan");
    g.lastSky = "hujan";
    g.fog = new Set([...g.fog].slice(0, 5));
    expect(next()).toBe("hujan");
  });
  it("tepi peta mengikuti pantai: laut paling jauh 3 petak dari darat, di luarnya tidak ada kabut, jalur, atau isi laut", () => {
    for (let k = 0; k < 4; k++) {
      const g = new Jagat(who(4), 60, 0, seeded(k)) as any,
        { cells, edges } = g.grid,
        off = (c: number) => g.map.island[c] === VOID;
      const far = cells.map((_: any, c: number) =>
          g.map.island[c] >= 0 ? 0 : 99,
        ),
        queue = cells.flatMap((_: any, c: number) => (far[c] ? [] : [c]));
      for (const c of queue)
        for (const d of cells[c].near)
          if (far[d] === 99) {
            far[d] = far[c] + 1;
            queue.push(d);
          }
      cells.forEach((_: any, c: number) => {
        if (far[c] <= 2) expect(off(c)).toBe(false);
        if (far[c] > 4) expect(off(c)).toBe(true);
      });
      expect(
        [
          ...g.fog,
          ...g.ocean.loot,
          ...g.ocean.flow,
          ...g.ocean.fish.map((f: any) => f.c),
        ].some(off),
      ).toBe(false);
      edges.forEach((e: any, i: number) => {
        if (e.cells.some(off)) expect(g.passable(i)).toBe(false);
      });
      // Garis tepinya terlihat dari awal, tapi isinya tidak
      expect(
        g
          .view("p0")
          .map.island.every((x: number, c: number) =>
            off(c) ? x === VOID : !g.fog.has(c) || x === -1,
          ),
      ).toBe(true);
    }
  });
  it("kartu: memilih satu dari dua yang jenisnya beda, sisanya ke dasar, dan cuma terlihat di giliran sendiri", () => {
    const g = ready(),
      id = g.turn,
      p = g.cur,
      n = g.deck.length;
    g.deck.push("jaga", "panen", "panen");
    const [a, b] = ["panen", "jaga"];
    g.players[p].goods = [9, 9, 9, 9, 9, 9, 9];
    expect([
      g.view(id).jagat.offer,
      g.view(g.players[1 - p].id).jagat.offer,
    ]).toEqual([[a, b], []]);
    expect(() => g.act(id, { t: "buy", pick: 2 })).toThrow();
    g.act(id, { t: "buy", pick: 1 });
    expect([g.players[p].cards.at(-1).id, g.deck[0], g.deck.length]).toEqual([
      b,
      a,
      n + 2,
    ]);
    g.deck = ["panen", "panen"];
    expect(g.view(id).jagat.offer).toEqual(["panen"]);
  });
  it("isi harta bisa ditebak: tergantung petaknya, dan barangnya yang paling sedikit dipunyai", () => {
    const g = ready(),
      [a, b] = g.players;
    a.goods = [1, 4, 0, 0, 2, 1, 1];
    b.goods = [0, 1, 0, 0, 0, 1, 1];
    expect(g.windfall(1, 3)).toEqual([1, 0, 1, 1, 0, 0, 0]);
    expect(g.prize(7)).toBe(g.prize(7));
  });
  it("samudra: pulau pertama paling besar, tiap pulau kecil 3 sampai 5 jenis barang, dan yang sejenis tidak menggerombol", () => {
    for (let k = 0; k < 4; k++) {
      const m = mineMap(seeded(k + 20), "segara"),
        size = new Map<number, number>();
      for (const x of m.island) if (x >= 0) size.set(x, (size.get(x) ?? 0) + 1);
      expect([size.size, [...size.values()].reduce((a, b) => a + b)]).toEqual([
        13, 200,
      ]);
      expect(size.get(0)).toBe(Math.max(...size.values()));
      expect(Math.min(...size.values())).toBeGreaterThanOrEqual(6);
      const { cells } = gridOf("segara");
      for (let i = 1; i < 13; i++) {
        const kinds = new Set(
          m.good.filter((g, c) => m.island[c] === i && g >= 0 && g < ORE),
        );
        expect(kinds.size).toBeGreaterThanOrEqual(3);
        expect(kinds.size).toBeLessThanOrEqual(5);
        // Selalu ada bahan bangunan dan ada pangan
        expect(
          [
            [KAYU, BATU],
            [GARAM, PADI, DOMBA],
          ].map((want) => want.some((g) => kinds.has(g))),
        ).toEqual([true, true]);
      }
      m.good.forEach((g, c) => {
        if (g < 0 || g >= ORE) return;
        const same = cells[c].near.filter((x) => m.good[x] === g);
        expect(same.length).toBeLessThanOrEqual(1);
      });
    }
  });
  it("kabut: acak di darat dan laut, isinya tidak bocor ke layar, kota selalu kelihatan, dan membukanya memberi poin", () => {
    const shapes = new Set<string>();
    for (let k = 0; k < 4; k++) {
      const g = new Jagat(who(6), 80, 0, seeded(k)) as any,
        v = g.view("p0"),
        dark = [...g.fog] as number[];
      shapes.add(dark.join());
      expect(
        dark.some((c) => g.map.island[c] < 0) &&
          dark.some((c) => g.map.island[c] >= 0),
      ).toBe(true);
      expect(
        dark.every(
          (c) =>
            v.map.island[c] === -1 &&
            v.map.good[c] === -1 &&
            v.map.num[c] === 0,
        ),
      ).toBe(true);
      expect(
        [
          ...v.jagat.mines.map((m: any) => m.c),
          ...v.ocean.fish.map((f: any) => f.c),
          ...v.ocean.loot,
          ...v.ocean.flow,
          ...v.jagat.cities.map((c: any) => c.c),
          ...v.map.ports.flatMap((p: any) => g.grid.edges[p.edge].cells),
        ].filter((c) => g.fog.has(c)),
      ).toEqual([]);
      expect(g.townSpots(0).length).toBeGreaterThan(30);
    }
    expect(shapes.size).toBe(4);
    const g = ready(),
      p = g.cur,
      was = g.open(p);
    g.kits[p].charted = 0;
    const base = g.open(p),
      some = [...g.fog]
        .slice(0, chartOf("segara"))
        .flatMap((c: number) => g.grid.cells[c].verts);
    g.clear(p, some, []);
    expect(g.kits[p].charted).toBeGreaterThanOrEqual(chartOf("segara"));
    expect(g.open(p) - base).toBe(
      Math.floor(g.kits[p].charted / chartOf("segara")),
    );
    expect(was).toBeGreaterThanOrEqual(base);
  });
  it("penemu pulau dapat 2 poin, yang menyusul 1", () => {
    const g = ready(),
      isle = [...new Set(g.map.island as number[])].find(
        (x) => x > 0 && !g.players.some((q: any) => q.isles.has(x)),
      )!;
    const at = () =>
      g.grid.verts.findIndex(
        (_: any, v: number) =>
          g.roomy(v) &&
          g.map.island[
            g.grid.verts[v].cells.find((c: number) => g.map.island[c] >= 0)
          ] === isle,
      );
    const gain = (p: number) => {
      const chart = () => Math.floor(g.kits[p].charted / chartOf("segara")),
        was = g.open(p) - chart();
      g.settle(p, at(), []);
      return g.open(p) - chart() - was;
    };
    // Kampungnya sendiri 1 poin
    expect([gain(0), gain(1)]).toEqual([3, 2]);
  });
  it("jalur rempah biasa tidak punya tombol jagat", () => {
    const g = GAMES.rempah.create(who(2), "sedang-10", 0, seeded(1)) as any;
    expect(g.view("p0").jagat).toBeUndefined();
    expect(() => g.act(g.turn, { t: "cash", metal: 2 })).toThrow();
  });
  it("tambang: harus digali dulu, hasilnya 1, habis, digali lebih dalam, lalu runtuh", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      v = [...g.towns].find(([, t]: any) => t.p === p)![0];
    const c = g.grid.verts[v].cells.find((x: number) => g.map.island[x] >= 0),
      m = g.fresh(c, 0);
    g.monsters = [];
    g.pirate = -1;
    g.map.good[c] = ORE;
    g.map.num[c] = 5;
    g.mines = [m];
    g.towns.get(v).big = true;
    g.kits[p].metals = [0, 0, 0, 0];
    g.reap(c, []);
    expect(g.kits[p].metals[0]).toBe(0);
    g.players[p].goods = [3, 3, 9, 3, 3, 3, 3];
    g.act(id, { t: "dig", tile: c });
    g.reap(c, []);
    expect([g.kits[p].metals[0], m.left]).toEqual([1, 19]);
    m.left = 1;
    g.reap(c, []);
    g.settleMines([]);
    expect(m.closed).toBe(g.round);
    g.players[p].coins = 20;
    g.act(id, { t: "deepen", tile: c });
    expect([m.level, m.left, m.closed, g.players[p].coins]).toEqual([
      2, 15, -1, 17,
    ]);
    m.level = 8;
    m.left = 0;
    g.settleMines([]);
    g.round += 2;
    g.dawn([]);
    expect(g.mines.includes(m)).toBe(false);
    expect(g.map.good[c]).toBeLessThan(ORE);
    g.round += 4;
    g.dawn([]);
    expect(g.mines.length).toBe(1);
  });
  it("jagoan bisa gugur, dan yang baru harus direkrut", () => {
    const g = ready(Wild),
      p = g.cur,
      id = g.turn,
      h = g.kits[p].hero;
    h.xp = 5;
    g.wound(p, 99, []);
    expect([h.out, h.xp]).toEqual([true, 0]);
    expect(() => g.act(id, { t: "walk", tile: 0 })).toThrow();
    g.players[p].goods = [0, 1, 1, 0, 0, 0, 0];
    g.act(id, { t: "recruit" });
    expect([h.out, h.hp]).toEqual([false, 4]);
  });
  it("monster menghantam areanya di awal putaran", () => {
    const g = ready(Wild),
      p = g.cur,
      h = g.kits[p].hero;
    for (const kind of ["babi", "gendruwo", "naga"] as const) {
      const m = { id: 1, kind, at: 12, hp: 5, max: 5, dir: 0 };
      g.monsters = [m];
      g.aim(m);
      const area = g.area(m);
      expect(area.length).toBeGreaterThan(0);
      h.at = area[0];
      h.hp = 4;
      h.out = false;
      g.rampage([]);
      expect(h.hp).toBeLessThan(4);
    }
  });
  it("logam bisa dibarter antar pemain", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      other = g.players[1 - p];
    g.kits[p].metals = [2, 0, 0, 0];
    g.kits[1 - p].metals = [0, 0, 0, 0];
    other.goods = [3, 0, 0, 0, 0, 0, 0];
    g.act(id, {
      t: "offer",
      give: [0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
      get: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    });
    g.act(other.id, { t: "accept" });
    expect([
      g.kits[p].metals[0],
      g.kits[1 - p].metals[0],
      other.goods[0],
    ]).toEqual([0, 2, 2]);
  });
  it("jagoan tidak pernah ke laut, dan tanpa jembatan tidak bisa pindah pulau", () => {
    const g = ready(Wild),
      p = g.cur,
      h = g.kits[p].hero;
    g.routes.clear();
    for (let c = 0; c < g.map.island.length; c++) {
      if (g.map.island[c] < 0) continue;
      h.at = c;
      for (const d of g.walk(p)) expect(g.map.island[d]).toBe(g.map.island[c]);
    }
  });
  it("peta kerajaan: 120 petak darat, selatnya sempit, dan monster cuma keluar dari sarang", () => {
    for (let k = 0; k < 5; k++) {
      const g = new Wild(who(4), 40, 0, seeded(k), "jagat") as any;
      expect(g.map.island.filter((x: number) => x >= 0).length).toBe(120);
      expect(g.lairs.length).toBe(6);
      g.spawn("babi", []);
      expect(g.lairs).toContain(g.monsters[0].at);
    }
  });

  /** Pemain yang jalan punya jalur `n` ruas dari kampungnya ke kota 0, tanpa gangguan */
  function linked(n = 4, Kind = Jagat) {
    const g = ready(Kind),
      p = g.cur,
      { verts, edges } = g.grid,
      v = [...g.towns].find(([, t]: any) => t.p === p)![0],
      path = [v];
    g.cities[0].base[0] = g.cities[0].now[0] = 3;
    g.monsters = [];
    g.pirate = -1;
    g.ocean = null;
    g.routes.clear();
    while (path.length <= n) {
      const w = verts[path.at(-1)!].near.find(
        (x: number) =>
          !path.includes(x) && verts[x].cells.length === 3 && !g.towns.has(x),
      )!;
      g.routes.set(
        verts[w].edges.find((e: number) =>
          [edges[e].a, edges[e].b].includes(path.at(-1)),
        ),
        p,
      );
      path.push(w);
    }
    // Kota pindah ke petak yang cuma disentuh ujung jalurnya
    const c = verts[path.at(-1)!].cells.find(
      (x: number) =>
        !g.grid.cells[x].verts.some((y: number) =>
          path.slice(0, -1).includes(y),
        ),
    )!;
    g.cities[0].c = c;
    return { g, p, id: g.turn, path };
  }
  const cargo = (...xs: [number, number][]) => {
    const out = emptyCargo();
    for (const [i, n] of xs) out[i] = n;
    return out;
  };

  it("lingkungan: ukurannya tetap dan letaknya acak, tanpa padi di gurun, dan sungainya dari gunung sampai laut", () => {
    const places = new Set<string>();
    for (let k = 0; k < 6; k++) {
      const m = mineMap(seeded(k + 40), "segara"),
        { cells, edges, verts } = gridOf("segara"),
        t = m.terrain!,
        land = (kind: number) =>
          cells.flatMap((_, c) =>
            t[c] === kind && m.island[c] >= 0 ? [c] : [],
          );
      const ice = land(KUTUB),
        sand = [...land(GURUN), ...land(OASE)],
        empty = (cs: number[]) => cs.filter((c) => m.good[c] < 0).length;
      expect([
        ice.length,
        empty(ice),
        sand.length,
        empty(sand),
        land(OASE).length,
        land(GUNUNG).length,
        land(RIMBA).length,
      ]).toEqual([ICE.all, ICE.bare, SAND.all, SAND.bare, SAND.oases, 14, 14]);
      expect(m.good.filter((g, c) => m.island[c] >= 0 && g < 0).length).toBe(
        BARE,
      );
      expect(
        [...land(GUNUNG), ...land(RIMBA)].every((c) => m.good[c] < 0),
      ).toBe(true);
      expect(sand.some((c) => m.good[c] === 2)).toBe(false);
      for (let i = 0; i < 13; i++)
        expect(
          m.good.filter((g, c) => g >= 0 && m.island[c] === i).length,
        ).toBeGreaterThanOrEqual(4);
      expect(m.river).toHaveLength(RIVERS);
      for (const r of m.river!) {
        const ends = (e: number) => [edges[e].a, edges[e].b],
          at = (e: number) => ends(e).flatMap((v) => verts[v].cells);
        expect(at(r[0]).some((c) => t[c] === GUNUNG)).toBe(true);
        expect(at(r.at(-1)!).some((c) => m.island[c] < 0)).toBe(true);
        r.slice(1).forEach((e, n) =>
          expect(ends(e).some((v) => ends(r[n]).includes(v))).toBe(true),
        );
      }
      places.add(ice.join());
    }
    expect(places.size).toBe(6);
  });
  it("lingkungan: gunung menutup jalur, rimba menahan perompak, es dan sungai mengubah harga jalur", () => {
    const g = new Jagat(who(4), 60, 0, seeded(3)) as any,
      t = g.map.terrain,
      { edges, cells } = g.grid,
      all = edges.map((_: any, e: number) => e);
    g.fog.clear();
    g.yearFrom = -1;
    const peaks = all.filter(
      (e: number) =>
        edges[e].cells.length === 2 &&
        edges[e].cells.every((c: number) => t[c] === GUNUNG),
    );
    expect(peaks.length).toBeGreaterThan(8);
    expect(peaks.some((e: number) => g.passable(e))).toBe(false);
    const woods = t.flatMap((x: number, c: number) => (x === RIMBA ? [c] : [])),
      beside = cells[woods[0]].near.find((c: number) => g.map.good[c] >= 0);
    expect(g.guarded(woods[0])).toBe(true);
    if (beside !== undefined) expect(g.guarded(beside)).toBe(true);
    const river = g.map.river[0][1],
      iced = all.find((e: number) => frozen(g.map, e)),
      wood = all.find(
        (e: number) =>
          edges[e].cells.length === 2 &&
          edges[e].cells.every((c: number) => t[c] === RIMBA),
      );
    expect([g.toll(river), g.toll(iced), g.toll(wood)]).toEqual([
      [2, 0, 0, 0, 0, 1, 0],
      [1, 0, 0, 0, 0, 0, 0],
      [2, 0, 0, 0, 0, 1, 0],
    ]);
    // Di laut beku bukan jembatan: tidak bisa diperkuat, dan tidak jadi sasaran badai
    g.routes.set(iced, 0);
    expect(g.bracing(0)).not.toContain(iced);
    // Yang masih tertutup tidak membocorkan harga atau isinya
    for (const c of woods) g.fog.add(c);
    expect(g.toll(wood)).toEqual([1, 0, 0, 0, 0, 1, 0]);
    expect(woods.every((c: number) => g.view("p0").map.terrain[c] === 0)).toBe(
      true,
    );
    expect(g.view("p0").jagat.haze.every((h: any) => g.fog.has(h.c))).toBe(
      true,
    );
  });
  it("lingkungan: bandar di kutub panen 1, kampung di kaki gunung menyingkap lebih jauh, kota gurun membayar lebih", () => {
    const g = new Jagat(who(4), 60, 0, seeded(3)) as any,
      t = g.map.terrain,
      { cells, verts } = g.grid;
    const c = cells.findIndex(
        (_: any, c: number) =>
          t[c] === KUTUB && g.map.good[c] >= 0 && g.map.good[c] < ORE,
      ),
      got: any[] = [];
    g.towns.set(cells[c].verts[0], { p: 0, big: true });
    g.reap(c, got);
    expect(got[0].n).toBe(1);
    const v = verts.findIndex(
        (x: any) =>
          x.cells.length === 3 &&
          x.cells.filter((d: number) => t[d] === GUNUNG).length === 1 &&
          x.cells.every((d: number) => g.map.island[d] === 0),
      ),
      around = [
        ...new Set(
          verts[v].cells.flatMap((d: number) =>
            cells[d].verts.flatMap((w: number) => verts[w].cells),
          ),
        ),
      ] as number[];
    for (const d of around) g.fog.add(d);
    g.phase = "main";
    g.settle(0, v, []);
    expect(around.some((d) => g.fog.has(d))).toBe(false);
    const dear = g.cities.filter((x: any) => x.dear);
    expect(dear).toHaveLength(1);
    expect(t[dear[0].c]).toBe(GURUN);
  });
  it("karavan: sungai dua kali lebih cepat, gurun lebih lambat, kecuali di tepi oasis", () => {
    const m = mineMap(seeded(41), "segara"),
      { edges, verts } = gridOf("segara"),
      walk = (r: number[]) => {
        const out = [
          [edges[r[0]].a, edges[r[0]].b].find(
            (v) => ![edges[r[1]].a, edges[r[1]].b].includes(v),
          )!,
        ];
        for (const e of r)
          out.push(edges[e].a === out.at(-1) ? edges[e].b : edges[e].a);
        return out;
      };
    const r = m.river![0],
      path = walk(r);
    expect([hop(m, path, 0), roundsFor(m, path)]).toEqual([
      Math.min(6, r.length),
      Math.ceil(r.length / 6),
    ]);
    const at = (e: number) => edges[e].cells.map((c) => m.terrain![c]),
      sandy = edges.findIndex(
        (x, e) => at(e).every((k) => k === GURUN) && x.cells.length === 2,
      ),
      oasis = edges.findIndex(
        (x, e) =>
          at(e).includes(OASE) &&
          at(e).includes(GURUN) &&
          !m.river!.flat().includes(e),
      );
    expect([
      stepOf(m, sandy),
      stepOf(m, oasis),
      stepOf({ ...m, terrain: undefined }, sandy),
    ]).toEqual([STEP.gurun, STEP.biasa, STEP.biasa]);
    expect(verts.length).toBeGreaterThan(0);
  });
  it("kota dagang: empat, petaknya tidak panen, dan tiap barang punya kota murah dan mahal", () => {
    for (let k = 0; k < 4; k++) {
      const g = new Jagat(who(4), 40, 0, seeded(k)) as any;
      expect(new Set(g.cities.map((x: any) => x.c)).size).toBe(4);
      for (const x of g.cities) {
        expect([g.map.good[x.c], g.map.num[x.c]]).toEqual([-1, 0]);
        expect(x.base[x.stuff]).toBe(
          1 +
            (x.dear ? DESERT_PAY.good : 0) +
            Number(x.stuff === CENGKIH || x.stuff === PALA),
        );
        expect(g.lairs).not.toContain(x.c);
      }
      for (let i = 0; i < KINDS; i++) {
        const all = g.cities.map((x: any) => x.base[i]);
        expect(Math.max(...all)).toBeGreaterThan(Math.min(...all));
      }
    }
  });
  it("karavan: jalan sendiri, terjual sesuai perkiraan, dan harganya turun", () => {
    const { g, p, id, path } = linked(4),
      city = g.cities[0],
      load = cargo([0, 2], [ORE, 1]);
    g.players[p].goods = [2, 0, 0, 0, 0, 0, 0];
    g.kits[p].wares = [1, 0, 0, 0, 0, 0];
    g.players[p].coins = 0;
    g.asks = [];
    const trip = g.view(id).jagat.trips.find((x: any) => x.city === 0);
    expect([trip.path, trip.rounds]).toEqual([path, Math.ceil(4 / PACE)]);
    expect(() =>
      g.act(id, { t: "kirim", city: 0, cargo: cargo([0, LOAD + 1]) }),
    ).toThrow();
    const { coins } = sell(city, load, false),
      before = city.now[0];
    g.act(id, { t: "kirim", city: 0, cargo: load });
    expect([g.players[p].goods[0], g.kits[p].wares[0]]).toEqual([0, 0]);
    expect(() => g.act(id, { t: "kirim", city: 0, cargo: load })).toThrow(
      "masih di jalan",
    );
    g.travel([]);
    expect(g.caravans[0].at).toBe(PACE);
    g.travel([]);
    expect([g.caravans.length, g.players[p].coins, g.kits[p].trips]).toEqual([
      0,
      coins + 1,
      1,
    ]);
    expect(city.now[0]).toBeLessThan(before);
  });
  it("pesanan kota dipenuhi karavan yang membawa dua barangnya, dan bazaar menaikkan harga perhiasan", () => {
    const { g, p, id } = linked(2),
      was = g.open(p);
    g.kits[p].wares = [2, 0, 0, 0, 0, 0];
    g.asks = [{ city: 0, wares: [0, 0] }];
    g.act(id, { t: "kirim", city: 0, cargo: cargo([ORE, 2]) });
    const coins = g.players[p].coins;
    g.travel([]);
    expect([g.open(p) - was, g.players[p].coins - coins]).toEqual([
      2,
      ORDERS_COINS,
    ]);
    expect(sell(g.cities[0], cargo([ORE + 3, 1]), true).coins).toBe(
      sell(g.cities[0], cargo([ORE + 3, 1]), false).coins * 2,
    );
  });
  it("karavan dicegat monster, tapi tidak kalau dikawal", () => {
    for (const escort of [false, true]) {
      const { g, p, id, path } = linked(6, Wild),
        h = g.kits[p].hero;
      g.players[p].goods = [4, 0, 0, 0, 0, 0, 0];
      h.at = escort
        ? g.grid.verts[path[0]].cells.find((c: number) => g.map.island[c] >= 0)
        : g.cities[2].c;
      g.act(id, { t: "kirim", city: 0, cargo: cargo([0, 4]), escort });
      g.travel([]);
      const x = g.caravans[0],
        cell = g.grid.verts[path[x.at]].cells[0];
      g.monsters = [{ id: 1, kind: "babi", at: cell, hp: 2, max: 2, dir: 0 }];
      g.ambush([]);
      expect(x.cargo[0]).toBe(escort ? 4 : 2);
    }
  });
  it("jalur terputus: muatannya pulang", () => {
    const { g, p, id } = linked(6);
    g.players[p].goods = [3, 0, 0, 0, 0, 0, 0];
    g.act(id, { t: "kirim", city: 0, cargo: cargo([0, 3]) });
    g.routes.clear();
    g.travel([]);
    expect([g.caravans.length, g.players[p].goods[0]]).toEqual([0, 3]);
  });
  it("tambang: makin dalam makin mahal, isinya 20 turun sampai 5, dan habis setelah tingkat 4", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      v = [...g.towns].find(([, t]: any) => t.p === p)![0],
      c = g.grid.verts[v].cells.find((x: number) => g.map.island[x] >= 0),
      m = g.fresh(c, 0);
    g.mines = [m];
    m.digs = [p];
    const seen = [m.left],
      paid: number[] = [];
    for (let to = 2; to <= 4; to++) {
      m.left = 0;
      g.settleMines([]);
      g.players[p].coins = 20;
      g.players[p].goods = [0, 0, 3, 0, 0, 0, 3];
      g.act(id, { t: "deepen", tile: c });
      expect(m.level).toBe(to);
      seen.push(m.left);
      paid.push(20 - g.players[p].coins);
    }
    expect(seen).toEqual([20, 15, 11, 8]);
    expect(paid).toEqual([3, 5, 8]);
    m.left = 0;
    g.settleMines([]);
    expect(g.mines.includes(m)).toBe(false);
    for (const d of DEPTHS)
      for (const n of d.left) {
        expect(n).toBeGreaterThanOrEqual(5);
        expect(n).toBeLessThanOrEqual(20);
      }
  });
  it("bengkel: satu tiap pemain, naik sampai level 3, dan tiap level membuka yang dijanjikan", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      v = [...g.towns].find(([, x]: any) => x.p === p)![0],
      was = g.open(p),
      t = () => g.towns.get(v);
    const rich = () => {
      g.players[p].goods = [9, 9, 9, 9, 9, 9, 9];
      g.kits[p].metals = [9, 9, 9, 9];
      g.kits[p].wares = [0, 0, 0, 0, 0, 0];
    };
    g.round = 1;
    rich();
    g.act(id, { t: "job", job: "bengkel", v });
    expect(() => g.act(id, { t: "craft", ware: 2 })).toThrow("level 2");
    g.act(id, { t: "craft", ware: 0 });
    expect(() => g.act(id, { t: "craft", ware: 0 })).toThrow("sudah bekerja");
    g.busy = 0;
    expect(() => g.act(id, { t: "craft", ware: 1 })).toThrow("ahli");
    // Naik level ikut inflasi, bahan barang jadi tidak
    g.round = 19;
    rich();
    g.act(id, {
      t: "job",
      job: "bengkel",
      v,
      levy: [0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0],
    });
    expect([t().level, g.players[p].goods, g.kits[p].metals]).toEqual([
      2,
      [8, 9, 9, 9, 9, 8, 9],
      [8, 8, 9, 9],
    ]);
    g.act(id, { t: "craft", ware: 3 });
    expect([
      t().skill,
      t().jewel,
      g.players[p].goods[4],
      g.kits[p].metals[3],
      g.open(p) - was,
    ]).toEqual([0, 3, 8, 7, 1]);
    g.busy = 0;
    expect(() => g.act(id, { t: "craft", ware: 2 })).toThrow("ahli");
    rich();
    g.act(id, { t: "job", job: "bengkel", v });
    g.act(id, { t: "craft", ware: 0 });
    g.act(id, { t: "craft", ware: 3 });
    expect(() => g.act(id, { t: "craft", ware: 0 })).toThrow("sudah bekerja");
    expect([
      t().level,
      g.open(p) - was,
      !!g.view(id).towns.find((x: any) => x.v === v).famed,
    ]).toEqual([3, 2, true]);
    expect(() => g.act(id, { t: "job", job: "bengkel", v })).toThrow();
    expect(g.view(id).jagat.why.bengkel.short).toBe("Sudah level paling atas");
  });
  it("ronde lama dengan dua bengkel digabung jadi satu, tanpa mengurangi poin", () => {
    const rng = seeded(8),
      g = new Jagat(who(4), 40, 0, rng) as any;
    while (g.setup) g.bot(g.actors[0]);
    const own = (p: number) =>
      [...g.towns.values()].filter((t: any) => t.p === p) as any[];
    Object.assign(own(0)[0], { job: "bengkel", skill: 3, made: 4 });
    Object.assign(own(0)[1], { job: "bengkel", skill: 0, made: 5 });
    Object.assign(own(1)[0], { job: "bengkel", skill: 1, made: 2 });
    Object.assign(own(1)[1], { job: "bengkel" });
    Object.assign(own(2)[0], { job: "bengkel", skill: 1, made: 1 });
    g.busy = new Set([1]);
    const data = encode({ game: g, recap: null }, rng),
      back = decode<any>(data, rng).game;
    expect(stale(data, "jagat", JAGAT_MODES[0], who(4), rng, 0)).toBe("");
    expect(
      [0, 1, 2, 3].map((p) => [
        back.level(p),
        back.skills(p),
        back.jobs(p).length,
      ]),
    ).toEqual([
      [3, [0, 3], 1],
      [2, [1], 1],
      [1, [1], 1],
      [0, [], 0],
    ]);
    // Dua bengkel ternama dulu bernilai 4: sekarang ternama 3, kampung 1, dan 1 poin simpanan
    expect(back.open(0) - g.open(0)).toBe(3);
    expect(back.open(1) - g.open(1)).toBe(1);
    const was = back.open(0);
    back.mend();
    expect(back.open(0)).toBe(was);
  });
  it("keraton 5 poin di sini, dan selalu ada satu pesanan yang minta 1 barang", () => {
    const g = ready(),
      p = g.cur,
      t = [...g.towns.values()].find((x: any) => x.p === p) as any,
      was = g.open(p);
    t.big = t.top = true;
    expect(g.open(p) - was).toBe(4);
    for (let k = 0; k < 30; k++) {
      expect(g.asks.map((a: any) => a.wares.length).sort()).toEqual([1, 2, 2]);
      expect(new Set(g.asks.map((a: any) => a.city)).size).toBe(3);
      g.asks[k % 3] = g.newAsk(g.asks[k % 3]);
    }
  });
  it("ronde lama: gelar bangsawan yang sudah dibeli tetap jadi poin, dan satu pesanan dikecilkan", () => {
    const rng = seeded(8),
      g = new Jagat(who(4), 40, 0, rng) as any;
    for (let k = 0; k < 400; k++) g.bot(g.actors[0]);
    const was = g.open(0);
    g.kits.forEach((k: any) => {
      k.noble = 2;
    });
    g.asks = [0, 1, 2].map((city) => ({ city, wares: [0, 1] }));
    const data = encode({ game: g, recap: null }, rng),
      back = decode<any>(data, rng).game;
    expect(stale(data, "jagat", JAGAT_MODES[0], who(4), rng, 0)).toBe("");
    expect([
      back.open(0) - was,
      "noble" in back.kits[0],
      back.asks.map((a: any) => a.wares.length),
    ]).toEqual([2, false, [1, 2, 2]]);
    back.mend();
    expect(back.open(0) - was).toBe(2);
  });
  it("ronde dari sebelum ada kota dagang tetap bisa dilanjutkan", () => {
    const rng = seeded(8),
      g = new Jagat(who(4), 40, 0, rng) as any;
    for (let k = 0; k < 400; k++) g.bot(g.actors[0]);
    for (const k of ["cities", "caravans", "fairAt", "busy"]) delete g[k];
    g.asks = [
      [0, 3],
      [1, 2],
    ];
    g.wares = [5, 6, 7, 22, 30];
    g.forged = 0;
    for (const k of g.kits) {
      k.wares = [1, 0, 0, 2, 1];
      delete k.trips;
      delete k.earned;
    }
    for (const t of g.towns.values()) delete t.skill;
    expect(
      stale(
        encode({ game: g, recap: null }, rng),
        "jagat",
        JAGAT_MODES[0],
        who(4),
        rng,
        0,
      ),
    ).toBe("");
    const back = decode<any>(encode(g, rng), rng);
    expect([back.cities.length, back.kits[0].wares]).toEqual([
      4,
      [0, 0, 2, 1, 0, 0],
    ]);
  });
  it("menukar logam dan membuat barang cuma menerima nomor yang sah", () => {
    const rng = seeded(9),
      g = new Jagat(who(4), 80, 0, rng) as any;
    for (let k = 0; k < 4000 && !(g.phase === "main" && g.round > 5); k++)
      g.bot(g.actors[0]);
    const p = g.cur,
      id = g.players[p].id,
      kit = g.kits[p];
    const town = [...g.towns.values()].find((t: any) => t.p === p) as any;
    if (!g.shop(p))
      Object.assign(town, { big: false, top: false, job: "bengkel" });
    g.busy = 0;
    kit.metals = [0, 0, 0, 0];
    g.players[p].coins = 2;
    const all = () => JSON.stringify([g.kits, g.players, [...g.towns]]),
      before = all();
    for (const x of [
      "length",
      ["length"],
      "0",
      "map",
      "__proto__",
      -1,
      0.5,
      9,
      null,
    ]) {
      expect(() => g.act(id, { t: "cash", metal: x }), `${x}`).toThrow(
        "Logamnya tidak ada",
      );
      expect(() => g.act(id, { t: "craft", ware: x }), `${x}`).toThrow(
        "Pilih barang jualannya",
      );
    }
    expect(all() === before).toBe(true);
    kit.metals = [1, 0, 0, 0];
    g.act(id, { t: "cash", metal: 0 });
    expect([kit.metals, g.players[p].coins]).toEqual([[0, 0, 0, 0], 5]);
    // Meja yang sudah terlanjur rusak dipulihkan waktu dibuka lagi
    kit.metals = [2, 1, 3];
    expect(decode<any>(encode(g, rng), rng).kits[p].metals).toEqual([
      2, 1, 3, 0,
    ]);
  });
  it("ronde dari sebelum ada Kain dan Arca: gudang, muatan, dan harga kotanya dilengkapi", () => {
    const rng = seeded(9),
      g = new Jagat(who(4), 80, 0, rng) as any;
    for (let k = 0; k < 1500; k++) g.bot(g.actors[0]);
    for (const k of g.kits) k.wares = [1, 0, 0, 2];
    for (const x of g.caravans) x.cargo = x.cargo.slice(0, 11);
    for (const x of g.cities) {
      x.base = x.base.slice(0, 11);
      x.now = x.now.slice(0, 11);
    }
    const back = decode<any>(encode(g, rng), rng);
    expect(back.kits[0].wares).toEqual([1, 0, 0, 2, 0, 0]);
    for (const x of back.cities) {
      expect([x.base.length, x.now.length]).toEqual([13, 13]);
      expect(Math.min(...x.now)).toBeGreaterThan(0);
    }
    for (let k = 0; k < 2000 && !back.winner; k++) back.bot(back.actors[0]);
    expect(back.round).toBeGreaterThan(g.round);
  }, 20_000);
  it("gempa: diumumkan dulu, 4 petak bertukar 3 putaran, kembali persis, dan tidak merugikan orang yang sama dua kali", () => {
    for (let k = 0; k < 20; k++) {
      const g = ready(),
        before = [...g.map.num];
      g.rng = seeded(k);
      g.lastAlam = "pancaroba";
      g.late = true;
      g.round = g.shiftAt = 9;
      g.hurtBy = [k % 2];
      const weigh = g.weights();
      g.stir([]);
      if (!g.shift) continue;
      expect([g.shift.kind, g.shift.swaps.length, g.map.num]).toEqual([
        "gempa",
        0,
        before,
      ]);
      // Pertukarannya sudah pasti dan terlihat sejak diumumkan
      const plan = g.shift.plan;
      expect(plan.length).toBeGreaterThan(0);
      g.round++;
      g.stir([]);
      const swaps = g.shift?.swaps ?? [];
      expect(swaps).toEqual(plan);
      expect(swaps.length % 2).toBe(0);
      expect(swaps.length).toBeLessThanOrEqual(QUAKE_PAIRS * 2);
      for (const s of swaps) {
        expect(g.map.good[s.c]).toBeLessThan(ORE);
        expect(g.map.num[s.c]).toBe(s.to);
        expect(g.lasting(s.c)).toBe(before[s.c]);
      }
      expect([...g.map.num].sort()).toEqual([...before].sort());
      expect(effect(swaps, weigh)[k % 2]).toBeGreaterThanOrEqual(0);
      if (!swaps.length) continue;
      g.round += ALAM_LAST - 1;
      g.stir([]);
      expect(g.map.num).not.toEqual(before);
      g.round++;
      g.stir([]);
      expect([g.shift, g.map.num]).toEqual([null, before]);
    }
  }, 30_000);
  it("pancaroba: angka yang sama pindah ke angka yang sama, titiknya beda, dan tambang tetap", () => {
    const g = ready(),
      before = [...g.map.num],
      area = before.flatMap((_: number, c: number) => (g.shaky(c) ? [c] : []));
    g.shift = { kind: "pancaroba", at: g.round, area, swaps: [] };
    g.stir([]);
    const to = new Map<number, number>();
    g.map.num.forEach((n: number, c: number) => {
      if (!area.includes(c)) return expect(n).toBe(before[c]);
      expect(to.get(before[c]) ?? n).toBe(n);
      to.set(before[c], n);
      expect(chance(n)).not.toBe(chance(before[c]));
    });
    expect(new Set(to.values()).size).toBe(to.size);
    expect(g.view(g.turn).jagat.alam.left).toBe(ALAM_LAST);
    g.round += ALAM_LAST;
    g.stir([]);
    expect(g.map.num).toEqual(before);
  });
  it("angka 7: 16 barang kehilangan 8, 7, 6, atau 4 menurut perlindungannya", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      v = [...g.towns].find(([, t]: any) => t.p === p)![0];
    const seen = [g.lost(p, 8)];
    g.towns.set(v, { p, big: true });
    seen.push(g.lost(p, 8));
    expect(() => g.act(id, { t: "brankas" })).toThrow();
    g.towns.set(v, { p, big: false, job: "benteng" });
    seen.push(g.lost(p, 8));
    g.kits[p].metals = [2, 0, 1, 0];
    g.act(id, { t: "brankas" });
    seen.push(g.lost(p, 8));
    expect(seen).toEqual([8, 7, 6, 4]);
    expect(g.kits[p].metals).toEqual([0, 0, 0, 0]);
    expect(() => g.act(id, { t: "brankas" })).toThrow();
  });
  it("babak: istirahat menunggu semua pemain di awal babak 2 dan 3, dan karavan muat 6 sejak babak 2", () => {
    const g = new Jagat(who(4), 40, 0, seeded(5)) as any,
      acts: number[] = [];
    for (let k = 0; !g.winner && k < 60_000; k++) {
      if (g.phase !== "rest") {
        g.bot(g.actors[0]);
        continue;
      }
      const v = g.view("p0"),
        lead = Math.max(...g.players.map((_: any, p: number) => g.open(p)));
      acts.push(v.jagat.act);
      expect(lead).toBeGreaterThanOrEqual(
        Math.ceil(40 * ACTS[v.jagat.act - 1].from),
      );
      expect(
        v.jagat.news.at(-1).kind === "babak" ||
          v.jagat.news.some(
            (x: any) => x.kind === "babak" && x.round === g.round,
          ),
      ).toBe(true);
      expect(g.actors).toEqual(["p0", "p1", "p2", "p3"]);
      expect(() => g.act("p0", { t: "roll" })).toThrow("istirahat");
      for (const id of [...g.actors]) {
        expect(g.phase).toBe("rest");
        g.timeout(id);
      }
      expect([g.phase, g.actors]).toEqual(["roll", [g.turn]]);
      expect(() => g.act("p0", { t: "lanjut" })).toThrow();
    }
    expect(acts).toEqual([2, 3]);
    expect([loadAt(1), loadAt(2), loadAt(3)]).toEqual([4, 6, 6]);
  });
  it("kabar: inflasi diumumkan satu putaran sebelumnya dan waktu mulai", () => {
    const g = ready();
    g.market = null;
    g.news = [];
    const at = (round: number) => {
      g.round = round;
      g.dawn([]);
      return g
        .view(g.turn)
        .jagat.news.filter(
          (x: any) => x.kind === "inflasi" && x.round === round,
        )
        .map((x: any) => x.title);
    };
    expect([at(19), at(20), at(21)]).toEqual([
      [],
      ["Putaran depan harga naik"],
      ["Harga naik jadi +1"],
    ]);
  });
  it("ronde dari sebelum ada gempa dan brankas tetap bisa dilanjutkan", () => {
    const rng = seeded(8),
      g = GAMES.jagat.create(who(4), JAGAT_MODES[0], 0, rng) as any;
    for (let k = 0; k < 120; k++) g.bot(g.actors[0]);
    for (const key of [
      "shift",
      "shiftAt",
      "lastAlam",
      "hurtBy",
      "late",
      "stage",
      "waits",
      "news",
      "told",
      "sky",
      "skyAt",
      "lastSky",
      "omens",
    ])
      delete g[key];
    for (const x of g.kits) delete x.vault;
    expect(
      stale(
        encode({ game: g, recap: null }, rng),
        "jagat",
        JAGAT_MODES[0],
        who(4),
        rng,
        0,
      ),
    ).toBe("");
    const back = decode<any>(encode(g, rng), rng);
    expect([back.shift, back.kits[0].vault, back.late]).toEqual([
      null,
      false,
      false,
    ]);
  });
  it("gempa baru ada di babak akhir, dan tidak ada monster atau jagoan", () => {
    const g = new Jagat(who(4), 40, 0, seeded(3)) as any;
    let quakes = 0,
      before = "";
    for (let k = 0; !g.winner && k < 60_000; k++) {
      g.bot(g.actors[0]);
      expect([
        g.monsters.length,
        g.lairs.length,
        g.ocean.kraken,
        g.kits.some((x: any) => x.hero),
      ]).toEqual([0, 0, null, false]);
      if (!g.late) expect(g.shift).toBeNull();
      else
        expect(
          Math.max(...g.players.map((_: any, p: number) => g.open(p))),
        ).toBeGreaterThanOrEqual(lateAt(40) - 6);
      const now = g.shift?.swaps.length ? `${g.shift.at}` : "";
      if (now && now !== before) quakes++;
      before = now;
    }
    expect(g.winner).not.toBeNull();
    expect(quakes).toBeGreaterThan(0);
    expect(quakes).toBeLessThan(4);
  }, 120_000);
  it("dengan monster menyala rondenya tetap bisa selesai, dan ronde lama yang ada monsternya dibersihkan", () => {
    const g = new Wild(who(4), 30, 0, seeded(4)) as any;
    let seen = 0,
      k = 0;
    for (; !g.winner && k < 60_000; k++) {
      g.bot(g.actors[0]);
      seen = Math.max(seen, g.monsters.length);
    }
    expect([!!g.winner, seen > 0]).toEqual([true, true]);
    const rng = seeded(6),
      old = new Wild(who(4), 40, 0, rng) as any;
    for (let i = 0; i < 200; i++) old.bot(old.actors[0]);
    old.lairs = [3, 9];
    old.extra = [...old.extra, "gurita"];
    old.ocean.kraken = { at: 0, hp: 5, max: 9 };
    old.monsters = [
      { id: 1, kind: "naga", at: old.home(0)[0], hp: 9, max: 9, dir: 1 },
    ];
    old.kits[0].hero.out = true;
    old.kits[1].hero.hp = 1;
    delete old.late;
    old.kits[1].hero.xp = 9;
    Object.setPrototypeOf(old, Jagat.prototype);
    const was = old.open(1);
    const data = encode({ game: old, recap: null }, rng),
      back = decode<any>(data, rng).game;
    expect(stale(data, "jagat", JAGAT_MODES[0], who(4), rng, 0)).toBe("");
    expect([
      back.monsters,
      back.lairs,
      back.ocean.kraken,
      back.extra.includes("gurita"),
      back.kits.map((x: any) => x.hero),
      back.open(1) - was,
    ]).toEqual([[], [], null, false, [null, null, null, null], 0]);
  }, 120_000);
  it("inflasi: angkanya per putaran, dan tambahannya bisa dibayar barang atau logam pilihan sendiri", () => {
    // Jadwalnya dihitung dari target poin: mulainya, jaraknya, dan puncaknya ikut bergeser
    const from = (goal: number) => risesFor(goal).map((x) => x.from);
    expect(from(100)).toEqual([1, 17, 25, 30, 35, 40, 43, 47, 50]);
    expect(from(120)).toEqual([1, 21, 29, 36, 42, 47, 52, 56, 60]);
    expect(from(150)).toEqual([1, 26, 37, 45, 53, 59, 65, 70, 75]);
    for (let goal = 30; goal <= 400; goal += 5) {
      const x = from(goal);
      expect(x.every((n, i) => !i || n > x[i - 1])).toBe(true);
      expect(inflationAt(goal, risesFor(goal))).toBe(RISE.max);
    }
    const g = ready(),
      p = g.cur,
      id = g.turn,
      v = [...g.towns].find(([, t]: any) => t.p === p)![0];
    g.market = null;
    const give = (goods: number[], metals: number[]) => {
        g.players[p].goods = [...goods];
        g.kits[p].metals = [...metals];
      },
      left = () => [...g.players[p].goods, ...g.kits[p].metals];
    expect([g.goal, g.rises]).toEqual([120, risesFor(120)]);
    g.round = 30;
    expect(g.view(id).jagat.inflasi).toEqual({
      add: 2,
      tilt: 0,
      next: { from: 36, add: 3 },
      rises: risesFor(120),
    });
    give([0, 2, 1, 0, 0, 2, 0], [1, 0, 0, 0]);
    expect(g.view(id).can.bandar).toBe(false);
    expect(() => g.act(id, { t: "city", v })).toThrow("2 barang tambahan");
    expect(left()).toEqual([0, 2, 1, 0, 0, 2, 0, 1, 0, 0, 0]);
    give([3, 2, 1, 0, 0, 2, 0], [1, 0, 0, 1]);
    for (const levy of [
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0],
      [3, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0],
      "x",
    ])
      expect(() => g.act(id, { t: "city", v, levy })).toThrow();
    expect(left()).toEqual([3, 2, 1, 0, 0, 2, 0, 1, 0, 0, 1]);
    g.act(id, { t: "city", v, levy: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0] });
    expect(left()).toEqual([2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
    const w = [...g.towns].find(([, t]: any) => t.p === p && !t.big)![0];
    give([4, 1, 0, 0, 0, 1, 0], [0, 0, 0, 1]);
    g.act(id, { t: "job", job: "bengkel", v: w });
    // Bengkel tidak ikut naik
    expect(left()).toEqual([2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
    // Jalur tidak ikut naik
    g.fog.clear();
    give([1, 0, 0, 0, 0, 1, 0], [0, 0, 0, 0]);
    const e = g
      .routeSpots(p)
      .find(
        (x: number) =>
          g.toll(x).reduce((a: number, b: number) => a + b, 0) === 2,
      );
    g.act(id, { t: "route", e });
    expect(left()).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
  it("penyeimbang harga: bangunan jauh di atas rata-rata bayar lebih mahal, jauh di bawah lebih murah", () => {
    expect([
      evenOut([2, 2, 2, 2], 0),
      evenOut([8, 2, 2, 2], 0),
      evenOut([8, 2, 2, 2], 1),
      evenOut([4, 2, 2, 2], 0),
      evenOut([40, 2, 2, 2], 0),
      evenOut([2, 20, 20, 20], 0),
    ]).toEqual([0, 2, 0, 0, 3, -3]);
    const g = ready(),
      p = g.cur,
      id = g.turn,
      add = () => g.view(id).jagat.inflasi,
      free = [...g.grid.verts.keys()].filter((v: number) => !g.towns.has(v));
    g.market = null;
    g.round = 30;
    for (let k = 0; k < 6; k++) g.towns.set(free[k], { p, big: false });
    const homes = () =>
      g.players.map(
        (_: any, q: number) =>
          [...g.towns.values()].filter((t: any) => t.p === q).length,
      );
    const up = evenOut(homes(), p);
    expect(up).toBeGreaterThan(0);
    expect([add().add, add().tilt]).toEqual([2 + up, up]);
    for (let k = 0; k < 6; k++)
      g.towns.set(free[k], {
        p: (p + 1 + (k % (g.players.length - 1))) % g.players.length,
        big: false,
      });
    for (let k = 6; k < 12; k++)
      g.towns.set(free[k], {
        p: (p + 1 + (k % (g.players.length - 1))) % g.players.length,
        big: false,
      });
    const down = evenOut(homes(), p);
    expect(down).toBeLessThan(0);
    expect([add().add, add().tilt]).toEqual([Math.max(0, 2 + down), down]);
    // Di awal, potongannya tidak membuat harga pokok berkurang; dan penonton atau ronde lama tidak bergeser
    g.round = 1;
    expect(add().add).toBe(0);
    g.round = 30;
    expect(g.view("penonton").jagat.inflasi.add).toBe(2);
    g.evens = false;
    expect([add().add, add().tilt]).toEqual([2, 0]);
  });
  it("tombol yang belum bisa dipakai menyebutkan alasannya", () => {
    const g = ready(),
      p = g.cur,
      why = () => g.view(g.turn).jagat.why,
      own = () => [...g.towns].filter(([, t]: any) => t.p === p);
    g.market = null;
    g.round = 1;
    g.players[p].goods = [1, 2, 1, 0, 0, 1, 0];
    g.kits[p].metals = [0, 0, 0, 0];
    expect(why().bandar.short).toBe("Kurang 1 batu");
    expect(why().keraton.short).toBe("Butuh bandar dulu");
    g.players[p].goods = [0, 2, 1, 0, 0, 2, 0];
    expect(why().bandar).toBe(null);
    g.round = 30;
    expect(why().bandar.short).toBe("Kurang 2 barang tambahan");
    for (const [v] of own()) g.towns.set(v, { p, big: false, job: "benteng" });
    expect(why().bandar.short).toBe("Tidak ada kampung biasa");
    expect([why().bengkel.short, why().benteng.short]).toEqual([
      "Tidak ada kampung biasa",
      "Sudah mentok 2",
    ]);
    g.towns.set(own()[0][0], { p, big: true });
    expect(why().keraton.short).toBe("Kurang 1 kayu, 1 domba, 1 besi, 1 emas");
    expect(
      g.view(who(4).find((id: string) => id !== g.turn)).jagat.why.bandar,
    ).toBe(null);
  });
  it("ronde dari sebelum ada inflasi tetap memakai harga lama", () => {
    const rng = seeded(8),
      g = new Jagat(who(4), 40, 0, rng) as any;
    for (let k = 0; k < 500; k++) g.bot(g.actors[0]);
    g.round = 20;
    delete g.inflates;
    delete g.market;
    delete g.levy;
    const data = encode({ game: g, recap: null }, rng),
      back = decode<any>(data, rng).game;
    expect(stale(data, "jagat", JAGAT_MODES[0], who(4), rng, 0)).toBe("");
    expect(back.view("p0").jagat.inflasi).toEqual({
      add: 0,
      tilt: 0,
      next: null,
      rises: [],
    });
  });
  it("ronde yang mulai sebelum jadwalnya mengikuti target tetap memakai jadwal lama", () => {
    const rng = seeded(8),
      g = new Jagat(who(4), 150, 0, rng) as any;
    for (let k = 0; k < 500; k++) g.bot(g.actors[0]);
    g.round = 20;
    delete g.rises;
    delete g.market;
    const data = encode({ game: g, recap: null }, rng),
      back = decode<any>(data, rng).game;
    expect(stale(data, "jagat", JAGAT_MODES[0], who(4), rng, 0)).toBe("");
    expect(back.view("p0").jagat.inflasi.next).toEqual({ from: 25, add: 3 });
    expect(back.rises).toEqual(OLD_RISES);
  });
  it("cuma 2 Pusaka yang dihitung, dan barang jadi tidak bisa dijual di tempat", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      open = g.open(p);
    g.players[p].cards = [1, 2, 3, 4].map(() => ({ id: "pusaka", turn: 0 }));
    expect(g.points(p)).toBe(open + 2);
    expect(g.view(id).secret).toBe(2);
    g.kits[p].wares = [1, 0, 0, 0, 0, 0];
    expect(() => g.act(id, { t: "vend", ware: 0 })).toThrow();
  });
  it("hantaman genderuwo tidak mengambil barang, naga mengambil", () => {
    for (const [kind, lost] of [
      ["gendruwo", 0],
      ["naga", 1],
    ] as const) {
      const g = ready(Wild),
        p = g.cur;
      g.ocean.kraken = null;
      g.kits[p].metals = [0, 0, 0, 0];
      g.players[p].goods = [3, 3, 3, 0, 0];
      const c = g
          .home(p)
          .find((x: number) =>
            g.grid.cells[x].near.some((d: number) => g.map.island[d] >= 0),
          ),
        k = g.grid.cells[c].near[0];
      g.monsters = [{ id: 1, kind, at: k, hp: 4, max: 4, dir: 0 }];
      const real = g.area.bind(g);
      g.area = () => [c];
      g.rampage([]);
      g.area = real;
      expect(
        9 - g.players[p].goods.reduce((a: number, b: number) => a + b, 0),
      ).toBe(lost);
    }
  });
  it("tujuh barang cuma di Jagat Rempah, tidak ada domba di luar tanah biasa atau padi di gurun", () => {
    expect([
      goodsOf("sedang").length,
      goodsOf("kerajaan").length,
      goodsOf("segara").length,
    ]).toEqual([5, 5, 7]);
    expect(tilesOf("segara").reduce((a, b) => a + b, 0)).toBe(150);
    for (let k = 0; k < 4; k++) {
      const m = mineMap(seeded(k), "segara");
      expect(
        GOODS.every((_, g) => m.good.filter((x) => x === g).length > 8),
      ).toBe(true);
      expect(
        m.good.every((g, c) => g < 0 || g >= ORE || grows(m.terrain![c], g)),
      ).toBe(true);
    }
    expect([
      grows(GURUN, PADI),
      grows(KUTUB, DOMBA),
      grows(GURUN, BATU),
      grows(0, DOMBA),
    ]).toEqual([false, false, true, true]);
  });
  it("kartu: beli sekali tiap giliran, pegang paling banyak 5 selain Pusaka, dan harganya ikut separuh inflasi", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      me = g.players[p],
      rich = () => {
        me.goods = [0, 3, 0, 3, 3, 0, 0];
        g.market = null;
        g.kits[p].metals = [0, 0, 0, 0];
      };
    rich();
    g.act(id, { t: "buy" });
    expect(me.goods).toEqual([0, 2, 0, 2, 2, 0, 0]);
    expect(() => g.act(id, { t: "buy" })).toThrow("sekali tiap giliran");
    expect([g.view(id).can.kartu, g.view(id).jagat.why.kartu.short]).toEqual([
      false,
      "Sudah beli giliran ini",
    ]);
    g.bought = 0;
    g.round = 30;
    rich();
    me.cards = [];
    expect(g.view(id).jagat.cardAdd).toBe(1);
    g.act(id, { t: "buy" });
    expect(me.goods.reduce((a: number, b: number) => a + b, 0)).toBe(5);
    g.bought = 0;
    me.cards = [...Array(5).fill("panen"), "pusaka"].map((x) => ({
      id: x,
      turn: 0,
    }));
    expect(() => g.act(id, { t: "buy" })).toThrow("paling banyak 5");
    me.coins = 0;
    g.pocket(me, []);
    expect([me.cards.length, me.coins]).toEqual([6, 3]);
    me.cards.shift();
    expect(g.view(id).can.kartu).toBe(true);
  });
  it("perompak cuma menutup petak: barang di kampung aman, Kapal Jaga membebaskan petak dan memberi hasilnya", () => {
    const g = ready(),
      p = g.cur,
      q = 1 - p,
      id = g.turn,
      tile = [...g.towns]
        .filter(([, t]: any) => t.p === q)
        .flatMap(([v]: any) => g.grid.verts[v].cells)
        .find((c: number) => g.map.good[c] >= 0 && !g.guarded(c));
    g.fog.clear();
    g.pirate = -1;
    g.phase = "pirate";
    g.back = "main";
    const had = g.players.map((x: any) => [...x.goods]);
    g.act(id, { t: "pirate", tile });
    expect(g.players.map((x: any) => x.goods)).toEqual(had);
    g.cur = q;
    g.phase = "main";
    g.turnNo = 9;
    g.rents = [{ p, c: tile, left: 2 }];
    g.players[q].cards = [{ id: "jaga", turn: 1 }];
    const good = g.map.good[tile],
      before = [...g.players[q].goods, ...g.kits[q].metals][good];
    g.act(g.turn, { t: "card", card: "jaga" });
    expect([
      [...g.players[q].goods, ...g.kits[q].metals][good] - before,
      g.rents,
      g.phase,
    ]).toEqual([1, [], "pirate"]);
  });
  it("perompak mencuri 1 muatan karavan sekali tiap perjalanan, kecuali yang dikawal", () => {
    for (const guard of [false, true]) {
      const { g, p, id, path } = linked(6),
        q = 1 - p;
      g.players[p].goods = [2, 2, 0, 0, 0, 0, 0];
      g.players[p].coins = GUARD_COINS;
      g.players[q].goods = [0, 0, 0, 0, 0, 0, 0];
      g.captain = q;
      g.pirate = g.grid.verts[path[1]].cells[0];
      expect(g.view(id).jagat.trips.find((x: any) => x.city === 0).danger).toBe(
        true,
      );
      g.act(id, { t: "kirim", city: 0, cargo: cargo([0, 2], [1, 2]), guard });
      g.travel([]);
      g.raid(q, g.grid.verts[path[3]].cells[0], []);
      expect([
        g.players[q].goods.reduce((a: number, b: number) => a + b, 0),
        g.players[p].coins,
      ]).toEqual(guard ? [0, 0] : [1, GUARD_COINS]);
    }
  });
  it("perompak sewaan: babak 3, dibayar emas, cuma ke yang poinnya di atas, dan petaknya istirahat sesudahnya", () => {
    const g = ready(),
      p = g.cur,
      q = 1 - p,
      id = g.turn,
      tile = [...g.towns]
        .filter(([, t]: any) => t.p === q)
        .flatMap(([v]: any) => g.grid.verts[v].cells)
        .find(
          (c: number) =>
            g.map.good[c] >= 0 &&
            g.map.good[c] < ORE &&
            !g.guarded(c) &&
            !g.lives(p, c),
        );
    g.fog.clear();
    g.pirate = -1;
    g.kits[p].metals = [0, 0, 0, 5];
    g.kits[q].trophy = 5;
    expect(() => g.act(id, { t: "sewa", tile, rounds: 1 })).toThrow("babak 3");
    g.stage = 3;
    expect(g.view(id).jagat.rentable).toContain(tile);
    g.kits[q].trophy = 0;
    expect(g.rentSpots(p)).toEqual([]);
    g.kits[q].trophy = 5;
    expect(() => g.act(id, { t: "sewa", tile, rounds: 3 })).toThrow();
    g.act(id, { t: "sewa", tile, rounds: 1 });
    expect([g.kits[p].metals[3], g.crop(tile), g.rents.length]).toEqual([
      4, 0, 1,
    ]);
    g.act(id, { t: "end" });
    expect(g.crop(tile)).toBe(0);
    g.phase = "main";
    g.act(g.turn, { t: "end" });
    expect([g.rents.length, g.crop(tile)]).toEqual([0, 1]);
    g.phase = "main";
    expect(g.rentSpots(p)).not.toContain(tile);
    g.round += 2;
    expect(g.rentSpots(p)).toContain(tile);
  });
  it("sapi dijinakkan dengan 1 padi dan menambah muatan, ikan jadi padi atau domba", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      me = g.players[p],
      v = [...g.towns].find(([, t]: any) => t.p === p)![0],
      c = g.grid.verts[v].cells[0],
      was = g.load(p);
    expect(g.herds.length).toBe(4);
    expect(
      g.herds.every((h: number) => [PADI, DOMBA].includes(g.map.good[h])),
    ).toBe(true);
    g.herds = [c];
    me.goods = [0, 0, 1, 0, 0, 0, 0];
    expect(g.view(id).jagat.tame).toEqual([c]);
    g.act(id, { t: "jinak", tile: c });
    expect([me.goods[PADI], g.load(p) - was, g.herds, g.strays]).toEqual([
      0,
      2,
      [],
      [g.round + 2],
    ]);
    g.round += 2;
    g.dawn([]);
    expect(g.herds.length).toBe(1);
    me.fish = 1;
    expect(() => g.act(id, { t: "masak", get: 0 })).toThrow();
    g.act(id, { t: "masak", get: DOMBA });
    expect([me.fish, me.goods[DOMBA]]).toEqual([0, 1]);
    expect(g.view(id).spots.feast).toEqual([]);
  });
  it("ronde dari sebelum ada batu dan domba dilengkapi tanpa mengubah logam, tambang, dan barang di tangan", () => {
    const rng = seeded(8),
      g = new Jagat(who(4), 60, 0, rng) as any,
      short = (xs: number[]) => [...xs.slice(0, 5), ...xs.slice(7)];
    for (let k = 0; k < 300 || g.phase !== "main"; k++) g.bot(g.actors[0]);
    g.map = {
      ...g.map,
      good: g.map.good.map((x: number) =>
        x >= ORE ? x - 2 : x >= 5 ? x - 5 : x,
      ),
    };
    for (const x of g.players) x.goods = x.goods.slice(0, 5);
    for (const x of g.cities) {
      x.base = short(x.base);
      x.now = short(x.now);
    }
    for (const x of g.caravans) x.cargo = short(x.cargo);
    g.trade = null;
    for (const k of ["rents", "calm", "herds", "strays", "bought", "captain"])
      delete g[k];
    for (const k of g.kits) delete k.cows;
    const data = encode({ game: g, recap: null }, rng),
      back = decode<any>(data, rng).game;
    expect(stale(data, "jagat", "segara-60", who(4), rng, 0)).toBe("");
    expect(back.players.map((x: any) => x.goods)).toEqual(
      g.players.map((x: any) => [...x.goods, 0, 0]),
    );
    expect(
      back.mines.every((m: any) => back.map.good[m.c] === ORE + m.metal),
    ).toBe(true);
    for (const x of [BATU, DOMBA])
      expect(
        back.map.good.filter((y: number) => y === x).length,
      ).toBeGreaterThan(10);
    expect([back.cities[0].now.length, back.herds.length]).toEqual([KINDS, 4]);
    for (let k = 0; !back.winner && k < 60_000; k++) back.bot(back.actors[0]);
    expect(back.winner).not.toBeNull();
  }, 120_000);
  /** Ronde dengan kapal pemain yang sedang jalan di petak kolam laut lepas, lautnya terbuka */
  const afloat = () => {
    const g = ready(),
      p = g.cur,
      pond = g.ocean.fish.find((f: any) => f.kind === DEEP);
    g.fog.clear();
    g.kits[p].ship = { c: pond.c, rest: 0 };
    g.sky = null;
    g.ocean.storm = -1;
    return {
      g,
      p,
      id: g.turn as string,
      pond,
      me: g.players[p],
      kit: g.kits[p],
    };
  };
  it("kapal: dibeli sekali di laut sebelah bangunan, berlayar sekali tiap giliran sejauh SAIL", () => {
    const { g, p, id, me, kit } = afloat();
    kit.ship = null;
    const coast = [...g.map.island.keys()].find(
      (c) =>
        floats(g.map, c) &&
        g.grid.cells[c].verts.some((v: number) => !g.towns.has(v)),
    )!;
    expect(() =>
      g.act(id, {
        t: "kapal",
        tile: g.ocean.fish.find((f: any) => f.kind === DEEP).c,
      }),
    ).toThrow();
    g.towns.set(g.grid.cells[coast].verts[0], { p, big: false });
    me.goods = [...SHIP];
    expect(g.view(id).jagat.yards).toContain(coast);
    g.act(id, { t: "kapal", tile: coast });
    expect([me.goods.every((n: number) => !n), kit.ship.c]).toEqual([
      true,
      coast,
    ]);
    expect(() => g.act(id, { t: "kapal", tile: coast })).toThrow();
    const { sail } = g.view(id).jagat,
      { far } = chartSea(
        g.map,
        g.ocean,
        coast,
        () => false,
        () => false,
      );
    expect(sail.length).toBeGreaterThan(0);
    expect(
      sail.every((c: number) => floats(g.map, c) && far.get(c)! <= SAIL),
    ).toBe(true);
    g.ocean.loot = [sail[0]];
    g.act(id, { t: "layar", tile: sail[0] });
    expect([kit.ship.c, me.loot, g.ocean.loot]).toEqual([sail[0], 1, []]);
    expect(g.view(id).jagat.sail).toEqual([]);
    expect(() => g.act(id, { t: "layar", tile: coast })).toThrow();
  });
  it("teropong membuka 4 petak berkabut yang berdempetan di tempat pilihan, dihitung untuk poin peta, tanpa barang", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn,
      hold = () => {
        g.players[p].cards = [{ id: "teropong", turn: g.turnNo - 1 }];
        g.played = false;
      },
      play = (tile?: unknown) =>
        g.act(id, { t: "card", card: "teropong", tile });
    hold();
    const fog = [...g.fog] as number[],
      near = g.grid.cells.map((x: any) => x.near) as number[][];
    for (const c of fog) {
      const x = scopeOf(g.map, fog, c);
      expect(x).toContain(c);
      expect(x.length).toBeLessThanOrEqual(4);
      expect(x.every((d) => g.fog.has(d))).toBe(true);
      // Semuanya menempel satu sama lain
      if (x.length === 4)
        expect(
          x.map((d) => x.filter((e) => near[d].includes(e)).length).sort(),
        ).toEqual([2, 2, 3, 3]);
    }
    const open = near.findIndex((_, c) => !g.fog.has(c));
    for (const bad of [open, -1, 1.5, "3", undefined, null])
      expect(() => play(bad)).toThrow("Pilih petak berkabut");
    expect([g.players[p].cards.length, g.fog.size]).toEqual([1, fog.length]);
    const c = fog.find((x) => scopeOf(g.map, fog, x).length === 4)!,
      goods = [...g.players[p].goods],
      charted = g.kits[p].charted;
    // Boleh juga sebelum lempar dadu
    g.phase = "roll";
    play(c);
    expect(fog.filter((x) => !g.fog.has(x))).toEqual(scopeOf(g.map, fog, c));
    expect(g.kits[p].charted).toBe(charted + 4);
    expect([g.players[p].goods, g.players[p].cards, g.phase]).toEqual([
      goods,
      [],
      "roll",
    ]);
    // Kabutnya habis: jadi koin
    g.phase = "main";
    g.fog.clear();
    hold();
    g.players[p].coins = 1;
    play();
    expect(g.players[p].coins).toBe(1 + CARD_REFUND);
  });
  it("asal poin: jumlahnya sama dengan poin yang terlihat, bengkel dihitung per level, dan Pusaka lawan tetap rahasia", () => {
    for (const [n, size] of [
      [1, "segara"],
      [2, "pulau"],
    ] as const) {
      const g = GAMES.jagat.create(who(4), `${size}-100`, 0, seeded(n)) as any;
      for (let k = 0; k < 3000 && !g.winner; k++) {
        g.bot(g.actors[0]);
        if (k % 300) continue;
        for (const p of g.view("p0").players)
          expect(p.from.reduce((a: number, x: any) => a + x.points, 0)).toBe(
            p.points,
          );
      }
      const seen = () => g.view("p0").players[1];
      expect(seen().from.length).toBeGreaterThan(3);
      g.winner = null;
      g.players[1].cards = [{ id: "pusaka", turn: 0 }];
      expect(JSON.stringify(seen().from)).not.toContain("Pusaka");
      g.winner = "p0";
      expect(seen().from.at(-1)).toEqual({ name: "Kartu Pusaka", points: 1 });
    }
    const g = ready(),
      v = [...g.towns].find(([, t]: any) => t.p === g.cur)![0];
    Object.assign(g.towns.get(v), { job: "bengkel", level: 3 });
    expect(g.view(g.turn).players[g.cur].from).toContainEqual({
      name: "Bengkel level 3",
      n: 1,
      points: 3,
    });
  }, 60_000);
  it("teropong cuma ada di peta berkabut, dan bot memakainya", () => {
    for (const s of WORLDS)
      expect(cardCount("teropong", s, rulesOf(s))).toBeGreaterThan(0);
    for (const s of ["kecil", "sedang", "besar", "kerajaan"] as const)
      expect(cardCount("teropong", s, rulesOf(s))).toBe(0);
    const g = ready(),
      p = g.cur,
      was = g.fog.size;
    g.players[p].cards = [{ id: "teropong", turn: g.turnNo - 1 }];
    g.bot(g.turn);
    expect([was - g.fog.size, g.players[p].cards.length]).toEqual([4, 0]);
  });
  it("kapal membuka satu petak kabut tanpa hadiah barang, dan berhenti di depan darat", () => {
    const { g, id, me, kit } = afloat(),
      { cells } = g.grid,
      land = [...cells.keys()].find(
        (c) =>
          g.map.good[c] >= 0 &&
          cells[c].near.some((d: number) => floats(g.map, d)),
      )!,
      sea = cells[land].near.find((d: number) => floats(g.map, d));
    kit.ship.c = sea;
    g.fog = new Set([land]);
    const was = [...me.goods],
      n = kit.charted;
    expect(g.view(id).jagat.sail).toContain(land);
    g.act(id, { t: "layar", tile: land });
    expect([g.fog.size, kit.ship.c, kit.charted - n]).toEqual([0, sea, 1]);
    expect(me.goods).toEqual(was);
  });
  it("menjala tanpa dadu, lalu istirahat; kolam yang habis menandai tujuannya dan pindah putaran depan", () => {
    const { g, id, me, kit, pond } = afloat(),
      kind = FISH_KINDS[DEEP],
      at = pond.c;
    me.fish = 0;
    me.coins = 0;
    pond.left = 1;
    expect(g.view(id).jagat.net).toBe(true);
    g.act(id, { t: "jala" });
    expect([me.fish, me.coins, pond.left, kit.ship.rest]).toEqual([
      kind.fish,
      kind.coins,
      0,
      2,
    ]);
    expect(pond.next).not.toBe(at);
    expect(() => g.act(id, { t: "jala" })).toThrow();
    g.endTurn([]);
    expect(kit.ship.rest).toBe(1);
    const to = pond.next;
    g.migrate([]);
    expect([pond.c, pond.next, pond.left]).toEqual([to, undefined, kind.stock]);
  });
  it("jenis ikan dari angkanya, dan badai menyeret kapal pulang", () => {
    const { g, p, kit, me } = afloat();
    for (const f of g.ocean.fish)
      expect([f.kind, f.left]).toEqual([kindOf(f.n), FISH_KINDS[f.kind].stock]);
    expect(
      g.ocean.fish.filter((f: any) => f.kind === DEEP).length,
    ).toBeGreaterThan(0);
    g.ocean.storm = kit.ship.c;
    const home = g.yards(p),
      was = kit.ship.c,
      ev: any[] = [];
    g.strand(ev);
    expect(kit.ship.rest).toBe(1);
    expect(kit.ship.c).toBe(
      home.length ? (home.find((c: number) => !g.stormAt(c)) ?? home[0]) : was,
    );
    expect(ev.length).toBe(1);
    // Kerapu dari dadu: koinnya untuk yang panen
    const f = g.ocean.fish[0];
    me.coins = 0;
    g.fished([{ p: me.id, tile: f.c, coins: 2 }], []);
    expect([me.coins, f.left]).toEqual([2, FISH_KINDS[f.kind].stock - 1]);
  });
  it("ronde dari sebelum ada kapal dilengkapi: kolamnya dapat jenis dan isi, lalu bisa diselesaikan", () => {
    const rng = seeded(9),
      g = new Jagat(who(4), 60, 0, rng) as any;
    for (let k = 0; k < 200; k++) g.bot(g.actors[0]);
    g.ocean.fish = g.ocean.fish
      .filter((f: any) => f.n)
      .map(({ c, n }: any) => ({ c, n }));
    delete g.sailed;
    for (const k of g.kits) {
      delete k.ship;
      delete k.nets;
    }
    const back = decode<any>(encode({ game: g, recap: null }, rng), rng).game;
    expect(
      back.ocean.fish.every((f: any) => f.left > 0 && f.kind !== undefined),
    ).toBe(true);
    for (let k = 0; !back.winner && k < 60_000; k++) back.bot(back.actors[0]);
    expect(back.winner).not.toBeNull();
    expect(back.kits.some((k: any) => k.ship)).toBe(true);
  }, 120_000);
  const raid = (given: number[]) => {
    const g = ready(),
      home = [...g.towns];
    g.fleet = { at: g.round, share: [3, 3], given, path: [] };
    for (const [, t] of home) {
      t.big = true;
      delete t.job;
      delete t.top;
    }
    for (const k of g.kits) k.valor = 0;
    for (const p of g.players) p.coins = 0;
    const big = () => g.players.map((_: any, p: number) => g.count(p, true)),
      was = big();
    g.invade([]);
    return { g, lost: was.map((n: number, p: number) => n - big()[p]) };
  };
  it("armada: cukup dibayar poin dan koin, kurang menjatuhkan satu bandar milik yang paling kurang", () => {
    const win = raid([5, 3]);
    expect([
      win.g.kits.map((k: any) => k.valor),
      win.g.players.map((p: any) => p.coins),
      win.lost,
    ]).toEqual([
      [HERO_POINTS, 0],
      [SHARE_COINS, SHARE_COINS],
      [0, 0],
    ]);
    const tie = raid([4, 4]);
    expect(tie.g.kits.map((k: any) => k.valor)).toEqual([HERO_TIE, HERO_TIE]);
    const lose = raid([1, 3]);
    expect(lose.lost).toEqual([1, 0]);
    expect(lose.g.kits.map((k: any) => k.valor)).toEqual([0, 0]);
    expect([lose.g.fleet, lose.g.fleetAt]).toEqual([
      null,
      lose.g.round + FLEET_GAP,
    ]);
  });
  it("armada terlihat mulai babak 2 dengan bagian tiap pemain, dan setorannya batu atau logam", () => {
    const g = ready(),
      p = g.cur,
      id = g.turn;
    g.invade([]);
    expect(g.fleet).toBeNull();
    g.stage = 2;
    g.invade([]);
    const f = g.view(id).jagat.fleet;
    expect([f.left, f.need]).toEqual([
      FLEET_LEAD,
      f.share.reduce((a: number, n: number) => a + n, 0),
    ]);
    expect([shareOf(0, 0), shareOf(3, 1)]).toEqual([2, 5]);
    g.players[p].goods = [1, 0, 0, 0, 0, 1, 0];
    g.kits[p].metals = [0, 0, 0, 1];
    const was = g.guardOf(p);
    g.act(id, { t: "bela", item: BATU });
    g.act(id, { t: "bela", item: ORE + 3 });
    expect([
      g.guardOf(p) - was,
      g.players[p].goods[BATU],
      g.kits[p].metals[3],
    ]).toEqual([4, 0, 0]);
    expect(() => g.act(id, { t: "bela", item: 0 })).toThrow();
    expect(() => g.act(id, { t: "bela", item: BATU })).toThrow();
  });
  it("misi: dua yang pertama dapat poin, dan cuma sekali", () => {
    const g = ready(),
      [a, b] = [g.cur, 1 - g.cur],
      was = g.open(a);
    expect(g.quests.length).toBe(MISSION_COUNT);
    g.quests = [{ id: "harta", by: [] }];
    g.players[a].loot = MISSIONS.harta.goal;
    g.claim([]);
    g.claim([]);
    expect([g.kits[a].deeds, g.open(a) - was]).toEqual([
      MISSION_POINTS[0],
      MISSION_POINTS[0],
    ]);
    g.players[b].loot = 5;
    g.claim([]);
    expect([g.kits[b].deeds, g.quests[0].by]).toEqual([
      MISSION_POINTS[1],
      [a, b],
    ]);
  });
  it("musim: berganti tiap 5 putaran, yang naik panen 2, yang turun panen 1, dan padi di tepi sungai tahan panas", () => {
    expect(
      [1, YEAR_PART, YEAR_PART + 1, YEAR_PART * 4 + 1].map(
        (r) => musimAt(0, r).id,
      ),
    ).toEqual(["semi", "semi", "panas", "semi"]);
    expect([
      musimAt(3, 1).next,
      musimAt(0, 1).left,
      musimAt(0, YEAR_PART).left,
    ]).toEqual(["semi", YEAR_PART, 1]);
    const g = new Jagat(who(4), 60, 0, seeded(3)) as any,
      { cells } = g.grid;
    g.fog.clear();
    g.round = 1;
    const padi = cells.flatMap((_: any, c: number) =>
        g.map.good[c] === PADI && g.map.terrain[c] !== KUTUB ? [c] : [],
      ),
      dry = padi.find((c: number) => !watered(g.map, c));
    const crop = (first: number, c: number, big: boolean) => {
      g.yearFrom = first;
      g.towns = new Map([[cells[c].verts[0], { p: 0, big }]]);
      const got: any[] = [];
      g.reap(c, got);
      return got[0].n;
    };
    expect([
      crop(-1, dry, false),
      crop(0, dry, false),
      crop(1, dry, true),
      crop(-1, dry, true),
    ]).toEqual([1, 2, 1, 2]);
    const map = { ...g.map, river: [[cells[dry].edges[0]]] };
    expect([
      swing(g.map, "panas", dry),
      swing(map, "panas", dry),
      swing(g.map, "semi", dry),
      swing(g.map, null, dry),
    ]).toEqual([-1, 0, 1, 0]);
  });
  it("musim: wilayah yang sedang ramah tidak menyulitkan, dan ronde lama jalan tanpa musim", () => {
    const g = new Jagat(who(4), 60, 0, seeded(3)) as any,
      t = g.map.terrain,
      { edges } = g.grid,
      all = edges.map((_: any, e: number) => e);
    g.fog.clear();
    g.round = 1;
    const river = g.map.river[0][1],
      wood = all.find(
        (e: number) =>
          edges[e].cells.length === 2 &&
          edges[e].cells.every((c: number) => t[c] === RIMBA),
      ),
      sandy = all.find(
        (e: number) =>
          edges[e].cells.length === 2 &&
          edges[e].cells.every((c: number) => t[c] === GURUN),
      );
    const logs = (first: number, e: number) => {
      g.yearFrom = first;
      return g.toll(e)[0];
    };
    expect(
      [-1, 0, 1, 2, 3].map((f) => [logs(f, river), logs(f, wood)]),
    ).toEqual([
      [2, 2],
      [2, 1],
      [2, 2],
      [2, 2],
      [1, 2],
    ]);
    expect([
      stepOf(eased(g.map, "panas"), sandy),
      stepOf(eased(g.map, "gugur"), sandy),
    ]).toEqual([STEP.gurun, STEP.biasa]);
    const rng = seeded(4),
      old = new Jagat(who(4), 60, 0, rng) as any;
    delete old.yearFrom;
    const back = decode<any>(encode({ game: old, recap: null }, rng), rng).game;
    expect(back.view("p0").jagat.musim).toBeNull();
  });
  it("ronde dari sebelum ada armada dan misi selesai tanpa keduanya", () => {
    const rng = seeded(12),
      g = new Jagat(who(4), 60, 0, rng) as any;
    for (let k = 0; k < 200; k++) g.bot(g.actors[0]);
    for (const x of ["fleet", "fleetAt", "quests"]) delete g[x];
    for (const k of g.kits)
      for (const x of ["kinds", "ports", "dug", "deeds", "valor"]) delete k[x];
    const back = decode<any>(encode({ game: g, recap: null }, rng), rng).game;
    for (let k = 0; !back.winner && k < 60_000; k++) {
      back.bot(back.actors[0]);
      expect(back.fleet).toBeNull();
    }
    expect([
      back.winner !== null,
      back.quests.length,
      back.kits.some((k: any) => k.deeds || k.valor),
    ]).toEqual([true, 0, false]);
    expect(
      decode<any>(encode({ game: back, recap: null }, rng), rng).game.fleetAt,
    ).toBe(Infinity);
  }, 120_000);
});

describe("ronde mentok", () => {
  /** Lewati putaran tanpa ada yang membangun */
  function quiet(g: any, rounds: number) {
    const until = g.round + rounds,
      said: string[] = [];
    while (g.round < until && !g.winner) {
      g["phase"] = "main";
      said.push(JSON.stringify(g.endTurn([])));
    }
    return said.join();
  }
  it("10 putaran tanpa poin yang naik: diperingatkan di putaran ke-7, lalu poin terbanyak menang", () => {
    const g = ready();
    g.players[1].bonus += 5;
    quiet(g, 1);
    const seven = quiet(g, 7);
    expect(seven).toMatch(/Kalau 3 putaran lagi tetap begitu/);
    expect(g.view("a").idle).toBe(3);
    expect(g.winner).toBeNull();
    quiet(g, 3);
    expect(g.winner).toBe(g.players[1].id);
  });
  it("begitu ada yang naik hitungannya diulang, tapi gelar yang berpindah tangan tidak dihitung", () => {
    const g = ready();
    g.longest = 0;
    quiet(g, 1);
    quiet(g, 6);
    g.players[1].bonus++;
    quiet(g, 8);
    expect(g.winner).toBeNull();
    g.longest = null;
    quiet(g, 1);
    g.longest = 0;
    quiet(g, 2);
    expect(g.winner).not.toBeNull();
  });
});
