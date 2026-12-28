import { describe, expect, it } from "vitest";
import { Rempah } from "../src/rempah.js";
import { GAMES, hasMode } from "../src/games.js";
import {
  goodsOf,
  settle,
  SEASON_CLASH,
  SEASON_IDS,
  SEASONS,
  seasonAt,
  seasonCrop,
  seasonLen,
  suits,
  carry,
  drawable,
  flipTheme,
  themeRules,
  themesOf,
  themesOn,
  GROUPS,
  HOLD,
  groupOf,
  isHap,
  isRempah,
  PRICE_MAX,
  PRICE_MIN,
  RULES,
  rulesOf,
  ruleText,
  sellPrice,
  chance,
  coinPrice,
  COST,
  costOf,
  faults,
  gridOf,
  GIFTS,
  HAP_POOL,
  cardCount,
  hapChance,
  sizeFor,
  fogOf,
  makeOrder,
  ORDER_LAST,
  ORDER_SIZE,
  PLAIN,
  islandAt,
  makeMap,
  questGoal,
  questsOf,
  readRempah,
  rempahMode,
  REMPAH_MODES,
  teamGoal,
  sailable,
  SIZE_IDS,
  LOBBY_MODES,
  lobbyRempah,
  SIZES,
  total,
  barren,
  poorer,
  richer,
  shifted,
  hasSea,
  type Extra,
  type SizeId,
} from "../src/rempah-map.js";
import { decode, encode, stale } from "../src/snapshot.js";
import { idleOf } from "../src/rempah-darat.js";
import { makeOcean, routeCost } from "../src/rempah-laut.js";
import type { GameEvent } from "../src/protocol.js";
import { seeded } from "./rng.js";

/** Jalur Rempah cuma memakai lima barang; Batu dan Domba punya Jagat Rempah */
const GOODS = goodsOf("sedang");

const GRID = gridOf("sedang");
const ids = ["a", "b", "c", "d", "e", "f"];
const start = (n = 3, seed = 1, goal = 10) => {
  const g = new Rempah(ids.slice(0, n), goal, 0, seeded(seed));
  while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
  return g;
};
/** Langsung ke fase membangun, tanpa bergantung pada dadu */
const main = (g: Rempah, goods = [0, 0, 0, 0, 0]) => {
  g.phase = "main";
  g.players[g.cur].goods = goods;
  return g;
};

describe("peta", () => {
  it.each(SIZE_IDS)(
    "%s: jumlah tiap barang, angka, dan pelabuhan selalu sama, letaknya beda-beda",
    (size) => {
      const z = SIZES[size],
        grid = gridOf(size),
        seen = new Set<string>();
      // Euler: titik - sisi + petak = 1
      expect(grid.verts.length - grid.edges.length + grid.cells.length).toBe(1);
      expect(Object.values(z.nums).reduce((a, b) => a + b, 0)).toBe(
        z.per * GOODS.length,
      );
      for (const [k, shape] of z.shapes.entries())
        for (let i = 0; i < 40; i++) {
          const m = makeMap(seeded(k * 100 + i), size, shape);
          seen.add(`${m.island}${m.good}${m.num}`);
          expect(shape.isles.reduce((a, b) => a + b, 0)).toBe(
            z.per * GOODS.length,
          );
          expect(
            shape.isles
              .map((_, k) => m.island.filter((x) => x === k).length)
              .sort(),
          ).toEqual([...shape.isles].sort());
          for (const g of GOODS.keys())
            expect(m.good.filter((x) => x === g).length).toBe(z.per);
          for (const [n, k] of Object.entries(z.nums))
            expect(m.num.filter((x) => x === Number(n)).length).toBe(k);
          expect(m.ports.map((p) => p.good).sort()).toEqual(
            [...GOODS.keys()]
              .flatMap((g) => Array(z.own).fill(g))
              .concat(Array(z.any).fill(-1))
              .sort(),
          );
          for (const p of m.ports)
            expect(
              grid.edges[p.edge].cells.filter((c) => m.island[c] >= 0).length,
            ).toBe(1);
          expect(faults(grid, size, m.good, m.num)).toBe(0);
          // Isi hanya di darat, antar pulau selalu ada laut, dan 6/8 tidak berdempetan
          const wrong = m.island.flatMap((x, c) =>
            m.good[c] >= 0 !== x >= 0 ||
            m.num[c] > 0 !== x >= 0 ||
            grid.cells[c].near.some(
              (d) =>
                (x >= 0 && m.island[d] >= 0 && m.island[d] !== x) ||
                (chance(m.num[c]) === 5 && chance(m.num[d]) === 5),
            )
              ? [c]
              : [],
          );
          expect(wrong).toEqual([]);
          // Kecil dan Sedang satu daratan utuh
          expect(sailable(m)).toBe(size === "besar" || size === "kerajaan");
        }
      expect(seen.size).toBeGreaterThan(z.shapes.length * 35);
    },
  );
  it("tema: isinya sah, bisa digabung, dan tidak merusak tema lain waktu dimatikan", () => {
    for (const size of SIZE_IDS) {
      const all = themesOf(size);
      expect(all.includes("bajak")).toBe(
        size === "besar" || size === "kerajaan",
      );
      for (const id of all) {
        expect(
          themeRules(id, size).length,
          `${size} ${id}`,
        ).toBeGreaterThanOrEqual(3);
        // Menyalakan satu tema tidak ikut menyalakan yang lain, dan mematikannya kembali ke semula
        const x = flipTheme(size, ["tim"], id);
        expect([id, themesOn(size, x)]).toEqual([id, [id]]);
        expect(isRempah(rempahMode(size, SIZES[size].goals[0], x))).toBe(true);
        expect(flipTheme(size, x, id)).toEqual(["tim"]);
        for (const other of all)
          if (other !== id) {
            const both = flipTheme(size, x, other);
            expect(themesOn(size, both)).toEqual(
              expect.arrayContaining([id, other]),
            );
            expect(themesOn(size, flipTheme(size, both, other))).toContain(id);
          }
      }
    }
    expect(themesOn("sedang", PLAIN)).toEqual([]);
    // Ganti ukuran: temanya dilengkapi, aturan lain ikut selama ada di sana
    expect(
      carry("sedang", "kerajaan", [
        ...themeRules("tanah", "sedang"),
        "tikus",
        "guling",
      ]),
    ).toEqual(
      rulesOf("kerajaan").filter(
        (r) => r === "tikus" || themeRules("tanah", "kerajaan").includes(r),
      ),
    );
    expect(carry("besar", "kecil", themeRules("bajak", "besar"))).toEqual([
      "misi",
    ]);
  });
  it("mode lobby: semua pilihan sah, dan mode lama jatuh ke bawaan", () => {
    expect(REMPAH_MODES.length).toBe(24);
    for (const m of REMPAH_MODES)
      expect([isRempah(m), readRempah(m).extra]).toEqual([true, []]);
    expect(rempahMode("sedang", 10, ["ikan", "gurita", "ekspedisi"])).toBe(
      "sedang-10",
    );
    expect(readRempah("10")).toEqual({ size: "sedang", goal: 10, extra: [] });
    for (const m of [
      "",
      "sedang",
      "sedang-11",
      "sedang-10-",
      "sedang-10-gempa",
      "sedang-10-misi.misi",
      "sedang-10-pasar",
      "sedang-10-misi-tim",
      "sedang-10-jaga",
    ])
      expect(isRempah(m), m).toBe(false);
    // Tiap aturan bisa dinyalakan sendirian, namanya unik, dan tidak tertukar dengan huruf mode lama
    for (const size of SIZE_IDS) {
      const goal = SIZES[size].goals[0],
        all = rulesOf(size);
      expect(new Set(all.map((id) => ruleText(id).name)).size).toBe(all.length);
      for (const x of [...all.map((id) => [id]), all]) {
        const m = rempahMode(size, goal, x),
          g = GAMES.rempah.create(ids.slice(0, 4), m, 0, seeded(1)) as Rempah;
        expect([hasMode("rempah", m), readRempah(m).extra, g.extra]).toEqual([
          true,
          settle(x),
          [],
        ]);
        expect(g.goal).toBe(lobbyRempah(m).goal);
      }
    }
    expect(hasMode("rempah", 5)).toBe(false);
    // Ancaman laut pindah ke Jagat Rempah: meja lama yang memilihnya tetap diterima, tapi tidak ikut menyala
    for (const size of SIZE_IDS)
      expect(
        rulesOf(size).filter((id) => ["arus", "topan", "gurita"].includes(id)),
      ).toEqual([]);
    expect([
      isRempah("besar-14-ikan.gurita"),
      readRempah("besar-14-ikan.gurita").extra,
    ]).toEqual([true, ["ikan"]]);
  });
  it("lobby cuma menawarkan aturan dasar di Kecil, Sedang, dan Besar", () => {
    expect(GAMES.rempah.modes).toEqual(LOBBY_MODES);
    expect(LOBBY_MODES.length).toBe(9);
    expect(LOBBY_MODES[0]).toBe("sedang-10");
    expect(lobbyRempah("besar-18-misi.tim")).toEqual({
      size: "besar",
      goal: 18,
    });
    // Peta dan target yang sudah hilang jatuh ke bawaan
    for (const m of ["kerajaan-20", "besar-46"])
      expect(lobbyRempah(m)).toEqual({ size: "sedang", goal: 10 });
  });
  it("mode dan ronde dari sebelum aturannya dipisah tetap dikenali", () => {
    expect(readRempah("kerajaan-26-pm").extra).toEqual(
      rulesOf("kerajaan").filter((id) => id === "misi" || isHap(id)),
    );
    expect(readRempah("besar-14-lg").extra).toEqual(["ikan", "hanyut"]);
    expect(isRempah("sedang-10-pmtkrs")).toBe(true);
    const g: any = new Rempah(ids.slice(0, 4), 10, 0, seeded(1));
    // Ronde lama tidak punya semua yang baru, dan tetap boleh diteruskan setelah server diperbarui
    g.extra = {
      events: true,
      quests: false,
      team: true,
      fog: false,
      orders: false,
      cards: true,
      sea: false,
      wild: false,
    };
    for (const k of [
      "prices",
      "dealt",
      "land",
      "fair",
      "poll",
      "bid",
      "bets",
      "shooed",
      "chested",
    ])
      delete g[k];
    const rng = seeded(1),
      text = encode({ game: g, recap: null }, g.rng);
    expect(
      stale(
        text,
        "rempah",
        "sedang-10-pts",
        ids.slice(0, 4),
        rng,
        GAMES.rempah.rev!,
      ),
    ).toBe("");
    g.mend();
    expect(g.extra).toEqual(readRempah("sedang-10-pts").extra);
    for (let k = 0; !g.winner && k < 30_000; k++) g.bot(g.actors[0]);
    expect(g.winner).not.toBeNull();
  });
});

