// Dagang di Jagat Rempah: kota dagang netral, harganya, dan karavan. Dipakai server dan client,
// supaya perkiraan hasil di layar dihitung dengan cara yang sama seperti waktu karavannya sampai.
import { bazaarPrice, WARES } from "./jagat-data.js";
import type { Rng } from "./game.js";
import { DESERT_PAY, GURUN, OASE, STAMINA, STEP } from "./jagat-lingkungan.js";
import { onRiver } from "./rempah-laut.js";
import {
  CENGKIH,
  GOODS,
  gridOf,
  ORE,
  PALA,
  type RempahMap,
} from "./rempah-map.js";

/** Muatan: semua barang lalu barang jadi */
export type Cargo = number[];
export const KINDS = GOODS.length + WARES.length;
export const emptyCargo = (): Cargo => Array<number>(KINDS).fill(0);

export const CITY_NAMES = ["Karang", "Labuan", "Watu", "Muara"];
/** Muatan paling banyak, ruas tiap putaran, dan ongkos jalan: 1 koin tiap sekian ruas */
/** Muatan karavan di babak 1, dan mulai babak 2 */
export const LOAD = 4,
  LOAD_MORE = 6;
export const loadAt = (act: number) => (act > 1 ? LOAD_MORE : LOAD);
export const PACE = 3,
  HAUL = 3;
/** Pengawal karavan, dalam koin: muatannya aman dari perompak sampai tujuan */
export const GUARD_COINS = 3;
/** Belanja pulang: hasil kota paling banyak sekian, harganya naik 1 tiap diborong */
export const BACK = 3,
  CHEAP_MAX = 3;
/** Harga barang di kota termurah sampai termahal, tambahan untuk rempah (cengkih dan pala), dan pengali untuk barang jadi */
const RAW = [1, 2, 2, 3],
  SPICE = 1,
  WARE_SPREAD = [0.7, 0.9, 1.1, 1.3];

export interface City {
  c: number;
  name: string;
  /** Hasil kotanya: di sini paling murah, dan bisa dibeli untuk dibawa pulang */
  stuff: number;
  cheap: number;
  /** Harga biasa, dan harga sekarang */
  base: number[];
  now: number[];
  /** Kota di gurun: membayar lebih mahal */
  dear?: boolean;
}
export interface Caravan {
  p: number;
  city: number;
  cargo: Cargo;
  /** Titik yang dilewati, dan sudah sampai titik ke berapa */
  path: number[];
  at: number;
  /** Jagoan ikut jalan, dan uangnya dibelanjakan hasil kota */
  escort: boolean;
  back: boolean;
  /** Membayar pengawal, jadi aman dari perompak; dan sudah kecurian di perjalanan ini */
  guard?: boolean;
  robbed?: boolean;
}

export const lowest = (item: number, base: number) =>
  item < ORE ? 1 : Math.ceil(base / 2);
export const drop = (item: number) => (item < ORE ? 1 : 2);
/** Tenaga untuk satu ruas: di sungai ringan, di gurun berat kecuali di tepi oasis */
export function stepOf(map: RempahMap, e: number) {
  if (!map.terrain?.length) return STEP.biasa;
  const at = gridOf(map.size).edges[e].cells.map((c) => map.terrain![c]);
  return onRiver(map, e)
    ? STEP.sungai
    : at.includes(GURUN) && !at.includes(OASE)
      ? STEP.gurun
      : STEP.biasa;
}
/** Sampai titik ke berapa karavan di titik `at` berjalan dalam satu putaran */
export function hop(map: RempahMap, path: number[], at: number) {
  const { verts, edges } = gridOf(map.size);
  for (let left = STAMINA; at < path.length - 1; at++) {
    const e = verts[path[at]].edges.find(
      (x) => edges[x].a === path[at + 1] || edges[x].b === path[at + 1],
    )!;
    if ((left -= stepOf(map, e)) < 0) break;
  }
  return at;
}
/** Berapa putaran sampai ujung jalannya */
export function roundsFor(map: RempahMap, path: number[]) {
  let n = 0;
  for (let at = 0; at < path.length - 1; n++) at = hop(map, path, at);
  return Math.max(1, n);
}
/** Tambahan harga di kota gurun */
const pay = (city: Pick<City, "dear">, item: number) =>
  !city.dear ? 0 : item < ORE ? DESERT_PAY.good : DESERT_PAY.ware;

/** Pesanan berisi satu atau dua barang jadi, boleh kembar. Cukup atau tidak dari stok ini (nomor barang jadi → banyaknya) */
export const fills = (wares: number[], stock: number[]) =>
  wares.every((w) => stock[w] >= wares.filter((x) => x === w).length);

