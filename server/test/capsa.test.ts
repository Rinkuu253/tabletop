import { describe, expect, it } from "vitest";
import {
  applyCapsa,
  capsaBot,
  capsaTimeout,
  deck52,
  newCapsa,
  type CapsaState,
} from "../src/capsa.js";
import { beats, evaluate, legalPlays } from "../src/combo.js";
import type { PCard, Suit } from "../src/protocol.js";

const R: Record<string, number> = { J: 11, Q: 12, K: 13, A: 14, "2": 15 };
/** "3d 4c 10h As": d wajik, c keriting, h hati, s sekop */
const cs = (t: string): PCard[] =>
  t.split(" ").map((x) => {
    const rank = R[x.slice(0, -1)] ?? Number(x.slice(0, -1)),
      suit = "dchs".indexOf(x.at(-1)!) as Suit;
    return { id: `${rank}-${suit}`, rank, suit };
  });
const ev = (t: string) => evaluate(cs(t));
const wins = (a: string, b: string) => beats(ev(a)!, ev(b)!);
const seeded = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
const ids = (t: string) => cs(t).map((c) => c.id);
const table = (hands: string[], x: Partial<CapsaState> = {}): CapsaState => ({
  players: hands.map((h, i) => ({ id: `p${i}`, hand: cs(h) })),
  turn: 0,
  current: null,
  last: null,
  passed: [],
  must: null,
  winner: null,
  done: [],
  seen: [],
  seq: 0,
  ...x,
});

describe("kombinasi", () => {
  it.each([
    ["5d", "single"],
    ["5d 5s", "pair"],
    ["5d 5s 5h", "triple"],
    ["3d 4c 5h 6s 7d", "straight"],
    ["10d Jc Qh Ks Ad", "straight"],
    ["3h 5h 9h Jh 2h", "flush"],
    ["9d 9c 9h 4s 4d", "fullhouse"],
    ["4s 4d 9d 9c 9h", "fullhouse"],
    ["8d 8c 8h 8s 3d", "four"],
    ["3d 8d 8c 8h 8s", "four"],
    ["5s 6s 7s 8s 9s", "straightflush"],
  ])("%s = %s", (t, type) => expect(ev(t)?.type).toBe(type));
  it.each([
    "5d 6s",
    "5d 5s 6h",
    "5d 5s 5h 5c",
    "Jd Qc Kh As 2d",
    "3d 4c 5h 6s 8d",
    "3d 3c 4h 4s 5d",
  ])("%s bukan kombinasi", (t) => expect(ev(t)).toBeNull());
  it("urutan kekuatan", () => {
    expect(wins("2d", "As")).toBe(true);
    expect(wins("5s", "5h")).toBe(true);
    expect(wins("7d 7s", "7c 7h")).toBe(true);
    expect(wins("3h 5h 9h Jh 2h", "10d Jc Qh Ks Ad")).toBe(true);
    expect(wins("3d 3c 3h 4s 4d", "3h 5h 9h Jh 2h")).toBe(true);
    expect(wins("3d 3c 3h 3s 4d", "2d 2c 2h As Ad")).toBe(true);
    expect(wins("3s 4s 5s 6s 7s", "2d 2c 2h 2s 4d")).toBe(true);
    expect(wins("3d 4c 5h 6s 7s", "3c 4d 5s 6h 7h")).toBe(true);
    expect(wins("5d 5s", "4d")).toBe(false);
  });
});

describe("jalannya ronde", () => {
  it("ronde pertama: semua 3 dibuang, pemegang 3 tertinggi membuka bebas", () => {
    for (let seed = 1; seed < 20; seed++) {
      const s = newCapsa(["a", "b", "c", "d"], seeded(seed));
      expect(s.players.flatMap((p) => p.hand).some((c) => c.rank === 3)).toBe(
        false,
      );
      expect(s.thrown!.flatMap((t) => t.cards)).toHaveLength(4);
      expect(s.thrown!.find((t) => t.p === s.turn)!.cards.at(-1)!.id).toBe(
        "3-3",
      );
      expect(s.must).toBeNull();
      expect(() => applyCapsa(s, s.turn, { t: "pass" })).toThrow("harus main");
    }
  });
  it("yang sudah lewat dilompati, dan semua lewat membebaskan meja", () => {
    let s = table(["5d 9d Kd", "6d 7d Ad", "8d 10d Jd"]);
    s = applyCapsa(s, 0, { t: "play", cards: ids("5d") }).state;
    s = applyCapsa(s, 1, { t: "pass" }).state;
    s = applyCapsa(s, 2, { t: "play", cards: ids("8d") }).state;
    s = applyCapsa(s, 0, { t: "play", cards: ids("9d") }).state;
    expect(s.turn).toBe(2);
    const r = applyCapsa(s, 2, { t: "pass" });
    expect([r.state.turn, r.state.current, r.state.passed]).toEqual([
      0,
      null,
      [],
    ]);
    expect(r.events.at(-1)).toEqual({ t: "lead", p: "p0" });
  });
  it("menolak jumlah beda, kurang tinggi, kartu dobel, dan kartu orang lain", () => {
    const s = applyCapsa(table(["5d 9d", "4d 6d 6c 7d"]), 0, {
      t: "play",
      cards: ids("5d"),
    }).state;
    const go = (cards: string[]) => () =>
      applyCapsa(s, 1, { t: "play", cards });
    expect(go(ids("6d 6c"))).toThrow("Harus 1");
    expect(go(ids("4d"))).toThrow("Kurang tinggi");
    expect(go(["6-0", "6-0"])).toThrow("tidak ada");
    expect(go(ids("9d"))).toThrow("tidak ada");
    expect(go([])).toThrow("tidak ada");
  });
  it("kartu habis berarti menang", () => {
    expect(
      applyCapsa(table(["5d 5s", "4d"]), 0, { t: "play", cards: ids("5d 5s") })
        .state.winner,
    ).toBe(0);
  });
});