describe("jalur rempah", () => {
  it("awal: maju lalu mundur, dan kampung kedua langsung menghasilkan", () => {
    const g = new Rempah(ids.slice(0, 3), 10, 1, seeded(3)),
      seen: string[] = [];
    while (g.phase === "town" || g.phase === "route") {
      if (g.phase === "town") seen.push(g.turn);
      g.bot(g.turn);
    }
    expect(seen).toEqual(["b", "c", "a", "a", "c", "b"]);
    expect(g.turn).toBe("b");
    expect(g.towns.size).toBe(6);
    expect(
      g.players.every((p) => total(p.goods) >= 1 && total(p.goods) <= 3),
    ).toBe(true);
  });
  it("kampung tidak boleh bersebelahan atau di tengah laut", () => {
    const g = new Rempah(["a", "b"], 10, 0, seeded(5)),
      v = g.townSpots(0)[0];
    g.act("a", { t: "town", v });
    for (const w of GRID.verts[v].near) expect(g.townSpots(1)).not.toContain(w);
    const sea = GRID.verts.findIndex((_, w) => islandAt(g.map, w) < 0);
    if (sea >= 0) expect(g.townSpots(1)).not.toContain(sea);
    expect(() =>
      g.act("a", {
        t: "route",
        e: GRID.edges.findIndex((e) => e.a !== v && e.b !== v),
      }),
    ).toThrow();
  });
  it("jalur menyeberang laut hanya di peta kepulauan", () => {
    for (const size of SIZE_IDS) {
      const g = new Rempah(["a", "b"], 10, 0, seeded(3), size),
        grid = gridOf(size),
        wet = (e: number) =>
          grid.edges[e].cells.every((c) => g.map.island[c] < 0);
      while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
      let sea = 0;
      for (let k = 0; k < g["size"].stock.jalur * 2; k++) {
        g.phase = "main";
        const spots = g.routeSpots(g.cur);
        sea += spots.filter(wet).length;
        if (!spots.length) break;
        g.routes.set(spots[k % spots.length], g.cur);
      }
      expect(sea > 0).toBe(sailable(g.map));
    }
  });
  it("panen sesuai angka, yang tidak dapat apa-apa menerima koin, dan petak perompak tidak panen", () => {
    for (let seed = 0; seed < 60; seed++) {
      const g = start(3, seed);
      g.pirate = g.map.num.findIndex((n) => n === 6);
      const before = g.players.map((p) => total(p.goods)),
        ev = g.act(g.turn, { t: "roll" }),
        n = g.dice![0] + g.dice![1];
      if (n === 7) {
        expect(["pirate", "discard"]).toContain(g.phase);
        continue;
      }
      const want = g.players.map((_, p) =>
        [...g.towns].reduce(
          (a, [v, t]) =>
            a +
            (t.p === p
              ? GRID.verts[v].cells.filter(
                  (c) => g.map.num[c] === n && c !== g.pirate,
                ).length
              : 0),
          0,
        ),
      );
      expect(g.players.map((p, i) => total(p.goods) - before[i])).toEqual(want);
      // Tanpa Pasar hidup tidak ada koin
      expect(g.players.map((p) => p.coins)).toEqual([0, 0, 0]);
      expect(ev.some((e) => e.t === "yield")).toBe(true);
    }
  });
  it("angka 7: yang memegang lebih dari 7 barang membuang separuh, lalu perompak merampas", () => {
    const g = start(3, 2);
    g.players[1].goods = [3, 3, 3, 0, 0];
    g.players[2].goods = [7, 0, 0, 0, 0];
    let k = 0;
    (g as any).rng = () => [0.4, 0.6][k++] ?? 0; // 3 + 4
    g.act(g.turn, { t: "roll" });
    expect(g.actors).toEqual(["b"]);
    expect(() =>
      g.act("b", { t: "discard", goods: [1, 0, 0, 0, 0] }),
    ).toThrow();
    g.act("b", { t: "discard", goods: [2, 2, 0, 0, 0] });
    expect(g.phase).toBe("pirate");
    const v = [...g.towns].find(([, t]) => t.p === 1)![0],
      tile = GRID.verts[v].cells.find((c) => g.map.island[c] >= 0)!,
      had = total(g.players[0].goods);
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
    g.routes.clear();
    g.towns.clear();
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
    const g = main(start(2, 7), [0, 0, 1, 1, 1]),
      id = g.turn,
      p = g.cur;
    (g as any).deck.push("jaga");
    g.act(id, { t: "buy" });
    expect(() => g.act(id, { t: "card", card: "jaga" })).toThrow(
      /giliran depan/,
    );
    g.players[p].guards = 2;
    g.players[p].cards[0].turn = -1;
    g.act(id, { t: "card", card: "jaga" });
    expect(g.admiral).toBe(p);
    expect(g.phase).toBe("pirate");
    g.bot(id);
    expect(g.phase).toBe("main");
  });
  it("upeti, panen raya, dan angin muson", () => {
    const g = main(start(3, 8)),
      id = g.turn,
      p = g.cur,
      give = (card: any) => {
        g.players[p].cards = [{ id: card, turn: -1 }];
        (g as any).played = false;
      };
    for (const q of g.players) q.goods = [3, 0, 0, 0, 0];
    give("upeti");
    g.act(id, { t: "card", card: "upeti", good: 0 });
    expect(g.players[p].goods[0]).toBe(7);
    const tile = g.farms(p)[0],
      good = g.map.good[tile],
      had = g.players[p].goods[good];
    give("panen");
    expect(() =>
      g.act(id, { t: "card", card: "panen", tile: g.map.island.indexOf(-1) }),
    ).toThrow();
    g.act(id, { t: "card", card: "panen", tile });
    expect(g.players[p].goods[good]).toBeGreaterThan(had);
    g.players[p].goods = [2, 0, 0, 0, 0];
    give("muson");
    g.act(id, { t: "card", card: "muson" });
    g.act(id, { t: "bank", give: 0, get: 3 });
    expect(g.players[p].goods).toEqual([0, 0, 0, 1, 0]);
    g.act(id, { t: "end" });
    expect(g.rate(p, 0)).toBeGreaterThan(2 - 1);
    expect(g.view(id).wind).toBe(false);
  });
  it("barter: semua menjawab dulu, lalu penawar memilih", () => {
    const g = main(start(3, 9), [2, 0, 0, 0, 0]),
      id = g.turn,
      [b, c] = g.players.map((p) => p.id).filter((x) => x !== id);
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
    expect(() =>
      g.act(id, { t: "offer", give: [1, 0, 0, 0, 0], get: [1, 0, 0, 0, 0] }),
    ).toThrow();
  });
  it("view tidak membocorkan isi tangan, kartu, dan poin pusaka lawan", () => {
    const g = start(3, 10);
    g.players[1].cards = [{ id: "pusaka", turn: 0 }];
    g.players[1].goods = [0, 7, 0, 0, 0];
    const v = g.view("a"),
      foe = v.players[1];
    expect(foe).toMatchObject({ goods: 7, cards: 1, points: g.open(1) });
    expect(JSON.stringify(v)).not.toContain("pusaka");
    expect(g.view("b").secret).toBe(1);
  });
  it("pesan ngawur tidak merusak apa pun", () => {
    const g = main(start(3, 11), [9, 9, 9, 9, 9]),
      before = JSON.stringify(g.view(g.turn));
    for (const m of [
      null,
      {},
      { t: "town", v: "x" },
      { t: "route", e: -1 },
      { t: "city", v: 999 },
      { t: "bank", give: 0, get: 9 },
      { t: "bank", give: -1, get: 1 },
      { t: "offer", give: [1], get: [1] },
      { t: "offer", give: [-1, 0, 0, 0, 1], get: [0, 1, 0, 0, 0] },
      { t: "coin", get: 1.5 },
      { t: "card", card: "__proto__" },
      { t: "discard", goods: [1, 0, 0, 0, 0] },
    ])
      expect(() => g.act(g.turn, m)).toThrow();
    expect(JSON.stringify(g.view(g.turn))).toBe(before);
  });
  it("jumlah pemain: Kecil dan Sedang sampai 4, Besar dan Kerajaan sampai 6", () => {
    for (const size of SIZE_IDS) {
      const max = size === "kecil" || size === "sedang" ? 4 : 6;
      expect(
        new Rempah(ids.slice(0, max), 10, 0, seeded(1), size).players.length,
      ).toBe(max);
      expect(
        () =>
          new Rempah([...ids, "g"].slice(0, max + 1), 10, 0, seeded(1), size),
      ).toThrow();
    }
  });
  it("peristiwa: diumumkan satu putaran sebelumnya, berlaku satu putaran, dan mati kalau tidak dinyalakan", () => {
    const g = new Rempah(ids.slice(0, 3), 99, 0, seeded(21), "sedang", [
      ...HAP_POOL.sedang,
    ]);
    let told: unknown = null;
    const seen = new Set<string>();
    for (let round = 0; round < 25;) {
      g.bot(g.actors[0]);
      if (g.round === round) continue;
      round = g.round;
      const v = g.view("a");
      expect(v.now !== null).toBe(round % 3 === 0);
      expect(v.next !== null).toBe(round % 3 === 2);
      if (v.now) {
        expect(v.now).toEqual(told);
        seen.add(v.now.id);
      }
      told = v.next;
    }
    expect(seen.size).toBeGreaterThan(2);
    const plain = start(3, 21, 99);
    while (plain.round < 8) {
      plain.bot(plain.actors[0]);
      expect(plain.now ?? plain.next).toBeNull();
    }
  });
  it("akibat peristiwa: panen dobel atau kosong, harga, pasar, laut, dan perompak", () => {
    const g = main(start(2, 8)),
      p = g.cur,
      id = g.turn,
      tile = g.farms(p)[0],
      good = g.map.good[tile];
    const reap = () => {
      const got: any[] = [];
      (g as any).reap(tile, got);
      return got.reduce((a, x) => a + x.n, 0);
    };
    const usual = reap();
    g.now = { id: "musim", good };
    expect(reap()).toBe(usual * 2);
    g.now = { id: "kemarau", good };
    expect(reap()).toBe(0);
    expect(g.farms(p)).not.toContain(tile);
    g.now = { id: "pasar", good: -1 };
    expect(g.rate(p, 0)).toBe(2);
    g.now = { id: "badai", good: -1 };
    expect(g.view(id).rates).toEqual([4, 4, 4, 4, 4]);
    g.now = { id: "gotong", good: -1 };
    expect(total(costOf("jalur", g.now))).toBeLessThan(total(COST.jalur));
    expect(costOf("kampung", g.now)).toEqual(COST.kampung);
    g.now = { id: "saudagar", good: -1 };
    expect(coinPrice(g.now)).toBeLessThan(coinPrice(null));
    g.players[p].coins = coinPrice(g.now);
    g.act(id, { t: "coin", get: 0 });
    expect(g.players[p].coins).toBe(0);
    g.now = { id: "patroli", good: -1 };
    g.phase = "roll";
    g.pirate = -1;
    g.players[p].goods = [9, 0, 0, 0, 0];
    const rng = [0.01, 0.99];
    (g as any).rng = () => rng.shift() ?? 0; // 1 dan 6
    g.act(id, { t: "roll" });
    expect([g.phase, total(g.players[p].goods), g.pirate]).toEqual([
      "main",
      9,
      -1,
    ]);
    // Badai menutup laut di kepulauan
    const s = new Rempah(["a", "b"], 10, 0, seeded(3), "besar"),
      grid = gridOf("besar");
    while (s.phase !== "roll") s.bot(s.turn);
    s.now = { id: "badai", good: -1 };
    for (let k = 0; k < 20; k++) {
      const e = s.routeSpots(s.cur);
      expect(
        e.every((x) => grid.edges[x].cells.some((c) => s.map.island[c] >= 0)),
      ).toBe(true);
      if (e.length) s.routes.set(e[k % e.length], s.cur);
    }
  });
  it("angka petak bisa bergeser: merah jadi hitam dan sebaliknya, dan jumlah angkanya masuk akal", () => {
    expect([5, 6, 8, 9, 4, 0].map((n) => shifted("putar", n))).toEqual([
      6, 5, 9, 8, 4, 0,
    ]);
    expect([8, 9, 10, 11, 12, 6, 0].map((n) => shifted("atas", n))).toEqual([
      10, 8, 9, 10, 11, 6, 0,
    ]);
    expect([2, 3, 4, 5, 6, 8, 0].map((n) => shifted("bawah", n))).toEqual([
      3, 4, 5, 6, 4, 8, 0,
    ]);
    expect([2, 5, 6, 8, 9, 12].map(richer)).toEqual([3, 6, 6, 8, 8, 11]);
    expect([2, 5, 6, 8, 9, 12].map(poorer)).toEqual([2, 4, 5, 9, 10, 12]);
    for (const n of [2, 3, 4, 5, 6, 8, 9, 10, 11, 12]) {
      expect(barren({ id: "wereng", good: -1 }, 0, n)).toBe(chance(n) <= 3);
      expect(barren({ id: "lelah", good: -1 }, 0, n)).toBe(n === 6 || n === 8);
    }
    const g = new Rempah(["a", "b"], 10, 0, seeded(4), "sedang", [
        ...HAP_POOL.sedang,
      ]),
      was = [...g.map.num];
    g.round = 3;
    g.next = { id: "putar", good: -1 };
    g["dawn"]([]);
    expect(g.map.num).toEqual(was.map((n) => shifted("putar", n)));
    expect(g.map.num).not.toEqual(was);
  });
  it("pupuk menaikkan petak sendiri, sengketa menurunkan petak lawan, sekali tiap giliran", () => {
    const g = start(2, 9);
    g.phase = "main";
    const id = g.turn,
      p = g.cur,
      own = (c: number, q: number) =>
        GRID.cells[c].verts.some((v) => g.towns.get(v)?.p === q);
    expect(g.view(id).spots.tend).toEqual([]);
    g.now = { id: "pupuk", good: -1 };
    const up = g.view(id).spots.tend,
      a = g.map.num[up[0]];
    expect(up.every((c) => own(c, p))).toBe(true);
    g.act(id, { t: "tend", tile: up[0] });
    expect(g.map.num[up[0]]).toBe(richer(a));
    expect(() => g.act(id, { t: "tend", tile: up[1] })).toThrow();
    g["tended"] = false;
    g.now = { id: "sengketa", good: -1 };
    const down = g.view(id).spots.tend,
      b = g.map.num[down[0]];
    expect(down.every((c) => own(c, 1 - p) && !own(c, p))).toBe(true);
    g.act(id, { t: "tend", tile: down[0] });
    expect(g.map.num[down[0]]).toBe(poorer(b));
  });
  it("kejadian, kartu, dan bonus kartu beda tiap ukuran", () => {
    expect(new Set(SIZE_IDS.map((s) => HAP_POOL[s].join())).size).toBe(4);
    expect([
      cardCount("ekspedisi", "kecil", rulesOf("kecil")),
      cardCount("lumbung", "besar", rulesOf("besar")),
    ]).toEqual([0, 0]);
    expect(cardCount("ekspedisi", "besar", rulesOf("besar"))).toBeGreaterThan(
      0,
    );
    expect(GIFTS.kecil).toEqual(["kembar"]);
    for (const s of SIZE_IDS)
      expect(
        HAP_POOL[s].reduce((a, id) => a + hapChance(id, HAP_POOL[s]), 0),
      ).toBeCloseTo(1);
    expect(hapChance("hujan", HAP_POOL.kerajaan)).toBeCloseTo(
      hapChance("badai", HAP_POOL.kerajaan) * 4,
    );
    // Undiannya mengikuti bobot, dan tidak pernah sama dua kali berturut-turut
    const g: any = new Rempah(
        ["a", "b"],
        99,
        0,
        seeded(2),
        "kerajaan",
        HAP_POOL.kerajaan,
      ),
      n: Record<string, number> = {};
    for (let i = 0, was = ""; i < 4000; i++) {
      const id = g.draw();
      expect(id).not.toBe(was);
      was = id;
      g.past.unshift(id);
      n[id] = (n[id] ?? 0) + 1;
    }
    expect(n.hujan).toBeGreaterThan(n.badai * 2);
  });
  it("mode normal: kartu dasar saja dan tanpa kartu gratis", () => {
    const base = ["jaga", "muson", "panen", "upeti", "pusaka"];
    for (const s of SIZE_IDS)
      for (const cards of [false, true]) {
        const g: any = new Rempah(
            ["a", "b"],
            SIZES[s].goals[0],
            0,
            seeded(3),
            s,
            cards ? rulesOf(s).filter((id) => groupOf(id) === "kartu") : PLAIN,
          ),
          kinds = new Set<string>(g.deck);
        expect([...kinds].filter((c) => !base.includes(c)).length > 0).toBe(
          cards,
        );
        expect(base.every((c) => kinds.has(c))).toBe(true);
      }
    const g = main(start(2, 8), [0, 0, 1, 2, 2]),
      p = g.cur;
    g.act(g.turn, { t: "city", v: g.view(g.turn).spots.city[0] });
    expect(g.players[p].cards.length).toBe(0);
  });
  it("kartu tambahan: harta, mandor, lumbung, dan bonus dari bandar", () => {
    const g = new Rempah(["a", "b"], 10, 0, seeded(8), "sedang", [
      ...rulesOf("sedang").filter((id) => groupOf(id) === "kartu"),
    ]);
    while (g.phase !== "roll") g.bot(g.turn);
    main(g, [0, 0, 9, 9, 9]);
    const p = g.cur,
      id = g.turn,
      give = (card: any) => {
        g.players[p].cards = [{ id: card, turn: -1 }];
        (g as any).played = false;
      };
    give("harta");
    g.act(id, { t: "card", card: "harta", good: 0, good2: 1 });
    expect(g.players[p].goods.slice(0, 2)).toEqual([1, 1]);
    give("mandor");
    g.act(id, { t: "card", card: "mandor" });
    const had = g.players[p].goods.join(),
      spot = g.routeSpots(p)[0];
    g.act(id, { t: "route", e: spot });
    expect(g.players[p].goods.join()).toBe(had);
    expect(g.view(id).free).toBe(1);
    give("lumbung");
    const n = total(g.players[p].goods);
    g.act(id, { t: "card", card: "lumbung" });
    expect(total(g.players[p].goods)).toBe(n + 2);
    g.players[p].goods = [0, 0, 1, 2, 2];
    g.players[p].cards = [];
    g.act(id, { t: "city", v: g.view(id).spots.city[0] });
    expect(g.players[p].cards.length).toBe(1);
  });
  it("ekspedisi: kampung di pulau baru tanpa jalur", () => {
    const g = new Rempah(["a", "b"], 30, 0, seeded(4), "besar");
    while (g.phase !== "roll") g.bot(g.turn);
    const p = g.cur,
      id = g.turn;
    main(g, [1, 1, 2, 0, 0]);
    g.players[p].cards = [{ id: "ekspedisi", turn: -1 }];
    const v = g.view(id).spots.expedition[0];
    expect(v).toBeDefined();
    const pts = g.players[p].bonus;
    g.act(id, { t: "card", card: "ekspedisi", v });
    expect([
      g.towns.get(v)!.p,
      g.players[p].bonus,
      total(g.players[p].goods),
    ]).toEqual([p, pts + 1, 0]);
  });
  it("misi: berbeda tiap pemain, rahasia sampai tuntas, 2 poin, dan tidak bisa hilang", () => {
    for (const size of SIZE_IDS)
      expect(questsOf(size).length).toBeGreaterThanOrEqual(SIZES[size].seats);
    const g = new Rempah(ids.slice(0, 3), 10, 0, seeded(5), "sedang", ["misi"]);
    expect(new Set(g.players.map((x) => x.quest)).size).toBe(3);
    while (g.phase !== "roll") g.bot(g.turn);
    const p = g.cur,
      id = g.turn,
      foe = g.players[(p + 1) % 3].id;
    g.players[p].quest = "gudang";
    g.players.forEach((x, i) => {
      if (i !== p) {
        x.quest = "kabar";
        x.bought = 0;
      }
    });
    main(g, [questGoal("gudang", "sedang") - 2, 2, 0, 0, 0]);
    g.players[p].coins = 3;
    g.players[p].goods[0]--;
    expect(JSON.stringify(g.view(foe))).not.toContain("gudang");
    expect(g.view(id).quest).toMatchObject({ id: "gudang", done: false });
    const had = g.open(p);
    g.act(id, { t: "coin", get: 0 });
    expect(g.open(p)).toBe(had + 2);
    expect(g.view(foe).players[p].quest).toEqual({ id: "gudang", done: true });
    g.players[p].goods = [4, 0, 0, 0, 0];
    g.act(id, { t: "bank", give: 0, get: 1 });
    expect(g.open(p)).toBe(had + 2);
    // Bot tidak mengintip misi lawan
    expect(JSON.stringify(start(3, 5).view("a"))).toContain('"quest":null');
  });
  it("tim: poin digabung, menang bareng, dan hanya berempat atau berenam", () => {
    const TEAM: Extra = ["tim", "misi"];
    for (const n of [2, 3, 5])
      expect(
        () => new Rempah(ids.slice(0, n), 10, 0, seeded(1), "besar", TEAM),
      ).toThrow(/4 atau 6/);
    const g = new Rempah(ids.slice(0, 4), 10, 0, seeded(4), "sedang", TEAM);
    while (g.phase !== "roll") g.bot(g.turn);
    main(g, [5, 0, 0, 0, 0]);
    const p = g.cur,
      id = g.turn,
      pal = g.players[(p + 2) % 4],
      foe = g.players[(p + 1) % 4];
    g.players.forEach((x) => {
      x.quest = "kabar";
      x.bought = 0;
    });
    pal.goods = [0, 1, 0, 0, 0];
    foe.goods = [2, 2, 0, 0, 0];
    // Kiriman: ke teman saja, sampai 3 barang, sekali tiap giliran
    expect(() =>
      g.act(id, { t: "send", to: foe.id, goods: [1, 0, 0, 0, 0] }),
    ).toThrow(/setim/);
    expect(() =>
      g.act(id, { t: "send", to: id, goods: [1, 0, 0, 0, 0] }),
    ).toThrow(/setim/);
    expect(() =>
      g.act(id, { t: "send", to: pal.id, goods: [4, 0, 0, 0, 0] }),
    ).toThrow();
    g.act(id, { t: "send", to: pal.id, goods: [2, 0, 0, 0, 0] });
    expect([g.players[p].goods, pal.goods]).toEqual([
      [3, 0, 0, 0, 0],
      [2, 1, 0, 0, 0],
    ]);
    expect(() =>
      g.act(id, { t: "send", to: pal.id, goods: [1, 0, 0, 0, 0] }),
    ).toThrow(/sekali/);
    // Upeti tidak mengambil punya teman
    g.players[p].cards = [{ id: "upeti", turn: -1 }];
    g.act(id, { t: "card", card: "upeti", good: 1 });
    expect([pal.goods[1], foe.goods[1]]).toEqual([1, 0]);
    // Isi tangan teman terlihat, isi tangan lawan tidak
    expect(g.view(id).mates).toMatchObject([{ id: pal.id, goods: pal.goods }]);
    expect(g.view(foe.id).mates.map((m) => m.id)).not.toContain(pal.id);
    // Perompak tidak merampas teman
    const at = [...g.towns]
      .filter(([, t]) => t.p === (p + 2) % 4)
      .flatMap(([v]) => GRID.verts[v].cells)
      .find(
        (c) =>
          g.map.island[c] >= 0 &&
          c !== g.pirate &&
          GRID.cells[c].verts.every(
            (v) => !g.towns.has(v) || g.towns.get(v)!.p % 2 === p % 2,
          ),
      );
    if (at !== undefined) {
      g.phase = "pirate";
      const had = total(pal.goods);
      g.act(id, { t: "pirate", tile: at });
      expect(total(pal.goods)).toBe(had);
      g.phase = "main";
    }
    pal.bonus = g.goal;
    g.act(id, { t: "coin", get: 0, ...((g.players[p].coins = 3), {}) });
    expect(g.winners.sort()).toEqual([id, pal.id].sort());
    expect(g.view(foe.id).winners).not.toContain(foe.id);
  });
  it("kabut: isinya dirahasiakan, tersingkap oleh jalur, dan penemunya dapat 1 barang", () => {
    for (const s of SIZE_IDS)
      for (let i = 0; i < 3; i++) {
        const g = new Rempah(
            ids.slice(0, SIZES[s].seats),
            SIZES[s].goals[0],
            0,
            seeded(i),
            s,
            ["kabut"],
          ),
          grid = gridOf(s),
          hid = g.view("a").fog;
        expect(hid).toEqual(fogOf(g.map, SIZES[s].seats));
        expect(hid.length).toBeGreaterThan(5);
        for (const c of hid)
          expect([
            g.view("a").map.good[c],
            g.view("a").map.num[c],
            g.map.good[c] >= 0,
          ]).toEqual([-1, 0, true]);
        expect(
          g
            .townSpots(0)
            .every((v) => grid.verts[v].cells.every((c) => !hid.includes(c))),
        ).toBe(true);
        for (let k = 0; !g.winner && k < 20_000; k++) {
          const p = g.cur,
            was = new Set(g.view("a").fog),
            ev = g.bot(g.actors[0]),
            now = new Set(g.view("a").fog);
          const open = [...was].filter((c) => !now.has(c)),
            got = ev
              .flatMap((e) => (e.t === "yield" ? e.got : []))
              .filter((x) => was.has(x.tile));
          expect(got.map((x) => x.tile).sort()).toEqual(open.sort());
          expect(
            got.every(
              (x) =>
                x.p === ids[p] && x.good === g.map.good[x.tile] && x.n === 1,
            ),
          ).toBe(true);
          // Semua petak yang disentuh jalur atau kampung sudah terbuka, dan perompak tidak masuk kabut
          for (const v of [
            ...g.towns.keys(),
            ...[...g.routes.keys()].flatMap((e) => [
              grid.edges[e].a,
              grid.edges[e].b,
            ]),
          ])
            expect(grid.verts[v].cells.some((c) => now.has(c))).toBe(false);
          expect(now.has(g.pirate)).toBe(false);
        }
        expect(g.winner).not.toBeNull();
      }
    // Bot Sulit membayangkan isi kabut, bukan mengintipnya
    const g = new Rempah(ids.slice(0, 4), 10, 0, seeded(5), "sedang", [
        "kabut",
      ]),
      real = g.map,
      hid = g.view("a").fog;
    g.blur("a", seeded(9));
    expect(
      hid.some(
        (c) => g.map.good[c] !== real.good[c] || g.map.num[c] !== real.num[c],
      ),
    ).toBe(true);
    expect(
      real.good.every((x, c) => hid.includes(c) || g.map.good[c] === x),
    ).toBe(true);
  }, 20_000);
  it("pesanan raja: yang duluan menyetor dapat 1 poin, dan pesanan lama diganti", () => {
    for (const s of SIZE_IDS)
      for (let i = 0; i < 50; i++) {
        const o = makeOrder(seeded(i), s);
        expect([total(o), o.filter(Boolean).length]).toEqual([
          ORDER_SIZE[s],
          2,
        ]);
      }
    const g = new Rempah(ids.slice(0, 3), 10, 0, seeded(4), "sedang", [
      "pesanan",
    ]);
    while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
    const id = g.turn,
      p = g.cur,
      want = g.view(id).order!.want,
      was = g.open(p);
    expect(g.view(id).order).toMatchObject({ left: ORDER_LAST, can: false });
    main(g);
    expect(() => g.act(id, { t: "order" })).toThrow(/belum cukup/);
    main(
      g,
      want.map((x) => x + 1),
    );
    expect(g.view(id).order!.can).toBe(true);
    g.act(id, { t: "order" });
    expect([g.open(p), g.view(id).order, total(g.players[p].goods)]).toEqual([
      was + 1,
      null,
      5,
    ]);
    expect(() => g.act(id, { t: "order" })).toThrow(/Belum ada/);
    const turn = () => {
      g.phase = "main";
      g.act(g.turn, { t: "end" });
    };
    const first = g.round;
    while (g.round === first) turn();
    const next = g.view(id).order!.want;
    expect(g.view(id).order!.left).toBe(ORDER_LAST);
    while (g.round < first + ORDER_LAST) {
      expect(g.view(id).order!.want).toBe(next);
      turn();
    }
    while (g.round < first + 1 + ORDER_LAST) turn();
    expect(g.view(id).order!.want).not.toBe(next);
  });
  it("kartu khusus Sedang: tukar guling, gudang rahasia, bantuan desa, telik sandi", () => {
    for (const c of ["guling", "gembok", "bantuan", "telik"] as const)
      expect(SIZE_IDS.filter((s) => cardCount(c, s, rulesOf(s)) > 0)).toEqual([
        "sedang",
      ]);
    const hold = (g: Rempah, id: any) => {
      g.players[g.cur].cards = [{ id, turn: -1 }];
      return g.turn;
    };
    let g = main(start(3), [4, 1, 0, 0, 0]),
      id = hold(g, "guling"),
      p = g.cur;
    expect(() =>
      g.act(id, { t: "card", card: "guling", good: 2, good2: 0 }),
    ).toThrow();
    g.act(id, { t: "card", card: "guling", good: 0, good2: 4 });
    expect(g.players[p].goods).toEqual([0, 1, 0, 0, 4]);
    g = main(start(3), [3, 3, 3, 3, 0]);
    id = hold(g, "gembok");
    p = g.cur;
    g.act(id, { t: "card", card: "gembok" });
    expect(g.view(id).players[p].safe).toBe(true);
    for (const q of g.players) if (q.id !== id) q.goods = [0, 0, 0, 0, 0];
    g.act(id, { t: "end" });
    (g as any).rng = () => 0;
    (g as any).rng = (
      (xs) => () =>
        xs.shift() ?? 0
    )([0, 0.99]);
    g.act(g.turn, { t: "roll" });
    expect([g.dice, g.phase]).toEqual([[1, 6], "pirate"]);
    const tile = [...g.towns]
      .filter(([, t]) => t.p === p)
      .flatMap(([v]) => GRID.verts[v].cells)
      .find((c) => g.map.island[c] >= 0 && c !== g.pirate)!;
    g.act(g.turn, { t: "pirate", tile });
    expect(total(g.players[p].goods)).toBe(12);
    while (g.turn !== id) {
      g.phase = "main";
      g.act(g.turn, { t: "end" });
    }
    expect(g.view(id).players[p].safe).toBe(false);
    g = main(start(3));
    id = hold(g, "bantuan");
    p = g.cur;
    for (const q of g.players) if (q.id !== id) q.goods = [2, 0, 0, 0, 0];
    expect(g.view(id).cards[0].ready).toBe(false);
    g.players[(p + 1) % 3].bonus = 1;
    expect(g.view(id).cards[0].ready).toBe(true);
    g.act(id, { t: "card", card: "bantuan" });
    expect([
      g.players[p].goods[0],
      g.players[(p + 1) % 3].goods[0],
      g.players[(p + 2) % 3].goods[0],
      g.players[p].stolen,
    ]).toEqual([1, 1, 2, 0]);
    g = main(start(3));
    id = hold(g, "telik");
    p = g.cur;
    expect(() => g.act(id, { t: "card", card: "telik" })).toThrow();
    g.players[(p + 2) % 3].cards = [{ id: "harta", turn: 0 }];
    g.act(id, { t: "card", card: "telik" });
    expect([
      g.players[p].cards.map((c) => c.id),
      g.players[(p + 2) % 3].cards.length,
    ]).toEqual([["harta"], 0]);
    expect(g.view(id).cards[0].ready).toBe(false);
  });
  it("daratan utama makin luas di ukuran yang lebih besar", () => {
    const main = SIZE_IDS.map((s) =>
      SIZES[s].shapes.map((x) => Math.max(...x.isles)),
    );
    for (let i = 1; i < main.length; i++)
      expect(Math.min(...main[i])).toBeGreaterThan(Math.max(...main[i - 1]));
    expect(SIZE_IDS.map((s) => SIZES[s].per * GOODS.length)).toEqual([
      20, 25, 45, 60,
    ]);
    // Misi Penjelajah butuh cukup pulau
    for (const s of ["besar", "kerajaan"] as const)
      for (const x of SIZES[s].shapes)
        expect(x.isles.length).toBeGreaterThan(questGoal("pulau", s));
  });
  it("target panjang memperbanyak buah, kartu, dan batas putaran", () => {
    for (const s of SIZE_IDS) {
      const goal = SIZES[s].long[0],
        g = new Rempah(["a", "b"], goal, 0, seeded(3), s);
      expect(sizeFor(s, goal).stock.bandar).toBeGreaterThan(
        SIZES[s].stock.bandar,
      );
      expect(sizeFor(s, goal).last).toBeGreaterThan(SIZES[s].last);
      expect(sizeFor(s, SIZES[s].goals[0])).toBe(SIZES[s]);
      expect(g.view("a").deck).toBeGreaterThan(
        new Rempah(["a", "b"], SIZES[s].goals[0], 0, seeded(3), s).view("a")
          .deck,
      );
      expect(readRempah(`${s}-${goal}`)).toMatchObject({ size: s, goal });
    }
  });
  /** Semua ukuran polos, tiap aturan (selain kartu dan peristiwa) sendirian, tiap kelompok, lalu semuanya sekaligus dengan dan tanpa tim */
  const TRIALS = [
    ...REMPAH_MODES,
    ...SIZE_IDS.flatMap((s) => {
      const all = rulesOf(s),
        solo = all.filter((id) => id in RULES).map((id) => [id]),
        groups = Object.keys(GROUPS)
          .map((k) => all.filter((id) => id !== "tim" && groupOf(id) === k))
          .filter((x) => x.length > 1);
      return [...solo, ...groups, all, all.filter((id) => id !== "tim")].map(
        (x) => rempahMode(s, SIZES[s].goals[0], x),
      );
    }),
  ];
  it.each(TRIALS)(
    "simulasi %s: bot menyelesaikan permainan di semua jumlah pemain",
    (mode) => {
      const { size, goal, extra } = readRempah(mode),
        last = sizeFor(size, goal).last,
        most = SIZES[size].seats,
        games = extra.length ? 10 : 20;
      for (const n of extra.includes("tim")
        ? [4, 6].filter((x) => x <= most)
        : games === 10
          ? [2, most]
          : [2, 3, 4, 6].filter((x) => x <= most)) {
        const rounds: number[] = [],
          firsts = [0, 0, 0, 0, 0, 0];
        let capped = 0;
        for (let s = 0; s < games; s++) {
          const g = new Rempah(
            ids.slice(0, n),
            goal,
            0,
            seeded(s * 7 + n),
            size,
            extra,
          );
          for (let k = 0; !g.winner && k < 60_000; k++) {
            g.bot(g.actors[0]);
            expect(g.players.every((p) => p.goods.every((x) => x >= 0))).toBe(
              true,
            );
          }
          expect(g.winner).not.toBeNull();
          const w = g.players.findIndex((p) => p.id === g.winner);
          if (g.round > last) capped++;
          // Target panjang boleh berakhir karena petanya penuh; target biasa selalu tercapai
          else if (g.view("a").full && SIZES[size].long.includes(goal))
            expect(g.sum(w)).toBe(
              Math.max(...ids.slice(0, n).map((_, p) => g.sum(p))),
            );
          else expect(g.sum(w)).toBeGreaterThanOrEqual(g.goal);
          rounds.push(g.round);
          firsts[w]++;
        }
        rounds.sort((a, b) => a - b);
        console.log(
          `${mode.slice(0, 60)}, ${n} pemain: putaran ${rounds[Math.floor(games * 0.1)]}/${rounds[games / 2]}/${rounds[Math.floor(games * 0.85)]}, menang per kursi ${firsts.slice(0, n)}, mentok ${capped}`,
        );
        expect(capped).toBeLessThan(3);
      }
      expect(total(COST.kampung)).toBe(4);
    },
    60_000,
  );
});

