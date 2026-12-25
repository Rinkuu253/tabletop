// Mekanik khas tiap tema Monopoly: angka, hitungan murni, dan bentuk yang dikirim ke layar.
// Tanpa import runtime selain data papan, karena client juga memakainya. Jalannya ada di juragan.ts bagian "mekanik khas".
import { SIZE, type Theme, type ThemeId, type Tile } from "./juragan-data.js";

const five = (n: number) => Math.round(n / 5) * 5;

// ---------- IT Daily ----------
/** Tiap sekian putaran satu server down, pulih sendiri setelah sekian putaran; hadiah untuk lawan yang memperbaikinya */
export const DOWN_EVERY = 3, DOWN_LAST = 5, BOUNTY_FIX = 75;

// ---------- Jalanan Jakarta ----------
/** Tiap sekian putaran dua petak di sisi 2 dan 3 kebanjiran selama sekian putaran; melewatinya menghabiskan sekian langkah */
export const FLOOD_EVERY = 3, FLOOD_LAST = 2, FLOOD_SLOW = 2;
/** Langkah yang benar-benar terjadi setelah macet di petak banjir */
export function wade(down: number[], from: number, steps: number) {
  let walked = 0;
  for (let left = steps; left > 0;) { walked++; left--; if (down.includes((from + walked) % SIZE)) left -= FLOOD_SLOW; }
  return walked;
}

// ---------- Anak Kos ----------
/** Tanggal di putaran itu: maju 5 hari tiap putaran */
export const dayOf = (round: number) => 1 + ((round - 1) % 6) * 5;
export const seasonOf = (round: number): "muda" | "biasa" | "tua" => (dayOf(round) <= 6 ? "muda" : dayOf(round) >= 21 ? "tua" : "biasa");
const FOOD = [0, 3], ROOMS = [6, 7];
/** Kasbon: sewa sampai segini boleh ditunda, dibayar 120% waktu lewat Start */
export const KASBON = 150;
export const kasbonOf = (n: number) => five(n * 1.2);

// ---------- Corporate ----------
export const KPI_EVERY = 5, KPI_BONUS = 200;
export type KpiId = "bangun" | "sewa" | "petak" | "tabung" | "gajian" | "aman";
export interface Kpi { id: KpiId; goal: number }
export const kpiText = ({ id, goal }: Kpi, t: Theme) => ({
  bangun: `Bangun ${goal} ${t.house}`, sewa: `Kumpulkan ${goal} ${t.unit} dari sewa`, petak: `Tambah ${goal} petak`,
  tabung: `Pegang uang ${goal} di akhir kuartal`, gajian: `Lewat ${t.tiles[0]} ${goal} kali`, aman: `Jangan sampai tertahan di ${t.tiles[10]}`,
})[id];

// ---------- WNI Hardcore ----------
/** Inflasi: naik 20% tiap 5 putaran, paling banyak dua kali lipat. Kena sewa, biaya bangun, nilai bangunan, dan pajak */
export const inflation = (round: number) => Math.min(2, (10 + 2 * Math.floor(round / 5)) / 10);
/** Pinjol: dapat 300, kembali 400, dipotong 200 tiap lewat Start, lewat batas = petak disita */
export const PINJOL = { get: 300, owe: 400, pay: 200, rounds: 8 };

// ---------- Arcade ----------
export const RECORD_FEE = 30, STAKE = 50;
/** Uang dari mesin; dengan taruhan, nilai 2 ke atas dobel dan di bawahnya tidak dapat apa-apa */
export const stakePay = (money: number, score: number, staked: boolean) => (staked ? (score >= 2 ? money * 2 : 0) : money);

// ---------- Gunung Api ----------
export const DAM_FEE = 75;
/** Panas bumi: lahan terdekat di kiri dan kanan tiap lava sewanya 1,5x */
export function springs(board: Tile[]) {
  const out = new Set<number>();
  board.forEach((t, i) => {
    if (t.t !== "lava") return;
    for (const d of [1, SIZE - 1]) for (let k = 1; k < SIZE; k++) { const at = (i + d * k) % SIZE; if (board[at].t === "prop") { out.add(at); break; } }
  });
  return [...out];
}

