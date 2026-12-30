// Jagat Rempah: Jalur Rempah versi petualangan. Angka yang dipakai server dan client: jurusan kampung,
// bengkel, jagoan, dan monster.
import {
  JAGAT_COST,
  ORE,
  tilesOf,
  WARE_NAMES,
  WORLDS,
  type CardId,
  type Goods,
  type SizeId,
} from "./rempah-map.js";

/** Logam di tangan, urutannya sama dengan METALS: besi, perunggu, perak, emas */
export type Metals = number[];
export const BESI = 0,
  PERUNGGU = 1,
  PERAK = 2,
  EMAS = 3;
/** Kartu kabar: beli sekali tiap giliran, dan yang dipegang (selain Pusaka) dibatasi. Harganya ikut inflasi separuh, dibulatkan ke bawah */
export const CARD_BUYS = 1,
  CARD_HOLD = 5,
  CARD_REFUND = 3;
export const cardLevy = (add: number) => Math.floor(add / 2);
/** Kawanan sapi di papan, sapi paling banyak tiap pemain, tambahan muatan karavan tiap sapi, dan putaran sampai kawanan baru muncul */
export const HERDS = 4,
  COWS_MAX = 2,
  COW_LOAD = 2,
  HERD_WAIT = 2;
/** Menjinakkan sapi: 1 padi */
export const FODDER: Goods = [0, 0, 1, 0, 0, 0, 0];
/** Perompak sewaan: mulai babak ini, emas tiap putaran, putaran paling lama, sewaan paling banyak tiap pemain, petak paling banyak yang ditutup dari satu korban, dan jeda sebelum petak yang sama bisa ditutup lagi */
export const RENT_ACT = 3,
  RENT_GOLD = 1,
  RENT_ROUNDS = 2,
  RENT_MAX = 2,
  RENT_HITS = 2,
  RENT_GAP = 2;
/** Harga jual tiap logam, dalam koin, kapan saja di giliran sendiri */
export const CASH: Metals = [3, 4, 6, 9];
/** Di pasar: sekian logam ditukar 1 barang. Sebaliknya, beli logam harganya dua kali beli barang */
export const METAL_RATE: Metals = [2, 2, 1, 1];
export const ORE_PRICE = 2;
/** Nilai tiap logam dibanding satu barang, dipakai bot menimbang barter */
export const METAL_VALUE: Metals = [2, 2, 3, 4];

/** Tambang dalamnya 4 tingkat (`to` = tingkat terakhir yang memakai baris itu). Makin dalam makin mahal dan makin sedikit isinya: `left` per logam, dipakai bersama. Tingkat 1 dibayar seharga DIG */
export const DEPTHS: {
  to: number;
  coins: number;
  cost: Goods;
  left: Metals;
}[] = [
  { to: 1, coins: 0, cost: [0, 0, 0, 0, 0, 0, 0], left: [20, 14, 10, 7] },
  { to: 2, coins: 3, cost: [0, 0, 1, 0, 0, 0, 0], left: [15, 11, 8, 6] },
  { to: 3, coins: 5, cost: [0, 0, 1, 0, 0, 0, 1], left: [11, 8, 6, 5] },
  { to: 4, coins: 8, cost: [0, 0, 2, 0, 0, 0, 1], left: [8, 6, 5, 5] },
];
export const DEEPEST = DEPTHS[DEPTHS.length - 1].to;
export const depthAt = (level: number) =>
  DEPTHS.find((d) => level <= d.to) ?? DEPTHS[DEPTHS.length - 1];
export const MINE_NUMBERS: number[][] = [
  [5, 6, 8, 9],
  [4, 5, 9, 10],
  [3, 4, 10, 11],
  [2, 3, 11, 12],
];
/** Buka galian, sekali tiap pemain tiap tambang: 1 kayu 1 domba */
export const DIG: Goods = [1, 0, 0, 0, 0, 0, 1];
/** Tambang habis menunggu sekian putaran sebelum runtuh, dan menggali ke tingkat 3 bisa membangunkan monster */
export const CLOSED_ROUNDS = 2,
  WAKE = 0.35;
