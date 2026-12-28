import { describe, expect, it } from "vitest";
import { Duel } from "../src/duel.js";
import {
  CARDS,
  clash,
  DECK,
  deckProblem,
  HAND_MAX,
  PRESETS,
  SCHOOLS,
  type Fighter,
} from "../src/duel-cards.js";
import { seeded } from "./rng.js";

const man = (x: Partial<Fighter> = {}): Fighter => ({
  school: 3,
  hp: 30,
  max: 32,
  energy: 8,
  poison: 0,
  focus: 0,
  chain: false,
  ...x,
});
const card = (name: string) => CARDS.find((c) => c.name === name)!;

describe("adu jurus", () => {
  it("serang memotong siasat, siasat menembus tangkis, tangkis menahan serang", () => {
    let f: [Fighter, Fighter] = [man(), man()],
      [a, b] = clash(f, [card("Tendangan Terbang"), card("Meditasi")]);
    expect([f[1].hp, b.worked, b.heal]).toEqual([23, false, 0]);
    f = [man(), man()];
    [a, b] = clash(f, [card("Pasir di Mata"), card("Benteng Diri")]);
    expect([f[1].hp, a.worked, b.worked, b.heal]).toEqual([26, true, false, 0]);
    f = [man(), man()];
    [a, b] = clash(f, [card("Tendangan Terbang"), card("Tangkisan Silang")]);
    expect([f[0].hp, f[1].hp, b.blocked]).toEqual([27, 27, 4]);
  });
  it("racun menggigit mulai babak berikutnya lalu berkurang", () => {
    const f: [Fighter, Fighter] = [man({ school: 2 }), man()];
    clash(f, [card("Bisa Pekat"), null]);
    expect([f[1].hp, f[1].poison]).toEqual([30, 5]); // 4 dari kartunya, 1 dari perguruan Welang
    clash(f, [null, null]);
    expect([f[1].hp, f[1].poison]).toEqual([25, 4]);
  });
  it("dek yang tidak sah ditolak", () => {
    expect(PRESETS.map((p, i) => deckProblem(i, p))).toEqual(["", "", "", ""]);
    expect(deckProblem(0, PRESETS[1])).not.toBe("");
    expect(deckProblem(0, Array(DECK).fill(0))).not.toBe("");
    expect(deckProblem(9, PRESETS[0])).not.toBe("");
    expect(deckProblem(0, "x")).not.toBe("");
  });
});

describe("duel pendekar", () => {
  const ready = (seed: number) => {
    const g = new Duel(["a", "b"], "normal", seeded(seed));
    g.act("a", { t: "deck", school: 0, cards: PRESETS[0] });
    g.act("b", { t: "deck", school: 1, cards: PRESETS[1] });
    return g;
  };
  it("pilihan dan tangan lawan tidak terkirim sebelum dibuka", () => {
    const g = ready(1);
    g.act("a", { t: "rest" });
    expect(g.view("b")).toMatchObject({
      pick: null,
      players: [{ ready: true }, { ready: false }],
    });
    expect(g.actors).toEqual(["b"]);
    expect(() => g.act("a", { t: "rest" })).toThrow("dikunci");
    expect(() => g.act("b", { t: "play", card: 39 })).toThrow("tanganmu");
  });
  it("tiap perguruan bisa menyelesaikan duel, dan kartunya tidak hilang", () => {
    for (let s = 0; s < 80; s++) {
      const g = new Duel(["a", "b"], s % 2 ? "kilat" : "normal", seeded(s));
      for (const [i, id] of ["a", "b"].entries()) {
        const k = (s + i * (s >> 2)) % SCHOOLS.length;
        g.act(id, { t: "deck", school: k, cards: PRESETS[k] });
      }
      for (let n = 0; !g.winner; n++) {
        expect(n).toBeLessThan(100);
        const id = g.actors[0];
        s % 7
          ? g.bot(id, (["mudah", "sedang", "sulit"] as const)[n % 3])
          : g.timeout(id);
        for (const p of g.players) {
          expect(p.hand.length).toBeLessThanOrEqual(HAND_MAX);
          expect(p.hand.length + p.deck.length + p.used.length).toBe(DECK);
          expect(p.hp).toBeLessThanOrEqual(p.max);
        }
      }
    }
  });
});