it("400 ronde bot selesai, dan bot jauh lebih baik dari main asal", () => {
  let botWins = 0;
  for (let g = 0; g < 400; g++) {
    const rng = seeded(g + 1),
      n = 2 + (g % 3);
    let s = newCapsa(["a", "b", "c", "d"].slice(0, n), rng);
    const all = s.players.flatMap((p) => p.hand.map((c) => c.id)).sort();
    const seen: string[] = [];
    for (let k = 0; s.winner === null; k++) {
      if (k > 400) throw new Error("macet");
      const p = s.turn;
      let a = p === g % n ? capsaBot(s, p) : null;
      if (!a) {
        const o = legalPlays(s.players[p].hand, s.current, s.must);
        a = o.length
          ? {
              t: "play",
              cards: o[Math.floor(rng() * o.length)].cards.map((c) => c.id),
            }
          : capsaTimeout(s);
      }
      if (a.t === "play") seen.push(...a.cards);
      s = applyCapsa(s, p, a).state;
    }
    expect(
      [...seen, ...s.players.flatMap((p) => p.hand.map((c) => c.id))].sort(),
    ).toEqual(all);
    if (s.winner === g % n) botWins++;
  }
  console.log("menang bot:", botWins / 400, "(acak ≈ 0.36)");
  expect(botWins / 400).toBeGreaterThan(0.5);
  expect(new Set(deck52().map((c) => c.id)).size).toBe(52);
}, 60_000);

describe("sampai semua peringkat ketahuan", () => {
  it("yang habis dilewati, dan meja milik juara dibuka orang sebelahnya", () => {
    let s = table(["5d", "4d 9d", "3d 6d"]);
    s = applyCapsa(s, 0, { t: "play", cards: ids("5d") }).state;
    expect(s.winner).toBeNull();
    expect(s.done).toEqual([0]);
    expect(s.turn).toBe(1);
    s = applyCapsa(s, 1, { t: "pass" }).state;
    s = applyCapsa(s, 2, { t: "pass" }).state;
    expect(s.current).toBeNull();
    expect(s.turn).toBe(1);
    s = applyCapsa(s, 1, { t: "play", cards: ids("4d") }).state;
    expect(s.turn).toBe(2);
    s = applyCapsa(s, 2, { t: "play", cards: ids("6d") }).state;
    expect(s.turn).toBe(1);
    s = applyCapsa(s, 1, { t: "play", cards: ids("9d") }).state;
    expect(s.winner).toBe(0);
    expect(s.done).toEqual([0, 1, 2]);
  });
  it("bot selalu menamatkan ronde dengan urutan lengkap", () => {
    for (let seed = 1; seed < 40; seed++) {
      const rng = seeded(seed);
      let s = newCapsa(["a", "b", "c", "d"].slice(0, 2 + (seed % 3)), rng);
      for (let n = 0; s.winner === null; n++) {
        expect(n).toBeLessThan(500);
        s = applyCapsa(s, s.turn, capsaBot(s, s.turn, "sedang", rng)).state;
      }
      expect([...s.done].sort()).toEqual(s.players.map((_, i) => i));
      expect(s.players.filter((p) => p.hand.length)).toHaveLength(1);
    }
  });
});

it("juara ronde lalu membuka dengan bebas", () => {
  const s = newCapsa(["a", "b", "c", "d"], seeded(5), 2);
  expect(s.turn).toBe(2);
  expect(s.thrown).toEqual([]);
  expect(s.players[0].hand).toHaveLength(13);
});