describe("jalur rempah: laut", () => {
  const SEA: Extra = ["ikan", "hanyut", "arus", "topan", "gurita"];
  const at = (extra: Extra, seed = 3, size: SizeId = "besar", n = 3) => {
    const g = new Rempah(
      ids.slice(0, n),
      SIZES[size].goals[0],
      0,
      seeded(seed),
      size,
      extra,
    );
    while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
    return g;
  };
  /** Pemain 0 di fase bangun */
  const main = (g: Rempah, goods: number[]) => {
    g.phase = "main";
    g.cur = 0;
    g.players[0].goods = goods;
    g.players[0].coins = 0;
    return g;
  };
  const seaOf = (g: Rempah) => g["ocean"]!;
  const edgeOf = (g: Rempah, c: number) => gridOf(g.map.size).cells[c].edges;

  it("cuma ada di peta kepulauan, dan mati secara bawaan", () => {
    for (const size of SIZE_IDS) {
      expect(
        new Rempah(["a", "b"], 10, 0, seeded(1), size).view("a").ocean,
      ).toBeNull();
      expect(
        !!new Rempah(["a", "b"], 10, 0, seeded(1), size, [
          "ikan",
          "hanyut",
          "arus",
          "topan",
          "gurita",
        ]).view("a").ocean,
      ).toBe(hasSea(size));
    }
  });
  it("isi laut lengkap dan tidak pernah di darat", () => {
    for (const size of ["besar", "kerajaan"] as const)
      for (let k = 0; k < 40; k++) {
        const m = makeMap(seeded(k), size),
          sea = makeOcean(seeded(k), m, [
            ...rulesOf(size),
            "arus",
            "topan",
            "gurita",
          ]),
          all = [...sea.fish.map((f) => f.c), ...sea.loot, ...sea.flow];
        expect(all.every((c) => m.island[c] < 0)).toBe(true);
        expect(new Set(all).size).toBe(all.length);
        expect(new Set(sea.fish.map((f) => f.n)).size).toBe(sea.fish.length);
        expect(sea.fish.length).toBeGreaterThanOrEqual(3);
        expect(sea.loot.length).toBeGreaterThanOrEqual(2);
        expect(sea.flow.length).toBeGreaterThanOrEqual(3);
        sea.flow
          .slice(1)
          .forEach((c, i) =>
            expect(gridOf(size).cells[sea.flow[i]].near).toContain(c),
          );
      }
  });
  it("arus bikin jalur laut 1 kayu, badai menambah 1 kayu, darat tidak berubah", () => {
    const g = at(SEA),
      sea = seaOf(g),
      grid = gridOf("besar"),
      free = grid.cells.findIndex(
        (_, c) =>
          g.map.island[c] < 0 &&
          grid.cells[c].near.every((d) => g.map.island[d] < 0),
      );
    const e = edgeOf(g, free)[0],
      land = grid.edges.findIndex((x) =>
        x.cells.every((c) => g.map.island[c] >= 0),
      );
    sea.flow = [free];
    sea.storm = -1;
    expect(routeCost(g.map, sea, null, e)).toEqual([1, 0, 0, 0, 0]);
    sea.storm = free;
    expect(routeCost(g.map, sea, null, e)).toEqual(
      COST.jalur.map((n, i) => n + Number(i === 0)),
    );
    expect(routeCost(g.map, sea, null, land)).toEqual(COST.jalur);
  });
  it("kolam memberi 1 ikan ke yang menempel, kecuali ditutup gurita", () => {
    const g = at(["ikan", "hanyut", "arus"]),
      sea = seaOf(g),
      c = g.map.island.findIndex((x) => x < 0);
    sea.fish = [{ c, n: 6 }];
    g.routes.set(edgeOf(g, c)[0], 0);
    // Dua dadu bermata 3
    const roll = () => {
      g.phase = "roll";
      g.cur = 0;
      const xs = [0.4, 0.4];
      g["rng"] = () => xs.shift() ?? 0.5;
      return g.act("a", { t: "roll" }).filter((x) => x.t === "ikan");
    };
    expect(roll()).toMatchObject([
      { t: "ikan", got: [{ p: "a", tile: c, n: 1 }] },
    ]);
    expect(g.players[0].fish).toBe(1);
    for (let k = 0; k < 6; k++) roll();
    expect(g.players[0].fish).toBe(5);
    sea.kraken = { at: c, hp: 9, max: 9 };
    expect(roll()).toEqual([]);
  });
  it("1 ikan membuat satu petak sendiri panen lagi, cuma untuk pemakainya, sekali tiap giliran", () => {
    const g = main(at(["ikan", "hanyut", "arus"]), [0, 0, 0, 0, 0]);
    expect(g.view("a").spots.feast).toEqual([]);
    g.players[0].fish = 2;
    const tile = g.view("a").spots.feast[0],
      v = gridOf("besar").cells[tile].verts.find((x) => !g.towns.has(x))!;
    g.towns.set(v, { p: 1, big: true });
    const other = total(g.players[1].goods);
    g.act("a", { t: "feast", tile });
    expect(g.players[0].goods[g.map.good[tile]]).toBeGreaterThan(0);
    expect(total(g.players[1].goods)).toBe(other);
    expect(g.players[0].fish).toBe(1);
    expect(() => g.act("a", { t: "feast", tile })).toThrow(/sekali/);
  });
  it("ikan menahan rampasan perompak dan gurita", () => {
    const g = at(SEA),
      [v] = [...g.towns].find(([, t]) => t.p === 1)!,
      tile = gridOf("besar").verts[v].cells.find((c) => g.map.island[c] >= 0)!;
    g.phase = "pirate";
    g.cur = 0;
    g.pirate = -1;
    g.players[1].goods = [2, 0, 0, 0, 0];
    g.players[1].fish = 1;
    g.act("a", { t: "pirate", tile, from: "b" });
    expect([total(g.players[1].goods), g.players[1].fish]).toEqual([2, 0]);
    const sea = seaOf(g),
      c = g.map.island.findIndex((x) => x < 0);
    g.routes.set(edgeOf(g, c)[0], 1);
    g.players[1].slain = 5;
    g.players[1].fish = 1;
    sea.kraken = { at: c, hp: 9, max: 9 };
    g.round = 5;
    g["tide"]([]);
    expect([total(g.players[1].goods), g.players[1].fish]).toEqual([2, 0]);
  });
  it("harta diambil jalur laut pertama, sekali saja", () => {
    for (let s = 0; s < 6; s++) {
      const g = main(at(["ikan", "hanyut", "arus"], s), [9, 9, 9, 0, 0]),
        sea = seaOf(g),
        grid = gridOf("besar");
      const wet = (e: number) =>
        grid.edges[e].cells.every((c) => g.map.island[c] < 0);
      let e = g.routeSpots(0).find(wet);
      for (let k = 0; e === undefined && k < 30; k++) {
        g.routes.set(g.routeSpots(0)[k % g.routeSpots(0).length], 0);
        e = g.routeSpots(0).find(wet);
      }
      if (e === undefined) continue;
      const c = grid.edges[e].cells[0];
      sea.loot = [c];
      sea.flow = [];
      const was = total(g.players[0].goods) + g.players[0].cards.length;
      g.act("a", { t: "route", e });
      expect(sea.loot).toEqual([]);
      expect(g.players[0].loot).toBe(1);
      expect(
        (g.players[0].pearls ?? 0) +
          g.players[0].cards.length +
          total(g.players[0].goods),
      ).toBeGreaterThan(was - total(COST.jalur));
    }
  });
  it("gurita: ditombak sekali tiap giliran, yang menumbangkan dapat 2 poin", () => {
    const g = main(at(["topan", "gurita"]), [3, 0, 0, 0, 0]),
      sea = seaOf(g),
      c = g.map.island.findIndex((x) => x < 0);
    g.routes.set(edgeOf(g, c)[0], 0);
    expect(() => g.act("a", { t: "harpoon" })).toThrow();
    sea.kraken = { at: c, hp: 9, max: 9 };
    expect(g.view("a").ocean!.hit).toBe(true);
    g.act("a", { t: "harpoon" });
    expect(sea.kraken!.hp).toBeLessThan(9);
    expect(g.players[0]).toMatchObject({ goods: [2, 0, 0, 0, 0], coins: 2 });
    expect(() => g.act("a", { t: "harpoon" })).toThrow(/sekali/);
    g["struck"] = false;
    sea.kraken!.hp = 1;
    const was = g.open(0);
    g.act("a", { t: "harpoon" });
    expect(sea.kraken).toBeNull();
    expect(g.open(0)).toBe(was + 2);
  });
  it("gurita tidak bisa ditombak dari jauh, dan merenggut 1 barang dari yang ditempeli", () => {
    const g = main(at(["topan", "gurita"]), [3, 0, 0, 0, 0]),
      sea = seaOf(g),
      grid = gridOf("besar");
    const far = grid.cells.findIndex(
      (x, c) =>
        g.map.island[c] < 0 && [c, ...x.near].every((d) => !g["touches"](0, d)),
    );
    sea.kraken = { at: far, hp: 9, max: 9 };
    expect(() => g.act("a", { t: "harpoon" })).toThrow(/jauh/);
    const c = g.map.island.findIndex((x) => x < 0);
    g.routes.set(edgeOf(g, c)[0], 0);
    g.players[0].slain = 5;
    sea.kraken.at = c;
    g["round"] = 5;
    const ev: GameEvent[] = [];
    g["tide"](ev);
    expect(total(g.players[0].goods)).toBe(2);
    expect(ev).toContainEqual(expect.objectContaining({ t: "log", p: "a" }));
  });
});

