// Nilai tangan QiuQiu (dipakai server dan client).
import { isDouble, pips, tileRank } from "./domino.js";
import type { Domino } from "./protocol.js";

export const SPECIAL = ["", "Murni Kecil", "Murni Besar", "Empat Balak"];

export interface QiuHand {
  /** Makin besar makin kuat; dua tangan berbeda tidak pernah sama */
  score: number;
  /** Batunya, sudah disusun: dua pertama pasangan yang lebih tinggi */
  tiles: Domino[];
  name: string;
}

/** Nilai satu pasang: angka terakhir jumlah titiknya */
export const point = (x: Domino, y: Domino) => pips([x, y]) % 10;

/** Susunan terbaik dari 2-4 batu. Jenis khusus cuma berlaku kalau sudah 4 batu */
export function qiuHand(cards: Domino[]): QiuHand {
  const sorted = [...cards].sort((x, y) => tileRank(y) - tileRank(x));
  const top = sorted.length ? tileRank(sorted[0]) : 0;
  const make = (
    kind: number,
    hi: number,
    lo: number,
    tiles: Domino[],
    name: string,
  ): QiuHand => ({
    score: kind * 1e6 + hi * 1e4 + lo * 1e3 + top,
    tiles,
    name,
  });
  if (cards.length === 4) {
    const total = pips(cards);
    const kind = cards.every(isDouble)
      ? 3
      : total >= 39
        ? 2
        : total <= 9
          ? 1
          : 0;
    if (kind) return make(kind, 0, 0, sorted, SPECIAL[kind]);
  }
  if (cards.length < 4) {
    // Belum lengkap: pasangan terbaik yang sudah ada
    let best = { v: -1, tiles: sorted };
    for (let i = 0; i < sorted.length; i++)
      for (let j = i + 1; j < sorted.length; j++) {
        const v = point(sorted[i], sorted[j]);
        if (v > best.v)
          best = {
            v,
            tiles: [
              sorted[i],
              sorted[j],
              ...sorted.filter((_, k) => k !== i && k !== j),
            ],
          };
      }
    return make(0, Math.max(0, best.v), 0, best.tiles, `Sementara ${best.v}`);
  }
  const [a, b, c, d] = sorted;
  let out: QiuHand | null = null;
  for (const [p, q] of [
    [
      [a, b],
      [c, d],
    ],
    [
      [a, c],
      [b, d],
    ],
    [
      [a, d],
      [b, c],
    ],
  ]) {
    let x = p,
      y = q,
      hi = point(p[0], p[1]),
      lo = point(q[0], q[1]);
    if (lo > hi) [x, y, hi, lo] = [q, p, lo, hi];
    const h = make(
      0,
      hi,
      lo,
      [...x, ...y],
      hi === 9 && lo === 9 ? "QiuQiu!" : `${hi} dan ${lo}`,
    );
    if (!out || h.score > out.score) out = h;
  }
  return out!;
}
