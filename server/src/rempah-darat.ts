// Aturan tambahan di darat Jalur Rempah: petak yang bisa capek dan pulih, gunung meletus, tikus, demam rempah, dan peti asing. Masing-masing bisa dinyalakan sendiri.
// Peristiwa yang dipilih sendiri tiap pemain (taruhan, lelang) juga menaruh angkanya di sini. Dipakai server dan client.
import { chance, hasSea, type Goods, type SizeId } from "./rempah-map.js";

/** Panen sekian kali menurunkan angka petak satu tingkat; angka yang tidak keluar selama sekian putaran naik satu tingkat */
export const wearOf = (players: number) => (players > 4 ? 5 : 3), idleOf = (players: number, size: SizeId) => (players <= 4 && hasSea(size) ? 5 : 4);
/** Gunung mulai berasap tiap sekian putaran, pertama kali di putaran ini */
export const SMOKE_EVERY = 5, SMOKE_FIRST = 3;
/** Tikus datang di putaran ini. Ongkos mengusirnya ke petak sebelah */
export const RAT_ROUND = 2, SHOO: Goods = [0, 0, 1, 0, 0];
/** Demam rempah berganti barang tiap sekian putaran; paling sedikit sekian yang dijual untuk dapat poinnya */
export const FEVER_EVERY = 3, FEVER_MIN = 3;
/** Harga peti asing dalam koin, dan peluang isinya dari 100. Sisanya kosong */
export const CHEST = 2, CHEST_ODDS = { satu: 35, dua: 20, tiga: 10, kartu: 5 };
/** Taruhan panen: ongkosnya, dan hadiahnya. Makin jarang angkanya, makin besar */
export const BET = 1, prize = (n: number) => 7 - chance(n);
/** Lelang tanah: petak pemenangnya naik sekian tingkat */
export const LOT_STEPS = 2;

export interface Land {
  /** Per petak: sudah berapa kali panen sejak angkanya terakhir turun, dan berapa putaran angkanya tidak keluar */
  wear: number[]; idle: number[];
  /** Petak tikus, -1 = belum datang */
  rat: number;
  /** Gunung: berasap dulu satu putaran, lalu meletus (ash) satu putaran */
  volcano: { at: number; ash: boolean } | null;
}
export interface Fair { hot: number; since: number; /** Per pemain: sudah menjual berapa ke pasar */ sold: number[] }
