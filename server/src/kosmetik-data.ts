// Kosmetik: daftar item, harga, peluang peti, dan rumus poin. Dipakai server dan client, jadi tanpa import runtime.
import type { BotLevel } from "./bots.js";
import type { GameId } from "./protocol.js";

export const TIERS = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
] as const;
export type Tier = (typeof TIERS)[number];
/** `odds` = peluang dasar (jumlahnya 1), `dust` = serpihan dari item dobel, `cost` = harga tukarnya */
export const TIER: Record<
  Tier,
  { name: string; odds: number; dust: number; cost: number }
> = {
  common: { name: "Common", odds: 0.5, dust: 5, cost: 30 },
  uncommon: { name: "Uncommon", odds: 0.29, dust: 10, cost: 60 },
  rare: { name: "Rare", odds: 0.14, dust: 25, cost: 150 },
  epic: { name: "Epic", odds: 0.055, dust: 80, cost: 450 },
  legendary: { name: "Legendary", odds: 0.015, dust: 250, cost: 1200 },
};
/** Harga satu peti, dan poin terbanyak yang bisa didapat dalam sehari (WIB) */
export const CASE_PRICE = 100,
  DAY_CAP = 900,
  FIRST_BONUS = 50;
/** Bonus ronde pertama hanya untuk ronde yang sungguhan; langsung menyerah tidak dihitung */
export const FIRST_LEAST = 10;
/** Jaminan: paling lambat di peti ke sekian sejak yang terakhir */
export const EPIC_BY = 15,
  LEGENDARY_BY = 60;

export const SLOTS = {
  punggung: "Punggung kartu",
  uno: "Kartu Sikat",
  rumah: "Rumah Tuan Tanah",
  pion: "Pion",
  dadu: "Dadu",
  bingkai: "Bingkai nama",
  warga: "Warga Bangun Kampung",
  piring: "Piring Nasi Padang",
  alas: "Alas Juragan Permata",
  catur: "Buah catur",
  stik: "Stik billiard",
  kampung: "Kampung Rempah",
  kapal: "Kapal Jagat",
  karavan: "Karavan Jagat",
} as const;
export type Slot = keyof typeof SLOTS;
export interface Item {
  id: string;
  slot: Slot;
  tier: Tier;
  name: string;
}
/** Yang sedang dipakai satu pemain */
export type Outfit = Partial<Record<Slot, string>>;

const set = (slot: Slot, tiers: Partial<Record<Tier, string[]>>): Item[] =>
  TIERS.flatMap((tier) =>
    (tiers[tier] ?? []).map((name) => ({
      id: `${slot}-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`,
      slot,
      tier,
      name,
    })),
  );
