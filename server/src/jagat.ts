// Jagat Rempah: Jalur Rempah ditambah jurusan kampung (tambang, bengkel, benteng), satu jagoan tiap pemain,
// dan monster. Dagang, jalur, perompak, dan panennya tetap dari Rempah.
import { need, RuleError, say, type Rng } from "./game.js";
import { BRACE, BREAK_IRON, BREAK_PLAIN, BAZAAR_EVERY, bazaarPrice, BEASTS, BRUTE_ROUND, CASH, DRAGON_PER, DRAGON_ROUND, EMAS, fameOf, GEAR, GEAR_IDS, HERO_HP, HERO_MOVE, JAGAT_KERATON, JAGAT_PURSE, JOB_IDS, JOBS, LEVELS_XP, levelOf, METAL_MAX, MINES, NOBLE_MAX, NOBLE_PRICE, ORDERS_MAX, ORDERS_OPEN, PERAK, SPAWN_EVERY, SPAWN_FIRST, WARE_DROP, WARE_MAX, WARES, type Beast, type Gear, type Job, type JagatSize, type Metals } from "./jagat-data.js";
import type { GameEvent, JagatView, RempahView } from "./protocol.js";
import { seaEdge, stormy } from "./rempah-laut.js";
import { list, Rempah, type Harvest } from "./rempah.js";
import { chance, covers, goodName, GOODS, gridOf, hasSea, makeMap, METALS, ORE, total, type Build, type Extra, type Goods, type RempahMap } from "./rempah-map.js";

interface Hero { at: number; hp: number; xp: number; weapon: number; armor: number; potion: number; /** Tumbang: belum bisa apa-apa sampai gilirannya sekali lewat */ out: boolean }
interface Monster { id: number; kind: Beast; at: number; hp: number; max: number }
interface Kit { metals: Metals; wares: number[]; noble: number; orders: number; hunted: number; /** Poin dari monster besar */ trophy: number; hero: Hero | null }

const extraOf = (size: JagatSize): Extra => [...(hasSea(size) ? (["ikan", "hanyut", "arus", "topan", "gurita"] as Extra) : []), "keraton"];
type Player = Rempah["players"][number];
const wrap = (xs: number[]) => xs as Goods;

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
  return { ...map, good };
}

export class Jagat extends Rempah {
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

  constructor(ids: string[], goal: number, first: number, rng: Rng, size: JagatSize = "sedang") {
    super(ids, goal, first, rng, size, extraOf(size), mineMap(rng, size));
    this.kits = ids.map(() => ({ metals: METALS.map(() => 0), wares: WARES.map(() => 0), noble: 0, orders: 0, hunted: 0, trophy: 0, hero: null }));
  }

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
  /** Petak di sekeliling benteng */
  private warded(c: number) { return this.grid.cells[c].verts.some((v) => this.towns.get(v)?.job === "benteng"); }
  private beast(c: number) { return this.monsters.find((m) => m.at === c); }
  protected crop(tile: number) { return this.beast(tile) ? 0 : super.crop(tile); }
  private stocked(p: number, metal: Metals) { return metal.every((n, i) => this.kits[p].metals[i] >= n); }
  private mine(p: number, metal: number, n: number) { const m = this.kits[p].metals; m[metal] = Math.max(0, Math.min(METAL_MAX, m[metal] + n)); }
  protected stock(p: number, good: number, n: number) {
    if (good < ORE) return super.stock(p, good, n);
    this.mine(p, good - ORE, n);
  }
  /** Perompak dan Bantuan Desa juga bisa membawa logam */
  protected take(from: Player, to: Player, stolen = true) {
    const a = this.players.indexOf(from), b = this.players.indexOf(to), metals = this.kits[a].metals.flatMap((n, i) => Array<number>(n).fill(i));
    if (this.rng() * (total(from.goods) + metals.length) >= metals.length) return super.take(from, to, stolen);
    const m = metals[Math.floor(this.rng() * metals.length)];
    this.mine(a, m, -1); this.mine(b, m, 1);
    if (stolen) to.stolen++;
  }
  open(p: number) {
    const k = this.kits?.[p];
    return super.open(p) + (k ? k.orders + k.noble + k.trophy + (k.hero ? fameOf(k.hero.xp) : 0) : 0);
  }

  // ---------- jagoan ----------

