// Papan Pagar Labirin: langkah pion, sah-tidaknya pagar, dan jarak ke seberang. Dipakai server dan client.
// Petak = y * n + x. Pemain 0 mulai di baris bawah dan menuju baris 0, pemain 1 sebaliknya.

/** (x, y) = titik temu di kanan bawah petak (x, y). h = melintang (menutup jalan atas-bawah) */
export interface Fence {
  x: number;
  y: number;
  h: boolean;
  p: number;
}
export interface Plot {
  n: number;
  pawns: number[];
  fences: Fence[];
}

export const SIZES = {
  normal: { n: 9, fences: 10 },
  kilat: { n: 7, fences: 7 },
} as const;
export type LabirinMode = keyof typeof SIZES;
export const goalRow = (n: number, p: number) => (p ? n - 1 : 0);
export const start = (n: number, p: number) =>
  (p ? 0 : n - 1) * n + (n - 1) / 2;

/** Tetangga tiap petak yang tidak terhalang pagar, empat arah: atas, kanan, bawah, kiri; -1 = buntu */
export function links(n: number, fences: Fence[]): Int8Array {
  const out = new Int8Array(n * n * 4).fill(-1);
  for (let c = 0; c < n * n; c++) {
    const x = c % n,
      y = Math.floor(c / n);
    if (y > 0) out[c * 4] = c - n;
    if (x < n - 1) out[c * 4 + 1] = c + 1;
    if (y < n - 1) out[c * 4 + 2] = c + n;
    if (x > 0) out[c * 4 + 3] = c - 1;
  }
  for (const f of fences) cut(out, n, f);
  return out;
}
/** Memutus dua jalan yang ditutup satu pagar */
export function cut(to: Int8Array, n: number, f: Pick<Fence, "x" | "y" | "h">) {
  for (let k = 0; k < 2; k++) {
    const c = f.h ? f.y * n + f.x + k : (f.y + k) * n + f.x;
    if (f.h) {
      to[c * 4 + 2] = -1;
      to[(c + n) * 4] = -1;
    } else {
      to[c * 4 + 1] = -1;
      to[(c + 1) * 4 + 3] = -1;
    }
  }
}

/** Jarak tiap petak ke baris tujuan; 127 = tidak bisa sampai */
export function field(n: number, to: Int8Array, row: number): Int8Array {
  const dist = new Int8Array(n * n).fill(127),
    queue = new Int8Array(n * n);
  let end = 0;
  for (let x = 0; x < n; x++) {
    dist[row * n + x] = 0;
    queue[end++] = row * n + x;
  }
  for (let i = 0; i < end; i++) {
    const c = queue[i];
    for (let d = 0; d < 4; d++) {
      const next = to[c * 4 + d];
      if (next >= 0 && dist[next] === 127) {
        dist[next] = dist[c] + 1;
        queue[end++] = next;
      }
    }
  }
  return dist;
}

/** Ke mana pion p boleh jalan: satu petak, lompat melewati lawan, atau menyerong kalau lompatannya terhalang */
export function steps(
  n: number,
  to: Int8Array,
  pawns: number[],
  p: number,
): number[] {
  const from = pawns[p],
    foe = pawns[1 - p],
    out: number[] = [];
  for (let d = 0; d < 4; d++) {
    const next = to[from * 4 + d];
    if (next < 0) continue;
    if (next !== foe) {
      out.push(next);
      continue;
    }
    const over = to[next * 4 + d];
    if (over >= 0) {
      out.push(over);
      continue;
    }
    for (const side of [(d + 1) % 4, (d + 3) % 4]) {
      const c = to[next * 4 + side];
      if (c >= 0) out.push(c);
    }
  }
  return out;
}

/** Alasan pagar ini tidak boleh dipasang; "" = boleh */
export function fenceError(
  plot: Plot,
  f: Pick<Fence, "x" | "y" | "h">,
): string {
  const { n, fences, pawns } = plot;
  if (!(
    Number.isInteger(f.x) &&
    Number.isInteger(f.y) &&
    f.x >= 0 &&
    f.y >= 0 &&
    f.x < n - 1 &&
    f.y < n - 1
  ))
    return "Di luar papan";
  for (const g of fences) {
    if (g.x === f.x && g.y === f.y) return "Di situ sudah ada pagar";
    if (
      g.h === f.h &&
      (f.h
        ? g.y === f.y && Math.abs(g.x - f.x) === 1
        : g.x === f.x && Math.abs(g.y - f.y) === 1)
    )
      return "Menimpa pagar lain";
  }
  const to = links(n, fences);
  cut(to, n, f);
  if (pawns.some((c, p) => field(n, to, goalRow(n, p))[c] === 127))
    return "Tidak boleh menutup semua jalan";
  return "";
}
