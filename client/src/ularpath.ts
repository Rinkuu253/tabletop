// Letak petak, ular, dan tangga di papan (satuan petak), dipakai versi datar dan 3D.
import type { UlarView } from "../../server/src/protocol";
import { cellAt } from "../../server/src/ular";

export type XY = [number, number];
export type Jump = UlarView["jumps"][number];
/** Titik tengah petak di layar; petak 0 = baris tunggu di bawah papan */
export const mid = (n: number): XY => { if (n < 1) return [0.6, 10.5]; const [x, y] = cellAt(n); return [x + 0.5, 9.5 - y]; };
/** Titik di sepanjang ular atau tangga; t = 0 di `from` */
export function along(j: Jump, t: number): XY {
  const [ax, ay] = mid(j.from), [bx, by] = mid(j.to), dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
  const wave = j.to > j.from ? 0 : Math.sin(t * Math.PI * Math.max(2, Math.round(len / 1.3))) * 0.24 * Math.min(1, t * 5, (1 - t) * 5);
  return [ax + dx * t - (dy / len) * wave, ay + dy * t + (dx / len) * wave];
}
/** Tinggi tangga (melengkung seperti jembatan) atau punggung ular di titik t */
export const height = (j: Jump, t: number) => (j.to > j.from
  ? 0.05 + Math.sin(t * Math.PI) * Math.min(0.55, Math.hypot(...along(j, 1).map((v, i) => v - along(j, 0)[i])) * 0.12)
  : 0.36);
