// Ikan, lokasi, pancingan, dan hitungan Mancing. Dipakai server dan client.
// Ikan dan beratnya selalu diundi di server; di browser cuma tarik-ulurnya.

export const TIERS = ["biasa", "lumayan", "langka", "epik", "legenda"] as const;
export type Tier = (typeof TIERS)[number];
export const TIER: Record<
  Tier,
  {
    name: string;
    color: string;
    /** Bobot undian ikan */
    fish: number;
    coins: number;
    /** Bobot undian pancingan di gacha */
    rod: number;
    /** Seberapa keras ikannya melawan, 0 sampai 1 */
    fight: number;
  }
> = {
  biasa: {
    name: "Biasa",
    color: "#9fb0c6",
    fish: 60,
    coins: 5,
    rod: 48,
    fight: 0.1,
  },
  lumayan: {
    name: "Lumayan",
    color: "#5fd08a",
    fish: 26,
    coins: 12,
    rod: 30,
    fight: 0.3,
  },
  langka: {
    name: "Langka",
    color: "#56a8ff",
    fish: 10,
    coins: 30,
    rod: 15,
    fight: 0.5,
  },
  epik: {
    name: "Epik",
    color: "#c58bff",
    fish: 3.4,
    coins: 90,
    rod: 5.5,
    fight: 0.72,
  },
  legenda: {
    name: "Legenda",
    color: "#ffc24b",
    fish: 0.6,
    coins: 300,
    rod: 1.5,
    fight: 0.95,
  },
};

export type Bentuk =
  | "ikan"
  | "pipih"
  | "panjang"
  | "lele"
  | "buntal"
  | "pari"
  | "todak"
  | "hiu"
  | "cumi"
  | "sampah";

export interface Fish {
  id: string;
  name: string;
  tier: Tier;
  /** Berat dalam gram */
  min: number;
  max: number;
  shape: Bentuk;
  c1: string;
  c2: string;
}
const f = (
  id: string,
  name: string,
  tier: Tier,
  min: number,
  max: number,
  shape: Bentuk,
  c1: string,
  c2: string,
): Fish => ({ id, name, tier, min, max, shape, c1, c2 });

