import { describe, expect, it } from "vitest";
import { Congklak, sow } from "../src/congklak.js";
import { deck52 } from "../src/capsa.js";
import type { Game } from "../src/game.js";
import { Gaple } from "../src/gaple.js";
import { Holdem, kindOf, strength } from "../src/holdem.js";
import { absolute, HOME, Ludo } from "../src/ludo.js";
import type { PCard, Suit } from "../src/protocol.js";
import { arrange, points, Remi } from "../src/remi.js";
import { Xox } from "../src/xox.js";
import { seeded } from "./rng.js";

const R: Record<string, number> = {
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
  "2": 15,
  T: 10,
};
const cs = (t: string): PCard[] =>
  t.split(" ").map((x) => {
    const rank = R[x[0]] ?? Number(x[0]),
      suit = "dchs".indexOf(x[1]) as Suit;
    return { id: `${rank}-${suit}`, rank, suit };
  });
const ids = (n: number) => ["a", "b", "c", "d", "e", "f"].slice(0, n);
/** Mainkan dengan bot sampai selesai; check dipanggil tiap langkah */
function play<G extends Game>(
  g: G,
  check: (g: G) => void = () => {},
  max = 5000,
) {
  let n = 0;
  while (!g.winner) {
    if (++n > max) throw new Error("macet");
    if (g.actors.length) g.bot(g.actors[0]);
    else g.step!();
    check(g);
  }
  return n;
}
const stats = (xs: number[]) =>
  (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1);

describe("gaple", () => {
  it("balak tertinggi membuka, batu diputar supaya nyambung", () => {
    const g = new Gaple(ids(4), seeded(2));
    expect(g.players[g.cur].hand.some((d) => d.id === "6-6")).toBe(true);
    const other = g.players[g.cur].hand.find((d) => d.id !== "6-6")!;
    expect(() => g.act(g.turn, { t: "play", id: other.id })).toThrow(
      "tertinggi",
    );
    expect(() =>
      g.act(g.turn === "a" ? "b" : "a", { t: "play", id: "6-6" }),
    ).toThrow("giliran");
  });
  it("300 ronde: sambungan selalu cocok dan pemenang benar", () => {
    let stuck = 0;
    for (let i = 0; i < 300; i++) {
      const g = new Gaple(ids(2 + (i % 3)), seeded(i));
      play(g, () => {
        for (let k = 1; k < g.chain.length; k++)
          if (g.chain[k - 1].b !== g.chain[k].a) throw new Error("putus");
      });
      const sum = (h: { a: number; b: number }[]) =>
        h.reduce((n, d) => n + d.a + d.b, 0);
      const win = g.players.find((p) => p.id === g.winner)!;
      expect(sum(win.hand)).toBe(
        Math.min(...g.players.map((p) => sum(p.hand))),
      );
      if (win.hand.length) stuck++;
    }
    console.log("gaple buntu", stuck, "/ 300");
  });
});

describe("remi", () => {
  it.each([
    ["3d 4d 5d 7c 7h 7s", 0],
    ["Ad 2d 3d", 0],
    ["Qs Ks As", 0],
    ["Ks As 2s", 23],
    ["7c 7h 7s 8s 9s", 14],
    ["7c 7h 7s 7d 8d 9d", 0],
    ["3d 4d 5d 6d 7d 6c 6h", 7],
    ["5d 5c Kh", 20],
  ])("%s sisa %i", (t, dead) => expect(arrange(cs(t)).dead).toBe(dead));
  it("A-2-3 ditampilkan berurutan", () =>
    expect(arrange(cs("3d Ad 2d")).melds[0].map((c) => c.id)).toEqual(
      cs("Ad 2d 3d").map((c) => c.id),
    ));
  it("tidak boleh langsung membuang kartu yang baru dipungut, dan tidak bisa tutup asal", () => {
    const g = new Remi(ids(2), 0, seeded(1));
    const top = g.pile[0].id;
    expect(() =>
      g.act("a", { t: "discard", id: g.players[0].hand[0].id }),
    ).toThrow("Ambil");
    g.act("a", { t: "take" });
    expect(() => g.act("a", { t: "discard", id: top })).toThrow("dipungut");
    expect(() =>
      g.act("a", { t: "close", id: g.players[0].hand[0].id }),
    ).toThrow("Belum bisa tutup");
  });
  it("200 ronde: 52 kartu utuh, tutup selalu sah", () => {
    let closed = 0;
    const len: number[] = [];
    for (let i = 0; i < 200; i++) {
      const g = new Remi(ids(2 + (i % 3)), i, seeded(i));
      len.push(
        play(g, () => {
          const all = [
            ...g.deck,
            ...g.pile,
            ...g.players.flatMap((p) => p.hand),
          ];
          if (new Set(all.map((c) => c.id)).size !== 52 || all.length !== 52)
            throw new Error("kartu hilang");
          if (
            !g.winner &&
            g.players[1].hand.some((c) =>
              JSON.stringify(g.view("a")).includes(`"${c.id}"`),
            )
          )
            throw new Error("bocor");
        }),
      );
      const win = g.players.find((p) => p.id === g.winner)!;
      expect(arrange(win.hand).dead).toBe(
        Math.min(...g.players.map((p) => arrange(p.hand).dead)),
      );
      if (!arrange(win.hand).dead) closed++;
    }
    console.log("remi ditutup", closed, "/ 200, langkah", stats(len));
    expect(closed).toBeGreaterThan(60);
    expect(points(cs("2d")[0])).toBe(2);
  });
});