/** Jagoan baru setelah yang lama gugur: 1 garam 1 padi */
export const RECRUIT: Goods = [0, 1, 1, 0, 0, 0, 0];
export const METAL_MAX = 10;
/** Memperkuat satu jembatan (jalur laut) supaya tidak hancur kena badai */
export const BRACE: number[] = [1, 0, 0, 0];
/** Banyaknya petak tambang tiap logam di tiap ukuran. Masing-masing mengambil tempat satu petak barang */
export const MINES = {
  segara: [10, 9, 6, 5],
  raya: [10, 9, 6, 5],
  beku: [16, 13, 10, 8],
  pulau: [11, 10, 7, 5],
  gersang: [10, 9, 7, 6],
  benua: [9, 8, 5, 4],
  bajak: [10, 9, 6, 5],
  samudra: [12, 11, 8, 6],
  jagat: [8, 8, 6, 4],
};
/** Sarang monster: banyaknya petak tempat monster muncul */
export const LAIRS = 6;
export const mineCount = (size: keyof typeof MINES) =>
  MINES[size].reduce((a, b) => a + b, 0);
/** Kira-kira banyaknya petak tiap barang setelah sebagian jadi tambang. Pastinya beda sedikit tiap ronde */
export const landsOf = (size: keyof typeof MINES) => {
  const n = tilesOf(size),
    all = n.reduce((a, b) => a + b, 0);
  return n.map((x) => Math.round((x * (all - mineCount(size))) / all));
};

/** Monster (termasuk gurita) dan jagoan, lengkap dengan sarang, perlengkapan, tombol, dan panduannya: cuma di peta lama Jagat Raya, yang sudah digabung ke Samudra */
export const wildOn = (size: SizeId) => size === "raya";

/** Poin paling banyak dari menumbangkan monster, supaya jagoan yang unggul duluan tidak menjauh terus */
export const TROPHY_MAX = 5;
/** Zaman Perompak: banyaknya lanun, putaran sampai mereka pindah, jeda armada, dan pengali hasil karavan */
export const LANUN = 2,
  LANUN_STAY = 2,
  BAJAK_GAP = 4,
  BAJAK_PAY = 1.5;
export const lanunOf = (size: SizeId) => (size === "bajak" ? LANUN : 0),
  payOf = (size: SizeId) => (size === "bajak" ? BAJAK_PAY : 1);

/** Inflasi: mulai putaran `from`, tiap kampung, bandar, keraton, dan benteng minta tambahan `add` barang apa saja, logam juga boleh. Bengkel, jalur, jembatan, dan galian tidak ikut naik */
export type Rise = { from: number; add: number };
/** Naiknya mengikuti panjang ronde, dan panjang ronde mengikuti target poinnya. `add` jadi sebesar `max` di putaran target / 2; makin besar `late`, makin telat mulainya. Di target 120 kenaikan pertamanya putaran 21, di target lain bergeser sebanding */
export const RISE = { max: 8, late: 1.9 };
export const risesFor = (goal: number): Rise[] =>
  Array.from({ length: RISE.max + 1 }, (_, add) => ({
    from: Math.max(
      1,
      Math.ceil((goal / 2) * (add / RISE.max) ** (1 / RISE.late)),
    ),
    add,
  }));
/** Jadwal tetap yang dipakai semua target sampai v3.4: cuma untuk ronde yang mulai sebelum ada rumusnya */
export const OLD_RISES: Rise[] = [
  { from: 1, add: 0 },
  { from: 10, add: 1 },
  { from: 17, add: 2 },
  { from: 25, add: 3 },
  { from: 33, add: 4 },
  { from: 41, add: 5 },
];
export const inflationAt = (round: number, rises: Rise[]) =>
  rises.reduce((a, x) => (round >= x.from ? x.add : a), 0);
export const nextInflation = (round: number, rises: Rise[]) =>
  rises.find((x) => x.from > round) ?? null;
/** Penyeimbang harga: tiap `step` bangunan di atas rata-rata meja harganya naik 1, di bawahnya turun 1, paling banyak `max` */
export const EVEN = { step: 2, max: 3 };
/** Di Jagat Raya rondenya jauh lebih panjang, jadi yang unggul ditahan lebih kuat */
export const evenMax = (size: SizeId) => (size === "raya" ? 6 : EVEN.max);
/** Geseran harga untuk pemain p dari banyaknya bangunan (kampung, bandar, dan seterusnya) tiap pemain */
export function evenOut(homes: number[], p: number, max = EVEN.max) {
  const gap = Math.trunc(
    (homes[p] - homes.reduce((a, n) => a + n, 0) / homes.length) / EVEN.step,
  );
  return Math.max(-max, Math.min(max, gap)) || 0;
}
/** Barang dan logam (satu deret) cukup untuk harganya ditambah inflasi */
export const affords = (have: number[], cost: number[], add: number) =>
  cost.every((n, i) => n <= (have[i] ?? 0)) &&
  have.reduce((a, n) => a + n, 0) - cost.reduce((a, n) => a + n, 0) >= add;
