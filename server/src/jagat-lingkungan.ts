// Lingkungan di Jagat Rempah: kutub, gurun, gunung, rimba, dan sungai. Ukurannya tetap, letaknya acak tiap ronde.
// Petak kosongnya tidak menghasilkan barang; gunanya mengubah cara main di sekitarnya. Dipakai server dan client.
import type { Rng } from "./game.js";
import type { Grid } from "./rempah-map.js";

/** Isi `terrain` tiap petak. Petak laut yang KUTUB adalah laut beku */
export const PLAIN = 0,
  KUTUB = 1,
  GURUN = 2,
  GUNUNG = 3,
  RIMBA = 4,
  OASE = 5;
export const TERRAIN_NAMES = ["", "Kutub", "Gurun", "Gunung", "Rimba", "Oasis"];
/** Banyaknya petak: seluruh wilayah, dan yang kosong di dalamnya. Oasis termasuk yang kosong */
/** Isi satu peta. poles: wilayah di dua ujung yang berseberangan, `all` petak dengan `bare` yang kosong. icy: seluruh laut beku. */
export interface Lands {
  poles: { kind: number; all: number; bare: number }[];
  /** Diambil dari yang kosong di gurun */ oases: number;
  ranges: number[];
  woods: number[];
  rivers: number;
  icy?: true;
}
export const ICE = { all: 24, bare: 10 },
  SAND = { all: 24, bare: 12, oases: 2 };
/** Panjang tiap barisan gunung, dan luas tiap kelompok rimba */
export const RANGES = [5, 5, 4],
  WOODS = [5, 5, 4];
export const RIVERS = 3,
  RIVER_LENGTH = [5, 11];
/** Laut beku: petak air yang tersisa di tepi pantai, tempat kolam ikan dan harta */
export const HOLES = 34;
export const PLAINLANDS: Lands = {
  poles: [
    { kind: KUTUB, ...ICE },
    { kind: GURUN, all: SAND.all, bare: SAND.bare },
  ],
  oases: SAND.oases,
  ranges: RANGES,
  woods: WOODS,
  rivers: RIVERS,
};
/** Banyaknya petak kosong di satu peta */
export const bareOf = (x: Lands) =>
  [...x.poles.map((p) => p.bare), ...x.ranges, ...x.woods].reduce(
    (a, b) => a + b,
    0,
  );
export const BARE = bareOf(PLAINLANDS);
/** Tambang yang sengaja ditaruh di kutub */
export const ICE_MINES = 6;
/** Satu putaran karavan punya sekian tenaga. Tiap ruas memakan tenaga menurut tempatnya */
export const STAMINA = 6,
  STEP = { biasa: 2, sungai: 1, gurun: 3 };
/** Kota di gurun membayar lebih mahal: tiap barang, dan tiap barang jadi */
export const DESERT_PAY = { good: 1, ware: 3 };

export interface Terrain {
  terrain: number[];
  /** Tiap sungai: sisi petak berurutan dari gunung ke laut */ river: number[][];
}

