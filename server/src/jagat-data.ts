// Jagat Rempah: Jalur Rempah versi petualangan. Angka yang dipakai server dan client: jurusan kampung,
// bengkel, jagoan, dan monster.
import type { Goods, SizeId } from "./rempah-map.js";

/** Logam di tangan, urutannya sama dengan METALS: besi, perunggu, perak, emas */
export type Metals = number[];
export const BESI = 0, PERUNGGU = 1, PERAK = 2, EMAS = 3;
/** Perak dan emas juga uang: boleh ditukar jadi koin kapan saja di giliran sendiri. 0 = bukan mata uang */
export const CASH: Metals = [0, 0, 4, 7];
export const METAL_MAX = 10;
/** Jembatan (jalur laut) yang kena badai di akhir putaran bisa hanyut. Diperkuat besi, peluangnya jauh lebih kecil */
export const BREAK_PLAIN = 0.4, BREAK_IRON = 0.08;
export const BRACE: number[] = [1, 0, 0, 0];
/** Banyaknya petak tambang tiap logam di tiap ukuran. Masing-masing mengambil tempat satu petak barang */
export const MINES = { sedang: [2, 2, 1, 1], besar: [3, 3, 2, 1], kerajaan: [4, 4, 3, 2] };
export const mineCount = (size: keyof typeof MINES) => MINES[size].reduce((a, b) => a + b, 0);

/** Jurusan kampung. Bandar tetap bandar seperti di Jalur Rempah; dua ini pilihan lainnya */
export type Job = "bengkel" | "benteng";
export const JOBS: Record<Job, { name: string; cost: Goods; metal: Metals; max: number; gain: string }> = {
  bengkel: { name: "Bengkel", cost: [2, 0, 1, 0, 0], metal: [0, 0, 0, 0], max: 2, gain: "Bikin senjata, ramuan, perhiasan, dan barang jualan" },
  benteng: { name: "Benteng", cost: [1, 1, 0, 0, 0], metal: [1, 1, 0, 0], max: 2, gain: "Monster tidak bisa masuk, dan yang di dekatnya dipanah" },
};
export const JOB_IDS = Object.keys(JOBS) as Job[];
/** Keraton di Jagat: tanpa syarat pulau, tapi butuh besi dan emas */
export const JAGAT_KERATON: { cost: Goods; metal: Metals } = { cost: [0, 0, 2, 1, 1], metal: [1, 0, 0, 1] };

export type Gear = "tombak" | "zirah" | "ramuan";
export const GEAR: Record<Gear, { name: string; cost: Goods; metal: Metals; max: number; gain: string }> = {
  tombak: { name: "Tombak", cost: [1, 0, 0, 0, 0], metal: [2, 0, 0, 0], max: 2, gain: "Serangan jagoan +1" },
  zirah: { name: "Zirah", cost: [0, 1, 0, 0, 0], metal: [0, 2, 0, 0], max: 2, gain: "Nyawa jagoan +2" },
  ramuan: { name: "Ramuan", cost: [0, 0, 1, 1, 0], metal: [0, 0, 0, 0], max: 3, gain: "Diminum kapan saja di giliranmu: nyawa penuh" },
};
export const GEAR_IDS = Object.keys(GEAR) as Gear[];

/** Barang jualan, urutannya dipakai di mana-mana. jewel = perhiasan, harganya dobel waktu bazaar */
export const WARES: { name: string; cost: Goods; metal: Metals; price: number; jewel?: true }[] = [
  { name: "Ukiran", cost: [2, 1, 0, 0, 0], metal: [0, 0, 0, 0], price: 5 },
  { name: "Jamu", cost: [0, 1, 1, 1, 0], metal: [0, 0, 0, 0], price: 6 },
  { name: "Minyak", cost: [0, 0, 0, 1, 2], metal: [0, 0, 0, 0], price: 7 },
  { name: "Cincin Perak", cost: [0, 0, 0, 0, 0], metal: [0, 1, 2, 0], price: 12, jewel: true },
  { name: "Kalung Emas", cost: [0, 0, 0, 0, 0], metal: [0, 1, 0, 2], price: 18, jewel: true },
];
export const WARE_MAX = 3, JAGAT_PURSE = 40;
/** Harga jual turun sekian tiap terjual, lalu naik 1 tiap putaran sampai harga biasanya */
export const WARE_DROP = 2;
/** Bazaar: tiap sekian putaran, selama satu putaran penuh. Perhiasan laku dua kali lipat, barang lain satu setengah */
export const BAZAAR_EVERY = 4;
export const bazaarPrice = (price: number, jewel: boolean, open: boolean) => (!open ? price : jewel ? price * 2 : Math.ceil(price * 1.5));
/** Gelar bangsawan: koin ditukar poin */
export const NOBLE_PRICE = 15, NOBLE_MAX = 3;
/** Pesanan saudagar: dua terbuka, dan paling banyak sekian poin tiap pemain */
export const ORDERS_OPEN = 2, ORDERS_MAX = 3;

export type Beast = "babi" | "gendruwo" | "naga";
export const BEASTS: Record<Beast, { name: string; hp: number; atk: number; xp: number; points: number; loot: number; metal: Metals }> = {
  babi: { name: "Babi Hutan", hp: 2, atk: 1, xp: 1, points: 0, loot: 2, metal: [0, 0, 0, 0] },
  gendruwo: { name: "Genderuwo", hp: 4, atk: 2, xp: 3, points: 1, loot: 2, metal: [1, 1, 0, 0] },
  naga: { name: "Naga Tanah", hp: 8, atk: 2, xp: 5, points: 3, loot: 3, metal: [0, 0, 2, 2] },
};
/** Monster pertama, lalu tiap sekian putaran; genderuwo mulai berkeliaran, dan naga bangun */
export const SPAWN_FIRST = 2, SPAWN_EVERY = 2, BRUTE_ROUND = 5, DRAGON_ROUND = 9;
/** Nyawa naga bertambah sekian tiap pemain */
export const DRAGON_PER = 1;

export const HERO_HP = 4, HERO_MOVE = 2;
/** Pengalaman untuk naik ke level 2, 3, dan 4 */
export const LEVELS_XP = [2, 5, 9];
export const levelOf = (xp: number) => 1 + LEVELS_XP.filter((n) => xp >= n).length;
/** Poin gelar: level 3 dan 4 masing-masing 1 */
export const fameOf = (xp: number) => Math.max(0, levelOf(xp) - 2);

export const JAGAT_SIZES = ["sedang", "besar", "kerajaan"] as const satisfies readonly SizeId[];
export type JagatSize = (typeof JAGAT_SIZES)[number];
/** Target poin tiap ukuran; yang pertama bawaan */
export const JAGAT_GOALS: Record<JagatSize, number[]> = { sedang: [14, 12, 18], besar: [20, 16, 26], kerajaan: [28, 22, 36] };
export const jagatMode = (size: JagatSize, goal = JAGAT_GOALS[size][0]) => `${size}-${goal}`;
export const JAGAT_MODES = JAGAT_SIZES.flatMap((s) => JAGAT_GOALS[s].map((g) => jagatMode(s, g)));
export function readJagat(mode: string): { size: JagatSize; goal: number } {
  const [size, goal] = (JAGAT_MODES.includes(mode) ? mode : JAGAT_MODES[0]).split("-");
  return { size: size as JagatSize, goal: Number(goal) };
}
