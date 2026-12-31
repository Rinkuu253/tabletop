// Babak 3 di mode beta (permintaan Mat): pulau baru naik dari laut supaya ada tempat direbut lagi, dan tiap pemain dapat misi rahasia.
import type { Rng } from "./game.js";
import { gridOf, VOID, type RempahMap } from "./rempah-map.js";

export const RISE = { small: 3, large: 4, tiles: 6 };
/** Angka petak pulau baru: kaya, supaya layak diperebutkan */
const NUMBERS = [4, 5, 6, 8, 9, 10];
/** Kayu, Batu, Padi, Cengkih, Pala, Domba: semua bahan bangunan ada */
const CROPS = [0, 5, 2, 3, 4, 6];

/**
 * Petak tiap pulau baru. Cuma dari laut lepas (tidak menyentuh daratan atau pulau baru lain) yang tidak `blocked`.
 * `homes` = petak tempat tiap pemain punya bangunan: yang dipilih adalah tempat yang jaraknya paling berimbang dari dua pemain terdekat, supaya diperebutkan dan tidak memihak.
 */
export function raiseIsles(
  rng: Rng,
  map: RempahMap,
  blocked: Set<number>,
  homes: number[][],
  count: number,
): number[][] {
  const { cells } = gridOf(map.size),
    island = [...map.island],
    dist = homes.map((from) => {
      const d = new Map(from.map((c) => [c, 0]));
      // Map memanjang selagi ditelusuri, jadi ini penelusuran melebar
      for (const [c, n] of d)
        for (const e of cells[c].near)
          if (island[e] !== VOID && !d.has(e)) d.set(e, n + 1);
      return d;
    }),
    out: number[][] = [];
  const open = (c: number, k: number) =>
    island[c] === -1 &&
    !blocked.has(c) &&
    cells[c].near.every((d) => island[d] < 0 || island[d] === k);
  const next = Math.max(...island) + 1;
  for (let i = 0; i < count; i++) {
    const k = next + i;
    const score = (c: number) => {
      const [a = 99, b = a] = dist
        .map((d) => d.get(c) ?? 99)
        .sort((x, y) => x - y);
      return b - a + Math.abs(a - 5) / 2 + rng();
    };
    const seeds = cells
      .map((_, c) => c)
      .filter((c) => open(c, k))
      .map((c) => ({ c, s: score(c) }))
      .sort((a, b) => a.s - b.s);
    let got: number[] = [];
    for (const { c } of seeds.slice(0, 20)) {
      const isle = [c];
      island[c] = k;
      while (isle.length < RISE.tiles) {
        const edge = [...new Set(isle.flatMap((x) => cells[x].near))].filter(
          (x) => open(x, k),
        );
        if (!edge.length) break;
        const pick = edge[Math.floor(rng() * edge.length)];
        island[pick] = k;
        isle.push(pick);
      }
      // Terlalu sempit: coba tempat lain
      if (isle.length >= 4) {
        got = isle;
        break;
      }
      for (const x of isle) island[x] = -1;
    }
    if (got.length) out.push(got);
  }
  return out;
}

/** Barang dan angka petak pulau baru */
export function crops(rng: Rng, n: number) {
  const mix = <T>(xs: T[]) =>
    xs
      .map((x) => ({ x, r: rng() }))
      .sort((a, b) => a.r - b.r)
      .map(({ x }) => x);
  const good = mix(CROPS),
    num = mix(NUMBERS);
  return Array.from({ length: n }, (_, i) => ({
    good: good[i % good.length],
    num: num[i % num.length],
  }));
}

export type Secret = "koloni" | "rantau" | "karavan" | "bandar" | "jalur";
export const SECRET_POINTS = 4;
export const SECRETS: Record<
  Secret,
  { name: string; note: string; goal: number }
> = {
  koloni: {
    name: "Koloni",
    note: "Punya 3 bangunan di pulau baru",
    goal: 3,
  },
  rantau: {
    name: "Perantau",
    note: "Punya bangunan di 2 pulau baru yang berbeda",
    goal: 2,
  },
  karavan: { name: "Saudagar", note: "8 karavan lagi sampai", goal: 8 },
  bandar: {
    name: "Pembangun",
    note: "4 bandar atau keraton lagi",
    goal: 4,
  },
  jalur: { name: "Perintis", note: "12 jalur lagi", goal: 12 },
};
/** Tiap pemain: satu misi soal pulau baru, satu lagi soal hal lain */
export const drawSecrets = (rng: Rng): Secret[] => {
  const pick = (xs: Secret[]) => xs[Math.floor(rng() * xs.length)];
  return [pick(["koloni", "rantau"]), pick(["karavan", "bandar", "jalur"])];
};
