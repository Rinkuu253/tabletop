// Desa Nelayan: tempat, bangunan, dan hitungannya. Dipakai server, bot, dan layar, jadi teksnya selalu cocok dengan aturannya.

/** Barang: 0 ikan, 1 kayu, 2 padi. Koin dihitung terpisah, di urutan ke-3 pada Haul */
export const GOODS = ["Ikan", "Kayu", "Padi"] as const;
export type Good = 0 | 1 | 2;
export const GOOD_IDS: Good[] = [0, 1, 2];
/** [ikan, kayu, padi, koin] */
export type Haul = [number, number, number, number];
export const none = (): Haul => [0, 0, 0, 0];
export const WHAT = ["ikan", "kayu", "padi", "koin"] as const;
export const haulText = (h: Haul) =>
  h
    .map((n, i) => (n ? `${n} ${WHAT[i]}` : ""))
    .filter(Boolean)
    .join(", ");

export type PlaceId =
  | "laut"
  | "hutan"
  | "sawah"
  | "pantai"
  | "pasar"
  | "balai"
  | "teluk"
  | "bakau"
  | "tambak"
  | "ladang"
  | "tamu"
  | "pelabuhan"
  | "tukang"
  | "pesta";
export interface Place {
  name: string;
  /** gain = ambil hasil, pick = pilih 1 barang, sell = jual barang sejenis, build = bangun, feast = tukar makanan jadi poin */
  kind: "gain" | "pick" | "sell" | "build" | "feast";
  about: string;
  gain?: Haul;
  /** sell: koin per barang, dan paling banyak berapa barang */
  price?: number;
  most?: number;
  /** build: kayu yang dipotong */
  off?: number;
}
export const PLACES: Record<PlaceId, Place> = {
  laut: {
    name: "Laut",
    kind: "gain",
    gain: [2, 0, 0, 0],
    about: "Melaut, dapat 2 ikan.",
  },
  hutan: {
    name: "Hutan",
    kind: "gain",
    gain: [0, 2, 0, 0],
    about: "Menebang, dapat 2 kayu.",
  },
  sawah: {
    name: "Sawah",
    kind: "gain",
    gain: [0, 0, 2, 0],
    about: "Memanen, dapat 2 padi.",
  },
  pasar: {
    name: "Pasar",
    kind: "sell",
    price: 1,
    most: 4,
    about: "Jual sampai 4 barang sejenis, 1 koin tiap barang.",
  },
  balai: { name: "Balai Desa", kind: "build", about: "Bangun satu bangunan." },
  pantai: {
    name: "Pantai",
    kind: "pick",
    about: "Pilih 1 ikan, 1 kayu, atau 1 padi. Selalu bisa dipakai siapa saja.",
  },
  teluk: {
    name: "Teluk Tenang",
    kind: "gain",
    gain: [2, 0, 0, 0],
    about: "Tempat ikan kedua, dapat 2 ikan.",
  },
  bakau: {
    name: "Hutan Bakau",
    kind: "gain",
    gain: [1, 1, 0, 0],
    about: "Dapat 1 ikan dan 1 kayu.",
  },
  tambak: {
    name: "Tambak",
    kind: "gain",
    gain: [1, 0, 1, 0],
    about: "Dapat 1 ikan dan 1 padi.",
  },
  ladang: {
    name: "Ladang",
    kind: "gain",
    gain: [0, 1, 1, 0],
    about: "Dapat 1 kayu dan 1 padi.",
  },
  tamu: {
    name: "Tamu Kota",
    kind: "gain",
    gain: [0, 0, 0, 2],
    about: "Antar tamu berkeliling, dapat 2 koin.",
  },
  pelabuhan: {
    name: "Pelabuhan",
    kind: "sell",
    price: 2,
    most: 3,
    about: "Jual sampai 3 barang sejenis, 2 koin tiap barang.",
  },
  tukang: {
    name: "Tukang Kapal",
    kind: "build",
    off: 1,
    about: "Bangun satu bangunan, kayunya lebih murah 1.",
  },
  pesta: {
    name: "Pesta Desa",
    kind: "feast",
    about: "Hidangkan 2 ikan dan 2 padi, dapat 5 poin. Boleh berkali-kali.",
  },
};
/** Selalu ada sejak awal */
export const BASE: PlaceId[] = [
  "laut",
  "hutan",
  "sawah",
  "pantai",
  "pasar",
  "balai",
];
/** Satu dibuka tiap putaran, urutannya diacak */
export const LATER: PlaceId[] = [
  "teluk",
  "bakau",
  "tambak",
  "ladang",
  "tamu",
  "pelabuhan",
  "tukang",
  "pesta",
];
export const FEAST: Haul = [2, 0, 2, 0];
export const FEAST_POINTS = 5;

