// Hitungan Samgong. Tanpa import runtime, karena client juga memakainya.
import type { PCard } from "./protocol.js";

/** Chip awal tiap kursi */
export const MODAL = 200;
/** Pilihan taruhan per tangan */
export const BETS = [10, 20, 30];
/** As dihitung 1; J, Q, K dihitung 10 */
export const pip = (c: PCard) => (c.rank === 14 ? 1 : Math.min(10, c.rank));
export const total = (cs: PCard[]) => cs.reduce((n, c) => n + pip(c), 0);
/** Urutan adu kalau jumlahnya sama: K paling tinggi, As paling rendah, lalu sekop, hati, keriting, wajik */
const high = (c: PCard) => (c.rank === 14 ? 1 : c.rank) * 4 + c.suit;
/** Positif kalau a lebih kuat. Dua tangan berbeda tidak pernah seri */
export const compare = (a: PCard[], b: PCard[]) =>
  total(a) - total(b) || Math.max(...a.map(high)) - Math.max(...b.map(high));
/** Jumlah pas 30: taruhannya dibayar dua kali */
export const times = (cs: PCard[]) => (total(cs) === 30 ? 2 : 1);
