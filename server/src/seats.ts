import type { GameId } from "./protocol.js";

/** Jumlah pemain [paling sedikit, paling banyak]; dipakai room dan menu pemilihan game */
export const SEATS: Record<GameId, [number, number]> = {
  satu: [2, 6], capsa: [2, 4], blackjack: [1, 6], juragan: [2, 4], rempah: [2, 4], mahjong: [4, 4], gaple: [2, 4], remi: [2, 4], cangkul: [2, 5], poker: [2, 6],
  werewolf: [6, 12], gambar: [3, 8],
  ludo: [2, 4], congklak: [2, 2], xox: [2, 2], ular: [2, 6], pool: [2, 2], bola: [2, 2],
  catur: [2, 2], kapal: [2, 2], halma: [2, 6],
  bom: [2, 6],
  truf: [4, 4], empatsatu: [2, 4],
  pasar: [2, 5], bohong: [3, 6], receh: [3, 10],
};
export const seatsText = (id: GameId) => { const [a, b] = SEATS[id]; return a === b ? `${a}` : `${a}-${b}`; };
