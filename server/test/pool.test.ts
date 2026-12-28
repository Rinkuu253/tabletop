import { describe, expect, it } from "vitest";
import { Pool, rack } from "../src/pool.js";
import {
  BALLS,
  free,
  groupOf,
  isOut,
  KITCHEN,
  LONG,
  MAX_POWER,
  OUT,
  R,
  sight,
  simulate,
  WIDE,
  type Balls,
  type Spin,
} from "../src/table8.js";
import { seeded } from "./rng.js";

/** Meja kosong dengan bola yang disebut saja */
const lay = (spots: Record<number, [number, number]>): Balls =>
  Array.from({ length: BALLS * 2 }, (_, i) => spots[i >> 1]?.[i % 2] ?? OUT);
const game = (
  spots: Record<number, [number, number]>,
  groups: (0 | 1 | null)[] = [null, null],
) => {
  const g = new Pool(["a", "b"], 0, seeded(1)) as any;
  g.balls = lay(spots);
  g.groups = groups;
  g.turns = 5;
  g.hand = null;
  return g as Pool;
};
const shoot = (g: Pool, vx: number, vy: number, more = {}) =>
  g.act(g.turn, { t: "shot", vx, vy, ...more });
const texts = (ev: any[]) =>
  ev
    .filter((e) => e.t === "log")
    .map((e) => e.text)
    .join(" | ");
/** Bola n tinggal didorong lurus ke lubang pojok kanan bawah */
const easy = (n: number): Record<number, [number, number]> => ({
  0: [160, 60],
  [n]: [180, 80],
});

describe("fisika billiard", () => {
  it("susunan awal sah: 8 di tengah, tidak bertumpuk", () => {
    for (let s = 1; s < 30; s++) {
      const b = rack(seeded(s));
      for (let i = 0; i < BALLS; i++) {
        expect(isOut(b, i)).toBe(false);
        for (let j = 0; j < i; j++)
          expect(
            Math.hypot(b[i * 2] - b[j * 2], b[i * 2 + 1] - b[j * 2 + 1]),
          ).toBeGreaterThan(2 * R - 0.02);
      }
      expect(Math.abs(b[17] - WIDE / 2)).toBeLessThan(0.1);
    }
  });
  it("semua bola berhenti di dalam meja atau masuk lubang, dan hasilnya selalu sama", () => {
    for (let s = 1; s <= 60; s++) {
      const rng = seeded(s),
        b = rack(rng),
        a = (rng() - 0.5) * 0.4,
        v = MAX_POWER * (0.4 + rng() * 0.6);
      const r = simulate(b, Math.cos(a) * v, Math.sin(a) * v),
        again = simulate(b, Math.cos(a) * v, Math.sin(a) * v, false);
      expect(again.balls).toEqual(r.balls);
      expect(r.ms).toBeLessThan(13_000);
      for (let i = 0; i < BALLS; i++) {
        if (isOut(r.balls, i)) {
          expect(r.pots.some((p) => p.ball === i)).toBe(true);
          continue;
        }
        expect(r.balls[i * 2]).toBeGreaterThan(-0.5);
        expect(r.balls[i * 2]).toBeLessThan(LONG + 0.5);
        expect(r.balls[i * 2 + 1]).toBeGreaterThan(-0.5);
        expect(r.balls[i * 2 + 1]).toBeLessThan(WIDE + 0.5);
      }
    }
  });
  it("garis bidik cocok dengan bola pertama yang benar-benar kena", () => {
    let same = 0,
      all = 0;
    for (let s = 1; s <= 200; s++) {
      const rng = seeded(s),
        b = simulate(rack(rng), 380, 5, false).balls;
      if (isOut(b, 0)) continue;
      const a = rng() * 7,
        dx = Math.cos(a),
        dy = Math.sin(a),
        look = sight(b, dx, dy);
      if (look.ball === null) continue;
      all++;
      if (simulate(b, dx * 300, dy * 300, false).first === look.ball) same++;
    }
    expect(all).toBeGreaterThan(50);
    expect(same / all).toBeGreaterThan(0.95);
  });
});

