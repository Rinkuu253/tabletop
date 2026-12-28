import { describe, expect, it } from "vitest";
import { EmpatSatu } from "../src/empatsatu.js";
import { rank, tally } from "../src/empatsatu-rules.js";
import type { PCard } from "../src/protocol.js";
import { seeded } from "./rng.js";

const card = (rank: number, suit: number) =>
  ({ id: `${rank}-${suit}`, rank, suit }) as PCard;
const cards = (...xs: [number, number][]) => xs.map((x) => card(...x));
const make = (
  hands: [number, number][][],
  deck: [number, number][],
  rounds = 1,
) => {
  const g = new EmpatSatu(
    hands.map((_, i) => "abcd"[i]),
    rounds,
    0,
    seeded(1),
  );
  g.players.forEach((p, i) => (p.hand = cards(...hands[i])));
  g.deck = cards(...deck);
  return g;
};

describe("empat satu", () => {
  it("nilai: satu lambang dijumlahkan, lainnya dikurangkan", () => {
    expect(tally(cards([14, 3], [13, 3], [11, 3], [10, 3]))).toEqual({
      suit: 3,
      value: 41,
    });
    expect(tally(cards([13, 3], [3, 3], [9, 2], [8, 2]))).toEqual({
      suit: 2,
      value: 4,
    });
    expect(tally(cards([14, 1], [15, 0], [3, 0], [5, 0])).value).toBe(1);
  });
  it("nilai sama: kartu terkecil yang lebih besar menang", () => {
    expect(
      rank(
        cards([10, 0], [9, 0], [8, 0], [7, 0]),
        cards([14, 3], [10, 3], [11, 3], [3, 3]),
      ),
    ).toBeLessThan(0);
  });
  it("ambil, buang, dan hanya buangan pemain sebelumnya yang bisa diambil", () => {
    const g = make(
      [
        [
          [5, 0],
          [6, 1],
          [7, 2],
          [8, 3],
        ],
        [
          [4, 0],
          [4, 1],
          [4, 2],
          [4, 3],
        ],
        [
          [3, 0],
          [3, 1],
          [3, 2],
          [3, 3],
        ],
      ],
      [
        [9, 1],
        [9, 2],
        [9, 0],
      ],
    );
    expect(() => g.act("a", { t: "take" })).toThrow("Belum ada buangan");
    expect(() => g.act("a", { t: "close" })).toThrow("selambang");
    g.act("a", { t: "draw" });
    expect(g.view("a").freshId).toBe("9-0");
    expect(g.view("b").freshId).toBe(null);
    g.act("a", { t: "discard", id: "9-0" });
    expect(g.view("b").offer?.id).toBe("9-0");
    g.act("b", { t: "take" });
    expect(() => g.act("b", { t: "discard", id: "9-0" })).toThrow(
      "tidak boleh langsung",
    );
    g.act("b", { t: "discard", id: "4-1" });
    expect(g.view("c").offer?.id).toBe("4-1");
    expect(g.players[0].pile).toEqual([]);
  });
  it("menutup di awal giliran, semua kartu dibuka, yang tertinggi menang", () => {
    const g = make(
      [
        [
          [5, 0],
          [6, 0],
          [7, 0],
          [8, 0],
        ],
        [
          [14, 1],
          [10, 1],
          [9, 1],
          [5, 2],
        ],
      ],
      [[9, 2]],
    );
    expect(g.view("a").canClose).toBe(true);
    expect(g.view("b").result).toBe(null);
    g.act("a", { t: "close" });
    expect([g.winner, g.phase, g.result!.hands.map((h) => h.value)]).toEqual([
      "a",
      "show",
      [26, 25],
    ]);
  });
  it("41 pas langsung menang tanpa menunggu giliran berikutnya", () => {
    const g = make(
      [
        [
          [14, 0],
          [13, 0],
          [12, 0],
          [8, 0],
        ],
        [
          [14, 1],
          [10, 1],
          [9, 1],
          [4, 2],
        ],
      ],
      [
        [9, 2],
        [11, 0],
      ],
    );
    g.act("a", { t: "draw" });
    g.act("a", { t: "discard", id: "8-0" });
    expect([g.winner, g.result!.how, g.result!.hands[0].value]).toEqual([
      "a",
      "pas",
      41,
    ]);
  });
  it("tumpukan habis: boleh mengambil buangan atau membuka kartu", () => {
    const g = make(
      [
        [
          [5, 0],
          [6, 1],
          [7, 0],
          [8, 0],
        ],
        [
          [14, 1],
          [10, 1],
          [9, 1],
          [4, 2],
        ],
      ],
      [[15, 2]],
    );
    g.act("a", { t: "draw" });
    g.act("a", { t: "discard", id: "15-2" });
    expect(g.view("b")).toMatchObject({ empty: true });
    expect(() => g.act("b", { t: "draw" })).toThrow("habis");
    g.act("b", { t: "close" });
    expect([g.winner, g.result!.how]).toEqual(["b", "habis"]);
  });
  it("menolak pesan ngawur dan tidak membocorkan kartu lawan", () => {
    const g = new EmpatSatu(["a", "b", "c", "d"], 5, 0, seeded(3));
    for (const m of [
      null,
      {},
      { t: "discard", id: g.players[0].hand[0].id },
      { t: "play" },
    ])
      expect(() => g.act("a", m)).toThrow();
    for (let k = 0; k < 40 && g.phase !== "show"; k++) {
      const seen = JSON.stringify(g.view("a"));
      for (const p of g.players.slice(1))
        for (const c of p.hand) expect(seen).not.toContain(`"${c.id}"`);
      g.bot(g.turn);
    }
  });
  it("bot selalu menyelesaikan permainan dan lama rondenya wajar", () => {
    for (const n of [2, 3, 4]) {
      let laps = 0,
        rounds = 0,
        best = 0,
        moves = 0,
        dry = 0;
      const how: Record<string, number> = {};
      for (let s = 1; s <= 80; s++) {
        const g = new EmpatSatu(
          "abcd".slice(0, n).split(""),
          5,
          s,
          seeded(s * 7),
        );
        for (let k = 0; !g.winner; k++) {
          if (k > 4000) throw new Error("macet");
          if (g.actors.length) {
            g.bot(g.turn);
            moves++;
          } else g.step();
          expect(
            g.deck.length +
              g.players.reduce((a, p) => a + p.hand.length + p.pile.length, 0),
          ).toBe(52);
          if (g.phase === "show" && g.history.length > rounds % 5) {
            rounds++;
            best += g.result!.hands[0].value;
            how[g.result!.how] = (how[g.result!.how] ?? 0) + 1;
            if (g.result!.how === "habis") dry++;
            if (
              g.result!.how === "tutup" &&
              g.result!.hands[0].id === g.result!.by
            )
              how.tepat = (how.tepat ?? 0) + 1;
          }
        }
      }
      laps = moves / 2 / rounds / n;
      console.log(
        `empat satu ${n} orang: putaran per ronde`,
        laps.toFixed(1),
        "nilai pemenang",
        (best / rounds).toFixed(1),
        how,
      );
      expect(laps).toBeLessThan(14);
      expect(dry / rounds).toBeLessThan(0.2);
    }
  });
});