export interface Spot {
  id: string;
  name: string;
  /** Terbuka setelah sebanyak ini ikan pernah didapat */
  need: number;
  fish: Fish[];
}
export const SPOTS: Spot[] = [
  {
    id: "empang",
    name: "Empang Pak RT",
    need: 0,
    fish: [
      f("sepat", "Sepat", "biasa", 20, 120, "pipih", "#8a9a6b", "#c9d3a0"),
      f("mujair", "Mujair", "biasa", 100, 800, "ikan", "#6d7f86", "#b8c7c4"),
      f("cere", "Cere", "biasa", 2, 15, "ikan", "#b9a36a", "#e8dcae"),
      f("lele", "Lele", "lumayan", 150, 2500, "lele", "#4b4a55", "#8d8794"),
      f("nila", "Nila", "lumayan", 200, 2000, "pipih", "#c96f5a", "#f0b99b"),
      f("gurame", "Gurame", "langka", 500, 6000, "pipih", "#7b8f9c", "#d9b98a"),
      f("koi", "Koi Nyasar", "epik", 800, 9000, "ikan", "#f26b3a", "#fdf3e7"),
      f(
        "raja-lele",
        "Raja Lele Empang",
        "legenda",
        8000,
        30000,
        "lele",
        "#c99a2e",
        "#ffe39a",
      ),
    ],
  },
  {
    id: "sungai",
    name: "Sungai Deras",
    need: 25,
    fish: [
      f("wader", "Wader", "biasa", 5, 60, "ikan", "#a7b4bd", "#eef3f5"),
      f("tawes", "Tawes", "biasa", 100, 1500, "ikan", "#97a3a0", "#dfe6dc"),
      f("nilem", "Nilem", "biasa", 80, 900, "ikan", "#5d7a63", "#a9c29f"),
      f("baung", "Baung", "lumayan", 200, 5000, "lele", "#8a7446", "#cdb67c"),
      f("patin", "Patin", "lumayan", 500, 12000, "lele", "#6c7f99", "#cfd9e8"),
      f(
        "hampala",
        "Hampala",
        "langka",
        500,
        7000,
        "ikan",
        "#c28f3d",
        "#f4d58a",
      ),
      f("sidat", "Sidat", "epik", 1000, 15000, "panjang", "#4d5b3a", "#b7b56a"),
      f(
        "arwana",
        "Arwana Merah",
        "legenda",
        2000,
        9000,
        "todak",
        "#d8432f",
        "#ffb15c",
      ),
    ],
  },
  {
    id: "teluk",
    name: "Teluk Karang",
    need: 100,
    fish: [
      f("kembung", "Kembung", "biasa", 60, 300, "ikan", "#3f8f9e", "#d6eef0"),
      f(
        "baronang",
        "Baronang",
        "biasa",
        100,
        1500,
        "pipih",
        "#c2a43a",
        "#f3e3a0",
      ),
      f("buntal", "Buntal", "biasa", 100, 1200, "buntal", "#d8b45a", "#fff1c9"),
      f(
        "kakap",
        "Kakap Merah",
        "lumayan",
        500,
        9000,
        "ikan",
        "#d9524a",
        "#f7b2a0",
      ),
      f(
        "cumi",
        "Cumi Jumbo",
        "lumayan",
        200,
        6000,
        "cumi",
        "#c98aa8",
        "#f3d3e1",
      ),
      f(
        "kerapu",
        "Kerapu Macan",
        "langka",
        1000,
        25000,
        "ikan",
        "#8b6a4a",
        "#e2c59c",
      ),
      f(
        "pari",
        "Pari Totol",
        "epik",
        3000,
        60000,
        "pari",
        "#46608a",
        "#9ec3ff",
      ),
      f(
        "napoleon",
        "Napoleon Raksasa",
        "legenda",
        20000,
        180000,
        "pipih",
        "#1f9e93",
        "#9cf0d6",
      ),
    ],
  },
  {
    id: "palung",
    name: "Palung Gelap",
    need: 300,
    fish: [
      f("layur", "Layur", "biasa", 200, 3000, "panjang", "#aab6c4", "#f2f6fa"),
      f("tongkol", "Tongkol", "biasa", 500, 7000, "ikan", "#2f5678", "#b9d3e6"),
      f(
        "cakalang",
        "Cakalang",
        "biasa",
        1000,
        18000,
        "ikan",
        "#35507d",
        "#c7d2ee",
      ),
      f(
        "tuna",
        "Tuna Sirip Kuning",
        "lumayan",
        5000,
        150000,
        "ikan",
        "#28508f",
        "#ffd34d",
      ),
      f(
        "todak",
        "Todak",
        "lumayan",
        8000,
        200000,
        "todak",
        "#3b4f7c",
        "#aebfe8",
      ),
      f(
        "marlin",
        "Marlin Biru",
        "langka",
        30000,
        500000,
        "todak",
        "#2448b8",
        "#8fc2ff",
      ),
      f(
        "hiu",
        "Hiu Paus Kecil",
        "epik",
        200000,
        900000,
        "hiu",
        "#4a6279",
        "#cfe0ea",
      ),
      f(
        "coelacanth",
        "Raja Laut",
        "legenda",
        30000,
        95000,
        "ikan",
        "#6a3fb5",
        "#e7c6ff",
      ),
    ],
  },
];