describe("jalur rempah: tanah, pasar, dan peristiwa pilihan", () => {
  const at = (extra: Extra, seed = 3) => {
    const g = new Rempah(ids.slice(0, 3), 10, 0, seeded(seed), "sedang", extra);
    while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
    g.phase = "main";
    g.cur = 0;
    return g;
  };
  const own = (g: Rempah, p: number) =>
    [...g.towns]
      .filter(([, t]) => t.p === p)
      .flatMap(([v]) => GRID.verts[v].cells.filter((c) => g.map.num[c] > 0));
  /** Dadu berjumlah n */
  const throwAt = (g: Rempah, n: number) => {
    const a = Math.max(1, n - 6),
      xs = [(a - 0.5) / 6, (n - a - 0.5) / 6];
    g["rng"] = () => xs.shift() ?? 0.5;
    g.phase = "roll";
    g.cur = 0;
    g.players.forEach((p) => {
      p.goods = [0, 0, 0, 0, 0];
    });
    return g.act("a", { t: "roll" });
  };

  it("petak yang tiga kali panen turun satu tingkat, dan angka yang lama tidak keluar naik", () => {
    const g = at(["capek", "gunung", "tikus"]),
      c = own(g, 0)[0];
    g.map = {
      ...g.map,
      num: g.map.num.map((n, i) => (i === c ? 8 : n === 8 ? 10 : n)),
    };
    throwAt(g, 8);
    throwAt(g, 8);
    expect([g.map.num[c], g.view("a").land!.wear[c]]).toEqual([8, 2]);
    throwAt(g, 8);
    expect([g.map.num[c], g.view("a").land!.wear[c]]).toEqual([9, 0]);
    // Baru turun, jadi belum boleh dibalik; setelah HOLD putaran pulih, paling tinggi satu tingkat di atas angka awal
    const was = g.round,
      rest = (round: number) => {
        g["land"]!.idle[c] = idleOf(3, "sedang") - 1;
        g.round = round;
        g["quake"]([]);
        return g.map.num[c];
      };
    g["origin"][c] = 10;
    g["land"]!.volcano = null;
    g["land"]!.rat = -1;
    expect(rest(was + 1)).toBe(9);
    g["origin"][c] = 9;
    expect(rest(was + HOLD)).toBe(8);
    g["origin"][c] = 12;
    g.map = { ...g.map, num: g.map.num.map((n, i) => (i === c ? 11 : n)) };
    expect(rest(was + HOLD * 2)).toBe(11);
  });
  it("peristiwa tidak menghapus perubahan yang baru, tapi pilihan pemain selalu jadi", () => {
    const g = at([]),
      c = own(g, 0)[0],
      up = (n: number, i: number) => (i === c ? richer(n) : n),
      down = (n: number, i: number) => (i === c ? poorer(n) : n);
    g.map = { ...g.map, num: g.map.num.map((n, i) => (i === c ? 9 : n)) };
    g.round = 3;
    g["renumber"]("atas", up);
    expect(g.map.num[c]).toBe(8);
    g.round = 3 + HOLD - 1;
    g["renumber"]("putar", down);
    expect(g.map.num[c]).toBe(8);
    g["renumber"]("sengketa", down, true);
    expect(g.map.num[c]).toBe(9);
    g["renumber"]("gunung", up);
    expect(g.map.num[c]).toBe(9);
    g.round += HOLD;
    g["renumber"]("gunung", up);
    expect(g.map.num[c]).toBe(8);
  });
  it("undian peristiwa menunggu separuh yang menyala, dan yang berlawanan tidak berurutan", () => {
    expect(drawable(["pupuk"], ["pupuk"])).toEqual(["pupuk"]);
    expect(drawable(["pupuk", "sengketa"], ["pupuk"])).toEqual(["sengketa"]);
    expect(
      drawable(
        ["pupuk", "sengketa", "atas", "putar"],
        ["pupuk", "atas", "sengketa"],
      ),
    ).toEqual(["putar"]);
  });
  it("ronde yang tersimpan sebelum ada penahan petak tetap jalan", () => {
    const g = at(["capek", "atas"]) as unknown as Record<string, unknown>;
    for (const k of ["past", "lastGood", "moved", "origin"]) delete g[k];
    (g as unknown as Rempah).mend();
    expect([g.past, g.lastGood, g.moved, g.origin]).toEqual([
      [],
      -1,
      [],
      (g as unknown as Rempah).map.num,
    ]);
  });
  it("gunung berasap, meletus, lalu menyuburkan", () => {
    const g = at(["capek", "gunung", "tikus"]);
    g["rng"] = seeded(5);
    g.round = 3;
    g["quake"]([]);
    const v = g.view("a").land!.volcano!;
    expect(v.ash).toBe(false);
    expect(g.view("a").dry).not.toContain(v.at);
    g.round = 4;
    g["quake"]([]);
    expect(g.view("a").dry).toContain(v.at);
    const n = g.map.num[v.at];
    g.round = 5;
    g["quake"]([]);
    expect([g.view("a").land!.volcano, g.map.num[v.at]]).toEqual([
      null,
      richer(n),
    ]);
  });
  it("tikus menghentikan panen dan bisa diusir ke sebelah dengan 1 padi, sekali tiap giliran", () => {
    const g = at(["capek", "gunung", "tikus"]),
      c = own(g, 0)[0];
    g["land"]!.rat = c;
    g.players[0].goods = [0, 0, 2, 0, 0];
    expect(g.view("a").dry).toContain(c);
    const to = g.view("a").spots.rat;
    expect(to.length).toBeGreaterThan(0);
    g.act("a", { t: "shoo", tile: to[0] });
    expect([g.view("a").land!.rat, g.players[0].goods[2]]).toEqual([to[0], 1]);
    expect(() => g.act("a", { t: "shoo", tile: c })).toThrow();
  });
  it("demam rempah: penjual terbanyak dapat 1 poin, seri tidak ada yang dapat", () => {
    const g = at(["demam"]),
      hot = g.view("a").fair!.hot,
      get = (hot + 1) % 5;
    g.round = 1;
    g.players[0].goods = GOODS.map((_, i) => (i === hot ? 4 : 0));
    g.act("a", { t: "bank", give: hot, get });
    const was = g.open(0);
    g.round = 4;
    g["trend"]([]);
    expect(g.open(0)).toBe(was + 1);
    expect(g.view("a").fair!.hot).not.toBe(hot);
    g["fair"]!.sold = [4, 4, 0];
    g.round = 7;
    g["trend"]([]);
    expect(g.open(0)).toBe(was + 1);
  });
  it("tikus menggerogoti yang menimbun di sebelahnya, yang lain aman", () => {
    const g = at(["tikus"]),
      c = own(g, 0)[0],
      near = new Set(GRID.cells[c].verts.map((v) => g.towns.get(v)?.p));
    // Tikusnya dibuat tidak punya tujuan lain
    g["beside"] = () => [c];
    g["land"]!.rat = c;
    g.round = 4;
    g.players.forEach((p) => {
      p.goods = [6, 0, 0, 0, 0];
    });
    const ev: GameEvent[] = [];
    g["quake"](ev);
    expect(g.players.map((p) => total(p.goods))).toEqual(
      g.players.map((_, i) => (near.has(i) ? 5 : 6)),
    );
    expect(ev).toHaveLength([0, 1, 2].filter((i) => near.has(i)).length);
    g["quake"]([]);
    expect(g.players[0].goods[0]).toBe(5);
  });
  it("aturan yang sudah dihapus: meja dan ronde lama tetap jalan tanpanya", () => {
    expect([
      isRempah("sedang-10-peti"),
      readRempah("sedang-10-misi.peti.wabah.taruhan").extra,
      readRempah("sedang-10-peti").extra,
    ]).toEqual([true, ["misi"], []]);
    const g = at(["tikus"]) as unknown as {
      extra: string[];
      now: unknown;
      next: unknown;
      mend(): void;
    };
    g.extra = ["tikus", "peti", "wabah"];
    g.now = { id: "wabah", good: -1 };
    g.next = { id: "musim", good: 1 };
    g.mend();
    expect([g.extra, g.now, g.next]).toEqual([
      ["tikus"],
      null,
      { id: "musim", good: 1 },
    ]);
  });
  it("musyawarah: petak barang terpilih naik di akhir putaran", () => {
    const g = at(HAP_POOL.sedang);
    g.now = { id: "musyawarah", good: -1 };
    g["poll"] = [0, 0, 0, 0, 0];
    g.act("a", { t: "vote", good: 2 });
    expect(() => g.act("a", { t: "vote", good: 1 })).toThrow();
    const was = [...g.map.num];
    g["settleUp"]([]);
    expect(g.map.num).toEqual(
      was.map((n, c) => (g.map.good[c] === 2 ? richer(n) : n)),
    );
  });
  it("lelang: tawaran harus naik, yang kalah koinnya kembali, pemenang naik dua tingkat", () => {
    const g = at(HAP_POOL.sedang),
      c = own(g, 0).find((x) => ![6, 8].includes(g.map.num[x]))!,
      d = own(g, 1).find((x) => ![6, 8].includes(g.map.num[x]))!;
    g.now = { id: "lelang", good: -1 };
    g.players[0].coins = 3;
    g.players[1].coins = 5;
    g.act("a", { t: "bid", tile: c, n: 2 });
    g.cur = 1;
    g["tended"] = false;
    expect(() => g.act("b", { t: "bid", tile: d, n: 2 })).toThrow(
      /lebih dari 2/,
    );
    g.act("b", { t: "bid", tile: d, n: 3 });
    expect([g.players[0].coins, g.players[1].coins]).toEqual([3, 2]);
    const n = g.map.num[d];
    g["settleUp"]([]);
    expect(g.map.num[d]).toBe(richer(richer(n)));
  });
  it("rotasi: petak sendiri bertukar angka dengan sebelahnya", () => {
    const g = at(HAP_POOL.sedang);
    g.now = { id: "rotasi", good: -1 };
    const a = g.view("a").spots.tend[0],
      b = GRID.cells[a].near.find(
        (x) => g.map.num[x] && g.map.num[x] !== g.map.num[a],
      )!,
      was = [g.map.num[a], g.map.num[b]];
    g.act("a", { t: "rotate", a, b });
    expect([g.map.num[b], g.map.num[a]]).toEqual(was);
    expect(() => g.act("a", { t: "rotate", a, b })).toThrow();
  });
  it("tiap aturan cuma menyalakan dirinya sendiri", () => {
    const g = at(["gunung"]);
    g.round = 9;
    g["quake"]([]);
    g["trend"]([]);
    expect([
      g.view("a").land!.rat,
      g.view("a").fair,
      g.view("a").prices,
    ]).toEqual([-1, null, null]);
    const c = own(g, 0)[0];
    throwAt(g, g.map.num[c]);
    expect(g.view("a").land!.wear[c]).toBe(0);
    for (const [id, want] of [
      ["ikan", "fish"],
      ["hanyut", "loot"],
      ["arus", "flow"],
    ] as const) {
      const sea = new Rempah(["a", "b"], 14, 0, seeded(2), "besar", [id]).view(
        "a",
      ).ocean!;
      for (const k of ["fish", "loot", "flow"] as const)
        expect(sea[k].length > 0).toBe(k === want);
      expect(sea.storm).toBe(-1);
    }
  });
  it("satu peristiwa yang menyala tetap berulang tiap 3 putaran", () => {
    const g: any = at(["pupuk"]);
    const seen: number[] = [];
    for (g.round = 1; g.round < 13; g.round++) {
      g.dawn([]);
      if (g.now) seen.push(g.round);
    }
    expect(seen).toEqual([3, 6, 9, 12]);
  });
  it("pasar hidup: beli menaikkan, jual menurunkan dan dibayar separuh, lalu harganya kembali", () => {
    const g = at(["harga"]),
      me = g.players[0];
    me.coins = 10;
    me.goods = [3, 0, 0, 0, 0];
    expect(g.view("a").prices).toEqual([3, 3, 3, 3, 3]);
    g.act("a", { t: "coin", get: 4 });
    expect([me.coins, me.goods[4], g.view("a").prices![4]]).toEqual([7, 1, 4]);
    g.act("a", { t: "sell", give: 0 });
    g.act("a", { t: "sell", give: 0 });
    expect([me.coins, me.goods[0], g.view("a").prices![0]]).toEqual([9, 1, 1]);
    expect(() => g.act("a", { t: "sell", give: 0 })).toThrow(/tidak laku/);
    expect(() => g.act("a", { t: "sell", give: 4 })).toThrow(/baru kamu beli/);
    expect(() => g.act("a", { t: "coin", get: 0 })).toThrow(/baru kamu jual/);
    g["dawn"]([]);
    expect(g.view("a").prices).toEqual([2, 3, 3, 3, 3]);
    expect(() => at([]).act("a", { t: "sell", give: 0 })).toThrow();
  });
  it("pasar hidup: beli lalu jual, atau sebaliknya, tidak pernah menghasilkan koin", () => {
    for (const now of [null, { id: "saudagar" as const, good: -1 }])
      for (let k = PRICE_MIN; k <= PRICE_MAX; k++) {
        expect(sellPrice([Math.min(PRICE_MAX, k + 1)], 0)).toBeLessThanOrEqual(
          coinPrice(now, [k]),
        );
        expect(sellPrice([k], 0)).toBeLessThanOrEqual(
          coinPrice(now, [Math.max(PRICE_MIN, k - 1)]),
        );
      }
  });
});

