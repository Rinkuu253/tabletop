import { describe, expect, it } from "vitest";
import { GAMES } from "../src/games.js";
import { enchant, Pool, rack, rack9 } from "../src/pool.js";
import { POOL_MODES, poolMode, readPool } from "../src/pool-modes.js";
import type { Magic, MagicId } from "../src/protocol.js";
import {
  BALLS,
  free,
  groupOf,
  isOut,
  LONG,
  MAX_POWER,
  OUT,
  R,
  sight,
  simulate,
  WIDE,
  type Balls,
} from "../src/table8.js";
import { seeded } from "./rng.js";

const lay = (spots: Record<number, [number, number]>): Balls =>
  Array.from({ length: BALLS * 2 }, (_, i) => spots[i >> 1]?.[i % 2] ?? OUT);
const game = (
  spots: Record<number, [number, number]>,
  nine: boolean,
  magic?: Magic,
) => {
  const g = new Pool(["a", "b"], 0, seeded(1), 1, nine, !!magic) as any;
  g.balls = lay(spots);
  g.turns = 5;
  g.hand = null;
  if (magic) g.magic = { ...magic };
  return g as Pool;
};
const shoot = (g: Pool, vx: number, vy: number, more = {}) =>
  g.act(g.turn, { t: "shot", vx, vy, ...more });
const texts = (ev: any[]) =>
  ev
    .filter((e) => e.t === "log")
    .map((e) => e.text)
    .join(" | ");
const easy = (n: number): Record<number, [number, number]> => ({
  0: [160, 60],
  [n]: [180, 80],
});

it("nama mode bolak-balik cocok, dan yang lama tetap 8-ball biasa", () => {
  for (const m of POOL_MODES) expect(poolMode(readPool(m))).toBe(m);
  expect(POOL_MODES[0]).toBe("bo1");
  expect(readPool("bo3")).toEqual({ nine: false, magic: false, bestOf: 3 });
  expect(readPool("9k-bo5")).toEqual({ nine: true, magic: true, bestOf: 5 });
  const old = GAMES.pool.create(["a", "b"], "bo1", 0, seeded(1));
  expect("got" in old || "magic" in old).toBe(false); // ronde lama yang tersimpan tidak dianggap basi
});

describe("9-ball", () => {
  it("susunan ketupat: 1 di depan, 9 di tengah, tidak bertumpuk", () => {
    for (let s = 1; s < 30; s++) {
      const b = rack9(seeded(s)),
        on = Array.from({ length: BALLS }, (_, i) => i).filter(
          (i) => !isOut(b, i),
        );
      expect(on).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      for (const i of on)
        for (const j of on)
          if (i < j)
            expect(
              Math.hypot(b[i * 2] - b[j * 2], b[i * 2 + 1] - b[j * 2 + 1]),
            ).toBeGreaterThan(2 * R - 0.03);
      expect(Math.min(...on.slice(2).map((i) => b[i * 2]))).toBeGreaterThan(
        b[2],
      );
      expect(Math.abs(b[19] - WIDE / 2)).toBeLessThan(0.1);
    }
  });
  it("yang harus kena duluan selalu angka terkecil", () => {
    const g = game(
      { 0: [50, 50], 3: [100, 50], 5: [50, 90], 9: [30, 20] },
      true,
    );
    expect(g.targets()).toEqual([3]);
    expect(texts(shoot(g, 0, 90))).toContain("salah bola");
    expect([g.turn, g.hand]).toEqual(["b", "bebas"]);
  });
  it("masuk bola berapa pun setelah sentuhan sah: lanjut", () => {
    const g = game({ ...easy(3), 9: [30, 20] }, true);
    shoot(g, 90, 90);
    expect([g.turn, g.got]).toEqual(["a", [1, 0]]);
    expect(g.targets()).toEqual([9]);
  });
  it("bola 9 masuk lewat sentuhan sah langsung menang, sambil pelanggaran ditaruh lagi", () => {
    const win = game({ 0: [140, 40], 2: [160, 60], 9: [180, 80] }, true);
    shoot(win, 200, 200);
    expect(win.actors).toEqual([]);
    win.step();
    expect(win.winner).toBe("a");
    const foul = game({ ...easy(9), 2: [30, 20] }, true);
    expect(texts(shoot(foul, 90, 90))).toContain("ditaruh lagi");
    expect(isOut(foul.balls, 9)).toBe(false);
    expect(foul.turn).toBe("b");
  });
});

