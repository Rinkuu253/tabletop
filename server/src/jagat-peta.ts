// Peta besar Jagat Rempah: kabut yang bentuknya selalu acak, nama pulau, dan poin untuk yang menjelajah.
import type { Rng } from "./game.js";
import { gridOf, VOID, type RempahMap, type SizeId } from "./rempah-map.js";

/** Bagian peta yang terbuka di awal, laut ikut dihitung */
export const LIT = 0.36;
/** Tiap sekian petak kabut yang disingkap satu pemain memberi 1 poin */
export const chartOf = (size: SizeId) => (size === "samudra" ? 8 : 10);
/** Poin tambahan untuk penemu pulau, di atas 1 poin yang didapat tiap perintis */
export const FOUNDER = 1;
/** Satu nama tiap pulau, mulai dari pulau besar */
export const ISLE_NAMES = [
  "Tanah Induk",
  "Pulau Lentera",
  "Pulau Taring Naga",
  "Pulau Seribu Bisik",
  "Pulau Cermin",
  "Pulau Bara",
  "Pulau Penyihir Tua",
  "Pulau Rembulan",
  "Pulau Tulang Paus",
  "Pulau Gerbang Angin",
  "Pulau Akar Purba",
  "Pulau Mahkota Karang",
  "Pulau Tanpa Bayangan",
  // Muncul di babak 3 (mode beta)
  "Pulau Fajar",
  "Pulau Kabut Emas",
  "Pulau Naga Tidur",
  "Pulau Lahar Muda",
];

/** Kabut di darat dan laut. Yang terbuka berupa beberapa gumpalan yang tumbuh acak dari `keep` (sekeliling kota dagang) dan dari titik darat acak, jadi bentuknya tidak pernah sama */
export function fogBlobs(
  rng: Rng,
  map: RempahMap,
  players: number,
  keep: number[],
): Set<number> {
  const { cells, verts } = gridOf(map.size),
    land = map.island.flatMap((x, c) => (x >= 0 ? [c] : [])),
    on = (c: number) => map.island[c] !== VOID,
    all = cells.flatMap((_, c) => (on(c) ? [c] : []));
  const lit = new Set(keep.flatMap((c) => [c, ...cells[c].near.filter(on)]));
  for (let k = 0; k < players; k++)
    lit.add(land[Math.floor(rng() * land.length)]);
  // Tiap petak punya kerapatan kabut sendiri: yang tipis terbuka duluan, jadi tepinya berlekuk
  const thick = cells.map(() => rng()),
    edge = new Set(
      [...lit].flatMap((c) =>
        cells[c].near.filter((d) => on(d) && !lit.has(d)),
      ),
    );
  const room = () =>
    verts.filter(
      (v) =>
        v.cells.length > 0 &&
        v.cells.every((c) => lit.has(c)) &&
        v.cells.some((c) => map.island[c] >= 0),
    ).length;
  while (edge.size && (lit.size < all.length * LIT || room() < players * 10)) {
    const few = Array.from(
        { length: 4 },
        () => [...edge][Math.floor(rng() * edge.size)],
      ),
      c = few.reduce((a, b) => (thick[b] < thick[a] ? b : a));
    edge.delete(c);
    lit.add(c);
    for (const d of cells[c].near) if (on(d) && !lit.has(d)) edge.add(d);
  }
  return new Set(all.filter((c) => !lit.has(c)));
}
/** Kartu Teropong: petak kabut `c` dan sampai 3 petak kabut di sebelahnya, berdempetan 2x2. Dipilih susunan yang paling banyak kabutnya; kalau seri, yang nomor petaknya paling kecil. Papan memakainya juga untuk menandai petaknya sebelum dibuka */
export function scopeOf(
  map: Pick<RempahMap, "size">,
  fog: readonly number[],
  c: number,
): number[] {
  const { cells } = gridOf(map.size),
    dark = new Set(fog);
  if (!dark.has(c)) return [];
  const near = (a: number, b: number) => cells[a].near.includes(b);
  // Empat segi enam berdempetan: dua petak yang bersebelahan dan dua tetangga bersama mereka
  const blocks = [c, ...cells[c].near].flatMap((a) =>
    cells[a].near.flatMap((b) => {
      const both = cells[a].near.filter((x) => near(b, x));
      return b > a ? [[a, b, ...both]] : [];
    }),
  );
  return blocks
    .filter((x) => x.includes(c))
    .map((x) => x.filter((d) => dark.has(d)).sort((a, b) => a - b))
    .sort((a, b) => b.length - a.length || compare(a, b))[0];
}
const compare = (a: number[], b: number[]) => {
  const i = a.findIndex((x, k) => x !== b[k]);
  return i < 0 ? 0 : a[i] - b[i];
};