  private maxHp(h: Hero) { return HERO_HP + Number(levelOf(h.xp) >= 2) + h.armor * 2; }
  private power(h: Hero) { return 1 + Number(levelOf(h.xp) >= 3) + h.weapon; }
  private stride(h: Hero) { return HERO_MOVE + Number(levelOf(h.xp) >= 4); }
  private dist(a: number, b: number) {
    const { cells } = this.grid;
    let ring = [a];
    const seen = new Set(ring);
    for (let d = 0; ring.length; d++) {
      if (ring.includes(b)) return d;
      ring = ring.flatMap((c) => cells[c].near.filter((x) => !seen.has(x) && seen.add(x)));
    }
    return 99;
  }
  /** Petak yang bisa dicapai jagoan giliran ini. Di kepulauan dia boleh naik perahu; di satu daratan cuma darat */
  private walk(h: Hero) {
    const { cells } = this.grid;
    let ring = [h.at];
    const seen = new Set(ring);
    for (let d = 0; d < this.stride(h); d++) ring = ring.flatMap((c) => cells[c].near.filter((x) => (this.sea || this.map.island[x] >= 0) && !seen.has(x) && seen.add(x)));
    return [...seen].filter((c) => c !== h.at);
  }
  private near(a: number, b: number) { return a === b || this.grid.cells[a].near.includes(b); }
  private targets(p: number) { const h = this.kits[p].hero; return h && !h.out ? this.monsters.filter((m) => this.near(h.at, m.at)) : []; }
  /** Petak darat di sekeliling bangunan p */
  private home(p: number) { return [...new Set([...this.towns].flatMap(([v, t]) => (t.p === p ? this.grid.verts[v].cells.filter((c) => this.map.island[c] >= 0) : [])))]; }
  protected inReach(p: number) {
    const h = this.kits[p].hero, at = this.ocean?.kraken?.at;
    return super.inReach(p) || (at !== undefined && !!h && !h.out && this.near(h.at, at));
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
    h.hp -= kind.atk;
    if (h.hp > 0) { ev.push(say(`${kind.name} membalas, nyawa jagoan {p} tinggal ${h.hp}`, who)); return; }
    h.hp = 0; h.out = true;
    const me = this.players[p];
    if (total(me.goods)) { const pool = me.goods.flatMap((n, i) => Array<number>(n).fill(i)); me.goods[pool[Math.floor(this.rng() * pool.length)]]--; }
    h.at = this.home(p)[0] ?? h.at;
    ev.push(say(`Jagoan {p} tumbang, dibawa pulang dan kehilangan 1 barang`, who));
  }

  // ---------- monster ----------

  private spawn(kind: Beast, ev: GameEvent[]) {
    const taken = new Set([...this.monsters.map((m) => m.at), ...this.kits.flatMap((k) => (k.hero ? [k.hero.at] : [])), this.pirate]);
    const free = this.map.island.flatMap((x, c) => (x >= 0 && !taken.has(c) && !this.warded(c) && this.map.num[c] ? [c] : []));
    const lived = free.filter((c) => this.grid.cells[c].verts.some((v) => this.towns.has(v))), pool = lived.length && this.rng() < 0.7 ? lived : free;
    if (!pool.length) return false;
    const at = pool[Math.floor(this.rng() * pool.length)], hp = BEASTS[kind].hp + (kind === "naga" ? DRAGON_PER * this.players.length : 0);
    this.monsters.push({ id: this.nextId++, kind, at, hp, max: hp });
    ev.push(say(`${BEASTS[kind].name} muncul di petak ${goodName(this.map.good[at]).toLowerCase()} ${this.map.num[at]}`));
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
    if (this.round > 1) this.surf(ev);
    super.dawn(ev);
    if (this.round === 1) this.kits.forEach((k, p) => { k.hero = { at: this.home(p).at(-1)!, hp: HERO_HP, xp: 0, weapon: 0, armor: 0, potion: 0, out: false }; });
    while (this.asks.length < ORDERS_OPEN) this.asks.push(this.newAsk());
    this.wares = this.wares.map((n, i) => Math.min(WARES[i].price, n + 1));
    if (this.bazaar) ev.push(say("Bazaar dibuka! Perhiasan laku dua kali lipat, barang lain satu setengah"));
    else if ((this.round + 1) % BAZAAR_EVERY === 0) ev.push(say("Putaran depan bazaar, siapkan jualanmu"));
    this.crawl();
    if (this.round < SPAWN_FIRST) return;
    if (!this.dragon && this.round >= DRAGON_ROUND && this.spawn("naga", ev)) this.dragon = true;
    if ((this.round - SPAWN_FIRST) % SPAWN_EVERY) return;
    const most = Math.min(4, this.players.length);
    if (this.monsters.filter((m) => m.kind !== "naga").length < most) this.spawn(this.round >= BRUTE_ROUND && this.rng() < 0.5 ? "gendruwo" : "babi", ev);
  }