// ---------- Dungeon ----------
export type RelicId = "pedang" | "sepatu" | "lentera";
export const RELIC_PRICE = 200, LANTERN = 40;
export const RELICS: Record<RelicId, { name: string; about: string }> = {
  pedang: { name: "Pedang Api", about: "Dadu melawan monster +1, dan luka ke naga +2." },
  sepatu: { name: "Sepatu Maling", about: "Kebal semua jebakan." },
  lentera: { name: "Lentera Penjelajah", about: `Dapat ${LANTERN} tiap membuka petak tertutup yang kamu injak.` },
};

// ---------- Bajak Laut ----------
export const BOUNTY_MAX = 3, /** Tambahan rampasan tiap bintang milik perampok, dan milik korban */ BOUNTY_UP = 10, BOUNTY_HEAD = 20;

// ---------- Kota Zombie ----------
/** Denda di sarang (satu warna tertular semua), biaya pemiliknya membersihkan sarang, demam tiap giliran, dan vaksin di klinik lawan */
export const NEST_FEE = 100, NEST_CLEAN = 50, FEVER = 25, VACCINE = 50;
const CLINICS = ["Toko Obat", "Apotek Tua", "Klinik Gelap", "Rumah Sakit", "Laboratorium"];
export const clinicsOf = (t: Theme) => (t.id === "zombie" ? t.tiles.flatMap((name, i) => (CLINICS.includes(name) ? [i] : [])) : []);

// ---------- pengali yang dipakai server dan layar ----------
/** Pengali sewa dari keadaan papan (kalender, inflasi, panas bumi) */
export function areaRent(id: ThemeId, board: Tile[], round: number, i: number) {
  const t = board[i], g = t.t === "prop" ? t.group : -1;
  if (id === "wni") return inflation(round);
  if (id === "kos" && seasonOf(round) === "tua") return FOOD.includes(g) ? 0.5 : ROOMS.includes(g) ? 1.5 : 1;
  if (id === "gunung") return springs(board).includes(i) ? 1.5 : 1;
  return 1;
}
/** Sewa setelah semua pengali; dibulatkan ke 5 hanya kalau pengalinya pecahan */
export const times = (n: number, by: number) => (by === 1 ? n : five(n * by));
export const areaBuild = (id: ThemeId, round: number) => (id === "wni" ? inflation(round) : id === "kos" && seasonOf(round) === "muda" ? 0.8 : 1);
export const taxOf = (t: Theme, round: number) => times(t.tax, t.id === "wni" ? inflation(round) : t.id === "kos" && seasonOf(round) === "tua" ? 1.5 : 1);

/** Isi mekanik khas yang boleh dilihat satu pemain */
export interface KhasView {
  /** IT: server down. Jakarta: petak banjir */
  down: number[];
  /** Petakmu yang bisa kamu perbaiki sekarang */
  fix: { tile: number; cost: number }[];
  kasbon: { id: string; to: string; n: number }[];
  pinjol: { id: string; left: number; until: number }[];
  /** Kamu boleh ajukan pinjol sekarang; lunas = sisa yang bisa kamu lunasi sekarang */
  borrow: boolean; repay: number | null;
  /** Rahasia: cuma KPI milikmu */
  kpi: (Kpi & { have: number; until: number }) | null;
  /** Bebas pajak sekali, dan gaji berikutnya dipotong separuh */
  free: string[]; warned: string[];
  records: { tile: number; id: string }[];
  staked: boolean;
  /** Petakmu yang bisa dipasangi tanggul sekarang */
  dam: number[];
  relics: { id: string; relic: RelicId }[];
  /** Relik yang dijual di toko tempat pemain ini berhenti */
  ware: RelicId | null;
  bounty: { id: string; n: number }[];
  nest: number[];
  /** Kamu bisa beli vaksin di klinik tempatmu berdiri */
  vaccine: boolean;
  /** Arah putaran stasiun berikutnya, dan putaran kejadiannya */
  spin: { dir: 1 | -1; at: number } | null;
}
