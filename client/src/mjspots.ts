// Letak ubin di meja mahjong 3D, dihitung dari kursi tiap pemain: x ke kanannya, z ke arahnya. Tanpa three.js supaya bisa diuji.
/** Ukuran ubin dan setengah lebar meja */
export const TW = 1,
  TH = 1.34,
  TD = 0.78,
  HALF = 9.7;

export interface Spot {
  x: number;
  y: number;
  z: number;
  /** Rebah melintang (tanda riichi) */ side: boolean;
  up: boolean;
}
/** Buangan per baris: 6, 6, lalu sampai 13. Lebih dari itu (jarang sekali) baris kedua, lalu pertama, memanjang sampai 8. */
export const ROW3 = 13;
export function rowsOf<T>(all: T[]): T[][] {
  const more = Math.max(0, all.length - 12 - ROW3),
    one = 6 + Math.max(0, Math.min(2, more - 2)),
    two = one + 6 + Math.min(2, more);
  return [all.slice(0, one), all.slice(one, two), all.slice(two)];
}
const GAP = 0.03,
  LEFT = -3.05;
/** Ujung kiri yang masih bebas: lebih kiri dari ini milik set terbuka dan tangan pemain di kiri */
const EDGE = -(HALF - 0.85 - TH / 2) + 0.12;

export function discardSpots(all: { side: boolean }[]): Spot[] {
  return rowsOf(all).flatMap((row, r) => {
    const wide = row.reduce((n, t) => n + (t.side ? TH : TW) + GAP, 0);
    // Baris panjang mulai lebih kiri supaya tidak menabrak tangan pemain di kanan
    let at = Math.min(LEFT, -EDGE - 0.25 - wide);
    return row.map((t) => {
      const w = t.side ? TH : TW,
        x = at + w / 2;
      at += w + GAP;
      return { x, y: 0, z: 3.45 + TH / 2 + r * 1.39, side: t.side, up: false };
    });
  });
}
/** Set terbuka dari pojok kanan ke kiri. Kan selebar tiga ubin: yang keempat ditumpuk di tengah, seperti di meja asli. */
export function meldSpots(melds: number[]): { spots: Spot[][]; left: number } {
  let right = HALF - 0.25;
  const spots = melds.map((n) => {
    const x0 = right - (TW + 0.02) * 2.5;
    right -= (TW + 0.02) * 3 + 0.2;
    return Array.from({ length: n }, (_, i) => ({
      x: i < 3 ? x0 + i * (TW + 0.02) : x0 + TW + 0.02,
      y: i < 3 ? 0 : TD,
      z: HALF - 0.85,
      side: false,
      up: false,
    }));
  });
  return { spots, left: right };
}
/** Tangan berdiri: di tengah kalau muat, bergeser ke kiri menjauhi set terbuka */
export function handSpots(n: number, meldsLeft: number): Spot[] {
  const step = TW + 0.01,
    wide = (n - 1) * step + TW;
  const start = Math.max(EDGE, Math.min(-wide / 2, meldsLeft - 0.15 - wide));
  return Array.from({ length: n }, (_, i) => ({
    x: start + TW / 2 + i * step,
    y: TH / 2,
    z: HALF - 1.1,
    side: false,
    up: true,
  }));
}