export type BuildId =
  | "rumah"
  | "dermaga"
  | "lumbung"
  | "bengkel"
  | "warung"
  | "perahu"
  | "adat"
  | "mercusuar";
export interface Building {
  name: string;
  cost: Haul;
  points: number;
  about: string;
}
export const BUILDINGS: Record<BuildId, Building> = {
  rumah: {
    name: "Rumah",
    cost: [0, 3, 1, 0],
    points: 2,
    about: "Wargamu jadi 4 mulai putaran depan.",
  },
  dermaga: {
    name: "Dermaga",
    cost: [1, 2, 0, 0],
    points: 2,
    about: "Tiap kali dapat ikan, tambah 1.",
  },
  lumbung: {
    name: "Lumbung",
    cost: [0, 2, 1, 0],
    points: 2,
    about: "Tiap kali dapat padi, tambah 1.",
  },
  bengkel: {
    name: "Bengkel Kayu",
    cost: [0, 2, 0, 2],
    points: 2,
    about: "Tiap kali dapat kayu, tambah 1.",
  },
  warung: {
    name: "Warung",
    cost: [2, 2, 0, 0],
    points: 3,
    about: "Tiap malam dapat 1 koin.",
  },
  perahu: {
    name: "Perahu Besar",
    cost: [0, 4, 0, 2],
    points: 6,
    about: "Hanya poin.",
  },
  adat: {
    name: "Rumah Adat",
    cost: [2, 3, 2, 0],
    points: 10,
    about: "Hanya poin.",
  },
  mercusuar: {
    name: "Mercusuar",
    cost: [0, 6, 0, 5],
    points: 11,
    about: "Hanya poin.",
  },
};
export const BUILD_IDS = Object.keys(BUILDINGS) as BuildId[];
/** Poin tambahan untuk yang pertama membangun */
export const FIRST_BONUS = 2;
export const COINS_PER_POINT = 3;
export const HUNGER = 3;
export const WARGA = 3;
export const PILE_MAX = 3;
/** Koin awal menurut urutan jalan di putaran pertama: yang jalan belakangan dapat modal lebih. Angkanya dari simulasi bot */
export const START_COINS: Record<number, number[]> = {
  2: [1, 2],
  3: [1, 3, 6],
  4: [1, 6, 5, 2],
};
export const roundsOf = (mode: string) => (mode === "kilat" ? 6 : 8);
/** Mejanya ramai: Balai Desa muat dua warga mulai 3 pemain, Laut, Hutan, dan Sawah juga kalau berempat */
export const capOf = (id: PlaceId, players: number) =>
  (id === "balai" && players > 2) ||
  ((id === "laut" || id === "hutan" || id === "sawah") && players > 3)
    ? 2
    : 1;

export interface Purse {
  goods: [number, number, number];
  coin: number;
  built: BuildId[];
}
/** Biaya di tempat ini: Tukang Kapal memotong kayu */
export const costAt = (b: BuildId, at: PlaceId): Haul => {
  const c = [...BUILDINGS[b].cost] as Haul;
  c[1] = Math.max(0, c[1] - (PLACES[at].off ?? 0));
  return c;
};
export const canPay = (p: Purse, c: Haul) =>
  GOOD_IDS.every((g) => p.goods[g] >= c[g]) && p.coin >= c[3];
export const missing = (p: Purse, c: Haul): Haul => [
  Math.max(0, c[0] - p.goods[0]),
  Math.max(0, c[1] - p.goods[1]),
  Math.max(0, c[2] - p.goods[2]),
  Math.max(0, c[3] - p.coin),
];
/** Hasil yang benar-benar didapat pemain ini, setelah tambahan dari bangunannya */
export function yieldFor(p: { built: BuildId[] }, gain: Haul): Haul {
  const h = [...gain] as Haul;
  if (h[0] && p.built.includes("dermaga")) h[0]++;
  if (h[1] && p.built.includes("bengkel")) h[1]++;
  if (h[2] && p.built.includes("lumbung")) h[2]++;
  return h;
}
/** Siapa makan apa: tiap warga 1 ikan atau padi, diambil dari tumpukan yang paling banyak dulu */
export function meal(goods: readonly number[], mouths: number) {
  let ikan = 0,
    padi = 0;
  for (let i = 0; i < mouths; i++) {
    const a = goods[0] - ikan,
      b = goods[2] - padi;
    if (a <= 0 && b <= 0) break;
    if (a > b) ikan++;
    else padi++;
  }
  return { ikan, padi, short: mouths - ikan - padi };
}