describe("empat musim", () => {
  const year = (size: SizeId = "sedang", at = 0, extra: Extra = ["iklim"]) => {
    const g = new Rempah(ids.slice(0, 3), 99, 0, seeded(8), size, extra);
    g["yearAt"] = at;
    while (!g.round) g.bot(g.actors[0]);
    return g;
  };
  it("urutannya tetap, lamanya ikut ukuran peta, dan musim pertamanya diacak", () => {
    expect(
      [1, 3, 4, 7, 10, 13].map((r) => seasonAt(0, r, "sedang").id),
    ).toEqual(["semi", "semi", "panas", "gugur", "salju", "semi"]);
    expect([1, 4, 5].map((r) => seasonAt(3, r, "besar"))).toEqual([
      { id: "salju", next: "semi", left: 4 },
      { id: "salju", next: "semi", left: 1 },
      { id: "semi", next: "panas", left: 4 },
    ]);
    expect(
      new Set(
        Array.from(
          { length: 30 },
          (_, i) =>
            new Rempah(["a", "b"], 10, 0, seeded(i), "sedang", ["iklim"]).view(
              "a",
            ).season!.id,
        ),
      ).size,
    ).toBe(4);
    expect(start().view("a").season).toBeNull();
  });
  it("tiap barang punya satu musim dobel dan satu musim mati", () => {
    for (const g of GOODS.keys()) {
      const all = SEASON_IDS.map((id) => seasonCrop(id, g));
      expect([
        all.filter((n) => n === 2).length,
        all.filter((n) => n === 0).length,
      ]).toEqual([1, 1]);
    }
  });
  it("peristiwa panen tidak pernah menyala bersama musim, di lobby maupun di ronde", () => {
    for (const size of SIZE_IDS) {
      const { extra } = readRempah(
        rempahMode(size, SIZES[size].goals[0], rulesOf(size)),
      );
      expect(extra).toContain("iklim");
      expect(extra.filter((id) => SEASON_CLASH.includes(id as never))).toEqual(
        [],
      );
      // Walau dipaksa menyala semua
      const g = year(
          size,
          1,
          rulesOf(size).filter((x) => x !== "tim"),
        ),
        len = seasonLen(size);
      let seen = 0;
      for (let round = 0; round < len * 5 && !g.winner;) {
        g.bot(g.actors[0]);
        if (g.round === round) continue;
        round = g.round;
        const v = g.view("a"),
          s = v.season!;
        if (s.left !== 2) expect(v.now).toBeNull();
        if (v.now) {
          seen++;
          expect(suits(v.now.id, s.id)).toBe(true);
        }
      }
      expect(seen).toBeGreaterThan(1);
    }
    // Tema yang isinya digantikan tetap menyala, dan isinya kembali kalau musimnya dimatikan
    const both = flipTheme(
      "sedang",
      flipTheme("sedang", [], "paceklik"),
      "musiman",
    );
    expect(themesOn("sedang", both)).toEqual(
      expect.arrayContaining(["musiman", "paceklik"]),
    );
    expect(both).not.toContain("kemarau");
    expect(flipTheme("sedang", both, "musiman").sort()).toEqual(
      [...themeRules("paceklik", "sedang")].sort(),
    );
  });
  it("Panen Akbar: petak barang jaya panen tanpa dadu dan tidak ikut dobel; yang tidak kebagian dapat koin", () => {
    for (const at of [0, 1, 2, 3]) {
      const g = year("sedang", at);
      g.round = 3;
      g.pirate = -1;
      for (const p of g.players) {
        p.goods = [0, 0, 0, 0, 0];
        p.coins = 0;
      }
      const { double } = SEASONS[g.view("a").season!.id],
        want = g.players.map((_, p) =>
          GOODS.map((_, good) =>
            [...g.towns].reduce(
              (a, [v, t]) =>
                a +
                (t.p === p && double.includes(good)
                  ? GRID.verts[v].cells.filter((c) => g.map.good[c] === good)
                      .length * (t.big ? 2 : 1)
                  : 0),
              0,
            ),
          ),
        );
      g["dawn"]([]);
      expect(g.players.map((p) => p.goods)).toEqual(want);
      expect(g.players.map((p) => p.coins)).toEqual(
        want.map((x) => (total(x) ? 0 : 2)),
      );
      // Tikus dan perompak tetap menghentikan petaknya
      const farm = g.map.good.findIndex(
        (x, c) =>
          double.includes(x) && GRID.cells[c].verts.some((v) => g.towns.has(v)),
      );
      if (farm >= 0) {
        const ev: GameEvent[] = [];
        g.pirate = farm;
        g["turnSeason"](ev);
        expect(
          ev
            .flatMap((e) => (e.t === "yield" ? e.got : []))
            .some((x) => x.tile === farm),
        ).toBe(false);
      }
    }
  });
  it("akibat tiap musim: harga, pasar, perompak, dan koin", () => {
    expect([
      costOf("kampung", null, "semi"),
      costOf("jalur", null, "salju"),
      costOf("jalur", null, "gugur"),
    ]).toEqual([[1, 0, 2, 0, 0], [1, 0, 0, 0, 0], COST.jalur]);
    const m = makeMap(seeded(2), "besar"),
      edges = gridOf("besar").edges.map((_, e) => e),
      wet = (e: number) =>
        gridOf("besar").edges[e].cells.every((c) => m.island[c] < 0),
      sea = edges.find(wet)!,
      land = edges.find((e) => !wet(e))!;
    expect([
      routeCost(m, null, null, sea, "panas"),
      routeCost(m, null, null, land, "panas"),
      routeCost(m, null, null, sea, "salju"),
      routeCost(m, null, null, land, "salju"),
    ]).toEqual([[1, 0, 0, 0, 0], COST.jalur, COST.jalur, [1, 0, 0, 0, 0]]);
    expect(year("sedang", 1).rate(0, 1)).toBe(2);
    for (const [at, n] of [
      [2, 2],
      [0, 1],
    ]) {
      const g = main(year("sedang", at)),
        p = g.cur,
        foe = (p + 1) % 3;
      for (const x of g.players) x.goods = [0, 0, 0, 0, 0];
      g.players[foe].goods = [5, 0, 0, 0, 0];
      const v = [...g.towns].find(([, t]) => t.p === foe)![0],
        tile = GRID.verts[v].cells.find(
          (c) => g.map.good[c] >= 0 && c !== g.pirate,
        )!;
      g.phase = "pirate";
      g.act(g.turn, { t: "pirate", tile, from: g.players[foe].id });
      expect(total(g.players[p].goods)).toBe(n);
    }
  });
  it("ronde yang disimpan sebelum ada musim tetap jalan tanpa musim", () => {
    const g = start();
    delete (g as any).yearAt;
    g.mend();
    expect(g.view("a").season).toBeNull();
  });
});

