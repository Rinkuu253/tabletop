// Peta Jalur Rempah: kisi segi enam tiap ukuran, dan pengacak pulau, barang, angka, serta pelabuhannya. Dipakai server dan client.
import { SEASON_CLASH, seasonCost, type SeasonId } from "./rempah-musim.js";
export * from "./rempah-musim.js";
import type { Rng } from "./game.js";
import {
  GURUN,
  KUTUB,
  makeTerrain,
  OASE,
  PLAINLANDS,
  type Lands,
} from "./jagat-lingkungan.js";

const W = Math.sqrt(3);
/** Barang dagangan; nomornya dipakai di mana-mana. Dua yang terakhir cuma ada di Jagat Rempah */
export const GOODS = [
  "Kayu",
  "Garam",
  "Padi",
  "Cengkih",
  "Pala",
  "Batu",
  "Domba",
];
export type Goods = number[];
export const KAYU = 0,
  GARAM = 1,
  PADI = 2,
  CENGKIH = 3,
  PALA = 4,
  BATU = 5,
  DOMBA = 6;
/** Logam: cuma ada di Jagat Rempah, dari petak tambangnya sendiri. Nomornya menyambung sesudah barang dagangan */
export const METALS = ["Besi", "Perunggu", "Perak", "Emas"];
export const ORE = GOODS.length;
/** Barang jadi buatan bengkel di Jagat Rempah; di daftar gabungan letaknya setelah logam */
export const WARE_NAMES = [
  "Perkakas",
  "Gong",
  "Cincin Perak",
  "Kalung Emas",
  "Kain",
  "Arca",
];
export const WARE = ORE + METALS.length;
export const goodName = (g: number): string =>
  g >= WARE ? WARE_NAMES[g - WARE] : g >= ORE ? METALS[g - ORE] : GOODS[g];

/** Peta yang bisa dipilih di Jagat Rempah; yang pertama bawaan */
export const WORLDS = [
  "segara",
  "beku",
  "pulau",
  "gersang",
  "benua",
  "bajak",
] as const;
export type WorldId = (typeof WORLDS)[number];
export type SizeId =
  | "kecil"
  | "sedang"
  | "besar"
  | "kerajaan"
  | /** Cuma Jagat Rempah: peta yang bisa dipilih, dan tiga peta lama untuk ronde yang sudah jalan */ WorldId
  | "raya"
  | "samudra"
  | "jagat";