export const JUNK: Fish[] = [
  f("sandal", "Sandal Jepit", "biasa", 80, 250, "sampah", "#2f9e6e", "#f2f2f2"),
  f("kaleng", "Kaleng Bekas", "biasa", 20, 90, "sampah", "#b9c2cc", "#d9534f"),
  f(
    "sepatu",
    "Sepatu Butut",
    "biasa",
    250,
    900,
    "sampah",
    "#7a5136",
    "#c9a27c",
  ),
  f("ban", "Ban Motor", "biasa", 2000, 5000, "sampah", "#2b2f36", "#8b93a1"),
];
/** Peluang yang tersangkut ternyata sampah */
export const JUNK_ODDS = 0.06;

const ALL = [...SPOTS.flatMap((s) => s.fish), ...JUNK];
export const fishOf = (id: string) => ALL.find((x) => x.id === id);
export const spotOf = (id: string) => SPOTS.find((x) => x.id === id);

export interface Rod {
  id: string;
  name: string;
  tier: Tier;
  /** Tambahan peluang ikan langka ke atas */
  luck: number;
  /** Senar lebih pelan tegang */
  power: number;
  /** Ikan lebih cepat menggigit, termasuk waktu AFK */
  speed: number;
  color: string;
}
const r = (
  id: string,
  name: string,
  tier: Tier,
  luck: number,
  power: number,
  speed: number,
  color: string,
): Rod => ({ id, name, tier, luck, power, speed, color });

export const RODS: Rod[] = [
  r("bambu", "Joran Bambu", "biasa", 0, 0, 0, "#c9a45c"),
  r("jambu", "Ranting Jambu", "biasa", 0.05, 0.03, 0, "#8b5e3c"),
  r("warung", "Pancing Warung", "biasa", 0, 0.03, 0.05, "#e56b4e"),
  r("fiber", "Fiber Biru", "lumayan", 0.1, 0.08, 0.08, "#3d8bfd"),
  r("bapak", "Warisan Bapak", "lumayan", 0.15, 0.12, 0.03, "#4f9e62"),
  r("karbon", "Karbon Hitam", "langka", 0.2, 0.18, 0.12, "#566078"),
  r("rotan", "Rotan Sakti", "langka", 0.35, 0.1, 0.08, "#d98b2b"),
  r("naga", "Joran Naga", "epik", 0.45, 0.28, 0.18, "#e23b55"),
  r("bulan", "Kail Rembulan", "epik", 0.65, 0.16, 0.2, "#b8c4ff"),
  r("samudra", "Tongkat Samudra", "legenda", 0.9, 0.35, 0.3, "#27d3c3"),
  r("emas", "Joran Emas", "legenda", 1.2, 0.3, 0.25, "#ffcc33"),
];
export const STARTER = "bambu";
export const rodOf = (id: string) => RODS.find((x) => x.id === id);

export const LEVEL_MAX = 5;
/** Tiap tingkat di atas 1 menambah seperlima kemampuan dasarnya, plus sedikit untuk joran polos */
export function statsOf(rod: Rod, level: number) {
  const up = Math.max(0, Math.min(LEVEL_MAX, level) - 1);
  const grow = (x: number) => x * (1 + up * 0.2) + up * 0.01;
  return {
    luck: grow(rod.luck),
    power: Math.min(0.55, grow(rod.power)),
    speed: Math.min(0.5, grow(rod.speed)),
  };
}

export const GACHA_PRICE = 150;
/** Paling lambat tarikan ke sekian pasti epik ke atas */
export const PITY = 25;
/** Paling lambat tarikan ke sekian pasti legenda */
export const PITY_LEGEND = 80;
/** Sekali tarik sepuluh lebih murah */
export const TEN_PRICE = GACHA_PRICE * 9;
/** Serpihan dari joran yang sudah dipunya */
export const SHARDS: Record<Tier, number> = {
  biasa: 5,
  lumayan: 10,
  langka: 25,
  epik: 60,
  legenda: 150,
};
const UPGRADE: Record<Tier, number> = {
  biasa: 10,
  lumayan: 15,
  langka: 30,
  epik: 60,
  legenda: 120,
};
/** Serpihan untuk naik dari tingkat ini ke berikutnya */
export const upgradeCost = (rod: Rod, level: number) =>
  UPGRADE[rod.tier] * level;