describe("spin", () => {
  /** Letak bola putih setengah detik setelah kena bola 3 yang lurus di depannya */
  const after = (spin: Spin) => {
    const { frames } = simulate(
        lay({ 0: [70, 50], 3: [100, 50] }),
        200,
        0,
        true,
        spin,
      ),
      hit = frames.findIndex((f) => f[6] > 100.01);
    return frames[hit + 30][0] - frames[hit][0];
  };
  it("atas maju, tengah berhenti, bawah mundur", () => {
    expect(after([0, 1])).toBeGreaterThan(8);
    expect(Math.abs(after([0, 0]))).toBeLessThan(2);
    expect(after([0, -1])).toBeLessThan(-6);
    expect(after([0, -0.5])).toBeGreaterThan(after([0, -1]));
  });
  it("samping membelokkan bola putih di bantalan, ke sisi yang disodok, di keempat bantalan", () => {
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ])
      for (const side of [-1, 1]) {
        const from: [number, number] = [70, 50],
          r = simulate(lay({ 0: from }), dx * 160, dy * 160, true, [side, 0]);
        const end = r.frames.findLast((f) => f[0] !== OUT)!,
          right = (end[0] - from[0]) * -dy + (end[1] - from[1]) * dx;
        expect(Math.sign(right)).toBe(side);
        expect(Math.abs(right)).toBeGreaterThan(5);
      }
  });
  it("arah garis bidik sesudah kena cocok dengan jalannya", () => {
    const b = lay({ 0: [70, 50], 3: [100, 50] });
    expect(sight(b, 1, 0, [0, 0]).cx).toBeCloseTo(0);
    expect(sight(b, 1, 0, [0, 1]).cx).toBeGreaterThan(0.2);
    expect(sight(b, 1, 0, [0, -1]).cx).toBeLessThan(-0.2);
    expect(sight(lay({ 0: [70, 50] }), 0, -1, [1, 0]).cx).toBeGreaterThan(0.1);
    expect(sight(lay({ 0: [70, 50] }), 0, -1, [1, 0]).cy).toBeGreaterThan(0);
  });
  it("selalu berhenti dan hasilnya sama dengan atau tanpa rekaman", () => {
    for (let s = 1; s <= 40; s++) {
      const rng = seeded(s),
        a = rng() * 7,
        v = MAX_POWER * rng(),
        spin: Spin = [rng() * 1.4 - 0.7, rng() * 1.4 - 0.7],
        b = rack(rng),
        r = simulate(b, Math.cos(a) * v, Math.sin(a) * v, true, spin);
      expect(
        simulate(b, Math.cos(a) * v, Math.sin(a) * v, false, spin).balls,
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
  it("server memotong titik sodok ke pinggir bola dan mengirimnya ke semua pemain", () => {
    const g = game({ 0: [50, 50], 3: [100, 50], 8: [30, 20] }),
      shot = shoot(g, 90, 0, { sx: 30, sy: -40 }).find((e) => e.t === "shot");
    expect(shot).toMatchObject({ sx: 0.6, sy: -0.8 });
    const plain = game({ 0: [50, 50], 3: [100, 50], 8: [30, 20] });
    expect(shoot(plain, 90, 0).find((e) => e.t === "shot")).toMatchObject({
      sx: 0,
      sy: 0,
    });
    expect(() =>
      shoot(game({ 0: [50, 50], 3: [100, 50] }), 90, 0, { sx: "1" }),
    ).toThrow();
    expect(() =>
      shoot(game({ 0: [50, 50], 3: [100, 50] }), 90, 0, { sy: null, sx: NaN }),
    ).toThrow();
  });
});

describe("aturan 8-ball", () => {
  it("bola pertama yang masuk menentukan kelompok, dan pemainnya lanjut", () => {
    const g = game({ ...easy(3), 8: [30, 20], 12: [40, 80] });
    const ev = shoot(g, 90, 90);
    expect(g.groups).toEqual([0, 1]);
    expect(g.turn).toBe("a");
    expect(texts(ev)).toContain("polos");
  });
  it("tidak masuk: giliran pindah, tanpa bola bebas", () => {
    const g = game({ 0: [50, 50], 3: [100, 50], 8: [30, 20], 12: [40, 80] });
    shoot(g, 90, 0);
    expect(g.turn).toBe("b");
    expect(g.hand).toBe(null);
  });
  it("salah bola, tidak kena bola, dan bola putih masuk adalah pelanggaran", () => {
    const wrong = game(
      { 0: [50, 50], 12: [100, 50], 3: [20, 20], 8: [30, 90] },
      [0, 1],
    );
    expect(texts(shoot(wrong, 90, 0))).toContain("salah bola");
    expect(wrong.hand).toBe("bebas");
    expect(wrong.turn).toBe("b");
    const air = game({ 0: [50, 50], 3: [20, 20], 8: [30, 90] });
    expect(texts(shoot(air, 20, 0))).toContain("tidak kena");
    const white = game({ 0: [180, 80], 3: [20, 20], 8: [30, 90] });
    expect(texts(shoot(white, 90, 90))).toContain("bola putih masuk");
    expect(isOut(white.balls, 0)).toBe(false);
  });
  it("bola 8: menang kalau kelompoknya habis, kalah kalau belum", () => {
    const win = game({ ...easy(8), 12: [40, 80] }, [0, 1]);
    shoot(win, 90, 90);
    expect(win.actors).toEqual([]);
    win.step();
    expect(win.winner).toBe("a");
    const early = game({ ...easy(8), 3: [40, 80] }, [0, 1]);
    shoot(early, 90, 90);
    early.step();
    expect(early.winner).toBe("b");
  });
  it("menaruh bola putih: hanya di tempat kosong, dan break di belakang garis", () => {
    const g = new Pool(["a", "b"], 0, seeded(3));
    expect(() => shoot(g, 200, 0, { x: KITCHEN + 5, y: 50 })).toThrow(
      "belakang garis",
    );
    shoot(g, 200, 0, { x: 30, y: 40 });
    const h = game({ 0: [50, 50], 3: [100, 50], 8: [30, 20] });
    h.hand = "bebas";
    expect(() => shoot(h, 90, 0, { x: 101, y: 50 })).toThrow("tidak muat");
    h.hand = null;
    shoot(h, 90, 0, { x: 150, y: 90 }); // tanpa bola bebas, letaknya diabaikan
    expect(free(h.balls, h.balls[0], h.balls[1])).toBe(true);
  });
  it("menolak pesan ngawur", () => {
    const g = new Pool(["a", "b"], 0, seeded(3));
    for (const m of [
      null,
      {},
      { t: "shot" },
      { t: "shot", vx: "1", vy: 2 },
      { t: "shot", vx: 1, vy: 0 },
      { t: "shot", vx: 1e308, vy: 1e308 },
      { t: "shot", vx: 90, vy: 0, x: null, y: 3 },
    ])
      expect(() => g.act("a", m)).toThrow();
    expect(() => g.act("b", { t: "shot", vx: 90, vy: 0 })).toThrow(
      "Belum giliran",
    );
  });
  it("bot lawan bot selalu selesai, best of dihitung benar", () => {
    let shots = 0,
      fouls = 0,
      n = 0;
    for (let s = 1; s <= 10; s++) {
      const g = new Pool(["a", "b"], s, seeded(s), s % 4 ? 1 : 3);
      for (let k = 0; k < 800 && !g.winner; k++) {
        const ev = g.actors.length ? g.bot(g.turn) : g.step();
        const x = texts(ev);
        if (x.includes("pelanggaran:")) fouls++;
        for (let i = 0; i < BALLS; i++)
          if (groupOf(i) !== null && !isOut(g.balls, i))
            expect(Number.isFinite(g.balls[i * 2])).toBe(true);
      }
      expect(g.winner).toBeTruthy();
      expect(Math.max(...g.sets)).toBe(s % 4 ? 1 : 2);
      shots += g.shots;
      n += g.round;
    }
    expect(shots / n).toBeLessThan(60);
    expect(fouls / n).toBeLessThan(5);
  }, 30_000);
});