/** Peta Jagat Rempah */
export const isJagat = (size: SizeId) => size === "jagat" || vast(size);
const BASIC = GOODS.slice(0, BATU);
export const goodsOf = (size: SizeId) => (isJagat(size) ? GOODS : BASIC);
/** Bagian tiap barang dari seluruh petak di Jagat Rempah: bahan bangunan paling banyak, rempah paling jarang */
const SHARE = [27, 20, 23, 17, 17, 25, 21];
/** Banyaknya petak tiap barang; totalnya sama dengan total angka dadunya */
export function tilesOf(size: SizeId): number[] {
  const { per, share = SHARE } = SIZES[size],
    all = per * BASIC.length;
  if (!isJagat(size)) return BASIC.map(() => per);
  const sum = share.reduce((a, b) => a + b, 0),
    out = share.map((n) => Math.floor((n * all) / sum));
  for (let k = 0, left = all - out.reduce((a, b) => a + b, 0); k < left; k++)
    out[[KAYU, BATU, PADI, DOMBA, GARAM, CENGKIH, PALA][k]]++;
  return out;
}
export interface Size {
  name: string;
  about: string;
  /** Paling banyak pemain */
  seats: number;
  cols: number;
  rows: number;
  /** Petak tiap barang: jumlahnya selalu sama, yang diacak cuma letaknya */
  per: number;
  /** Bagian tiap barang di Jagat Rempah, kalau beda dari SHARE */
  share?: number[];
  /** Berapa petak yang memakai tiap angka dadu; totalnya 5 x per */
  nums: Record<number, number>;
  /** Pelabuhan 2:1 tiap barang, dan pelabuhan umum 3:1 */
  own: number;
  any: number;
  /** Pilihan peta: banyaknya petak tiap pulau. Kalau pulaunya cuma satu, laut hanya mengelilinginya dan tidak bisa dilewati jalur */
  shapes: {
    name: string;
    isles: number[];
    straits?: true;
    /** Barang dibagi per pulau: tiap pulau kecil punya beberapa jenis, dan angka bagusnya merata */ blend?: true;
    /** Bidang petanya tidak kotak: luas wilayah tempat pulaunya tumbuh, dalam petak. Di luar pantai cuma tersisa COAST petak laut */ wild?: number;
    /** Punya kutub, gurun, gunung, rimba, dan sungai */ terrain?: Lands;
  }[];
  /** Paling banyak yang bisa dipunya satu pemain */
  stock: { jalur: number; kampung: number; bandar: number };
  /** Tumpukan kartu dikali ini */
  decks: number;
  /** Poin untuk menang; yang pertama jadi bawaan */
  goals: number[];
  /** Target untuk main panjang; buah, kartu, dan batas putarannya ikut diperbanyak */
  long: number[];
  /** Lewat putaran ini, poin terbanyak yang menang */
  last: number;
}
export const SIZES: Record<SizeId, Size> = {
  kecil: {
    name: "Kecil",
    about:
      "Satu daratan, 20 petak. Cepat rebutan tempat, cocok untuk main singkat. Sampai 4 pemain.",
    seats: 4,
    cols: 6,
    rows: 6,
    per: 4,
    own: 1,
    any: 2,
    nums: { 2: 1, 3: 2, 4: 2, 5: 3, 6: 2, 8: 2, 9: 3, 10: 2, 11: 2, 12: 1 },
    shapes: ["Pulau Camar", "Pulau Penyu", "Pulau Kelapa", "Pulau Karang"].map(
      (name) => ({ name, isles: [20] }),
    ),
    stock: { jalur: 15, kampung: 5, bandar: 4 },
    decks: 1,
    goals: [8, 6, 10],
    long: [13, 16],
    last: 60,
  },
  sedang: {
    name: "Sedang",
    about: "Satu daratan, 25 petak. Ukuran biasa. Sampai 4 pemain.",
    seats: 4,
    cols: 7,
    rows: 7,
    per: 5,
    own: 1,
    any: 3,
    nums: { 2: 1, 3: 3, 4: 3, 5: 3, 6: 3, 8: 3, 9: 3, 10: 3, 11: 2, 12: 1 },
    shapes: ["Tanah Muson", "Tanah Hulu", "Tanah Kembang", "Tanah Lontar"].map(
      (name) => ({ name, isles: [25] }),
    ),
    stock: { jalur: 18, kampung: 6, bandar: 5 },
    decks: 1,
    goals: [10, 8, 13],
    long: [16, 20],
    last: 60,
  },
  besar: {
    name: "Besar",
    about:
      "45 petak: satu daratan yang lebih luas dari Sedang, dikelilingi pulau-pulau untuk dirintis. Sampai 6 pemain.",
    seats: 6,
    cols: 8,
    rows: 10,
    per: 9,
    own: 1,
    any: 5,
    nums: { 2: 2, 3: 4, 4: 5, 5: 6, 6: 5, 8: 5, 9: 6, 10: 5, 11: 4, 12: 3 },
    // Daratan utamanya selalu lebih luas dari peta Sedang (25), dan sisanya minimal tiga pulau untuk misi Penjelajah
    shapes: [
      { name: "Empat Saudara", isles: [28, 7, 5, 5] },
      { name: "Benua Tengah", isles: [30, 6, 5, 4] },
      { name: "Tiga Penjaga", isles: [27, 6, 6, 6] },
      { name: "Untaian Panjang", isles: [28, 5, 4, 4, 4] },
    ],
    stock: { jalur: 24, kampung: 8, bandar: 6 },
    decks: 1.5,
    goals: [14, 11, 18],
    long: [22, 26, 36, 46],
    last: 80,
  },
  kerajaan: {
    name: "Kerajaan",
    about:
      "60 petak: daratan paling luas dan pulau paling banyak. Bisa ditambah Keraton, bangunan ketiga. Siapkan waktu yang panjang. Sampai 6 pemain.",
    seats: 6,
    cols: 10,
    rows: 12,
    per: 12,
    own: 2,
    any: 5,
    nums: { 2: 3, 3: 6, 4: 7, 5: 7, 6: 7, 8: 7, 9: 7, 10: 7, 11: 6, 12: 3 },
    // Daratan utamanya selalu lebih luas dari daratan utama Besar
    shapes: [
      { name: "Kerajaan Raya", isles: [36, 7, 6, 6, 5] },
      { name: "Dua Mahkota", isles: [32, 13, 6, 5, 4] },
      { name: "Seribu Pulau", isles: [32, 5, 5, 5, 5, 4, 4] },
      { name: "Tiga Kesultanan", isles: [32, 9, 9, 5, 5] },
    ],
    stock: { jalur: 34, kampung: 11, bandar: 9 },
    decks: 2,
    goals: [20, 15, 26],
    long: [34, 42, 56, 70],
    last: 100,
  },
  // Peta Jagat Rempah sekarang: satu pulau besar dan dua belas pulau kecil, tepi lautnya mengikuti pantai
  segara: {
    name: "Samudra",
    about:
      "200 petak: satu pulau besar dan 12 pulau kecil, dengan kutub, gurun, gunung, rimba, dan sungai. Sebagian besar masih tertutup kabut. Siapkan waktu yang panjang. Sampai 6 pemain.",
    seats: 6,
    cols: 25,
    rows: 22,
    per: 30,
    own: 3,
    any: 12,
    // 150 petak barang, 50 sisanya petak lingkungan yang kosong
    nums: {
      2: 7,
      3: 15,
      4: 17,
      5: 18,
      6: 18,
      8: 18,
      9: 18,
      10: 17,
      11: 15,
      12: 7,
    },
    shapes: [
      {
        name: "Tanah Induk",
        isles: [72, 16, 14, 14, 12, 12, 10, 10, 10, 8, 8, 7, 7],
        straits: true,
        blend: true,
        wild: 296,
        terrain: PLAINLANDS,
      },
    ],
    stock: { jalur: 140, kampung: 40, bandar: 22 },
    decks: 6,
    goals: [120, 100, 150],
    long: [],
    last: 200,
  },
  raya: {
    name: "Jagat Raya",
    about:
      "Semua aturan menyala: monster, jagoan, gurita, tikus, pesanan raja, dan kartu gratis, ditambah semua isi Samudra. Targetnya paling tinggi, jadi paling lama. Sampai 6 pemain.",
    seats: 6,
    cols: 25,
    rows: 22,
    per: 30,
    own: 3,
    any: 12,
    // 150 petak barang, 50 sisanya petak lingkungan yang kosong
    nums: {
      2: 7,
      3: 15,
      4: 17,
      5: 18,
      6: 18,
      8: 18,
      9: 18,
      10: 17,
      11: 15,
      12: 7,
    },
    shapes: [
      {
        name: "Jagat Raya",
        isles: [72, 16, 14, 14, 12, 12, 10, 10, 10, 8, 8, 7, 7],
        straits: true,
        blend: true,
        wild: 296,
        terrain: PLAINLANDS,
      },
    ],
    stock: { jalur: 140, kampung: 40, bandar: 22 },
    decks: 6,
    goals: [120, 100, 150],
    long: [],
    last: 300,
  },
  beku: {
    name: "Jagat Beku",
    about:
      "Lautnya es dan musimnya salju terus. Pangan dan rempah langka, tapi kayu, batu, dan tambang melimpah. Tidak ada kapal: jalur dan karavan menyeberang lewat es. Sampai 6 pemain.",
    seats: 6,
    cols: 25,
    rows: 22,
    per: 30,
    share: [43, 14, 14, 11, 11, 39, 18],
    own: 3,
    any: 12,
    // 150 petak barang, 50 sisanya petak lingkungan yang kosong
    nums: {
      2: 7,
      3: 15,
      4: 17,
      5: 18,
      6: 18,
      8: 18,
      9: 18,
      10: 17,
      11: 15,
      12: 7,
    },
    shapes: [
      {
        name: "Tanah Beku",
        isles: [72, 16, 14, 14, 12, 12, 10, 10, 10, 8, 8, 7, 7],
        straits: true,
        blend: true,
        wild: 296,
        terrain: {
          ...PLAINLANDS,
          poles: [
            { kind: KUTUB, all: 24, bare: 10 },
            { kind: KUTUB, all: 24, bare: 12 },
          ],
          oases: 0,
          icy: true,
        },
      },
    ],
    stock: { jalur: 140, kampung: 40, bandar: 22 },
    decks: 6,
    goals: [120, 100, 150],
    long: [],
    last: 200,
  },
  pulau: {
    name: "Seribu Pulau",
    about:
      "Tidak ada pulau besar, cuma 25 pulau kecil. Kapal berlayar lebih jauh, dan jembatan ke pulau baru jadi kunci. Sampai 6 pemain.",
    seats: 6,
    cols: 29,
    rows: 26,
    per: 33,
    own: 3,
    any: 12,
    nums: {
      2: 8,
      3: 16,
      4: 19,
      5: 20,
      6: 20,
      8: 20,
      9: 19,
      10: 19,
      11: 16,
      12: 8,
    },
    shapes: [
      {
        name: "Seribu Pulau",
        isles: [
          14, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 7, 6, 6,
          6, 6, 6,
        ],
        straits: true,
        blend: true,
        wild: 440,
        terrain: {
          ...PLAINLANDS,
          ranges: [],
          woods: [3, 3, 3, 3, 3, 3],
          rivers: 0,
        },
      },
    ],
    stock: { jalur: 140, kampung: 40, bandar: 22 },
    decks: 6,
    goals: [120, 100, 150],
    long: [],
    last: 200,
  },
  gersang: {
    name: "Jagat Gersang",
    about:
      "Gurun luas di dua sisi, dan musimnya panas terus. Padi cuma subur di tepi sungai dan oasis, jadi titik itu diperebutkan. Kota gurun membayar mahal. Sampai 6 pemain.",
    seats: 6,
    cols: 25,
    rows: 22,
    per: 30,
    share: [24, 23, 21, 16, 16, 28, 22],
    own: 3,
    any: 12,
    nums: {
      2: 7,
      3: 15,
      4: 17,
      5: 18,
      6: 18,
      8: 18,
      9: 18,
      10: 17,
      11: 15,
      12: 7,
    },
    shapes: [
      {
        name: "Tanah Gersang",
        isles: [72, 16, 14, 14, 12, 12, 10, 10, 10, 8, 8, 7, 7],
        straits: true,
        blend: true,
        wild: 296,
        terrain: {
          poles: [
            { kind: GURUN, all: 40, bare: 20 },
            { kind: GURUN, all: 40, bare: 20 },
          ],
          oases: 10,
          ranges: [5, 5],
          woods: [],
          rivers: 2,
        },
      },
    ],
    stock: { jalur: 140, kampung: 40, bandar: 22 },
    decks: 6,
    goals: [120, 100, 150],
    long: [],
    last: 200,
  },
  benua: {
    name: "Benua Tunggal",
    about:
      "Satu daratan 200 petak tanpa pulau lain, dibelah empat barisan gunung panjang. Tidak ada kapal, ikan, dan armada: semua soal berebut celah dan jalur. Sampai 6 pemain.",
    seats: 6,
    cols: 25,
    rows: 22,
    per: 26,
    own: 2,
    any: 8,
    nums: {
      2: 6,
      3: 13,
      4: 15,
      5: 16,
      6: 15,
      8: 15,
      9: 16,
      10: 15,
      11: 13,
      12: 6,
    },
    shapes: [
      {
        name: "Benua Tunggal",
        isles: [200],
        straits: true,
        blend: true,
        wild: 270,
        terrain: {
          ...PLAINLANDS,
          ranges: [9, 8, 8, 7],
          woods: [6, 5, 5],
          rivers: 4,
        },
      },
    ],
    stock: { jalur: 140, kampung: 40, bandar: 22 },
    decks: 6,
    goals: [120, 100, 150],
    long: [],
    last: 200,
  },
  bajak: {
    name: "Zaman Perompak",
    about:
      "Dua kapal lanun ikut berkeliaran selain perompak biasa, dan armada datang lebih sering. Imbalannya, karavan menghasilkan koin satu setengah kali lipat. Sampai 6 pemain.",
    seats: 6,
    cols: 25,
    rows: 22,
    per: 30,
    own: 3,
    any: 12,
    nums: {
      2: 7,
      3: 15,
      4: 17,
      5: 18,
      6: 18,
      8: 18,
      9: 18,
      10: 17,
      11: 15,
      12: 7,
    },
    shapes: [
      {
        name: "Teluk Lanun",
        isles: [72, 16, 14, 14, 12, 12, 10, 10, 10, 8, 8, 7, 7],
        straits: true,
        blend: true,
        wild: 296,
        terrain: PLAINLANDS,
      },
    ],
    stock: { jalur: 140, kampung: 40, bandar: 22 },
    decks: 6,
    goals: [120, 100, 150],
    long: [],
    last: 200,
  },
  // Pulau yang sama di bidang kotak: cuma untuk ronde yang mulai sebelum tepinya mengikuti pantai
  samudra: {
    name: "Samudra",
    about:
      "200 petak: satu pulau besar dan 12 pulau kecil, sebagian besar masih tertutup kabut. Siapkan waktu yang panjang. Sampai 6 pemain.",
    seats: 6,
    cols: 19,
    rows: 18,
    per: 40,
    own: 3,
    any: 12,
    nums: {
      2: 10,
      3: 20,
      4: 23,
      5: 23,
      6: 24,
      8: 24,
      9: 23,
      10: 23,
      11: 20,
      12: 10,
    },
    shapes: [
      {
        name: "Tanah Induk",
        isles: [72, 16, 14, 14, 12, 12, 10, 10, 10, 8, 8, 7, 7],
        straits: true,
        blend: true,
      },
    ],
    stock: { jalur: 110, kampung: 32, bandar: 16 },
    decks: 5,
    goals: [80, 60, 100],
    long: [],
    last: 200,
  },
  // Peta lama Jagat Rempah: dua kali luas Kerajaan, pulau-pulau besar yang dipisah selat selebar satu petak
  jagat: {
    name: "Kerajaan",
    about:
      "120 petak: pulau-pulau besar yang dipisah selat sempit. Siapkan waktu yang panjang. Sampai 6 pemain.",
    seats: 6,
    cols: 13,
    rows: 14,
    per: 24,
    own: 2,
    any: 10,
    nums: {
      2: 6,
      3: 12,
      4: 14,
      5: 14,
      6: 14,
      8: 14,
      9: 14,
      10: 14,
      11: 12,
      12: 6,
    },
    shapes: [
      { name: "Nusantara Raya", isles: [40, 24, 20, 18, 18], straits: true },
      { name: "Tujuh Selat", isles: [30, 20, 20, 18, 16, 16], straits: true },
      { name: "Dua Benua", isles: [44, 36, 20, 20], straits: true },
    ],
    stock: { jalur: 60, kampung: 20, bandar: 16 },
    decks: 4,
    goals: [40, 30, 55],
    long: [],
    last: 150,
  },
};
/** Peta 200 petak Jagat Rempah, yang lautnya ikut tertutup kabut */
export const vast = (size: SizeId) =>
  size === "samudra" ||
  size === "raya" ||
  (WORLDS as readonly SizeId[]).includes(size);
export const icy = (size: SizeId) => !!SIZES[size].shapes[0].terrain?.icy;
/** Ukuran yang bisa dipilih di Jalur Rempah */
export const SIZE_IDS = (Object.keys(SIZES) as SizeId[]).filter(
  (id) => id !== "jagat" && !vast(id),
) as Exclude<SizeId, "jagat" | "samudra" | "raya" | WorldId>[];
/** Peta kepulauan, jadi ada laut yang bisa dilewati */
export const hasSea = (size: SizeId) => SIZES[size].shapes[0].isles.length > 1;
/** Aturan ukuran untuk target ini. Di atas target biasa, buah dan batas putarannya diperbanyak sebanding, supaya targetnya bisa dicapai. Kartunya dibatasi supaya poinnya tetap datang dari menjelajah */
export function sizeFor(size: SizeId, goal = 0): Size {
  const z = SIZES[size];
  if (goal <= Math.max(...z.goals)) return z;
  const f = goal / z.goals[0],
    more = (n: number) => Math.round(n * f);
  return {
    ...z,
    stock: {
      jalur: more(z.stock.jalur),
      kampung: more(z.stock.kampung),
      bandar: more(z.stock.bandar),
    },
    decks: z.decks * Math.min(f, 2.2),
    last: z.last * 3,
  };
}
/** Peta penuh: tidak ada lagi yang bisa dibangun siapa pun. Sekian putaran lagi, poin terbanyak yang menang */
export const FULL_LAST = 3;
/** Ronde yang mentok diperingatkan sekian putaran sebelum selesai */
export const STUCK_WARN = 3;
export const teamGoal = (goal: number, n: number) =>
  Math.round(goal * (n > 2 ? 2.4 : 1.7));
