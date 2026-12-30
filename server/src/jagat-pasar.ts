// Harga pasar Jagat Rempah: harga bangunan, koin, dan tukaran mengikuti keadaan meja, dihitung ulang tiap ganti musim.
// Modelnya dilatih sekali di luar server dari ronde bot (lihat docs/arsitektur.md); di sini cuma dipakai.
import type { Goods } from "./rempah-map.js";

/** Rata-rata dan sebaran tiap ciri: skor tertinggi / target, putaran / target, selisih skor / target, bandar per pemain, lalu ciri map: titik darat per pemain / target, petak barang per pemain / target x 10, dan timpangnya jumlah petak antar barang */
const MEAN = [0.3776, 0.2554, 0.1951, 8.8909, 1.1135, 2.088, 0.3024],
  SPREAD = [0.2978, 0.1581, 0.1692, 7.204, 0.235, 0.4386, 0.1935];
/** Empat fase hasil k-means (letaknya dalam ciri yang sudah disamakan skalanya), dan rumus kemajuan ronde di tiap fase */
const PHASES = [
  {
    at: [-0.782, -0.575, -0.7, -0.753, 0.795, 0.945, -0.455],
    w: [0.549, 0.044, 0.199, 0.018, 0.056, -0.03, -0.039, -0.02],
  },
  {
    at: [1.053, 0.48, 1.057, 1.037, -1.094, -1.094, 0.065],
    w: [0.542, 0.176, -0.082, 0.038, 0.013, 0.149, -0.159, -0.125],
  },
  {
    at: [-0.734, -0.801, -0.63, -0.76, -0.746, -0.889, 0.42],
    w: [0.547, -0.095, 0.386, 0.113, 0.035, 0.054, -0.116, -0.029],
  },
  {
    at: [0.976, 1.234, 0.76, 0.985, 0.792, 0.798, -0.049],
    w: [0.581, 0.217, -0.017, 0.011, 0.036, -0.041, 0.022, 0.064],
  },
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
/** Ramalan selisih skor di akhir ronde, sebagai bagian dari skor pemenang: [tetap, skor tertinggi / target, putaran / target, selisih skor / target, sebaran panen] */
const GAP = [0.336, -0.263, -0.174, 1.012, 0.021];
export const gapOf = (traits: number[]) =>
  traits.reduce((a, x, i) => a + x * GAP[i + 1], GAP[0]);

/** Tambahan umum: `max` barang di ujung ronde. Bangunan bisa `floor` barang paling murah untuk tiap bahan */
export const MARKET = {
  every: 5,
  max: 4.5,
  curve: 1.9,
  floor: 1,
  /** Barang langka penuh di panen (1 - scarce) kali rata-rata, melimpah penuh di (1 + ample) kali */
  scarce: 0.6,
  ample: 0.8,
  /** Panen satu pemain untuk satu barang dihitung paling banyak segini kali jatah ratanya, supaya barang yang menumpuk di satu orang tidak dianggap melimpah */
  heap: 1.5,
  /** Titik darat per pemain di map biasa. Map yang lebih sempit tambahannya naik lebih cepat, yang lebih lapang lebih pelan */
  land: 130,
  tight: [0.8, 1.6],
  coin: 3,
  coinMin: 2,
  coinMax: 6,
  /** Tukaran di pasar tidak pernah lebih murah atau lebih mahal dari ini */
  swapMin: 2,
  swapMax: 6,
};
/** Bantuan (potongan harga, barang tiap putaran, dan Festival) cuma untuk yang panennya kurang DAN poinnya tidak unggul: penuh sampai `full` kali rata-rata poin meja, habis di `none` kali. Tanpa ini, sengaja memilih tempat jelek jadi untung. `loss` = selama dibantu, barter tiap putaran paling banyak rugi segini barang, supaya bantuannya tidak dititipkan ke teman */
export const HELP = { full: 0.9, none: 1.1, loss: 1 };
/** Bagian bantuan yang diterima, 0 sampai 1, dari poin yang terlihat semua orang */
export const helpOf = (points: number, mean: number) =>
  mean
    ? Math.max(
        0,
        Math.min(1, (HELP.none - points / mean) / (HELP.none - HELP.full)),
      )
    : 1;

/** Selisih panen dari rata-rata meja, dalam persen: mulai `from` harganya bergeser 1, lalu 1 lagi tiap `step`, paling banyak `max`. `aid` = bagian kekurangannya yang diganti tiap putaran */
export const FAIR = { from: 20, step: 10, max: 6, aid: 0.75 };

/** Sedekah Bumi: tiap ganti musim, yang panennya `FAIR.from`% di atas rata-rata menyerahkan sebagian kelebihannya ke Lumbung. Tarifnya 0 sampai `rate`, menurut ramalan selisih skor antara `calm` dan `calm + span`. Festival tiap `feast` putaran membagi isi Lumbung menurut kekurangan panen */
export const BARN = {
  /** Kelebihan dihitung dari segini kali rata-rata */ above: 1.1,
  /** Kekurangan dihitung sampai segini kali rata-rata */ below: 0.9,
  rate: 0.6,
  calm: 0.2,
  span: 0.25,
  feast: 10,
};
export const titheOf = (gap: number) =>
  BARN.rate * Math.max(0, Math.min(1, (gap - BARN.calm) / BARN.span));

/** Satu catatan grafik, tiap ganti musim */
export interface MarketLog {
  round: number;
  /** Harga tiap barang dalam koin */ coins: number[];
  /** Jumlah bahan kampung, bandar, dan keraton untuk panen rata-rata */ cost: number[];
  /** Panen tiap pemain dibanding rata-rata, persen */ wealth: number[];
  /** Poin tiap pemain yang terlihat semua orang */ points: number[];
  /** Isi Lumbung sesudah Sedekah Bumi, sebelum Festival */ barn: number;
}
export interface Market {
  /** Putaran terakhir harganya dihitung, 0 = belum pernah */ at: number;
  /** Tambahan umum tiap bangunan */ add: number;
  /** Panen tiap barang dibanding rata-rata semua barang, 1 = wajar */ supply: number[];
  /** Sama, tapi tumpukan di satu pemain tidak ikut dihitung. Dipakai untuk bahan bangunan */ even: number[];
  /** Panen tiap pemain dibanding rata-rata meja, dalam persen */ wealth: number[];
  /** Bagian bantuan tiap pemain menurut poinnya, dihitung tiap putaran */ help: number[];
  /** Rugi tiap pemain dari barter putaran ini, selama dibantu */ lost: number[];
  /** Bantuan yang belum genap satu barang */ owed: number[];
  /** Tarif Sedekah Bumi yang terakhir dihitung */ tithe: number;
  /** Isi Lumbung; null = ronde yang mulai sebelum ada Lumbung */ barn:
    number[] | null;
  log: MarketLog[];
}
export const newMarket = (goods: number, players: number): Market => ({
  at: 0,
  add: 0,
  supply: Array(goods).fill(1),
  even: Array(goods).fill(1),
  wealth: Array(players).fill(0),
  help: Array(players).fill(1),
  lost: Array(players).fill(0),
  owed: Array(players).fill(0),
  tithe: 0,
  barn: Array(goods).fill(0),
  log: [],
});
/** Ronde dari sebelum ada Lumbung */
export const fillMarket = (m: Market) => {
  m.even ??= [...m.supply];
  m.tithe ??= 0;
  m.barn ??= null;
  m.log ??= [];
  m.help ??= m.wealth.map(() => 1);
  m.lost ??= m.wealth.map(() => 0);
};
/** Pasokan tiap barang dibanding rata-rata: `total` apa adanya, `even` dengan tumpukan satu pemain dibatasi */
export function supplyOf(own: number[][]) {
  const goods = own[0].map((_, g) => g),
    each = goods.map((g) => own.reduce((a, y) => a + y[g], 0)),
    fair = each.reduce((a, n) => a + n, 0) / each.length,
    cap = (MARKET.heap * fair) / own.length,
    flat = goods.map((g) => own.reduce((a, y) => a + Math.min(y[g], cap), 0)),
    mean = flat.reduce((a, n) => a + n, 0) / flat.length;
  return { total: each.map((n) => n / fair), even: flat.map((n) => n / mean) };
}
/** Longgar atau sempitnya map: pengali tambahan umum */
export const tightOf = (landPerPlayer: number) =>
  Math.max(
    MARKET.tight[0],
    Math.min(MARKET.tight[1], MARKET.land / landPerPlayer),
  );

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
export const surplus = (progress: number, tight = 1) =>
  Math.round(MARKET.max * tight * progress ** MARKET.curve);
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
