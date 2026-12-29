// Sevens: hitungan urutan kartu, dipakai server dan client.
import type { PCard } from "./protocol.js";

/** Bayar tiap lewat di meja hardcore, dalam chip */
export const BAYAR = 25;
/** Urutan di baris: As paling kecil (1), K paling besar (13). Di deck52, As ditulis 14 dan 2 ditulis 15 */
export const urutan = (c: PCard) =>
  c.rank === 14 ? 1 : c.rank === 15 ? 2 : c.rank;
/** Ujung bawah dan atas tiap lambang di meja; null = 7-nya belum keluar */
export type Baris = [number, number] | null;
export const bisa = (c: PCard, baris: Baris[]) => {
  const r = baris[c.suit],
    n = urutan(c);
  return r ? n === r[0] - 1 || n === r[1] + 1 : n === 7;
};
