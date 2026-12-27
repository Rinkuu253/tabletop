// Gempa dan Pancaroba di Jagat Rempah: angka petak bertukar beberapa putaran, lalu kembali seperti semula.
// Dadunya tetap; yang berpindah cuma angka di petaknya. Tambang tidak pernah ikut.
import { shuffle, type Rng } from "./game.js";
import { chance } from "./rempah-map.js";

export type Alam = "gempa" | "pancaroba";
/** c = petak, was = angka aslinya, to = angka sementaranya */
export interface Swap { c: number; was: number; to: number }
/** Yang sedang diumumkan (swaps kosong) atau sedang berlaku. at = putaran mulainya, area = petak yang retak */
export interface Shift { kind: Alam; at: number; area: number[]; swaps: Swap[] }

/** Babak akhir: mulai waktu ada yang poinnya sampai sekian bagian dari target. Sebelum itu tidak ada gempa atau pancaroba */
export const LATE = 0.6;
export const lateAt = (goal: number) => Math.ceil(goal * LATE);
/** Berlaku sekian putaran, lalu jedanya sebelum pengumuman berikutnya */
export const ALAM_LAST = 3, ALAM_GAP = [5, 6];
export const QUAKE_PAIRS = 2, QUAKE_REACH = 1, PANCAROBA_ODDS = 0.35;
const NUMBERS = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];

/** Untung rugi tiap pemain dari pertukaran ini, dalam titik angka. weigh[p][c] = panen p dari petak c */
export const effect = (swaps: Swap[], weigh: number[][]) => weigh.map((w) => swaps.reduce((a, s) => a + (chance(s.to) - chance(s.was)) * w[s.c], 0));

/** Pasangan petak yang bertukar angka. Tiap pasang ada bangunannya, bedanya terasa, dan `spared` tidak rugi; kosong kalau tidak ada yang cocok */
export function quakeSwaps(rng: Rng, num: number[], area: number[], weigh: number[][], spared: number[], tries = 40): Swap[] {
  const lived = (c: number) => weigh.some((w) => w[c] > 0);
  let best: Swap[] = [];
  for (let k = 0; k < tries && best.length < QUAKE_PAIRS * 2; k++) {
    const left = shuffle([...area], rng), out: Swap[] = [];
    while (left.length && out.length < QUAKE_PAIRS * 2) {
      const a = left.pop()!, i = left.findIndex((b) => Math.abs(chance(num[a]) - chance(num[b])) >= 2 && (lived(a) || lived(b)));
      if (i < 0) continue;
      const [b] = left.splice(i, 1);
      out.push({ c: a, was: num[a], to: num[b] }, { c: b, was: num[b], to: num[a] });
    }
    const sums = effect(out, weigh);
    if (out.length > best.length && spared.every((p) => sums[p] >= 0)) best = out;
  }
  return best;
}

/** Semua petak berangka sama pindah ke angka lain yang titiknya beda. Dari beberapa undian dipilih yang paling ringan untuk `spared` */
export function seasonSwaps(rng: Rng, num: number[], area: number[], weigh: number[][], spared: number[]): Swap[] {
  let best: Swap[] = [], least = Infinity;
  for (let k = 0; k < 400 && least > 0; k++) {
    const mix = shuffle([...NUMBERS], rng);
    if (mix.some((n, i) => chance(n) === chance(NUMBERS[i]))) continue;
    const out = area.map((c) => ({ c, was: num[c], to: mix[NUMBERS.indexOf(num[c])] })), sums = effect(out, weigh), harm = spared.reduce((a, p) => a + Math.max(0, -sums[p]), 0);
    if (harm < least) { best = out; least = harm; }
  }
  return best;
}