/** Usul pembayaran tambahan dari sisa setelah harga pokok: yang paling banyak dulu, perak dan emas paling akhir */
export function autoLevy(left: number[], add: number) {
  const out = left.map(() => 0),
    rank = (i: number) =>
      left[i] - out[i] <= 0
        ? -Infinity
        : left[i] - out[i] - (i < ORE ? 0 : i < ORE + PERAK ? 0.5 : 100);
  for (let k = 0; k < add; k++) {
    const i = left.reduce((b, _, x) => (rank(x) > rank(b) ? x : b), 0);
    if (rank(i) === -Infinity) break;
    out[i]++;
  }
  return out;
}

/** Jurusan kampung. Bandar tetap bandar seperti di Jalur Rempah; dua ini pilihan lainnya */
export type Job = "bengkel" | "benteng";
export const JOBS: Record<
  Job,
  {
    name: string;
    cost: Goods;
    metal: Metals;
    max: number;
    gain: string;
    /** Penjelasannya kalau ada monster */ wild: string;
  }
> = {
  bengkel: {
    name: "Bengkel",
    cost: [2, 0, 0, 0, 0, 1, 0],
    metal: [0, 0, 0, 0],
    max: 1,
    gain: "Membuat barang jadi untuk dijual ke kota",
    wild: "Menempa perlengkapan jagoan, dan membuat barang jadi untuk dijual ke kota",
  },
  benteng: {
    name: "Benteng",
    cost: [0, 0, 0, 0, 0, 3, 0],
    metal: [1, 0, 0, 0],
    max: 2,
    gain: "Waktu angka 7, yang dibuang cuma 70% dari biasanya. Bisa dipasangi brankas",
    wild: "Monster tidak bisa masuk, dan yang di dekatnya dipanah. Waktu angka 7, yang dibuang cuma 70% dari biasanya. Bisa dipasangi brankas",
  },
};
/** Bengkel naik level di tempatnya, dan nilainya sama dengan levelnya. Biayanya tidak ikut inflasi */
export const SMITHY: { cost: Goods; metal: Metals; gain: string }[] = [
  {
    cost: JOBS.bengkel.cost,
    metal: JOBS.bengkel.metal,
    gain: "1 poin. Pilih satu: Perkakas, Gong, Kain, atau Arca",
  },
  {
    cost: [1, 0, 0, 0, 0, 1, 0],
    metal: [1, 1, 0, 0],
    gain: "2 poin. Tambah satu perhiasan: Cincin Perak atau Kalung Emas",
  },
  {
    cost: [1, 0, 0, 0, 0, 1, 0],
    metal: [1, 0, 2, 0],
    gain: "3 poin dan jadi ternama. Membuat 2 barang tiap giliran",
  },
];
/** Harga jurusan; level = level bengkel yang sekarang, 0 = belum punya */
export const jobPrice = (id: Job, level: number) =>
  id === "bengkel" ? SMITHY[Math.min(level, SMITHY.length - 1)] : JOBS[id];
export const JOB_IDS = Object.keys(JOBS) as Job[];
/** Keraton di Jagat: tanpa syarat pulau, tapi butuh besi dan emas, dan poinnya lebih besar */
/** Keraton paling banyak tiap pemain */
export const PALACES = {
  segara: 4,
  raya: 6,
  beku: 4,
  pulau: 4,
  gersang: 4,
  benua: 4,
  bajak: 4,
  samudra: 4,
  jagat: 2,
};
export const JAGAT_KERATON: { cost: Goods; metal: Metals; points: number } = {
  cost: JAGAT_COST.keraton,
  metal: [1, 0, 0, 1],
  points: 5,
};

export type Gear = "tombak" | "zirah" | "ramuan";
export const GEAR: Record<
  Gear,
  { name: string; cost: Goods; metal: Metals; max: number; gain: string }
> = {
  tombak: {
    name: "Tombak",
    cost: [1, 0, 0, 0, 0, 0, 0],
    metal: [2, 0, 0, 0],
    max: 2,
    gain: "Serangan jagoan +1",
  },
  zirah: {
    name: "Zirah",
    cost: [0, 0, 0, 0, 0, 0, 1],
    metal: [0, 2, 0, 0],
    max: 2,
    gain: "Nyawa jagoan +2",
  },
  ramuan: {
    name: "Ramuan",
    cost: [0, 0, 1, 1, 0, 0, 0],
    metal: [0, 0, 0, 0],
    max: 3,
    gain: "Diminum kapan saja di giliranmu: nyawa penuh",
  },
};
export const GEAR_IDS = Object.keys(GEAR) as Gear[];

