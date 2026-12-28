import { expect, it } from "vitest";
import { Blackjack, total } from "../src/blackjack.js";
import type { PCard } from "../src/protocol.js";
import { seeded } from "./rng.js";

const R: Record<string, number> = { J: 11, Q: 12, K: 13, A: 14, "2": 15 };
const cs = (t: string): PCard[] =>
  t
    .split(" ")
    .map((x, i) => ({ id: `${x}${i}`, rank: R[x] ?? Number(x), suit: 0 }));

/** Kartu dibagi sesuai urutan: tangan tiap pemain (2 kartu), bandar 2 kartu, lalu sisanya. */
function rig(order: string, ids = ["a"]) {
  const g = new Blackjack(ids, seeded(1));
  (g as any).shoe = [
    ...cs(Array(100).fill("5").join(" ")),
    ...cs(order).reverse(),
  ];
  return g;
}
const finish = (g: Blackjack) => {
  while (g.phase === "dealer") g.step();
};

it.each([
  ["A K", 21, true],
  ["A A 9", 21, true],
  ["A 9 5", 15, false],
  ["K Q 2", 22, false],
  ["2 3", 5, false],
])("%s = %i", (t, n, soft) => expect(total(cs(t))).toEqual({ n, soft }));

it("blackjack dibayar 3:2", () => {
  const g = rig("A K 9 8");
  g.act("a", { t: "bet", n: 100 });
  finish(g);
  expect(g.players[0].chips).toBe(1150);
});
it("bandar blackjack mengalahkan 21 biasa dan seri dengan blackjack", () => {
  const g = rig("K 9 A Q A K", ["a", "b"]);
  g.act("a", { t: "bet", n: 100 });
  expect(g.actors).toEqual(["b"]);
  g.act("b", { t: "bet", n: 100 });
  finish(g);
  expect(g.players.map((p) => p.chips)).toEqual([900, 1000]);
});
it("double menggandakan taruhan, satu kartu saja", () => {
  const g = rig("6 5 K 7 K");
  g.act("a", { t: "bet", n: 100 });
  g.act("a", { t: "double" });
  finish(g);
  expect(g.players[0].chips).toBe(1200);
});
it("split jadi dua tangan dengan taruhan sama", () => {
  const g = rig("8 8 K 7 K 3 9");
  g.act("a", { t: "bet", n: 100 });
  g.act("a", { t: "split" }); // 8+K dan 8+3
  expect(g.players[0].hands.map((h) => h.cards.length)).toEqual([2, 2]);
  g.act("a", { t: "stand" });
  g.act("a", { t: "hit" }); // 8+3+9 = 20
  g.act("a", { t: "stand" });
  finish(g);
  expect(g.players[0].chips).toBe(1200);
});
it("kartu tertutup bandar tidak bocor, dan taruhan aneh ditolak", () => {
  const g = rig("9 8 K 7");
  for (const n of [0, -10, 15, 510, 1.5, NaN, "100"])
    expect(() => g.act("a", { t: "bet", n })).toThrow("tidak valid");
  g.act("a", { t: "bet", n: 10 });
  expect(g.view("a").dealer).toHaveLength(1);
  expect(g.view("a").dealerTotal).toBe(10);
});
it("300 ronde bot: chip tidak pernah negatif, kerugian wajar", () => {
  let sum = 0;
  for (let i = 0; i < 300; i++) {
    const g = new Blackjack(["a", "b", "c"].slice(0, 1 + (i % 3)), seeded(i));
    for (let k = 0; !g.winner; k++) {
      if (k > 2000) throw new Error("macet");
      if (g.actors.length) g.bot(g.actors[0]);
      else g.step();
      if (g.players.some((p) => p.chips < 0)) throw new Error("negatif");
    }
    sum += g.players[0].chips;
  }
  expect(sum / 300).toBeGreaterThan(900);
  expect(sum / 300).toBeLessThan(1080);
});
