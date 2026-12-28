import { describe, expect, it } from "vitest";
import type { PCard } from "../src/protocol.js";
import { Truf } from "../src/truf.js";
import { bidOf, gain, legal } from "../src/truf-rules.js";
import { seeded } from "./rng.js";

const card = (rank: number, suit: number) =>
  ({ id: `${rank}-${suit}`, rank, suit }) as PCard;
const ids = ["a", "b", "c", "d"];
/** Tangan tiap pemain ditentukan; tebakannya kartu pertama masing-masing */
const make = (hands: [number, number][][], rounds = 4) => {
  const g = new Truf(ids, rounds, 0, seeded(1));
  g.players.forEach((p, i) => (p.hand = hands[i].map((c) => card(...c))));
  return g;
};
const bidAll = (g: Truf) => {
  for (const p of g.players) g.act(p.id, { t: "bid", id: p.hand[0].id });
};
const run = (g: Truf) => (g.actors.length ? g.bot(g.actors[0]) : g.step());

describe("truf", () => {
  it("angka tebakan dan poin", () => {
    expect([14, 15, 7, 10, 11, 12, 13].map((r) => bidOf(card(r, 0)))).toEqual([
      1, 2, 7, 10, 0, 0, 0,
    ]);
    expect([gain(7, 7), gain(0, 0), gain(7, 9), gain(7, 4)]).toEqual([
      17, 10, -2, -3,
    ]);
  });
  it("tebakan rahasia sampai semua menebak, dan yang tertinggi menentukan truf dan jalan duluan", () => {
    const g = make([
      [
        [5, 0],
        [6, 0],
      ],
      [
        [4, 1],
        [7, 1],
      ],
      [
        [5, 2],
        [8, 2],
      ],
      [
        [3, 3],
        [9, 3],
      ],
    ]);
    expect(g.actors).toEqual(ids);
    g.act("a", { t: "bid", id: "5-0" });
    expect(g.actors).toEqual(["b", "c", "d"]);
    expect(g.view("b").players[0]).toMatchObject({
      ready: true,
      card: null,
      bid: null,
    });
    expect(JSON.stringify(g.view("b"))).not.toContain('"5-0"');
    expect(() => g.act("a", { t: "bid", id: "6-0" })).toThrow("sudah masuk");
    for (const p of g.players.slice(1))
      g.act(p.id, { t: "bid", id: p.hand[0].id });
    expect([g.phase, g.trump, g.view("a").targets]).toEqual([
      "reveal",
      2,
      [10, 7],
    ]); // seri angka 5: hati di atas wajik
    g.step();
    expect([g.phase, g.turn]).toEqual(["play", "c"]);
  });
  it("jumlah pas 13: penebak tertinggi harus naik atau turun", () => {
    const g = make([
      [
        [5, 0],
        [6, 0],
      ],
      [
        [4, 1],
        [7, 1],
      ],
      [
        [3, 2],
        [8, 2],
      ],
      [
        [14, 3],
        [9, 3],
      ],
    ]);
    bidAll(g);
    g.step();
    expect([g.phase, g.turn]).toEqual(["shift", "a"]);
    expect(() => g.act("a", { t: "shift", by: 5 })).toThrow();
    g.act("a", { t: "shift", by: -1 });
    expect([g.phase, g.turn, g.view("d").targets]).toEqual([
      "play",
      "a",
      [7, 5],
    ]);
  });
  it("wajib mengikuti lambang, truf memotong, dan truf tidak boleh membuka sebelum keluar", () => {
    const g = make([
      [
        [6, 0],
        [9, 1],
        [2, 0],
      ],
      [
        [4, 1],
        [14, 1],
        [3, 2],
      ],
      [
        [3, 2],
        [8, 0],
        [9, 2],
      ],
      [
        [4, 3],
        [13, 1],
        [9, 3],
      ],
    ]);
    bidAll(g);
    g.step();
    expect(g.view("a").playable).toEqual(["9-1"]);
    expect(() => g.act("a", { t: "play", id: "6-0" })).toThrow(
      "Truf belum boleh",
    );
    g.act("a", { t: "play", id: "9-1" });
    expect(() => g.act("b", { t: "play", id: "3-2" })).toThrow(
      "Harus keriting",
    );
    g.act("b", { t: "play", id: "14-1" });
    expect(
      g
        .act("c", { t: "play", id: "8-0" })
        .some((e) => e.t === "log" && e.text.includes("memotong")),
    ).toBe(true);
    g.act("d", { t: "play", id: "13-1" });
    expect([g.phase, g.view("a").top, g.actors]).toEqual(["trick", "c", []]);
    g.step();
    expect([g.turn, g.broken, g.view("a").took]).toEqual(["c", true, [1, 0]]);
    expect(legal([card(5, 0)], null, 0, false)).toHaveLength(1);
  });
  it("menolak pesan ngawur dan tidak membocorkan kartu lawan, termasuk saat main", () => {
    const g = new Truf(ids, 4, 0, seeded(4));
    for (const m of [
      null,
      {},
      { t: "bid" },
      { t: "bid", id: 3 },
      { t: "play", id: g.players[0].hand[0].id },
      { t: "bid", id: g.players[1].hand[0].id },
    ])
      expect(() => g.act("a", m)).toThrow();
    for (let k = 0; k < 60; k++) {
      const { players, trick, prev, ...rest } = g.view("a"),
        seen = JSON.stringify(rest);
      const open = new Set([
        ...players.map((p) => p.card?.id),
        ...trick.map((x) => x.card.id),
        ...prev.map((x) => x.card.id),
      ]);
      for (const p of g.players.slice(1))
        for (const c of p.hand) {
          expect(seen).not.toContain(`"${c.id}"`);
          if (!p.bid || p.bid.id !== c.id || g.phase === "bid")
            expect(open.has(c.id)).toBe(false);
        }
      run(g);
    }
  });
  it("bot selalu menyelesaikan permainan, 13 trik tiap ronde, dan tebakannya masuk akal", () => {
    let hits = 0,
      rounds = 0,
      off = 0,
      slow = 0;
    const totals: number[] = [],
      wins = [0, 0],
      ends: number[] = [];
    for (let s = 1; s <= 12; s++) {
      const g = new Truf(ids, 4, s, seeded(s));
      for (let k = 0; !g.winner; k++) {
        if (k > 3000) throw new Error("macet");
        const t = performance.now();
        if (k % 50 === 7 && g.actors.length) g.timeout(g.actors[0]);
        else run(g);
        slow = Math.max(slow, performance.now() - t);
      }
      expect(g.winners).toHaveLength(2);
      for (const h of g.history) {
        rounds++;
        expect(h.took[0] + h.took[1]).toBe(13);
        expect(h.targets[0] + h.targets[1]).not.toBe(13);
        totals.push(h.targets[0] + h.targets[1]);
        off +=
          Math.abs(h.targets[0] - h.took[0]) +
          Math.abs(h.targets[1] - h.took[1]);
        if (h.gains.some((x) => x > 0)) hits++;
      }
      wins[Number(g.winner!.slice(4))]++;
      ends.push(Math.max(...g.score));
    }
    console.log(
      "truf: ronde",
      rounds,
      "ada yang pas",
      (hits / rounds).toFixed(2),
      "rata2 meleset",
      (off / rounds / 2).toFixed(2),
      "jumlah tebakan",
      Math.min(...totals),
      "-",
      Math.max(...totals),
      (totals.reduce((a, b) => a + b) / rounds).toFixed(1),
      "menang",
      wins,
      "skor",
      ends.join(","),
      "terlama",
      slow.toFixed(0),
      "ms",
    );
    expect(hits / rounds).toBeGreaterThan(0.3);
    expect(slow).toBeLessThan(400);
  }, 60_000);
});
