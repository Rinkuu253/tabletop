// Alat menyiapkan meja quest: menaruh kampung awal, memberi barang, dan mencari petak atau titik yang cocok.
import { JAGAT_GOALS } from "../../../server/src/jagat-data";
import { Jagat } from "../../../server/src/jagat";
import type { JagatSize } from "../../../server/src/jagat-data";
import type { Rng } from "../../../server/src/game";
import { Rempah } from "../../../server/src/rempah";
import {
  gridOf,
  islandAt,
  type Extra,
  type SizeId,
} from "../../../server/src/rempah-map";
import { pair, YOU, type Meja, type Step } from "./run";

export const rempah = (
  rng: Rng,
  size: "kecil" | "sedang" | "besar" | "kerajaan" = "sedang",
  extra: Extra = [],
  ids = [YOU, "guru"],
  goal = 30,
): Meja => new Rempah(ids, goal, 0, rng, size, extra);

export const jagat = (rng: Rng, size: JagatSize): Meja =>
  new Jagat(
    [YOU, "laras", "bayu", "sekar"],
    JAGAT_GOALS[size][0],
    0,
    rng,
    size,
  );

export const size = (s: SizeId) => s;

/** Penempatan awal semua orang, termasuk punyamu */
export function settled(g: Meja) {
  while (g.phase === "town" || g.phase === "route") g.bot(g.actors[0]);
  return g;
}
/** Sudah melempar dadu: tinggal membangun dan berdagang */
export function rolled(g: Meja) {
  settled(g);
  g.phase = "main";
  g.round = 1;
  g.dice = [3, 3];
  return g;
}
export const give = (g: Meja, goods: number[], p = 0) => {
  g.players[p].goods = g.players[p].goods.map(
    (_: number, i: number) => goods[i] ?? 0,
  );
};

export const towns = (g: Meja, p = 0): number[] =>
  [...g.towns].filter(([, t]: any) => t.p === p).map(([v]: any) => v);
export const routes = (g: Meja, p = 0): number[] =>
  [...g.routes].filter(([, q]: any) => q === p).map(([e]: any) => e);
export const grid = (g: Meja) => gridOf(g.map.size);
export const cellsOf = (g: Meja, vs: number[]): number[] => [
  ...new Set(vs.flatMap((v) => grid(g).verts[v].cells as number[])),
];
/** Petak barang yang menempel ke bangunanmu */
export const farms = (g: Meja) =>
  cellsOf(g, towns(g)).filter((c) => g.map.num[c] > 0 && g.map.good[c] >= 0);
/** Angka dadu yang paling banyak memberi panen ke kamu */
export function lucky(g: Meja): number {
  const ns = farms(g).map((c) => g.map.num[c]);
  const count = (n: number) => ns.filter((x) => x === n).length;
  return [...ns].sort((a, b) => count(b) - count(a))[0] ?? 8;
}
export const dice = (g: Meja) => pair(lucky(g));
export const buka = (g: Meja, cells: number[]) => {
  for (const c of cells) g.fog?.delete(c);
};
/** Titik kosong yang boleh ditempati dan memenuhi syarat */
export const spot = (g: Meja, ok: (v: number) => boolean): number => {
  const v = grid(g).verts.findIndex(
    (_: unknown, v: number) =>
      islandAt(g.map, v) >= 0 &&
      !g.towns.has(v) &&
      grid(g).verts[v].near.every((w: number) => !g.towns.has(w)) &&
      ok(v),
  );
  if (v < 0) throw new Error("Tidak ada titik untuk quest ini");
  return v;
};
/** Menaruh kampung tambahan untukmu di titik itu */
export function plant(g: Meja, v: number, p = 0) {
  g.towns.set(v, { p, big: false });
  g.players[p].isles.add(islandAt(g.map, v));
  buka(g, grid(g).verts[v].cells);
  return v;
}

/** Lempar dadu lalu selesai, sampai giliranmu lagi. Dipakai langkah "menunggu giliran" */
export const passTurn = (text: string): Step[] => [
  {
    say: text,
    point: "Selesai",
    allow: ["end"],
    done: (g) => g.cur !== 0 || g.phase === "roll",
    solve: () => ({ t: "end" }),
  },
];
export const rollStep = (say: string, d: [number, number]): Step => ({
  say,
  point: "Lempar dadu",
  allow: ["roll", "discard"],
  dice: d,
  done: (_, ev) => ev.some((e) => e.t === "roll" && e.p === YOU),
  solve: () => ({ t: "roll" }),
});
export const read = (say: string): Step => ({ say });
export const logged = (ev: { t: string; text?: string }[], what: RegExp) =>
  ev.some((e) => e.t === "log" && what.test(e.text ?? ""));
