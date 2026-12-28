import { describe, expect, it } from "vitest";
import { Mahjong } from "../src/mahjong.js";
import { counts, fans, isWin, shanten, waits } from "../src/tiles.js";
import { seeded } from "./rng.js";

/** "123m 456p 789s 1122z": m karakter, p lingkaran, s bambu, z huruf */
const k = (t: string) =>
  t
    .split(" ")
    .flatMap((g) =>
      [...g.slice(0, -1)].map(
        (d) => "mpsz".indexOf(g.at(-1)!) * 9 + Number(d) - 1,
      ),
    );

describe("tangan", () => {
  it.each([
    "123m 456m 789m 123p 11z",
    "111m 222m 333m 444m 55m",
    "11m 22m 33p 44p 55s 66s 77z",
    "11122233344455m".replace("m", "m"),
    "111z 222z 333z 444z 55z",
    "112233m 456p 789s 99s",
  ])("%s jadi", (t) => expect(isWin(k(t), 0)).toBe(true));
  it.each([
    "123m 456m 789m 124p 11z",
    "1111m 2222m 3333m 47m",
    "891m 456m 789m 123p 11z",
    "123z 456m 789m 123p 11s",
  ])("%s belum jadi", (t) => expect(isWin(k(t), 0)).toBe(false));
  it("dengan set terbuka", () => {
    expect(isWin(k("123m 456m 11z"), 2)).toBe(true);
    expect(isWin(k("123m 456m 11z"), 1)).toBe(false);
  });
  it("shanten dan ubin yang ditunggu", () => {
    expect(shanten(counts(k("123m 456m 789m 12p 11z")), 0)).toBe(0);
    expect(waits(k("123m 456m 789m 23p 11z"), 0)).toEqual(k("14p"));
    expect(waits(k("1112345678999m"), 0)).toHaveLength(9);
    expect(
      shanten(counts(k("147m 258p 369s 1234z")), 0),
    ).toBeGreaterThanOrEqual(6);
  });
  it("shanten cocok dengan hitungan paksa", () => {
    // tenpai <=> ada satu ubin yang membuatnya menang, dicek dengan pemecahan set yang terpisah
    const split = (c: number[], sets: number): boolean => {
      const i = c.findIndex(Boolean);
      if (i < 0) return sets === 0;
      const tryTake = (js: number[]) =>
        js.every((j) => c[j] > 0) &&
        (() => {
          js.forEach((j) => c[j]--);
          const r = split(c, sets - 1);
          js.forEach((j) => c[j]++);
          return r;
        })();
      return (
        (c[i] >= 3 &&
          (() => {
            c[i] -= 3;
            const r = split(c, sets - 1);
            c[i] += 3;
            return r;
          })()) ||
        (i < 27 && i % 9 < 7 && tryTake([i, i + 1, i + 2]))
      );
    };
    const slow = (ks: number[]) => {
      const c = counts(ks);
      if (c.filter((x) => x === 2).length === 7) return true;
      return c.some(
        (x, i) =>
          x >= 2 &&
          (() => {
            c[i] -= 2;
            const r = split(c, 4);
            c[i] += 2;
            return r;
          })(),
      );
    };
    const rng = seeded(3);
    let hits = 0;
    for (let n = 0; n < 9000; n++) {
      const pool = Array.from({ length: 56 }, (_, i) =>
        n % 2 ? Math.floor(i / 4) : Math.floor(i / 4) + 9,
      )
        .sort(() => rng() - 0.5)
        .slice(0, 14);
      expect(isWin(pool, 0)).toBe(slow(pool));
      if (slow(pool)) hits++;
    }
    expect(hits).toBeGreaterThan(20);
  });
  it("pola", () => {
    const names = (t: string, self = false) =>
      fans(k(t), [], self, 0).map((f) => f.name);
    expect(names("111m 222m 333m 444m 55m")).toContain("Satu jenis");
    expect(names("111m 222p 333s 777z 55m")).toEqual([
      "Menang",
      "Tangan tertutup",
      "Naga putih",
      "Semua kembar tiga",
    ]);
    expect(names("123m 456m 789m 111z 22z", true)).toEqual([
      "Menang",
      "Ambil sendiri",
      "Tangan tertutup",
      "Angin kursi",
      "Satu jenis dan huruf",
    ]);
    expect(names("11m 22m 33p 44p 55s 66s 77z")).toContain("Tujuh pasang");
  });
});

const ids = ["a", "b", "c", "d"];
function rig(hands: string[], wall = "1z 2z 3z 4z 1z 2z") {
  const g = new Mahjong(ids, 0, seeded(1));
  let n = 0;
  const mk = (t: string) => k(t).map((kind) => ({ id: `x${n++}`, kind }));
  g.players.forEach((p, i) => (p.hand = mk(hands[i])));
  g.wall = mk(wall);
  g.drawn = g.players[0].hand[13].id;
  return g;
}
const junk = "147m 258p 369s 1234z";
const toss = (g: Mahjong, kind: string) =>
  g.act(g.turn, {
    t: "discard",
    id: g.players[g.cur].hand.find((t) => t.kind === k(kind)[0])!.id,
  });

