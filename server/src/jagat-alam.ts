// Peristiwa alam di Jagat Rempah. Gempa dan Pancaroba: angka petak bertukar beberapa putaran, lalu kembali seperti semula.
// Dadunya tetap; yang berpindah cuma angka di petaknya. Tambang tidak pernah ikut.
// Cuaca: hujan menggandakan panen sebagian petak, badai menggagalkannya dan menghancurkan jembatan tanpa besi.
// Langit cerah: kabutnya menipis satu putaran, jenis petak di baliknya terlihat samar, angka dan hartanya tidak.
// Semua yang akan terjadi ditentukan dan ditunjukkan satu putaran sebelumnya; waktu tiba tidak ada undian lagi.
import { shuffle, type Rng } from "./game.js";
import { chance, type SeasonId } from "./rempah-map.js";

export type Alam = "gempa" | "pancaroba";
export type Langit = "hujan" | "badai" | "cerah";
/** Nama yang tampil di layar */
export const TITLES: Record<Alam | Langit, string> = {
  gempa: "Geram Raksasa Bumi",
  pancaroba: "Tarian Empat Angin",
  hujan: "Anugerah Dewi Hujan",
  badai: "Murka Raja Samudra",
  cerah: "Mata Dewa Langit",
};
/** at = putaran mulainya. Diumumkan satu putaran sebelumnya, lengkap dengan petak dan jembatan yang kena */
export interface Sky {
  kind: Langit;
  at: number;
  tiles: number[];
  edges: number[];
}
/** Lamanya, putaran pertama yang mungkin, dan jedanya. Badai baru ada mulai babak 2, tidak pernah dua kali berturut-turut */
export const SKY_LAST = 2,
  SKY_FIRST = 3,
  SKY_GAP = [3, 4, 5],
  STORM_ACT = 2,
  STORM_ODDS = 0.8,
  /** Langit cerah: peluangnya menggantikan hujan, dan sisa kabut paling sedikit supaya masih ada gunanya */
  CLEAR_ODDS = 0.45,
  CLEAR_MIN = 12;
/** Berapa putaran cuacanya berlaku */
export const lastOf = (kind: Langit) => (kind === "cerah" ? 1 : SKY_LAST);
/** Bagian petak di seluruh peta yang diberkahi hujan, bagian panen tiap pemain yang gagal karena badai, dan jembatan paling banyak yang hancur tiap pemain */
export const BLESS = 0.2,
  BLIGHT = 0.3,
  WRECKS = 2;
/** c = petak, was = angka aslinya, to = angka sementaranya */
export interface Swap {
  c: number;
  was: number;
  to: number;
}
/** Yang sedang diumumkan (swaps kosong) atau sedang berlaku. at = putaran mulainya, area = petak yang retak */
export interface Shift {
  kind: Alam;
  at: number;
  area: number[];
  swaps: Swap[];
  /** Pertukaran yang akan terjadi, sudah pasti sejak diumumkan */ plan?: Swap[];
}

/** Babak akhir: mulai waktu ada yang poinnya sampai sekian bagian dari target. Sebelum itu tidak ada gempa atau pancaroba */
export const LATE = 0.6;
/** Tiga babak: mulai waktu pemimpinnya mencapai sekian bagian dari target. Tiap babak membuka hal baru */
export const ACTS: {
  from: number;
  name: string;
  opens: string;
  /** Cuma di peta yang punya laut */ sea?: string;
}[] = [
  {
    from: 0,
    name: "Merintis",
    opens: "Buka lahan, tambang, dan jalur ke kota dagang.",
  },
  {
    from: 0.3,
    name: "Jalur dagang ramai",
    opens:
      "Karavan sekarang muat 6 barang, bukan 4. Badai Murka Raja Samudra mulai bisa datang.",
    sea: "Armada Kabut Hitam mulai mengincar pantai kalian.",
  },
  {
    from: LATE,
    name: "Babak akhir",
    opens:
      "Geram Raksasa Bumi dan Tarian Empat Angin mulai bisa mengubah angka petak. Perompak bisa disewa pakai emas.",
  },
];
export const opensAt = (i: number, sea: boolean) =>
  [ACTS[i].opens, sea && ACTS[i].sea].filter(Boolean).join(" ");
