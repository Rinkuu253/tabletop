import { describe, expect, it } from "vitest";
import { GAMES } from "../src/games.js";
import { Jagat, mineMap } from "../src/jagat.js";
import {
  drawMissions,
  MISSION_COUNT,
  missionsOf,
} from "../src/jagat-armada.js";
import {
  evenMax,
  evenOut,
  JAGAT_GOALS,
  jagatMode,
  landsOf,
  LANUN,
  LANUN_STAY,
  payOf,
  readJagat,
  wildOn,
  type JagatSize,
} from "../src/jagat-data.js";
import { sailOf } from "../src/jagat-kapal.js";
import { GUNUNG, GURUN, KUTUB, OASE, PLAIN } from "../src/jagat-lingkungan.js";
import { swing, watered } from "../src/jagat-musim.js";
import { gridOf, hasSea, PADI, SIZES, WORLDS } from "../src/rempah-map.js";
import { decode, encode } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const who = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const NEW = WORLDS.filter((x) => x !== "segara");
/** Ronde yang sudah lewat penempatan awal, di giliran pertama setelah dadu */
function ready(size: JagatSize) {
  const g = new Jagat(who(4), JAGAT_GOALS[size][0], 0, seeded(5), size) as any;
  while (g.phase === "town" || g.phase === "route") g.bot(g.turn);
  g.phase = "main";
  return g;
}