  protected endTurn(ev: GameEvent[]) {
    const p = this.cur;
    // Benteng memanah yang ada di sebelahnya, di akhir giliran pemiliknya
    for (const m of [...this.monsters]) if (this.jobs(p, "benteng").some((v) => this.grid.verts[v].cells.some((c) => this.near(c, m.at)))) { ev.push(say(`Benteng {p} memanah ${BEASTS[m.kind].name}`, this.players[p].id)); this.hurt(m, 1, p, ev); }
    const h = this.kits[p].hero;
    if (h?.out) { h.out = false; h.hp = this.maxHp(h); }
    this.walked = false; this.fought = false; this.forged = 0;
    const out = super.endTurn(ev), next = this.kits[this.cur].hero;
    // Pulih sedikit tiap giliran, dan penuh kalau berada di dekat rumah sendiri
    if (next && !next.out) next.hp = this.home(this.cur).includes(next.at) ? this.maxHp(next) : Math.min(this.maxHp(next), next.hp + 1);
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
    const t = m?.t;
    if ((t === "bank" && (m.give >= ORE || m.get >= ORE)) || (t === "coin" && m.get >= ORE)) return this.barter(id, m);
    if (!["job", "walk", "strike", "drink", "forge", "craft", "vend", "deliver", "cash", "noble", "brace"].includes(t)) return super.play(id, m);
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
      case "walk":
        need(!h.out, "Jagoanmu masih pingsan");
        need(!this.walked, "Jagoan cuma jalan sekali tiap giliran");
        need(this.walk(h).includes(m.tile), "Terlalu jauh");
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
        need(!h.out && h.hp < this.maxHp(h), "Nyawa jagoanmu masih penuh");
        h.potion--; h.hp = this.maxHp(h);
        ev.push(say("Jagoan {p} minum ramuan", id));
        break;
      case "forge": {
        need(GEAR_IDS.includes(m.gear), "Pilih yang mau dibikin");
        need(this.canForge(), this.workshops ? "Bengkelmu sudah bekerja giliran ini" : "Kamu belum punya bengkel");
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
        ev.push(say("{p} memenuhi pesanan saudagar, 1 poin", id));
        break;
      }
      case "cash": {
        need(CASH[m.metal] && k.metals[m.metal] > 0, "Cuma perak dan emas yang bisa jadi koin");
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

  /** Besi dan perunggu ditukar atau dibeli seperti barang lain. Perak dan emas bisa diserahkan, tapi tidak bisa dibeli */
  private barter(id: string, m: any): GameEvent[] {
    const p = this.at(id), me = this.players[p], k = this.kits[p];
    need(me && !this.winner && p === this.cur && this.phase === "main", "Lakukan di giliranmu, setelah lempar dadu");
    const isGood = (g: unknown) => Number.isInteger(g) && (g as number) >= 0 && (g as number) < ORE + METALS.length;
    need(isGood(m.get) && !CASH[m.get - ORE], "Perak dan emas cuma bisa digali");
    need(m.get < ORE || k.metals[m.get - ORE] < METAL_MAX, "Gudang logammu penuh");
    this.lagMs = 0;
    let text: string;
    if (m.t === "coin") {
      need(me.coins >= this.price(0), `Butuh ${this.price(0)} koin`);
      me.coins -= this.price(0);
      text = `{p} beli 1 ${goodName(m.get).toLowerCase()} pakai koin`;
    } else {
      need(isGood(m.give) && m.give !== m.get, "Pilih dua barang yang berbeda");
      const r = this.rate(p, m.give), have = m.give >= ORE ? k.metals[m.give - ORE] : me.goods[m.give];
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
    if (!h.out) {
      if (h.potion && h.hp <= 2 && h.hp < this.maxHp(h)) return { t: "drink" };
      if (!this.fought) {
        const foe = this.targets(p).filter((m) => h.hp > BEASTS[m.kind].atk || m.hp <= this.power(h)).sort((a, b) => a.hp - b.hp)[0];
        if (foe) return { t: "strike", id: foe.id };
      }
      if (!this.walked) {
        const d = (c: number) => this.dist(h.at, c), strong = h.hp > 2 || h.potion > 0;
        const prey = strong ? this.monsters.filter((m) => m.kind !== "naga" || this.power(h) > 1).sort((a, b) => d(a.at) + a.hp - d(b.at) - b.hp)[0] : undefined;
        const goal = prey ? prey.at : this.home(p)[0];
        if (goal !== undefined && !(prey ? this.near(h.at, goal) : this.home(p).includes(h.at))) {
          const to = this.walk(h).sort((a, b) => this.dist(a, goal) - this.dist(b, goal))[0];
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
    const coin = [PERAK, EMAS].find((m) => k.metals[m] > (smith ? 2 : m === EMAS && this.count(p, true) ? 1 : 0));
    if (coin !== undefined && me.coins + CASH[coin] <= this.purse) return { t: "cash", metal: coin };
    if (this.canForge()) {
      for (const g of ["tombak", "zirah", "ramuan"] as Gear[]) {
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
      const short = [0, 1].find((m) => !k.metals[m]), from = me.goods.findIndex((n, i) => n - keep[i] >= this.rate(p, i));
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
      moves: main && h && !h.out && !this.walked ? this.walk(h) : [],
      targets: main && !this.fought ? this.targets(p).map((m) => m.id) : [],
      iron: [...this.iron], risk: this.battered(),
      braces: main && this.kits[p].metals[0] > 0 ? this.bracing(p) : [],
      jobs: Object.fromEntries(JOB_IDS.map((j) => [j, main ? this.jobSpots(p, j) : []])) as Record<Job, number[]>,
    };
    return { ...base, rates: [...base.rates, ...METALS.map((_, m) => (me ? this.rate(p, ORE + m) : 4))] as Goods, jagat };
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
