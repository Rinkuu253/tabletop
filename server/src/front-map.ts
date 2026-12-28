// Garis Depan: peta, pasukan, negara, dan hitungan yang dipakai server dan client.

export const RADIUS = 8,
  CENTER = 0;
export type Terrain =
  | "dataran"
  | "hutan"
  | "gunung"
  | "kota"
  | "minyak"
  | "ibukota"
  | "benteng"
  | "laut";
export const LAND_NAME: Record<Terrain, string> = {
  dataran: "Dataran",
  hutan: "Hutan",
  gunung: "Pegunungan",
  kota: "Kota",
  minyak: "Ladang minyak",
  ibukota: "Ibu kota",
  benteng: "Benteng Pusat",
  laut: "Laut",
};

// ---------- petak segi enam ----------

export interface Cell {
  q: number;
  r: number;
  x: number;
  y: number;
  ring: number;
  near: number[];
}
const DIRS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];
const ringOf = (q: number, r: number) =>
  Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
/** Urut dari tengah ke luar; x, y dalam satuan sisi segi enam */
export const CELLS: Cell[] = (() => {
  const at: [number, number][] = [];
  for (let q = -RADIUS; q <= RADIUS; q++)
    for (let r = -RADIUS; r <= RADIUS; r++)
      if (ringOf(q, r) <= RADIUS) at.push([q, r]);
  at.sort((a, b) => ringOf(...a) - ringOf(...b) || a[0] - b[0] || a[1] - b[1]);
  const id = new Map(at.map(([q, r], i) => [`${q},${r}`, i]));
  return at.map(([q, r]) => ({
    q,
    r,
    x: Math.sqrt(3) * (q + r / 2),
    y: 1.5 * r,
    ring: ringOf(q, r),
    near: DIRS.flatMap(([a, b]) => {
      const n = id.get(`${q + a},${r + b}`);
      return n === undefined ? [] : [n];
    }),
  }));
})();
const INDEX = new Map(CELLS.map((c, i) => [`${c.q},${c.r}`, i]));
export const cellAt = (q: number, r: number) => INDEX.get(`${q},${r}`) ?? -1;
export const dist = (a: number, b: number) =>
  ringOf(CELLS[a].q - CELLS[b].q, CELLS[a].r - CELLS[b].r);
/** Petak yang sama setelah peta diputar 60 derajat, k kali */
export function turned(i: number, k: number): number {
  let { q, r } = CELLS[i];
  for (let n = 0; n < k; n++) [q, r] = [-r, q + r];
  return cellAt(q, r);
}
/** Enam ibu kota, sama jauh dari tengah dan dari tetangganya */
export const CAPITALS = Array.from({ length: 6 }, (_, k) =>
  turned(cellAt(3, -5), k),
);
export const hexCode = (i: number) =>
  i === CENTER
    ? "Benteng Pusat"
    : `${"ABCDEFGHIJKLMNOPQ"[CELLS[i].r + RADIUS]}${CELLS[i].q + RADIUS + 1}`;

// ---------- pasukan ----------

export const INF = 0,
  ART = 1,
  TANK = 2,
  AIR = 3;
export type Units = [number, number, number, number];
export const UNITS = [
  {
    name: "Infanteri",
    short: "Inf",
    cost: 2,
    oil: 0,
    atk: 2,
    def: 3,
    about: "Murah dan tangguh bertahan. Pindah 2 petak lewat wilayah sendiri.",
    act: 1,
  },
  {
    name: "Meriam",
    short: "Mrm",
    cost: 4,
    oil: 0,
    atk: 3,
    def: 3,
    about: "Menembak sekali duluan sebelum pertempuran mulai. Pindah 2 petak.",
    act: 1,
  },
  {
    name: "Tank",
    short: "Tnk",
    cost: 4,
    oil: 1,
    atk: 4,
    def: 4,
    about:
      "Paling kuat. Pindah 4 petak lewat wilayah sendiri, tapi butuh minyak.",
    act: 2,
  },
  {
    name: "Pesawat",
    short: "Psw",
    cost: 5,
    oil: 1,
    atk: 3,
    def: 3,
    about:
      "Mengebom wilayah sejauh 3 petak tanpa meninggalkan pangkalan. Tiap serangan 1 minyak.",
    act: 2,
  },
] as const;
export const REACH = [2, 2, 4, 0];
export const count = (u: readonly number[]) => u[0] + u[1] + u[2] + u[3];
export const none = (): Units => [0, 0, 0, 0];
export const ROCKET = { cost: 25, range: 6, kills: 4 };

// ---------- negara ----------

export const NATIONS = [
  {
    name: "Republik Baja",
    short: "Baja",
    perk: "Tank lebih murah 1 industri.",
  },
  {
    name: "Armada Samudra",
    short: "Samudra",
    perk: "Menyeberang laut tanpa minyak dan tanpa hukuman menyerang.",
  },
  {
    name: "Federasi Rimba",
    short: "Rimba",
    perk: "Lebih kuat bertahan di hutan dan pegunungan.",
  },
  {
    name: "Kesultanan Minyak",
    short: "Minyak",
    perk: "Tiap ladang minyak memberi 1 minyak lebih banyak.",
  },
  {
    name: "Uni Utara",
    short: "Utara",
    perk: "Satu infanteri gratis di ibu kota tiap giliran.",
  },
  {
    name: "Kerajaan Elang",
    short: "Elang",
    perk: "Pesawat lebih murah 1 dan menjangkau 4 petak.",
  },
] as const;
export const costOf = (kind: number, nation: number) =>
  UNITS[kind].cost -
  ((kind === TANK && nation === 0) || (kind === AIR && nation === 5) ? 1 : 0);
