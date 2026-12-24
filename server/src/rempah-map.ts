// Peta Jalur Rempah: kisi segi enam 6x6 yang sama untuk semua peta, dan pengacak isinya. Dipakai server dan client.
import type { Rng } from "./game.js";

export const COLS = 6, ROWS = 6;
const W = Math.sqrt(3);
/** Barang dagangan; nomornya dipakai di mana-mana */
export const GOODS = ["Kayu", "Garam", "Padi", "Cengkih", "Pala"];
export type Goods = number[];

export interface Cell { x: number; y: number; verts: number[]; edges: number[] }
export interface Vert { x: number; y: number; cells: number[]; edges: number[]; near: number[] }
export interface Edge { a: number; b: number; x: number; y: number; cells: number[] }

/** Sisi segi enam = 1. Titik = tempat kampung, sisi = tempat jalur */
export const GRID = (() => {
  const cells: Cell[] = [], verts: Vert[] = [], edges: Edge[] = [];
  const vertAt = new Map<string, number>(), edgeAt = new Map<string, number>();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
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
    cells.push({ x, y, verts: mine, edges: sides });
  }
  return { cells, verts, edges, w: (COLS + 0.5) * W, h: ROWS * 1.5 + 0.5 };
})();

/** Huruf = pulau, titik = laut. Baris ganjil bergeser setengah petak ke kanan */
export const SHAPES: { name: string; rows: string[] }[] = [
  { name: "Empat Penjuru", rows: ["AA..BB", "AA.BBB", ".A..B.", "C..D..", "CC.DDD", "CC..DD"] },
  { name: "Tapal Kuda", rows: ["AAAA..", "AA..B.", "A..BB.", "A..B.C", "AA...C", ".AAA.C"] },
  { name: "Untaian Pulau", rows: ["AAA...", ".AA.BB", "C..BBB", "CC..B.", "CCC..D", ".C..DD"] },
  { name: "Pulau Besar", rows: ["A..BB.", "AA..B.", "..CCC.", "D.CCCC", "DD.CC.", "D..EE."] },
];

export interface Port { edge: number; /** -1 = menerima semua barang, 3 banding 1 */ good: number; /** Letak papannya di laut */ x: number; y: number }
export interface RempahMap {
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
const NUMBERS = [6, 8, 5, 9, 4, 10, 3, 11, 6, 8, 5, 9, 4, 10, 3, 11, 2, 12, 5, 9, 4, 10];
/** Pelabuhan khusus untuk tiap barang, ditambah dua yang umum */
const PORTS = [0, 1, 2, 3, 4, -1, -1];
/** Dua petak yang berbagi sisi */
const beside = (i: number) => GRID.cells[i].edges.flatMap((e) => GRID.edges[e].cells.filter((c) => c !== i));

export function makeMap(rng: Rng, shape = SHAPES[Math.floor(rng() * SHAPES.length)]): RempahMap {
  const island = [...shape.rows.join("")].map((c) => (c === "." ? -1 : c.charCodeAt(0) - 65));
  const land = island.flatMap((x, i) => (x < 0 ? [] : [i]));
  const good = island.map(() => -1), num = island.map(() => 0);
  // Diulang sampai angka ramai tidak berdempetan dan tiap barang punya hasil yang cukup
  for (let tries = 0; tries < 500; tries++) {
    const g = mix(land.map((_, k) => [2, 0, 1, 3, 4][k % 5]), rng), n = mix(NUMBERS.slice(0, land.length), rng);
    land.forEach((c, k) => { good[c] = g[k]; num[c] = n[k]; });
    const hot = land.some((c) => chance(num[c]) === 5 && beside(c).some((d) => chance(num[d]) === 5));
    const poor = GOODS.some((_, x) => land.filter((c) => good[c] === x).reduce((a, c) => a + chance(num[c]), 0) < 11);
    if (!hot && !poor) break;
  }
  const coast = GRID.edges.flatMap((e, i) => (e.cells.filter((c) => island[c] >= 0).length === 1 ? [i] : []));
  let ports: Port[] = [];
  for (let tries = 0; tries < 60 && ports.length < PORTS.length; tries++) {
    ports = [];
    for (const i of mix(coast, rng)) {
      if (ports.length === PORTS.length) break;
      const e = GRID.edges[i], c = GRID.cells[e.cells.find((x) => island[x] >= 0)!];
      const x = e.x + (e.x - c.x) * 0.62, y = e.y + (e.y - c.y) * 0.62;
      // Papannya tidak boleh keluar dari tepi kiri dan kanan layar
      if (x > 0 && x < GRID.w && ports.every((p) => Math.hypot(p.x - x, p.y - y) > 1.5 && Math.hypot(GRID.edges[p.edge].x - e.x, GRID.edges[p.edge].y - e.y) > 1.8)) ports.push({ edge: i, good: 0, x, y });
    }
  }
  const kinds = mix(PORTS, rng);
  return { name: shape.name, island, good, num, ports: ports.map((p, k) => ({ ...p, good: kinds[k] })) };
}

/** Pulau di titik ini, -1 kalau di tengah laut */
export const islandAt = (map: RempahMap, v: number) => { const c = GRID.verts[v].cells.find((x) => map.island[x] >= 0); return c === undefined ? -1 : map.island[c]; };
export const portAt = (map: RempahMap, v: number) => map.ports.find((p) => GRID.edges[p.edge].a === v || GRID.edges[p.edge].b === v);

// ---------- harga dan kartu ----------

export type Build = "jalur" | "kampung" | "bandar" | "kartu";
/** Urutannya sama dengan GOODS */
export const COST: Record<Build, Goods> = {
  jalur: [1, 1, 0, 0, 0],
  kampung: [1, 1, 2, 0, 0],
  bandar: [0, 0, 1, 2, 2],
  kartu: [0, 0, 1, 1, 1],
};
/** Paling banyak yang bisa dipunya satu pemain */
export const STOCK = { jalur: 16, kampung: 6, bandar: 5 };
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
