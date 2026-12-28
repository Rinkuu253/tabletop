// Isi laut Jalur Rempah, cuma untuk peta kepulauan: kolam ikan, harta hanyut, arus, badai keliling, dan gurita raksasa. Masing-masing bisa dinyalakan sendiri.
// Dipakai server dan client, supaya harga jalur di layar selalu sama dengan yang ditagih.
import type { Rng } from "./game.js";
import {
  costOf,
  gridOf,
  goodsOf,
  isJagat,
  JAGAT_COST,
  KAYU,
  type Extra,
  type Goods,
  type Hap,
  type RempahMap,
  type SeasonId,
  vast,
} from "./rempah-map.js";
import { KUTUB, RIMBA } from "./jagat-lingkungan.js";

/** Ikan dari satu kolam yang panen, dan simpanan paling banyak. 1 ikan menahan satu rampasan, atau membuat satu petakmu panen lagi */
export const FISH = 1,
  FISH_MAX = 5;
/** Gurita datang di putaran ini, dan nyawanya sekian tiap pemain */
export const KRAKEN_ROUND = 3,
  KRAKEN_HP = 3;
/** Satu pukulan ke gurita: harganya, kerusakan terbesarnya, upahnya, dan poin untuk yang menumbangkan */
export const HARPOON: Goods = [1, 0, 0, 0, 0],
  HARPOON_MAX = 3,
  HARPOON_COINS = 2,
  KRAKEN_POINTS = 2;
/** Harta hanyut: peluang tiap isinya dari 100. Sisanya kartu kabar */
export const LOOT_GOODS = 3,
  LOOT_ODDS = { barang: 50, mutiara: 20 };
/** Isi harta di Jagat Rempah sudah pasti dan terlihat semua orang: tergantung petaknya, dengan perbandingan yang sama */
export const lootAt = (c: number) => (c * 37 + 11) % 100;
export const lootKind = (x: number) =>
  x < LOOT_ODDS.mutiara
    ? "mutiara"
    : x < LOOT_ODDS.mutiara + LOOT_ODDS.barang
      ? "barang"
      : "kartu";
const AMOUNT = {
  besar: { flow: 6, fish: 5, loot: 4 },
  kerajaan: { flow: 8, fish: 7, loot: 6 },
  jagat: { flow: 10, fish: 12, loot: 10 },
  samudra: { flow: 14, fish: 14, loot: 14 },
  segara: { flow: 14, fish: 14, loot: 14 },
  raya: { flow: 14, fish: 14, loot: 14 },
  beku: { flow: 0, fish: 8, loot: 10 },
  pulau: { flow: 20, fish: 20, loot: 18 },
  gersang: { flow: 14, fish: 10, loot: 14 },
  bajak: { flow: 14, fish: 14, loot: 18 },
};
const FISH_NUMS = [5, 9, 4, 10, 6, 8, 3];

/** Kolam ikan: petak dan angka dadunya, 0 = tanpa angka. Sisanya cuma di Jagat Rempah: jenisnya, sisa isinya, dan tujuannya kalau sudah habis (-1 = ke balik kabut) */
export interface Pond {
  c: number;
  n: number;
  kind?: number;
  left?: number;
  next?: number;
}
export interface Ocean {
  fish: Pond[];
  /** Petak yang masih ada hartanya */
  loot: number[];
  /** Petak arus, berurutan dari hulu ke hilir */
  flow: number[];
  /** Pusat badai, -1 = tidak ada */
  storm: number;
  kraken: { at: number; hp: number; max: number } | null;
}

export const wet = (map: RempahMap, c: number) => map.island[c] === -1;
/** Sisi yang dua-duanya laut. Sisi pantai masih terhitung darat */
export const seaEdge = (map: RempahMap, e: number) =>
  gridOf(map.size).edges[e].cells.every((c) => wet(map, c));
/** Sisi di tengah laut beku: jalurnya murah, dan bukan jembatan */
export const frozen = (map: RempahMap, e: number) =>
  !!map.terrain &&
  gridOf(map.size).edges[e].cells.every(
    (c) => wet(map, c) && map.terrain![c] === KUTUB,
  );
export const onRiver = (map: RempahMap, e: number) =>
  !!map.river?.some((r) => r.includes(e));
/** Jalur di tepi rimba, dan jembatan di atas sungai, butuh 1 kayu lagi */
const rough = (map: RempahMap, e: number) =>
  !!map.terrain &&
  (onRiver(map, e) ||
    gridOf(map.size).edges[e].cells.some((c) => map.terrain![c] === RIMBA));