/** Paling banyak barang yang dikirim ke teman setim dalam satu giliran */
export const SEND_MAX = 3;
export interface Cell {
  x: number;
  y: number;
  verts: number[];
  edges: number[];
  /** Petak yang berbagi sisi */ near: number[];
}
export interface Vert {
  x: number;
  y: number;
  cells: number[];
  edges: number[];
  near: number[];
}
export interface Edge {
  a: number;
  b: number;
  x: number;
  y: number;
  cells: number[];
}
export interface Grid {
  cells: Cell[];
  verts: Vert[];
  edges: Edge[];
  w: number;
  h: number;
}

/** Sisi segi enam = 1. Titik = tempat kampung, sisi = tempat jalur. Baris ganjil bergeser setengah petak ke kanan */
function buildGrid(cols: number, rows: number): Grid {
  const cells: Cell[] = [],
    verts: Vert[] = [],
    edges: Edge[] = [];
  const vertAt = new Map<string, number>(),
    edgeAt = new Map<string, number>();
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = (c + (r % 2 ? 1 : 0.5)) * W,
        y = r * 1.5 + 1,
        id = cells.length;
      const mine = [
        [0, -1],
        [W / 2, -0.5],
        [W / 2, 0.5],
        [0, 1],
        [-W / 2, 0.5],
        [-W / 2, -0.5],
      ].map(([dx, dy]) => {
        const key = `${Math.round((x + dx) * 100)},${Math.round((y + dy) * 100)}`;
        if (!vertAt.has(key)) {
          vertAt.set(key, verts.length);
          verts.push({ x: x + dx, y: y + dy, cells: [], edges: [], near: [] });
        }
        const v = vertAt.get(key)!;
        verts[v].cells.push(id);
        return v;
      });
      const sides = mine.map((a, k) => {
        const b = mine[(k + 1) % 6],
          key = `${Math.min(a, b)}-${Math.max(a, b)}`;
        if (!edgeAt.has(key)) {
          const e = edges.length;
          edgeAt.set(key, e);
          edges.push({
            a,
            b,
            x: (verts[a].x + verts[b].x) / 2,
            y: (verts[a].y + verts[b].y) / 2,
            cells: [],
          });
          verts[a].edges.push(e);
          verts[b].edges.push(e);
          verts[a].near.push(b);
          verts[b].near.push(a);
        }
        const e = edgeAt.get(key)!;
        edges[e].cells.push(id);
        return e;
      });
      cells.push({ x, y, verts: mine, edges: sides, near: [] });
    }
  for (const [i, c] of cells.entries())
    c.near = c.edges.flatMap((e) => edges[e].cells.filter((x) => x !== i));
  return { cells, verts, edges, w: (cols + 0.5) * W, h: rows * 1.5 + 0.5 };
}
const grids: Partial<Record<SizeId, Grid>> = {};
export const gridOf = (size: SizeId): Grid =>
  (grids[size] ??= buildGrid(SIZES[size].cols, SIZES[size].rows));

/** Petak kisi di luar tepi peta: tidak digambar, dan tidak bisa dilewati */
export const VOID = -2;
/** Laut di luar pantai terluar, dalam petak */
const COAST = 2;
export interface Port {
  edge: number;
  /** -1 = menerima semua barang, 3 banding 1 */ good: number;
  /** Letak papannya di laut */ x: number;
  y: number;
}
export interface RempahMap {
  size: SizeId;
  name: string;
  /** Per petak: nomor pulau, -1 = laut, VOID = di luar peta */
  island: number[];
  /** Per petak: barang yang dihasilkan, -1 = laut */
  good: number[];
  /** Per petak: jumlah dadu yang membuatnya panen, 0 = laut */
  num: number[];
  ports: Port[];
  /** Cuma peta Jagat Rempah: lingkungan tiap petak, dan sungainya (lihat jagat-lingkungan.ts) */
  terrain?: number[];
  river?: number[][];
}
/** Berapa dari 36 kemungkinan dua dadu yang berjumlah n */
export const chance = (n: number) =>
  n >= 2 && n <= 12 ? 6 - Math.abs(7 - n) : 0;

