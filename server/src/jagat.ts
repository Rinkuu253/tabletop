// Jagat Rempah: Jalur Rempah ditambah jurusan kampung (tambang, bengkel, benteng), satu jagoan tiap pemain,
// dan monster. Dagang, jalur, perompak, dan panennya tetap dari Rempah.
import { need, RuleError, say, type Rng } from "./game.js";
import { BRACE, LAIRS, CLOSED_ROUNDS, DEEPEN, DEPOSIT, DIG, METAL_RATE, METAL_VALUE, MINE_NUMBERS, ORE_PRICE, RECRUIT, WAKE, BREAK_IRON, BREAK_PLAIN, BAZAAR_EVERY, bazaarPrice, BEASTS, BRUTE_ROUND, CASH, DRAGON_PER, DRAGON_ROUND, EMAS, fameOf, GEAR, GEAR_IDS, HERO_HP, HERO_MOVE, JAGAT_KERATON, JAGAT_PURSE, JOB_IDS, JOBS, LEVELS_XP, levelOf, METAL_MAX, MINES, NOBLE_MAX, NOBLE_PRICE, ORDERS_MAX, ORDERS_OPEN, ORDERS_POINTS, PERAK, SPAWN_EVERY, SPAWN_FIRST, WARE_DROP, WARE_MAX, WARES, type Beast, type Gear, type Job, type JagatSize, type Metals } from "./jagat-data.js";
import type { GameEvent, JagatView, RempahView } from "./protocol.js";
import { seaEdge, stormy } from "./rempah-laut.js";
import { list, Rempah, type Harvest } from "./rempah.js";
import { chance, covers, goodName, GOODS, gridOf, hasSea, makeMap, METALS, ORE, total, type Build, type Extra, type Goods, type RempahMap } from "./rempah-map.js";

interface Hero { at: number; hp: number; xp: number; weapon: number; armor: number; potion: number; /** Gugur: harus merekrut jagoan baru */ out: boolean }
interface Monster { id: number; kind: Beast; at: number; hp: number; max: number; /** Arah hantamannya putaran ini, 0-5 */ dir: number }
interface Mine { c: number; metal: number; left: number; level: number; /** Pemain yang sudah buka galian, dan yang sudah bayar tingkat sekarang */ digs: number[]; paid: number[]; /** Putaran waktu habis, -1 = masih buka */ closed: number; warned: boolean }
interface Kit { metals: Metals; wares: number[]; noble: number; orders: number; hunted: number; /** Poin dari monster besar */ trophy: number; hero: Hero | null }

const extraOf = (size: JagatSize): Extra => [...(hasSea(size) ? (["ikan", "hanyut", "arus", "topan", "gurita"] as Extra) : []), "keraton"];
type Player = Rempah["players"][number];
const wrap = (xs: number[]) => xs as Goods;
/** Monster cuma merampas dari yang memegang lebih dari sekian */
const ROB_FROM = 6;
/** Jarak antar petak cuma bergantung pada kisinya, jadi dihitung sekali */
const DIST = new Map<number, number[]>();
const NONE: Metals = METALS.map(() => 0);

/** Peta Jalur Rempah dengan sebagian petak jadi tambang: diambil merata dari tiap barang, tidak bersebelahan, dan angkanya bukan yang paling jarang */
export function mineMap(rng: Rng, size: JagatSize): RempahMap {
  const map = makeMap(rng, size), { cells } = gridOf(size), good = [...map.good];
  let turn = Math.floor(rng() * GOODS.length);
  MINES[size].forEach((count, metal) => {
    for (let k = 0; k < count; k++) {
      const from = turn++ % GOODS.length;
      const fits = good.flatMap((g, c) => (g === from && map.num[c] > 2 && map.num[c] < 12 && cells[c].near.every((d) => good[d] < ORE) ? [c] : []));
      const pool = fits.length ? fits : good.flatMap((g, c) => (g >= 0 && g < ORE ? [c] : []));
      good[pool[Math.floor(rng() * pool.length)]] = ORE + metal;
    }
  });
  // Angka tambang sesuai mahalnya logam: ditukar dengan petak barang supaya sebaran angkanya tetap
  const num = [...map.num], red = (n: number) => n === 6 || n === 8, clash = (c: number) => red(num[c]) && cells[c].near.some((d) => red(num[d]));
  good.forEach((g, c) => {
    if (g < ORE || MINE_NUMBERS[g - ORE].includes(num[c])) return;
    const swaps = good.flatMap((x, d) => (x >= 0 && x < ORE && MINE_NUMBERS[g - ORE].includes(num[d]) ? [d] : []));
    const d = swaps.find((d) => { [num[c], num[d]] = [num[d], num[c]]; const ok = !clash(c) && !clash(d); [num[c], num[d]] = [num[d], num[c]]; return ok; });
    if (d !== undefined) [num[c], num[d]] = [num[d], num[c]];
    else num[c] = MINE_NUMBERS[g - ORE].find((n) => !red(n) || cells[c].near.every((e) => !red(num[e]))) ?? MINE_NUMBERS[g - ORE][0];
  });
  return { ...map, good, num };
}

export class Jagat extends Rempah {
  /** Permainannya panjang: mejanya boleh dijeda dan disimpan 3 hari, seperti Garis Depan */
  readonly keepMs = 3 * 24 * 60 * 60_000;
  protected kits: Kit[];
  protected monsters: Monster[] = [];
  private nextId = 1;
  private dragon = false;
  /** Harga jual tiap barang jualan */
  protected wares = WARES.map((w) => w.price);
  /** Dua pesanan saudagar: nomor barang jualan yang diminta */
  protected asks: number[][] = [];
  private walked = false;
  /** Jembatan yang sudah diperkuat besi */
  protected iron = new Set<number>();
  private fought = false;
  private forged = 0;
  protected mines: Mine[];
  protected lairs: number[];
  /** Tambang runtuh yang menunggu muncul lagi di tempat lain */
  protected pending: { metal: number; c: number; round: number }[] = [];

  constructor(ids: string[], goal: number, first: number, rng: Rng, size: JagatSize = "jagat") {
    super(ids, goal, first, rng, size, extraOf(size), mineMap(rng, size));
    this.kits = ids.map(() => ({ metals: METALS.map(() => 0), wares: WARES.map(() => 0), noble: 0, orders: 0, hunted: 0, trophy: 0, hero: null }));
    this.mines = this.survey();
    this.lairs = this.dens();
  }

