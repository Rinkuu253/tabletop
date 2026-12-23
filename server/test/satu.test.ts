import { describe, expect, it } from "vitest";
import { apply, botAction, buildDeck, canPlay, newGame, RULES, topCard, type State } from "../src/satu.js";
import { RuleError } from "../src/game.js";
import type { Card, Color, Mode, Value } from "../src/protocol.js";

let n = 0;
const card = (color: Color | null, value: Value): Card => ({ id: `t${n++}`, color, value });
const filler = () => Array.from({ length: 30 }, () => card("telang", "9"));

function setup(mode: Mode, hands: Card[][], top: Card, extra: Partial<State> = {}): State {
  return {
    mode, players: hands.map((hand, i) => ({ id: `p${i}`, hand, called: false })), deck: filler(), discard: [top],
    color: top.color ?? "cabai", dir: 1, turn: 0, pending: 0, drawnId: null, catchable: null, winner: null, seq: 0, ...extra,
  };
}
const pad = () => [card("telang", "1"), card("telang", "2")];
const play = (s: State, p: number, c: Card, color?: Color, rng = () => 0) => apply(s, p, { t: "play", cardId: c.id, color }, rng).state;
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

describe("aturan dasar", () => {
  it("deck normal 108 kartu dengan id unik", () => {
    const d = buildDeck(RULES.normal);
    expect(d).toHaveLength(108);
    expect(new Set(d.map((c) => c.id)).size).toBe(108);
  });
  it("cocok lewat warna, nilai, atau wild", () => {
    const [a, b, w, x] = [card("cabai", "3"), card("pandan", "5"), card(null, "wild"), card("pandan", "3")];
    const s = setup("normal", [[a, b, w, x], pad()], card("cabai", "5"));
    expect([a, b, w, x].map((c) => canPlay(s, 0, c))).toEqual([true, true, true, false]);
  });
  it("menolak langkah di luar giliran, kartu orang lain, dan wild tanpa warna", () => {
    const w = card(null, "wild"); const other = card("cabai", "1");
    const s = setup("normal", [[w, ...pad()], [other, ...pad()]], card("cabai", "5"));
    expect(() => play(s, 1, other)).toThrow(RuleError);
    expect(() => play(s, 0, other)).toThrow(RuleError);
    expect(() => play(s, 0, w)).toThrow("Pilih warna dulu");
    expect(() => play(s, 0, w, "ungu" as Color)).toThrow("Pilih warna dulu");
  });
  it("tidak mengubah state lama", () => {
    const a = card("cabai", "3");
    const s = setup("normal", [[a, ...pad()], pad()], card("cabai", "5"));
    const before = structuredClone(s);
    play(s, 0, a);
    expect(s).toEqual(before);
  });
  it("+2 langsung kena dan melewati korban di mode normal", () => {
    const d = card("cabai", "draw2");
    const s = play(setup("normal", [[d, ...pad()], pad(), pad()], card("cabai", "5")), 0, d);
    expect(s.players[1].hand).toHaveLength(4);
    expect(s.turn).toBe(2);
  });
  it("reverse membalik arah; berdua berarti jalan lagi", () => {
    const r = card("cabai", "reverse");
    expect(play(setup("normal", [[r, ...pad()], pad(), pad()], card("cabai", "5")), 0, r).turn).toBe(2);
    expect(play(setup("normal", [[r, ...pad()], pad()], card("cabai", "5")), 0, r).turn).toBe(0);
  });
  it("kartu yang baru ditarik boleh dimainkan atau dilewati, kartu lain tidak", () => {
    const got = card("cabai", "7"); const old = card("cabai", "2");
    let s = setup("normal", [[old, ...pad()], pad()], card("cabai", "5"));
    s.deck.push(got);
    s = apply(s, 0, { t: "draw" }, () => 0).state;
    expect(s.drawnId).toBe(got.id);
    expect(() => play(s, 0, old)).toThrow(RuleError);
    expect(apply(s, 0, { t: "pass" }, () => 0).state.turn).toBe(1);
    expect(play(s, 0, got).turn).toBe(1);
  });
});

