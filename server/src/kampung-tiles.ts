// Ubin dan peta Bangun Kampung, dipakai server dan client. Tema, susunan ubin, dan angkanya karangan sendiri.
// Tepi ubin: 0 = atas, 1 = kanan, 2 = bawah, 3 = kiri. Tiap tepi terbagi dua separuh, searah jarum jam:
// separuh 0 dan 1 di atas, 2 dan 3 di kanan, 4 dan 5 di bawah, 6 dan 7 di kiri. Sawah menyambung lewat separuh tepi, karena jalan membelah sawah.

/** kampung, jalan, sawah, balai desa */
export type Part = "k" | "j" | "s" | "b";
export type Prop = "sumur" | "warung" | "beringin";
export interface Feat {
  t: Part;
  /** Tepi (kampung dan jalan) atau separuh tepi (sawah) yang disentuh */
  e: number[];
  /** Sumur di kampung atau warung di jalan */
  plus?: boolean;
  /** Sawah: nomor bagian kampung di ubin ini yang menempel */
  near?: number[];
}
export interface TileKind {
  n: number;
  feats: Feat[];
  prop?: Prop;
}

const k = (...e: number[]): Feat => ({ t: "k", e }),
  j = (...e: number[]): Feat => ({ t: "j", e }),
  s = (e: number[], near: number[] = []): Feat => ({ t: "s", e, near }),
  b: Feat = { t: "b", e: [] };
const rich = (f: Feat): Feat => ({ ...f, plus: true });
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
const lurus = [s([1, 2, 3, 4]), s([5, 6, 7, 0])],
  belok = [s([5, 6]), s([7, 0, 1, 2, 3, 4])];

/** Yang pertama ubin pembuka. Nomornya dipakai di simpanan meja: tambah di belakang, jangan diurutkan ulang */
export const TILES: TileKind[] = [
  { n: 3, feats: [k(0), j(1, 3), s([2, 7], [0]), s([3, 4, 5, 6])] },
  { n: 3, feats: [b, s(ALL)] },
  { n: 2, feats: [b, j(2), s(ALL)] },
  { n: 5, feats: [j(0, 2), ...lurus] },
  { n: 6, feats: [j(2, 3), ...belok] },
  { n: 4, feats: [j(1), j(2), j(3), s([7, 0, 1, 2]), s([3, 4]), s([5, 6])] },
  {
    n: 1,
    feats: [j(0), j(1), j(2), j(3), s([1, 2]), s([3, 4]), s([5, 6]), s([7, 0])],
  },
  { n: 3, feats: [k(0), s([2, 3, 4, 5, 6, 7], [0])] },
  { n: 2, feats: [k(0), j(1, 2), s([2, 5, 6, 7], [0]), s([3, 4])] },
  { n: 3, feats: [k(0), j(2, 3), s([2, 3, 4, 7], [0]), s([5, 6])] },
  {
    n: 3,
    feats: [k(0), j(1), j(2), j(3), s([2, 7], [0]), s([3, 4]), s([5, 6])],
  },
  { n: 2, feats: [k(0), k(2), s([2, 3, 6, 7], [0, 1])] },
  { n: 2, feats: [k(0), k(3), s([2, 3, 4, 5], [0, 1])] },
  { n: 3, feats: [k(0, 3), s([2, 3, 4, 5], [0])] },
  { n: 2, prop: "sumur", feats: [rich(k(0, 3)), s([2, 3, 4, 5], [0])] },
  { n: 3, feats: [k(0, 3), j(1, 2), s([2, 5], [0]), s([3, 4])] },
  {
    n: 1,
    prop: "sumur",
    feats: [rich(k(0, 3)), j(1, 2), s([2, 5], [0]), s([3, 4])],
  },
  { n: 1, feats: [k(1, 3), s([0, 1], [0]), s([4, 5], [0])] },
  {
    n: 2,
    prop: "sumur",
    feats: [rich(k(1, 3)), s([0, 1], [0]), s([4, 5], [0])],
  },
  { n: 3, feats: [k(0, 1, 3), s([4, 5], [0])] },
  { n: 1, prop: "sumur", feats: [rich(k(0, 1, 3)), s([4, 5], [0])] },
  { n: 1, feats: [k(0, 1, 3), j(2), s([4], [0]), s([5], [0])] },
  {
    n: 1,
    prop: "sumur",
    feats: [rich(k(0, 1, 3)), j(2), s([4], [0]), s([5], [0])],
  },
  { n: 1, prop: "sumur", feats: [rich(k(0, 1, 2, 3))] },
  { n: 2, prop: "warung", feats: [rich(j(0, 2)), ...lurus] },
  { n: 2, prop: "warung", feats: [rich(j(2, 3)), ...belok] },
  { n: 2, prop: "beringin", feats: [s(ALL)] },
];

