// Peta Jalur Rempah: kisi segi enam tiap ukuran, dan pengacak pulau, barang, angka, serta pelabuhannya. Dipakai server dan client.
import type { Rng } from "./game.js";

const W = Math.sqrt(3);
/** Barang dagangan; nomornya dipakai di mana-mana */
export const GOODS = ["Kayu", "Garam", "Padi", "Cengkih", "Pala"];
export type Goods = number[];

export type SizeId = "kecil" | "sedang" | "besar" | "kerajaan";
export interface Size {
  name: string; about: string;
  cols: number; rows: number;
  /** Petak tiap barang: jumlahnya selalu sama, yang diacak cuma letaknya */
  per: number;
  /** Berapa petak yang memakai tiap angka dadu; totalnya 5 x per */
  nums: Record<number, number>;
  /** Pelabuhan 2:1 tiap barang, dan pelabuhan umum 3:1 */
  own: number; any: number;
  /** Pilihan peta: banyaknya petak tiap pulau. Kalau pulaunya cuma satu, laut hanya mengelilinginya dan tidak bisa dilewati jalur */
  shapes: { name: string; isles: number[] }[];
  /** Paling banyak yang bisa dipunya satu pemain */
  stock: { jalur: number; kampung: number; bandar: number };
  /** Tumpukan kartu dikali ini */
  decks: number;
  /** Poin untuk menang; yang pertama jadi bawaan */
  goals: number[];
  /** Lewat putaran ini, poin terbanyak yang menang */
  last: number;
}
export const SIZES: Record<SizeId, Size> = {
  kecil: {
    name: "Kecil", about: "Satu daratan, 15 petak. Cepat rebutan tempat, cocok untuk main singkat.", cols: 5, rows: 5, per: 3, own: 1, any: 1,
    nums: { 3: 1, 4: 2, 5: 2, 6: 2, 8: 2, 9: 2, 10: 2, 11: 1, 12: 1 },
    shapes: ["Pulau Camar", "Pulau Penyu", "Pulau Kelapa", "Pulau Karang"].map((name) => ({ name, isles: [15] })),
    stock: { jalur: 14, kampung: 5, bandar: 4 }, decks: 1, goals: [8, 6, 10], last: 60,
  },
  sedang: {
    name: "Sedang", about: "Satu daratan, 20 petak. Ukuran biasa, pas untuk 3-4 orang.", cols: 6, rows: 6, per: 4, own: 1, any: 2,
    nums: { 2: 1, 3: 2, 4: 2, 5: 3, 6: 2, 8: 2, 9: 3, 10: 2, 11: 2, 12: 1 },
    shapes: ["Tanah Muson", "Tanah Hulu", "Tanah Kembang", "Tanah Lontar"].map((name) => ({ name, isles: [20] })),
    stock: { jalur: 16, kampung: 6, bandar: 5 }, decks: 1, goals: [10, 8, 13], last: 60,
  },
  besar: {
    name: "Besar", about: "Kepulauan, 35 petak. Ada laut yang diseberangi dan pulau untuk dirintis.", cols: 8, rows: 9, per: 7, own: 1, any: 4,
    nums: { 2: 1, 3: 3, 4: 4, 5: 5, 6: 4, 8: 4, 9: 5, 10: 4, 11: 3, 12: 2 },
    shapes: [{ name: "Enam Saudara", isles: [7, 6, 6, 6, 5, 5] }, { name: "Benua Tengah", isles: [15, 6, 5, 5, 4] }, { name: "Tiga Daratan", isles: [11, 10, 9, 5] }, { name: "Untaian Panjang", isles: [8, 7, 6, 5, 5, 4] }],
    stock: { jalur: 24, kampung: 8, bandar: 6 }, decks: 1.5, goals: [14, 11, 18], last: 80,
  },
  kerajaan: {
    name: "Kerajaan", about: "Kepulauan raksasa, 60 petak. Aturannya sama dengan Besar, tapi siapkan waktu yang panjang.", cols: 10, rows: 12, per: 12, own: 2, any: 5,
    nums: { 2: 3, 3: 6, 4: 7, 5: 7, 6: 7, 8: 7, 9: 7, 10: 7, 11: 6, 12: 3 },
    shapes: [{ name: "Kerajaan Raya", isles: [24, 9, 8, 7, 6, 6] }, { name: "Dua Mahkota", isles: [17, 16, 8, 7, 6, 6] }, { name: "Seribu Pulau", isles: [9, 8, 8, 7, 7, 6, 5, 5, 5] }, { name: "Tiga Kesultanan", isles: [14, 13, 13, 8, 7, 5] }],
    stock: { jalur: 34, kampung: 11, bandar: 9 }, decks: 2, goals: [20, 15, 26], last: 100,
  },
};
export const SIZE_IDS = Object.keys(SIZES) as SizeId[];
/** Mode di lobby: ukuran dan target poin, misalnya "sedang-10" */
export const REMPAH_MODES = [...SIZE_IDS].sort((a, b) => Number(b === "sedang") - Number(a === "sedang")).flatMap((s) => SIZES[s].goals.map((g) => `${s}-${g}`));
export function readRempah(mode: string): { size: SizeId; goal: number } {
  const [size, goal] = (REMPAH_MODES.includes(mode) ? mode : REMPAH_MODES[0]).split("-");
  return { size: size as SizeId, goal: Number(goal) };
}