  /** Sarang dipilih berjauhan, satu di tiap pulau dulu; yang pertama di pulau terbesar, tempat naga */
  private dens() {
    const { cells } = this.grid, size = (k: number) => this.map.island.filter((x) => x === k).length;
    const isles = [...new Set(this.map.island.filter((x) => x >= 0))].sort((a, b) => size(b) - size(a));
    const spots = this.map.good.flatMap((g, c) => (g >= 0 && g < ORE ? [c] : [])), out: number[] = [];
    const gap = (c: number) => (out.length ? Math.min(...out.map((d) => Math.hypot(cells[c].x - cells[d].x, cells[c].y - cells[d].y))) : 0);
    for (let i = 0; i < LAIRS; i++) {
      const home = isles[i % isles.length], pool = spots.filter((c) => this.map.island[c] === home && !out.includes(c));
      // Di pulau pertama diambil yang paling di tengah, berikutnya yang paling jauh dari sarang lain
      const mid = (c: number) => cells[c].near.filter((d) => this.map.island[d] === home).length;
      const best = pool.sort((a, b) => (out.length ? gap(b) - gap(a) : mid(b) - mid(a)) || this.rng() - 0.5)[0];
      if (best !== undefined) out.push(best);
    }
    return out;
  }

  private survey(): Mine[] { return this.map.good.flatMap((g, c) => (g >= ORE ? [this.fresh(c, g - ORE)] : [])); }
  private fresh(c: number, metal: number): Mine { return { c, metal, left: DEPOSIT[metal], level: 1, digs: [], paid: [], closed: -1, warned: false }; }

  // ---------- bangunan ----------

  private jobs(p: number, job?: Job) { return [...this.towns].filter(([, t]) => t.p === p && (job ? t.job === job : t.job)).map(([v]) => v); }
  protected count(p: number, big: boolean) { let n = 0; for (const t of this.towns.values()) if (t.p === p && t.big === big && !t.job) n++; return n; }
  protected bigSpots(p: number) { return super.bigSpots(p).filter((v) => !this.towns.get(v)!.job); }
  private jobSpots(p: number, job: Job) {
    return this.jobs(p, job).length >= JOBS[job].max ? [] : [...this.towns].flatMap(([v, t]) => (t.p === p && !t.big && !t.job ? [v] : []));
  }
  protected palaceSpots(p: number) {
    const mine = [...this.towns].filter(([, t]) => t.p === p);
    return mine.filter(([, t]) => t.top).length >= 2 || !this.stocked(p, JAGAT_KERATON.metal) ? [] : mine.flatMap(([v, t]) => (t.big && !t.top ? [v] : []));
  }
  protected cost(what: Build) { return what === "keraton" ? JAGAT_KERATON.cost : super.cost(what); }
  protected get purse() { return JAGAT_PURSE; }
  protected get thinking() { return { steps: 400, depth: 30 }; }
  /** Petak di sekeliling benteng */
  private warded(c: number) { return this.grid.cells[c].verts.some((v) => this.towns.get(v)?.job === "benteng"); }
  private beast(c: number) { return this.monsters.find((m) => m.at === c); }
  private mineAt(c: number) { return this.mines.find((m) => m.c === c); }
  /** p punya bangunan di sekeliling petak c */
  private lives(p: number, c: number) { return this.grid.cells[c].verts.some((v) => this.towns.get(v)?.p === p); }
  /** Boleh mengambil hasil tambang ini sekarang */
  private works(p: number, m: Mine) { return m.closed < 0 && m.left > 0 && m.digs.includes(p) && (m.level < 2 || m.paid.includes(p)) && this.lives(p, m.c); }
  protected crop(tile: number) {
    if (this.beast(tile)) return 0;
    const m = this.mineAt(tile);
    if (!m) return super.crop(tile);
    return m.closed < 0 && super.crop(tile) ? 1 : 0;
  }
  /** Tambang selalu memberi 1 tiap pemain yang punya galian, bergiliran dari yang sedang jalan, sampai isinya habis */
  protected reap(tile: number, got: Harvest[], only?: number) {
    const m = this.mineAt(tile);
    if (!m) return super.reap(tile, got, only);
    if (!this.crop(tile)) return;
    for (let k = 0; k < this.players.length && m.left > 0; k++) {
      const p = (this.cur + k) % this.players.length;
      if ((only !== undefined && p !== only) || !this.works(p, m)) continue;
      m.left--; this.mine(p, m.metal, 1); this.players[p].got++;
      got.push({ p: this.players[p].id, good: ORE + m.metal, n: 1, tile });
    }
  }
  farms(p: number) { return super.farms(p).filter((c) => { const m = this.mineAt(c); return !m || this.works(p, m); }); }
  townSpots(p: number) {
    const all = super.townSpots(p);
    if (!this.setup) return all;
    // Kampung awal tidak boleh menempel ke tambang perak atau emas, atau ke sarang monster dan sekelilingnya
    const fair = all.filter((v) => !this.grid.verts[v].cells.some((c) => this.map.good[c] >= ORE + PERAK || this.lairs.some((d) => this.near(c, d))));
    return fair.length ? fair : all;
  }
  private label(m: { metal: number }) { return METALS[m.metal].toLowerCase(); }
  /** Setelah tiap perintah: peringatkan yang hampir habis, dan tutup yang habis */
  private settleMines(ev: GameEvent[]) {
    for (const m of [...this.mines]) {
      if (m.closed >= 0) continue;
      if (!m.left) {
        if (m.level >= 3) this.collapse(m, ev);
        else { m.closed = this.round; ev.push(say(`Tambang ${this.label(m)} habis. Pemilik galian bisa menggali lebih dalam selama ${CLOSED_ROUNDS} putaran`)); }
      } else if (m.left === 1 && !m.warned) { m.warned = true; ev.push(say(`Tambang ${this.label(m)} tinggal 1 lagi`)); }
    }
  }
  /** Jadi petak rempah biasa dengan angka yang sama; rempahnya yang paling sedikit di peta */
  private collapse(m: Mine, ev: GameEvent[]) {
    const n = GOODS.map((_, g) => this.map.good.filter((x) => x === g).length), good = n.indexOf(Math.min(...n));
    this.map.good[m.c] = good;
    this.mines = this.mines.filter((x) => x !== m);
    this.pending.push({ metal: m.metal, c: m.c, round: this.round });
    ev.push(say(`Tambang ${this.label(m)} runtuh, petaknya jadi ${GOODS[good].toLowerCase()}`));
  }
  private reopen(ev: GameEvent[]) {
    for (const x of [...this.pending]) {
      if (this.round <= x.round) continue;
      const free = this.map.good.flatMap((g, c) => (g >= 0 && g < ORE && c !== x.c && c !== this.pirate && this.map.num[c] && !this.beast(c) && this.grid.cells[c].verts.every((v) => !this.towns.has(v)) ? [c] : []));
      const apart = free.filter((c) => this.grid.cells[c].near.every((d) => this.map.good[d] < ORE));
      let pool = apart.length ? apart : free;
      // Tidak ada petak kosong: tambang lama dibuka lagi setelah 3 putaran
      if (!pool.length) pool = this.round >= x.round + 3 && this.map.good[x.c] < ORE ? [x.c] : [];
      if (!pool.length) continue;
      const fit = pool.filter((c) => MINE_NUMBERS[x.metal].includes(this.map.num[c])), list = fit.length ? fit : pool, c = list[Math.floor(this.rng() * list.length)];
      if (!fit.length) this.map.num[c] = MINE_NUMBERS[x.metal][Math.floor(this.rng() * 4)];
      this.map.good[c] = ORE + x.metal;
      this.mines.push(this.fresh(c, x.metal));
      this.pending.splice(this.pending.indexOf(x), 1);
      ev.push(say(`Tambang ${this.label(x)} baru ditemukan di angka ${this.map.num[c]}`));
    }
  }
  private digSpots(p: number) { return this.mines.filter((m) => m.closed < 0 && !m.digs.includes(p) && this.lives(p, m.c)).map((m) => m.c); }
  /** Tambang yang bisa p gali lebih dalam (atau ikut), dengan tingkat yang dituju */
  private deepSpots(p: number) {
    return this.mines.flatMap((m) => {
      if (!m.digs.includes(p)) return [];
      const to = m.closed >= 0 && m.level < 3 ? m.level + 1 : m.closed < 0 && m.level >= 2 && !m.paid.includes(p) ? m.level : 0;
      return to ? [{ m, to, ...DEEPEN[to - 2] }] : [];
    });
  }
  private stocked(p: number, metal: Metals) { return metal.every((n, i) => this.kits[p].metals[i] >= n); }
  private mine(p: number, metal: number, n: number) { const m = this.kits[p].metals; m[metal] = Math.max(0, Math.min(METAL_MAX, m[metal] + n)); }
  protected stock(p: number, good: number, n: number) {
    if (good < ORE) return super.stock(p, good, n);
    if (!this.setup) this.mine(p, good - ORE, n);
  }
  /** Perompak dan Bantuan Desa juga bisa membawa logam */
  protected take(from: Player, to: Player, stolen = true) {
    const a = this.players.indexOf(from), b = this.players.indexOf(to), metals = this.kits[a].metals.flatMap((n, i) => Array<number>(n).fill(i));
    if (this.rng() * (total(from.goods) + metals.length) >= metals.length) return super.take(from, to, stolen);
    const m = metals[Math.floor(this.rng() * metals.length)];
    this.mine(a, m, -1); this.mine(b, m, 1);
    if (stolen) to.stolen++;
  }
  protected bundle(x: unknown): x is Goods { return Array.isArray(x) && (x.length === ORE || x.length === ORE + METALS.length) && x.every((n) => Number.isInteger(n) && n >= 0 && n <= 999); }
  protected holds(p: number, g: Goods) { return g.every((n, i) => n <= (i < ORE ? this.players[p].goods[i] : this.kits[p].metals[i - ORE])); }
  protected hand(from: number, to: number, g: Goods) {
    g.forEach((n, i) => { if (i < ORE) { this.players[from].goods[i] -= n; this.players[to].goods[i] += n; } else { this.mine(from, i - ORE, -n); this.mine(to, i - ORE, n); } });
  }
  protected listed(g: Goods) { return g.flatMap((n, i) => (n ? [`${n} ${goodName(i).toLowerCase()}`] : [])).join(" + "); }
  protected botTrade(p: number): object {
    const t = this.trade!;
    if (p === this.cur || t.give.length === ORE) return super.botTrade(p);
    const worth = (g: Goods) => g.reduce((a, n, i) => a + n * (i < ORE ? 1 : METAL_VALUE[i - ORE]), 0);
    const ok = this.holds(p, t.get) && this.shown(this.cur) < this.goal - 2 && worth(t.give) > worth(t.get);
    return { t: ok ? "accept" : "decline" };
  }
  open(p: number) {
    const k = this.kits?.[p];
    return super.open(p) + (k ? k.orders * ORDERS_POINTS + k.noble + k.trophy + (k.hero ? fameOf(k.hero.xp) : 0) : 0);
  }