export const WARGA = 7;
/** Poin per ubin dan bonusnya. `half` = belum selesai saat permainan berakhir */
export const POIN = {
  kampung: 2,
  kampungHalf: 1,
  jalan: 1,
  warung: 2,
  balai: 1,
  petani: 3,
  beringin: 1,
};
export const PART_NAME: Record<Part, string> = {
  k: "kampung",
  j: "jalan",
  b: "balai desa",
  s: "sawah",
};
/** Sebutan warga yang menjaganya */
export const JOB: Record<Part, string> = {
  k: "tukang",
  j: "pedagang",
  b: "kepala desa",
  s: "petani",
};
export const TOTAL = TILES.reduce((n, t) => n + t.n, 0);
export const MODES = ["normal", "kilat"];
/** Banyaknya ubin termasuk pembuka, dan apakah sawah boleh dijaga */
export const readKampung = (mode: string) =>
  mode === "kilat" ? { tiles: 36, farm: false } : { tiles: TOTAL, farm: true };

/** x ke kanan, y ke bawah, r = berapa kali diputar seperempat searah jarum jam */
export interface Placed {
  k: number;
  x: number;
  y: number;
  r: number;
}
/** Warga pemain p di bagian f pada ubin ke-i */
export interface Man {
  p: string;
  i: number;
  f: number;
}
export interface Land {
  tiles: Placed[];
  men: Man[];
  at: Map<string, number>;
}
export const keyOf = (x: number, y: number) => `${x},${y}`;
export const landOf = (tiles: Placed[], men: Man[]): Land => ({
  tiles,
  men,
  at: new Map(tiles.map((t, i) => [keyOf(t.x, t.y), i])),
});

