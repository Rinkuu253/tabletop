// QiuQiu dan Ceme: nilai tangan, bayaran, dan chip tidak pernah bertambah atau hilang.
import { describe, expect, it } from "vitest";
import { Ceme, cemeValue } from "../src/ceme.js";
import { Qiuqiu } from "../src/qiuqiu.js";
import { qiuHand } from "../src/qiuqiu-rules.js";
import { seeded } from "./rng.js";

const tiles = (...ids: string[]) =>
  ids.map((id) => {
    const [a, b] = id.split("-").map(Number);
    return { id, a, b };
  });
const total = (chips: Record<string, number>) =>
  Object.values(chips).reduce((a, b) => a + b, 0);

describe("qiuqiu", () => {
  it("urutan nilai tangan", () => {
    const order = [
      tiles("4-5", "0-3", "2-6", "1-1"),
      tiles("0-1", "2-3", "4-4", "0-6"), // 6 dan 4
      tiles("1-2", "0-6", "3-5", "0-1"), // QiuQiu
      tiles("0-1", "0-2", "1-1", "0-3"), // murni kecil
      tiles("6-6", "5-6", "5-5", "4-6"), // murni besar
      tiles("1-1", "3-3", "4-4", "6-6"), // empat balak
    ].map((t) => qiuHand(t).score);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(qiuHand(tiles("1-2", "0-6", "3-5", "0-1")).name).toBe("QiuQiu!");
  });

  it("chip meja kekal, dengan modal hardcore yang beda-beda", () => {
    for (let s = 0; s < 100; s++) {
      const n = 2 + (s % 5),
        ids = "abcdef".slice(0, n).split(""),
        stacks = ids.map((_, i) => 200 + ((i * 5 + s) % 7) * 100),
        sum = stacks.reduce((a, b) => a + b, 0),
        g = new Qiuqiu(ids, 0, seeded(s), stacks);
      for (let i = 0; i < 2000 && !g.winner; i++) {
        if (g.actors.length) g.bot(g.turn, "sedang");
        else g.step();
      }
      expect(g.winner).not.toBeNull();
      expect(total(g.chips())).toBe(sum);
    }
  });
});

describe("ceme", () => {
  it("balak kembar di atas 9", () => {
    expect(cemeValue(tiles("1-1", "0-0"))).toBeGreaterThan(
      cemeValue(tiles("4-5", "0-0")),
    );
    expect(cemeValue(tiles("5-6", "2-4"))).toBe(7);
  });

  it("bandar bergantian, selalu sanggup bayar, chip kekal", () => {
    for (let s = 0; s < 200; s++) {
      const n = 2 + (s % 5),
        ids = "abcdef".slice(0, n).split(""),
        stacks = s % 2 ? ids.map((_, i) => 100 + i * 150) : undefined,
        g = new Ceme(ids, s % n, seeded(s), stacks),
        sum = total(g.chips()),
        dealers = new Set<number>();
      for (let i = 0; i < 2000 && !g.winner; i++) {
        dealers.add(g.dealer);
        if (g.actors.length) g.bot(g.actors[0]);
        else g.step();
        expect(g.players.every((p) => p.chips >= 0)).toBe(true);
      }
      expect(g.winner).not.toBeNull();
      if (g.handNo > 1) expect(dealers.size).toBeGreaterThan(1);
      expect(total(g.chips())).toBe(sum);
    }
  });

  it("orang yang pergi cuma dipasangkan taruhan paling kecil", () => {
    const g = new Ceme(["a", "b"], 0, seeded(1)),
      punter = g.actors[0];
    g.timeout(punter);
    expect(g.players.find((p) => p.id === punter)!.bet).toBe(5);
  });
});