describe("SATU!", () => {
  const start = () => {
    const a = card("cabai", "3");
    return { a, s: setup("normal", [[a, card("telang", "4")], pad(), pad()], card("cabai", "5")) };
  };
  it("lupa bilang bisa ditangkap, +2 kartu", () => {
    const { a, s } = start();
    const t = apply(play(s, 0, a), 2, { t: "catch" }, () => 0).state;
    expect(t.players[0].hand).toHaveLength(3);
  });
  it("aman kalau bilang sebelum atau sesudah main", () => {
    const { a, s } = start();
    expect(play(apply(s, 0, { t: "call" }, () => 0).state, 0, a).catchable).toBeNull();
    const late = apply(play(s, 0, a), 0, { t: "call" }, () => 0).state;
    expect(() => apply(late, 1, { t: "catch" }, () => 0)).toThrow(RuleError);
  });
  it("kesempatan menangkap hilang setelah pemain berikutnya jalan", () => {
    const { a, s } = start();
    expect(apply(play(s, 0, a), 1, { t: "draw" }, () => 0).state.catchable).toBeNull();
  });
});

describe("mode", () => {
  it("reverse: hukuman dipantulkan ke pengirim", () => {
    const d = card("cabai", "draw2"); const r = card("cabai", "reverse");
    let s = setup("reverse", [[d, ...pad()], [r, ...pad()], pad()], card("cabai", "5"));
    s = play(play(s, 0, d), 1, r);
    expect([s.turn, s.pending]).toEqual([0, 2]);
    s = apply(s, 0, { t: "draw" }, () => 0).state;
    expect(s.players[0].hand).toHaveLength(4);
    expect([s.turn, s.pending]).toEqual([2, 0]);
  });
  it("attack: +2 dan +4 menumpuk, +2 tidak bisa menimpa +4", () => {
    const d = card("cabai", "draw2"); const w = card(null, "wild4"); const d2 = card("pandan", "draw2");
    let s = setup("attack", [[d, ...pad()], [w, ...pad()], [d2, ...pad()]], card("cabai", "5"));
    s = play(play(s, 0, d), 1, w, "pandan");
    expect(s.pending).toBe(6);
    expect(canPlay(s, 2, d2)).toBe(false);
    expect(apply(s, 2, { t: "draw" }, () => 0).state.players[2].hand).toHaveLength(9);
  });
  it("attack: mesin memberi jumlah acak lalu giliran pindah", () => {
    const s = setup("attack", [pad(), pad()], card("cabai", "5"));
    expect(apply(s, 0, { t: "draw" }, () => 0).state.players[0].hand).toHaveLength(2);
    const t = apply(s, 0, { t: "draw" }, () => 0.99).state;
    expect([t.players[0].hand.length, t.turn]).toEqual([7, 1]);
  });
});

describe("simulasi penuh dengan bot", () => {
  for (const mode of ["normal", "reverse", "attack"] as Mode[]) {
    it(`${mode}: 300 ronde selesai dan jumlah kartu selalu utuh`, () => {
      const total = buildDeck(RULES[mode]).length;
      for (let g = 0; g < 300; g++) {
        const rng = seeded(g * 7 + 1);
        const count = 2 + (g % 5);
        let s = newGame(Array.from({ length: count }, (_, i) => `p${i}`), mode, rng, g);
        let steps = 0;
        while (s.winner === null) {
          if (++steps > 5000) throw new Error(`macet: ronde ${g}`);
          s = apply(s, s.turn, botAction(s, s.turn, rng), rng).state;
          const all = [...s.deck, ...s.discard, ...s.players.flatMap((p) => p.hand)];
          if (new Set(all.map((c) => c.id)).size !== total || all.length !== total) throw new Error("kartu hilang/dobel");
        }
        expect(topCard(s)).toBeTruthy();
      }
    });
  }
});
