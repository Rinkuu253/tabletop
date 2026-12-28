// Ancaman bersama di Jagat Rempah: armada yang datang untuk semua pemain, dan misi penjelajah yang diperebutkan.
import { shuffle, type Rng } from "./game.js";
import { crossable } from "./jagat-kapal.js";
import {
  BATU,
  gridOf,
  ORE,
  type RempahMap,
  type SizeId,
} from "./rempah-map.js";

export const FLEET = "Armada Kabut Hitam";
/** Muncul mulai babak ini, sekian putaran sebelum tiba, dan jeda setelah pergi */
export const FLEET_ACT = 2,
  FLEET_LEAD = 4,
  FLEET_GAP = 7;
/** Poin yang paling banyak melebihi bagiannya (1 kalau seri), dan koin untuk semua yang memenuhi bagiannya */
export const HERO_POINTS = 2,
  HERO_TIE = 1,
  SHARE_COINS = 3;
/** Barang yang hilang kalau yang kena tidak punya bandar */
export const RANSACK = 3;
/** Pertahanan dari tiap bahan, menurut nomornya di daftar gabungan. Tiap benteng dihitung 1 tanpa dibayar */
export const GUARD_WORTH: [number, number][] = [
  [BATU, 1],
  [ORE, 1],
  [ORE + 1, 1],
  [ORE + 2, 2],
  [ORE + 3, 3],
];
export const worthOf = (item: number) =>
  GUARD_WORTH.find(([i]) => i === item)?.[1] ?? 0;
/** Bagian seorang pemain: 2, ditambah separuh dari bandarnya. Keraton dihitung dua bandar */
export const shareOf = (bandar: number, keraton: number) =>
  2 + Math.ceil((bandar + 2 * keraton) / 2);
export interface Fleet {
  /** Putaran tibanya */ at: number;
  share: number[];
  given: number[];
  /** Petak lautnya tiap putaran, yang terakhir di tepi pantai */ path: number[];
}

/** Jalan armada: dari laut yang terlihat paling jauh ke pantai yang ada bangunannya, satu petak perhentian tiap putaran */
export function fleetPath(
  rng: Rng,
  map: RempahMap,
  open: (c: number) => boolean,
  lived: (c: number) => boolean,
  stops: number,
): number[] {
  const { cells } = gridOf(map.size),
    sea = (c: number) => crossable(map, c) && open(c),
    shore = shuffle(
      cells.flatMap((_, c) => (sea(c) && lived(c) ? [c] : [])),
      rng,
    )[0];
  if (shore === undefined) return [];
  const back = new Map([[shore, -1]]),
    queue = [shore];
  for (const c of queue)
    for (const d of cells[c].near)
      if (sea(d) && !back.has(d)) {
        back.set(d, c);
        queue.push(d);
      }
  const way: number[] = [];
  for (let c = queue.at(-1)!; c >= 0; c = back.get(c)!) way.push(c);
  return Array.from(
    { length: stops },
    (_, i) => way[Math.round((i * (way.length - 1)) / Math.max(1, stops - 1))],
  );
}

export type Mission =
  "peta" | "harta" | "ikan" | "tanah" | "kota" | "logam" | "pulau";
/** goal = angka yang harus dicapai. Yang pertama dan kedua dapat poin */
export const MISSIONS: Record<
  Mission,
  { name: string; about: string; goal: number }
> = {
  peta: {
    name: "Juru Peta Agung",
    about: "Buka 20 petak kabut, lewat jalur atau kapal.",
    goal: 20,
  },
  harta: {
    name: "Pemburu Harta Karun",
    about: "Ambil 3 harta hanyut.",
    goal: 3,
  },
  ikan: {
    name: "Nakhoda Tujuh Ombak",
    about: "Jala 3 jenis ikan yang berbeda dengan kapalmu.",
    goal: 3,
  },
  tanah: {
    name: "Kaki Seribu Negeri",
    about:
      "Punya bangunan di tepi 3 wilayah berbeda: kutub, gurun, gunung, rimba, atau oasis.",
    goal: 3,
  },
  kota: {
    name: "Saudagar Empat Penjuru",
    about: "Kirim karavan sampai ke 3 kota yang berbeda.",
    goal: 3,
  },
  logam: {
    name: "Penggali Rahasia Bumi",
    about: "Buka galian di 3 jenis logam yang berbeda.",
    goal: 3,
  },
  pulau: {
    name: "Penakluk Kepulauan",
    about: "Punya bangunan di 4 pulau yang berbeda.",
    goal: 4,
  },
};
/** Misi tiap ronde, terlihat semua orang sejak awal. Poin untuk yang pertama dan kedua */
export const MISSION_COUNT = 5,
  MISSION_POINTS = [2, 1];
/** Misi yang tidak mungkin di satu peta tidak ikut diundi */
const OUT: Partial<Record<SizeId, Mission[]>> = {
  beku: ["ikan", "tanah"],
  gersang: ["tanah"],
  benua: ["ikan", "harta", "pulau"],
};
export const missionsOf = (size: SizeId) =>
  (Object.keys(MISSIONS) as Mission[]).filter((id) => !OUT[size]?.includes(id));
export const drawMissions = (rng: Rng, size: SizeId) =>
  shuffle(missionsOf(size), rng).slice(0, MISSION_COUNT);
