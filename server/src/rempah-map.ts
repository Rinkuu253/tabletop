// Peta Jalur Rempah: kisi segi enam tiap ukuran, dan pengacak pulau, barang, angka, serta pelabuhannya. Dipakai server dan client.
import type { Rng } from "./game.js";

const W = Math.sqrt(3);
/** Barang dagangan; nomornya dipakai di mana-mana */
export const GOODS = ["Kayu", "Garam", "Padi", "Cengkih", "Pala"];
export type Goods = number[];

export type SizeId = "kecil" | "sedang" | "besar" | "kerajaan";
export interface Size {
  name: string; about: string;
  /** Paling banyak pemain */
  seats: number;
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
  /** Target untuk main panjang; buah, kartu, dan batas putarannya ikut diperbanyak */
  long: number[];
  /** Lewat putaran ini, poin terbanyak yang menang */
  last: number;
}
export const SIZES: Record<SizeId, Size> = {
  kecil: {
    name: "Kecil", about: "Satu daratan, 20 petak. Cepat rebutan tempat, cocok untuk main singkat. Sampai 4 pemain.", seats: 4, cols: 6, rows: 6, per: 4, own: 1, any: 2,
    nums: { 2: 1, 3: 2, 4: 2, 5: 3, 6: 2, 8: 2, 9: 3, 10: 2, 11: 2, 12: 1 },
    shapes: ["Pulau Camar", "Pulau Penyu", "Pulau Kelapa", "Pulau Karang"].map((name) => ({ name, isles: [20] })),
    stock: { jalur: 15, kampung: 5, bandar: 4 }, decks: 1, goals: [8, 6, 10], long: [13, 16], last: 60,
  },
  sedang: {
    name: "Sedang", about: "Satu daratan, 25 petak. Ukuran biasa. Sampai 4 pemain.", seats: 4, cols: 7, rows: 7, per: 5, own: 1, any: 3,
    nums: { 2: 1, 3: 3, 4: 3, 5: 3, 6: 3, 8: 3, 9: 3, 10: 3, 11: 2, 12: 1 },
    shapes: ["Tanah Muson", "Tanah Hulu", "Tanah Kembang", "Tanah Lontar"].map((name) => ({ name, isles: [25] })),
    stock: { jalur: 18, kampung: 6, bandar: 5 }, decks: 1, goals: [10, 8, 13], long: [16, 20], last: 60,
  },
  besar: {
    name: "Besar", about: "45 petak: satu daratan yang lebih luas dari Sedang, dikelilingi pulau-pulau untuk dirintis. Sampai 6 pemain.", seats: 6, cols: 8, rows: 10, per: 9, own: 1, any: 5,
    nums: { 2: 2, 3: 4, 4: 5, 5: 6, 6: 5, 8: 5, 9: 6, 10: 5, 11: 4, 12: 3 },
    // Daratan utamanya selalu lebih luas dari peta Sedang (25), dan sisanya minimal tiga pulau untuk misi Penjelajah
    shapes: [{ name: "Empat Saudara", isles: [28, 7, 5, 5] }, { name: "Benua Tengah", isles: [30, 6, 5, 4] }, { name: "Tiga Penjaga", isles: [27, 6, 6, 6] }, { name: "Untaian Panjang", isles: [28, 5, 4, 4, 4] }],
    stock: { jalur: 24, kampung: 8, bandar: 6 }, decks: 1.5, goals: [14, 11, 18], long: [22, 26], last: 80,
  },
  kerajaan: {
    name: "Kerajaan", about: "60 petak: daratan paling luas dan pulau paling banyak. Aturannya sama dengan Besar, tapi siapkan waktu yang panjang. Sampai 6 pemain.", seats: 6, cols: 10, rows: 12, per: 12, own: 2, any: 5,
    nums: { 2: 3, 3: 6, 4: 7, 5: 7, 6: 7, 8: 7, 9: 7, 10: 7, 11: 6, 12: 3 },
    // Daratan utamanya selalu lebih luas dari daratan utama Besar
    shapes: [{ name: "Kerajaan Raya", isles: [36, 7, 6, 6, 5] }, { name: "Dua Mahkota", isles: [32, 13, 6, 5, 4] }, { name: "Seribu Pulau", isles: [32, 5, 5, 5, 5, 4, 4] }, { name: "Tiga Kesultanan", isles: [32, 9, 9, 5, 5] }],
    stock: { jalur: 34, kampung: 11, bandar: 9 }, decks: 2, goals: [20, 15, 26], long: [34, 42], last: 100,
  },
};
export const SIZE_IDS = Object.keys(SIZES) as SizeId[];
/** Aturan tambahan yang boleh dinyalakan host */
export interface Extra { events: boolean; quests: boolean; /** Dua tim, duduk selang-seling */ team: boolean; /** Petak luar tertutup sampai didatangi */ fog: boolean; /** Pesanan raja: rebutan setor barang */ orders: boolean; /** Kartu tambahan (`more` di CARDS) dan kartu gratis (GIFTS) */ cards: boolean; /** Laut hidup dan Laut ganas (rempah-laut.ts), cuma di peta kepulauan */ sea: boolean; wild: boolean }
/** Mode normal: aturan dasar saja */
export const PLAIN: Extra = { events: false, quests: false, team: false, fog: false, orders: false, cards: false, sea: false, wild: false };
export const isPlain = (x: Extra) => !Object.values(x).some(Boolean);
/** Peta kepulauan, jadi ada laut yang bisa dilewati */
export const hasSea = (size: SizeId) => SIZES[size].shapes[0].isles.length > 1;
/** Aturan ukuran untuk target ini. Di atas target biasa, buah dan batas putarannya diperbanyak sebanding, supaya targetnya bisa dicapai */
export function sizeFor(size: SizeId, goal = 0): Size {
  const z = SIZES[size];
  if (goal <= Math.max(...z.goals)) return z;
  const f = goal / z.goals[0], more = (n: number) => Math.round(n * f);
  return { ...z, stock: { jalur: more(z.stock.jalur), kampung: more(z.stock.kampung), bandar: more(z.stock.bandar) }, decks: z.decks * f, last: z.last * 3 };
}
export const teamGoal = (goal: number, n: number) => Math.round(goal * (n > 2 ? 2.4 : 1.7));
/** Paling banyak barang yang dikirim ke teman setim dalam satu giliran */
export const SEND_MAX = 3;
/** Mode di lobby: ukuran, target poin, lalu huruf aturan tambahan. "sedang-10", atau "besar-14-pmtkrslg" dengan peristiwa, misi, tim, kabut, pesanan raja, kartu tambahan, laut hidup, dan laut ganas */
export const rempahMode = (size: SizeId, goal: number, x: Extra = PLAIN) => { const keys = `${x.events ? "p" : ""}${x.quests ? "m" : ""}${x.team ? "t" : ""}${x.fog ? "k" : ""}${x.orders ? "r" : ""}${x.cards ? "s" : ""}${x.sea && hasSea(size) ? "l" : ""}${x.wild && hasSea(size) ? "g" : ""}`; return `${size}-${goal}${keys && `-${keys}`}`; };
const ONOFF = [false, true];
/** Semua gabungan aturan tambahan; yang pertama mode normal */
const EXTRAS: Extra[] = (Object.keys(PLAIN) as (keyof Extra)[]).reduce<Extra[]>((all, k) => ONOFF.flatMap((on) => all.map((x) => ({ ...x, [k]: on }))), [PLAIN]);
export const REMPAH_MODES = EXTRAS.flatMap((x) => [...SIZE_IDS].sort((a, b) => Number(b === "sedang") - Number(a === "sedang")).filter((s) => hasSea(s) || !(x.sea || x.wild)).flatMap((s) => [...SIZES[s].goals, ...SIZES[s].long].map((g) => rempahMode(s, g, x))));
export function readRempah(mode: string): { size: SizeId; goal: number; extra: Extra } {
  const [size, goal, keys = ""] = (REMPAH_MODES.includes(mode) ? mode : REMPAH_MODES[0]).split("-");
  return { size: size as SizeId, goal: Number(goal), extra: { events: keys.includes("p"), quests: keys.includes("m"), team: keys.includes("t"), fog: keys.includes("k"), orders: keys.includes("r"), cards: keys.includes("s"), sea: keys.includes("l"), wild: keys.includes("g") } };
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

// ---------- kabut ----------

/** Petak yang tertutup di awal. Yang terbuka dulu berkumpul: di satu daratan mulai dari tengah, di kepulauan mulai dari pulau terbesar */
export function fogOf(map: RempahMap, players: number): number[] {
  const { cells } = gridOf(map.size), land = map.island.flatMap((x, c) => (x < 0 ? [] : [c])), isles = [...new Set(land.map((c) => map.island[c]))];
  const mid = new Map(isles.map((k) => { const mine = land.filter((c) => map.island[c] === k); return [k, { n: mine.length, x: mine.reduce((a, c) => a + cells[c].x, 0) / mine.length, y: mine.reduce((a, c) => a + cells[c].y, 0) / mine.length }]; }));
  const far = (c: number) => { const m = mid.get(map.island[c])!; return Math.hypot(cells[c].x - m.x, cells[c].y - m.y); };
  const open = Math.max(Math.ceil(land.length * 0.55), Math.round(players * 3.5));
  return land.sort((a, b) => mid.get(map.island[b])!.n - mid.get(map.island[a])!.n || map.island[a] - map.island[b] || far(a) - far(b)).slice(open).sort((a, b) => a - b);
}

// ---------- pesanan raja ----------

/** Pesanan yang tidak dipenuhi diganti setelah sekian putaran */
export const ORDER_LAST = 4;
/** Banyaknya barang di satu pesanan, dari dua jenis */
export const ORDER_SIZE: Record<SizeId, number> = { kecil: 5, sedang: 5, besar: 6, kerajaan: 6 };
export function makeOrder(rng: Rng, size: SizeId): Goods {
  const a = Math.floor(rng() * GOODS.length), b = (a + 1 + Math.floor(rng() * (GOODS.length - 1))) % GOODS.length, n = ORDER_SIZE[size];
  return GOODS.map((_, g) => (g === a ? Math.ceil(n / 2) : g === b ? Math.floor(n / 2) : 0));
}

// ---------- harga dan kartu ----------

export type Build = "jalur" | "kampung" | "bandar" | "kartu";
/** Urutannya sama dengan GOODS */
export const COST: Record<Build, Goods> = {
  jalur: [1, 1, 0, 0, 0],
  kampung: [1, 1, 2, 0, 0],
  bandar: [0, 0, 1, 2, 2],
  kartu: [0, 0, 1, 1, 1],
};
/** Cara dapat kartu kabar tanpa membeli, beda tiap ukuran peta */
export type Gift = "kembar" | "bandar" | "pulau" | "pelabuhan";
export const GIFTS: Record<SizeId, Gift[]> = { kecil: ["kembar"], sedang: ["bandar"], besar: ["bandar", "pulau"], kerajaan: ["bandar", "pulau", "pelabuhan"] };
export const GIFT_TEXT: Record<Gift, string> = {
  kembar: "Melempar dadu 1 dan 1, atau 6 dan 6", bandar: "Membangun bandar", pulau: "Merintis pulau baru", pelabuhan: "Membangun kampung di pelabuhan",
};
/** Isi tangan lebih dari ini kena rampas saat dadu 7 */
export const SAFE = 8;
export const COIN_PRICE = 3, COIN_MAX = 6;
export const LONG_MIN = 5, GUARD_MIN = 3;
export type CardId = "jaga" | "muson" | "panen" | "upeti" | "harta" | "mandor" | "ekspedisi" | "lumbung" | "guling" | "gembok" | "telik" | "bantuan" | "pusaka";
export type Rarity = "sering" | "jarang" | "langka";
export const RARITY: Record<Rarity, { name: string; weight: number }> = { sering: { name: "Sering", weight: 4 }, jarang: { name: "Jarang", weight: 2 }, langka: { name: "Langka", weight: 1 } };
/** sizes kosong = ada di semua ukuran */
export const CARDS: Record<CardId, { name: string; n: number; rarity: Rarity; about: string; sizes?: SizeId[]; /** Cuma ikut kalau host menyalakan kartu tambahan */ more?: true }> = {
  jaga: { name: "Kapal Jaga", n: 12, rarity: "sering", about: "Usir perompak ke petak lain dan ambil 1 barang dari pemain di sana. Punya 3 kapal jaga duluan: gelar Laksamana, 2 poin." },
  muson: { name: "Angin Muson", n: 4, rarity: "sering", about: "Selama giliran ini semua barang bisa ditukar 2 banding 1 di pasar." },
  panen: { name: "Panen Raya", n: 4, rarity: "sering", about: "Pilih satu petak yang ada kampung atau bandarmu. Petak itu panen sekarang, untuk semua yang menempel di sana." },
  upeti: { name: "Upeti", n: 2, rarity: "jarang", about: "Sebut satu barang. Tiap lawan menyerahkan sampai 2 barang itu kalau punya." },
  harta: { name: "Harta Karun", n: 2, rarity: "jarang", more: true, about: "Ambil 2 barang apa saja dari bank." },
  mandor: { name: "Mandor Jalan", n: 3, rarity: "sering", more: true, about: "Bangun 2 ruas jalur gratis di giliran ini." },
  ekspedisi: { name: "Ekspedisi", n: 1, rarity: "langka", more: true, sizes: ["besar", "kerajaan"], about: "Bangun kampung di pulau yang belum kamu tinggali, tanpa perlu jalur. Harga kampungnya tetap dibayar." },
  lumbung: { name: "Lumbung Raja", n: 1, rarity: "langka", more: true, sizes: ["kerajaan"], about: "Tiap kampung dan bandarmu mengirim 1 barang acak, paling banyak 5." },
  guling: { name: "Tukar Guling", n: 3, rarity: "sering", more: true, sizes: ["sedang"], about: "Pilih satu jenis barangmu. Semuanya berubah jadi barang lain, 1 banding 1." },
  gembok: { name: "Gudang Rahasia", n: 2, rarity: "jarang", more: true, sizes: ["sedang"], about: "Sampai giliranmu berikutnya, barangmu aman dari perompak dan tidak ada yang dibuang saat angka 7." },
  bantuan: { name: "Bantuan Desa", n: 2, rarity: "jarang", more: true, sizes: ["sedang"], about: "Tiap lawan yang poinnya lebih tinggi dari kamu memberi 1 barang acak." },
  telik: { name: "Telik Sandi", n: 1, rarity: "langka", more: true, sizes: ["sedang"], about: "Ambil 1 kartu acak dari lawan yang kartunya paling banyak." },
  pusaka: { name: "Pusaka", n: 4, rarity: "jarang", about: "1 poin rahasia. Tidak perlu dimainkan, langsung dihitung." },
};
export const total = (g: Goods) => g.reduce((a, b) => a + b, 0);
export const covers = (have: Goods, cost: Goods) => cost.every((n, i) => have[i] >= n);
/** Banyaknya kartu ini di tumpukan */
export const cardCount = (c: CardId, size: SizeId, more: boolean, decks = SIZES[size].decks) => ((CARDS[c].more && !more) || (CARDS[c].sizes && !CARDS[c].sizes!.includes(size)) ? 0 : Math.round(CARDS[c].n * decks));

// ---------- peristiwa ----------

export type HapId = "musim" | "kemarau" | "badai" | "pasar" | "gotong" | "patroli" | "saudagar" | "rezeki" | "wabah" | "hujan" | "festival" | "obral" | "putar" | "atas" | "bawah" | "wereng" | "lelah" | "pupuk" | "sengketa";
/** good hanya dipakai musim dan kemarau; selain itu -1 */
export interface Hap { id: HapId; good: number }
/** Peristiwa berlaku satu putaran penuh tiap sekian putaran, dan diumumkan satu putaran sebelumnya */
export const HAP_EVERY = 3;
export const HAPS: Record<HapId, { rarity: Rarity; name: (good: string) => string; about: (good: string) => string }> = {
  musim: { rarity: "sering", name: (g) => `Musim ${g}`, about: (g) => `Semua panen ${g} jadi dua kali lipat.` },
  kemarau: { rarity: "jarang", name: (g) => `${g[0].toUpperCase()}${g.slice(1)} gagal panen`, about: (g) => `Petak ${g} tidak menghasilkan apa-apa.` },
  badai: { rarity: "langka", name: () => "Badai", about: () => "Semua pelabuhan tutup, dan jalur laut tidak bisa dibangun." },
  pasar: { rarity: "sering", name: () => "Pasar malam", about: () => "Semua orang boleh menukar barang 2 banding 1 di pasar." },
  gotong: { rarity: "jarang", name: () => "Gotong royong", about: () => "Jalur cuma butuh 1 kayu." },
  patroli: { rarity: "langka", name: () => "Patroli laut", about: () => "Perompak pergi. Angka 7 tidak berakibat apa-apa." },
  saudagar: { rarity: "jarang", name: () => "Saudagar asing", about: () => "1 barang apa saja cukup dibeli dengan 2 koin." },
  rezeki: { rarity: "sering", name: () => "Rezeki nomplok", about: () => "Tiap pemain langsung dapat 1 barang acak." },
  wabah: { rarity: "jarang", name: () => "Hama gudang", about: () => "Yang memegang lebih dari 5 barang kehilangan 1 secara acak." },
  hujan: { rarity: "sering", name: () => "Hujan berkah", about: () => "Angka yang jarang keluar (2, 3, 11, 12) panennya dobel." },
  festival: { rarity: "langka", name: () => "Festival bandar", about: () => "Tiap bandar panen 3 barang, bukan 2." },
  obral: { rarity: "jarang", name: () => "Kabar murah", about: () => "Kartu kabar cuma butuh 1 cengkih dan 1 pala." },
  // Yang mengubah angka petak. Perubahannya menetap sampai permainan selesai
  putar: { rarity: "sering", name: () => "Tanah berputar", about: () => "Merah jadi hitam, hitam jadi merah: 6 bertukar dengan 5, dan 8 dengan 9. Menetap." },
  atas: { rarity: "jarang", name: () => "Angka besar naik", about: () => "Petak 9 sampai 12 naik satu tingkat, dan 8 turun jadi 10. Menetap." },
  bawah: { rarity: "jarang", name: () => "Angka kecil naik", about: () => "Petak 2 sampai 5 naik satu tingkat, dan 6 turun jadi 4. Menetap." },
  pupuk: { rarity: "sering", name: () => "Pupuk subsidi", about: () => "Di giliranmu, pilih 1 petakmu. Angkanya naik satu tingkat dan menetap." },
  sengketa: { rarity: "jarang", name: () => "Sengketa lahan", about: () => "Di giliranmu, pilih 1 petak lawan yang bukan petakmu. Angkanya turun satu tingkat dan menetap." },
  wereng: { rarity: "jarang", name: () => "Serangan wereng", about: () => "Petak yang titiknya 1 sampai 3 (angka 2, 3, 4, 10, 11, 12) gagal panen." },
  lelah: { rarity: "jarang", name: () => "Tanah lelah", about: () => "Petak merah (6 dan 8) gagal panen." },
};
export const HAP_IDS = Object.keys(HAPS) as HapId[];
/** Kejadian yang bisa muncul di tiap ukuran peta. Badai dan patroli baru terasa di peta berlaut */
export const HAP_POOL: Record<SizeId, HapId[]> = {
  kecil: ["musim", "kemarau", "gotong", "pasar", "rezeki", "hujan", "putar", "pupuk", "wereng"],
  sedang: ["musim", "kemarau", "gotong", "pasar", "saudagar", "hujan", "wabah", "obral", "putar", "atas", "bawah", "pupuk", "lelah"],
  besar: ["musim", "kemarau", "badai", "patroli", "saudagar", "festival", "wabah", "obral", "putar", "atas", "bawah", "pupuk", "sengketa"],
  kerajaan: HAP_IDS,
};
/** Peluang kejadian ini di ukuran peta itu, 0-1 */
export const hapChance = (id: HapId, size: SizeId) => RARITY[HAPS[id].rarity].weight / HAP_POOL[size].reduce((a, x) => a + RARITY[HAPS[x].rarity].weight, 0);
/** Peluang satu kartu dari tumpukan penuh, 0-1 */
export const cardChance = (c: CardId, size: SizeId, more: boolean) => cardCount(c, size, more) / (Object.keys(CARDS) as CardId[]).reduce((a, x) => a + cardCount(x, size, more), 0);
export const hapName = (h: Hap) => HAPS[h.id].name(GOODS[h.good]?.toLowerCase() ?? "");
export const hapAbout = (h: Hap) => HAPS[h.id].about(GOODS[h.good]?.toLowerCase() ?? "");
/** Petak ini gagal panen selama kejadiannya berlaku */
export const barren = (now: Hap | null, good: number, num: number) => (now?.id === "kemarau" && now.good === good) || (now?.id === "wereng" && chance(num) <= 3) || (now?.id === "lelah" && chance(num) === 5);
/** Angka satu tingkat lebih sering (mendekati 7) atau lebih jarang. 6 dan 8 sudah paling sering, 2 dan 12 paling jarang */
export const richer = (n: number) => (n === 6 || n === 8 ? n : n < 7 ? n + 1 : n - 1);
export const poorer = (n: number) => (n === 2 || n === 12 ? n : n < 7 ? n - 1 : n + 1);
/** Angka baru semua petak setelah kejadian yang menggeser angka */
export const shifted = (id: HapId, n: number) => (id === "putar" ? { 6: 5, 5: 6, 8: 9, 9: 8 }[n] ?? n : id === "atas" && n > 7 ? (n === 8 ? 10 : n - 1) : id === "bawah" && n > 0 && n < 7 ? (n === 6 ? 4 : n + 1) : n);
export const costOf = (what: Build, now: Hap | null): Goods => (what === "jalur" && now?.id === "gotong" ? [1, 0, 0, 0, 0] : what === "kartu" && now?.id === "obral" ? [0, 0, 0, 1, 1] : COST[what]);
export const coinPrice = (now: Hap | null) => (now?.id === "saudagar" ? 2 : COIN_PRICE);

// ---------- misi rahasia ----------

export type QuestId = "pelabuhan" | "jalur" | "bandar" | "pasar" | "angka" | "kabar" | "gudang" | "rampas" | "pulau";
export const QUEST_POINTS = 2;
/** n: targetnya di tiap ukuran, urut kecil sampai kerajaan. 0 = tidak dibagikan di ukuran itu */
export const QUESTS: Record<QuestId, { name: string; n: [number, number, number, number]; about: (n: number) => string }> = {
  pelabuhan: { name: "Syahbandar", n: [3, 3, 3, 4], about: (n) => `Punya kampung atau bandar di ${n} pelabuhan berbeda.` },
  jalur: { name: "Pembuka Jalan", n: [6, 8, 10, 14], about: (n) => `Membangun ${n} ruas jalur.` },
  bandar: { name: "Juragan Bandar", n: [0, 2, 3, 4], about: (n) => `Punya ${n} bandar.` },
  pasar: { name: "Langganan Pasar", n: [3, 4, 6, 9], about: (n) => `Menukar barang di pasar ${n} kali.` },
  angka: { name: "Segala Musim", n: [7, 8, 8, 9], about: (n) => `Kampung dan bandarmu menempel di ${n} angka dadu yang berbeda.` },
  kabar: { name: "Pengumpul Kabar", n: [3, 4, 5, 6], about: (n) => `Membeli ${n} kartu kabar.` },
  gudang: { name: "Gudang Penuh", n: [11, 12, 14, 17], about: (n) => `Memegang ${n} barang sekaligus. Awas angka 7.` },
  rampas: { name: "Penguasa Laut", n: [3, 4, 5, 7], about: (n) => `Merampas ${n} barang dari lawan, lewat perompak atau kartu Upeti.` },
  pulau: { name: "Penjelajah", n: [0, 0, 2, 3], about: (n) => `Punya kampung di ${n} pulau berbeda.` },
};
export const questGoal = (id: QuestId, size: SizeId) => QUESTS[id].n[SIZE_IDS.indexOf(size)];
export const questsOf = (size: SizeId) => (Object.keys(QUESTS) as QuestId[]).filter((id) => questGoal(id, size) > 0);
