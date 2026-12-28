// Hitungan Truf yang dipakai server dan client: nilai tebakan, pemenang trik, dan poin satu ronde.
import type { PCard, Suit } from "./protocol.js";

export const SUIT_WORD = ["wajik", "keriting", "hati", "sekop"];
export const TRUF_ROUNDS = ["4", "8", "13"];
/** Bonus tebakan tim yang pas, ditambah angka tebakannya */
export const EXACT = 10;
/** 2-14, As tertinggi; di deck52 kartu 2 ditulis 15 */
export const num = (c: PCard) => (c.rank === 15 ? 2 : c.rank);
/** Angka tebakan dari kartu yang ditaruh: As 1, J Q K nol */
export const bidOf = (c: PCard) =>
  c.rank === 14 ? 1 : c.rank > 10 && c.rank < 14 ? 0 : num(c);
/** Poin tim setelah satu ronde */
export const gain = (target: number, took: number) =>
  target === took ? EXACT + target : -Math.abs(target - took);
/** b mengalahkan a, kalau a yang sedang tertinggi */
export const over = (b: PCard, a: PCard, trump: Suit | null) =>
  b.suit === a.suit ? num(b) > num(a) : b.suit === trump;
/** Kartu yang boleh dimainkan. Truf baru boleh membuka trik setelah pernah keluar, kecuali tangannya tinggal truf */
export function legal(
  hand: PCard[],
  lead: Suit | null,
  trump: Suit | null,
  broken: boolean,
) {
  const ok = hand.filter((c) =>
    lead === null ? broken || c.suit !== trump : c.suit === lead,
  );
  return ok.length ? ok : hand;
}
