// Kapal Jagat Rempah: satu tiap pemain, berlayar, membuka kabut, menjala, dan mengambil harta. Juga jenis ikan dan kolam yang berpindah.
import type { Rng } from "./game.js";
import { openSea, wet, type Ocean, type Pond } from "./rempah-laut.js";
import {
  gridOf,
  icy,
  type Goods,
  type RempahMap,
  type SizeId,
} from "./rempah-map.js";
import { KUTUB } from "./jagat-lingkungan.js";

/** Harga kapal, cuma sekali dan tidak ikut inflasi */
export const SHIP: Goods = [3, 0, 0, 0, 0, 0, 2];
/** Jarak satu layaran, dalam langkah. Petak arus cuma setengah langkah */
export const SAIL = 3;
/** Di Seribu Pulau kapalnya lebih gesit */
export const sailOf = (size: SizeId) => (size === "pulau" ? 5 : SAIL);
const stepAt = (sea: Ocean, c: number) => (sea.flow.includes(c) ? 0.5 : 1);
/** Giliran istirahat setelah menjala, dan setelah terdampar badai */
export const NET_REST = 1,
  WRECK_REST = 1;

export interface FishKind {
  name: string;
  about: string;
  fish: number;
  coins: number;
  /** Berapa kali panen sebelum kolamnya pindah */ stock: number;
}
export const FISH_KINDS: FishKind[] = [
  {
    name: "Kembung Perak",
    about: "Ikan sehari-hari, angkanya sering keluar.",
    fish: 1,
    coins: 0,
    stock: 5,
  },
  {
    name: "Tuna Badai",
    about: "Badannya besar, tapi angkanya jarang keluar.",
    fish: 2,
    coins: 0,
    stock: 3,
  },
  {
    name: "Kerapu Mutiara",
    about: "Sisiknya laku dijual, jadi ada koinnya.",
    fish: 1,
    coins: 2,
    stock: 4,
  },
  {
    name: "Arwana Purba",
    about: "Tinggal di laut lepas tanpa angka dadu. Cuma bisa dijala kapal.",
    fish: 2,
    coins: 3,
    stock: 2,
  },
];
export const DEEP = 3;
/** Kolam laut lepas di peta */
const DEEPS = 3;
/** Jenisnya dari angkanya: yang jarang keluar isinya lebih bagus */
export const kindOf = (n: number) =>
  !n ? DEEP : n <= 3 || n >= 11 ? 1 : n === 4 || n === 10 ? 2 : 0;
export const fishAt = (f: Pond) => FISH_KINDS[f.kind ?? 0];
/** Kolamnya sedang berisi */
export const alive = (f: Pond) => f.left === undefined || f.left > 0;

const shores = (map: RempahMap, c: number) =>
  gridOf(map.size).cells[c].near.filter((d) => map.island[d] >= 0).length;
/** Kolam di laut Jagat diberi jenis dan isi, dan kolam laut lepas ditambahkan */
export function stockPonds(rng: Rng, map: RempahMap, sea: Ocean) {
  const { cells } = gridOf(map.size);
  sea.fish = sea.fish.map((f) => ({
    ...f,
    kind: kindOf(f.n),
    left: FISH_KINDS[kindOf(f.n)].stock,
  }));
  const deep = openSea(map)
    .filter((c) => !shores(map, c))
    .map((c) => ({ c, k: rng() }))
    .sort((a, b) => a.k - b.k);
  for (const { c } of deep)
    if (
      sea.fish.filter((f) => f.kind === DEEP).length < DEEPS &&
      free(map, sea, c) &&
      sea.fish.every(
        (f) =>
          f.kind !== DEEP ||
          Math.hypot(cells[f.c].x - cells[c].x, cells[f.c].y - cells[c].y) > 5,
      )
    )
      sea.fish.push({ c, n: 0, kind: DEEP, left: FISH_KINDS[DEEP].stock });
}
/** Petak laut ini boleh ditempati kolam: kosong, dan tidak menempel ke kolam lain */
function free(map: RempahMap, sea: Ocean, c: number, self?: Pond) {
  const { near } = gridOf(map.size).cells[c],
    taken = sea.fish.flatMap((f) =>
      f === self ? [f.c] : f.next === undefined ? [f.c] : [f.c, f.next],
    );
  return (
    !sea.loot.includes(c) &&
    !sea.flow.includes(c) &&
    !taken.includes(c) &&
    near.every((d) => !taken.includes(d) || d === self?.c)
  );
}
/** Tujuan kolam yang habis: 2 sampai 5 petak dari tempat lamanya, di tepi pantai, atau di laut lepas untuk Arwana */
export function moveTo(rng: Rng, map: RempahMap, sea: Ocean, f: Pond): number {
  const { cells } = gridOf(map.size),
    at = cells[f.c],
    far = (c: number) =>
      Math.hypot(cells[c].x - at.x, cells[c].y - at.y) / Math.sqrt(3);
  const pool = openSea(map).filter(
      (c) =>
        (f.kind === DEEP ? !shores(map, c) : shores(map, c) > 0) &&
        free(map, sea, c, f),
    ),
    near = pool.filter((c) => far(c) > 1.5 && far(c) < 5.5),
    from = near.length ? near : pool;
  return from.length ? from[Math.floor(rng() * from.length)] : f.c;
}

/** Semua petak yang bisa dilayari dari `from`: jauhnya dalam langkah, dan petak sebelumnya. Petak berkabut bisa dituju, tapi tidak bisa dilewati */
export function chartSea(
  map: RempahMap,
  sea: Ocean,
  from: number,
  dim: (c: number) => boolean,
  shut: (c: number) => boolean,
  most = Infinity,
) {
  const { cells } = gridOf(map.size),
    far = new Map([[from, 0]]),
    back = new Map<number, number>(),
    open = [from],
    done = new Set<number>();
  while (open.length) {
    const c = open.splice(
      open.reduce((b, x, i) => (far.get(x)! < far.get(open[b])! ? i : b), 0),
      1,
    )[0];
    if (done.has(c)) continue;
    done.add(c);
    if (dim(c)) continue;
    for (const d of cells[c].near) {
      if (map.island[d] < -1 || (!dim(d) && (!floats(map, d) || shut(d))))
        continue;
      const n = far.get(c)! + (dim(d) ? 1 : stepAt(sea, d));
      if (n > most || n >= (far.get(d) ?? Infinity)) continue;
      far.set(d, n);
      back.set(d, c);
      open.push(d);
    }
  }
  return { far, back };
}
/** Armada bisa lewat sini: laut yang tidak beku, atau semua laut kalau seluruhnya beku */
export const crossable = (map: RempahMap, c: number) =>
  icy(map.size) ? wet(map, c) : floats(map, c);
/** Kapal bisa mengapung di sini: laut yang tidak beku */
export const floats = (map: RempahMap, c: number) =>
  wet(map, c) && map.terrain?.[c] !== KUTUB;