describe("peta-peta Jagat Rempah", () => {
  it.each(WORLDS)(
    "%s: kampung awal selalu menyentuh petak yang menghasilkan",
    (size) => {
      for (const seed of [1, 2, 3]) {
        const g = new Jagat(
            who(4),
            JAGAT_GOALS[size][0],
            0,
            seeded(seed),
            size,
          ),
          spots = g.townSpots(0),
          { verts } = gridOf(size);
        expect(spots.length).toBeGreaterThan(8);
        for (const v of spots)
          expect(verts[v].cells.some((c) => g.map.good[c] >= 0)).toBe(true);
      }
    },
  );
  it.each(NEW)(
    "%s: diselesaikan bot, juga setelah disimpan lalu dibaca lagi",
    (size) => {
      const rng = seeded(3),
        mode = jagatMode(size, Math.min(...JAGAT_GOALS[size]));
      let g = GAMES.jagat.create(who(4), mode, 1, rng) as Jagat;
      for (let k = 0; !g.winner && k < 80_000; k++) {
        g.bot(g.actors[0]);
        if (k === 400) g = decode<Jagat>(encode(g, rng), rng);
      }
      expect(g.winner).not.toBeNull();
    },
    100_000,
  );
  it("banyaknya petak tiap barang sesuai yang tertulis di layar pilihan", () => {
    for (const size of WORLDS) {
      const m = mineMap(seeded(2), size),
        n = landsOf(size);
      // Pastinya beda sedikit tiap ronde
      n.forEach((x, g) =>
        expect(
          Math.abs(m.good.filter((y) => y === g).length - x),
          `${size} ${g}`,
        ).toBeLessThanOrEqual(6),
      );
      expect(m.island.filter((x) => x >= 0).length, size).toBe(
        SIZES[size].shapes[0].isles.reduce((a, b) => a + b, 0),
      );
    }
  });
  it("target yang tidak ada di peta itu kembali ke bawaan petanya", () => {
    expect(readJagat("raya-120")).toEqual({ size: "raya", goal: 120 });
    expect(GAMES.jagat.modes).toContain("bajak-100");
    expect(GAMES.jagat.modes).not.toContain("raya-80");
  });
  it("beku: salju terus, tidak ada kapal, dan jalur di atas es lebih murah", () => {
    const g = ready("beku"),
      v = g.view(g.turn).jagat;
    expect(v.musim).toMatchObject({ id: "salju", left: 0 });
    g.round = 30;
    expect(g.view(g.turn).jagat.musim.id).toBe("salju");
    expect(g.yards(g.cur)).toEqual([]);
    expect(swing(g.map, "salju", g.map.good.indexOf(PADI))).toBe(-1);
    expect(
      g.map.terrain.filter(
        (t: number, c: number) => t === KUTUB && g.map.island[c] === -1,
      ).length,
    ).toBeGreaterThan(50);
  });
  it("gersang: padi di tepi sungai atau oasis naik, yang jauh dari air turun", () => {
    const m = mineMap(seeded(4), "gersang"),
      { cells } = gridOf("gersang");
    const wet = (c: number) =>
        watered(m, c) || cells[c].near.some((d) => m.terrain![d] === OASE),
      padi = m.good.flatMap((x, c) => (x === PADI ? [c] : []));
    expect(padi.some(wet)).toBe(true);
    for (const c of padi) expect(swing(m, "panas", c)).toBe(wet(c) ? 1 : -1);
    expect(
      m.terrain!.filter((t) => t === GURUN || t === OASE).length,
    ).toBeGreaterThan(70);
  });
  it("benua: tanpa laut, tanpa armada, dan misinya yang mungkin saja", () => {
    const g = ready("benua");
    expect(hasSea("benua")).toBe(false);
    expect(g.ocean).toBeNull();
    expect(new Set(g.map.island.filter((x: number) => x >= 0)).size).toBe(1);
    expect(g.map.terrain.filter((t: number) => t === GUNUNG).length).toBe(32);
    for (const size of WORLDS)
      for (let k = 0; k < 5; k++) {
        const ms = drawMissions(seeded(k), size);
        expect(ms.every((x) => missionsOf(size).includes(x))).toBe(true);
        expect(ms.length).toBe(
          Math.min(MISSION_COUNT, missionsOf(size).length),
        );
      }
  });
  it("seribu pulau: tidak ada pulau besar, dan kapalnya lebih jauh", () => {
    const m = mineMap(seeded(1), "pulau"),
      big = Math.max(
        ...SIZES.pulau.shapes[0].isles.map(
          (_, i) => m.island.filter((x) => x === i).length,
        ),
      );
    expect(big).toBeLessThan(20);
    expect(sailOf("pulau")).toBeGreaterThan(sailOf("segara"));
  });
  it("perompak: lanun menandai petak dulu, lalu menutupnya, dan Kapal Jaga mengusirnya", () => {
    const g = ready("bajak"),
      ev: unknown[] = [];
    g.round = LANUN_STAY;
    g.prowl(ev);
    const next = g.lanun.map((x: { next: number }) => x.next);
    expect(g.lanun.length).toBe(LANUN);
    expect(g.lanun.every((x: { c: number }) => x.c === -1)).toBe(true);
    expect(next.some((c: number) => c >= 0)).toBe(true);
    g.round += 1;
    g.prowl(ev);
    expect(g.lanun.map((x: { next: number }) => x.next)).toEqual(next);
    g.round += 1;
    g.prowl(ev);
    expect(g.lanun.map((x: { c: number }) => x.c)).toEqual(
      next.map((c: number) => (c >= 0 ? c : -1)),
    );
    expect(g.view(g.turn).jagat.lanun[0].c).toBe(next[0]);
    expect(payOf("bajak")).toBeGreaterThan(payOf("segara"));
    expect(ready("segara").lanun).toEqual([]);
  });
  it("raya: monster cuma di sini, dan penyeimbang harganya lebih kuat", () => {
    expect(WORLDS.filter(wildOn)).toEqual(["raya"]);
    const g = ready("raya"),
      v = g.view(g.turn);
    expect(v.jagat.heroes.length).toBe(4);
    expect(ready("segara").view("p0").jagat.heroes.length).toBe(0);
    expect(v.extra).toEqual(
      expect.arrayContaining(["gurita", "tikus", "pesanan", "gratis"]),
    );
    expect(evenOut([30, 2, 2, 2], 0, evenMax("raya"))).toBeGreaterThan(
      evenOut([30, 2, 2, 2], 0),
    );
  });
  it("wilayah kosong tidak pernah punya angka, di peta mana pun", () => {
    for (const size of WORLDS) {
      const m = mineMap(seeded(7), size);
      expect(
        m.good.every((x, c) => m.island[c] < 0 || x >= 0 || !m.num[c]),
        size,
      ).toBe(true);
      expect(
        m.terrain!.some((t) => t !== PLAIN),
        size,
      ).toBe(true);
    }
  });
});