describe("ambil buangan", () => {
  it("chi hanya untuk pemain berikutnya, pon untuk siapa saja, pon menang atas chi", () => {
    const g = rig([
      junk + " 5m",
      "46m 147p 258s 12345z",
      "55m 147p 258s 12345z",
      junk,
    ]);
    toss(g, "5m");
    expect(g.actors.sort()).toEqual(["b", "c"]);
    expect(g.view("d").claim).toBeNull();
    expect(g.view("b").claim).toMatchObject({
      pon: false,
      chi: [expect.any(Array)],
    });
    g.act("b", { t: "chi", i: 0 });
    expect(g.phase).toBe("claim");
    g.act("c", { t: "pon" });
    expect([
      g.turn,
      g.players[2].melds[0].type,
      g.players[2].hand.length,
      g.players[0].discards.length,
    ]).toEqual(["c", "pon", 11, 0]);
    expect(() => g.act("c", { t: "hu" })).toThrow("belum jadi");
  });
  it("hu dari buangan mengalahkan pon", () => {
    const g = rig([
      junk + " 5m",
      junk,
      "55m 147p 258s 12345z",
      "46m 111p 222p 333p 77z",
    ]);
    toss(g, "5m");
    g.act("c", { t: "pon" });
    g.act("d", { t: "hu" });
    expect([g.winner, g.view("a").result!.from]).toEqual(["d", "a"]);
  });
  it("kan tertutup ambil ubin pengganti dan isinya tidak terlihat lawan", () => {
    const g = rig(["5555m 147p 258s 1234z", junk, junk, junk]);
    g.act("a", { t: "kan", kind: k("5m")[0] });
    expect(g.players[0].hand).toHaveLength(11);
    expect(g.view("b").players[0].melds[0].tiles).toEqual([]);
    expect(g.view("a").players[0].melds[0].tiles).toHaveLength(4);
  });
});

describe("riichi", () => {
  const ready = () =>
    rig(
      ["123m 456m 789m 23p 11z 7s", junk, junk, junk],
      "9s 9s 9s 9s 9s 9s 9s 9s",
    );
  it("mengunci tangan, merebahkan buangan, dan menambah fan", () => {
    const g = ready();
    const tile = g.players[0].hand.find((t) => t.kind === k("7s")[0])!.id;
    expect(g.view("a").riichi).toEqual([tile]);
    expect(g.view("b").riichi).toEqual([]);
    g.act("a", { t: "discard", id: tile, riichi: true });
    expect(g.view("b").players[0]).toMatchObject({
      riichi: true,
      sideways: tile,
    });
    while (g.phase === "claim") g.act(g.actors[0], { t: "pass" });
    g.players[1].hand.push({ id: "z1", kind: k("4p")[0] });
    g.act("b", { t: "discard", id: "z1" });
    expect(g.view("a").claim).toEqual({
      hu: true,
      pon: false,
      kan: false,
      chi: [],
    });
    while (!g.winner)
      g.act(g.actors[0], { t: g.actors[0] === "a" ? "hu" : "pass" });
    expect(g.winner).toBe("a");
    expect(g.view("a").result!.fans).toContainEqual({ name: "Riichi", fan: 1 });
  });
  it("sesudah riichi hanya boleh membuang ubin yang baru diambil", () => {
    const g = ready();
    g.act("a", { t: "discard", id: g.view("a").riichi[0], riichi: true });
    while (g.phase === "claim") g.act(g.actors[0], { t: "pass" });
    g.cur = 0;
    g.players[0].hand.push({ id: "z2", kind: k("9s")[0] });
    g.drawn = "z2";
    expect(g.clockMs).toBeLessThan(3000);
    expect(() =>
      g.act("a", { t: "discard", id: g.players[0].hand[0].id }),
    ).toThrow("Sudah riichi");
    g.act("a", { t: "discard", id: "z2" });
  });
  it("tidak bisa kalau belum tenpai atau tangan terbuka", () => {
    expect(rig([junk + " 5m", junk, junk, junk]).view("a").riichi).toEqual([]);
    const g = ready();
    expect(() =>
      g.act("a", { t: "discard", id: g.players[0].hand[0].id, riichi: true }),
    ).toThrow("Belum bisa riichi");
    const mine = g.players[0];
    mine.melds.push({ type: "chi", tiles: mine.hand.splice(0, 3), open: true });
    expect(g.view("a").riichi).toEqual([]);
  });
});

it("60 ronde bot: 136 ubin selalu utuh, sering ada pemenang, tidak ada bocoran", () => {
  let won = 0;
  const t0 = Date.now();
  let steps = 0;
  for (let i = 0; i < 60; i++) {
    const g = new Mahjong(ids, i, seeded(i + 9));
    while (!g.winner) {
      if (++steps > 60 * 1000) throw new Error("macet");
      g.bot(g.actors[0]);
      const all = [
        ...g.wall,
        ...g.players.flatMap((p) => [
          ...p.hand,
          ...p.discards,
          ...p.melds.flatMap((m) => m.tiles),
        ]),
      ];
      if (all.length !== 136 || new Set(all.map((t) => t.id)).size !== 136)
        throw new Error("ubin hilang/dobel");
      const raw = JSON.stringify(g.view("a"));
      if (!g.winner && g.players[1].hand.some((t) => raw.includes(`"${t.id}"`)))
        throw new Error("bocor");
    }
    if (g.winner !== "draw") {
      won++;
      const p = g.players.find((x) => x.id === g.winner)!;
      expect(
        isWin(
          p.hand.map((t) => t.kind),
          p.melds.length,
        ),
      ).toBe(true);
    }
  }
  console.log(
    "ada pemenang",
    won,
    "/ 60, ms per langkah",
    (Date.now() - t0) / steps,
  );
  expect(won).toBeGreaterThan(40);
}, 120_000);