/** Menaruh semua lingkungan di pulau yang sudah jadi. null = tidak muat, coba lagi */
export function makeTerrain(
  grid: Grid,
  island: number[],
  rng: Rng,
  lands: Lands = PLAINLANDS,
): (Terrain & { bare: Set<number> }) | null {
  const { cells, verts, edges } = grid,
    terrain = cells.map(() => PLAIN),
    bare = new Set<number>();
  const land = island.flatMap((x, c) => (x >= 0 ? [c] : [])),
    size = new Map<number, number>();
  for (const c of land) size.set(island[c], (size.get(island[c]) ?? 0) + 1);
  const pick = <T>(xs: T[]) => xs[Math.floor(rng() * xs.length)],
    mix = (xs: number[]) =>
      xs
        .map((c) => ({ c, k: rng() }))
        .sort((a, b) => a.k - b.k)
        .map((x) => x.c);
  const apart = (a: number, b: number) =>
    Math.hypot(cells[a].x - cells[b].x, cells[a].y - cells[b].y);
  // Tiap pulau tetap punya cukup petak barang
  const spare = (c: number) => {
    const all = size.get(island[c])!,
      gone = [...bare].filter((d) => island[d] === island[c]).length;
    return all - gone > Math.max(4, all * 0.5);
  };
  const clear = (c: number) => {
    bare.add(c);
  };

  // Kutub di satu sisi peta, gurun di sisi seberangnya
  const mid = {
      x: land.reduce((a, c) => a + cells[c].x, 0) / land.length,
      y: land.reduce((a, c) => a + cells[c].y, 0) / land.length,
    },
    turn = rng() * Math.PI * 2;
  const region = (angle: number, kind: number, n: number) => {
    const toward = (c: number) =>
        (cells[c].x - mid.x) * Math.cos(angle) +
        (cells[c].y - mid.y) * Math.sin(angle),
      free = land.filter((c) => !terrain[c]);
    const core = free.reduce((a, b) => (toward(b) > toward(a) ? b : a)),
      mine = free
        .map((c) => ({ c, d: apart(c, core) + rng() * 0.9 }))
        .sort((a, b) => a.d - b.d)
        .slice(0, n)
        .map((x) => x.c);
    for (const c of mine) terrain[c] = kind;
    return mine;
  };
  const { icy } = lands,
    poles = lands.poles.map((x, i) =>
      region(turn + (i ? Math.PI + (rng() - 0.5) * 1.4 : 0), x.kind, x.all),
    ),
    zone = (kind: number) =>
      poles.flatMap((mine, i) => (lands.poles[i].kind === kind ? mine : []));
  const ice = zone(KUTUB),
    sand = zone(GURUN);
  if (ice.some((a) => sand.some((b) => apart(a, b) < 5))) return null;
  for (const [i, mine] of poles.entries()) {
    let left = lands.poles[i].bare;
    for (const c of mix(mine))
      if (
        left &&
        spare(c) &&
        cells[c].near.filter((d) => bare.has(d)).length < 3
      ) {
        clear(c);
        left--;
      }
    if (left) return null;
  }
  // Oasis berjauhan
  const dunes = mix(sand.filter((c) => bare.has(c))),
    oases: number[] = [],
    gap = (c: number) => Math.min(...oases.map((d) => apart(c, d)));
  while (oases.length < lands.oases)
    oases.push(
      oases.length
        ? dunes
            .filter((c) => !oases.includes(c))
            .sort((a, b) => gap(b) - gap(a))[0]
        : dunes[0],
    );
  for (const c of oases) terrain[c] = OASE;

  // Gunung berbaris di pulau besar, tidak bercabang dan antar barisan ada celahnya
  const ranges: number[][] = [];
  for (const long of lands.ranges) {
    let done: number[] | null = null;
    for (let k = 0; k < 40 && !done; k++) {
      const open = (c: number) =>
        island[c] === 0 &&
        !terrain[c] &&
        cells[c].near.every((d) => terrain[d] !== GUNUNG);
      const from = land.filter(
        (c) => open(c) && cells[c].near.every((d) => island[d] === 0),
      );
      if (!from.length) return null;
      const line = [pick(from)];
      while (line.length < long) {
        const next = cells[line.at(-1)!].near.filter(
          (c) =>
            open(c) &&
            !line.includes(c) &&
            cells[c].near.filter((d) => line.includes(d)).length === 1,
        );
        if (!next.length) break;
        line.push(pick(next));
      }
      if (line.length === long) done = line;
    }
    if (!done) return null;
    for (const c of done) {
      terrain[c] = GUNUNG;
      clear(c);
    }
    ranges.push(done);
  }

  // Rimba menggerombol, tiap kelompok di pulau yang berbeda kalau bisa
  const used = new Set<number>();
  for (const wide of lands.woods) {
    let done = false;
    for (let k = 0; k < 40 && !done; k++) {
      const open = (c: number) =>
          !terrain[c] &&
          spare(c) &&
          cells[c].near.every((d) => terrain[d] !== RIMBA),
        from = land.filter((c) => open(c) && (k > 25 || !used.has(island[c])));
      if (!from.length) continue;
      const mine = [pick(from)];
      while (mine.length < wide) {
        const next = [...new Set(mine.flatMap((c) => cells[c].near))].filter(
            (c) => island[c] >= 0 && open(c) && !mine.includes(c),
          ),
          touch = (c: number) =>
            cells[c].near.filter((d) => mine.includes(d)).length;
        if (!next.length) break;
        mine.push(mix(next).sort((a, b) => touch(b) - touch(a))[0]);
      }
      const all = size.get(island[mine[0]])!,
        gone = [...bare].filter((d) => island[d] === island[mine[0]]).length;
      if (mine.length < wide || all - gone - wide < Math.max(4, all * 0.45))
        continue;
      for (const c of mine) {
        terrain[c] = RIMBA;
        clear(c);
      }
      used.add(island[mine[0]]);
      done = true;
    }
    if (!done) return null;
  }

  // Sungai: jalan terpendek dari kaki gunung lewat pedalaman sampai pantai
  const river: number[][] = [],
    coastal = (v: number) =>
      verts[v].cells.some((c) => island[c] < 0) || verts[v].cells.length < 3,
    taken = new Set<number>();
  for (const range of mix(ranges.map((_, i) => i)).map((i) => ranges[i])) {
    if (river.length === lands.rivers) break;
    const from = [...new Set(range.flatMap((c) => cells[c].verts))].filter(
        (v) => !coastal(v) && !taken.has(v),
      ),
      ways: number[][] = [];
    for (const s of mix(from).slice(0, 8)) {
      const back = new Map<number, number>([[s, -1]]),
        queue = [s];
      for (const v of queue) {
        if (coastal(v)) {
          const way: number[] = [];
          for (let w = v; back.get(w)! >= 0;) {
            const e = back.get(w)!;
            way.unshift(e);
            w = edges[e].a === w ? edges[e].b : edges[e].a;
          }
          ways.push(way);
          continue;
        }
        for (const e of mix(verts[v].edges)) {
          const w = edges[e].a === v ? edges[e].b : edges[e].a;
          if (
            back.has(w) ||
            taken.has(w) ||
            (edges[e].cells.some((c) => terrain[c] === GUNUNG) && v !== s)
          )
            continue;
          if (edges[e].cells.every((c) => terrain[c] === GUNUNG)) continue;
          back.set(w, e);
          queue.push(w);
        }
      }
    }
    const fit = ways.filter(
      (w) => w.length >= RIVER_LENGTH[0] && w.length <= RIVER_LENGTH[1],
    );
    if (!fit.length) continue;
    // Yang lebih panjang didahulukan, supaya alirannya terasa di papan
    const way = mix(fit.map((_, i) => i))
      .map((i) => fit[i])
      .sort((a, b) => b.length - a.length)[0];
    for (const e of way)
      for (const v of [edges[e].a, edges[e].b])
        for (const w of [v, ...verts[v].near]) taken.add(w);
    river.push(way);
  }
  if (river.length < lands.rivers) return null;
  // Laut di sekeliling kutub membeku
  if (!icy)
    for (const c of ice)
      for (const d of cells[c].near) if (island[d] === -1) terrain[d] = KUTUB;
  // Seluruh laut beku, kecuali lubang air yang tidak saling menempel di tepi pantai
  if (icy) {
    const holes = new Set<number>(),
      shore = mix(
        cells.flatMap((x, c) =>
          island[c] === -1 &&
          x.near.length === 6 &&
          x.near.some((d) => island[d] >= 0)
            ? [c]
            : [],
        ),
      );
    for (const c of shore)
      if (holes.size < HOLES && cells[c].near.every((d) => !holes.has(d)))
        holes.add(c);
    cells.forEach((_, c) => {
      if (island[c] === -1 && !holes.has(c)) terrain[c] = KUTUB;
    });
  }
  return { terrain, river, bare };
}