export const AFK_MS = 5 * 60_000;
/** Ember AFK: kalau penuh, ikannya berhenti nyangkut sampai diangkat */
export const AFK_CAP = 24;
/** Jatah ikan AFK sehari (WIB), berapa kali pun diangkat */
export const AFK_DAY = 48;
export const afkEvery = (speed: number) => Math.round(AFK_MS * (1 - speed));
/** Waktu AFK ikan epik dan legenda jauh lebih jarang */
export const AFK_RARE = 0.3;

/** Jeda paling cepat antara gigitan dan ikan terangkat; lebih cepat dari ini pasti bukan orang */
export const REEL_MIN_MS = 1500;

// Tarik-ulur
export interface Reel {
  t: number;
  /** 1 = ikan terangkat, 0 = lepas */
  near: number;
  /** 1 = senar putus */
  strain: number;
}
export const reelStart = (): Reel => ({ t: 0, near: 0.25, strain: 0 });
/** Ikan berontak berkala; yang lebih langka lebih sering dan lebih lama */
export function fighting(t: number, fight: number) {
  const every = 3.2 - fight,
    long = 0.55 + fight * 0.45;
  return t > 1 && (t - 1) % every < long;
}
export function reelStep(
  s: Reel,
  pull: boolean,
  dt: number,
  fight: number,
  power: number,
): Reel {
  const wild = fighting(s.t, fight),
    strain = pull
      ? s.strain + dt * (wild ? 0.85 + fight * 0.6 : 0.16) * (1 - power)
      : s.strain - dt * 0.7,
    near =
      s.near +
      dt *
        (pull
          ? wild
            ? 0.03
            : 0.22 * (1 - fight * 0.45)
          : wild
            ? -0.09 * fight
            : -0.035);
  return {
    t: s.t + dt,
    near: Math.max(0, Math.min(1, near)),
    strain: Math.max(0, Math.min(1, strain)),
  };
}
export const reelEnd = (s: Reel) =>
  s.strain >= 1
    ? "putus"
    : s.near >= 1
      ? "dapat"
      : s.near <= 0
        ? "lepas"
        : null;

export const kg = (gram: number) =>
  gram < 1000
    ? `${gram} g`
    : `${(gram / 1000).toLocaleString("id-ID", { maximumFractionDigits: gram < 10_000 ? 2 : 1 })} kg`;

export interface Kolam {
  coins: number;
  /** Semua ikan yang pernah didapat, untuk membuka lokasi */
  caught: number;
  rod: string;
  rods: Record<string, number>;
  /** id ikan -> [jumlah, gram terberat] */
  book: Record<string, [number, number]>;
  /** Tarikan sejak epik terakhir, dan sejak legenda terakhir */
  pity: number;
  legendPity: number;
  shards: number;
  /** Sisa jatah ikan AFK hari ini */
  afkLeft: number;
  /** max = isi ember kali ini */
  afk: { since: number; spot: string; every: number; max: number } | null;
  /** Jam server, supaya hitungan AFK tidak bergantung jam HP */
  now: number;
  akun: string | null;
}
export interface Catch {
  fish: string;
  gram: number;
  coins: number;
  /** Jenis baru di buku ikan, atau rekor beratmu untuk jenis itu */
  fresh: boolean;
  record: boolean;
}
export interface AfkHaul {
  n: number;
  coins: number;
  /** Jumlah per jenis, yang paling langka dulu */
  fish: { fish: string; n: number; top: number; fresh: boolean }[];
}
export interface Pull {
  rod: string;
  /** 0 kalau joran baru; selain itu serpihan yang didapat */
  shards: number;
}
export interface Rank {
  nama: string;
  value: number;
  fish?: string;
}
export interface Board {
  heavy: Rank[];
  count: Rank[];
}