export const rangeOf = (nation: number) => (nation === 5 ? 4 : 3);

// ---------- peta ----------

export interface FrontMap {
  land: Terrain[];
}
/** Banyaknya petak laut, kota, minyak, hutan, dan gunung tiap seperenam peta */
const PER = { sea: 6, city: 4, oil: 3, hutan: 6, gunung: 4 };
/** Satu seperenam peta diacak, lalu diputar enam kali, jadi semua negara mendapat medan yang sama */
export function makeMap(rng: () => number): FrontMap {
  const orbits: number[][] = [],
    seen = new Set<number>([CENTER]);
  for (let i = 1; i < CELLS.length; i++)
    if (!seen.has(i)) {
      const o = Array.from({ length: 6 }, (_, k) => turned(i, k));
      o.forEach((x) => seen.add(x));
      orbits.push(o);
    }
  const pick = <T>(xs: T[]) => xs[Math.floor(rng() * xs.length)];
  for (;;) {
    const land = CELLS.map(() => "dataran" as Terrain);
    land[CENTER] = "benteng";
    for (const c of CAPITALS) land[c] = "ibukota";
    const free = (o: number[]) => land[o[0]] === "dataran";
    const far = (o: number[], d: number) =>
      o.every(
        (x) =>
          x !== CENTER &&
          CAPITALS.every((c) => dist(x, c) >= d) &&
          dist(x, CENTER) >= 2,
      );
    const put = (t: Terrain, o: number[]) => {
      for (const x of o) land[x] = t;
    };
    // Laut tumbuh berkelompok supaya jadi selat dan teluk, bukan bintik-bintik
    let wet = 0;
    for (let tries = 0; wet < PER.sea && tries < 200; tries++) {
      const open = orbits.filter((o) => free(o) && far(o, 3));
      const next = open.filter((o) =>
        o.some((x) => CELLS[x].near.some((n) => land[n] === "laut")),
      );
      const from = wet % 3 && next.length ? next : open;
      if (!from.length) break;
      put("laut", pick(from));
      wet++;
    }
    // Tiap negara punya satu kota dan satu ladang minyak dekat rumahnya
    for (const t of ["kota", "minyak"] as const) {
      const near = orbits.filter(
        (o) => free(o) && o.some((x) => dist(x, CAPITALS[0]) === 2),
      );
      if (near.length) put(t, pick(near));
    }
    for (const [t, n] of [
      ["kota", PER.city - 1],
      ["minyak", PER.oil - 1],
      ["hutan", PER.hutan],
      ["gunung", PER.gunung],
    ] as const)
      for (let k = 0; k < n; k++) {
        const from = orbits.filter(
          (o) => free(o) && (t === "hutan" || t === "gunung" || far(o, 3)),
        );
        if (from.length) put(t, pick(from));
      }
    // Semua daratan harus bisa didatangi lewat darat
    const got = new Set([CENTER]);
    for (const i of got)
      for (const n of CELLS[i].near) if (land[n] !== "laut") got.add(n);
    if (got.size === land.filter((t) => t !== "laut").length) return { land };
  }
}

/** Petak seberang laut: berjarak 2, dan ada petak laut di antara keduanya */
export function ferries(map: FrontMap, from: number): number[] {
  const out = new Set<number>();
  for (const w of CELLS[from].near)
    if (map.land[w] === "laut")
      for (const n of CELLS[w].near)
        if (
          n !== from &&
          map.land[n] !== "laut" &&
          !CELLS[from].near.includes(n)
        )
          out.add(n);
  return [...out];
}

/**
 * Tujuan yang bisa dicapai pasukan jenis `kind` dari `from`: berjalan lewat wilayah sendiri, dan petak terakhir boleh milik siapa saja.
 * Nilainya true kalau harus menyeberang laut.
 */
export function targets(
  map: FrontMap,
  owner: readonly number[],
  me: number,
  from: number,
  kind: number,
): Map<number, boolean> {
  const out = new Map<number, boolean>();
  if (kind === AIR) {
    // Pesawat cuma pindah pangkalan, ke ibu kota atau kota sendiri
    for (let i = 0; i < CELLS.length; i++)
      if (
        i !== from &&
        owner[i] === me &&
        (map.land[i] === "kota" ||
          map.land[i] === "ibukota" ||
          map.land[i] === "benteng") &&
        dist(from, i) <= 8
      )
        out.set(i, false);
    return out;
  }
  let edge = [from];
  const done = new Set([from]);
  for (let step = 0; step < REACH[kind] && edge.length; step++) {
    const next: number[] = [];
    for (const a of edge)
      for (const b of CELLS[a].near) {
        if (done.has(b) || map.land[b] === "laut") continue;
        done.add(b);
        out.set(b, false);
        if (owner[b] === me) next.push(b);
      }
    edge = next;
  }
  for (const b of ferries(map, from)) if (!out.has(b)) out.set(b, true);
  return out;
}

export const VP: Record<Terrain, number> = {
  dataran: 1,
  hutan: 1,
  gunung: 1,
  minyak: 2,
  kota: 3,
  ibukota: 8,
  benteng: 10,
  laut: 0,
};
export const MODES = ["3jam", "2jam", "4jam"];
export const TURNS: Record<string, number> = {
  "2jam": 20,
  "3jam": 30,
  "4jam": 40,
};
/** Menang seketika: menguasai sekian bagian dari seluruh poin peta di akhir giliran */
export const DOMINATE = 0.5;
export const actOf = (turn: number, turns: number) =>
  turn <= Math.round(turns * 0.2)
    ? 1
    : turn <= Math.round(turns * 0.65)
      ? 2
      : 3;
export const ACT_NAME = ["", "Ekspansi", "Mesin perang", "Perang total"];
