// Perang Petasan: peta, angka, dan bentuk isi papannya. Dipakai server (yang menentukan) dan client (yang menggambar dan menggerakkan pionmu).
export const W = 13,
  H = 11,
  CELLS = W * H;
export const FLOOR = 0,
  WALL = 1,
  CRATE = 2;

/** Lama satu langkah (ms) menurut jumlah sandal yang dipungut */
export const STEP_MS = [240, 205, 175, 150];
export const FUSE_MS = 2400,
  FLAME_MS = 500;
/** Api baru melukai setelah selama ini, supaya yang lari di saat terakhir tidak dihukum karena sinyal */
export const GRACE_MS = 150;
export const COUNT_MS = 3000;
/** Setelah selama ini pagar mulai menutup dari tepi */
export const LIMIT_MS = 75_000,
  CLOSE_MS = 300;
export const MAX_BOMBS = 5,
  MAX_RANGE = 6,
  SHIELD_MS = 1500;

export type Item = "petasan" | "mesiu" | "sandal" | "sarung";
export const ITEMS: Record<Item, { name: string; about: string }> = {
  petasan: {
    name: "Petasan tambahan",
    about: "Bisa memasang satu petasan lagi sekaligus.",
  },
  mesiu: { name: "Mesiu", about: "Ledakanmu satu petak lebih panjang." },
  sandal: { name: "Sandal jepit", about: "Larimu lebih cepat." },
  sarung: { name: "Sarung", about: "Menahan satu ledakan." },
};

export interface MapDef {
  id: string;
  name: string;
  rows: string[];
}
/** "#" tembok, selain itu lantai. Sudut-sudutnya tempat mulai */
export const MAPS: MapDef[] = [
  {
    id: "gang",
    name: "Gang Kampung",
    rows: [
      ".............",
      ".#.##.#.##.#.",
      ".#....#....#.",
      "...#.....#...",
      ".#...###...#.",
      "...#.....#...",
      ".#...###...#.",
      "...#.....#...",
      ".#....#....#.",
      ".#.##.#.##.#.",
      ".............",
    ],
  },
  {
    id: "pasar",
    name: "Pasar Pagi",
    rows: [
      ".............",
      ".##.##.##.##.",
      ".............",
      "..#..###..#..",
      ".##.......##.",
      "....#.#.#....",
      ".##.......##.",
      "..#..###..#..",
      ".............",
      ".##.##.##.##.",
      ".............",
    ],
  },
  {
    id: "sawah",
    name: "Pematang Sawah",
    rows: [
      ".............",
      "..#...#...#..",
      ".#...#.#...#.",
      "....#...#....",
      "..#...#...#..",
      ".#.........#.",
      "..#...#...#..",
      "....#...#....",
      ".#...#.#...#.",
      "..#...#...#..",
      ".............",
    ],
  },
];

export const at = (x: number, y: number) => y * W + x;
export const xy = (c: number): [number, number] => [c % W, Math.floor(c / W)];
export const DIRS: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/** Petak di sebelahnya ke arah d (0 atas, 1 kanan, 2 bawah, 3 kiri); -1 = keluar papan */
export function near(c: number, d: number) {
  const x = (c % W) + DIRS[d][0],
    y = Math.floor(c / W) + DIRS[d][1];
  return x < 0 || y < 0 || x >= W || y >= H ? -1 : at(x, y);
}
export const beside = (a: number, b: number) =>
  Math.abs((a % W) - (b % W)) +
    Math.abs(Math.floor(a / W) - Math.floor(b / W)) ===
  1;
/** Tempat mulai, urut kursi: dua pemain pertama berseberangan */
export const STARTS = [at(0, 0), at(W - 1, H - 1), at(W - 1, 0), at(0, H - 1)];

/** Petak yang kena kalau petasan di c dengan panjang `range` meledak. Api berhenti di tembok, dan di peti yang dihancurkannya */
export function blast(
  grid: ArrayLike<number>,
  c: number,
  range: number,
): number[] {
  const out = [c];
  for (let d = 0; d < 4; d++) {
    let n = c;
    for (let k = 0; k < range; k++) {
      n = near(n, d);
      if (n < 0 || grid[n] === WALL) break;
      out.push(n);
      if (grid[n] === CRATE) break;
    }
  }
  return out;
}

/** Urutan petak yang ditutup pagar: melingkar dari tepi ke tengah */
export const SPIRAL: number[] = (() => {
  const out: number[] = [];
  let l = 0,
    t = 0,
    r = W - 1,
    b = H - 1;
  while (l <= r && t <= b) {
    for (let x = l; x <= r; x++) out.push(at(x, t));
    for (let y = t + 1; y <= b; y++) out.push(at(r, y));
    if (b > t) for (let x = r - 1; x >= l; x--) out.push(at(x, b));
    if (r > l) for (let y = b - 1; y > t; y--) out.push(at(l, y));
    l++;
    t++;
    r--;
    b--;
  }
  return out;
})();

/** Isi satu pemain di papan */
export interface Kid {
  /** Petak yang ditempati, atau yang sedang dituju kalau lagi melangkah */
  c: number;
  /** Naik tiap kali server yang memindahkan (awal ronde, langkah ditolak); client harus ikut */
  n: number;
  alive: boolean;
  /** Sedang digerakkan server (bot, atau orangnya pergi) */
  drive: boolean;
  speed: number;
  max: number;
  range: number;
  shield: boolean;
  /** Kebal sampai waktu game ini */
  safe: number;
}
export interface Board {
  /** Naik tiap ada yang berubah */
  v: number;
  /** Waktu ronde ini dalam ms; hitung mundurnya negatif */
  t: number;
  round: number;
  map: number;
  /** 143 angka: lantai, tembok, atau peti */
  grid: string;
  items: [number, Item][];
  bombs: { c: number; at: number; range: number; who: number }[];
  /** [petak, mulai, selesai] */
  flames: [number, number, number][];
  /** Kapan pagar mulai menutup */
  fence: number;
  kids: Kid[];
  wins: number[];
  /** Ronde selesai: nomor kursi pemenangnya, atau -1 kalau seri */
  over: number | null;
}
/** Dikirim lewat jalur "live" tiap papannya berubah */
export interface PetasanPacket {
  k: "petasan";
  s: Board;
}
