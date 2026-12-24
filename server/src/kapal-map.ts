// Laut dan armada Perang Kapal, dipakai server dan client. Petak 0 = A1 di kiri atas, urut ke kanan.
import type { Rng } from "./game.js";

export const SIZE = 10;
export const FLEET = [
  { name: "Kapal induk", len: 5 }, { name: "Kapal perang", len: 4 }, { name: "Kapal penjelajah", len: 3 }, { name: "Kapal selam", len: 3 }, { name: "Kapal patroli", len: 2 },
];
/** at = petak paling kiri atau paling atas; down = memanjang ke bawah */
export interface Ship { at: number; down: boolean }
export const cellsOf = (s: Ship, len: number) => Array.from({ length: len }, (_, i) => s.at + i * (s.down ? SIZE : 1));
export const inside = (s: Ship, len: number) =>
  Number.isInteger(s.at) && s.at >= 0 && s.at < SIZE * SIZE && (s.down ? Math.floor(s.at / SIZE) : s.at % SIZE) + len <= SIZE;
/** Kapal ke-k muat di situ tanpa menimpa kapal lain */
export function fits(ships: Ship[], k: number, s: Ship) {
  if (!inside(s, FLEET[k].len)) return false;
  const used = new Set(ships.flatMap((x, i) => (i === k ? [] : cellsOf(x, FLEET[i].len))));
  return cellsOf(s, FLEET[k].len).every((c) => !used.has(c));
}
export const sound = (ships: Ship[]) => ships.length === FLEET.length && ships.every((s, k) => fits(ships, k, s));
export function randomFleet(rng: Rng): Ship[] {
  const out: Ship[] = [];
  for (const { len } of FLEET) for (;;) {
    const s = { at: Math.floor(rng() * SIZE * SIZE), down: rng() < 0.5 };
    if (inside(s, len) && fits([...out, s], out.length, s)) { out.push(s); break; }
  }
  return out;
}
/** "C7": kolom huruf, baris angka */
export const cellName = (c: number) => "ABCDEFGHIJ"[c % SIZE] + (Math.floor(c / SIZE) + 1);
