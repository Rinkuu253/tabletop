import { describe, expect, it } from "vitest";
import { letak, urutan } from "../src/RempahKeliling";

describe("urutan keliling", () => {
  const tempat = {
    kind: "petak" as const,
    ids: [140, 3, 77, 20, 141, 4, 60, 78],
  };
  it("mendatangi semua tempat sekali", () => {
    const tour = urutan("samudra", tempat);
    expect([...tour].sort()).toEqual([...tempat.ids].sort());
  });
  it("yang bersebelahan didatangi berurutan, dan tetap sama walau urutan awalnya diacak", () => {
    const tour = urutan("samudra", tempat);
    for (const [a, b] of [
      [3, 4],
      [77, 78],
      [140, 141],
    ])
      expect(Math.abs(tour.indexOf(a) - tour.indexOf(b))).toBe(1);
    expect(
      urutan("samudra", { ...tempat, ids: [...tempat.ids].reverse() }),
    ).toEqual(tour);
  });
  it("tanpa tempat tidak ada yang didatangi", () => {
    expect(urutan("samudra", { kind: "ruas", ids: [] })).toEqual([]);
    expect(letak("samudra", { kind: "titik", ids: [] })).toEqual([]);
  });
});