export const actAt = (points: number, goal: number) =>
  ACTS.filter((a) => points >= Math.ceil(goal * a.from)).length;
/** Kabar besar yang disimpan untuk dibaca lagi */
export const NEWS_KEPT = 20;
export type NewsKind =
  | "inflasi"
  | "pasar"
  | "festival"
  | "babak"
  | "tambang"
  | "bazaar"
  | "permintaan"
  | "hama"
  | "alam"
  | "berkah"
  | "badai"
  | "cerah"
  | "pulau"
  | "armada"
  | "musim";
export interface News {
  n: number;
  round: number;
  kind: NewsKind;
  title: string;
  about: string;
  /** Inflasi: tambahan sebelum dan sesudahnya */ prices?: [number, number];
  /** Musim yang baru tiba */ season?: SeasonId;
}
export const lateAt = (goal: number) => Math.ceil(goal * LATE);
/** Berlaku sekian putaran, lalu jedanya sebelum pengumuman berikutnya */
export const ALAM_LAST = 3,
  ALAM_GAP = [5, 6];
export const QUAKE_PAIRS = 2,
  QUAKE_REACH = 1,
  PANCAROBA_ODDS = 0.35;
const NUMBERS = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];

/** Untung rugi tiap pemain dari pertukaran ini, dalam titik angka. weigh[p][c] = panen p dari petak c */
export const effect = (swaps: Swap[], weigh: number[][]) =>
  weigh.map((w) =>
    swaps.reduce((a, s) => a + (chance(s.to) - chance(s.was)) * w[s.c], 0),
  );

/** Pasangan petak yang bertukar angka. Tiap pasang ada bangunannya, bedanya terasa, dan `spared` tidak rugi; kosong kalau tidak ada yang cocok */
export function quakeSwaps(
  rng: Rng,
  num: number[],
  area: number[],
  weigh: number[][],
  spared: number[],
  tries = 40,
): Swap[] {
  const lived = (c: number) => weigh.some((w) => w[c] > 0);
  let best: Swap[] = [];
  for (let k = 0; k < tries && best.length < QUAKE_PAIRS * 2; k++) {
    const left = shuffle([...area], rng),
      out: Swap[] = [];
    while (left.length && out.length < QUAKE_PAIRS * 2) {
      const a = left.pop()!,
        i = left.findIndex(
          (b) =>
            Math.abs(chance(num[a]) - chance(num[b])) >= 2 &&
            (lived(a) || lived(b)),
        );
      if (i < 0) continue;
      const [b] = left.splice(i, 1);
      out.push(
        { c: a, was: num[a], to: num[b] },
        { c: b, was: num[b], to: num[a] },
      );
    }
    const sums = effect(out, weigh);
    if (out.length > best.length && spared.every((p) => sums[p] >= 0))
      best = out;
  }
  return best;
}

/** Semua petak berangka sama pindah ke angka lain yang titiknya beda. Dari beberapa undian dipilih yang paling ringan untuk `spared` */
export function seasonSwaps(
  rng: Rng,
  num: number[],
  area: number[],
  weigh: number[][],
  spared: number[],
): Swap[] {
  let best: Swap[] = [],
    least = Infinity;
  for (let k = 0; k < 400 && least > 0; k++) {
    const mix = shuffle([...NUMBERS], rng);
    if (mix.some((n, i) => chance(n) === chance(NUMBERS[i]))) continue;
    const out = area.map((c) => ({
        c,
        was: num[c],
        to: mix[NUMBERS.indexOf(num[c])],
      })),
      sums = effect(out, weigh),
      harm = spared.reduce((a, p) => a + Math.max(0, -sums[p]), 0);
    if (harm < least) {
      best = out;
      least = harm;
    }
  }
  return best;
}