describe("poker", () => {
  const k = (t: string) => kindOf(strength(cs(t)));
  it.each([
    ["As Ks Qs Js Ts 2d 3c", "Straight flush"],
    ["Ad 2d 3d 4d 5d Kc Kh", "Straight flush"],
    ["9d 9c 9h 9s Kd Kc 2h", "Four of a kind"],
    ["9d 9c 9h Ks Kd Kc 2h", "Full house"],
    ["2d 5d 9d Jd Kd Kc Kh", "Flush"],
    ["Ad 2c 3h 4s 5d Kc Kh", "Straight"],
    ["Td Jc Qh Ks Ad 2c 3c", "Straight"],
    ["Qd Kc Ah 2s 3d 7c 9c", "Kartu tinggi"],
    ["9d 9c 8h 8s 7d 7c 2h", "Dua pair"],
  ])("%s = %s", (t, n) => expect(k(t)).toBe(n));
  it("kicker dan perbandingan", () => {
    const beat = (a: string, b: string) => strength(cs(a)) - strength(cs(b));
    expect(beat("Ad Ac Kh 7s 5d", "Ah As Qh 7c 5c")).toBeGreaterThan(0);
    expect(beat("2d 3c 4h 5s 6d", "Ad 2c 3h 4s 5d")).toBeGreaterThan(0);
    expect(beat("9d 9c 8h 8s 7d 7c Ah", "9h 9s 8d 8c Ad 3c 4c")).toBe(0);
    expect(beat("Ad Kd 9d 5d 3d", "Ac Kc 9c 5c 2c")).toBeGreaterThan(0);
  });
  it("7 kartu = terbaik dari 21 kombinasi 5 kartu", () => {
    const rng = seeded(4),
      deck = deck52();
    for (let n = 0; n < 1500; n++) {
      const c = [...deck].sort(() => rng() - 0.5).slice(0, 7);
      let best = 0;
      for (let i = 0; i < 7; i++)
        for (let j = i + 1; j < 7; j++)
          best = Math.max(
            best,
            strength(c.filter((_, x) => x !== i && x !== j)),
          );
      expect(strength(c)).toBe(best);
    }
  });
  it("side pot: all-in kecil hanya menang sesuai taruhannya", () => {
    const g = new Holdem(ids(3), 0, seeded(1));
    const chips = [100, 500, 1000];
    g.players.forEach((p, i) =>
      Object.assign(p, {
        chips: 0,
        put: chips[i],
        bet: chips[i],
        folded: false,
        cards: cs(["As Ad", "Ks Kd", "Qs Qd"][i]),
      }),
    );
    g.board = cs("2c 7h 9s Jc 3d");
    (g as any).finish();
    expect(g.players.map((p) => p.chips)).toEqual([300, 800, 500]);
  });
  it("big blind boleh bicara lagi, raise dibatasi", () => {
    const g = new Holdem(ids(2), 0, seeded(3));
    const first = g.turn,
      other = first === "a" ? "b" : "a";
    expect(g.view(first).call).toBe(10);
    expect(() => g.act(first, { t: "raise", to: 30 })).toThrow("tidak valid");
    expect(() => g.act(first, { t: "raise", to: 99999 })).toThrow(
      "tidak valid",
    );
    g.act(first, { t: "call" });
    expect(g.turn).toBe(other);
    g.act(other, { t: "call" });
    g.step();
    expect(g.board).toHaveLength(3);
    expect(g.view(first).players.find((p) => p.id === other)!.cards).toEqual(
      [],
    );
  });
  it("120 ronde: jumlah chip tetap", () => {
    const len: number[] = [];
    let shown = 0;
    for (let i = 0; i < 120; i++) {
      const n = 2 + (i % 5),
        g = new Holdem(ids(n), i, seeded(i));
      len.push(
        play(g, () => {
          const sum = g.players.reduce(
            (x, p) => x + p.chips + (g.phase === "show" ? 0 : p.put),
            0,
          );
          if (
            sum !== n * 1000 ||
            g.players.some((p) => p.chips < 0 || !Number.isInteger(p.chips))
          )
            throw new Error("chip bocor " + sum);
          if (g.phase === "show" && g.board.length === 5) shown++;
        }),
      );
    }
    console.log("poker langkah", stats(len), "sampai river", shown);
  }, 60_000);
});

