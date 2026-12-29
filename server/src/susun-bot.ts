// Cara bot menyusun 13 kartu: semua pembagian dicoba, lalu dipilih yang perkiraan poinnya paling besar.
import type { BotLevel } from "./bots.js";
import type { Rng } from "./game.js";
import type { PCard } from "./protocol.js";
import { compare, value, worth } from "./susun-rules.js";

/** Semua cara memilih k dari 13 posisi, sebagai bit */
const picks = (k: number) =>
  Array.from({ length: 1 << 13 }, (_, m) => m).filter((m) => {
    let n = 0;
    for (let x = m; x; x &= x - 1) n++;
    return n === k;
  });
const FIVES = picks(5);
/** Kira-kira peluang baris ini mengalahkan baris lawan: [dasar, tambahan menurut angka tertingginya] per jenis */
const ODDS: [number, number][][] = [
  [
    [0.03, 0.37],
    [0.5, 0.45],
    [0, 0],
    [0.98, 0.02],
  ],
  [
    [0, 0.08],
    [0.1, 0.32],
    [0.45, 0.3],
    [0.77, 0.08],
    [0.86, 0.04],
    [0.91, 0.04],
    [0.96, 0.03],
    [0.99, 0],
    [1, 0],
  ],
  [
    [0, 0.01],
    [0.02, 0.1],
    [0.13, 0.22],
    [0.37, 0.09],
    [0.52, 0.14],
    [0.67, 0.13],
    [0.81, 0.13],
    [0.97, 0.02],
    [0.99, 0.01],
  ],
];
const odds = (row: number, v: number[]) => {
  const [base, more] = ODDS[row][v[0]];
  return base + (more * (v[1] - 2)) / 12;
};
function guess(vs: number[][]) {
  const p = vs.map((v, i) => odds(i, v));
  return (
    vs.reduce((s, v, i) => s + p[i] * (worth(i, v) + 1) - 1, 0) +
    3 * (p[0] * p[1] * p[2] - (1 - p[0]) * (1 - p[1]) * (1 - p[2]))
  );
}

/** [depan, tengah, belakang] dari 13 kartu */
export function arrange(
  hand: PCard[],
  level: BotLevel = "sedang",
  rng: Rng = Math.random,
): PCard[][] {
  // Tiap pilihan 3 dan 5 kartu cukup dinilai sekali
  const known: number[][] = [];
  const of = (m: number) =>
    (known[m] ??= value(hand.filter((_, i) => m & (1 << i))));
  const rows = (front: number, mid: number, back: number) =>
    [front, mid, back].map((m) => hand.filter((_, i) => m & (1 << i)));
  if (level === "mudah" || level === "pemula") {
    // Asal ambil yang paling kuat untuk belakang, lalu yang paling kuat dari sisanya untuk tengah
    const best = (taken: number) =>
      FIVES.reduce(
        (a, m) =>
          !(m & taken) && (!a || compare(of(m), of(a)) > 0) ? m : a,
        0,
      );
    const back = best(0),
      mid = best(back);
    return rows(0x1fff ^ back ^ mid, mid, back);
  }
  // Sedang tidak selalu menimbang dengan tepat
  const noise = level === "sulit" ? 0 : 0.6;
  let top = -Infinity,
    out = [0, 0, 0];
  for (const back of FIVES) {
    const b = of(back);
    for (const mid of FIVES) {
      if (mid & back) continue;
      const m = of(mid);
      if (compare(m, b) > 0) continue;
      const front = 0x1fff ^ back ^ mid,
        f = of(front);
      if (compare(f, m) > 0) continue;
      const score = guess([f, m, b]) + (noise && noise * rng());
      if (score > top) {
        top = score;
        out = [front, mid, back];
      }
    }
  }
  return rows(out[0], out[1], out[2]);
}