export interface Cell { x: number; y: number; verts: number[]; edges: number[]; /** Petak yang berbagi sisi */ near: number[] }
export interface Vert { x: number; y: number; cells: number[]; edges: number[]; near: number[] }
export interface Edge { a: number; b: number; x: number; y: number; cells: number[] }
export interface Grid { cells: Cell[]; verts: Vert[]; edges: Edge[]; w: number; h: number }

/** Sisi segi enam = 1. Titik = tempat kampung, sisi = tempat jalur. Baris ganjil bergeser setengah petak ke kanan */
function buildGrid(cols: number, rows: number): Grid {
  const cells: Cell[] = [], verts: Vert[] = [], edges: Edge[] = [];
  const vertAt = new Map<string, number>(), edgeAt = new Map<string, number>();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c + (r % 2 ? 1 : 0.5)) * W, y = r * 1.5 + 1, id = cells.length;
    const mine = [[0, -1], [W / 2, -0.5], [W / 2, 0.5], [0, 1], [-W / 2, 0.5], [-W / 2, -0.5]].map(([dx, dy]) => {
      const key = `${Math.round((x + dx) * 100)},${Math.round((y + dy) * 100)}`;
      if (!vertAt.has(key)) { vertAt.set(key, verts.length); verts.push({ x: x + dx, y: y + dy, cells: [], edges: [], near: [] }); }
      const v = vertAt.get(key)!;
      verts[v].cells.push(id);
      return v;
    });
    const sides = mine.map((a, k) => {
      const b = mine[(k + 1) % 6], key = `${Math.min(a, b)}-${Math.max(a, b)}`;
      if (!edgeAt.has(key)) {
        const e = edges.length;
        edgeAt.set(key, e);
        edges.push({ a, b, x: (verts[a].x + verts[b].x) / 2, y: (verts[a].y + verts[b].y) / 2, cells: [] });
        verts[a].edges.push(e); verts[b].edges.push(e);
        verts[a].near.push(b); verts[b].near.push(a);
      }
      const e = edgeAt.get(key)!;
      edges[e].cells.push(id);
      return e;
    });
    cells.push({ x, y, verts: mine, edges: sides, near: [] });
  }
  for (const [i, c] of cells.entries()) c.near = c.edges.flatMap((e) => edges[e].cells.filter((x) => x !== i));
  return { cells, verts, edges, w: (cols + 0.5) * W, h: rows * 1.5 + 0.5 };
}
const grids: Partial<Record<SizeId, Grid>> = {};
export const gridOf = (size: SizeId): Grid => (grids[size] ??= buildGrid(SIZES[size].cols, SIZES[size].rows));

export interface Port { edge: number; /** -1 = menerima semua barang, 3 banding 1 */ good: number; /** Letak papannya di laut */ x: number; y: number }
export interface RempahMap {
  size: SizeId;
  name: string;
  /** Per petak: nomor pulau, -1 = laut */
  island: number[];
  /** Per petak: barang yang dihasilkan, -1 = laut */
  good: number[];
  /** Per petak: jumlah dadu yang membuatnya panen, 0 = laut */
  num: number[];
  ports: Port[];
}
/** Berapa dari 36 kemungkinan dua dadu yang berjumlah n */
export const chance = (n: number) => (n >= 2 && n <= 12 ? 6 - Math.abs(7 - n) : 0);