/** Menjual muatan satu per satu: tiap terjual harganya turun. `now` tidak diubah, harga sesudahnya dikembalikan */
export function sell(
  city: Pick<City, "now" | "base">,
  cargo: Cargo,
  fair: boolean,
) {
  const now = [...city.now];
  let coins = 0;
  cargo.forEach((n, i) => {
    for (let k = 0; k < n; k++) {
      coins +=
        i < ORE ? now[i] : bazaarPrice(now[i], !!WARES[i - ORE].jewel, fair);
      now[i] = Math.max(lowest(i, city.base[i]), now[i] - drop(i));
    }
  });
  return { coins, now };
}

const shuffled = (rng: Rng, xs: number[]) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Empat kota berjauhan, tersebar di pulau yang berbeda dulu. `ok` = petak yang boleh dipakai. Kalau petanya punya gurun, kota terakhir berdiri di pasirnya */
export function makeCities(
  rng: Rng,
  map: RempahMap,
  ok: (c: number) => boolean,
): City[] {
  const { cells } = gridOf(map.size),
    size = (k: number) => map.island.filter((x) => x === k).length;
  const isles = [...new Set(map.island.filter((x) => x >= 0))].sort(
      (a, b) => size(b) - size(a),
    ),
    spots = map.island.flatMap((x, c) => (x >= 0 && ok(c) ? [c] : [])),
    sand = map.island.flatMap((x, c) =>
      x >= 0 && map.good[c] < 0 && map.terrain?.[c] === GURUN ? [c] : [],
    ),
    at: number[] = [];
  const inland = (c: number) =>
    cells[c].near.filter((d) => map.island[d] >= 0).length;
  for (let i = 0; i < CITY_NAMES.length; i++) {
    const here = spots.filter(
        (c) => map.island[c] === isles[i % isles.length] && !at.includes(c),
      ),
      pool =
        sand.length && i === CITY_NAMES.length - 1
          ? sand
          : here.length
            ? here
            : spots.filter((c) => !at.includes(c));
    const gap = (c: number) =>
      Math.min(
        6,
        ...at.map((d) =>
          Math.hypot(cells[c].x - cells[d].x, cells[c].y - cells[d].y),
        ),
      );
    // Jauh dari kota lain, dan sebisanya dikelilingi darat supaya mudah didatangi dari semua arah
    const best = pool
      .map((c) => ({ c, n: gap(c) * 2 + inland(c) + rng() }))
      .sort((a, b) => b.n - a.n)[0];
    if (best) at.push(best.c);
  }
  const stuffs = shuffled(
      rng,
      GOODS.map((_, g) => g),
    ),
    n = at.length;
  // Tiap barang punya kota yang murah dan kota yang mahal
  const table = Array.from({ length: KINDS }, (_, i) => {
    const row = shuffled(
        rng,
        RAW.map((_, k) => k),
      ),
      home = stuffs.indexOf(i);
    if (i < ORE && home < n) {
      const k = row.indexOf(0);
      [row[k], row[home]] = [row[home], row[k]];
    }
    return row.map((k) =>
      i < ORE
        ? RAW[k] + (i === CENGKIH || i === PALA ? SPICE : 0)
        : Math.round(WARES[i - ORE].price * WARE_SPREAD[k]),
    );
  });
  return at.map((c, k) => {
    const dear = sand.includes(c) ? { dear: true as const } : {},
      base = table.map((row, i) => row[k] + pay(dear, i));
    return {
      c,
      name: CITY_NAMES[k],
      stuff: stuffs[k],
      cheap: 1,
      base,
      now: [...base],
      ...dear,
    };
  });
}

/** Harga barang jadi `w` di kota ke-k, untuk ronde yang mulai sebelum barang itu ada */
export const wareAt = (w: number, k: number, city: Pick<City, "dear">) =>
  Math.round(WARES[w].price * WARE_SPREAD[(k + w) % WARE_SPREAD.length]) +
  pay(city, ORE + w);

/** Tiap putaran: harga kembali 1 ke harga biasanya, dan sesekali dua kota bertukar selera untuk satu barang */
export function drift(
  rng: Rng,
  cities: City[],
): { item: number; city: City } | null {
  for (const x of cities) {
    x.now = x.now.map((n, i) => n + Math.sign(x.base[i] - n));
    x.cheap = Math.max(1, x.cheap - 1);
  }
  const item = Math.floor(rng() * KINDS),
    free = cities.filter((x) => x.stuff !== item);
  if (free.length < 2) return null;
  const [a, b] = shuffled(
    rng,
    free.map((_, i) => i),
  ).map((i) => free[i]);
  [a.base[item], b.base[item]] = [
    b.base[item] - pay(b, item) + pay(a, item),
    a.base[item] - pay(a, item) + pay(b, item),
  ];
  const city = a.base[item] > b.base[item] ? a : b;
  return city.base[item] - (city === a ? b : a).base[item] >
    (item < ORE ? 1 : 3)
    ? { item, city }
    : null;
}