/** Id item tersimpan di koleksi pemain: nama yang sudah dirilis jangan diganti */
export const ITEMS: Item[] = [
  ...set("punggung", {
    common: ["Gingham", "Garis Pantai", "Polkadot"],
    uncommon: ["Batik Kawung", "Ubin Tegel"],
    rare: ["Mega Mendung", "Neon Arcade"],
    epic: ["Galaksi"],
    legendary: ["Naga Emas"],
  }),
  ...set("uno", {
    common: ["Krayon", "Kertas Lipat"],
    uncommon: ["Piksel", "Kain Perca"],
    rare: ["Kaca Patri"],
    epic: ["Hologram"],
    legendary: ["Lava"],
  }),
  ...set("rumah", {
    common: ["Bata", "Kayu", "Tenda"],
    uncommon: ["Joglo", "Kos-kosan"],
    rare: ["Rumah Gadang"],
    epic: ["Rumah Permen"],
    legendary: ["Istana Awan"],
  }),
  ...set("pion", {
    common: ["Kancing", "Tutup Botol"],
    uncommon: ["Ayam Jago"],
    rare: ["Bajaj", "Ondel-ondel"],
    epic: ["Komodo"],
  }),
  ...set("dadu", {
    common: ["Kayu", "Marmer"],
    uncommon: ["Semangka", "Es Batu"],
    rare: ["Neon"],
    epic: ["Kristal Petir"],
    legendary: ["Emas Murni"],
  }),
  ...set("bingkai", {
    common: ["Garis Putus", "Pita"],
    uncommon: ["Daun Tropis"],
    rare: ["Lampu Pasar Malam"],
    epic: ["Ombak Samudra"],
  }),
  ...set("warga", {
    common: ["Caping", "Peci"],
    uncommon: ["Blangkon"],
    rare: ["Hansip"],
    epic: ["Pendekar"],
    legendary: ["Raja Kampung"],
  }),
  ...set("piring", {
    common: ["Seng Lurik", "Rotan"],
    uncommon: ["Daun Pisang"],
    rare: ["Keramik Biru"],
    epic: ["Songket Merah"],
    legendary: ["Piring Sultan"],
  }),
  ...set("alas", {
    common: ["Beludru Hijau", "Tikar Pandan"],
    uncommon: ["Tenun Ikat"],
    rare: ["Marmer Hitam"],
    epic: ["Langit Malam"],
    legendary: ["Peti Harta"],
  }),
  ...set("catur", {
    common: ["Kayu Jati", "Plastik Warung"],
    uncommon: ["Giok"],
    rare: ["Es dan Arang"],
    epic: ["Neon Siber"],
    legendary: ["Emas Keraton"],
  }),
  ...set("stik", {
    common: ["Bambu", "Cat Merah"],
    uncommon: ["Karbon"],
    rare: ["Belang Zebra"],
    epic: ["Petir Biru"],
    legendary: ["Sisik Naga"],
  }),
  ...set("kampung", {
    common: ["Tenda Pedagang", "Lumbung"],
    uncommon: ["Joglo Pesisir"],
    rare: ["Gadang Rempah", "Menara Suar"],
    epic: ["Candi Batu"],
    legendary: ["Istana Karang"],
  }),
  ...set("kapal", {
    common: ["Rakit Bambu", "Sampan Nelayan"],
    uncommon: ["Pinisi"],
    rare: ["Kora-kora"],
    epic: ["Jung Naga"],
    legendary: ["Kapal Emas"],
  }),
  ...set("karavan", {
    common: ["Pikulan", "Sepeda Onthel"],
    uncommon: ["Delman"],
    rare: ["Unta Gurun"],
    epic: ["Gajah Raja"],
    legendary: ["Kereta Kencana"],
  }),
];
export const itemOf = (id: string) => ITEMS.find((x) => x.id === id);

/** Sudah berapa peti sejak Epic (atau Legendary) dan sejak Legendary terakhir */
export interface Pity {
  epic: number;
  legendary: number;
}
/** Mengundi satu peti. `rng` menghasilkan 0 sampai kurang dari 1 */
export function draw(
  pity: Pity,
  rng: () => number,
): { item: Item; pity: Pity } {
  const now = { epic: pity.epic + 1, legendary: pity.legendary + 1 };
  let tier: Tier = "legendary",
    left = rng();
  for (const t of TIERS) {
    if (left < TIER[t].odds) {
      tier = t;
      break;
    }
    left -= TIER[t].odds;
  }
  if (now.legendary >= LEGENDARY_BY) tier = "legendary";
  else if (now.epic >= EPIC_BY && tier !== "legendary") tier = "epic";
  const pool = ITEMS.filter((x) => x.tier === tier);
  return {
    item: pool[Math.floor(rng() * pool.length)],
    pity: {
      epic: tier === "epic" || tier === "legendary" ? 0 : now.epic,
      legendary: tier === "legendary" ? 0 : now.legendary,
    },
  };
}

