import { describe, expect, it } from "vitest";
import { levelsOf } from "../src/bots.js";
import type { IsengId } from "../src/protocol.js";
import { END } from "../src/ular.js";
import {
  DROP,
  GIFTS,
  HOLD,
  ISENG,
  START,
  trapSpots,
  UlarKartu,
} from "../src/ular-kartu.js";
import { duel } from "./duel.js";
import { seeded } from "./rng.js";

type Table = Omit<UlarKartu, never> & { held: any };
/** Papan kecil yang dikenal, kartu dan letak pion ditentukan */
const game = (
  hand: IsengId[],
  pos: number[],
  jumps = [
    { from: 30, to: 50 },
    { from: 45, to: 12 },
  ],
  roll = 1,
): Table => {
  const g = new UlarKartu(
    pos.map((_, i) => "abcdef"[i]),
    0,
    seeded(1),
    jumps,
  ) as any;
  g.held.a.hand = [...hand];
  g.gifts.length = 0;
  g.rng = () => (roll - 0.5) / 6;
  pos.forEach((n, i) => (g.players[i].pos = n));
  return g;
};
const where = (g: Table) => g.players.map((p) => p.pos);
const play = (g: Table, card: string, more = {}) =>
  g.act("a", { t: "iseng", card, ...more });
const roll = (g: Table) => g.act(g.turn, { t: "roll" });

describe("kartu iseng", () => {
  it("mulai dengan tiga kartu, kado tersebar, dan tidak menumpuk ular atau tangga", () => {
    for (let s = 1; s < 60; s++) {
      const g = new UlarKartu(["a", "b", "c"], 0, seeded(s)),
        v = g.view("a").iseng!,
        used = g.jumps.flatMap((j) => [j.from, j.to]);
      expect(v.hand.length).toBe(START);
      expect(v.gifts.length).toBeGreaterThanOrEqual(GIFTS - 1);
      expect(v.gifts.some((n) => used.includes(n) || n >= END)).toBe(false);
    }
  });
  it("isi tangan orang lain tidak pernah dikirim", () => {
    const g = game(["tukar", "kebal"], [5, 9]);
    g.held.b.hand = ["dobel"];
    expect(JSON.stringify(g.view("b"))).not.toContain("tukar");
    expect(g.view("b").iseng!.players[0].cards).toBe(2);
  });
  it("tukar posisi", () => {
    const g = game(["tukar"], [5, 60, 20]);
    play(g, "tukar", { q: "b" });
    expect(where(g)).toEqual([60, 5, 20]);
    expect(g.turn).toBe("a");
  });
  it("satu kartu tiap lemparan, dan kartunya habis dipakai", () => {
    const g = game(["kebal", "dobel"], [5, 9]);
    play(g, "kebal");
    expect(() => play(g, "dobel")).toThrow("Satu kartu");
    expect(() => play(g, "kebal")).toThrow();
    roll(g);
    expect(g.turn).toBe("b");
    expect(g.view("a").iseng!.hand).toEqual(["dobel"]);
  });
  it("ular kecil menggigit siapa pun, sekali saja", () => {
    const g = game(["pasang"], [5, 20]);
    play(g, "pasang", { n: 21 });
    roll(g); // a ke 6
    expect(where(g)[0]).toBe(6);
    roll(g);
    expect(where(g)[1]).toBe(21 - DROP);
    expect(g.traps).toEqual([]);
  });
  it("ular kecil hanya di petak yang kosong", () => {
    const g = game(["pasang"], [5, 20]);
    g.gifts.push(70);
    for (const n of [
      0,
      5,
      10,
      20,
      30,
      45,
      50,
      12,
      22,
      60,
      70,
      80,
      100,
      33.5,
      "40",
      null,
    ])
      expect(() => play(g, "pasang", { n })).toThrow();
    const ok = trapSpots(g.jumps, [], g.gifts, [5, 20]);
    expect(ok).toContain(21);
    for (const n of [20, 22, 30, 45, 60, 70, 80]) expect(ok).not.toContain(n);
    expect(g.view("a").iseng!.hand).toEqual(["pasang"]); // yang ditolak tidak memakan kartu
  });
  it("kebal menahan satu gigitan", () => {
    const g = game(["kebal"], [44, 9]);
    play(g, "kebal");
    roll(g);
    expect(where(g)[0]).toBe(45);
    expect(g.view("b").iseng!.players[0].kebal).toBe(false);
  });
  it("dadu akal melempar angka pilihan", () => {
    const g = game(["pilih"], [24, 9]);
    for (const n of [0, 7, 2.5, "6"])
      expect(() => play(g, "pilih", { n })).toThrow("Pilih angka");
    play(g, "pilih", { n: 6 });
    expect(where(g)[0]).toBe(50);
    expect(g.turn).toBe("a"); // 6 lempar lagi
  });
  it("dorong: mundur enam, dan ular atau tangga di sana tetap berlaku", () => {
    const g = game(["dorong"], [5, 51]);
    play(g, "dorong", { q: "b" });
    expect(where(g)[1]).toBe(12);
    const low = game(["dorong"], [5, 3]);
    play(low, "dorong", { q: "b" });
    expect(where(low)[1]).toBe(1);
    for (const q of ["a", "zz", undefined])
      expect(() => play(game(["dorong"], [5, 51]), "dorong", { q })).toThrow(
        "lawannya",
      );
    expect(() => play(game(["dorong"], [5, 0]), "dorong", { q: "b" })).toThrow(
      "awal papan",
    );
  });
  it("nina bobo melewatkan satu giliran", () => {
    const g = game(["tidur"], [5, 9, 13]);
    play(g, "tidur", { q: "b" });
    roll(g);
    expect(g.turn).toBe("c");
    roll(g);
    roll(g);
    expect(g.turn).toBe("b");
  });
  it("dobel maju dua kali lipat sekali, dan pas di 100 menang", () => {
    const g = game(["dobel"], [92, 9], [], 4);
    play(g, "dobel");
    roll(g);
    expect(where(g)[0]).toBe(100);
    g.step();
    expect(g.winner).toBe("a");
  });
  it("kado menambah kartu sampai penuh", () => {
    const g = game(["kebal"], [5, 40]);
    g.gifts.push(6);
    roll(g);
    expect(g.view("a").iseng!.hand.length).toBe(2);
    const full = game(["kebal", "kebal", "kebal", "kebal"], [5, 40]);
    full.gifts.push(6);
    roll(full);
    expect(full.view("a").iseng!.hand.length).toBe(HOLD);
  });
  it("menolak pesan ngawur", () => {
    const g = game(["kebal"], [5, 9]);
    for (const m of [
      null,
      {},
      { t: "iseng" },
      { t: "iseng", card: "constructor" },
      { t: "iseng", card: "tukar", q: "b" },
    ])
      expect(() => g.act("a", m)).toThrow();
    expect(() => g.act("b", { t: "roll" })).toThrow("Belum giliran");
  });
});

