import { describe, expect, it } from "vitest";
import { Bola } from "../src/bola.js";
import {
  BALL_AT,
  clampSpot,
  formError,
  FORMS,
  kickoff,
  L,
  MATCH_MODES,
  readMode,
  simulate,
  W,
} from "../src/pitch.js";
import { END, land, makeBoard, pace, Ular } from "../src/ular.js";
import { seeded } from "./rng.js";

/** Dadu yang angkanya sudah ditentukan */
const dice =
  (...ns: number[]) =>
  () =>
    ((ns.shift() ?? 1) - 0.5) / 6;

describe("ular tangga", () => {
  it("papan acak: selalu sah, berbeda-beda, dan lamanya wajar", () => {
    const boards = Array.from({ length: 200 }, (_, i) => makeBoard(seeded(i)));
    const ups: number[] = [],
      downs: number[] = [],
      paces: number[] = [];
    let left = 0,
      right = 0;
    for (const b of boards) {
      const cells = b.flatMap((j) => [j.from, j.to]);
      expect(new Set(cells).size).toBe(cells.length); // tidak ada ujung yang bertumpuk atau berantai
      expect(cells.every((c) => c > 1 && c < END)).toBe(true);
      ups.push(b.filter((j) => j.to > j.from).length);
      downs.push(b.filter((j) => j.to < j.from).length);
      paces.push(pace(b, seeded(1), 400));
      for (const j of b) {
        const x = (n: number) => {
          const r = Math.floor((n - 1) / 10),
            k = (n - 1) % 10;
          return r % 2 ? 9 - k : k;
        };
        if (x(j.to) > x(j.from)) right++;
        else left++;
      }
    }
    expect(new Set(boards.map((b) => JSON.stringify(b))).size).toBe(200);
    for (const n of [ups, downs]) {
      expect(Math.min(...n)).toBe(4);
      expect(Math.max(...n)).toBe(9);
    }
    expect(Math.min(...paces)).toBeGreaterThan(12);
    expect(Math.max(...paces)).toBeLessThan(45);
    console.log(
      "lemparan per pemain",
      Math.min(...paces).toFixed(0),
      "-",
      Math.max(...paces).toFixed(0),
      "arah kiri/kanan",
      left,
      right,
    );
  });
  it("tangga naik, ular turun, 6 lempar lagi, dan lewat 100 memantul", () => {
    const g = new Ular(["a", "b"], 0, dice(3, 6, 2, 5), [
      { from: 3, to: 40 },
      { from: 8, to: 2 },
    ]);
    g.act("a", { t: "roll" });
    expect([g.players[0].pos, g.turn]).toEqual([40, "b"]);
    g.act("b", { t: "roll" });
    expect([g.players[1].pos, g.turn]).toEqual([6, "b"]);
    g.act("b", { t: "roll" });
    expect([g.players[1].pos, g.turn]).toEqual([2, "a"]);
    g.players[0].pos = 98;
    g.act("a", { t: "roll" });
    expect(g.players[0].pos).toBe(97);
    expect(land(98, 2)).toBe(100);
    expect(() => g.act("a", { t: "roll" })).toThrow("Belum giliran");
  });
  it("sampai 100: hasil diumumkan lewat step", () => {
    const g = new Ular(["a", "b"], 1, dice(4), []);
    g.players[1].pos = 96;
    g.act("b", { t: "roll" });
    expect([g.winner, g.actors]).toEqual([null, []]);
    g.step();
    expect(g.winner).toBe("b");
  });
  it("40 ronde selesai", () => {
    for (let i = 0; i < 40; i++) {
      const g = new Ular(
        ["a", "b", "c", "d", "e", "f"].slice(0, 2 + (i % 5)),
        i,
        seeded(i + 5),
      );
      let n = 0;
      while (!g.winner) {
        if (++n > 3000) throw new Error("macet");
        if (g.actors.length) g.bot(g.actors[0]);
        else g.step();
      }
    }
  });
});