/** Perkiraan lama satu permainan dalam menit; yang tidak tercantum 20 menit */
const MINUTES: Partial<Record<GameId, number | Record<string, number>>> = {
  gundu: 5,
  xox: 5,
  labirin: 10,
  balik: 10,
  macanan: 10,
  surakarta: 10,
  capsa: 10,
  gaple: 10,
  qiuqiu: 20,
  ceme: 10,
  remi: 10,
  cangkul: 10,
  sevens: 10,
  congklak: 10,
  ular: 10,
  kapal: 10,
  bola: 10,
  blackjack: 10,
  rempah: 45,
  jagat: 45,
  padang: { 3: 10, 2: 5 },
  bom: { normal: 10, kilat: 5 },
  truf: { 4: 10, 8: 20, 13: 30 },
  empatsatu: { 1: 5, 5: 20, 10: 30 },
  samgong: { 1: 5, 2: 10, 3: 15 },
  susun: { 3: 5, 5: 10, 8: 15 },
  ludo: { cepat: 20, normal: 30 },
  kampung: { normal: 20, kilat: 10 },
  permata: { normal: 20, kilat: 10 },
  duel: { normal: 10, kilat: 5 },
  golf: { 3: 5, 6: 10, 9: 15 },
  boling: { 5: 10, 10: 20 },
};
export function minutesOf(id: GameId, mode: string): number {
  if (id === "satu")
    return mode.endsWith("-500") ? 45 : mode.endsWith("-200") ? 20 : 10;
  if (id === "juragan") return mode.endsWith("-10") ? 20 : 45;
  if (id === "pool") return { bo1: 10, bo3: 20, bo5: 30 }[mode.slice(-3)] ?? 20;
  const m = MINUTES[id];
  return typeof m === "number" ? m : (m?.[mode] ?? 20);
}

/** Semua kemungkinan lama satu game, dari mode terpendek sampai terpanjang */
export function lengthsOf(id: GameId): number[] {
  const m =
    id === "satu"
      ? [10, 45]
      : id === "juragan"
        ? [20, 45]
        : id === "pool"
          ? [10, 30]
          : (MINUTES[id] ?? 20);
  return typeof m === "number"
    ? [m]
    : [...new Set(Object.values(m))].sort((a, b) => a - b);
}

/** Bobot satu bot dibanding satu orang. "sama" = game yang botnya tidak punya tingkat */
export const BOT_RATE: Record<BotLevel | "sama", number> = {
  pemula: 0.3,
  mudah: 0.4,
  sedang: 0.6,
  sulit: 0.8,
  sama: 0.5,
};
/** Bot di ronde itu. Main lawan bandar tanpa siapa-siapa: n = 0 */
export interface Bots {
  n: number;
  level: keyof typeof BOT_RATE;
}
/** Hasil satu ronde untuk satu pemain manusia.
    Tiap lawan tambahan menambah 10% (paling banyak 50%), dan bot sebesar bobotnya. Tanpa orang lain, semuanya dikali bobot bot, jadi main bareng selalu lebih untung.
    `place` = peringkat di antara manusia; 0 = tidak ada juaranya. Tanpa orang lain: 1 = menang, 0 = tidak */
export function pointsFor(
  minutes: number,
  ms: number,
  people: number,
  place: number,
  bots: Bots = { n: 0, level: "sedang" },
): number {
  const full = Math.min(1, ms / (minutes * 30_000)); // separuh perkiraan lamanya sudah dihitung penuh
  const rank = place === 1 ? 1.5 : place === 2 && people >= 3 ? 1.25 : 1,
    rate = BOT_RATE[bots.level];
  const crowd =
    people < 2
      ? rate * (1 + Math.min(5, Math.max(0, bots.n - 1)) / 10)
      : 1 + Math.min(5, people - 2 + bots.n * rate) / 10;
  return Math.round(minutes * 3 * full * crowd * rank);
}

/** Koleksi seperti yang dilihat pemiliknya */
export interface Koleksi {
  points: number;
  dust: number;
  items: string[];
  worn: Outfit;
  pity: Pity;
  today: number;
  /** Nama akunnya; null = tamu */ akun: string | null;
}
/** Kabar poin di halaman hasil. `why` terisi kalau tidak dapat apa-apa */
export interface Prize {
  n: number;
  first: boolean;
  total: number;
  why?: string;
  /** Tidak ada orang lain di ronde ini, jadi dihitung lawan bot */ alone?: boolean;
}