const mix = <T,>(xs: T[], rng: Rng) => {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

/** Pulau tumbuh dari satu petak sampai ukurannya pas. Antar pulau selalu ada laut, dan tiap pulau paling jauh dua petak laut dari tetangganya */
function growIsles(grid: Grid, isles: number[], rng: Rng): number[] | null {
  const island = grid.cells.map(() => -1), free = (c: number, k: number) => island[c] < 0 && grid.cells[c].near.every((d) => island[d] < 0 || island[d] === k);
  const land = () => island.flatMap((x, c) => (x < 0 ? [] : [c]));
  for (const [k, want] of isles.entries()) {
    const old = land(), gap = (c: number) => Math.min(...old.map((d) => Math.hypot(grid.cells[c].x - grid.cells[d].x, grid.cells[c].y - grid.cells[d].y)));
    const seeds = grid.cells.flatMap((_, c) => (free(c, k) && (!old.length || gap(c) < 2.5 * W) ? [c] : []));
    if (!seeds.length) return null;
    const mine = [seeds[Math.floor(rng() * seeds.length)]];
    island[mine[0]] = k;
    while (mine.length < want) {
      const edge = [...new Set(mine.flatMap((c) => grid.cells[c].near))].filter((c) => free(c, k));
      if (!edge.length) return null;
      // Condong ke petak yang diapit, supaya pulaunya padat dan tidak jadi garis panjang
      const weight = edge.map((c) => grid.cells[c].near.filter((d) => island[d] === k).length ** (isles.length > 1 ? 1.3 : 3)), all = weight.reduce((a, b) => a + b, 0);
      let r = rng() * all, i = 0;
      while (i < edge.length - 1 && (r -= weight[i]) > 0) i++;
      island[edge[i]] = k; mine.push(edge[i]);
    }
  }
  // Laut yang terkurung daratan tidak dipakai: harus tersambung sampai tepi kisi
  const open = grid.cells.flatMap((c, i) => (island[i] < 0 && c.near.length < 6 ? [i] : [])), wet = new Set(open);
  for (const c of open) for (const d of grid.cells[c].near) if (island[d] < 0 && !wet.has(d)) { wet.add(d); open.push(d); }
  return island.every((x, c) => x >= 0 || wet.has(c)) ? island : null;
}

/** Aturan sebaran, makin besar makin melanggar: 6 dan 8 tidak berdempetan, angka yang sama tidak berdempetan, barang sejenis paling banyak dua petak menyambung, dan hasil tiap barang seimbang */
export function faults(grid: Grid, size: SizeId, good: number[], num: number[]): number {
  let bad = 0;
  const pips = GOODS.map(() => 0), seen = new Set<number>();
  for (const [c, cell] of grid.cells.entries()) {
    if (good[c] < 0) continue;
    pips[good[c]] += chance(num[c]);
    for (const d of cell.near) if (d > c && good[d] >= 0) bad += (chance(num[c]) === 5 && chance(num[d]) === 5 ? 3 : 0) + (num[c] === num[d] ? 2 : 0);
    if (seen.has(c)) continue;
    const group = [c];
    seen.add(c);
    for (const x of group) for (const d of grid.cells[x].near) if (good[d] === good[c] && !seen.has(d)) { seen.add(d); group.push(d); }
    bad += Math.max(0, group.length - 2);
  }
  const mean = pips.reduce((a, b) => a + b, 0) / pips.length, slack = Math.max(2, SIZES[size].per * 0.5);
  return bad + pips.reduce((a, x) => a + Math.max(0, Math.abs(x - mean) - slack), 0);
}

function findPorts(grid: Grid, island: number[], kinds: number[], rng: Rng): Port[] | null {
  const coast = grid.edges.flatMap((e, i) => (e.cells.filter((c) => island[c] >= 0).length === 1 ? [i] : []));
  for (let tries = 0; tries < 60; tries++) {
    const ports: Port[] = [];
    for (const i of mix(coast, rng)) {
      if (ports.length === kinds.length) return ports;
      const e = grid.edges[i], c = grid.cells[e.cells.find((x) => island[x] >= 0)!];
      const x = e.x + (e.x - c.x) * 0.62, y = e.y + (e.y - c.y) * 0.62;
      // Papannya tidak boleh keluar dari tepi kiri dan kanan layar
      if (x > 0 && x < grid.w && ports.every((p) => Math.hypot(p.x - x, p.y - y) > 1.5 && Math.hypot(grid.edges[p.edge].x - e.x, grid.edges[p.edge].y - e.y) > 1.8)) ports.push({ edge: i, good: kinds[ports.length], x, y });
    }
    if (ports.length === kinds.length) return ports;
  }
  return null;
}

/** Letaknya acak tiap ronde, tapi jumlahnya selalu sama untuk satu ukuran: petak tiap barang, angka, dan pelabuhan */
export function makeMap(rng: Rng, size: SizeId = "sedang", shape = SIZES[size].shapes[Math.floor(rng() * SIZES[size].shapes.length)]): RempahMap {
  const z = SIZES[size], grid = gridOf(size);
  const goods = GOODS.flatMap((_, g) => Array<number>(z.per).fill(g)), nums = Object.entries(z.nums).flatMap(([n, k]) => Array<number>(k).fill(Number(n)));
  const kinds = [...GOODS.flatMap((_, g) => Array<number>(z.own).fill(g)), ...Array<number>(z.any).fill(-1)];
  for (;;) {
    const island = growIsles(grid, mix(shape.isles, rng), rng), ports = island && findPorts(grid, island, mix(kinds, rng), rng);
    if (!island || !ports) continue;
    const land = island.flatMap((x, c) => (x < 0 ? [] : [c])), good = island.map(() => -1), num = island.map(() => 0);
    const g = mix(goods, rng), n = mix(nums, rng);
    land.forEach((c, k) => { good[c] = g[k]; num[c] = n[k]; });
    // Dua petak bertukar isi selama itu tidak menambah pelanggaran, sampai semua aturan terpenuhi
    let now = faults(grid, size, good, num);
    for (let k = 0; k < 4000 && now > 0; k++) {
      const what = rng() < 0.5 ? good : num, a = land[Math.floor(rng() * land.length)], b = land[Math.floor(rng() * land.length)];
      if (what[a] === what[b]) continue;
      [what[a], what[b]] = [what[b], what[a]];
      const then = faults(grid, size, good, num);
      if (then <= now) now = then; else [what[a], what[b]] = [what[b], what[a]];
    }
    if (now === 0) return { size, name: shape.name, island, good, num, ports };
  }
}

/** Pulau di titik ini, -1 kalau di tengah laut */
export const islandAt = (map: RempahMap, v: number) => { const c = gridOf(map.size).verts[v].cells.find((x) => map.island[x] >= 0); return c === undefined ? -1 : map.island[c]; };
/** Jalur boleh menyeberang laut hanya kalau ada pulau lain untuk dituju */
export const sailable = (map: RempahMap) => map.island.some((x) => x > 0);
export const portAt = (map: RempahMap, v: number) => map.ports.find((p) => { const e = gridOf(map.size).edges[p.edge]; return e.a === v || e.b === v; });

// ---------- harga dan kartu ----------

export type Build = "jalur" | "kampung" | "bandar" | "kartu";
/** Urutannya sama dengan GOODS */
export const COST: Record<Build, Goods> = {
  jalur: [1, 1, 0, 0, 0],
  kampung: [1, 1, 2, 0, 0],
  bandar: [0, 0, 1, 2, 2],
  kartu: [0, 0, 1, 1, 1],
};
/** Isi tangan lebih dari ini kena rampas saat dadu 7 */
export const SAFE = 8;
export const COIN_PRICE = 3, COIN_MAX = 6;
export const LONG_MIN = 5, GUARD_MIN = 3;
export type CardId = "jaga" | "muson" | "panen" | "upeti" | "pusaka";
export const CARDS: Record<CardId, { name: string; n: number; about: string }> = {
  jaga: { name: "Kapal Jaga", n: 12, about: "Usir perompak ke petak lain dan ambil 1 barang dari pemain di sana. Punya 3 kapal jaga duluan: gelar Laksamana, 2 poin." },
  muson: { name: "Angin Muson", n: 3, about: "Selama giliran ini semua barang bisa ditukar 2 banding 1 di pasar." },
  panen: { name: "Panen Raya", n: 3, about: "Pilih satu petak yang ada kampung atau bandarmu. Petak itu panen sekarang, untuk semua yang menempel di sana." },
  upeti: { name: "Upeti", n: 3, about: "Sebut satu barang. Tiap lawan menyerahkan sampai 2 barang itu kalau punya." },
  pusaka: { name: "Pusaka", n: 4, about: "1 poin rahasia. Tidak perlu dimainkan, langsung dihitung." },
};
export const total = (g: Goods) => g.reduce((a, b) => a + b, 0);
export const covers = (have: Goods, cost: Goods) => cost.every((n, i) => have[i] >= n);
/** Banyaknya kartu ini di tumpukan */
export const cardCount = (c: CardId, size: SizeId) => Math.round(CARDS[c].n * SIZES[size].decks);
