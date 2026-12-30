import { expect, it } from "vitest";
import { search, type Seek } from "../src/cari";

const g = (
  id: string,
  name: string,
  solo = false,
  seats: [number, number] = [2, 4],
  about = "",
): Seek => ({ id, name, about, solo, seats: solo ? undefined : seats });
const ALL = [
  g(
    "satu",
    "Sikat",
    false,
    [2, 6],
    "Cocokkan warna atau angka, habiskan kartu.",
  ),
  g("capsa", "Capsa"),
  g("juragan", "Tuan Tanah", false, [2, 4], "Beli petak"),
  g("rempah", "Jalur Rempah"),
  g("ular", "Ular Tangga", false, [2, 6]),
  g("pool", "Billiard", false, [2, 2]),
  g("bola", "Mini Soccer", false, [2, 2]),
  g("catur", "Catur", false, [2, 2]),
  g("baru", "Game Baru"),
  g("kata", "Tebak Kata", true),
  g("ular", "Ular", true),
];
const ids = (q: string) =>
  search(ALL, q).map((x) => (x.solo ? "s:" : "") + x.id);

it("cocok dari awal nama, tanpa peduli huruf besar dan spasi", () => {
  expect(ids("un")).toEqual(["satu"]);
  expect(ids("ULARTANGGA")).toEqual(["ular"]);
  expect(ids("8 ball")).toEqual(["pool"]);
  expect(ids("tangga ular")).toEqual(["ular"]);
});
it("kenal nama lain", () => {
  expect(ids("biliar")).toEqual(["pool"]);
  expect(ids("monopoli")).toEqual(["juragan"]);
  expect(ids("catan")).toEqual(["rempah"]);
  expect(ids("wordle")).toEqual(["s:kata"]);
  expect(ids("chess")).toEqual(["catur"]);
});
it("memaafkan salah ketik satu huruf", () => {
  expect(ids("cspsa")).toEqual(["capsa"]);
  expect(ids("tanha")).toEqual(["juragan"]);
  expect(ids("rmepah")).toEqual(["rempah"]);
});
it("jenis game juga bisa dicari", () => {
  expect(ids("kartu")).toEqual(["satu", "capsa"]);
  expect(ids("berdua")).toEqual(["pool", "bola", "catur"]);
});
it("kosong berarti semua, ngawur berarti tidak ada", () => {
  expect(ids("  ").length).toBe(ALL.length);
  expect(ids("zzzz")).toEqual([]);
  expect(ids("game baru")).toEqual(["baru"]);
});
