// Mode hardcore: poin koleksi dipertaruhkan sebagai chip meja. Semua angka taruhannya ada di sini.
// Dipakai server dan client, jadi tanpa import runtime.
import type { GameId } from "./protocol.js";

/** 1 poin = sekian chip, di semua game */
export const KURS = 5;
/** Batas per hari (WIB), dalam poin: paling banyak kalah dan paling banyak untung bersih. Untung dibatasi supaya akun kedua tidak bisa dipakai memindahkan poin */
export const RUGI_HARIAN = 400,
  UNTUNG_HARIAN = 400;

/** Game yang punya mode hardcore. Dalam poin: `bawa` = paling banyak dibawa ke meja, `paling` = paling sedikit supaya boleh duduk.
    Class gamenya menerima chip tiap kursi sebagai argumen ke-5 `create` di games.ts dan wajib punya `chips()` (game.ts) */
export const TARUHAN: Partial<
  Record<GameId, { bawa: number; paling: number }>
> = {
  poker: { bawa: 200, paling: 40 },
  blackjack: { bawa: 200, paling: 20 },
  samgong: { bawa: 40, paling: 10 },
  susun: { bawa: 40, paling: 20 },
  qiuqiu: { bawa: 200, paling: 40 },
  ceme: { bawa: 200, paling: 20 },
  sevens: { bawa: 100, paling: 10 },
};
