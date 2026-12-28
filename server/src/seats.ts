import type { GameId } from "./protocol.js";
import { readJagat } from "./jagat-data.js";
import { readRempah, SIZES } from "./rempah-map.js";

/** Jumlah pemain [paling sedikit, paling banyak]; dipakai room dan menu pemilihan game */
export const SEATS: Record<GameId, [number, number]> = {
  satu: [2, 6],
  capsa: [2, 4],
  blackjack: [1, 6],
  juragan: [2, 4],
  rempah: [2, 6],
  jagat: [4, 6],
  mahjong: [4, 4],
  gaple: [2, 4],
  remi: [2, 4],
  cangkul: [2, 5],
  poker: [2, 6],
  werewolf: [6, 12],
  gambar: [3, 8],
  ludo: [2, 4],
  congklak: [2, 2],
  xox: [2, 2],
  ular: [2, 6],
  pool: [2, 2],
  bola: [2, 2],
  catur: [2, 2],
  macanan: [2, 2],
  surakarta: [2, 2],
  kapal: [2, 2],
  halma: [2, 6],
  kampung: [2, 5],
  bom: [2, 6],
  truf: [4, 4],
  empatsatu: [2, 4],
  pasar: [2, 5],
  bohong: [3, 6],
  receh: [3, 10],
  padang: [2, 6],
  permata: [2, 4],
  duel: [2, 2],
  nelayan: [2, 4],
  kereta: [2, 5],
  front: [6, 6],
  gundu: [2, 2],
  golf: [2, 6],
  boling: [2, 6],
  labirin: [2, 2],
  balik: [2, 2],
  petasan: [2, 4],
};
export const seatsText = (id: GameId) => {
  const [a, b] = SEATS[id];
  return a === b ? `${a}` : `${a}-${b}`;
};
/** Kursi terbanyak di mode ini; peta Jalur Rempah yang kecil tidak muat enam orang */
export const maxFor = (id: GameId, mode: string) =>
  id === "rempah"
    ? SIZES[readRempah(mode).size].seats
    : id === "jagat"
      ? SIZES[readJagat(mode).size].seats
      : SEATS[id][1];
/** Pemain paling sedikit untuk mulai. Tim Jalur Rempah harus sama besar, jadi berempat atau berenam */
export const minFor = (id: GameId, mode: string, seated: number) =>
  id === "rempah" && readRempah(mode).extra.includes("tim")
    ? seated > 4
      ? 6
      : 4
    : SEATS[id][0];
