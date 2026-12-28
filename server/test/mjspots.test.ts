import { describe, expect, it } from "vitest";
import {
  discardSpots,
  HALF,
  handSpots,
  meldSpots,
  TD,
  TH,
  TW,
  type Spot,
} from "../../client/src/mjspots.js";

/** Kotak yang ditempati ubin di meja bersama, untuk pemain ke-i */
const box = (s: Spot, i: number) => {
  const w = s.side ? TH : TW,
    d = s.up ? TD : s.side ? TW : TH,
    h = s.up ? TH : TD,
    y = s.up ? s.y - TH / 2 : s.y;
  // Tubuh ubin 0,97 x 0,98; yang berdiri rebah ke arah pemiliknya
  const z = s.up ? s.z + TD / 2 : s.z;
  const [x, zz] = [
      [s.x, z],
      [z, -s.x],
      [-s.x, -z],
      [-z, s.x],
    ][i],
    odd = i % 2;
  return {
    x,
    z: zz,
    y,
    h,
    w: (odd ? d : w) * 0.975,
    d: (odd ? w : d) * 0.975,
    i,
  };
};
type Box = ReturnType<typeof box>;
const hits = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-6 &&
  Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 1e-6 &&
  a.y < b.y + b.h - 1e-6 &&
  b.y < a.y + a.h - 1e-6;

interface Side {
  discards: number;
  sideways: number;
  melds: number[];
  hand: number;
}
const table = (sides: Side[]) =>
  sides.flatMap((s, i) => {
    const m = meldSpots(s.melds);
    return [
      ...discardSpots(
        Array.from({ length: s.discards }, (_, k) => ({
          side: k === s.sideways,
        })),
      ),
      ...m.spots.flat(),
      ...handSpots(s.hand, m.left),
    ].map((q) => box(q, i));
  });
function check(sides: Side[]) {
  const all = table(sides);
  for (let a = 0; a < all.length; a++) {
    expect(Math.abs(all[a].x) + all[a].w / 2).toBeLessThan(HALF);
    expect(Math.abs(all[a].z) + all[a].d / 2).toBeLessThan(HALF);
    for (let b = 0; b < a; b++)
      if (hits(all[a], all[b]))
        expect.fail(
          `ubin saling tembus: ${JSON.stringify([sides, all[a], all[b]])}`,
        );
  }
}

describe("letak ubin mahjong", () => {
  it("tidak ada yang saling tembus untuk semua jumlah set, kan, dan ubin di tangan", () => {
    const each: Side[] = [];
    for (let m = 0; m <= 4; m++)
      for (const n of [3, 4])
        for (const extra of [1, 2])
          for (const sideways of [-1, 5, 11, 20])
            each.push({
              discards: 25,
              sideways,
              melds: Array(m).fill(n),
              hand: 13 - 3 * m + extra - 1,
            });
    // Tiap keadaan bertemu tiap keadaan lain di kursi sebelahnya
    for (const a of each) for (const b of each) check([a, b, a, b]);
  }, 60_000);
  it("buangan terbanyak tetap muat", () => {
    for (let n = 0; n <= 29; n++)
      check([
        { discards: n, sideways: 7, melds: [4, 4, 4, 4], hand: 2 },
        { discards: 25, sideways: 14, melds: [4, 4], hand: 8 },
        { discards: 25, sideways: 14, melds: [], hand: 14 },
        { discards: 20, sideways: 14, melds: [3, 3, 4], hand: 5 },
      ]);
  });
});
