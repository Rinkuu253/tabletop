// Empat musim di Jalur Rempah (opsional): tiap musim ada barang yang panennya dobel dan ada yang mati, lalu ditutup Panen Akbar.
// Dipakai server dan client, supaya harga dan hasil panen di layar selalu sama dengan yang dihitung.
import type { Build, Goods, HapId, SizeId } from "./rempah-map.js";

export type SeasonId = "semi" | "panas" | "gugur" | "salju";
export const SEASON_IDS: SeasonId[] = ["semi", "panas", "gugur", "salju"];
/** double dan dead: nomor barang yang panennya dobel dan yang tidak panen sama sekali */
export const SEASONS: Record<
  SeasonId,
  {
    name: string;
    double: number[];
    dead: number[];
    perk: (sea: boolean) => string;
  }
> = {
  semi: {
    name: "Semi",
    double: [2],
    dead: [1],
    perk: () => "Kampung cuma butuh 1 kayu dan 2 padi, tanpa garam.",
  },
  panas: {
    name: "Panas",
    double: [1],
    dead: [0],
    perk: (sea) =>
      sea
        ? "Jalur laut cuma butuh 1 kayu."
        : "Garam laku 2 banding 1 di pasar.",
  },
  gugur: {
    name: "Gugur",
    double: [3, 4],
    dead: [],
    perk: () => "Perompak ganas: sekali datang merampas 2 barang.",
  },
  salju: {
    name: "Salju",
    double: [0],
    dead: [2, 3, 4],
    perk: () =>
      "Jalur darat cuma butuh 1 kayu, dan lemparan tanpa panen dapat 2 koin.",
  },
};
/** Lama satu musim dalam putaran. Peta besar mainnya lebih lama */
export const seasonLen = (size: SizeId) =>
  size === "besar" || size === "kerajaan" ? 4 : 3;
/** Musim di putaran ini. start: musim pertama ronde itu; left: sisa putaran termasuk yang sekarang, 1 = putaran Panen Akbar */
export interface Season {
  id: SeasonId;
  next: SeasonId;
  left: number;
}
export function seasonAt(start: number, round: number, size: SizeId): Season {
  const len = seasonLen(size),
    n = Math.max(0, round - 1),
    k = start + Math.floor(n / len);
  return {
    id: SEASON_IDS[k % 4],
    next: SEASON_IDS[(k + 1) % 4],
    left: len - (n % len),
  };
}
/** Hasil petak barang ini di musim itu: 0, 1, atau 2 kali */
export const seasonCrop = (s: SeasonId | null, good: number) =>
  !s
    ? 1
    : SEASONS[s].dead.includes(good)
      ? 0
      : SEASONS[s].double.includes(good)
        ? 2
        : 1;
/** Harga yang dimurahkan musim. Untuk jalur ini harga di darat; di laut lihat routeCost */
export const seasonCost = (s: SeasonId | null, what: Build): Goods | null =>
  s === "semi" && what === "kampung"
    ? [1, 0, 2, 0, 0]
    : s === "salju" && what === "jalur"
      ? [1, 0, 0, 0, 0]
      : null;

/** Peristiwa yang juga mengatur panen. Selama Empat musim menyala semuanya digantikan musim, jadi tidak pernah menumpuk atau saling menghapus */
export const SEASON_CLASH: HapId[] = [
  "musim",
  "kemarau",
  "hujan",
  "festival",
  "wereng",
  "lelah",
];
/** Peristiwa lain yang percuma atau berlawanan di satu musim, jadi tidak keluar saat musim itu */
const MOOT: Partial<Record<SeasonId, HapId[]>> = {
  panas: ["badai"],
  gugur: ["patroli"],
  salju: ["gotong"],
};
export const suits = (id: HapId, s: SeasonId | null) =>
  !s || (!SEASON_CLASH.includes(id) && !MOOT[s]?.includes(id));

/** Kapan peristiwa berlaku: biasanya tiap 3 putaran. Dengan Empat musim sekali tiap musim, satu putaran sebelum Panen Akbar supaya tidak bertumpuk */
export const HAP_EVERY = 3;
export function hapTurn(
  round: number,
  s: Pick<Season, "left"> | null,
): "now" | "next" | null {
  if (s) return s.left === 2 ? "now" : s.left === 3 ? "next" : null;
  return round % HAP_EVERY === 0
    ? "now"
    : round % HAP_EVERY === HAP_EVERY - 1
      ? "next"
      : null;
}
/** Berapa putaran lagi peristiwa berikutnya berlaku */
export const hapWait = (
  round: number,
  s: Pick<Season, "left"> | null,
  size: SizeId,
) =>
  s
    ? s.left > 2
      ? s.left - 2
      : s.left - 2 + seasonLen(size)
    : HAP_EVERY - (round % HAP_EVERY);