/** Barang jadi, urutannya sama dengan WARE_NAMES. jewel = perhiasan, harganya dobel waktu bazaar. price = harga rata-rata di kota dagang */
export const WARES: {
  name: string;
  cost: Goods;
  metal: Metals;
  price: number;
  jewel?: true;
}[] = [
  {
    name: WARE_NAMES[0],
    cost: [2, 0, 0, 0, 0, 0, 0],
    metal: [1, 0, 0, 0],
    price: 13,
  },
  {
    name: WARE_NAMES[1],
    cost: [1, 0, 0, 0, 0, 0, 0],
    metal: [0, 2, 0, 0],
    price: 16,
  },
  {
    name: WARE_NAMES[2],
    cost: [0, 0, 0, 1, 0, 0, 0],
    metal: [0, 0, 2, 0],
    price: 23,
    jewel: true,
  },
  {
    name: WARE_NAMES[3],
    cost: [0, 0, 0, 0, 1, 0, 0],
    metal: [0, 0, 0, 2],
    price: 31,
    jewel: true,
  },
  // Tanpa logam, supaya bengkel yang jauh dari tambang juga punya kerjaan
  {
    name: WARE_NAMES[4],
    cost: [0, 1, 0, 0, 0, 0, 2],
    metal: [0, 0, 0, 0],
    price: 9,
  },
  {
    name: WARE_NAMES[5],
    cost: [0, 0, 1, 0, 0, 2, 0],
    metal: [0, 0, 0, 0],
    price: 9,
  },
];
export const WARE_MAX = 3,
  JAGAT_PURSE = 60;
/** Kartu Pusaka yang dihitung tiap pemain */
export const HEIRLOOMS = 2;
/** Bazaar: tiap sekian putaran di satu kota, untuk karavan yang sampai di putaran itu. Perhiasan laku dua kali lipat, barang lain satu setengah */
export const BAZAAR_EVERY = 4;
export const bazaarPrice = (price: number, jewel: boolean, open: boolean) =>
  !open ? price : jewel ? price * 2 : Math.ceil(price * 1.5);
/** Pesanan kota: tiga terbuka (satu selalu cuma minta 1 barang), diantar karavan, tiap pemain paling banyak sekian kali, sekian poin dan koin tiap pesanan */
export const ORDERS_OPEN = 3,
  ORDERS_MAX = 3,
  ORDERS_POINTS = 2,
  ORDERS_COINS = 8;
/** Permintaan pasar: tiap WISH_EVERY putaran satu kota minta WISH_SIZE barang mentah sejenis. Yang karavannya duluan membawa semuanya dapat poin dan koin, paling banyak WISH_MAX kali tiap pemain */
export const WISH_FIRST = 3,
  WISH_EVERY = 6,
  WISH_SIZE = 3,
  WISH_MAX = 4,
  WISH_POINTS = 1,
  WISH_COINS = 6;
/** Hama: ditandai satu putaran sebelum datang ke petak pemain teratas, lalu pindah tiap putaran sebanyak HAMA_STAY putaran */
export const HAMA_FIRST = 5,
  HAMA_EVERY = 10,
  HAMA_STAY = 4;

export type Beast = "babi" | "gendruwo" | "naga";
/** area: petak yang dihantamnya tiap awal putaran. satu = 1 petak di sebelah, tiga = 3 petak berselang, garis = 2 petak lurus menyerong */
export const BEASTS: Record<
  Beast,
  {
    area: "satu" | "tiga" | "garis";
    reach: string;
    name: string;
    hp: number;
    atk: number;
    xp: number;
    points: number;
    loot: number;
    metal: Metals;
    /** Mengambil 1 barang dari pemilik kampung di area hantamannya */ robs?: true;
  }
> = {
  babi: {
    area: "satu",
    reach: "1 petak di sebelahnya",
    name: "Babi Hutan",
    hp: 2,
    atk: 1,
    xp: 1,
    points: 0,
    loot: 2,
    metal: [0, 0, 0, 0],
  },
  gendruwo: {
    area: "tiga",
    reach: "3 petak berselang di sekelilingnya",
    name: "Genderuwo",
    hp: 4,
    atk: 2,
    xp: 3,
    points: 1,
    loot: 2,
    metal: [1, 1, 0, 0],
  },
  naga: {
    area: "garis",
    reach: "2 petak lurus menyerong",
    name: "Naga Tanah",
    hp: 8,
    atk: 2,
    xp: 5,
    points: 3,
    loot: 3,
    metal: [0, 0, 2, 2],
    robs: true,
  },
};
/** Monster pertama, lalu tiap sekian putaran; genderuwo mulai berkeliaran, dan naga bangun */
export const SPAWN_FIRST = 2,
  SPAWN_EVERY = 2,
  BRUTE_ROUND = 5,
  DRAGON_ROUND = 9;