/** Pertandingan yang formasinya sudah siap */
const match = (target: number, first: number, seed: number) => {
  const g = new Bola(["a", "b"], target, first, seeded(seed));
  for (const id of ["a", "b"]) g.timeout(id);
  return g;
};

describe("mini soccer", () => {
  const ball = (s: number[]) => [s[BALL_AT * 2], s[BALL_AT * 2 + 1]];
  it("tendangan lurus ke gawang kosong jadi gol, dan gerakannya selalu sama", () => {
    const s = kickoff();
    for (let i = 5; i < 10; i++) {
      s[i * 2] = 80 + i * 4;
      s[i * 2 + 1] = 6;
    }
    s[3 * 2] = 60;
    s[3 * 2 + 1] = 45;
    const run = simulate(s, 3, 170, 0);
    expect(run.goal).toBe(0);
    expect(simulate(s, 3, 170, 0)).toEqual(run);
    expect(simulate(s, 3, 170, 0, false).spots).toEqual(run.spots);
  });
  it("tidak ada yang keluar lapangan atau bertumpuk", () => {
    const rng = seeded(4);
    let s = kickoff(),
      goals = 0,
      longest = 0;
    for (let k = 0; k < 1500; k++) {
      const a = rng() * Math.PI * 2,
        v = 40 + rng() * 170;
      const run = simulate(
        s,
        Math.floor(rng() * 10),
        Math.cos(a) * v,
        Math.sin(a) * v,
        false,
      );
      longest = Math.max(longest, run.ms);
      for (let i = 0; i < 10; i++) {
        expect(run.spots[i * 2]).toBeGreaterThan(4);
        expect(run.spots[i * 2]).toBeLessThan(L - 4);
        expect(run.spots[i * 2 + 1]).toBeGreaterThan(4);
        expect(run.spots[i * 2 + 1]).toBeLessThan(W - 4);
      }
      const [x, y] = ball(run.spots);
      if (run.goal === null) {
        expect(x).toBeGreaterThan(-3.1);
        expect(x).toBeLessThan(L + 3.1);
        expect(y).toBeGreaterThan(2.5);
        expect(y).toBeLessThan(W - 2.5);
      }
      for (let i = 0; i < 11; i++)
        for (let j = i + 1; j < 11; j++) {
          const d = Math.hypot(
            run.spots[i * 2] - run.spots[j * 2],
            run.spots[i * 2 + 1] - run.spots[j * 2 + 1],
          );
          if (run.goal === null && d < (j === 10 ? 8.5 : 11) - 1.2)
            throw new Error(`bertumpuk ${i} ${j} ${d}`);
        }
      if (run.goal !== null) {
        goals++;
        s = kickoff();
      } else s = run.spots;
    }
    console.log(
      "gol acak",
      goals,
      "/ 1500, tendangan terlama",
      longest.toFixed(0),
      "ms",
    );
    expect(longest).toBeLessThan(7000);
  });
  it("menolak tendangan aneh dan membatasi tenaga", () => {
    const g = match(3, 0, 1);
    for (const m of [
      null,
      { t: "kick" },
      { t: "kick", disc: 7, vx: 90, vy: 0 },
      { t: "kick", disc: 1, vx: NaN, vy: 0 },
      { t: "kick", disc: 1, vx: Infinity, vy: 0 },
      { t: "kick", disc: 1, vx: 1e300, vy: 1e300 },
      { t: "kick", disc: 1, vx: 2, vy: 0 },
    ])
      expect(() => g.act("a", m)).toThrow();
    expect(() => g.act("b", { t: "kick", disc: 1, vx: 90, vy: 0 })).toThrow(
      "Belum giliran",
    );
    const e = g.act("a", { t: "kick", disc: 1, vx: 9000, vy: 0 })[0];
    expect(e).toMatchObject({ t: "kick", vx: 150 });
    expect(g.turn).toBe("b");
  });
  it("gol: yang kebobolan mulai dari tengah, dan target mengakhiri pertandingan", () => {
    const g = match(1, 0, 1);
    for (let i = 5; i < 10; i++) {
      g.spots[i * 2] = 80 + i * 4;
      g.spots[i * 2 + 1] = 6;
    }
    g.spots[6] = 60;
    g.spots[7] = 45;
    g.act("a", { t: "kick", disc: 3, vx: 170, vy: 0 });
    expect([g.score, g.winner, g.actors]).toEqual([[1, 0], null, []]);
    g.step();
    expect(g.winner).toBe("a");
  });
  it("bot lawan bot: ada gol, imbang, dan selalu selesai", () => {
    const kicks: number[] = [],
      wins: Record<string, number> = {};
    let slow = 0;
    for (let i = 0; i < 24; i++) {
      const g = new Bola(["a", "b"], 3, i, seeded(i + 1));
      while (!g.winner) {
        const t = performance.now();
        if (g.actors.length) g.bot(g.actors[0]);
        else g.step();
        slow = Math.max(slow, performance.now() - t);
      }
      kicks.push(g.kicks);
      wins[g.winner] = (wins[g.winner] ?? 0) + 1;
    }
    kicks.sort((a, b) => a - b);
    console.log(
      "tendangan",
      kicks[0],
      kicks[12],
      kicks[23],
      wins,
      "bot terlama",
      slow.toFixed(0),
      "ms",
    );
    expect(kicks[23]).toBeLessThanOrEqual(80);
    expect(Math.min(wins.a, wins.b)).toBeGreaterThan(4);
  }, 30_000);
  it("diam terus berakhir seri", () => {
    const g = new Bola(["a", "b"], 3, 0, seeded(1));
    while (!g.winner)
      if (g.actors.length) g.timeout(g.actors[0]);
      else g.step();
    expect(g.winner).toBe("draw");
  });
  it("formasi: siap bersamaan, rahasia sampai keduanya siap, dan dipakai untuk kick-off", () => {
    const g = new Bola(["a", "b"], 3, 1, seeded(1)),
      attack = FORMS[1].form;
    expect([g.turn, g.actors]).toEqual(["", ["a", "b"]]);
    g.act("a", { t: "place", form: attack });
    expect(g.actors).toEqual(["a", "b"]);
    g.act("a", { t: "place", form: attack, ready: true });
    expect(g.actors).toEqual(["b"]);
    expect(() => g.act("a", { t: "place", form: attack })).toThrow(
      "sudah siap",
    );
    expect(JSON.stringify(g.view("b"))).not.toContain(
      JSON.stringify(attack).slice(1, -1),
    );
    expect(g.view("b").setup!.ready).toEqual(["a"]);
    g.act("b", { t: "place", form: FORMS[2].form, ready: true });
    expect([g.turn, g.view("b").setup]).toEqual(["b", null]);
    expect(g.spots).toEqual(kickoff(attack, FORMS[2].form));
  });
  it("menolak formasi curang; semua formasi siap pakai sah", () => {
    for (const f of FORMS) expect(formError(f.form)).toBe("");
    const base = FORMS[0].form,
      put = (...xs: number[]) => [...xs, ...base.slice(xs.length)];
    expect(formError(put(90, 45))).toMatch(/wilayahmu/);
    expect(formError(put(65, 45))).toMatch(/tengah/);
    expect(formError(put(32, 26))).toMatch(/bertumpuk/);
    expect(formError(put(6, 34, 6, 45.5, 6, 57))).toMatch(/kotak penalti/);
    for (const bad of [
      null,
      "x",
      [1],
      put(NaN, 45),
      put(1e999, 45),
      [...base, 1],
    ])
      expect(formError(bad)).not.toBe("");
    const rng = seeded(3);
    for (let i = 0; i < 3000; i++) {
      const [x, y] = clampSpot(rng() * 200 - 25, rng() * 140 - 25);
      expect(formError([x, y, ...base.slice(2)])).not.toMatch(
        /wilayahmu|tengah/,
      );
    }
  });
  it("habis gol langsung main lagi dengan formasi awal masing-masing", () => {
    const g = new Bola(["a", "b"], 3, 0, seeded(1));
    g.act("a", { t: "place", form: FORMS[1].form, ready: true });
    g.act("b", { t: "place", form: FORMS[3].form });
    g.timeout("b"); // waktu habis: susunan terakhirnya yang dipakai
    for (let i = 5; i < 10; i++) {
      g.spots[i * 2] = 80 + i * 4;
      g.spots[i * 2 + 1] = 6;
    }
    g.spots[6] = 60;
    g.spots[7] = 45;
    g.act("a", { t: "kick", disc: 3, vx: 150, vy: 0 });
    expect(g.score).toEqual([1, 0]);
    g.step();
    expect([g.turn, g.view("b").setup, g.spots]).toEqual([
      "b",
      null,
      kickoff(FORMS[1].form, FORMS[3].form),
    ]);
  });
  /** Tim p mencetak satu gol, apa pun gilirannya */
  const goal = (g: Bola, p: 0 | 1) => {
    for (let i = 0; i < 10; i++) {
      g.spots[i * 2] = 20 + i * 11;
      g.spots[i * 2 + 1] = 6;
    }
    const k = p * 5 + 3;
    g.spots = [...g.spots];
    g.spots[k * 2] = p ? 40 : L - 40;
    g.spots[k * 2 + 1] = 45;
    g.spots[20] = p ? 25 : L - 25;
    g.spots[21] = 45;
    g.cur = p;
    g.act(g.turn, { t: "kick", disc: 3, vx: p ? -150 : 150, vy: 0 });
    g.step();
  };
  it("best of 3, first to 2: gol diulang tiap babak dan berhenti begitu menang 2 babak", () => {
    const g = new Bola(["a", "b"], 2, 0, seeded(1), 3);
    g.timeout("a");
    g.timeout("b");
    goal(g, 0);
    expect([g.score, g.sets, g.round]).toEqual([[1, 0], [0, 0], 1]);
    goal(g, 0);
    expect([g.score, g.sets, g.round, g.turn, g.view("a").setup]).toEqual([
      [0, 0],
      [1, 0],
      2,
      "b",
      null,
    ]);
    goal(g, 1);
    goal(g, 0);
    goal(g, 1);
    expect([g.sets, g.round, g.winner, g.turn]).toEqual([[1, 1], 3, null, "a"]);
    goal(g, 1);
    goal(g, 1);
    expect([g.winner, g.sets, g.seat("b").score]).toEqual([
      "b",
      [1, 2],
      "2 babak",
    ]);
    const h = new Bola(["a", "b"], 1, 0, seeded(1), 3);
    h.timeout("a");
    h.timeout("b");
    goal(h, 1);
    goal(h, 1);
    expect([h.winner, h.round]).toEqual(["b", 2]); // babak ketiga tidak perlu dimainkan
  });
  it("babak yang mentok tanpa gol dihitung seri dan seri tetap berakhir", () => {
    const g = new Bola(["a", "b"], 1, 0, seeded(1), 3);
    while (!g.winner)
      if (g.actors.length) g.timeout(g.actors[0]);
      else g.step();
    expect([g.winner, g.round]).toEqual(["draw", 3]);
  });
  it("mode pertandingan", () => {
    expect(MATCH_MODES[0]).toBe("bo1-ft3");
    expect(new Set(MATCH_MODES).size).toBe(50);
    for (const m of MATCH_MODES) {
      const { bestOf, firstTo } = readMode(m);
      expect(`bo${bestOf}-ft${firstTo}`).toBe(m);
    }
  });
});