const mix = <T>(xs: T[], rng: Rng) => {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Pulau tumbuh dari satu petak sampai ukurannya pas. Antar pulau selalu ada laut, dan tiap pulau paling jauh dua petak laut dari tetangganya */
function growIsles(grid: Grid, isles: number[], rng: Rng): number[] | null {
  const island = grid.cells.map(() => -1),
    free = (c: number, k: number) =>
      island[c] < 0 &&
      grid.cells[c].near.every((d) => island[d] < 0 || island[d] === k);
  const land = () => island.flatMap((x, c) => (x < 0 ? [] : [c]));
  for (const [k, want] of isles.entries()) {
    const old = land(),
      gap = (c: number) =>
        Math.min(
          ...old.map((d) =>
            Math.hypot(
              grid.cells[c].x - grid.cells[d].x,
              grid.cells[c].y - grid.cells[d].y,
            ),
          ),
        );
    const seeds = grid.cells.flatMap((_, c) =>
      free(c, k) && (!old.length || gap(c) < 2.5 * W) ? [c] : [],
    );
    if (!seeds.length) return null;
    const mine = [seeds[Math.floor(rng() * seeds.length)]];
    island[mine[0]] = k;
    while (mine.length < want) {
      const edge = [...new Set(mine.flatMap((c) => grid.cells[c].near))].filter(
        (c) => free(c, k),
      );
      if (!edge.length) return null;
      // Condong ke petak yang diapit, supaya pulaunya padat dan tidak jadi garis panjang
      const weight = edge.map(
          (c) =>
            grid.cells[c].near.filter((d) => island[d] === k).length **
            (isles.length > 1 ? 1.3 : 3),
        ),
        all = weight.reduce((a, b) => a + b, 0);
      let r = rng() * all,
        i = 0;
      while (i < edge.length - 1 && (r -= weight[i]) > 0) i++;
      island[edge[i]] = k;
      mine.push(edge[i]);
    }
  }
  // Laut yang terkurung daratan tidak dipakai: harus tersambung sampai tepi kisi
  const open = grid.cells.flatMap((c, i) =>
      island[i] < 0 && c.near.length < 6 ? [i] : [],
    ),
    wet = new Set(open);
  for (const c of open)
    for (const d of grid.cells[c].near)
      if (island[d] < 0 && !wet.has(d)) {
        wet.add(d);
        open.push(d);
      }
  return island.every((x, c) => x >= 0 || wet.has(c)) ? island : null;
}

/** Wilayah berlekuk di tengah kisi, `size` petak: jaraknya dari tengah naik turun menurut arahnya, jadi bentuknya beda tiap ronde */
function realm(grid: Grid, size: number, rng: Rng): Set<number> {
  const { cells, w, h } = grid,
    waves = [
      [2, 0.1],
      [3, 0.12],
      [5, 0.07],
    ].map(([k, a]) => ({ k, a: a * (0.5 + rng()), at: rng() * Math.PI * 2 }));
  const far = (c: Cell) => {
    const x = (c.x - w / 2) / w,
      y = (c.y - h / 2) / h,
      t = Math.atan2(y, x);
    return (
      Math.hypot(x, y) /
      (1 + waves.reduce((n, v) => n + v.a * Math.cos(v.k * t + v.at), 0))
    );
  };
  // Sisa kisi di luarnya dipakai lautnya
  const fits = cells.flatMap((c, i) =>
    c.x > COAST * W &&
    c.x < w - COAST * W &&
    c.y > COAST * 1.5 &&
    c.y < h - COAST * 1.5
      ? [{ i, d: far(c) }]
      : [],
  );
  return new Set(
    fits
      .sort((a, b) => a.d - b.d)
      .slice(0, size)
      .map((x) => x.i),
  );
}
/** Tepi peta: laut sampai COAST petak dari pantai, di beberapa tempat satu petak lebih jauh supaya garisnya tidak membocorkan letak pulau di balik kabut */
function shore(grid: Grid, island: number[], rng: Rng): number[] {
  const { cells } = grid,
    far: number[] = island.map((x) => (x >= 0 ? 0 : 99)),
    queue = island.flatMap((x, c) => (x >= 0 ? [c] : []));
  for (const c of queue)
    for (const d of cells[c].near)
      if (far[d] === 99) {
        far[d] = far[c] + 1;
        queue.push(d);
      }
  const bays = Array.from(
      { length: 5 },
      () => cells[Math.floor(rng() * cells.length)],
    ),
    more = (c: Cell) =>
      bays.some((b) => Math.hypot(b.x - c.x, b.y - c.y) < 4.5);
  const sea = cells.map((c, i) => far[i] <= COAST + Number(more(c)));
  // Lubang di tengah laut tetap laut; ceruk sempit di tepinya diisi
  const out = cells.flatMap((c, i) =>
      !sea[i] && c.near.length < 6 ? [i] : [],
    ),
    beyond = new Set(out);
  for (const c of out)
    for (const d of cells[c].near)
      if (!sea[d] && !beyond.has(d)) {
        beyond.add(d);
        out.push(d);
      }
  for (const c of out)
    if (
      cells[c].near.length === 6 &&
      cells[c].near.filter((d) => !beyond.has(d)).length >= 5
    )
      beyond.delete(c);
  return island.map((x, c) => (beyond.has(c) ? VOID : x));
}

/** Semua pulau tumbuh bergiliran dari titik yang berjauhan, dan tidak pernah saling menempel: di antaranya tersisa selat satu petak.
 *  Tiap pulau harus bisa dicapai dari yang lain lewat satu jembatan demi satu jembatan */
function growStraits(
  grid: Grid,
  isles: number[],
  rng: Rng,
  wild = 0,
): number[] | null {
  const { cells, edges, verts } = grid,
    area = wild ? realm(grid, wild, rng) : null,
    inside = (c: number) => !area || area.has(c),
    island = cells.map(() => -1),
    sizes = isles.map(() => 0),
    want = [...isles],
    stuck = new Set<number>();
  const apart = (a: number, b: number) =>
    Math.hypot(cells[a].x - cells[b].x, cells[a].y - cells[b].y);
  /** Pulau k bertambah satu petak; false kalau sudah tidak ada tempat */
  const grow = (k: number, pack = 2.5) => {
    const open = cells.flatMap((cell, c) =>
      island[c] < 0 &&
      inside(c) &&
      cell.near.some((d) => island[d] === k) &&
      cell.near.every((d) => island[d] < 0 || island[d] === k)
        ? [c]
        : [],
    );
    if (!open.length) return false;
    const weight = open.map(
        (c) => cells[c].near.filter((d) => island[d] === k).length ** pack,
      ),
      all = weight.reduce((a, b) => a + b, 0);
    let r = rng() * all,
      i = 0;
    while (i < open.length - 1 && (r -= weight[i]) > 0) i++;
    island[open[i]] = k;
    sizes[k]++;
    return true;
  };
  const seeds = [
    area
      ? [...area][Math.floor(rng() * area.size * 0.25)]
      : Math.floor(rng() * cells.length),
  ];
  // Wilayah berlekuk: pulau besarnya tumbuh penuh dulu di sekitar tengah, yang kecil mengisi sekelilingnya
  if (area) {
    island[seeds[0]] = 0;
    sizes[0] = 1;
    while (sizes[0] < want[0]) if (!grow(0, 1.7)) return null;
  }
  const taken = area ? island.flatMap((x, c) => (x === 0 ? [c] : [])) : seeds;
  while (seeds.length < isles.length) {
    const far = cells.map((_, c) => ({
        c,
        d: inside(c)
          ? Math.min(...taken.map((x) => apart(c, x))) * (0.7 + rng() * 0.6)
          : -1,
      })),
      next = far.sort((a, b) => b.d - a.d)[0].c;
    seeds.push(next);
    if (taken !== seeds) taken.push(next);
  }
  seeds.forEach((c, k) => {
    island[c] = k;
    sizes[k] ||= 1;
  });
  if (
    seeds.some((c, k) =>
      cells[c].near.some((d) => island[d] >= 0 && island[d] !== k),
    )
  )
    return null;
  for (let grew = true; grew;) {
    grew = false;
    // Yang paling tertinggal dari ukurannya tumbuh duluan
    for (const k of isles
      .map((_, k) => k)
      .sort((a, b) => sizes[a] / want[a] - sizes[b] / want[b])) {
      if (sizes[k] >= want[k]) continue;
      grew = true;
      if (grow(k)) continue;
      // Di wilayah berlekuk ada pulau yang kehabisan tempat: sisanya pindah ke yang masih bisa tumbuh, asal tidak ada yang jadi terlalu kecil
      stuck.add(k);
      const heir = isles
        .map((_, i) => i)
        .filter((i) => !stuck.has(i))
        .sort((a, b) => Number(!a) - Number(!b) || want[a] - want[b])[0];
      if (!area || sizes[k] < 6 || heir === undefined) return null;
      want[heir] += want[k] - sizes[k];
      want[k] = sizes[k];
    }
  }
  // Jembatan = sisi di antara dua petak laut; kedua ujungnya bisa menyentuh pulau yang berbeda
  const linked = new Set([0]),
    spans = edges.flatMap((e) =>
      e.cells.length === 2 && e.cells.every((c) => island[c] < 0)
        ? [
            new Set(
              [e.a, e.b].flatMap((v) =>
                verts[v].cells.flatMap((c) =>
                  island[c] >= 0 ? [island[c]] : [],
                ),
              ),
            ),
          ]
        : [],
    );
  for (let n = 0; n !== linked.size;) {
    n = linked.size;
    for (const s of spans)
      if ([...s].some((k) => linked.has(k))) for (const k of s) linked.add(k);
  }
  if (linked.size !== isles.length) return null;
  return area ? shore(grid, island, rng) : island;
}

/** Aturan sebaran, makin besar makin melanggar: 6 dan 8 tidak berdempetan, angka yang sama tidak berdempetan, barang sejenis paling banyak dua petak menyambung, dan hasil tiap barang seimbang. */
export function faults(
  grid: Grid,
  size: SizeId,
  good: number[],
  num: number[],
): number {
  let bad = 0;
  const tiles = tilesOf(size),
    pips = tiles.map(() => 0),
    seen = new Set<number>();
  for (const [c, cell] of grid.cells.entries()) {
    if (good[c] < 0) continue;
    pips[good[c]] += chance(num[c]);
    for (const d of cell.near)
      if (d > c && good[d] >= 0)
        bad +=
          (chance(num[c]) === 5 && chance(num[d]) === 5 ? 3 : 0) +
          (num[c] === num[d] ? 2 : 0);
    if (seen.has(c)) continue;
    const group = [c];
    seen.add(c);
    for (const x of group)
      for (const d of grid.cells[x].near)
        if (good[d] === good[c] && !seen.has(d)) {
          seen.add(d);
          group.push(d);
        }
    bad += Math.max(0, group.length - 2);
  }
  const sum = pips.reduce((a, b) => a + b, 0),
    all = tiles.reduce((a, b) => a + b, 0),
    slack = Math.max(2, SIZES[size].per * 0.5);
  return (
    bad +
    pips.reduce(
      (a, x, g) =>
        a + Math.max(0, Math.abs(x - (sum * tiles[g]) / all) - slack),
      0,
    )
  );
}

function findPorts(
  grid: Grid,
  island: number[],
  kinds: number[],
  rng: Rng,
): Port[] | null {
  const coast = grid.edges.flatMap((e, i) =>
    e.cells.filter((c) => island[c] >= 0).length === 1 ? [i] : [],
  );
  for (let tries = 0; tries < 60; tries++) {
    const ports: Port[] = [];
    for (const i of mix(coast, rng)) {
      if (ports.length === kinds.length) return ports;
      const e = grid.edges[i],
        c = grid.cells[e.cells.find((x) => island[x] >= 0)!];
      const x = e.x + (e.x - c.x) * 0.62,
        y = e.y + (e.y - c.y) * 0.62;
      // Papannya tidak boleh keluar dari tepi kiri dan kanan layar
      if (
        x > 0 &&
        x < grid.w &&
        ports.every(
          (p) =>
            Math.hypot(p.x - x, p.y - y) > 1.5 &&
            Math.hypot(grid.edges[p.edge].x - e.x, grid.edges[p.edge].y - e.y) >
              1.8,
        )
      )
        ports.push({ edge: i, good: kinds[ports.length], x, y });
    }
    if (ports.length === kinds.length) return ports;
  }
  return null;
}

/** Banyaknya jenis barang di pulau kecil, menurut petak barangnya */
export const kindsFor = (tiles: number) => (tiles < 6 ? 3 : tiles < 9 ? 4 : 5);
/** Bahan bangunan dan pangan: tiap pulau kecil punya paling sedikit satu dari masing-masing */
export const BUILDS = [KAYU, BATU],
  FOODS = [GARAM, PADI, DOMBA];
/** Barang dibagi per pulau, dari yang jatahnya masih paling banyak. Pulau kecil dapat kindsFor jenis yang sama banyaknya, sisanya untuk pulau pertama */
function spread(
  land: number[],
  island: number[],
  good: number[],
  tiles: number[],
  rng: Rng,
  bans: (c: number, g: number) => boolean,
) {
  const left = [...tiles];
  for (const k of [...new Set(land.map((c) => island[c]))].sort(
    (a, b) => b - a,
  )) {
    const here = land.filter((c) => island[c] === k);
    let bag = mix(
      left.flatMap((n, g) => Array<number>(Math.max(0, n)).fill(g)),
      rng,
    );
    if (k) {
      const order = mix(
        tiles.map((_, g) => g),
        rng,
      )
        .filter(
          (g) => here.filter((c) => !bans(c, g)).length * 2 >= here.length,
        )
        .sort((a, b) =>
          Math.round((left[b] / tiles[b] - left[a] / tiles[a]) * 8),
        );
      const must = [BUILDS, FOODS].flatMap((xs) =>
          order.filter((g) => xs.includes(g)).slice(0, 1),
        ),
        mine = [...new Set([...must, ...order])].slice(
          0,
          kindsFor(here.length),
        );
      bag = here.map((_, i) => mine[i % mine.length]);
    }
    here.forEach((c, i) => {
      good[c] = bag[i];
      left[bag[i]]--;
    });
  }
}
/** Pulau yang rata-rata angkanya jauh dari rata-rata peta. Pulau kecil boleh sedikit lebih jauh */
function tilt(land: number[], island: number[], num: number[]): number {
  const sum: number[] = [],
    n: number[] = [];
  let all = 0;
  for (const c of land) {
    const k = island[c],
      x = chance(num[c]);
    sum[k] = (sum[k] ?? 0) + x;
    n[k] = (n[k] ?? 0) + 1;
    all += x;
  }
  return sum.reduce(
    (a, x, k) =>
      a +
      Math.max(0, Math.abs(x / n[k] - all / land.length) - (k ? 0.5 : 0.25)),
    0,
  );
}

/** Barang ini bisa ada di lingkungan itu */
export const grows = (terrain: number | undefined, good: number) =>
  !(good === PADI && (terrain === GURUN || terrain === OASE)) &&
  !(good === DOMBA && !!terrain);
/** Letaknya acak tiap ronde, tapi jumlahnya selalu sama untuk satu ukuran: petak tiap barang, angka, dan pelabuhan */
export function makeMap(
  rng: Rng,
  size: SizeId = "sedang",
  shape = SIZES[size].shapes[Math.floor(rng() * SIZES[size].shapes.length)],
): RempahMap {
  const z = SIZES[size],
    grid = gridOf(size);
  const tiles = tilesOf(size),
    goods = tiles.flatMap((n, g) => Array<number>(n).fill(g)),
    nums = Object.entries(z.nums).flatMap(([n, k]) =>
      Array<number>(k).fill(Number(n)),
    );
  const kinds = [
    ...tiles.flatMap((_, g) => Array<number>(z.own).fill(g)),
    ...Array<number>(z.any).fill(-1),
  ];
  for (;;) {
    const island = (shape.straits ? growStraits : growIsles)(
        grid,
        shape.blend ? shape.isles : mix(shape.isles, rng),
        rng,
        shape.wild,
      ),
      ports = island && findPorts(grid, island, mix(kinds, rng), rng);
    if (!island || !ports) continue;
    let world = null;
    for (let k = 0; k < 40 && shape.terrain && !world; k++)
      world = makeTerrain(grid, island, rng, shape.terrain);
    if (shape.terrain && !world) continue;
    // Petak lingkungan yang kosong tidak kebagian barang. Di gurun tidak ada padi, dan domba cuma di tanah biasa
    const land = island.flatMap((x, c) =>
        x < 0 || world?.bare.has(c) ? [] : [c],
      ),
      good = island.map(() => -1),
      num = island.map(() => 0);
    const wild = land.filter((c) => world?.terrain[c]),
      bans = (c: number, g: number) => !grows(world?.terrain[c], g),
      faulty = () =>
        faults(grid, size, good, num) +
        wild.filter((c) => bans(c, good[c])).length * 2 +
        (shape.blend ? tilt(land, island, num) : 0);
    const g = mix(goods, rng),
      n = mix(nums, rng);
    land.forEach((c, k) => {
      good[c] = g[k];
      num[c] = n[k];
    });
    if (shape.blend) spread(land, island, good, tiles, rng, bans);
    // Dua petak bertukar isi selama itu tidak menambah pelanggaran, sampai semua aturan terpenuhi
    let now = faulty();
    for (let k = 0; k < (land.length > 80 ? 16000 : 4000) && now > 0; k++) {
      const what = rng() < 0.5 ? good : num,
        a = land[Math.floor(rng() * land.length)],
        b = land[Math.floor(rng() * land.length)];
      if (
        what[a] === what[b] ||
        (shape.blend && what === good && island[a] !== island[b])
      )
        continue;
      [what[a], what[b]] = [what[b], what[a]];
      const then = faulty();
      if (then <= now) now = then;
      else [what[a], what[b]] = [what[b], what[a]];
    }
    if (now === 0)
      return {
        size,
        name: shape.name,
        island,
        good,
        num,
        ports,
        ...(world ? { terrain: world.terrain, river: world.river } : {}),
      };
  }
}

/** Pulau di titik ini, -1 kalau di tengah laut */
export const islandAt = (map: RempahMap, v: number) => {
  const c = gridOf(map.size).verts[v].cells.find((x) => map.island[x] >= 0);
  return c === undefined ? -1 : map.island[c];
};
/** Jalur boleh menyeberang laut hanya kalau ada pulau lain untuk dituju */
export const sailable = (map: RempahMap) => map.island.some((x) => x > 0);
export const portAt = (map: RempahMap, v: number) =>
  map.ports.find((p) => {
    const e = gridOf(map.size).edges[p.edge];
    return e.a === v || e.b === v;
  });

// ---------- kabut ----------

/** Petak yang tertutup di awal. Yang terbuka dulu berkumpul: di satu daratan mulai dari tengah, di kepulauan mulai dari pulau terbesar */
export function fogOf(map: RempahMap, players: number): number[] {
  const { cells } = gridOf(map.size),
    land = map.island.flatMap((x, c) => (x < 0 ? [] : [c])),
    isles = [...new Set(land.map((c) => map.island[c]))];
  const mid = new Map(
    isles.map((k) => {
      const mine = land.filter((c) => map.island[c] === k);
      return [
        k,
        {
          n: mine.length,
          x: mine.reduce((a, c) => a + cells[c].x, 0) / mine.length,
          y: mine.reduce((a, c) => a + cells[c].y, 0) / mine.length,
        },
      ];
    }),
  );
  const far = (c: number) => {
    const m = mid.get(map.island[c])!;
    return Math.hypot(cells[c].x - m.x, cells[c].y - m.y);
  };
  const open = Math.max(
    Math.ceil(land.length * 0.55),
    Math.round(players * 3.5),
  );
  return land
    .sort(
      (a, b) =>
        mid.get(map.island[b])!.n - mid.get(map.island[a])!.n ||
        map.island[a] - map.island[b] ||
        far(a) - far(b),
    )
    .slice(open)
    .sort((a, b) => a - b);
}

// ---------- pesanan raja ----------

/** Pesanan yang tidak dipenuhi diganti setelah sekian putaran */
export const ORDER_LAST = 4;
/** Banyaknya barang di satu pesanan, dari dua jenis */
export const ORDER_SIZE: Record<SizeId, number> = {
  kecil: 5,
  sedang: 5,
  besar: 6,
  kerajaan: 6,
  jagat: 6,
  samudra: 6,
  segara: 6,
  raya: 6,
  beku: 6,
  pulau: 6,
  gersang: 6,
  benua: 6,
  bajak: 6,
};
export function makeOrder(rng: Rng, size: SizeId): Goods {
  const { length } = goodsOf(size),
    a = Math.floor(rng() * length),
    b = (a + 1 + Math.floor(rng() * (length - 1))) % length,
    n = ORDER_SIZE[size];
  return goodsOf(size).map((_, g) =>
    g === a ? Math.ceil(n / 2) : g === b ? Math.floor(n / 2) : 0,
  );
}

// ---------- harga dan kartu ----------

export type Build = "jalur" | "kampung" | "bandar" | "kartu" | "keraton";
/** Urutannya sama dengan GOODS */
export const COST: Record<Build, Goods> = {
  jalur: [1, 1, 0, 0, 0],
  kampung: [1, 1, 2, 0, 0],
  bandar: [0, 0, 1, 2, 2],
  kartu: [0, 0, 1, 1, 1],
  keraton: [1, 1, 2, 2, 2],
};
/** Keraton: poinnya, paling banyak tiap pemain, dan pulau yang harus sudah ditinggali. Panennya tetap seperti bandar supaya yang unggul tidak makin jauh */
export const PALACE_POINTS = 3,
  PALACE_MAX = 2,
  PALACE_ISLES = 2;
/** Cara dapat kartu kabar tanpa membeli, beda tiap ukuran peta */
export type Gift = "kembar" | "bandar" | "pulau" | "pelabuhan";
export const GIFTS: Record<SizeId, Gift[]> = {
  kecil: ["kembar"],
  sedang: ["bandar"],
  besar: ["bandar", "pulau"],
  kerajaan: ["bandar", "pulau", "pelabuhan"],
  jagat: ["bandar", "pulau", "pelabuhan"],
  samudra: ["bandar", "pulau", "pelabuhan"],
  segara: ["pulau"],
  raya: ["pulau", "pelabuhan"],
  beku: ["pulau"],
  pulau: ["pulau"],
  gersang: ["pulau"],
  benua: ["pulau"],
  bajak: ["pulau"],
};
export const GIFT_TEXT: Record<Gift, string> = {
  kembar: "Melempar dadu 1 dan 1, atau 6 dan 6",
  bandar: "Membangun bandar",
  pulau: "Merintis pulau baru",
  pelabuhan: "Membangun kampung di pelabuhan",
};
/** Isi tangan lebih dari ini kena rampas saat dadu 7 */
export const SAFE = 7;
/** Di Jagat Rempah jenis barangnya lebih banyak, jadi tangannya muat lebih banyak */
export const safeOf = (size: SizeId) => (isJagat(size) ? 10 : SAFE);
export const COIN_PRICE = 3,
  COIN_MAX = 6;
export const LONG_MIN = 5,
  GUARD_MIN = 3;
export type CardId =
  | "jaga"
  | "muson"
  | "panen"
  | "teropong"
  | "upeti"
  | "harta"
  | "mandor"
  | "ekspedisi"
  | "lumbung"
  | "guling"
  | "gembok"
  | "telik"
  | "bantuan"
  | "pusaka";
export type Rarity = "sering" | "jarang" | "langka";
export const RARITY: Record<Rarity, { name: string; weight: number }> = {
  sering: { name: "Sering", weight: 4 },
  jarang: { name: "Jarang", weight: 2 },
  langka: { name: "Langka", weight: 1 },
};
/** sizes kosong = ada di semua ukuran */
export const CARDS: Record<
  CardId,
  {
    name: string;
    n: number;
    rarity: Rarity;
    about: string;
    sizes?: SizeId[];
    /** Cuma ikut kalau host menyalakan kartu tambahan */ more?: true;
  }
> = {
  jaga: {
    name: "Kapal Jaga",
    n: 12,
    rarity: "sering",
    about:
      "Usir perompak ke petak lain dan ambil 1 barang dari pemain di sana. Punya 3 kapal jaga duluan: gelar Laksamana, 2 poin.",
  },
  muson: {
    name: "Angin Muson",
    n: 4,
    rarity: "sering",
    about: "Selama giliran ini semua barang bisa ditukar 2 banding 1 di pasar.",
  },
  panen: {
    name: "Panen Raya",
    n: 4,
    rarity: "sering",
    about:
      "Pilih satu petak yang ada kampung atau bandarmu. Petak itu panen sekarang, untuk semua yang menempel di sana.",
  },
  teropong: {
    name: "Teropong",
    n: 3,
    rarity: "sering",
    sizes: [...WORLDS],
    about:
      "Buka 4 petak berkabut yang berdempetan. Tempatnya kamu yang pilih, darat atau laut, dan petaknya dihitung untuk poin peta.",
  },
  upeti: {
    name: "Upeti",
    n: 2,
    rarity: "jarang",
    about:
      "Sebut satu barang. Tiap lawan menyerahkan sampai 2 barang itu kalau punya.",
  },
  harta: {
    name: "Harta Karun",
    n: 2,
    rarity: "jarang",
    more: true,
    about: "Ambil 2 barang apa saja dari bank.",
  },
  mandor: {
    name: "Mandor Jalan",
    n: 3,
    rarity: "sering",
    more: true,
    about: "Bangun 2 ruas jalur gratis di giliran ini.",
  },
  ekspedisi: {
    name: "Ekspedisi",
    n: 1,
    rarity: "langka",
    more: true,
    sizes: ["besar", "kerajaan"],
    about:
      "Bangun kampung di pulau yang belum kamu tinggali, tanpa perlu jalur. Harga kampungnya tetap dibayar.",
  },
  lumbung: {
    name: "Lumbung Raja",
    n: 1,
    rarity: "langka",
    more: true,
    sizes: ["kerajaan"],
    about: "Tiap kampung dan bandarmu mengirim 1 barang acak, paling banyak 5.",
  },
  guling: {
    name: "Tukar Guling",
    n: 3,
    rarity: "sering",
    more: true,
    sizes: ["sedang"],
    about:
      "Pilih satu jenis barangmu. Semuanya berubah jadi barang lain, 1 banding 1.",
  },
  gembok: {
    name: "Gudang Rahasia",
    n: 2,
    rarity: "jarang",
    more: true,
    sizes: ["sedang"],
    about:
      "Sampai giliranmu berikutnya, barangmu aman dari perompak dan tidak ada yang dibuang saat angka 7.",
  },
  bantuan: {
    name: "Bantuan Desa",
    n: 2,
    rarity: "jarang",
    more: true,
    sizes: ["sedang"],
    about:
      "Tiap lawan yang poinnya lebih tinggi dari kamu memberi 1 barang acak.",
  },
  telik: {
    name: "Telik Sandi",
    n: 1,
    rarity: "langka",
    more: true,
    sizes: ["sedang"],
    about: "Ambil 1 kartu acak dari lawan yang kartunya paling banyak.",
  },
  pusaka: {
    name: "Pusaka",
    n: 4,
    rarity: "jarang",
    about: "1 poin rahasia. Tidak perlu dimainkan, langsung dihitung.",
  },
};
export const total = (g: Goods) => g.reduce((a, b) => a + b, 0);
export const covers = (have: Goods, cost: Goods) =>
  cost.every((n, i) => have[i] >= n);
/** Banyaknya kartu ini di tumpukan */
export const cardCount = (
  c: CardId,
  size: SizeId,
  on: Extra,
  decks = SIZES[size].decks,
) =>
  (CARDS[c].more && !on.includes(c)) ||
  (CARDS[c].sizes && !CARDS[c].sizes!.includes(size))
    ? 0
    : Math.round(CARDS[c].n * decks);

// ---------- peristiwa ----------

export type HapId =
  | "musim"
  | "kemarau"
  | "badai"
  | "pasar"
  | "gotong"
  | "patroli"
  | "saudagar"
  | "rezeki"
  | "hujan"
  | "festival"
  | "obral"
  | "putar"
  | "atas"
  | "bawah"
  | "wereng"
  | "lelah"
  | "pupuk"
  | "sengketa"
  | "musyawarah"
  | "lelang"
  | "rotasi";
/** good hanya dipakai musim dan kemarau; selain itu -1 */
export interface Hap {
  id: HapId;
  good: number;
}
export const HAPS: Record<
  HapId,
  {
    rarity: Rarity;
    name: (good: string) => string;
    about: (good: string) => string;
  }
> = {
  musim: {
    rarity: "sering",
    name: (g) => `Musim ${g}`,
    about: (g) => `Semua panen ${g} jadi dua kali lipat.`,
  },
  kemarau: {
    rarity: "jarang",
    name: (g) => `${g[0].toUpperCase()}${g.slice(1)} gagal panen`,
    about: (g) => `Petak ${g} tidak menghasilkan apa-apa.`,
  },
  badai: {
    rarity: "langka",
    name: () => "Badai",
    about: () => "Semua pelabuhan tutup, dan jalur laut tidak bisa dibangun.",
  },
  // Digantikan Pasar hidup dan tidak keluar lagi; namanya disimpan untuk ronde lama yang masih jalan
  pasar: {
    rarity: "sering",
    name: () => "Pasar malam",
    about: () => "Semua orang boleh menukar barang 2 banding 1 di pasar.",
  },
  gotong: {
    rarity: "jarang",
    name: () => "Gotong royong",
    about: () => "Jalur cuma butuh 1 kayu.",
  },
  patroli: {
    rarity: "langka",
    name: () => "Patroli laut",
    about: () => "Perompak pergi. Angka 7 tidak berakibat apa-apa.",
  },
  saudagar: {
    rarity: "jarang",
    name: () => "Saudagar asing",
    about: () => "Beli barang pakai koin lebih murah 1 koin.",
  },
  rezeki: {
    rarity: "sering",
    name: () => "Rezeki nomplok",
    about: () => "Tiap pemain langsung dapat 1 barang acak.",
  },
  hujan: {
    rarity: "sering",
    name: () => "Hujan berkah",
    about: () => "Angka yang jarang keluar (2, 3, 11, 12) panennya dobel.",
  },
  festival: {
    rarity: "langka",
    name: () => "Festival bandar",
    about: () => "Tiap bandar panen 3 barang, bukan 2.",
  },
  obral: {
    rarity: "jarang",
    name: () => "Kabar murah",
    about: () => "Kartu kabar cuma butuh 1 cengkih dan 1 pala.",
  },
  // Yang mengubah angka petak. Perubahannya menetap sampai permainan selesai
  putar: {
    rarity: "sering",
    name: () => "Tanah berputar",
    about: () =>
      "Merah jadi hitam, hitam jadi merah: 6 bertukar dengan 5, dan 8 dengan 9. Menetap.",
  },
  atas: {
    rarity: "jarang",
    name: () => "Angka besar naik",
    about: () =>
      "Petak 9 sampai 12 naik satu tingkat, dan 8 turun jadi 10. Menetap.",
  },
  bawah: {
    rarity: "jarang",
    name: () => "Angka kecil naik",
    about: () =>
      "Petak 2 sampai 5 naik satu tingkat, dan 6 turun jadi 4. Menetap.",
  },
  pupuk: {
    rarity: "sering",
    name: () => "Pupuk subsidi",
    about: () =>
      "Di giliranmu, pilih 1 petakmu. Angkanya naik satu tingkat dan menetap.",
  },
  sengketa: {
    rarity: "jarang",
    name: () => "Sengketa lahan",
    about: () =>
      "Di giliranmu, pilih 1 petak lawan yang bukan petakmu. Angkanya turun satu tingkat dan menetap.",
  },
  musyawarah: {
    rarity: "sering",
    name: () => "Musyawarah pulau",
    about: () =>
      "Di giliranmu, pilih 1 barang. Akhir putaran, semua petak barang dengan suara terbanyak naik satu tingkat dan menetap.",
  },
  rotasi: {
    rarity: "sering",
    name: () => "Rotasi tanam",
    about: () =>
      "Di giliranmu, boleh menukar angka 1 petakmu dengan petak di sebelahnya. Menetap.",
  },
  lelang: {
    rarity: "jarang",
    name: () => "Lelang tanah",
    about: () =>
      "Di giliranmu, tawar pakai koin untuk 1 petakmu. Penawar tertinggi di akhir putaran, petaknya naik dua tingkat dan menetap.",
  },
  wereng: {
    rarity: "jarang",
    name: () => "Serangan wereng",
    about: () =>
      "Petak yang titiknya 1 sampai 3 (angka 2, 3, 4, 10, 11, 12) gagal panen.",
  },
  lelah: {
    rarity: "jarang",
    name: () => "Panas terik",
    about: () => "Petak merah (6 dan 8) gagal panen.",
  },
};
export const HAP_IDS = Object.keys(HAPS) as HapId[];
/** Kejadian yang bisa dinyalakan di tiap ukuran peta. Badai dan patroli baru terasa di peta berlaut */
export const HAP_POOL: Record<SizeId, HapId[]> = {
  kecil: [
    "musim",
    "kemarau",
    "gotong",
    "rezeki",
    "hujan",
    "putar",
    "pupuk",
    "wereng",
    "musyawarah",
    "rotasi",
  ],
  sedang: [
    "musim",
    "kemarau",
    "gotong",
    "saudagar",
    "hujan",
    "obral",
    "putar",
    "atas",
    "bawah",
    "pupuk",
    "lelah",
    "musyawarah",
    "rotasi",
    "lelang",
  ],
  besar: [
    "musim",
    "kemarau",
    "badai",
    "patroli",
    "saudagar",
    "festival",
    "obral",
    "putar",
    "atas",
    "bawah",
    "pupuk",
    "sengketa",
    "musyawarah",
    "rotasi",
    "lelang",
  ],
  kerajaan: HAP_IDS.filter((id) => id !== "pasar"),
  jagat: [],
  segara: [],
  raya: [],
  beku: [],
  pulau: [],
  gersang: [],
  benua: [],
  bajak: [],
  samudra: [],
};
/** Petak yang baru naik tidak bisa diturunkan hal lain selama sekian putaran, dan sebaliknya. Tanpa ini banyak perubahan cuma saling menghapus */
export const HOLD = 6;
/** Pasangan yang efeknya berlawanan tidak keluar berurutan */
const AGAINST: [HapId, HapId][] = [
  ["musim", "kemarau"],
  ["pupuk", "sengketa"],
  ["hujan", "wereng"],
  ["festival", "lelah"],
];
/** Kejadian yang boleh diundi sekarang, menurut yang sudah lewat (terbaru di depan): separuh kumpulannya harus lewat dulu sebelum satu kejadian berulang */
export function drawable(pool: HapId[], past: HapId[]): HapId[] {
  const wait = past.slice(0, Math.floor(pool.length / 2)),
    rest = pool.filter((id) => !wait.includes(id)),
    calm = rest.filter(
      (id) => !AGAINST.some((x) => x.includes(id) && x.includes(past[0])),
    );
  return calm.length ? calm : rest;
}
/** Peluang kejadian ini di antara yang menyala, 0-1 */
export const hapChance = (id: HapId, pool: HapId[]) =>
  RARITY[HAPS[id].rarity].weight /
  pool.reduce((a, x) => a + RARITY[HAPS[x].rarity].weight, 0);
/** Peluang satu kartu dari tumpukan penuh, 0-1 */
export const cardChance = (c: CardId, size: SizeId, on: Extra) =>
  cardCount(c, size, on) /
  (Object.keys(CARDS) as CardId[]).reduce(
    (a, x) => a + cardCount(x, size, on),
    0,
  );
export const hapName = (h: Hap) =>
  HAPS[h.id].name(GOODS[h.good]?.toLowerCase() ?? "");
export const hapAbout = (h: Hap) =>
  HAPS[h.id].about(GOODS[h.good]?.toLowerCase() ?? "");
/** Petak ini gagal panen selama kejadiannya berlaku */
export const barren = (now: Hap | null, good: number, num: number) =>
  (now?.id === "kemarau" && now.good === good) ||
  (now?.id === "wereng" && chance(num) <= 3) ||
  (now?.id === "lelah" && chance(num) === 5);
/** Angka satu tingkat lebih sering (mendekati 7) atau lebih jarang. 6 dan 8 sudah paling sering, 2 dan 12 paling jarang */
export const richer = (n: number) =>
  n === 6 || n === 8 ? n : n < 7 ? n + 1 : n - 1;
export const poorer = (n: number) =>
  n === 2 || n === 12 ? n : n < 7 ? n - 1 : n + 1;
/** Angka baru semua petak setelah kejadian yang menggeser angka */
export const shifted = (id: HapId, n: number) =>
  id === "putar"
    ? ({ 6: 5, 5: 6, 8: 9, 9: 8 }[n] ?? n)
    : id === "atas" && n > 7
      ? n === 8
        ? 10
        : n - 1
      : id === "bawah" && n > 0 && n < 7
        ? n === 6
          ? 4
          : n + 1
        : n;
/** Harga di Jagat Rempah: bangunan dari kayu dan batu, isinya makanan, dan rempah untuk dagang */
export const JAGAT_COST: Record<Build, Goods> = {
  jalur: [1, 0, 0, 0, 0, 1, 0],
  kampung: [2, 0, 1, 0, 0, 0, 1],
  bandar: [0, 2, 1, 0, 0, 2, 0],
  kartu: [0, 1, 0, 1, 1, 0, 0],
  keraton: [1, 0, 0, 0, 0, 2, 1],
};
export const costOf = (
  what: Build,
  now: Hap | null,
  season: SeasonId | null = null,
): Goods =>
  seasonCost(season, what) ??
  (what === "jalur" && now?.id === "gotong"
    ? [1, 0, 0, 0, 0]
    : what === "kartu" && now?.id === "obral"
      ? [0, 0, 0, 1, 1]
      : COST[what]);
/** Pasar hidup: harga tiap barang dalam koin, dan dompetnya lebih besar */
export const PRICE_MIN = 1,
  PRICE_MAX = 6,
  PURSE = 10;
/** Harga beli satu barang dalam koin. Tanpa Pasar hidup semuanya sama */
export const coinPrice = (
  now: Hap | null,
  prices?: number[] | null,
  good = 0,
) =>
  Math.max(1, (prices?.[good] ?? COIN_PRICE) - Number(now?.id === "saudagar"));
/** Yang didapat kalau menjual satu: separuh harganya. Selalu kalah dari harga beli sesudahnya, jadi jual beli bolak-balik tidak menghasilkan koin */
export const sellPrice = (prices: number[], good: number) =>
  Math.floor(prices[good] / 2);

// ---------- aturan tambahan ----------

/** Aturan tambahan selain peristiwa dan kartu, dikelompokkan untuk lobby. Masing-masing punya saklarnya sendiri */
export const RULES = {
  tim: {
    group: "main",
    name: "Main tim",
    about: `2 lawan 2, atau 3 lawan 3 kalau berenam. Poin digabung, dan tiap giliran boleh mengirim sampai ${SEND_MAX} barang ke teman.`,
  },
  misi: {
    group: "main",
    name: "Misi rahasia",
    about:
      "Tiap pemain dapat satu misi berbeda yang dirahasiakan. Yang menuntaskannya dapat 2 poin.",
  },
  pesanan: {
    group: "main",
    name: "Pesanan raja",
    about:
      "Ada satu pesanan barang untuk semua orang. Yang duluan menyetor dapat 1 poin.",
  },
  iklim: {
    group: "main",
    name: "Empat musim",
    about:
      "Semi, panas, gugur, salju. Tiap musim ada barang yang panennya dobel dan ada yang mati, lalu ditutup Panen Akbar: semua petak barang jayanya panen tanpa dadu. Menggantikan peristiwa yang mengatur panen, jadi tidak pernah bertabrakan.",
  },
  keraton: {
    group: "main",
    name: "Keraton",
    about: `Bandar bisa naik jadi keraton: ${PALACE_POINTS} poin, dan perompak tidak bisa masuk ke petak di sekelilingnya. Panennya tetap 2. Syaratnya sudah tinggal di ${PALACE_ISLES} pulau, dan paling banyak ${PALACE_MAX} tiap pemain.`,
  },
  kabut: {
    group: "main",
    name: "Kabut",
    about:
      "Petak luar tertutup kabut sampai ada jalur yang sampai ke sana. Yang menyingkapnya dapat 1 barang dari petak itu.",
  },
  capek: {
    group: "tanah",
    name: "Petak capek",
    about:
      "Petak yang sering panen turun angkanya, yang lama tidak keluar pulih lagi.",
  },
  gunung: {
    group: "tanah",
    name: "Gunung meletus",
    about:
      "Gunung berasap dulu satu putaran, lalu meletus. Petak di sekitarnya gagal panen, setelah itu angkanya naik.",
  },
  tikus: {
    group: "tanah",
    name: "Hama tikus",
    about:
      "Petak yang didatangi tidak panen, dan yang tinggal di situ sambil menimbun lebih dari 5 barang kehilangan 1. Bisa diusir, ongkosnya 1 padi.",
  },
  harga: {
    group: "pasar",
    name: "Pasar hidup",
    about:
      "Tiap barang punya harga koin. Naik kalau dibeli, turun kalau dijual, dan semua pemain memengaruhi harga yang sama.",
  },
  demam: {
    group: "pasar",
    name: "Demam rempah",
    about:
      "Tiap 3 putaran satu barang jadi rebutan. Yang paling banyak menjualnya ke pasar dapat 1 poin.",
  },
  ikan: {
    group: "laut",
    name: "Kolam ikan",
    about:
      "Kolam panen seperti petak darat. Ikannya menahan rampasan, atau membuat satu petakmu panen lagi.",
  },
  hanyut: {
    group: "laut",
    name: "Harta hanyut",
    about:
      "Buat yang duluan sampai dengan jalur laut. Isinya barang, kartu, atau mutiara senilai 1 poin.",
  },
  arus: {
    group: "laut",
    name: "Arus",
    about: "Jalur laut di tepi petak berpanah cuma butuh 1 kayu.",
  },
  topan: {
    group: "laut",
    name: "Badai keliling",
    about:
      "Badai bergeser tiap putaran. Jalur laut di dalamnya butuh tambahan 1 kayu.",
  },
  gurita: {
    group: "laut",
    name: "Gurita raksasa",
    about:
      "Mengejar pemimpin dan merenggut barang sampai ditumbangkan. Yang menumbangkannya dapat 2 poin.",
  },
  gratis: {
    group: "kartu",
    name: "Kartu gratis",
    about:
      "Dapat kartu kabar tanpa membeli dari kejadian tertentu, misalnya membangun bandar.",
  },
} as const;
export type RuleId = keyof typeof RULES | HapId | CardId;
export type GroupId =
  "main" | "tanah" | "pasar" | "laut" | "kartu" | "peristiwa";
export const GROUPS: Record<GroupId, string> = {
  main: "Cara main",
  tanah: "Tanah",
  pasar: "Pasar",
  laut: "Laut",
  kartu: "Kartu",
  peristiwa: "Peristiwa",
};
/** Aturan yang menyala di satu meja. Kosong = mode normal */
export type Extra = RuleId[];
/** Mode normal: aturan dasar saja */
export const PLAIN: Extra = [];
export const isPlain = (x: Extra) => !x.length;
export const isHap = (id: string): id is HapId => Object.hasOwn(HAPS, id);
const isCard = (id: string): id is CardId => Object.hasOwn(CARDS, id);
export const groupOf = (id: RuleId): GroupId =>
  isHap(id) ? "peristiwa" : isCard(id) ? "kartu" : RULES[id].group;
/** Nama dan penjelasan satu aturan untuk lobby */
export function ruleText(id: RuleId): { name: string; about: string } {
  if (isHap(id))
    return {
      name:
        id === "musim"
          ? "Musim panen"
          : id === "kemarau"
            ? "Gagal panen"
            : HAPS[id].name(""),
      about: HAPS[id].about("satu barang acak"),
    };
  return isCard(id) ? CARDS[id] : RULES[id];
}
/** Ancaman laut pindah ke Jagat Rempah. Tidak bisa dinyalakan lagi di Jalur Rempah, tapi ronde yang sedang jalan tetap memakainya sampai selesai */
export const MOVED: string[] = ["arus", "topan", "gurita"];
/** Semua aturan yang bisa dinyalakan di ukuran ini, dengan urutan tetap */
export const rulesOf = (size: SizeId): Extra => [
  ...(Object.keys(RULES) as (keyof typeof RULES)[])
    .filter((id) => RULES[id].group !== "laut" || hasSea(size))
    .filter((id) => id !== "keraton" || size === "kerajaan")
    .filter((id) => !MOVED.includes(id)),
  ...(Object.keys(CARDS) as CardId[]).filter(
    (c) => CARDS[c].more && (!CARDS[c].sizes || CARDS[c].sizes!.includes(size)),
  ),
  ...HAP_POOL[size],
];
/** Empat musim menggantikan peristiwa yang mengatur panen: yang bentrok tidak ikut menyala */
export const settle = (x: Extra): Extra =>
  x.includes("iklim")
    ? x.filter((id) => !SEASON_CLASH.includes(id as HapId))
    : x;
/** Mode di lobby: ukuran, target poin, lalu nama aturan yang menyala: "sedang-10", "besar-14-misi.gunung.putar" */
export function rempahMode(size: SizeId, goal: number, x: Extra = PLAIN) {
  const on = settle(rulesOf(size).filter((id) => x.includes(id)));
  return `${size}-${goal}${on.length ? `-${on.join(".")}` : ""}`;
}
/** Mode normal semua ukuran dan target; yang pertama jadi bawaan */
export const REMPAH_MODES = [...SIZE_IDS]
  .sort((a, b) => Number(b === "sedang") - Number(a === "sedang"))
  .flatMap((s) =>
    [...SIZES[s].goals, ...SIZES[s].long].map((g) => rempahMode(s, g)),
  );
/** Yang bisa dipilih di lobby Jalur Rempah: aturan dasar saja, tanpa peta Kerajaan dan tanpa target panjang.
 *  Mesin aturan tambahannya masih ada untuk Jagat Rempah, latihan, dan ronde lama yang belum selesai */
export const LOBBY_SIZES = ["kecil", "sedang", "besar"] as const;
export const LOBBY_MODES = REMPAH_MODES.filter((m) => {
  const [size, goal] = m.split("-") as [SizeId, string];
  return (
    (LOBBY_SIZES as readonly SizeId[]).includes(size) &&
    SIZES[size].goals.includes(Number(goal))
  );
});
/** Ukuran dan target dari mode meja. Meja lama yang menyimpan aturan tambahan atau pilihan yang sudah hilang tetap terbaca */
export function lobbyRempah(mode: string): { size: SizeId; goal: number } {
  const name = mode.split("-").slice(0, 2).join("-"),
    [size, goal] = (LOBBY_MODES.includes(name) ? name : LOBBY_MODES[0]).split(
      "-",
    );
  return { size: size as SizeId, goal: Number(goal) };
}
/** Sebelum aturannya dipisah satu-satu, mode ditulis dengan huruf dan satu huruf berisi beberapa aturan. Meja lama masih memakainya */
const OLD: Record<string, (size: SizeId) => Extra> = {
  p: (size) => HAP_POOL[size],
  m: () => ["misi"],
  t: () => ["tim"],
  k: () => ["kabut"],
  r: () => ["pesanan"],
  s: (size) => rulesOf(size).filter((id) => groupOf(id) === "kartu"),
  l: () => ["ikan", "hanyut", "arus"],
  g: () => ["topan", "gurita"],
};
const fromOld = (keys: string, size: SizeId): Extra => {
  const all = [...keys].flatMap((k) => OLD[k](size));
  return rulesOf(size).filter((id) => all.includes(id));
};
/** Aturan ronde lama yang disimpan sebagai objek benar-salah */
export const renew = (x: object, size: SizeId) =>
  fromOld(
    Object.entries({
      events: "p",
      quests: "m",
      team: "t",
      fog: "k",
      orders: "r",
      cards: "s",
      sea: "l",
      wild: "g",
    })
      .flatMap(([k, c]) => ((x as Record<string, boolean>)[k] ? [c] : []))
      .join(""),
    size,
  );
/** Aturan yang sudah dihapus. Meja dan ronde lama yang masih memakainya tetap jalan, tanpa aturan itu */
const GONE = ["peti", "taruhan", "wabah"];
export const kept = (x: string[]) => x.filter((id) => !GONE.includes(id));
/** Nama aturan dari mode lobby lama, tanpa yang sudah tidak bisa dipilih */
const lobby = (x: string[]) => kept(x).filter((id) => !MOVED.includes(id));
export function isRempah(mode: string) {
  const [size, goal, keys, more] = mode.split("-");
  if (more !== undefined || !REMPAH_MODES.includes(`${size}-${goal}`))
    return false;
  const all = rulesOf(size as SizeId) as string[];
  return (
    keys === undefined ||
    /^[pmtkrslg]+$/.test(keys) ||
    (lobby(keys.split(".")).every((id) => all.includes(id)) &&
      new Set(keys.split(".")).size === keys.split(".").length)
  );
}
export function readRempah(mode: string): {
  size: SizeId;
  goal: number;
  extra: Extra;
} {
  const [size, goal, keys = ""] = (
    isRempah(mode) ? mode : REMPAH_MODES[0]
  ).split("-") as [SizeId, string, string?];
  return {
    size,
    goal: Number(goal),
    extra: /^[pmtkrslg]*$/.test(keys)
      ? fromOld(keys, size)
      : settle(lobby(keys.split(".")) as Extra),
  };
}

// ---------- tema ----------

/** Tema: gabungan aturan siap pakai. Beberapa tema boleh menyala bersama, dan isinya tetap bisa diubah satu-satu. Yang tidak ada di ukuran petanya dilewati */
export const THEMES = {
  musiman: {
    name: "Musiman",
    about:
      "Empat musim berganti dan angka petak ikut bergeser, jadi petak bagus hari ini belum tentu bagus besok.",
    has: ["iklim", "putar", "atas", "bawah", "rotasi"],
  },
  gunung: {
    name: "Gunung Berapi",
    about:
      "Gunung meletus dan tanah bisa capek, tapi abunya menyuburkan petak di sekitarnya.",
    has: ["capek", "gunung", "lelah", "hujan", "kemarau", "putar", "pupuk"],
  },
  paceklik: {
    name: "Paceklik",
    about:
      "Panen sering gagal dan hama di mana-mana. Barang jadi mahal, simpan baik-baik.",
    has: ["capek", "tikus", "kemarau", "wereng"],
  },
  pasar: {
    name: "Pasar Ramai",
    about:
      "Harga naik turun dan semua orang jualan. Cocok buat yang suka dagang.",
    has: ["pesanan", "harga", "demam", "saudagar", "obral"],
  },
  tanah: {
    name: "Rebutan Tanah",
    about:
      "Pemain sendiri yang mengubah angka petak. Banyak keputusan, lebih sedikit hoki.",
    has: ["misi", "pupuk", "sengketa", "rotasi", "musyawarah", "lelang"],
  },
  jelajah: {
    name: "Penjelajah",
    about: "Peta tertutup kabut, dan yang berani keluar duluan dapat hadiah.",
    has: [
      "kabut",
      "ikan",
      "hanyut",
      "harta",
      "mandor",
      "ekspedisi",
      "gotong",
      "rezeki",
    ],
  },
  bajak: {
    name: "Bajak Laut",
    about:
      "Laut jadi pusat permainan: ikan, harta yang diperebutkan, badai, dan patroli.",
    has: ["misi", "ikan", "hanyut", "badai", "patroli"],
  },
  kabar: {
    name: "Kabar Angin",
    about:
      "Kartu kabar lebih banyak jenisnya dan bisa didapat gratis. Penuh kejutan.",
    has: [
      "gratis",
      "harta",
      "mandor",
      "ekspedisi",
      "lumbung",
      "guling",
      "gembok",
      "bantuan",
      "telik",
      "obral",
    ],
  },
} as const satisfies Record<
  string,
  { name: string; about: string; has: readonly RuleId[] }
>;
export type ThemeId = keyof typeof THEMES;
/** Isi satu tema di ukuran ini */
export const themeRules = (id: ThemeId, size: SizeId): Extra => {
  const has: readonly RuleId[] = THEMES[id].has;
  return rulesOf(size).filter((x) => has.includes(x));
};
/** Bajak Laut butuh laut */
export const themesOf = (size: SizeId) =>
  (Object.keys(THEMES) as ThemeId[]).filter(
    (id) => id !== "bajak" || hasSea(size),
  );
/** Tema yang menyala: semua isinya menyala */
export const themesOn = (size: SizeId, x: Extra) =>
  themesOf(size).filter((id) =>
    themeRules(id, size).every(
      (r) => x.includes(r) || !settle([...x, r]).includes(r),
    ),
  );
/** Menyalakan atau mematikan satu tema. Isi yang juga dipakai tema lain yang menyala tidak ikut mati */
export function flipTheme(size: SizeId, x: Extra, id: ThemeId): Extra {
  const on = themesOn(size, x),
    mine = themeRules(id, size);
  if (!on.includes(id)) return settle([...new Set([...x, ...mine])]);
  const keep = on.filter((o) => o !== id).flatMap((o) => themeRules(o, size));
  // Isi tema lain yang tadinya digantikan musim ikut kembali
  return settle([...new Set([...x.filter((r) => !mine.includes(r)), ...keep])]);
}
/** Aturan yang terbawa saat ukuran petanya diganti: tema yang menyala dilengkapi dengan isinya di ukuran baru */
export const carry = (from: SizeId, to: SizeId, x: Extra): Extra => {
  const all = [...x, ...themesOn(from, x).flatMap((id) => themeRules(id, to))];
  return settle(rulesOf(to).filter((r) => all.includes(r)));
};

// ---------- misi rahasia ----------

export type QuestId =
  | "pelabuhan"
  | "jalur"
  | "bandar"
  | "pasar"
  | "angka"
  | "kabar"
  | "gudang"
  | "rampas"
  | "pulau";
export const QUEST_POINTS = 2;
/** n: targetnya di tiap ukuran, urut kecil sampai kerajaan. 0 = tidak dibagikan di ukuran itu */
export const QUESTS: Record<
  QuestId,
  {
    name: string;
    n: [number, number, number, number];
    about: (n: number) => string;
  }
> = {
  pelabuhan: {
    name: "Syahbandar",
    n: [3, 3, 3, 4],
    about: (n) => `Punya kampung atau bandar di ${n} pelabuhan berbeda.`,
  },
  jalur: {
    name: "Pembuka Jalan",
    n: [6, 8, 10, 14],
    about: (n) => `Membangun ${n} ruas jalur.`,
  },
  bandar: {
    name: "Juragan Bandar",
    n: [0, 2, 3, 4],
    about: (n) => `Punya ${n} bandar.`,
  },
  pasar: {
    name: "Langganan Pasar",
    n: [3, 4, 6, 9],
    about: (n) => `Menukar barang di pasar ${n} kali.`,
  },
  angka: {
    name: "Segala Musim",
    n: [7, 8, 8, 9],
    about: (n) =>
      `Kampung dan bandarmu menempel di ${n} angka dadu yang berbeda.`,
  },
  kabar: {
    name: "Pengumpul Kabar",
    n: [3, 4, 5, 6],
    about: (n) => `Membeli ${n} kartu kabar.`,
  },
  gudang: {
    name: "Gudang Penuh",
    n: [11, 12, 14, 17],
    about: (n) => `Memegang ${n} barang sekaligus. Awas angka 7.`,
  },
  rampas: {
    name: "Penguasa Laut",
    n: [3, 4, 5, 7],
    about: (n) =>
      `Merampas ${n} barang dari lawan, lewat perompak atau kartu Upeti.`,
  },
  pulau: {
    name: "Penjelajah",
    n: [0, 0, 2, 3],
    about: (n) => `Punya kampung di ${n} pulau berbeda.`,
  },
};
export const questGoal = (id: QuestId, size: SizeId) =>
  QUESTS[id].n[SIZE_IDS.indexOf(size as (typeof SIZE_IDS)[number])];
export const questsOf = (size: SizeId) =>
  (Object.keys(QUESTS) as QuestId[]).filter((id) => questGoal(id, size) > 0);