/** Nyawa naga bertambah sekian tiap pemain */
export const DRAGON_PER = 1;

export const HERO_HP = 4,
  HERO_MOVE = 3;
/** Pengalaman untuk naik ke level 2, 3, dan 4 */
export const LEVELS_XP = [2, 5, 9];
export const levelOf = (xp: number) =>
  1 + LEVELS_XP.filter((n) => xp >= n).length;
/** Poin gelar: level 3 dan 4 masing-masing 1 */
export const fameOf = (xp: number) => Math.max(0, levelOf(xp) - 2);

/** `raya`, `samudra`, dan `jagat` peta lama: cuma untuk meja yang dibuat sebelum peta penggantinya ada */
export const JAGAT_SIZES = [
  ...WORLDS,
  "raya",
  "samudra",
  "jagat",
] as const satisfies readonly SizeId[];
export type JagatSize = (typeof JAGAT_SIZES)[number];
/** Ronde mentok: sekian putaran tidak ada poin yang naik, poin terbanyak menang */
export const STUCK = 10;
/** Target poin semua peta yang bisa dipilih; yang pertama bawaan */
const GOALS = [120, 100, 150];
export const JAGAT_GOALS: Record<JagatSize, number[]> = {
  segara: GOALS,
  beku: GOALS,
  pulau: GOALS,
  gersang: GOALS,
  // Titik bangunannya paling sedikit dan tidak ada pulau baru, jadi di 120 petanya sering penuh duluan
  benua: [100, 120, 150],
  bajak: GOALS,
  raya: GOALS,
  samudra: [80, 60, 100],
  jagat: [40, 30, 55],
};
export const jagatMode = (size: JagatSize, goal = JAGAT_GOALS[size][0]) =>
  `${size}-${goal}`;
/** Target sebelum disamakan: tidak bisa dipilih lagi, tapi meja yang sudah memakainya tetap jalan */
const OLD_GOALS = [80, 60];
const OPEN_MODES = [
  ...JAGAT_SIZES.flatMap((s) => JAGAT_GOALS[s].map((g) => jagatMode(s, g))),
  ...WORLDS.flatMap((s) => OLD_GOALS.map((g) => jagatMode(s, g))),
];
/** Mode beta (dulu Rempah Learning), tempat menguji harga dari model: Jagat Rempah dengan akhiran ini. Dinyalakan dari saklar di lobby, atau dibuka lewat /rempah-learning */
export const LEARNING = "-learning";
export const JAGAT_MODES = [
  ...OPEN_MODES,
  ...WORLDS.flatMap((s) =>
    JAGAT_GOALS[s].map((g) => jagatMode(s, g) + LEARNING),
  ),
];
export function readJagat(mode: string): {
  size: JagatSize;
  goal: number;
  learning: boolean;
} {
  const [size, goal, learning] = (
    JAGAT_MODES.includes(mode) ? mode : JAGAT_MODES[0]
  ).split("-");
  return { size: size as JagatSize, goal: Number(goal), learning: !!learning };
}

/** Perlindungan waktu angka 7: persen yang masih hilang dari barang yang harus dibuang. Cuma yang terbaik yang dipakai, dan brankas dibeli sekali kalau punya benteng */
export const SHIELDS = [
  { name: "", share: 100 },
  { name: "bandar", share: 85 },
  { name: "benteng", share: 70 },
  { name: "brankas", share: 50 },
] as const;
export const VAULT: Metals = [2, 0, 1, 0];
/** Dari n barang yang terancam angka 7, sekian yang hilang */
export const lostOf = (n: number, share: number) =>
  Math.round((n * share) / 100);
/** Keterangan kartu yang aturannya beda di Jagat Rempah */
export const JAGAT_CARDS: Partial<Record<CardId, string>> = {
  jaga: "Usir perompak ke petak lain. Kalau dia sedang menutup petakmu, kamu langsung dapat 1 hasil petak itu, dan perompak sewaan di petakmu ikut pergi. Punya 3 kapal jaga duluan: gelar Laksamana, 2 poin.",
  upeti:
    "Sebut satu barang. Tiap lawan yang panennya lebih banyak darimu menyerahkan sampai 2 barang itu kalau punya.",
  pusaka: `1 poin rahasia. Tidak perlu dimainkan, langsung dihitung. Paling banyak ${HEIRLOOMS} yang dihitung.`,
};
