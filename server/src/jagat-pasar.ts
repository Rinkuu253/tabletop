// Harga pasar Jagat Rempah: harga bangunan, koin, dan tukaran mengikuti keadaan meja, dihitung ulang tiap ganti musim.
// Modelnya dilatih sekali di luar server dari ronde bot (lihat docs/arsitektur.md); di sini cuma dipakai.
import type { Goods } from "./rempah-map.js";

/** Rata-rata dan sebaran tiap ciri meja: skor tertinggi / target, putaran / target, selisih skor / target, bandar per pemain */
const MEAN = [0.3777, 0.2551, 0.1949, 8.891],
  SPREAD = [0.2983, 0.1583, 0.1687, 7.204];
/** Empat fase hasil k-means (letaknya dalam ciri yang sudah disamakan skalanya), dan rumus kemajuan ronde di tiap fase */
const PHASES = [
  {
    at: [-0.981, -0.98, -0.882, -0.991],
    w: [0.627, 0.035, 0.186, 0.084, 0.131],
  },
  { at: [-0.065, 0.082, 0.028, -0.039], w: [0.555, 0.107, 0.018, 0.081, 0.11] },
  { at: [1.12, 1.184, 0.414, 1.309], w: [0.461, 0.136, 0.071, 0.025, 0.063] },
  { at: [1.434, 1.04, 1.887, 1.161], w: [0.564, 0.098, -0.015, 0.063, 0.05] },
];
/** Seberapa jauh ronde sudah berjalan, 0 sampai 1. Tiap fase ikut bersuara menurut dekatnya (fuzzy), jadi tidak ada lompatan */
export function progressOf(traits: number[]) {
  const z = traits.map((x, i) => (x - MEAN[i]) / SPREAD[i]),
    near = PHASES.map(
      ({ at }) => 1 / (at.reduce((a, c, i) => a + (z[i] - c) ** 2, 0) + 1e-9),
    ),
    all = near.reduce((a, n) => a + n, 0),
    k = PHASES.reduce(
      (a, { w }, j) =>
        a + (near[j] / all) * z.reduce((b, x, i) => b + x * w[i + 1], w[0]),
      0,
    );
  return Math.max(0, Math.min(1, k));
}

/** Tambahan umum: `max` barang di ujung ronde. Bangunan bisa `floor` barang paling murah untuk tiap bahan */
export const MARKET = {
  every: 5,
  max: 4.5,
  curve: 1.9,
  floor: 1,
  /** Barang langka penuh di panen (1 - scarce) kali rata-rata, melimpah penuh di (1 + ample) kali */
  scarce: 0.6,
  ample: 0.8,
  coin: 3,
  coinMin: 2,
  coinMax: 6,
  /** Tukaran ke bank tidak pernah lebih murah atau lebih mahal dari ini */
  swapMin: 2,
  swapMax: 6,
};
/** Selisih panen dari rata-rata meja, dalam persen: mulai `from` harganya bergeser 1, lalu 1 lagi tiap `step`, paling banyak `max`. `aid` = bagian kekurangannya yang diganti bank */
export const FAIR = { from: 20, step: 10, max: 6, aid: 0.5 };

export interface Market {
  /** Putaran terakhir harganya dihitung, 0 = belum pernah */ at: number;
  /** Tambahan umum tiap bangunan */ add: number;
  /** Panen tiap barang dibanding rata-rata semua barang, 1 = wajar */ supply: number[];
  /** Panen tiap pemain dibanding rata-rata meja, dalam persen */ wealth: number[];
  /** Bantuan yang belum genap satu barang */ owed: number[];
}
export const newMarket = (goods: number, players: number): Market => ({
  at: 0,
  add: 0,
  supply: Array(goods).fill(1),
  wealth: Array(players).fill(0),
  owed: Array(players).fill(0),
});

/** -1 = langka sekali, 0 = wajar, 1 = melimpah sekali */
export const gluts = (supply: number[]) =>
  supply.map((q) =>
    q < 1
      ? -Math.min(1, (1 - q) / MARKET.scarce)
      : Math.min(1, (q - 1) / MARKET.ample),
  );
/** Berapa barang harganya bergeser: -1 langka, 0 wajar, 1 atau 2 melimpah */
export const shiftOf = (supply: number[]) =>
  gluts(supply).map((g) => Math.round(g < 0 ? g : g * 2) || 0);
export const surplus = (progress: number) =>
  Math.round(MARKET.max * progress ** MARKET.curve);
/** Geseran harga dari kaya atau miskinnya pemain */
export const fairness = (wealth: number) => {
  const gap = Math.abs(wealth) - FAIR.from;
  return gap < 0
    ? 0
    : Math.sign(wealth) * Math.min(FAIR.max, 1 + Math.floor(gap / FAIR.step));
};
/** Harga bangunan: bahan langka turun, bahan melimpah naik, lalu tambahannya jatuh ke bahan yang paling melimpah. `add` minus = potongan */
export function marketCost(base: Goods, supply: number[], add: number): Goods {
  const shift = shiftOf(supply),
    glut = gluts(supply),
    out = base.map((n, i) =>
      n ? Math.max(MARKET.floor, n + shift[i]) : 0,
    ) as Goods;
  for (let k = 0; k < add; k++) {
    const pick = (i: number) => Math.max(0.15, supply[i]) / (out[i] + 1),
      i = base.reduce(
        (b, n, i) =>
          n && glut[i] > -0.5 && (b < 0 || pick(i) > pick(b)) ? i : b,
        -1,
      );
    if (i < 0) break;
    out[i]++;
  }
  for (let k = 0; k > add; k--) {
    const i = out.reduce(
      (b, n, i) => (n > MARKET.floor && (b < 0 || n > out[b]) ? i : b),
      -1,
    );
    if (i < 0) break;
    out[i]--;
  }
  return out;
}
/** Harga tiap barang dalam koin: yang langka mahal, yang melimpah murah */
export const coinsOf = (supply: number[]) =>
  supply.map((q) =>
    Math.max(
      MARKET.coinMin,
      Math.min(
        MARKET.coinMax,
        Math.round(MARKET.coin * Math.max(q, 0.05) ** -0.6),
      ),
    ),
  );
/** Banyaknya `give` untuk 1 `get`, dari tukaran dasarnya (4, atau 3 dan 2 di pelabuhan) dan harga koin keduanya */
export const swapOf = (
  rate: number,
  coins: number[],
  give: number,
  get: number,
) =>
  Math.max(
    MARKET.swapMin,
    Math.min(MARKET.swapMax, Math.round((rate * coins[get]) / coins[give])),
  );
