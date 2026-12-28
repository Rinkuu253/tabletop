import { expect, it } from "vitest";
import { ringsOf } from "../src/poolrings";
import { BALLS, OUT, simulate, type Balls } from "../../server/src/table8";

const lay = (s: Record<number, [number, number]>): Balls =>
  Array.from({ length: BALLS * 2 }, (_, i) => s[i >> 1]?.[i % 2] ?? OUT);

it("bunyi bola tepat saat bola sasaran mulai bergerak, bunyi lubang saat bolanya masuk", () => {
  const roll = simulate(lay({ 0: [160, 60], 3: [180, 80] }), 90, 90),
    rings = ringsOf(roll);
  const hit = rings.find((r) => r.kind === "bola")!,
    moved = roll.frames.findIndex((f) => f[6] !== 180);
  expect(Math.abs(hit.at - moved)).toBeLessThanOrEqual(1);
  expect(rings.find((r) => r.kind === "lubang")!.at).toBe(roll.pots[0].at);
});
it("bantalan berbunyi, dan sodokan keras lebih keras", () => {
  const loud = (v: number) =>
    ringsOf(simulate(lay({ 0: [100, 50] }), v, 0)).find(
      (r) => r.kind === "bantalan",
    )!.loud;
  expect(loud(400)).toBeGreaterThan(loud(120) * 1.5);
});
it("break tidak menumpuk puluhan bunyi sekaligus", () => {
  const spots: Record<number, [number, number]> = { 0: [50, 50] };
  let n = 1;
  for (let c = 0; c < 5; c++)
    for (let r = 0; r <= c; r++)
      spots[n++] = [146 + c * 4.72, 50 + (r - c / 2) * 5.44];
  const rings = ringsOf(simulate(lay(spots), 430, 2));
  expect(rings.length).toBeGreaterThan(5);
  for (const r of rings.filter((x) => x.kind !== "lubang"))
    expect(
      rings.filter((q) => q.kind === r.kind && Math.abs(q.at - r.at) < 1.5),
    ).toHaveLength(1);
});
it("tanpa rekaman tidak ada catatan benturan, dan hasilnya tetap sama", () => {
  const b = lay({ 0: [160, 60], 3: [180, 80] }),
    quiet = simulate(b, 90, 90, false);
  expect(quiet.knocks).toEqual([]);
  expect(quiet.balls).toEqual(simulate(b, 90, 90).balls);
});