  // ---------- jagoan ----------

  private maxHp(h: Hero) { return HERO_HP + Number(levelOf(h.xp) >= 2) + h.armor * 2; }
  private power(h: Hero) { return 1 + Number(levelOf(h.xp) >= 3) + h.weapon; }
  private stride(h: Hero) { return HERO_MOVE + Number(levelOf(h.xp) >= 4); }
  private dist(a: number, b: number) {
    const { cells } = this.grid;
    let row = DIST.get(a);
    if (!row) {
      row = cells.map(() => 99);
      row[a] = 0;
      const queue = [a];
      for (const c of queue) for (const d of cells[c].near) if (row[d] === 99) { row[d] = row[c] + 1; queue.push(d); }
      DIST.set(a, row);
    }
    return row[b];
  }
  /** Jagoan cuma menginjak darat: jalan petak demi petak, atau menyeberang lewat jembatannya sendiri ke pulau di ujungnya */
  private walk(p: number) {
    const h = this.kits[p].hero!, { cells } = this.grid;
    let ring = [h.at];
    const seen = new Set(ring);
    for (let d = 0; d < this.stride(h); d++) ring = ring.flatMap((c) => cells[c].near.filter((x) => this.map.island[x] >= 0 && !seen.has(x) && seen.add(x)));
    for (const c of this.across(p, h.at)) seen.add(c);
    return [...seen].filter((c) => c !== h.at);
  }
  /** Petak darat yang tersambung dengan c lewat rangkaian jembatan p */
  private across(p: number, c: number) {
    const { cells, edges } = this.grid, mine = [...this.routes].flatMap(([e, q]) => (q === p && seaEdge(this.map, e) ? [edges[e]] : []));
    const spans = new Set(cells[c].verts);
    const used = new Set<object>();
    // Rangkaian dimulai dari jembatan yang ujungnya di petak ini
    for (let grew = true; grew;) {
      grew = false;
      for (const e of mine) if (!used.has(e) && (spans.has(e.a) || spans.has(e.b))) { used.add(e); spans.add(e.a).add(e.b); grew = true; }
    }
    if (!used.size) return [];
    const ends = new Set(mine.filter((e) => used.has(e)).flatMap((e) => [e.a, e.b]));
    return this.map.island.flatMap((x, d) => (x >= 0 && d !== c && cells[d].verts.some((v) => ends.has(v)) ? [d] : []));
  }
  private near(a: number, b: number) { return a === b || this.grid.cells[a].near.includes(b); }
  private targets(p: number) { const h = this.kits[p].hero; return h && !h.out ? this.monsters.filter((m) => this.near(h.at, m.at)) : []; }
  /** Petak darat di sekeliling bangunan p */
  private home(p: number) { return [...new Set([...this.towns].flatMap(([v, t]) => (t.p === p ? this.grid.verts[v].cells.filter((c) => this.map.island[c] >= 0) : [])))]; }
  protected inReach(p: number) {
    const h = this.kits[p].hero, at = this.ocean?.kraken?.at;
    return super.inReach(p) || (at !== undefined && !!h && !h.out && this.near(h.at, at));
  }