/** Petak laut yang tertutup badai: pusatnya dan semua laut di sebelahnya */
export const stormy = (map: RempahMap, sea: Ocean): number[] => {
  if (sea.storm < 0) return [];
  const { cells } = gridOf(map.size),
    ring = cells[sea.storm].near.filter((c) => wet(map, c));
  // Peta Jagat jauh lebih luas, jadi badainya dua petak ke segala arah
  const far =
    map.size === "jagat" || vast(map.size)
      ? ring.flatMap((c) => cells[c].near.filter((d) => wet(map, d)))
      : [];
  return [...new Set([sea.storm, ...ring, ...far])];
};
/** Harga satu ruas jalur di sisi ini. Musim salju cuma memurahkan yang di darat, musim panas yang di laut; di arus cukup 1 kayu, di badai tambah 1 kayu */
export function routeCost(
  map: RempahMap,
  sea: Ocean | null | undefined,
  now: Hap | null,
  e: number,
  season: SeasonId | null = null,
): Goods {
  const plain = isJagat(map.size) ? JAGAT_COST.jalur : costOf("jalur", now),
    timber = goodsOf(map.size).map((_, g) => Number(g === KAYU));
  if (!seaEdge(map, e))
    return (isJagat(map.size) ? plain : costOf("jalur", now, season)).map(
      (n, g) => n + Number(g === 0 && rough(map, e)),
    );
  if (frozen(map, e)) return timber;
  const base: Goods = season === "panas" ? timber : plain;
  if (!sea) return base;
  const { cells } = gridOf(map.size).edges[e],
    storm = stormy(map, sea);
  if (cells.some((c) => storm.includes(c)))
    return base.map((n, g) => n + Number(g === 0));
  return cells.some((c) => sea.flow.includes(c)) ? timber : base;
}
/** Kolam ini sedang tidak bisa dijala */
export const shut = (map: RempahMap, sea: Ocean, c: number) =>
  sea.kraken?.at === c || stormy(map, sea).includes(c);

/** Petak laut di antara pulau-pulau: yang di pojok peta dan yang tertutup papan pelabuhan tidak dipakai */
export function openSea(map: RempahMap): number[] {
  const { cells } = gridOf(map.size),
    land = cells.filter((_, c) => !wet(map, c)),
    xs = land.map((c) => c.x),
    ys = land.map((c) => c.y);
  const [x0, x1, y0, y1] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  return cells.flatMap((c, i) =>
    wet(map, i) &&
    map.terrain?.[i] !== KUTUB &&
    c.x > x0 - 0.1 &&
    c.x < x1 + 0.1 &&
    c.y > y0 - 0.1 &&
    c.y < y1 + 0.1 &&
    map.ports.every((p) => Math.hypot(p.x - c.x, p.y - c.y) > 0.75)
      ? [i]
      : [],
  );
}

export function makeOcean(rng: Rng, map: RempahMap, on: Extra): Ocean {
  const { cells } = gridOf(map.size),
    all = openSea(map),
    pick = (xs: number[]) => xs[Math.floor(rng() * xs.length)];
  const sea: Ocean = {
    fish: [],
    loot: [],
    flow: [],
    storm: on.includes("topan") ? pick(all) : -1,
    kraken: null,
  };
  const most =
      AMOUNT[map.size in AMOUNT ? (map.size as keyof typeof AMOUNT) : "besar"],
    want = {
      flow: on.includes("arus") ? most.flow : 0,
      fish: on.includes("ikan") ? most.fish : 0,
      loot: on.includes("hanyut") ? most.loot : 0,
    };
  // Arus: rangkaian petak laut yang menyambung. Dari beberapa percobaan diambil yang terpanjang
  for (let k = 0; k < 12 && sea.flow.length < want.flow; k++) {
    const path = [pick(all)];
    while (path.length < want.flow) {
      const next = cells[path.at(-1)!].near.filter(
        (c) =>
          all.includes(c) &&
          !path.includes(c) &&
          cells[c].near.filter((d) => path.includes(d)).length === 1,
      );
      if (!next.length) break;
      path.push(pick(next));
    }
    if (path.length > sea.flow.length) sea.flow = path;
  }
  const land = (c: number) => cells[c].near.filter((d) => !wet(map, d)).length;
  // Harta agak lepas dari pantai supaya harus dikejar, kolam justru menempel di pantai
  const left = all.filter((c) => !sea.flow.includes(c)),
    key = new Map(left.map((c) => [c, rng()]));
  for (const c of [...left].sort(
    (a, b) =>
      Number(land(a) > 2) - Number(land(b) > 2) || key.get(a)! - key.get(b)!,
  ))
    if (
      sea.loot.length < want.loot &&
      sea.loot.every((d) => !cells[c].near.includes(d))
    )
      sea.loot.push(c);
  const nums = [...FISH_NUMS, ...FISH_NUMS];
  for (const c of [...left].sort((a, b) => key.get(a)! - key.get(b)!))
    if (
      sea.fish.length < want.fish &&
      land(c) &&
      !sea.loot.includes(c) &&
      sea.fish.every((f) => !cells[c].near.includes(f.c))
    )
      sea.fish.push({ c, n: nums.shift()! });
  return sea;
}

/** Satu langkah gurita ke petak sasaran terdekat, lewat laut. Jaraknya dihitung dari sasaran */
export function swim(
  map: RempahMap,
  at: number,
  aims: number[],
  steps: number,
): number {
  const { cells } = gridOf(map.size),
    far = new Map(aims.map((c) => [c, 0])),
    queue = [...far.keys()];
  for (const c of queue)
    for (const d of cells[c].near)
      if (wet(map, d) && !far.has(d)) {
        far.set(d, far.get(c)! + 1);
        queue.push(d);
      }
  for (let k = 0; k < steps; k++) {
    const next = cells[at].near.filter(
      (d) => wet(map, d) && (far.get(d) ?? 99) < (far.get(at) ?? 99),
    )[0];
    if (next === undefined) break;
    at = next;
  }
  return at;
}