describe("peta penuh", () => {
  it("target tertinggi berenam selesai sebelum macet: diumumkan, lalu poin terbanyak menang", () => {
    const g = new Rempah(ids, SIZES.besar.long.at(-1)!, 0, seeded(1), "besar");
    let told = 0;
    while (!g.winner) {
      g.bot(g.actors[0]);
      told ||= g.view("a").full;
    }
    expect(told).toBe(3);
    expect(g.round).toBeLessThan(80);
    const w = ids.indexOf(g.winner);
    expect(g.points(w)).toBe(Math.max(...ids.map((_, p) => g.points(p))));
  });
  it("belum penuh selama masih ada kartu, bandar, atau titik kosong yang terjangkau", () => {
    const g = new Rempah(ids.slice(0, 2), 46, 0, seeded(5), "besar");
    while (!g.round) g.bot(g.turn);
    expect(g["full"]).toBe(false);
    g["deck"] = [];
    expect(g["full"]).toBe(false);
    for (const t of g.towns.values()) t.big = true;
    expect(g["full"]).toBe(false);
    expect(g["roomLeft"](0)).toBe(true);
    g["roomLeft"] = () => false;
    expect(g["full"]).toBe(true);
  });
});

describe("keraton", () => {
  /** Peta yang kedua kampung awalnya masih di satu pulau */
  const rich = (
    extra: Extra = ["keraton"],
    seed = 1,
  ): {
    g: Rempah;
    p: number;
    home: number[];
    far: number;
    id: string;
    grid: ReturnType<typeof gridOf>;
  } => {
    const g = new Rempah(
        ids.slice(0, 2),
        42,
        0,
        seeded(seed),
        "kerajaan",
        extra,
      ),
      grid = gridOf("kerajaan");
    while (!g.round) g.bot(g.turn);
    const p = g.cur,
      isle = (v: number) =>
        Math.max(...grid.verts[v].cells.map((c) => g.map.island[c])),
      home = [...g.towns].filter(([, t]) => t.p === p).map(([v]) => v);
    if (isle(home[0]) !== isle(home[1])) return rich(extra, seed + 1);
    for (const v of home) g.towns.set(v, { p, big: true });
    const far = grid.verts.findIndex(
      (_, v) =>
        isle(v) >= 0 &&
        home.every((h) => isle(h) !== isle(v)) &&
        !g.towns.has(v),
    );
    return { g: main(g, [9, 9, 9, 9, 9]), p, home, far, id: g.turn, grid };
  };
  it("cuma ada di Kerajaan", () => {
    expect(SIZE_IDS.filter((s) => rulesOf(s).includes("keraton"))).toEqual([
      "kerajaan",
    ]);
    expect(isRempah("besar-14-keraton")).toBe(false);
    expect(rich([]).g.view("a").spots.palace).toEqual([]);
  });
  it("butuh dua pulau, nilainya 3 poin, panennya tetap 2, dan mengusir perompak", () => {
    const {
      g,
      p,
      home: [v],
      far,
      id,
      grid,
    } = rich();
    expect(() => g.act(id, { t: "palace", v })).toThrow();
    g.towns.set(far, { p, big: false });
    expect(() => g.act(id, { t: "palace", v: far })).toThrow();
    const tile = grid.verts[v].cells.find((c) => g.map.good[c] >= 0)!,
      was = g.open(p);
    g.pirate = tile;
    g.act(id, { t: "palace", v });
    expect([g.open(p) - was, g.pirate, g.players[p].goods]).toEqual([
      1,
      -1,
      COST.keraton.map((n) => 9 - n),
    ]);
    const got: any[] = [];
    (g as any).reap(tile, got);
    expect(got.filter((x) => x.p === id).reduce((a, x) => a + x.n, 0) % 2).toBe(
      0,
    );
    g.phase = "pirate";
    expect(() => g.act(id, { t: "pirate", tile })).toThrow("keraton");
    const v2 = decode<{ game: Rempah }>(
      encode({ game: g }, g["rng"]),
      seeded(1),
    ).game;
    expect(v2.towns.get(v)!.top).toBe(true);
  });
  it("paling banyak dua tiap pemain", () => {
    const { g, p, home, far, id } = rich();
    g.towns.set(far, { p, big: true });
    g.act(id, { t: "palace", v: home[0] });
    g.players[p].goods = [9, 9, 9, 9, 9];
    g.act(id, { t: "palace", v: home[1] });
    g.players[p].goods = [9, 9, 9, 9, 9];
    expect(g.view(id).spots.palace).toEqual([]);
    expect(() => g.act(id, { t: "palace", v: far })).toThrow();
  });
  it("punya baris sendiri di rincian akhir, tidak ikut terhitung bandar", () => {
    const { g, p, home, far, id } = rich(),
      row = (x: Rempah, label: string) =>
        x.recap([id]).rows.find((r) => r.label === label)?.v;
    g.towns.set(far, { p, big: true });
    g.act(id, { t: "palace", v: home[0] });
    expect([row(g, "Bandar"), row(g, "Keraton")]).toEqual([[2], [1]]);
    expect(row(rich([]).g, "Keraton")).toBeUndefined();
  });
});
