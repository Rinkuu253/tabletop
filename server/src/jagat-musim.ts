// Empat musim di Jagat Rempah: tiap musim sebagian barang panennya naik atau turun sedikit, dan satu wilayah jadi lebih ramah.
// Urutannya tetap dan terlihat sejak awal, jadi bisa direncanakan. Dipakai server dan client.
import { GURUN, OASE, PLAIN, RIMBA } from "./jagat-lingkungan.js";
import {
  BATU,
  CENGKIH,
  DOMBA,
  GARAM,
  gridOf,
  icy,
  KAYU,
  PADI,
  PALA,
  SEASON_IDS,
  type RempahMap,
  type SeasonId,
  type SizeId,
} from "./rempah-map.js";

/** Lama satu musim dalam putaran */
export const YEAR_PART = 5;
/** up: kampung panen 2, sebanyak bandar. down: bandar dan keraton cuma panen 1, sebanyak kampung. land: wilayah yang sedang ramah, dan untungnya */
export interface Iklim {
  name: string;
  up: number[];
  down: number[];
  land: string;
  perk: string;
  note?: string;
}
export const MUSIM: Record<SeasonId, Iklim> = {
  semi: {
    name: "Semi",
    up: [PADI, DOMBA],
    down: [GARAM],
    land: "Rimba",
    perk: "Jalur di tepi rimba tidak butuh kayu tambahan.",
  },
  panas: {
    name: "Panas",
    up: [GARAM, BATU],
    down: [PADI],
    land: "Kutub",
    perk: "Es mencair: bandar dan keraton di kutub panen penuh.",
    note: "Padi di tepi sungai tetap panen penuh.",
  },
  gugur: {
    name: "Gugur",
    up: [CENGKIH, PALA],
    down: [DOMBA],
    land: "Gurun",
    perk: "Pasirnya sejuk: karavan di gurun jalan secepat biasa.",
  },
  salju: {
    name: "Salju",
    up: [KAYU],
    down: [CENGKIH, PALA],
    land: "Sungai",
    perk: "Sungai membeku: jalur di atasnya tidak butuh kayu tambahan.",
  },
};
/** Musim yang tidak pernah berganti: salju di Jagat Beku, panas di Jagat Gersang */
const BEKU = {
  ...MUSIM.salju,
  name: "Salju Abadi",
  down: [PADI, DOMBA, CENGKIH, PALA],
  land: "Laut dan sungai",
  perk: "Membeku semua: jalur di atas laut cuma 1 kayu, dan sungai tidak butuh kayu tambahan.",
};
const GERSANG: Iklim = {
  name: "Panas Abadi",
  up: [GARAM, BATU],
  down: [PADI],
  land: "Oasis dan sungai",
  perk: "Padi yang menempel ke sungai atau oasis dipanen 2 oleh semua bangunan.",
};
export const musimOf = (size: SizeId, id: SeasonId): Iklim =>
  icy(size) ? BEKU : size === "gersang" ? GERSANG : MUSIM[id];
/** first: musim pertama ronde ini. left: sisa putaran termasuk yang sekarang */
export interface Musim {
  id: SeasonId;
  next: SeasonId;
  /** 0 = tidak pernah berganti */ left: number;
}
/** Peta yang musimnya tetap */
export const alwaysAt = (size: SizeId): SeasonId | null =>
  icy(size) ? "salju" : size === "gersang" ? "panas" : null;
export function musimAt(first: number, round: number): Musim {
  const n = Math.max(0, round - 1),
    k = first + Math.floor(n / YEAR_PART);
  return {
    id: SEASON_IDS[k % 4],
    next: SEASON_IDS[(k + 1) % 4],
    left: YEAR_PART - (n % YEAR_PART),
  };
}
/** Petak yang menempel ke sungai */
export const watered = (map: RempahMap, c: number) => {
  const { edges } = gridOf(map.size).cells[c];
  return !!map.river?.some((r) => r.some((e) => edges.includes(e)));
};
/** 1 = sedang naik, -1 = sedang turun, 0 = biasa */
export function swing(
  map: RempahMap,
  id: SeasonId | null | undefined,
  c: number,
): number {
  if (!id) return 0;
  const { up, down } = musimOf(map.size, id),
    good = map.good[c];
  if (map.size === "gersang" && good === PADI)
    return watered(map, c) ||
      gridOf(map.size).cells[c].near.some((d) => map.terrain?.[d] === OASE)
      ? 1
      : -1;
  return up.includes(good)
    ? 1
    : down.includes(good) && !(id === "panas" && watered(map, c))
      ? -1
      : 0;
}
/** Peta untuk menghitung harga jalur dan jalannya karavan: wilayah yang sedang ramah tidak dihitung menyulitkan */
export function eased(
  map: RempahMap,
  id: SeasonId | null | undefined,
): RempahMap {
  const drop = (kind: number) => ({
    ...map,
    terrain: map.terrain?.map((t) => (t === kind ? PLAIN : t)),
  });
  return !map.terrain?.length
    ? map
    : id === "semi"
      ? drop(RIMBA)
      : id === "gugur"
        ? drop(GURUN)
        : id === "salju"
          ? { ...map, river: map.river && [] }
          : map;
}