export const STEP: [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
/** Pasangan separuh tepi di ubin sebelah: 0-5, 1-4, 2-7, 3-6 */
const twin = (h: number) =>
  h < 4 ? (h < 2 ? 5 - h : 9 - h) : h < 6 ? 5 - h : 9 - h;
export const turned = (t: Part, e: number, r: number) =>
  t === "s" ? (e + 2 * r) % 8 : (e + r) % 4;

const EDGES = TILES.map((x) =>
  [0, 1, 2, 3].map(
    (e): Part =>
      x.feats.find((f) => (f.t === "k" || f.t === "j") && f.e.includes(e))?.t ??
      "s",
  ),
);
/** Isi tepi e di peta */
export const edgeOf = (kind: number, r: number, e: number): Part =>
  EDGES[kind][(e - r + 4) % 4];

export function fits(
  land: Land,
  kind: number,
  x: number,
  y: number,
  r: number,
): boolean {
  if (land.at.has(keyOf(x, y))) return false;
  let touch = false;
  for (let e = 0; e < 4; e++) {
    const i = land.at.get(keyOf(x + STEP[e][0], y + STEP[e][1]));
    if (i === undefined) continue;
    touch = true;
    if (
      edgeOf(land.tiles[i].k, land.tiles[i].r, (e + 2) % 4) !==
      edgeOf(kind, r, e)
    )
      return false;
  }
  return touch;
}
/** Semua tempat kosong yang menempel ke peta */
export function rim(land: Land): [number, number][] {
  const out = new Map<string, [number, number]>();
  for (const t of land.tiles)
    for (const [dx, dy] of STEP) {
      const x = t.x + dx,
        y = t.y + dy,
        key = keyOf(x, y);
      if (!land.at.has(key)) out.set(key, [x, y]);
    }
  return [...out.values()];
}
/** Tempat yang muat, dengan semua arah putarannya. Ubin yang kembar kalau diputar tetap ditulis semua */
export function spots(
  land: Land,
  kind: number,
): { x: number; y: number; rs: number[] }[] {
  return rim(land).flatMap(([x, y]) => {
    const rs = [0, 1, 2, 3].filter((r) => fits(land, kind, x, y, r));
    return rs.length ? [{ x, y, rs }] : [];
  });
}

export interface Region {
  t: Part;
  /** [ubin, bagian] */
  parts: [number, number][];
  /** Nomor ubinnya tanpa kembar */
  tiles: number[];
  /** Tempat kosong yang masih harus diisi; kosong = selesai. Sawah tidak pernah dianggap selesai */
  open: string[];
  plus: number;
  men: Man[];
}
/** Satu wilayah utuh yang memuat bagian f di ubin i */
export function region(land: Land, i: number, f: number): Region {
  const t = TILES[land.tiles[i].k].feats[f].t,
    parts: [number, number][] = [[i, f]],
    seen = new Set([i * 16 + f]),
    open = new Set<string>();
  let plus = 0;
  if (t === "b") {
    const { x, y } = land.tiles[i];
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        if (!land.at.has(keyOf(x + dx, y + dy)))
          open.add(keyOf(x + dx, y + dy));
  } else
    for (let q = 0; q < parts.length; q++) {
      const [a, g] = parts[q],
        tile = land.tiles[a],
        feat = TILES[tile.k].feats[g];
      if (feat.plus) plus++;
      for (const raw of feat.e) {
        const e = turned(t, raw, tile.r),
          side = t === "s" ? e >> 1 : e,
          key = keyOf(tile.x + STEP[side][0], tile.y + STEP[side][1]),
          n = land.at.get(key);
        if (n === undefined) {
          open.add(key);
          continue;
        }
        const next = land.tiles[n],
          want = t === "s" ? twin(e) : (e + 2) % 4;
        const h = TILES[next.k].feats.findIndex(
          (z) => z.t === t && z.e.some((w) => turned(t, w, next.r) === want),
        );
        if (h >= 0 && !seen.has(n * 16 + h)) {
          seen.add(n * 16 + h);
          parts.push([n, h]);
        }
      }
    }
  return {
    t,
    parts,
    tiles: [...new Set(parts.map((p) => p[0]))],
    open: [...open],
    plus,
    men: land.men.filter((m) => seen.has(m.i * 16 + m.f)),
  };
}
/** Penjaga terbanyak; kalau sama banyak, semuanya */
export function owners(men: Man[]): string[] {
  const n = new Map<string, number>();
  for (const m of men) n.set(m.p, (n.get(m.p) ?? 0) + 1);
  const most = Math.max(0, ...n.values());
  return [...n].filter(([, c]) => c === most).map(([p]) => p);
}
/** Kampung selesai yang menempel ke sawah ini, satu nomor ubin per kampung */
export function fedBy(land: Land, farm: Region): number[] {
  const out: number[] = [],
    seen = new Set<number>();
  for (const [i, f] of farm.parts)
    for (const n of TILES[land.tiles[i].k].feats[f].near ?? []) {
      if (seen.has(i * 16 + n)) continue;
      const r = region(land, i, n);
      for (const [a, g] of r.parts) seen.add(a * 16 + g);
      if (!r.open.length) out.push(i);
    }
  return out;
}
/** Nilai satu wilayah. `end` = permainan selesai, jadi yang belum jadi dihitung setengah */
export function worth(land: Land, r: Region, end = !!r.open.length): number {
  if (r.t === "k")
    return (
      (r.tiles.length + r.plus) *
      (end && r.open.length ? POIN.kampungHalf : POIN.kampung)
    );
  if (r.t === "j")
    return (
      r.tiles.length * POIN.jalan + (r.open.length ? 0 : r.plus * POIN.warung)
    );
  if (r.t === "b") return (9 - r.open.length) * POIN.balai;
  return fedBy(land, r).length * POIN.petani;
}
/** Bagian ubin yang boleh dijaga kalau ubinnya ditaruh di situ: wilayahnya belum ada penjaganya */
export function claims(land: Land, tile: Placed, farm: boolean): number[] {
  const next = plusTile(land, tile),
    i = land.tiles.length;
  return TILES[tile.k].feats.flatMap((f, n) =>
    (f.t !== "s" || farm) && !region(next, i, n).men.length ? [n] : [],
  );
}
export const plusTile = (land: Land, tile: Placed): Land => ({
  tiles: [...land.tiles, tile],
  men: land.men,
  at: new Map(land.at).set(keyOf(tile.x, tile.y), land.tiles.length),
});

/** Letak warga di gambar ubin 100x100 sebelum diputar, urut seperti feats */
export const SPOT: [number, number][][] = [
  [
    [50, 15],
    [50, 60],
    [14, 36],
    [50, 84],
  ],
  [
    [50, 50],
    [16, 84],
  ],
  [
    [50, 44],
    [50, 86],
    [16, 84],
  ],
  [
    [50, 50],
    [80, 50],
    [20, 50],
  ],
  [
    [42, 58],
    [18, 82],
    [70, 30],
  ],
  [
    [80, 50],
    [50, 80],
    [20, 50],
    [50, 18],
    [80, 80],
    [20, 80],
  ],
  [
    [50, 18],
    [82, 50],
    [50, 82],
    [18, 50],
    [80, 20],
    [80, 80],
    [20, 80],
    [20, 20],
  ],
  [
    [50, 15],
    [50, 66],
  ],
  [
    [50, 15],
    [58, 60],
    [22, 66],
    [82, 82],
  ],
  [
    [50, 15],
    [42, 60],
    [78, 66],
    [18, 82],
  ],
  [
    [50, 15],
    [82, 55],
    [50, 84],
    [18, 55],
    [14, 36],
    [80, 82],
    [20, 82],
  ],
  [
    [50, 15],
    [50, 85],
    [50, 50],
  ],
  [
    [50, 15],
    [14, 50],
    [66, 66],
  ],
  [
    [28, 28],
    [72, 72],
  ],
  [
    [28, 28],
    [72, 72],
  ],
  [
    [28, 28],
    [62, 62],
    [88, 34],
    [84, 84],
  ],
  [
    [28, 28],
    [62, 62],
    [88, 34],
    [84, 84],
  ],
  [
    [50, 50],
    [50, 13],
    [50, 87],
  ],
  [
    [50, 50],
    [50, 13],
    [50, 87],
  ],
  [
    [50, 34],
    [50, 88],
  ],
  [
    [50, 34],
    [50, 88],
  ],
  [
    [50, 32],
    [50, 82],
    [72, 91],
    [28, 91],
  ],
  [
    [50, 32],
    [50, 82],
    [72, 91],
    [28, 91],
  ],
  [[50, 50]],
  [
    [50, 50],
    [80, 50],
    [20, 50],
  ],
  [
    [42, 58],
    [18, 82],
    [70, 30],
  ],
  [[22, 78]],
];
/** Titik (x, y) di ubin 100x100 setelah diputar r kali */
export function spin([x, y]: [number, number], r: number): [number, number] {
  for (let i = 0; i < r; i++) [x, y] = [100 - y, x];
  return [x, y];
}