  /** Petak di sebelah c ke arah d (0 = kanan, lalu tiap 60 derajat) */
  private nb(c: number, d: number) {
    const { cells } = this.grid, a = cells[c];
    return a.near.find((n) => (Math.round(Math.atan2(cells[n].y - a.y, cells[n].x - a.x) / (Math.PI / 3)) + 6) % 6 === d % 6);
  }
  private area(m: Monster, dir = m.dir): number[] {
    const shape = BEASTS[m.kind].area;
    if (shape === "garis") { const a = this.nb(m.at, dir), b = a === undefined ? undefined : this.nb(a, dir); return [a, b].filter((c): c is number => c !== undefined); }
    return (shape === "satu" ? [0] : [0, 2, 4]).map((k) => this.nb(m.at, dir + k)).filter((c): c is number => c !== undefined);
  }
  /** Arah yang mengenai paling banyak daratan; naga selalu menyerong */
  private aim(m: Monster) {
    const dirs = m.kind === "naga" ? [1, 2, 4, 5] : [0, 1, 2, 3, 4, 5], land = (d: number) => this.area(m, d).filter((c) => this.map.island[c] >= 0).length;
    const most = Math.max(...dirs.map(land)), best = dirs.filter((d) => land(d) === most);
    m.dir = best[Math.floor(this.rng() * best.length)];
  }
  private wound(p: number, n: number, ev: GameEvent[]) {
    const h = this.kits[p].hero!, who = this.players[p].id;
    h.hp = Math.max(0, h.hp - n);
    if (h.hp) return ev.push(say(`Nyawa jagoan {p} tinggal ${h.hp}`, who));
    Object.assign(h, { out: true, xp: 0, weapon: 0, armor: 0, potion: 0 });
    ev.push(say("Jagoan {p} gugur. Levelnya hilang, rekrut yang baru untuk lanjut", who));
  }
  /** Satu barang atau logam acak hilang */
  private loot(p: number) {
    const me = this.players[p], m = this.kits[p].metals, pool = [...me.goods, ...m].flatMap((n, i) => Array<number>(n).fill(i));
    if (me.safe || !pool.length) return false;
    const i = pool[Math.floor(this.rng() * pool.length)];
    if (i < ORE) me.goods[i]--; else this.mine(p, i - ORE, -1);
    return true;
  }
  /** Yang sedang terancam: petak tiap monster, dan sekeliling gurita */
  private threats() {
    const out = this.monsters.map((m) => ({ name: BEASTS[m.kind].name, atk: BEASTS[m.kind].atk, tiles: this.area(m), heroes: [...this.area(m), m.at] }));
    const k = this.ocean?.kraken;
    if (k) out.push({ name: "Gurita", atk: 2, tiles: this.grid.cells[k.at].near, heroes: this.grid.cells[k.at].near });
    return out;
  }
  /** Awal putaran: semua yang ada di area hantaman kena. Jagoan terluka, dan pemilik bangunan di situ kehilangan 1 barang */
  private rampage(ev: GameEvent[]) {
    const robbed = new Set<number>();
    for (const t of this.threats()) {
      this.kits.forEach((k, p) => { if (k.hero && !k.hero.out && t.heroes.includes(k.hero.at)) { ev.push(say(`${t.name} menghantam jagoan {p}`, this.players[p].id)); this.wound(p, t.atk, ev); this.lagMs += 500; } });
      // Cuma yang besar yang merusak kampung, paling banyak 1 barang tiap pemain tiap putaran, dan yang barangnya sedikit dibiarkan
      if (t.atk < 2) continue;
      this.players.forEach((q, p) => { if (!robbed.has(p) && total(q.goods) + total(this.kits[p].metals) > ROB_FROM && t.tiles.some((c) => !this.warded(c) && this.map.island[c] >= 0 && this.lives(p, c)) && this.loot(p)) { robbed.add(p); ev.push(say(`${t.name} mengobrak-abrik kampung {p}, 1 barang hilang`, q.id)); } });
    }
  }

  private hurt(m: Monster, n: number, p: number, ev: GameEvent[]) {
    const who = this.players[p].id, k = this.kits[p], kind = BEASTS[m.kind];
    m.hp = Math.max(0, m.hp - n);
    if (m.hp) return false;
    this.monsters = this.monsters.filter((x) => x !== m);
    k.hunted++; k.trophy += kind.points;
    kind.metal.forEach((n, i) => this.mine(p, i, n));
    const metals = kind.metal.flatMap((n, i) => (n ? [`${n} ${METALS[i].toLowerCase()}`] : [])).join(" + ");
    const got = wrap(GOODS.map(() => 0));
    for (let i = 0; i < kind.loot; i++) got[Math.floor(this.rng() * GOODS.length)]++;
    this.give(this.players[p], got);
    ev.push({ t: "yield", got: got.flatMap((x, good) => (x ? [{ p: who, good, n: x, tile: m.at }] : [])), dry: [] });
    ev.push(say(`{p} menumbangkan ${kind.name}: ${list(got)}${metals ? ` + ${metals}` : ""}${kind.points ? `, ${kind.points} poin` : ""}`, who));
    if (k.hero) {
      const was = levelOf(k.hero.xp);
      k.hero.xp += kind.xp;
      if (levelOf(k.hero.xp) > was) { k.hero.hp = this.maxHp(k.hero); ev.push(say(`Jagoan {p} naik ke level ${levelOf(k.hero.xp)}`, who)); }
    }
    this.lagMs = 900;
    return true;
  }
  private strike(p: number, m: Monster, ev: GameEvent[]) {
    const h = this.kits[p].hero!, who = this.players[p].id, kind = BEASTS[m.kind], die = 1 + Math.floor(this.rng() * 6), hit = this.power(h) + Number(die >= 5);
    this.fought = true;
    ev.push(say(`{p} menyerang ${kind.name}, kena ${Math.min(hit, m.hp)}${die >= 5 ? " (telak!)" : ""}`, who));
    this.lagMs = 900;
    if (this.hurt(m, hit, p, ev)) return;
    ev.push(say(`${kind.name} membalas`, who));
    this.wound(p, kind.atk, ev);
  }

  // ---------- monster ----------