describe("ludo", () => {
  const dice =
    (...d: number[]) =>
    () =>
      (d.shift()! - 0.5) / 6;
  it("pilihan tunggal jalan sendiri, 6 dapat giliran lagi, makan mengembalikan pion", () => {
    const g = new Ludo(ids(2), 2, 0, dice(3, 5, 6));
    g.act("a", { t: "roll" });
    expect([g.players[0].pawns, g.turn]).toEqual([[3, -1], "b"]);
    g.players[1].pawns = [absolute(0, 3) + 26 - 5, -1]; // 5 petak di belakang pion a
    g.act("b", { t: "roll" });
    expect([g.players[0].pawns, g.players[1].pawns[0], g.turn]).toEqual([
      [-1, -1],
      29,
      "b",
    ]);
    g.act("b", { t: "roll" });
    expect([g.phase, g.view("b").movable, g.view("a").movable]).toEqual([
      "move",
      [0, 1],
      [],
    ]);
    expect(() => g.act("b", { t: "move", pawn: 5 })).toThrow("tidak bisa");
    g.act("b", { t: "move", pawn: 1 });
    expect([g.players[1].pawns, g.turn]).toEqual([[29, 0], "b"]);
  });
  it("finis harus pas, dan tiga kali 6 hangus", () => {
    const g = new Ludo(ids(2), 2, 0, dice(3, 6, 6, 6));
    g.players[0].pawns = [HOME - 2, HOME];
    g.act("a", { t: "roll" });
    expect([g.players[0].pawns[0], g.turn]).toEqual([HOME - 2, "b"]);
    g.act("b", { t: "roll" });
    g.act("b", { t: "move", pawn: 0 });
    g.act("b", { t: "roll" });
    g.act("b", { t: "move", pawn: 0 });
    g.act("b", { t: "roll" });
    expect([g.players[1].pawns, g.turn]).toEqual([[12, -1], "a"]);
  });
  it("simulasi", () => {
    for (const [pawns, name] of [
      [2, "cepat"],
      [4, "normal"],
    ] as const) {
      const len: number[] = [];
      for (let i = 0; i < 150; i++) {
        const g = new Ludo(ids(2 + (i % 3)), pawns, i, seeded(i));
        len.push(
          play(g, () => {
            if (g.players.some((p) => p.pawns.some((x) => x < -1 || x > HOME)))
              throw new Error("posisi");
          }),
        );
      }
      console.log("ludo", name, "langkah", stats(len));
    }
  });
});

