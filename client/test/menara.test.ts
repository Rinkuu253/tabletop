import { describe, expect, it } from "vitest";
import {
  ALAT,
  BADAI,
  COMBOS,
  CUACA,
  DEK,
  SAKTI,
  type DekId,
} from "../src/sendiri/games/menara/data";
import * as M from "../src/sendiri/games/menara/rules";
import { playRun } from "./menara-bot";

/** Pasang kartu tertentu di tangan: [angka, lambang] */
function hold(r: M.Run, want: [number, M.Card["s"]][]) {
  r.hand = want.map(([n, s]) => r.deck.find((c) => c.r === n && c.s === s)!.id);
  r.pile = r.deck.map((c) => c.id).filter((id) => !r.hand.includes(id));
  return r.hand;
}
const name = (want: [number, number][]) => {
  const r = M.newRun(1);
  return COMBOS[
    M.shapeOf(
      r,
      hold(r, want as never).map((id) => M.cardOf(r, id)),
    ).combo
  ].name;
};

describe("Menara Kartu", () => {
  it("mengenali kombinasi", () => {
    const got = [
      name([
        [14, 0],
        [9, 1],
        [7, 2],
        [4, 3],
        [2, 0],
      ]),
      name([
        [9, 0],
        [9, 1],
        [7, 2],
        [4, 3],
        [2, 0],
      ]),
      name([
        [9, 0],
        [9, 1],
        [7, 2],
        [7, 3],
        [2, 0],
      ]),
      name([
        [9, 0],
        [9, 1],
        [9, 2],
        [4, 3],
        [2, 0],
      ]),
      name([
        [14, 0],
        [2, 1],
        [3, 2],
        [4, 3],
        [5, 0],
      ]),
      name([
        [14, 0],
        [9, 0],
        [7, 0],
        [4, 0],
        [2, 0],
      ]),
      name([
        [9, 0],
        [9, 1],
        [9, 2],
        [4, 3],
        [4, 0],
      ]),
      name([
        [9, 0],
        [9, 1],
        [9, 2],
        [9, 3],
        [2, 0],
      ]),
      name([
        [5, 0],
        [6, 0],
        [7, 0],
        [8, 0],
        [9, 0],
      ]),
    ];
    expect(got).toMatchInlineSnapshot(`
      [
        "Kartu Tinggi",
        "Pair",
        "Dua Pair",
        "Tris",
        "Straight",
        "Flush",
        "Full House",
        "Four of a Kind",
        "Straight Flush",
      ]
    `);
  });

  it("lantai yang mengecil kokoh, yang membesar goyah", () => {
    const r = M.newRun(1);
    r.target = 1e9;
    const trio = hold(r, [
      [9, 0],
      [9, 1],
      [9, 2],
      [4, 3],
      [4, 0],
      [2, 0],
    ]);
    M.play(r, trio.slice(0, 3));
    const pair = hold(r, [
      [4, 3],
      [4, 0],
      [13, 0],
      [13, 1],
      [13, 2],
    ]);
    expect(M.score(r, pair.slice(0, 2))).toMatchObject({
      kokoh: 1,
      goyah: false,
    });
    M.play(r, pair.slice(0, 2));
    expect(M.score(r, pair.slice(2)).goyah).toBe(true);
  });

  it("mencapai target membuka pasar, kehabisan susunan berarti kalah", () => {
    const a = M.newRun(2);
    a.target = 1;
    M.play(a, [a.hand[0]]);
    expect(a.phase).toBe("pasar");
    const b = M.newRun(2);
    b.target = 1e9;
    while (b.phase === "main") M.play(b, [b.hand[0]]);
    expect(b.phase).toBe("kalah");
  });

  it("simpanan di tengah permainan melanjutkan permainan yang sama persis", () => {
    const a = M.newRun(4);
    M.swap(a, a.hand.slice(0, 3));
    const b = JSON.parse(JSON.stringify(a)) as M.Run;
    for (const r of [a, b]) {
      M.play(r, r.hand.slice(0, 2));
      M.swap(r, r.hand.slice(0, 5));
    }
    expect(b).toEqual(a);
  });

  it("menolak belanja tanpa koin dan kartu yang tidak ada di tangan", () => {
    const r = M.newRun(2);
    r.target = 1;
    M.play(r, [r.hand[0]]);
    r.koin = 0;
    expect(() => M.buy(r, 0)).toThrow();
    const s = M.newRun(2);
    expect(() => M.play(s, [s.pile[0]])).toThrow();
  });

  it("target naik terus, juga di cuaca paling berat", () => {
    for (let c = 0; c < CUACA.length; c++)
      for (let t = 1; t < 12; t++)
        for (const b of [0, 1])
          expect(M.targetOf({ cuaca: c }, t, b + 1, null)).toBeGreaterThan(
            M.targetOf({ cuaca: c }, t, b, null),
          );
  });

  it("setiap kartu sakti, alat, dan badai punya keterangan", () => {
    for (const x of [
      ...Object.values(SAKTI),
      ...Object.values(ALAT),
      ...Object.values(BADAI),
    ]) {
      expect(x.name).toBeTruthy();
      expect(x.about.length).toBeGreaterThan(5);
    }
  });

  it.each(Object.keys(DEK) as DekId[])(
    "dek %s bisa dimainkan sampai selesai",
    (d) => {
      for (let s = 1; s <= 2; s++)
        expect(["menang", "kalah"]).toContain(
          playRun(s, {}, d, s === 2 ? 3 : 0).phase,
        );
    },
    60_000,
  );
});