  /** Monster keluar dari sarang yang kosong; naga dari sarang terbesar. `by` = dibangunkan galian di petak itu */
  private spawn(kind: Beast, ev: GameEvent[], by?: number) {
    const taken = new Set([...this.monsters.map((m) => m.at), ...this.kits.flatMap((k) => (k.hero && !k.hero.out ? [k.hero.at] : [])), this.pirate]);
    const free = (c: number) => this.map.island[c] >= 0 && !taken.has(c) && !this.warded(c) && !!this.map.num[c];
    const pool = by !== undefined ? this.grid.cells[by].near.filter(free) : kind === "naga" && free(this.lairs[0]) ? [this.lairs[0]] : this.lairs.filter(free);
    if (!pool.length) return false;
    const at = pool[Math.floor(this.rng() * pool.length)], hp = BEASTS[kind].hp + (kind === "naga" ? DRAGON_PER * this.players.length : 0);
    const m = { id: this.nextId++, kind, at, hp, max: hp, dir: 0 };
    this.aim(m); this.monsters.push(m);
    ev.push(say(`${BEASTS[kind].name} ${by === undefined ? "keluar dari sarang" : "terbangun"} di ${goodName(this.map.good[at]).toLowerCase()} ${this.map.num[at]}`));
    return true;
  }
  /** Naga merayap satu petak ke bangunan pemimpin */
  private crawl() {
    const m = this.monsters.find((x) => x.kind === "naga");
    if (!m) return;
    const lead = this.players.map((_, p) => p).sort((a, b) => this.open(b) - this.open(a))[0], aims = this.home(lead);
    if (!aims.length || aims.includes(m.at)) return;
    const d = (c: number) => Math.min(...aims.map((a) => this.dist(c, a)));
    const next = this.grid.cells[m.at].near.filter((c) => this.map.island[c] >= 0 && !this.beast(c) && !this.warded(c)).sort((a, b) => d(a) - d(b))[0];
    if (next !== undefined && d(next) < d(m.at)) m.at = next;
  }
  private get bazaar() { return this.round > 0 && this.round % BAZAAR_EVERY === 0; }
  private priceOf(w: number) { return bazaarPrice(this.wares[w], !!WARES[w].jewel, this.bazaar); }
  private newAsk() { const a = Math.floor(this.rng() * WARES.length); return [a, (a + 1 + Math.floor(this.rng() * (WARES.length - 1))) % WARES.length].sort(); }

  /** Jembatan yang tertutup badai sekarang */
  private battered() {
    if (!this.ocean || this.ocean.storm < 0) return [];
    const storm = stormy(this.map, this.ocean);
    return [...this.routes.keys()].filter((e) => seaEdge(this.map, e) && this.grid.edges[e].cells.some((c) => storm.includes(c)));
  }
  /** Ombak diundi sebelum badainya bergeser, jadi yang terancam sudah kelihatan sepanjang putaran */
  private surf(ev: GameEvent[]) {
    let broke = false;
    for (const e of this.battered()) {
      if (this.rng() >= (this.iron.has(e) ? BREAK_IRON : BREAK_PLAIN)) continue;
      const owner = this.players[this.routes.get(e)!].id;
      this.routes.delete(e); this.iron.delete(e); broke = true;
      ev.push(say("Ombak menghanyutkan satu jembatan {p}", owner));
      this.lagMs += 700;
    }
    if (broke) this.crown(ev);
  }
  private bracing(p: number) { return [...this.routes].flatMap(([e, q]) => (q === p && !this.iron.has(e) && seaEdge(this.map, e) ? [e] : [])); }

  protected dawn(ev: GameEvent[]) {
    if (this.round > 1) { this.surf(ev); this.rampage(ev); }
    super.dawn(ev);
    if (this.round === 1) this.kits.forEach((k, p) => { k.hero = { at: this.home(p).at(-1)!, hp: HERO_HP, xp: 0, weapon: 0, armor: 0, potion: 0, out: false }; });
    while (this.asks.length < ORDERS_OPEN) this.asks.push(this.newAsk());
    this.wares = this.wares.map((n, i) => Math.min(WARES[i].price, n + 1));
    if (this.bazaar) ev.push(say("Bazaar dibuka! Perhiasan laku dua kali lipat, barang lain satu setengah"));
    else if ((this.round + 1) % BAZAAR_EVERY === 0) ev.push(say("Putaran depan bazaar, siapkan jualanmu"));
    for (const m of [...this.mines]) if (m.closed >= 0 && this.round - m.closed >= CLOSED_ROUNDS) this.collapse(m, ev);
    this.reopen(ev);
    this.crawl();
    for (const m of this.monsters) this.aim(m);
    if (this.round < SPAWN_FIRST) return;
    if (!this.dragon && this.round >= DRAGON_ROUND && this.spawn("naga", ev)) this.dragon = true;
    if ((this.round - SPAWN_FIRST) % SPAWN_EVERY) return;
    const most = Math.min(LAIRS, Math.max(3, this.players.length));
    if (this.monsters.filter((m) => m.kind !== "naga").length < most) this.spawn(this.round >= BRUTE_ROUND && this.rng() < 0.5 ? "gendruwo" : "babi", ev);
  }

  protected endTurn(ev: GameEvent[]) {
    const p = this.cur;
    // Benteng memanah yang ada di sebelahnya, di akhir giliran pemiliknya
    for (const m of [...this.monsters]) if (this.jobs(p, "benteng").some((v) => this.grid.verts[v].cells.some((c) => this.near(c, m.at)))) { ev.push(say(`Benteng {p} memanah ${BEASTS[m.kind].name}`, this.players[p].id)); this.hurt(m, 1, p, ev); }
    const h = this.kits[p].hero;
    this.walked = false; this.fought = false; this.forged = 0;
    const out = super.endTurn(ev), next = this.kits[this.cur].hero;
    // Cuma pulih di rumah sendiri, 1 tiap giliran; di luar itu butuh ramuan
    if (next && !next.out && this.home(this.cur).includes(next.at)) next.hp = Math.min(this.maxHp(next), next.hp + 1);
    return out;
  }

  // ---------- perintah ----------

  private pays(p: number, cost: Goods, metal: Metals) { return covers(this.players[p].goods, cost) && this.stocked(p, metal); }
  private charge(p: number, cost: Goods, metal: Metals, what: string) {
    need(this.pays(p, cost, metal), `Kurang bahan untuk ${what.toLowerCase()}`);
    this.pay(this.players[p], cost); metal.forEach((n, i) => this.mine(p, i, -n));
  }
  protected buy(p: Player, what: Build, price = this.cost(what)) {
    const i = this.players.indexOf(p);
    if (what !== "keraton") return super.buy(p, what, price);
    need(this.stocked(i, JAGAT_KERATON.metal), "Keraton butuh 1 besi dan 1 emas");
    super.buy(p, what, price);
    JAGAT_KERATON.metal.forEach((n, m) => this.mine(i, m, -n));
  }
  private get workshops() { return this.jobs(this.cur, "bengkel").length; }
  private canForge() { return this.forged < this.workshops; }

