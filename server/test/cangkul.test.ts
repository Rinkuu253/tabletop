import { describe, expect, it } from "vitest";
import { Cangkul } from "../src/cangkul.js";
import type { PCard } from "../src/protocol.js";
import { seeded } from "./rng.js";

const card = (rank: number, suit: number) =>
  ({ id: `${rank}-${suit}`, rank, suit }) as PCard;
const make = (
  hands: [number, number][][],
  deck: [number, number][],
  open: [number, number] | null,
) => {
  const g = new Cangkul(
    hands.map((_, i) => "abcde"[i]),
    0,
    seeded(1),
  );
  g.players.forEach((p, i) => (p.hand = hands[i].map((c) => card(...c))));
  g.deck = deck.map((c) => card(...c));
  g.trick = open ? [{ p: "", card: card(...open) }] : [];
  return g;
};

describe("cangkulan", () => {
  it("wajib mengikuti lambang", () => {
    const g = make(
      [
        [
          [5, 0],
          [9, 1],
        ],
        [
          [6, 0],
          [7, 0],
        ],
      ],
      [[8, 3]],
      [4, 0],
    );
    expect(() => g.act("a", { t: "play", id: "9-1" })).toThrow("Harus wajik");
    expect(() => g.act("a", { t: "draw" })).toThrow();
    expect(g.view("a").playable).toEqual(["5-0"]);
    expect(g.view("b")).toMatchObject({ must: null, playable: [] });
  });
  it("tidak punya: cangkul sampai dapat, lalu tetap harus main", () => {
    const g = make(
      [
        [
          [9, 1],
          [10, 1],
        ],
        [
          [6, 0],
          [7, 0],
        ],
      ],
      [
        [3, 0],
        [12, 0],
        [8, 3],
        [5, 2],
      ],
      [4, 0],
    );
    expect(() => g.act("a", { t: "play", id: "9-1" })).toThrow("cangkul");
    g.act("a", { t: "draw" });
    expect(g.players[0].hand.map((c) => c.id)).toEqual([
      "9-1",
      "10-1",
      "5-2",
      "8-3",
      "12-0",
    ]);
    expect(g.deck).toHaveLength(1);
    expect(g.turn).toBe("a");
    expect(g.must).toBe("play");
  });
  it("tertinggi memimpin putaran berikutnya; as di atas king, 2 paling rendah", () => {
    const g = make(
      [
        [
          [15, 0],
          [9, 1],
        ],
        [
          [14, 0],
          [7, 2],
        ],
        [
          [13, 0],
          [7, 3],
        ],
      ],
      [],
      [4, 0],
    );
    g.act("a", { t: "play", id: "15-0" });
    g.act("b", { t: "play", id: "14-0" });
    g.act("c", { t: "play", id: "13-0" });
    expect(g.actors).toEqual([]);
    expect(g.view("a").top).toBe("b");
    g.step();
    expect(g.turn).toBe("b");
    expect(g.suit).toBe(null);
  });
  it("tumpukan habis: ambil kartu di meja, pemain berikutnya membuka", () => {
    const g = make(
      [
        [
          [5, 0],
          [9, 1],
        ],
        [
          [6, 1],
          [7, 1],
        ],
        [
          [3, 0],
          [3, 1],
        ],
      ],
      [],
      [4, 0],
    );
    g.act("a", { t: "play", id: "5-0" });
    expect(g.must).toBe("take");
    g.act("b", { t: "take" });
    expect(g.players[1].hand).toHaveLength(4);
    expect(g.trick).toEqual([]);
    expect(g.turn).toBe("c");
  });
  it("habis duluan menang", () => {
    const g = make(
      [
        [[5, 0]],
        [
          [6, 0],
          [7, 0],
        ],
      ],
      [[8, 3]],
      [4, 0],
    );
    g.act("a", { t: "play", id: "5-0" });
    expect(g.winner).toBe("a");
    expect(g.actors).toEqual([]);
  });
  it("menolak pesan ngawur dan tidak membocorkan kartu lawan", () => {
    const g = new Cangkul(["a", "b", "c"], 0, seeded(2)),
      other = g.players[1].hand.map((c) => c.id);
    for (const m of [
      null,
      {},
      { t: "play" },
      { t: "play", id: 3 },
      { t: "play", id: other[0] },
    ])
      expect(() => g.act("a", m)).toThrow();
    const seen = JSON.stringify(g.view("a"));
    for (const id of other) expect(seen).not.toContain(`"${id}"`);
  });
  it("bot dan timeout selalu menyelesaikan ronde, jumlah kartu selalu 52", () => {
    let moves = 0,
      capped = 0;
    const LOOPS = 600;
    for (let s = 1; s <= LOOPS; s++) {
      const n = 2 + (s % 4),
        g = new Cangkul("abcde".slice(0, n).split(""), s, seeded(s)),
        out: PCard[] = [];
      let k = 0;
      for (; k < 2000 && !g.winner; k++) {
        if (!g.actors.length) out.push(...g.trick.map((x) => x.card));
        const ev = g.actors.length
          ? s % 3
            ? g.bot(g.turn)
            : g.timeout(g.turn)
          : g.step();
        if (ev.some((e) => e.t === "log" && e.text.includes("Terlalu lama")))
          capped++;
        expect(
          g.deck.length +
            g.trick.length +
            out.length +
            g.players.reduce((a, p) => a + p.hand.length, 0),
        ).toBe(52);
      }
      expect(g.winner).toBeTruthy();
      moves += k;
    }
    expect(moves / LOOPS).toBeLessThan(90);
    expect(capped / LOOPS).toBeLessThan(0.05);
  });
});
