import { expect, test } from "vitest";
import { slide, stuck, type Tile } from "../src/sendiri/games/2048/rules";

const put = (...v: number[]): Tile[] =>
  v.flatMap((x, at) => (x ? [{ id: at + 1, v: x, at }] : []));
const show = (t: Tile[]) =>
  Array.from({ length: 16 }, (_, i) => t.find((x) => x.at === i)?.v ?? 0);

test("tiap kotak cuma melebur sekali, yang di depan duluan", () => {
  expect(show(slide(put(2, 2, 2, 0), "left", 50).tiles).slice(0, 4)).toEqual([
    4, 2, 0, 0,
  ]);
  expect(show(slide(put(2, 2, 2, 0), "right", 50).tiles).slice(0, 4)).toEqual([
    0, 0, 2, 4,
  ]);
  expect(show(slide(put(2, 2, 4, 0), "left", 50).tiles).slice(0, 4)).toEqual([
    4, 4, 0, 0,
  ]);
  const r = slide(put(4, 4, 4, 4), "left", 50);
  expect(show(r.tiles).slice(0, 4)).toEqual([8, 8, 0, 0]);
  expect(r.gain).toBe(16);
});
test("geser tegak", () => {
  expect(
    show(slide(put(2, 0, 0, 0, 0, 0, 0, 0, 2), "down", 50).tiles)[12],
  ).toBe(4);
  expect(slide(put(2, 4), "left", 50).moved).toBe(false);
});
test("buntu hanya kalau penuh dan tidak ada yang sama bersebelahan", () => {
  const full = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
  expect(stuck(put(...full))).toBe(true);
  expect(stuck(put(...full.with(15, 4)))).toBe(false);
  expect(stuck(put(...full.with(0, 0)))).toBe(false);
});