  protected play(id: string, m: any): GameEvent[] {
    if (m?.t === "offer" && Array.isArray(m.give) && Array.isArray(m.get) && [...m.give.slice(ORE), ...m.get.slice(ORE)].every((n) => n === 0)) m = { ...m, give: m.give.slice(0, ORE), get: m.get.slice(0, ORE) };
    const ev = this.command(id, m);
    this.settleMines(ev);
    return ev;
  }
  private command(id: string, m: any): GameEvent[] {
    const t = m?.t;
    if ((t === "bank" && (m.give >= ORE || m.get >= ORE)) || (t === "coin" && m.get >= ORE)) return this.barter(id, m);
    if (!["job", "walk", "strike", "drink", "forge", "craft", "vend", "deliver", "cash", "noble", "brace", "dig", "deepen", "recruit"].includes(t)) return super.play(id, m);
    const p = this.at(id), me = this.players[p], k = this.kits[p], ev: GameEvent[] = [];
    need(me, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Permainan sudah selesai");
    need(p === this.cur && this.phase === "main", "Lakukan di giliranmu, setelah lempar dadu");
    this.lagMs = 0;
    const h = k.hero!;
    switch (t) {
      case "job": {
        need(JOB_IDS.includes(m.job) && this.jobSpots(p, m.job as Job).includes(m.v), "Pilih kampungmu yang belum punya jurusan");
        const job = JOBS[m.job as Job];
        this.charge(p, job.cost, job.metal, job.name);
        this.towns.set(m.v, { p, big: false, job: m.job });
        ev.push(say(`{p} membangun ${job.name.toLowerCase()}`, id));
        break;
      }
      case "dig": {
        need(this.digSpots(p).includes(m.tile), "Galian cuma di tambang sebelah kampungmu");
        this.charge(p, DIG, NONE, "Galian");
        const mine = this.mineAt(m.tile)!;
        mine.digs.push(p);
        ev.push(say(`{p} membuka galian ${this.label(mine)}`, id));
        break;
      }
      case "deepen": {
        const spot = this.deepSpots(p).find((x) => x.m.c === m.tile);
        need(spot, "Tambang itu tidak bisa digali lebih dalam");
        need(me.coins >= spot.coins, `Butuh ${spot.coins} koin`);
        this.charge(p, spot.cost, NONE, "Upah pekerja");
        me.coins -= spot.coins;
        const mine = spot.m;
        if (mine.closed >= 0) {
          Object.assign(mine, { level: spot.to, left: Math.ceil(DEPOSIT[mine.metal] / 2), closed: -1, paid: [p], warned: false });
          ev.push(say(`{p} menggali lebih dalam, tambang ${this.label(mine)} buka lagi`, id));
          if (spot.to === 3 && this.rng() < WAKE) this.spawn("gendruwo", ev, mine.c);
        } else { mine.paid.push(p); ev.push(say(`{p} ikut menggali ${this.label(mine)} yang dalam`, id)); }
        break;
      }
      case "recruit":
        need(h.out, "Jagoanmu masih hidup");
        need(this.home(p).length, "Butuh kampung untuk merekrut");
        this.charge(p, RECRUIT, NONE, "Jagoan baru");
        Object.assign(h, { out: false, hp: HERO_HP, at: this.home(p)[0] });
        ev.push(say("{p} merekrut jagoan baru", id));
        break;
      case "walk":
        need(!h.out, "Jagoanmu sudah gugur");
        need(!this.walked, "Jagoan cuma jalan sekali tiap giliran");
        need(this.walk(p).includes(m.tile), "Terlalu jauh");
        h.at = m.tile; this.walked = true;
        ev.push(say("Jagoan {p} berpindah", id));
        break;
      case "strike": {
        need(!this.fought, "Menyerang cukup sekali tiap giliran");
        const foe = this.targets(p).find((x) => x.id === m.id);
        need(foe, "Monsternya terlalu jauh");
        this.strike(p, foe, ev);
        break;
      }
      case "drink":
        need(h.potion > 0, "Kamu tidak punya ramuan");
        need(!h.out, "Jagoanmu sudah gugur");
        need(!h.out && h.hp < this.maxHp(h), "Nyawa jagoanmu masih penuh");
        h.potion--; h.hp = this.maxHp(h);
        ev.push(say("Jagoan {p} minum ramuan", id));
        break;
      case "forge": {
        need(GEAR_IDS.includes(m.gear), "Pilih yang mau dibikin");
        need(this.canForge(), this.workshops ? "Bengkelmu sudah bekerja giliran ini" : "Kamu belum punya bengkel");
        need(!h.out, "Jagoanmu sudah gugur");
        const g = GEAR[m.gear as Gear], key = m.gear === "tombak" ? "weapon" : m.gear === "zirah" ? "armor" : "potion";
        need(h[key] < g.max, `${g.name} sudah mentok`);
        this.charge(p, g.cost, g.metal, g.name);
        h[key]++; this.forged++;
        if (key === "armor") h.hp += 2;
        ev.push(say(`{p} menempa ${g.name.toLowerCase()}`, id));
        break;
      }
      case "craft": {
        const w = WARES[m.ware];
        need(w, "Pilih barang jualannya");
        need(this.canForge(), this.workshops ? "Bengkelmu sudah bekerja giliran ini" : "Kamu belum punya bengkel");
        need(k.wares[m.ware] < WARE_MAX, `Gudang ${w.name.toLowerCase()} penuh`);
        this.charge(p, w.cost, w.metal, w.name);
        k.wares[m.ware]++; this.forged++;
        ev.push(say(`{p} membuat ${w.name.toLowerCase()}`, id));
        break;
      }
      case "vend": {
        need(WARES[m.ware] && k.wares[m.ware] > 0, "Barangnya tidak ada");
        need(me.coins < this.purse, "Dompetmu penuh");
        const price = this.priceOf(m.ware);
        k.wares[m.ware]--; me.coins = Math.min(this.purse, me.coins + price); me.swaps++;
        this.wares[m.ware] = Math.max(Math.ceil(WARES[m.ware].price / 2), this.wares[m.ware] - WARE_DROP);
        ev.push(say(`{p} menjual ${WARES[m.ware].name.toLowerCase()} seharga ${price} koin`, id));
        break;
      }
      case "deliver": {
        const ask = this.asks[m.i];
        need(ask, "Pesanannya sudah tidak ada");
        need(k.orders < ORDERS_MAX, `Paling banyak ${ORDERS_MAX} pesanan tiap pemain`);
        need(ask.every((w) => k.wares[w] > 0), "Barang jualanmu belum lengkap");
        for (const w of ask) k.wares[w]--;
        k.orders++; this.asks[m.i] = this.newAsk();
        ev.push(say(`{p} memenuhi pesanan saudagar, ${ORDERS_POINTS} poin`, id));
        break;
      }
      case "cash": {
        need(CASH[m.metal] && k.metals[m.metal] > 0, "Logamnya tidak ada");
        need(me.coins < this.purse, "Dompetmu penuh");
        this.mine(p, m.metal, -1); me.coins = Math.min(this.purse, me.coins + CASH[m.metal]);
        ev.push(say(`{p} menukar ${METALS[m.metal].toLowerCase()} jadi ${CASH[m.metal]} koin`, id));
        break;
      }
      case "brace":
        need(this.bracing(p).includes(m.e), "Pilih jembatanmu yang belum diperkuat");
        need(this.stocked(p, BRACE), "Butuh 1 besi");
        this.mine(p, 0, -1); this.iron.add(m.e);
        ev.push(say("{p} memperkuat jembatan dengan besi", id));
        break;
      case "noble":
        need(k.noble < NOBLE_MAX, `Gelarmu sudah mentok`);
        need(me.coins >= NOBLE_PRICE, `Butuh ${NOBLE_PRICE} koin`);
        me.coins -= NOBLE_PRICE; k.noble++;
        ev.push(say("{p} membeli gelar bangsawan, 1 poin", id));
        break;
      default: throw new RuleError("Pesan tidak dikenal");
    }
    this.seq++;
    return this.judge(ev);
  }

  /** Logam di pasar: 2 besi atau perunggu, atau 1 perak atau emas, jadi 1 barang. Beli besi atau perunggu dua kali harga barang */
  private barter(id: string, m: any): GameEvent[] {
    const p = this.at(id), me = this.players[p], k = this.kits[p];
    need(me && !this.winner && p === this.cur && this.phase === "main", "Lakukan di giliranmu, setelah lempar dadu");
    const isGood = (g: unknown) => Number.isInteger(g) && (g as number) >= 0 && (g as number) < ORE + METALS.length;
    need(isGood(m.get) && m.get < ORE + PERAK, "Perak dan emas cuma bisa digali");
    need(m.get < ORE || k.metals[m.get - ORE] < METAL_MAX, "Gudang logammu penuh");
    this.lagMs = 0;
    let text: string;
    if (m.t === "coin") {
      const cost = this.price(0) * ORE_PRICE;
      need(me.coins >= cost, `Butuh ${cost} koin`);
      me.coins -= cost;
      text = `{p} beli 1 ${goodName(m.get).toLowerCase()} pakai koin`;
    } else {
      need(isGood(m.give) && m.give !== m.get, "Pilih dua barang yang berbeda");
      const r = (m.give >= ORE ? METAL_RATE[m.give - ORE] : this.rate(p, m.give)) * (m.get >= ORE ? ORE_PRICE : 1), have = m.give >= ORE ? k.metals[m.give - ORE] : me.goods[m.give];
      need(have >= r, `Butuh ${r} ${goodName(m.give).toLowerCase()}`);
      if (m.give >= ORE) this.mine(p, m.give - ORE, -r); else me.goods[m.give] -= r;
      me.swaps++;
      text = `{p} tukar ${r} ${goodName(m.give).toLowerCase()} jadi 1 ${goodName(m.get).toLowerCase()} di pasar`;
    }
    if (m.get >= ORE) this.mine(p, m.get - ORE, 1); else me.goods[m.get]++;
    this.seq++;
    return this.judge([say(text, id)]);
  }

  // ---------- bot ----------

  /** Langkah khusus Jagat yang layak diambil sekarang; null = serahkan ke kebiasaan Jalur Rempah */
  private venture(p: number): object | null {
    const me = this.players[p], k = this.kits[p], h = k.hero;
    if (!h) return null;
    const deep = this.deepSpots(p).find((x) => me.coins >= x.coins && covers(me.goods, x.cost));
    if (deep) return { t: "deepen", tile: deep.m.c };
    const dig = this.digSpots(p).sort((a, b) => chance(this.map.num[b]) - chance(this.map.num[a]))[0];
    if (dig !== undefined && covers(me.goods, DIG)) return { t: "dig", tile: dig };
    if (h.out && covers(me.goods, RECRUIT) && this.home(p).length) return { t: "recruit" };
    if (!h.out) {
      if (h.potion && h.hp <= 2 && h.hp < this.maxHp(h)) return { t: "drink" };
      if (!this.fought) {
        const foe = this.targets(p).filter((m) => h.hp > BEASTS[m.kind].atk || m.hp <= this.power(h)).sort((a, b) => a.hp - b.hp)[0];
        if (foe) return { t: "strike", id: foe.id };
      }
      const unsafe = this.threats().flatMap((t) => (t.atk >= h.hp ? t.heroes : []));
      if (!this.walked && unsafe.includes(h.at)) {
        const out = this.walk(p).find((c) => !unsafe.includes(c));
        if (out !== undefined) return { t: "walk", tile: out };
      }
      if (!this.walked) {
        const d = (c: number) => this.dist(h.at, c), strong = h.hp > 2 || h.potion > 0;
        const prey = strong ? this.monsters.filter((m) => m.kind !== "naga" || this.power(h) > 1).sort((a, b) => d(a.at) + a.hp - d(b.at) - b.hp)[0] : undefined;
        const goal = prey ? prey.at : this.home(p)[0];
        if (goal !== undefined && !(prey ? this.near(h.at, goal) : this.home(p).includes(h.at))) {
          const to = this.walk(p).filter((c) => !unsafe.includes(c)).sort((a, b) => this.dist(a, goal) - this.dist(b, goal))[0];
          if (to !== undefined && this.dist(to, goal) < d(goal)) return { t: "walk", tile: to };
        }
      }
    }
    const due = k.orders < ORDERS_MAX ? this.asks.findIndex((a) => a.every((w) => k.wares[w] > 0)) : -1;
    if (due >= 0) return { t: "deliver", i: due };
    if (k.noble < NOBLE_MAX && me.coins >= NOBLE_PRICE) return { t: "noble" };
    const weak = this.bracing(p);
    if (weak.length && this.stocked(p, BRACE)) {
      const risk = this.battered().find((e) => weak.includes(e));
      if (risk !== undefined) return { t: "brace", e: risk };
      if (k.metals[0] > 3) return { t: "brace", e: weak[0] };
    }
    // Bahan bangunan yang diincar tidak dipakai untuk hal lain
    const wish = this.wishes(p).find((w) => w === "kampung" || w === "bandar" || w === "keraton"), keep = wish ? this.cost(wish) : GOODS.map(() => 0);
    const spare = (cost: Goods) => covers(me.goods.map((n, i) => n - Math.min(n, keep[i])), cost), rich = total(me.goods) > 7;
    const nowBuild = (["keraton", "kampung", "bandar"] as Build[]).some((w) => this.wishes(p).includes(w) && covers(me.goods, this.cost(w)));
    const smith = this.jobs(p, "bengkel").length > 0, wanted = k.orders < ORDERS_MAX ? this.asks.flat() : [];
    // Perak dan emas: diuangkan kalau tidak ada bengkel atau sudah menumpuk. Satu emas disimpan untuk keraton
    const coin = [0, 1, PERAK, EMAS].find((m) => k.metals[m] > (m < PERAK ? 4 : smith ? 2 : m === EMAS && this.count(p, true) ? 1 : 0));
    if (coin !== undefined && me.coins + CASH[coin] <= this.purse) return { t: "cash", metal: coin };
    if (this.canForge()) {
      for (const g of (h.out ? [] : ["tombak", "zirah", "ramuan"]) as Gear[]) {
        const key = g === "tombak" ? "weapon" : g === "zirah" ? "armor" : "potion";
        if (h[key] < (g === "ramuan" ? 1 : GEAR[g].max) && this.pays(p, GEAR[g].cost, GEAR[g].metal) && (spare(GEAR[g].cost) || rich || (g === "tombak" && !nowBuild))) return { t: "forge", gear: g };
      }
      const can = (i: number) => k.wares[i] < 1 && this.pays(p, WARES[i].cost, WARES[i].metal) && (spare(WARES[i].cost) || rich || !nowBuild);
      const jewel = [4, 3].find(can);
      if (jewel !== undefined) return { t: "craft", ware: jewel };
      const asked = wanted.find(can);
      if (asked !== undefined) return { t: "craft", ware: asked };
      const extra = WARES.findIndex((w, i) => k.wares[i] < 1 && spare(w.cost) && this.stocked(p, w.metal));
      if (extra >= 0 && rich) return { t: "craft", ware: extra };
    }
    // Jual kalau harganya bagus; perhiasan ditahan kalau bazaar sudah dekat
    const soon = (this.round + 1) % BAZAAR_EVERY === 0;
    const sale = WARES.findIndex((w, i) => k.wares[i] > (wanted.includes(i) ? 1 : 0) && this.wares[i] >= w.price - WARE_DROP && !(soon && w.jewel));
    if (sale >= 0 && me.coins < this.purse - 4) return { t: "vend", ware: sale };
    if (!nowBuild) {
      // Jurusan: bengkel dulu, lalu benteng. Jangan habiskan semua kampung kalau belum ada bandar
      const free = this.count(p, false) > 1 || this.count(p, true) > 0 || !this.townSpots(p).length;
      for (const job of (smith ? ["benteng"] : ["bengkel"]) as Job[]) {
        const spots = this.jobSpots(p, job).sort((a, b) => this.yieldAt(a) - this.yieldAt(b));
        if (free && spots.length && this.pays(p, JOBS[job].cost, JOBS[job].metal)) return { t: "job", job, v: spots[0] };
      }
      // Besi atau perunggu kurang dan barang menumpuk: tukar di pasar
      const short = [0, 1].find((m) => !k.metals[m]), from = me.goods.findIndex((n, i) => n - keep[i] >= this.rate(p, i) * ORE_PRICE);
      if (short !== undefined && (smith || this.towns.size > this.players.length * 2) && rich && from >= 0) return { t: "bank", give: from, get: ORE + short };
    }
    return null;
  }
  private yieldAt(v: number) { return this.grid.verts[v].cells.reduce((a, c) => a + (this.map.num[c] ? chance(this.map.num[c]) : 0), 0); }
  protected habit(id: string, st?: Parameters<Rempah["habit"]>[1]): object {
    const p = this.at(id);
    if (this.phase === "main" && !this.free) { const move = this.venture(p); if (move) return move; }
    return super.habit(id, st);
  }
  protected others(id: string, usual: object): object[] {
    const out = super.others(id, usual), p = this.at(id);
    // Di tingkat Sulit, menyerang dan mengakhiri giliran ikut ditimbang
    if (this.phase === "main" && !this.fought) out.push(...this.targets(p).map((m) => ({ t: "strike", id: m.id })));
    return out;
  }
  protected outlook(p: number) {
    const base = super.outlook(p);
    if (this.winner) return base;
    const worth = (q: number) => { const k = this.kits[q], h = k.hero; return (h ? h.xp * 0.18 + (h.weapon + h.armor) * 0.3 + h.hp * 0.03 : 0) + total(k.metals) * 0.06 + this.players[q].coins * 0.04 + k.wares.reduce((a, b) => a + b, 0) * 0.2 + this.jobs(q).length * 0.4; };
    const lead = Math.max(...this.players.map((_, q) => (q === p ? -9 : worth(q))));
    return Math.min(1, Math.max(0, base + Math.tanh((worth(p) - lead) / 3) * 0.12));
  }

  // ---------- tampilan ----------

  view(id: string): Omit<RempahView, "remainingMs" | "totalMs"> {
    const base = super.view(id), p = this.at(id), me = this.players[p], main = p === this.cur && !this.winner && this.phase === "main", h = this.kits[p]?.hero;
    const jagat: JagatView = {
      heroes: this.kits.flatMap((k, i) => (k.hero ? [{ p: this.players[i].id, at: k.hero.at, hp: k.hero.hp, max: this.maxHp(k.hero), atk: this.power(k.hero), move: this.stride(k.hero), level: levelOf(k.hero.xp), xp: k.hero.xp, next: LEVELS_XP[levelOf(k.hero.xp) - 1] ?? 0, out: k.hero.out, weapon: k.hero.weapon, armor: k.hero.armor, potion: k.hero.potion }] : [])),
      monsters: this.monsters.map((m) => ({ ...m, atk: BEASTS[m.kind].atk })),
      kits: this.kits.map((k, i) => ({ p: this.players[i].id, metals: [...k.metals], noble: k.noble, wares: k.wares.reduce((a, b) => a + b, 0), orders: k.orders, hunted: k.hunted })),
      metals: [...(this.kits[p]?.metals ?? METALS.map(() => 0))], wares: [...(this.kits[p]?.wares ?? WARES.map(() => 0))], noble: this.kits[p]?.noble ?? 0, prices: WARES.map((_, w) => this.priceOf(w)), asks: this.asks,
      bazaar: this.bazaar ? 0 : BAZAAR_EVERY - (this.round % BAZAAR_EVERY),
      forge: main && me ? Math.max(0, this.workshops - this.forged) : 0,
      workshops: me ? this.jobs(p, "bengkel").length : 0,
      moves: main && h && !h.out && !this.walked ? this.walk(p) : [],
      targets: main && !this.fought ? this.targets(p).map((m) => m.id) : [],
      iron: [...this.iron], risk: this.battered(),
      mines: this.mines.map((m) => ({ c: m.c, metal: m.metal, left: m.left, level: m.level, closing: m.closed < 0 ? 0 : Math.max(1, m.closed + CLOSED_ROUNDS - this.round), digs: m.digs.map((q) => this.players[q].id), paid: m.paid.map((q) => this.players[q].id) })),
      digs: main ? this.digSpots(p) : [], deeps: main ? this.deepSpots(p).map((x) => ({ c: x.m.c, level: x.to, coins: x.coins, cost: x.cost })) : [],
      recruit: main && !!h?.out && this.home(p).length > 0,
      lairs: this.lairs,
      areas: [...new Set(this.threats().flatMap((x) => x.tiles))],
      braces: main && this.kits[p].metals[0] > 0 ? this.bracing(p) : [],
      jobs: Object.fromEntries(JOB_IDS.map((j) => [j, main ? this.jobSpots(p, j) : []])) as Record<Job, number[]>,
    };
    return { ...base, rates: [...base.rates, ...METAL_RATE] as Goods, jagat };
  }
  recap(ids: string[]) {
    const base = super.recap(ids), at = ids.map((id) => this.at(id));
    return {
      ...base,
      rows: [
        ...base.rows.filter((r) => r.label !== "Keraton" || r.v.some(Boolean)),
        { label: "Jurusan (tambang, bengkel, benteng)", v: at.map((p) => this.jobs(p).length) },
        { label: "Monster ditumbangkan", v: at.map((p) => this.kits[p].hunted) },
        { label: "Level jagoan", v: at.map((p) => levelOf(this.kits[p].hero?.xp ?? 0)) },
        { label: "Pesanan saudagar", v: at.map((p) => this.kits[p].orders) },
        { label: "Gelar bangsawan", v: at.map((p) => this.kits[p].noble) },
      ],
    };
  }
}