describe("bola kacau", () => {
  /** Bola putih menabrak bola 3 lurus dari kiri */
  const run = (
    kind: MagicId | null,
    speed: number,
    more: Record<number, [number, number]> = {},
  ) =>
    simulate(
      lay({ 0: [40, 50], 3: [70, 50], ...more }),
      speed,
      0,
      true,
      [0, 0],
      kind ? { 3: kind } : {},
    );
  it("pembagiannya: tiga tiap kelompok di 8-ball, empat di 9-ball, bola 8 dan 9 selalu biasa", () => {
    for (let s = 1; s < 40; s++) {
      const eight = Object.keys(enchant(false, seeded(s))).map(Number),
        nine = Object.keys(enchant(true, seeded(s))).map(Number);
      expect(
        [0, 1].map((g) => eight.filter((i) => groupOf(i) === g).length),
      ).toEqual([3, 3]);
      expect(nine.length).toBe(4);
      expect(nine.every((i) => i >= 1 && i <= 8)).toBe(true);
      expect(new Set(Object.values(enchant(false, seeded(s)))).size).toBe(6);
    }
  });
  it("tanpa bola kacau fisikanya persis sama", () => {
    for (let s = 1; s < 10; s++) {
      const b = rack(seeded(s));
      expect(simulate(b, 400, s, false, [0.2, 0.3], {})).toEqual(
        simulate(b, 400, s, false, [0.2, 0.3]),
      );
    }
  });
  it("besi susah digeser dan memantulkan bola putih", () => {
    expect(run("berat", 120).balls[6]).toBeLessThan(
      run(null, 120).balls[6] - 5,
    );
    expect(run("berat", 120).balls[0]).toBeLessThan(60);
    expect(
      sight(lay({ 0: [40, 50], 3: [70, 50] }), 1, 0, [0, 0], { 3: "berat" }).cx,
    ).toBeLessThan(-0.3);
  });
  it("es meluncur lebih jauh, karet memantul lebih jauh", () => {
    expect(run("licin", 80).balls[6]).toBeGreaterThan(
      run(null, 80).balls[6] + 15,
    );
    const path = (kind: MagicId | null) => {
      const f = simulate(
        lay({ 0: [40, 20], 3: [70, 50] }),
        200,
        200,
        true,
        [0, 0],
        kind ? { 3: kind } : {},
      ).frames;
      return f
        .slice(1)
        .reduce((n, x, i) => n + Math.hypot(x[6] - f[i][6], x[7] - f[i][7]), 0);
    };
    expect(path("karet")).toBeGreaterThan(path(null) + 15);
  });
  it("bom melempar bola di dekatnya sekali saja, dan sentuhan pelan tidak meledakkannya", () => {
    const far: Record<number, [number, number]> = { 5: [70, 70] },
      boom = run("bom", 200, far),
      calm = run("bom", 45, far);
    expect(boom.booms.length).toBe(1);
    expect(boom.balls.slice(10, 12)).not.toEqual([70, 70]);
    expect(calm.booms).toEqual([]);
    expect(calm.balls.slice(10, 12)).toEqual([70, 70]);
    const g = game(
      { 0: [40, 50], 3: [70, 50], 5: [70, 70], 8: [180, 20] },
      false,
      { 3: "bom" },
    );
    expect(texts(shoot(g, 200, 0))).toContain("meledak");
    expect(g.magic).toEqual({});
  });
  it("bom aman selama break, dan pemain melihat efek yang sama dengan server", () => {
    for (let s = 1; s < 25; s++) {
      const g = new Pool(["a", "b"], 0, seeded(s), 1, false, true),
        e: any = g.bot("a").find((x) => x.t === "shot");
      expect(Object.values(e.magic)).not.toContain("bom");
      const r = simulate(e.from, e.vx, e.vy, true, [e.sx, e.sy], e.magic);
      expect(r.booms).toEqual([]);
      for (let i = 9; i < BALLS; i++)
        if (e.hantu?.ball !== i)
          expect(r.balls.slice(i * 2, i * 2 + 2)).toEqual(
            g.balls.slice(i * 2, i * 2 + 2),
          );
    }
  });
  it("hantu pindah ke tempat kosong setelah sodokan", () => {
    const g = game(
        { 0: [40, 50], 3: [70, 50], 5: [150, 70], 8: [180, 20] },
        false,
        { 5: "hantu" },
      ),
      e: any = shoot(g, 60, 0).find((x) => x.t === "shot");
    expect(e.hantu.ball).toBe(5);
    expect(g.balls.slice(10, 12)).toEqual([e.hantu.x, e.hantu.y]);
    expect(free(g.balls, e.hantu.x, e.hantu.y, 5)).toBe(true);
  });
  it("emas memberi bola bebas ke yang memasukkannya, bukan kalau pelanggaran", () => {
    const g = game({ ...easy(3), 5: [30, 60], 8: [30, 20] }, false, {
      3: "emas",
    });
    shoot(g, 90, 90);
    expect([g.turn, g.hand]).toEqual(["a", "bebas"]);
    const plain = game({ ...easy(3), 5: [30, 60], 8: [30, 20] }, false);
    shoot(plain, 90, 90);
    expect(plain.hand).toBe(null);
  });
  it("selalu berhenti di dalam meja, dengan atau tanpa rekaman hasilnya sama", () => {
    for (let s = 1; s <= 60; s++) {
      const rng = seeded(s),
        a = (rng() - 0.5) * 0.5,
        v = MAX_POWER * (0.5 + rng() * 0.5),
        b = rack(rng),
        magic = enchant(false, rng);
      const r = simulate(
        b,
        Math.cos(a) * v,
        Math.sin(a) * v,
        true,
        [0, 0],
        magic,
      );
      expect(
        simulate(b, Math.cos(a) * v, Math.sin(a) * v, false, [0, 0], magic)
          .balls,
      ).toEqual(r.balls);
      expect(r.ms).toBeLessThan(13_900);
      for (let i = 0; i < BALLS; i++)
        expect(
          isOut(r.balls, i) ||
            (r.balls[i * 2] > -0.5 &&
              r.balls[i * 2] < LONG + 0.5 &&
              r.balls[i * 2 + 1] > -0.5 &&
              r.balls[i * 2 + 1] < WIDE + 0.5),
        ).toBe(true);
    }
  });
});

it.each(["9-bo1", "k-bo1", "9k-bo3"])(
  "bot lawan bot selalu selesai: %s",
  (mode) => {
    let shots = 0,
      fouls = 0,
      rounds = 0;
    for (let s = 1; s <= 8; s++) {
      const g = GAMES.pool.create(["a", "b"], mode, s, seeded(s)) as Pool;
      for (let k = 0; k < 900 && !g.winner; k++)
        if (
          texts(g.actors.length ? g.bot(g.turn) : g.step()).includes(
            "pelanggaran:",
          )
        )
          fouls++;
      expect(g.winner).toBeTruthy();
      shots += g.shots;
      rounds += g.round;
    }
    console.log(
      mode,
      "sodokan tiap babak",
      (shots / rounds).toFixed(1),
      "pelanggaran",
      (fouls / rounds).toFixed(1),
    );
    expect(shots / rounds).toBeLessThan(mode.startsWith("9") ? 35 : 60);
  },
  60_000,
);