describe("congklak", () => {
  const start: number[] = Array.from({ length: 16 }, (_, i) =>
    i % 8 === 7 ? 0 : 7,
  );
  it("biji selalu 98 dan lumbung lawan dilewati", () => {
    for (let i = 0; i < 7; i++) {
      const r = sow(start, 0, i);
      expect(r.pits.reduce((a, b) => a + b)).toBe(98);
      expect(r.pits[15]).toBe(0);
      const replay = [...start];
      for (const [k, n] of r.steps) replay[k] = n;
      expect(replay).toEqual(r.pits);
    }
  });
  it("berhenti di lumbung jalan lagi; di lubang kosong sendiri nembak", () => {
    const b = new Array(16).fill(0);
    b[5] = 2;
    b[1] = 1;
    b[12] = 4;
    b[9] = 1;
    expect(sow(b, 0, 5).end).toBe("again");
    const r = sow(b, 0, 1);
    expect([r.end, r.got, r.pits[7], r.pits[12], r.pits[2]]).toEqual([
      "shoot",
      5,
      5,
      0,
      0,
    ]);
  });
  it("200 ronde", () => {
    const len: number[] = [];
    let first = 0;
    for (let i = 0; i < 200; i++) {
      const g = new Congklak(ids(2), i, seeded(i));
      len.push(
        play(g, () => {
          if (g.pits.reduce((a, b) => a + b) !== 98)
            throw new Error("biji hilang");
        }),
      );
      if (g.winner === "ab"[i % 2]) first++;
    }
    console.log(
      "congklak langkah",
      stats(len),
      "yang jalan duluan menang",
      first,
      "/ 200",
    );
    expect(first).toBeGreaterThan(70);
    expect(first).toBeLessThan(130);
  }, 60_000);
});

describe("xox", () => {
  const go = (g: Xox, cells: string) =>
    cells
      .split(" ")
      .forEach((c) => g.act(g.turn, { t: "put", x: +c[0], y: +c[1] }));
  it("tanda ke-4 menghapus yang paling lama, dan yang lama tidak dihitung menang", () => {
    const g = new Xox(ids(2), "hilang", 0, seeded(1));
    go(g, "00 01 10 11 22 02"); // a: 00 10 22, b: 01 11 02
    expect(g.view().fading).toEqual([0, 0]);
    expect(() => g.act("a", { t: "put", x: 0, y: 0 })).toThrow("terisi");
    g.act("a", { t: "put", x: 2, y: 0 }); // 00 hilang, jadi 10 20 22 bukan garis
    expect([g.phase, g.moves.length]).toEqual(["play", 6]);
  });
  it("menang 3 poin", () => {
    const g = new Xox(ids(2), "hilang", 0, seeded(1));
    go(g, "00 01 10 11 20");
    expect([g.phase, g.score, g.line.length]).toEqual(["show", [1, 0], 3]);
    g.step();
    expect([g.turn, g.moves.length]).toEqual(["b", 0]);
  });
  it("normal: tidak ada yang hilang, papan penuh diulang, dan berhenti setelah 9 papan", () => {
    const g = new Xox(ids(2), "normal", 0, seeded(1));
    go(g, "00 11 20 10 12 02 01 21"); // sudah 4 tanda per orang
    expect([g.moves.length, g.view().fading, g.phase]).toEqual([
      8,
      null,
      "play",
    ]);
    go(g, "22"); // kotak terakhir, tanpa garis
    expect([g.phase, g.score]).toEqual(["show", [0, 0]]);
    g.step();
    expect([g.moves.length, g.board]).toEqual([0, 2]);
    g.board = 9;
    g.score = [1, 0];
    go(g, "00 11 20 10 12 02 01 21 22");
    expect(g.winner).toBe("a");
  });
  it("papan luas tumbuh, 5 berjajar menang", () => {
    const g = new Xox(ids(2), "luas", 0, seeded(1));
    expect(() => g.act("a", { t: "put", x: 9, y: 0 })).toThrow("Di luar");
    g.act("a", { t: "put", x: 4, y: 0 });
    expect(g.bounds().x1).toBe(7);
    for (const m of [
      [0, 1],
      [3, 0],
      [1, 1],
      [2, 0],
      [2, 1],
      [1, 0],
      [3, 1],
    ])
      g.act(g.turn, { t: "put", x: m[0], y: m[1] });
    g.act("a", { t: "put", x: 0, y: 0 });
    expect(g.winner).toBe("a");
  });
  it("bot menutup ancaman dan simulasi selesai", () => {
    for (const mode of ["normal", "hilang", "luas"] as const) {
      const len: number[] = [],
        w: Record<string, number> = {};
      const t0 = Date.now();
      for (let i = 0; i < 40; i++) {
        const g = new Xox(ids(2), mode, i, seeded(i));
        len.push(play(g));
        w[g.winner!] = (w[g.winner!] ?? 0) + 1;
      }
      console.log(
        "xox",
        mode,
        "langkah",
        stats(len),
        w,
        "ms/langkah",
        ((Date.now() - t0) / len.reduce((a, b) => a + b)).toFixed(2),
      );
    }
  }, 60_000);
});
