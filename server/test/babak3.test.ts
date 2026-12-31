import { describe, expect, it } from "vitest";
import { GAMES } from "../src/games.js";
import { gridOf } from "../src/rempah-map.js";

function play(mode: string, n = 4, seed = 3) {
  let x = seed;
  const g = GAMES.jagat.create(
    ["a", "b", "c", "d", "e", "f"].slice(0, n),
    mode,
    0,
    () => (x = (x * 48271) % 2147483647) / 2147483647,
  ) as any;
  const old = [...g.map.island];
  for (let k = 0; k < 60000 && !g.winner && !(g.stage === 3); k++) {
    if (g.phase === "rest") g.wake();
    else g.bot(g.actors[0] ?? g.turn);
  }
  return { g, old };
}

describe("babak 3 mode beta", () => {
  it("memunculkan pulau baru di laut lepas dan membagikan misi rahasia", () => {
    const { g, old } = play("segara-120-learning");
    expect(g.risen).toHaveLength(3);
    const { cells } = gridOf(g.map.size);
    const fresh = g.map.island.flatMap((i: number, c: number) =>
      g.risen.includes(i) ? [c] : [],
    );
    expect(fresh.length).toBeGreaterThanOrEqual(12);
    for (const c of fresh) {
      expect(old[c]).toBe(-1);
      expect(g.fog.has(c)).toBe(false);
      for (const d of cells[c].near)
        expect(
          [-1, g.map.island[c]].includes(g.map.island[d]) ||
            g.map.island[d] < -1,
        ).toBe(true);
    }
    for (const mine of g.secrets) expect(mine).toHaveLength(2);
    const view = g.view("a");
    expect(view.jagat.secrets).toHaveLength(2);
    expect(view.jagat.risen).toEqual(g.risen);
  });
  it("tidak ada di mode biasa", () => {
    const { g, old } = play("segara-120");
    expect(g.map.island).toEqual(old);
    expect(g.view("a").jagat.secrets).toEqual([]);
  });
  it("misi yang selesai memberi 4 poin", () => {
    const { g } = play("segara-120-learning");
    const p = g.cur,
      before = g.open(p);
    g.secrets[p] = [{ id: "jalur", from: g.routeCount(p) - 12, done: false }];
    g.claim([]);
    expect(g.open(p)).toBe(before + 4);
  });
});