it("bot: selalu selesai, semua kartu terpakai, dan yang Sulit lebih sering menang", () => {
  const used = new Set<string>();
  let rolls = 0,
    cards = 0,
    slow = 0;
  for (let s = 1; s <= 60; s++) {
    const g = new UlarKartu(
      ["a", "b", "c", "d", "e", "f"].slice(0, 2 + (s % 5)),
      s,
      seeded(s),
    );
    for (let k = 0; !g.winner; k++) {
      expect(k).toBeLessThan(3000);
      const t = performance.now(),
        ev = g.actors.length
          ? g.bot(g.actors[0], (["mudah", "sedang", "sulit"] as const)[s % 3])
          : g.step();
      slow = Math.max(slow, performance.now() - t);
      for (const e of ev) {
        if (e.t === "iseng") {
          used.add(e.card);
          cards++;
        }
        if (e.t === "die") rolls++;
      }
      for (const p of g.players) {
        expect(p.pos).toBeGreaterThanOrEqual(0);
        expect(p.pos).toBeLessThanOrEqual(END);
      }
    }
  }
  expect([...used].sort()).toEqual(Object.keys(ISENG).sort());
  expect(levelsOf("ular", "kartu").length).toBe(3);
  expect(levelsOf("ular", "biasa")).toEqual([]);
  const d = duel("ular", "sulit", "mudah", 800, { mode: "kartu" }),
    m = duel("ular", "sulit", "sedang", 800, { mode: "kartu" });
  console.log(
    "lemparan",
    rolls,
    "kartu",
    cards,
    "terlama",
    slow.toFixed(1),
    "ms; sulit lawan mudah",
    d.share,
    "lawan sedang",
    m.share,
    "adilnya",
    d.fair,
  );
  expect(d.share).toBeGreaterThan(d.fair * 1.15);
}, 60_000);
