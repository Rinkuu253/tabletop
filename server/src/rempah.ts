// Jalur Rempah: dagang dan membangun di kepulauan segi enam. Petanya ada di rempah-map.ts.
import type { BotLevel } from "./bots.js";
import { need, RuleError, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { GameEvent, RempahView } from "./protocol.js";
import { FISH, FISH_MAX, HARPOON, HARPOON_COINS, HARPOON_MAX, KRAKEN_HP, KRAKEN_POINTS, KRAKEN_ROUND, LOOT_GOODS, LOOT_ODDS, makeOcean, openSea, routeCost, seaEdge, shut, swim, wet, type Ocean } from "./rempah-laut.js";
import {
  barren, poorer, richer, shifted, cardCount, CARDS, fogOf, makeOrder, ORDER_LAST, chance, COIN_MAX, coinPrice, costOf, covers, GIFTS, GOODS, gridOf, HAP_EVERY, HAP_POOL, HAPS, RARITY, hapAbout, hapName, PLAIN, sizeFor, teamGoal, SEND_MAX, QUEST_POINTS, questGoal, QUESTS, questsOf, GUARD_MIN, islandAt, LONG_MIN, makeMap, portAt, SAFE, sailable, SIZES, total,
  type Build, type CardId, type Extra, type Gift, type Goods, type Hap, type HapId, type QuestId, type RempahMap, type SizeId,
} from "./rempah-map.js";

const MAX_OFFERS = 3;
const none = (): Goods => GOODS.map(() => 0);

interface Player {
  id: string; goods: Goods; coins: number;
  /** turn = dibeli di giliran ke berapa; baru boleh dipakai di giliran berikutnya */
  cards: { id: CardId; turn: number }[];
  guards: number;
  /** Pulau yang sudah ditinggali; home = tempat mulai, tidak dapat bonus perintis */
  isles: Set<number>; bonus: number;
  got: number; stolen: number; deals: number;
  /** Berapa kali menukar di pasar dan membeli kartu */
  swaps: number; bought: number;
  quest: QuestId | null; done: boolean;
  /** Gudang Rahasia: barangnya aman sampai gilirannya lagi */
  safe?: boolean;
  /** Pesanan raja yang sudah dipenuhi, 1 poin tiap pesanan */
  orders?: number;
  /** Mutiara dari harta hanyut, 1 poin tiap butir; harta yang ditemukan; dan gurita yang ditumbangkan */
  fish?: number;
  pearls?: number; loot?: number; slain?: number;
}
type Phase = RempahView["phase"];
interface Harvest { p: string; good: number; n: number; tile: number }
interface Trade { give: Goods; get: Goods; yes: string[]; no: string[] }

/** Selera bot: seberapa penting jenis barang baru, seberapa asal pilihannya, seberapa sering menawar, dan kapan membeli kartu */
export const STYLE = { sedang: { fresh: 1.45, noise: 0.6, offer: 0.35, card: 4, city: false, near: 0.8, isle: 5, port: 1 }, sulit: { fresh: 1.45, noise: 0, offer: 1, card: 7, city: false, near: 0.8, isle: 9, port: 1 } };
type Style = typeof STYLE.sedang;

export class Rempah implements Game {
  seq = 0;
  winner: string | null = null;
  phase: Phase = "town";
  cur: number;
  lagMs = 0;
  dice: [number, number] | null = null;
  round = 0;
  pirate = -1;
  map: RempahMap;
  /** Petak yang masih tertutup kabut */
  private fog = new Set<number>();
  /** Pesanan raja yang terbuka, dan sejak putaran berapa */
  private royal: { want: Goods; since: number } | null = null;
  /** Kolam ikan, harta, arus, badai, dan gurita */
  private ocean: Ocean | null = null;
  /** Sudah memukul gurita di giliran ini */
  private struck = false;
  /** Sudah memakai ikan untuk panen di giliran ini */
  private feasted = false;
  /** Sudah memilih petak untuk peristiwa di giliran ini */
  private tended = false;
  /** Ada pulau lain yang bisa dituju lewat laut */
  private readonly sea: boolean;
  readonly players: Player[];
  /** Titik -> pemilik (nomor pemain) dan ukurannya */
  readonly towns = new Map<number, { p: number; big: boolean }>();
  readonly routes = new Map<number, number>();
  /** Peristiwa putaran ini, dan yang sudah diumumkan untuk putaran depan */
  now: Hap | null = null;
  next: Hap | null = null;
  /** Kejadian terakhir, supaya tidak keluar dua kali berturut-turut */
  private last: HapId | null = null;
  longest: number | null = null;
  admiral: number | null = null;
  trade: Trade | null = null;
  private owe = new Map<string, number>();
  private deck: CardId[];
  /** Urutan menaruh di awal: maju lalu mundur */
  private order: number[];
  private placed = -1;
  /** Angin Muson sedang berlaku */
  private wind = false;
  private played = false;
  private offers = 0;
  /** Sudah mengirim barang ke teman di giliran ini */
  private sent = false;
  private turnNo = 0;
  /** Kembali ke sini setelah perompak dipindah */
  private back: Phase = "main";
  private best = { p: "", n: 0 };
  private rolls = Array<number>(13).fill(0);
  /** Sisa jalur gratis dari Mandor Jalan */
  private free = 0;

  readonly goal: number;
  /** Target yang dipilih di lobby, sebelum dikalikan mode tim */
  private base: number;
  constructor(ids: string[], goal: number, first: number, private rng: Rng, size: SizeId = "sedang", readonly extra: Extra = PLAIN, map?: RempahMap) {
    need(ids.length >= 2 && ids.length <= SIZES[size].seats, `Peta ${SIZES[size].name} untuk 2-${SIZES[size].seats} pemain`);
    need(!extra.team || ids.length === 4 || ids.length === 6, "Mode tim butuh 4 atau 6 pemain");
    this.base = goal;
    this.goal = extra.team ? teamGoal(goal, ids.length / 2) : goal;
    // Peta tidak pernah berubah, jadi salinan untuk bot cukup memakainya bersama
    this.map = Object.freeze(map ?? makeMap(rng, size));
    this.sea = sailable(this.map);
    if (extra.fog) this.fog = new Set(fogOf(this.map, ids.length));
    this.players = ids.map((id) => ({ id, goods: none(), coins: 0, cards: [], guards: 0, isles: new Set(), bonus: 0, got: 0, stolen: 0, deals: 0, swaps: 0, bought: 0, quest: null, done: false }));
    if (this.sea && (extra.sea || extra.wild)) this.ocean = makeOcean(rng, this.map, extra.sea, extra.wild);
    if (extra.quests) { const pool = shuffle(questsOf(size), rng); for (const p of this.players) p.quest = pool.pop()!; }
    const seats = ids.map((_, i) => (first + i) % ids.length);
    this.order = [...seats, ...[...seats].reverse()];
    this.cur = this.order[0];
    this.deck = shuffle((Object.keys(CARDS) as CardId[]).flatMap((c) => Array<CardId>(cardCount(c, this.map.size, extra.cards, this.size.decks)).fill(c)), rng);
  }

  private get grid() { return gridOf(this.map.size); }
  private cost(what: Build) { return costOf(what, this.now); }
  /** Harga satu barang di pasar, dalam koin */
  private get coin() { return coinPrice(this.now); }
  private get size() { return sizeFor(this.map.size, this.base); }
  get turn() { return this.players[this.cur].id; }
  get actors() {
    if (this.winner) return [];
    if (this.phase === "discard") return [...this.owe.keys()];
    if (this.phase === "trade") { const wait = this.waiting; return wait.length ? wait : [this.turn]; }
    return [this.turn];
  }
  get clockMs() { return { town: 60_000, route: 40_000, roll: 25_000, discard: 30_000, pirate: 35_000, main: 80_000, trade: 22_000 }[this.phase]; }
  private get waiting() { const t = this.trade; return t ? this.players.filter((p, i) => i !== this.cur && !t.yes.includes(p.id) && !t.no.includes(p.id)).map((p) => p.id) : []; }
  private get setup() { return this.phase === "town" || this.phase === "route"; }

  /** Ronde yang disimpan sebelum kabut ada tidak punya daftarnya */
  private dim(c: number) { return !!this.fog?.has(c); }

  // ---------- hitungan ----------

  /** Semua yang setim dengan p, termasuk p sendiri. Duduknya selang-seling */
  private side(p: number) { return this.extra.team ? this.players.flatMap((_, i) => (i % 2 === p % 2 ? [i] : [])) : [p]; }
  private foe(p: number, q: number) { return this.extra.team ? p % 2 !== q % 2 : p !== q; }
  /** Poin yang dihitung untuk menang: digabung kalau main tim */
  sum(p: number) { return this.side(p).reduce((a, q) => a + this.points(q), 0); }
  /** Yang terlihat semua orang, tanpa pusaka */
  private shown(p: number) { return this.side(p).reduce((a, q) => a + this.open(q), 0); }
  get winners() { return this.winner ? this.side(this.at(this.winner)).map((p) => this.players[p].id) : []; }

  /** Tanpa kartu pusaka: itu rahasia sampai akhir */
  open(p: number) {
    let n = this.players[p].bonus + (this.players[p].orders ?? 0) + (this.longest === p ? 2 : 0) + (this.admiral === p ? 2 : 0) + (this.players[p].done ? QUEST_POINTS : 0) + (this.players[p].pearls ?? 0) + (this.players[p].slain ?? 0) * KRAKEN_POINTS;
    for (const t of this.towns.values()) if (t.p === p) n += t.big ? 2 : 1;
    return n;
  }
  points(p: number) { return this.open(p) + this.players[p].cards.filter((c) => c.id === "pusaka").length; }
  private count(p: number, big: boolean) { let n = 0; for (const t of this.towns.values()) if (t.p === p && t.big === big) n++; return n; }
  private routeCount(p: number) { let n = 0; for (const q of this.routes.values()) if (q === p) n++; return n; }

  /** Titik kosong di darat yang tidak bersebelahan dengan kampung lain */
  private roomy(v: number) { return islandAt(this.map, v) >= 0 && !this.towns.has(v) && this.grid.verts[v].near.every((w) => !this.towns.has(w)); }
  townSpots(p: number): number[] {
    if (this.count(p, false) >= this.size.stock.kampung) return [];
    if (this.setup) {
      const all = this.grid.verts.flatMap((_, v) => (this.roomy(v) ? [v] : [])), clear = all.filter((v) => !this.grid.verts[v].cells.some((c) => this.dim(c)));
      return clear.length ? clear : all;
    }
    return this.reach(p).filter((v) => this.roomy(v));
  }
  private bigSpots(p: number) { return this.count(p, true) >= this.size.stock.bandar ? [] : [...this.towns].flatMap(([v, t]) => (t.p === p && !t.big ? [v] : [])); }
  /** Titik yang disentuh jalur, kampung, atau bandar p. Dihitung dari bangunannya, bukan dari seluruh papan, supaya bot tetap cepat di peta Kerajaan */
  private reach(p: number) {
    const { edges } = this.grid, out = new Set<number>();
    for (const [v, t] of this.towns) if (t.p === p) out.add(v);
    for (const [e, q] of this.routes) if (q === p) { out.add(edges[e].a); out.add(edges[e].b); }
    return [...out].sort((a, b) => a - b);
  }
  /** Jaringan p bisa diteruskan dari titik ini */
  private linked(p: number, v: number) {
    const t = this.towns.get(v);
    return t && (t.p === p || this.foe(p, t.p)) ? t.p === p : this.grid.verts[v].edges.some((e) => this.routes.get(e) === p);
  }
  routeSpots(p: number): number[] {
    if (this.routeCount(p) >= this.size.stock.jalur) return [];
    const from = this.phase === "route" ? [this.placed] : this.reach(p).filter((v) => this.linked(p, v));
    return [...new Set(from.flatMap((v) => this.grid.verts[v].edges))].filter((e) => !this.routes.has(e) && this.passable(e)).sort((a, b) => a - b);
  }
  /** Di peta satu daratan, jalur tidak bisa keluar ke laut */
  private passable(e: number) { return (this.sea && this.now?.id !== "badai") || this.grid.edges[e].cells.some((c) => this.map.island[c] >= 0); }
  /** Jalur terpanjang tanpa melewati sisi yang sama dua kali; terputus oleh kampung lawan */
  length(p: number) {
    const used = new Set<number>();
    const walk = (v: number): number => {
      const t = this.towns.get(v);
      if (used.size && t && this.foe(p, t.p)) return 0;
      let top = 0;
      for (const e of this.grid.verts[v].edges) {
        if (this.routes.get(e) !== p || used.has(e)) continue;
        used.add(e);
        top = Math.max(top, 1 + walk(this.grid.edges[e].a === v ? this.grid.edges[e].b : this.grid.edges[e].a));
        used.delete(e);
      }
      return top;
    };
    const ends = new Set([...this.routes].flatMap(([e, q]) => (q === p ? [this.grid.edges[e].a, this.grid.edges[e].b] : [])));
    return Math.max(0, ...[...ends].map(walk));
  }
  rate(p: number, good: number) {
    if ((this.wind && p === this.cur) || this.now?.id === "pasar") return 2;
    if (this.now?.id === "badai") return 4;
    let r = 4;
    for (const [v, t] of this.towns) { const port = t.p === p ? portAt(this.map, v) : undefined; if (port) r = Math.min(r, port.good === good ? 2 : port.good < 0 ? 3 : 4); }
    return r;
  }
  private victims(tile: number, by: number) {
    return [...new Set(this.grid.cells[tile].verts.flatMap((v) => { const t = this.towns.get(v); return t && this.foe(by, t.p) && !this.players[t.p].safe && total(this.players[t.p].goods) ? [t.p] : []; }))];
  }

  /** Harga jalur di sisi ini; di laut bisa lebih murah atau lebih mahal */
  private toll(e: number) { return routeCost(this.map, this.ocean, this.now, e); }
  /** Pemain ini punya kampung atau jalur di tepi petak itu */
  private touches(p: number, c: number) {
    const cell = this.grid.cells[c];
    return cell.verts.some((v) => this.towns.get(v)?.p === p) || cell.edges.some((e) => this.routes.get(e) === p);
  }
  /** Gurita bisa dipukul dari petaknya atau petak di sebelahnya */
  private inReach(p: number) { const at = this.ocean?.kraken?.at; return at !== undefined && [at, ...this.grid.cells[at].near].some((c) => wet(this.map, c) && this.touches(p, c)); }
  private canHit(p: number) { return this.phase === "main" && !this.struck && covers(this.players[p].goods, HARPOON) && this.inReach(p); }

  // ---------- perubahan ----------

  private enter(phase: Phase) { this.phase = phase; this.seq++; }
  private pay(p: Player, cost: Goods) { cost.forEach((n, i) => { p.goods[i] -= n; }); }
  private give(p: Player, goods: Goods) { goods.forEach((n, i) => { p.goods[i] += n; p.got += n; }); }

  private crown(ev: GameEvent[]) {
    const len = this.players.map((_, i) => this.length(i)), top = Math.max(...len), old = this.longest;
    if (old === null || len[old] < top || top < LONG_MIN) {
      const lead = len.flatMap((n, i) => (n === top && top >= LONG_MIN ? [i] : []));
      this.longest = lead.length === 1 ? lead[0] : null;
    }
    if (this.longest !== null && this.longest !== old) ev.push(say(`{p} punya jalur terpanjang, ${top} ruas`, this.players[this.longest].id));
    else if (old !== null && this.longest === null) ev.push(say("Jalur terpanjang {p} terputus", this.players[old].id));
  }
  /** Kabut tersingkap di petak yang disentuh titik-titik ini. Penemunya dapat 1 barang dari tiap petaknya */
  private clear(p: number, vs: number[], ev: GameEvent[]) {
    const found = [...new Set(vs.flatMap((v) => this.grid.verts[v].cells))].filter((c) => this.dim(c)), me = this.players[p];
    if (!found.length) return;
    for (const c of found) { this.fog.delete(c); me.goods[this.map.good[c]]++; me.got++; }
    ev.push(say(`{p} menyingkap kabut: ${found.map((c) => `${GOODS[this.map.good[c]].toLowerCase()} ${this.map.num[c]}`).join(", ")}`, me.id), { t: "yield", got: found.map((tile) => ({ p: me.id, good: this.map.good[tile], n: 1, tile })), dry: [] });
    this.lagMs += 900;
  }
  private lay(p: number, e: number, ev: GameEvent[]) {
    this.routes.set(e, p);
    ev.push(say("{p} buka jalur", this.players[p].id));
    this.clear(p, [this.grid.edges[e].a, this.grid.edges[e].b], ev);
    this.salvage(p, e, ev);
  }
  /** Jalur laut pertama yang lewat di tepi petak harta mendapat isinya, yang baru diundi sekarang */
  private salvage(p: number, e: number, ev: GameEvent[]) {
    const sea = this.ocean, me = this.players[p];
    if (!sea?.loot.length || !seaEdge(this.map, e)) return;
    for (const c of this.grid.edges[e].cells.filter((x) => sea.loot.includes(x))) {
      sea.loot = sea.loot.filter((x) => x !== c);
      me.loot = (me.loot ?? 0) + 1;
      const x = this.rng() * 100;
      if (x < LOOT_ODDS.mutiara) { me.pearls = (me.pearls ?? 0) + 1; ev.push(say("{p} menemukan harta hanyut: mutiara, 1 poin", me.id)); }
      else if (x < LOOT_ODDS.mutiara + LOOT_ODDS.barang || !this.deck.length) {
        const got = none();
        for (let k = 0; k < LOOT_GOODS; k++) got[Math.floor(this.rng() * GOODS.length)]++;
        this.give(me, got);
        ev.push(say(`{p} menemukan harta hanyut: ${list(got)}`, me.id), { t: "yield", got: got.flatMap((n, good) => (n ? [{ p: me.id, good, n, tile: c }] : [])), dry: [] });
      } else { me.cards.push({ id: this.deck.pop()!, turn: this.turnNo }); ev.push(say("{p} menemukan harta hanyut: kartu kabar", me.id)); }
      this.lagMs += 900;
    }
  }
  private settle(p: number, v: number, ev: GameEvent[]) {
    this.towns.set(v, { p, big: false });
    const me = this.players[p], isle = islandAt(this.map, v);
    const pioneer = !this.setup && !me.isles.has(isle);
    me.isles.add(isle);
    ev.push(say("{p} bangun kampung", me.id));
    if (pioneer) { me.bonus++; ev.push(say("{p} merintis pulau baru, bonus 1 poin", me.id)); this.present(me, "pulau", "merintis pulau", ev); }
    if (!this.setup && portAt(this.map, v)) this.present(me, "pelabuhan", "pelabuhan baru", ev);
    this.clear(p, [v], ev);
  }
  /** Kartu gratis, kalau cara itu berlaku di ukuran peta ini */
  private present(p: Player, how: Gift, why: string, ev: GameEvent[]) {
    // Ronde dari sebelum ada mode normal tidak punya `cards`, dan waktu itu kartu gratis selalu ada
    if (this.extra.cards === false || !GIFTS[this.map.size].includes(how) || !this.deck.length) return;
    p.cards.push({ id: this.deck.pop()!, turn: this.turnNo });
    ev.push(say(`{p} dapat kartu kabar dari ${why}`, p.id));
  }
  /** Titik di pulau yang belum ditinggali, untuk kartu Ekspedisi */
  private farSpots(p: number) {
    const me = this.players[p];
    return this.count(p, false) >= this.size.stock.kampung ? [] : this.grid.verts.flatMap((_, v) => (this.roomy(v) && !me.isles.has(islandAt(this.map, v)) ? [v] : []));
  }
  /** Lawan yang poinnya lebih tinggi dan punya barang, untuk Bantuan Desa */
  private richer(p: number) { return this.players.filter((q, i) => this.foe(p, i) && this.open(i) > this.open(p) && total(q.goods) > 0); }
  /** Lawan dengan kartu terbanyak, untuk Telik Sandi */
  private spied(p: number) { return this.players.filter((q, i) => this.foe(p, i) && q.cards.length).sort((a, b) => b.cards.length - a.cards.length)[0]; }
  /** Syarat kartu di luar giliran dan jatahnya */
  private fits(p: number, id: CardId) {
    return id === "ekspedisi" ? this.phase === "main" && this.farSpots(p).length > 0 : id === "bantuan" ? this.richer(p).length > 0 : id === "telik" ? !!this.spied(p) : id === "guling" ? total(this.players[p].goods) > 0 : id !== "pusaka";
  }
  private take(from: Player, to: Player, stolen = true) {
    const pool = from.goods.flatMap((n, i) => Array<number>(n).fill(i));
    const good = pool[Math.floor(this.rng() * pool.length)];
    from.goods[good]--; to.goods[good]++; if (stolen) to.stolen++;
  }
  /** Menang hanya di giliran sendiri */
  private judge(ev: GameEvent[]) {
    this.tally(ev);
    if (!this.winner && !this.setup && this.sum(this.cur) >= this.goal) this.end(this.cur, ev);
    return ev;
  }
  private end(p: number, ev: GameEvent[]) { this.winner = this.players[p].id; this.trade = null; ev.push({ t: "win", p: this.winner }); }

  /** Kali lipat hasil barang ini di putaran sekarang */
  private crop(tile: number) { const good = this.map.good[tile]; return barren(this.now, good, this.map.num[tile]) ? 0 : this.now?.id === "musim" && this.now.good === good ? 2 : 1; }
  /** Satu petak panen untuk semua kampung dan bandar yang menempel, atau cuma milik `only` */
  private reap(tile: number, got: Harvest[], only?: number) {
    if (!this.crop(tile)) return;
    for (const v of this.grid.cells[tile].verts) {
      const t = this.towns.get(v);
      if (!t || (only !== undefined && t.p !== only)) continue;
      const rain = this.now?.id === "hujan" && [2, 3, 11, 12].includes(this.map.num[tile]) ? 2 : 1;
      const good = this.map.good[tile], k = (t.big ? (this.now?.id === "festival" ? 3 : 2) : 1) * this.crop(tile) * rain, p = this.players[t.p], same = got.find((g) => g.p === p.id && g.tile === tile);
      p.goods[good] += k; p.got += k;
      if (same) same.n += k; else got.push({ p: p.id, good, n: k, tile });
    }
  }
  /** Petak yang menempel ke kampung atau bandar p */
  farms(p: number) { return [...new Set([...this.towns].flatMap(([v, t]) => (t.p === p ? this.grid.verts[v].cells.filter((c) => this.map.good[c] >= 0 && this.crop(c)) : [])))]; }
  /** Petak yang boleh dipilih di peristiwa Pupuk subsidi (punya sendiri) dan Sengketa lahan (punya lawan) */
  private tends(p: number) {
    if (this.tended || this.phase !== "main" || (this.now?.id !== "pupuk" && this.now?.id !== "sengketa")) return [];
    const up = this.now.id === "pupuk", own = (c: number, q: (t: { p: number }) => boolean) => this.grid.cells[c].verts.some((v) => { const t = this.towns.get(v); return t && q(t); });
    return this.map.num.flatMap((n, c) => (n && !this.dim(c) && (up ? richer(n) !== n && own(c, (t) => t.p === p) : poorer(n) !== n && !own(c, (t) => !this.foe(p, t.p)) && own(c, () => true)) ? [c] : []));
  }
  private renumber(f: (n: number, c: number) => number) { this.map = { ...this.map, num: this.map.num.map(f) }; }
  /** Petak yang bisa dipanen lagi pakai ikan */
  private feasts(p: number) { return this.players[p].fish && !this.feasted && this.phase === "main" ? this.farms(p).filter((c) => c !== this.pirate) : []; }

  private roll(id: string): GameEvent[] {
    const d = (this.dice = [1 + Math.floor(this.rng() * 6), 1 + Math.floor(this.rng() * 6)]), n = d[0] + d[1];
    this.rolls[n]++;
    const ev: GameEvent[] = [{ t: "roll", p: id, dice: d }];
    this.lagMs = 1200;
    if (n === 7 && this.now?.id === "patroli") {
      ev.push(say("{p} lempar 7, tapi perompak takut patroli", id));
      this.enter("main");
      return ev;
    }
    if (n === 7) {
      ev.push(say("{p} lempar 7, perompak datang", id));
      this.back = "main";
      this.owe = new Map(this.players.flatMap((p) => (total(p.goods) > SAFE && !p.safe ? [[p.id, Math.floor(total(p.goods) / 2)] as const] : [])));
      this.enter(this.owe.size ? "discard" : "pirate");
      return ev;
    }
    if (d[0] === d[1] && (d[0] === 1 || d[0] === 6)) this.present(this.players[this.cur], "kembar", "dadu kembar", ev);
    const got: Harvest[] = [];
    this.map.num.forEach((x, tile) => { if (x === n && tile !== this.pirate) this.reap(tile, got); });
    const sea = this.ocean, fish = (sea?.fish ?? []).filter((f) => f.n === n && !shut(this.map, sea!, f.c)).flatMap((f) => this.players.flatMap((p, i) => (this.touches(i, f.c) ? [{ p: p.id, tile: f.c, n: FISH }] : [])));
    for (const f of fish) { const p = this.players[this.at(f.p)]; p.fish = Math.min(FISH_MAX, (p.fish ?? 0) + f.n); }
    const dry = this.players.filter((p) => !got.some((g) => g.p === p.id) && !fish.some((f) => f.p === p.id));
    for (const p of dry) p.coins = Math.min(COIN_MAX, p.coins + 1);
    for (const p of this.players) { const k = got.reduce((a, g) => a + (g.p === p.id ? g.n : 0), 0); if (k > this.best.n) this.best = { p: p.id, n: k }; }
    ev.push({ t: "yield", got, dry: dry.map((p) => p.id) }, say(got.length ? `Angka ${n}: ${total(got.map((g) => g.n))} barang dipanen` : `Angka ${n}: tidak ada yang panen`));
    if (fish.length) ev.push({ t: "ikan", got: fish }, ...fish.map((f) => say(`{p} menjala ${f.n} ikan`, f.p)));
    this.lagMs += 900 * (Number(got.length > 0) + Number(fish.length > 0));
    this.enter("main");
    return ev;
  }

  /** Awal putaran: peristiwa dimulai, selesai, atau diumumkan */
  private dawn(ev: GameEvent[]) {
    if (this.extra.orders && (!this.royal || this.round - this.royal.since >= ORDER_LAST)) {
      this.royal = { want: makeOrder(this.rng, this.map.size), since: this.round };
      ev.push(say(`Pesanan raja: ${list(this.royal.want)}`));
    }
    this.tide(ev);
    if (!this.extra.events) return;
    this.now = null;
    if (this.round % HAP_EVERY === 0 && this.next) {
      [this.now, this.next] = [this.next, null];
      if (this.now.id === "patroli") this.pirate = -1;
      ev.push(say(`${hapName(this.now)}! ${hapAbout(this.now)}`));
      const id = this.now.id;
      this.renumber((n) => shifted(id, n));
      if (this.now.id === "rezeki") for (const p of this.players) p.goods[Math.floor(this.rng() * GOODS.length)]++;
      if (this.now.id === "wabah") for (const p of this.players) if (total(p.goods) > 5) { const pool = p.goods.flatMap((n, i) => Array<number>(n).fill(i)); p.goods[pool[Math.floor(this.rng() * pool.length)]]--; }
    } else if (this.round % HAP_EVERY === HAP_EVERY - 1) {
      const id = this.draw();
      this.last = id;
      this.next = { id, good: id === "musim" || id === "kemarau" ? Math.floor(this.rng() * GOODS.length) : -1 };
      ev.push(say(`Putaran depan: ${hapName(this.next)}`));
    }
  }
  /** Awal putaran di laut ganas: badai bergeser, gurita datang atau mendekati pemimpin lalu merenggut barang */
  private tide(ev: GameEvent[]) {
    const sea = this.ocean, { cells } = this.grid;
    if (!sea || !this.extra.wild) return;
    const mid = openSea(this.map);
    if (sea.storm >= 0) { const to = cells[sea.storm].near.filter((c) => mid.includes(c)); if (to.length) sea.storm = to[Math.floor(this.rng() * to.length)]; }
    if (this.round === KRAKEN_ROUND) {
      const hp = KRAKEN_HP * this.players.length, deep = mid.filter((c) => !this.players.some((_, p) => this.touches(p, c)));
      sea.kraken = { at: deep[Math.floor(this.rng() * deep.length)] ?? mid[0], hp, max: hp };
      ev.push(say(`Gurita raksasa muncul! Nyawanya ${hp}`));
      return;
    }
    if (!sea.kraken) return;
    const top = this.players.map((_, p) => p).sort((a, b) => this.open(b) - this.open(a));
    // Mengejar yang poinnya paling banyak; kalau dia tidak menyentuh laut, urutan berikutnya
    for (const p of top) { const aims = cells.flatMap((_, c) => (wet(this.map, c) && this.touches(p, c) ? [c] : [])); if (aims.length) { sea.kraken.at = swim(this.map, sea.kraken.at, aims, 2); break; } }
    for (const [p, x] of this.players.entries()) {
      if (x.safe || (!total(x.goods) && !x.fish) || !this.touches(p, sea.kraken.at)) continue;
      if (x.fish) { x.fish--; ev.push(say("Gurita kenyang makan 1 ikan dari {p}", x.id)); continue; }
      const pool = x.goods.flatMap((n, g) => Array<number>(n).fill(g)), g = pool[Math.floor(this.rng() * pool.length)];
      x.goods[g]--;
      ev.push(say(`Gurita merenggut 1 ${GOODS[g].toLowerCase()} dari {p}`, x.id));
    }
  }
  /** Undian berbobot: yang sering lebih sering keluar */
  private draw(): HapId {
    const pool = HAP_POOL[this.map.size].filter((id) => id !== this.last), weight = (id: HapId) => RARITY[HAPS[id].rarity].weight;
    let x = this.rng() * pool.reduce((a, id) => a + weight(id), 0);
    return pool.find((id) => (x -= weight(id)) < 0) ?? pool[pool.length - 1];
  }
  /** Kemajuan pemain ini di misi tertentu */
  private progress(p: number, id: QuestId): number {
    const me = this.players[p], { verts } = this.grid, mine = [...this.towns].filter(([, t]) => t.p === p).map(([v]) => v);
    switch (id) {
      case "pelabuhan": return new Set(mine.flatMap((v) => portAt(this.map, v)?.edge ?? [])).size;
      case "jalur": return this.routeCount(p);
      case "bandar": return this.count(p, true);
      case "pasar": return me.swaps;
      case "angka": return new Set(mine.flatMap((v) => verts[v].cells.map((c) => this.map.num[c]).filter(Boolean))).size;
      case "kabar": return me.bought;
      case "gudang": return total(me.goods);
      case "rampas": return me.stolen;
      case "pulau": return new Set(mine.map((v) => islandAt(this.map, v))).size;
    }
  }
  /** Misi yang baru tuntas dibuka dan poinnya tidak bisa hilang lagi */
  private tally(ev: GameEvent[]) {
    if (!this.extra.quests || this.setup || this.winner) return;
    for (const [p, x] of this.players.entries()) {
      if (x.done || !x.quest || this.progress(p, x.quest) < questGoal(x.quest, this.map.size)) continue;
      x.done = true;
      ev.push(say(`{p} menuntaskan misi ${QUESTS[x.quest].name}, ${QUEST_POINTS} poin`, x.id));
    }
  }

  private endTurn(ev: GameEvent[]) {
    this.wind = false; this.played = false; this.offers = 0; this.sent = false; this.struck = false; this.feasted = false; this.tended = false; this.free = 0; this.trade = null; this.turnNo++;
    this.cur = (this.cur + 1) % this.players.length;
    this.players[this.cur].safe = false;
    if (this.cur === this.order[0]) { this.round++; this.dawn(ev); }
    this.enter("roll");
    if (this.round > this.size.last) {
      const key = (i: number) => this.sum(i) * 1000 + total(this.players[i].goods);
      ev.push(say(`Terlalu lama, poin terbanyak setelah ${this.size.last} putaran yang menang`));
      this.end(this.players.map((_, i) => i).sort((a, b) => key(b) - key(a))[0], ev);
    }
    return this.judge(ev);
  }

  private movePirate(id: string, tile: unknown, from: unknown) {
    need(typeof tile === "number" && this.map.island[tile] >= 0, "Pilih petak di darat");
    need(!this.dim(tile), "Petak itu masih tertutup kabut");
    need(tile !== this.pirate, "Perompak harus pindah ke petak lain");
    const at = this.victims(tile, this.cur);
    const q = at.length > 1 ? at.find((i) => this.players[i].id === from) : at[0];
    need(q !== undefined || !at.length, "Pilih siapa yang dirampas");
    this.pirate = tile;
    const ev = [say(`{p} kirim perompak ke ${GOODS[this.map.good[tile]].toLowerCase()} ${this.map.num[tile]}`, id)];
    if (q !== undefined && this.players[q].fish) { this.players[q].fish!--; ev.push(say("{p} menyogok perompak dengan 1 ikan", this.players[q].id)); }
    else if (q !== undefined) { this.take(this.players[q], this.players[this.cur]); ev.push(say("{p} rampas 1 barang dari {q}", id, this.players[q].id)); }
    this.enter(this.back);
    return ev;
  }

  private answer(id: string, yes: boolean): GameEvent[] {
    const t = this.trade!, p = this.players.find((x) => x.id === id)!;
    need(this.waiting.includes(id), "Kamu sudah menjawab");
    need(!yes || covers(p.goods, t.get), "Barangmu tidak cukup");
    (yes ? t.yes : t.no).push(id);
    if (this.waiting.length) return [];
    if (t.yes.length === 1) return this.deal(t.yes[0]);
    if (!t.yes.length) { this.trade = null; this.enter("main"); return [say("Tawaran {p} tidak ada yang mau", this.turn)]; }
    this.enter("trade"); // lebih dari satu yang mau: penawar memilih
    return [];
  }
  private deal(id: unknown): GameEvent[] {
    const t = this.trade!, me = this.players[this.cur], p = this.players.find((x) => x.id === id);
    need(p && t.yes.includes(p.id), "Pemain itu tidak menerima tawaranmu");
    this.pay(me, t.give); this.pay(p, t.get);
    t.give.forEach((n, i) => { p.goods[i] += n; }); t.get.forEach((n, i) => { me.goods[i] += n; });
    me.deals++; p.deals++;
    this.trade = null;
    this.enter("main");
    return [say("{p} sepakat barter dengan {q}", me.id, p.id)];
  }

  act(id: string, m: any): GameEvent[] { return this.judge(this.play(id, m)); }
  private play(id: string, m: any): GameEvent[] {
    const p = this.players.findIndex((x) => x.id === id), me = this.players[p];
    need(me, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Permainan sudah selesai");
    this.lagMs = 0;
    const t = m?.t, ev: GameEvent[] = [];
    if (this.phase === "discard") {
      const n = this.owe.get(id);
      need(n && t === "discard", "Tunggu yang lain membuang barang");
      need(isGoods(m.goods) && total(m.goods) === n && covers(me.goods, m.goods), `Pilih tepat ${n} barang`);
      this.pay(me, m.goods);
      this.owe.delete(id);
      if (!this.owe.size) this.enter("pirate");
      return [say(`{p} kehilangan ${n} barang`, id)];
    }
    if (this.phase === "trade" && p !== this.cur) {
      need(t === "accept" || t === "decline", "Jawab tawarannya dulu");
      return this.answer(id, t === "accept");
    }
    need(p === this.cur, "Belum giliran kamu");
    if (this.phase === "trade") {
      if (t === "cancel") { this.trade = null; this.enter("main"); return [say("{p} batal menawar", id)]; }
      need(t === "deal" && !this.waiting.length, "Tunggu jawaban yang lain");
      return this.deal(m.p);
    }
    if (this.phase === "town") {
      need(t === "town" && this.townSpots(p).includes(m.v), "Tidak bisa di titik itu");
      this.settle(p, m.v, ev);
      this.placed = m.v;
      // Kampung kedua langsung menghasilkan satu barang dari tiap petak di sekitarnya
      if (this.towns.size > this.players.length) {
        const got = this.grid.verts[m.v as number].cells.filter((c) => this.map.good[c] >= 0).map((tile) => ({ p: id, good: this.map.good[tile], n: 1, tile }));
        for (const g of got) this.give(me, none().map((_, i) => Number(i === g.good)));
        ev.push({ t: "yield", got, dry: [] });
      }
      this.enter("route");
      return ev;
    }
    if (this.phase === "route") {
      need(t === "route" && this.routeSpots(p).includes(m.e), "Jalurnya harus menempel ke kampung barumu");
      this.lay(p, m.e, ev);
      const k = this.routes.size;
      if (k < this.order.length) { this.cur = this.order[k]; this.enter("town"); }
      else { this.cur = this.order[0]; this.round = 1; this.dawn(ev); this.enter("roll"); }
      return ev;
    }
    if (this.phase === "pirate") {
      need(t === "pirate", "Pindahkan perompak dulu");
      return this.judge(this.movePirate(id, m.tile, m.from));
    }
    if (t === "card") return this.judge(this.playCard(p, m));
    if (this.phase === "roll") {
      need(t === "roll", "Lempar dadu dulu");
      return this.roll(id);
    }
    switch (t) {
      case "end": return this.endTurn(ev);
      case "route": {
        need(this.routeSpots(p).includes(m.e), "Tidak bisa di sisi itu");
        if (this.free) this.free--; else this.buy(me, "jalur", this.toll(m.e));
        this.lay(p, m.e, ev);
        this.crown(ev);
        break;
      }
      case "town":
        need(this.townSpots(p).includes(m.v), "Tidak bisa di titik itu");
        this.buy(me, "kampung");
        this.settle(p, m.v, ev);
        this.crown(ev);
        break;
      case "city":
        need(this.bigSpots(p).includes(m.v), "Bandar dibangun di atas kampungmu sendiri");
        this.buy(me, "bandar");
        this.towns.set(m.v, { p, big: true });
        ev.push(say("{p} bangun bandar besar", id));
        this.present(me, "bandar", "bandar baru", ev);
        break;
      case "buy":
        need(this.deck.length, "Kartunya sudah habis");
        this.buy(me, "kartu");
        me.cards.push({ id: this.deck.pop()!, turn: this.turnNo });
        me.bought++;
        ev.push(say("{p} beli kartu kabar", id));
        break;
      case "feast": {
        need(me.fish, "Kamu belum punya ikan");
        need(!this.feasted, "Panen pakai ikan cukup sekali tiap giliran");
        need(this.feasts(p).includes(m.tile), "Pilih petak yang ada kampung atau bandarmu");
        me.fish--; this.feasted = true;
        const got: Harvest[] = [];
        this.reap(m.tile, got, p);
        ev.push({ t: "yield", got, dry: [] }, say(`{p} pakai ikan, dapat ${list(got.reduce((a, g) => { a[g.good] += g.n; return a; }, none()))}`, id));
        this.lagMs = 900;
        break;
      }
      case "tend": {
        need(this.tends(p).includes(m.tile), this.now?.id === "sengketa" ? "Pilih petak lawan yang bukan petakmu" : "Pilih petakmu yang angkanya masih bisa naik");
        const was = this.map.num[m.tile], now = this.now!.id === "pupuk" ? richer(was) : poorer(was);
        this.renumber((n, c) => (c === m.tile ? now : n));
        this.tended = true;
        ev.push(say(`{p} ${now === richer(was) ? "memupuk" : "menggugat"} petak ${GOODS[this.map.good[m.tile]].toLowerCase()}: ${was} jadi ${now}`, id));
        this.lagMs = 900;
        break;
      }
      case "harpoon": {
        const k = this.ocean?.kraken;
        need(k, "Tidak ada gurita");
        need(!this.struck, "Memukul gurita cukup sekali tiap giliran");
        need(this.inReach(p), "Guritanya terlalu jauh dari kampung dan jalurmu");
        need(covers(me.goods, HARPOON), `Butuh ${list(HARPOON)} untuk tombaknya`);
        this.pay(me, HARPOON);
        this.struck = true;
        const hit = Math.min(k.hp, 1 + Math.floor(this.rng() * HARPOON_MAX));
        k.hp -= hit;
        me.coins = Math.min(COIN_MAX, me.coins + HARPOON_COINS);
        ev.push({ t: "gurita", p: id, tile: k.at, hit, hp: k.hp });
        if (k.hp) ev.push(say(`{p} menombak gurita, sisa ${k.hp}`, id));
        else { me.slain = (me.slain ?? 0) + 1; this.ocean!.kraken = null; ev.push(say(`{p} menumbangkan gurita raksasa, ${KRAKEN_POINTS} poin`, id)); }
        this.lagMs = 900;
        break;
      }
      case "order": {
        const want = this.royal?.want;
        need(this.extra.orders && want, "Belum ada pesanan raja");
        need(covers(me.goods, want), "Barangmu belum cukup untuk pesanan ini");
        this.pay(me, want);
        me.orders = (me.orders ?? 0) + 1;
        this.royal = null;
        ev.push(say(`{p} memenuhi pesanan raja, 1 poin`, id));
        break;
      }
      case "bank": {
        need(isGood(m.give) && isGood(m.get) && m.give !== m.get, "Pilih dua barang yang berbeda");
        const r = this.rate(p, m.give);
        need(me.goods[m.give] >= r, `Butuh ${r} ${GOODS[m.give].toLowerCase()}`);
        me.goods[m.give] -= r; me.goods[m.get]++; me.swaps++;
        ev.push(say(`{p} tukar ${r} ${GOODS[m.give].toLowerCase()} jadi 1 ${GOODS[m.get].toLowerCase()} di pasar`, id));
        break;
      }
      case "coin":
        need(isGood(m.get), "Pilih barangnya");
        need(me.coins >= this.coin, `Butuh ${this.coin} koin`);
        me.coins -= this.coin; me.goods[m.get]++;
        ev.push(say(`{p} beli 1 ${GOODS[m.get].toLowerCase()} pakai koin`, id));
        break;
      case "offer": {
        const { give, get } = m;
        need(isGoods(give) && isGoods(get) && total(give) > 0 && total(get) > 0 && give.every((n, i) => !n || !get[i]), "Isi barang yang diberi dan yang diminta");
        need(covers(me.goods, give), "Barangmu tidak cukup");
        need(this.offers < MAX_OFFERS, `Paling banyak ${MAX_OFFERS} tawaran tiap giliran`);
        this.offers++;
        this.trade = { give: [...give], get: [...get], yes: [], no: [] };
        this.enter("trade");
        return [say(`{p} menawar ${list(give)}, minta ${list(get)}`, id)];
      }
      case "send": {
        const to = this.players.findIndex((x) => x.id === m.to);
        need(this.extra.team && to >= 0 && to !== p && !this.foe(p, to), "Barang hanya bisa dikirim ke teman setim");
        need(!this.sent, "Kirim barang cukup sekali tiap giliran");
        need(isGoods(m.goods) && total(m.goods) > 0 && total(m.goods) <= SEND_MAX, `Pilih 1 sampai ${SEND_MAX} barang`);
        need(covers(me.goods, m.goods), "Barangmu tidak cukup");
        this.pay(me, m.goods);
        (m.goods as Goods).forEach((n, i) => { this.players[to].goods[i] += n; });
        this.sent = true;
        ev.push(say(`{p} kirim ${list(m.goods)} ke {q}`, id, this.players[to].id));
        break;
      }
      default: throw new RuleError("Pesan tidak dikenal");
    }
    this.seq++;
    return this.judge(ev);
  }
  private buy(p: Player, what: Build, price = this.cost(what)) { need(covers(p.goods, price), "Barangmu belum cukup"); this.pay(p, price); }

  private playCard(p: number, m: any): GameEvent[] {
    const me = this.players[p], at = me.cards.findIndex((c) => c.id === m.card && c.turn < this.turnNo), id = me.cards[at]?.id;
    need(id && id !== "pusaka", me.cards.some((c) => c.id === m.card) ? "Kartu yang baru dibeli dipakai mulai giliran depan" : "Kamu tidak punya kartu itu");
    need(!this.played, "Satu kartu tiap giliran");
    const ev = [say(`{p} pakai kartu ${CARDS[id].name}`, me.id)];
    if (id === "guling") {
      need(isGood(m.good) && isGood(m.good2) && m.good !== m.good2 && me.goods[m.good], "Pilih barang yang kamu punya, lalu barang gantinya");
      const n = me.goods[m.good];
      me.goods[m.good] = 0; me.goods[m.good2] += n;
      ev.push(say(`{p} mengubah ${n} ${GOODS[m.good].toLowerCase()} jadi ${GOODS[m.good2].toLowerCase()}`, me.id));
    }
    if (id === "gembok") me.safe = true;
    if (id === "bantuan") {
      const from = this.richer(p);
      need(from.length, "Tidak ada lawan yang poinnya lebih tinggi dan punya barang");
      for (const q of from) this.take(q, me, false);
      ev.push(say(`{p} dapat ${from.length} barang bantuan`, me.id));
    }
    if (id === "telik") {
      const q = this.spied(p);
      need(q, "Tidak ada lawan yang punya kartu");
      me.cards.push({ id: q.cards.splice(Math.floor(this.rng() * q.cards.length), 1)[0].id, turn: this.turnNo });
      ev.push(say("{p} mengambil 1 kartu dari {q}", me.id, q.id));
    }
    if (id === "muson") this.wind = true;
    if (id === "harta") {
      need(isGood(m.good) && isGood(m.good2), "Pilih dua barangnya");
      me.goods[m.good]++; me.goods[m.good2]++;
      ev.push(say(`{p} menggali 1 ${GOODS[m.good].toLowerCase()} dan 1 ${GOODS[m.good2].toLowerCase()}`, me.id));
    }
    if (id === "mandor") {
      need(this.routeSpots(p).length, "Tidak ada tempat lagi untuk jalur");
      this.free = Math.min(2, this.size.stock.jalur - this.routeCount(p));
    }
    if (id === "lumbung") {
      const n = Math.min(5, this.count(p, false) + this.count(p, true)), got = none();
      for (let k = 0; k < n; k++) got[Math.floor(this.rng() * GOODS.length)]++;
      this.give(me, got);
      ev.push(say(`{p} menerima ${list(got)} dari lumbung`, me.id));
    }
    if (id === "ekspedisi") {
      need(this.phase === "main", "Ekspedisi dipakai setelah lempar dadu");
      need(this.farSpots(p).includes(m.v), "Pilih titik di pulau yang belum kamu tinggali");
      this.buy(me, "kampung");
      this.settle(p, m.v, ev);
      this.crown(ev);
    }
    if (id === "panen") {
      need(this.farms(p).includes(m.tile), "Pilih petak yang ada kampung atau bandarmu");
      const got: Harvest[] = [];
      this.reap(m.tile, got);
      ev.push({ t: "yield", got, dry: [] }, say(`{p} panen raya di ${GOODS[this.map.good[m.tile]].toLowerCase()} ${this.map.num[m.tile]}`, me.id));
    }
    if (id === "upeti") {
      need(isGood(m.good), "Pilih barangnya");
      let n = 0;
      for (const [i, q] of this.players.entries()) if (this.foe(p, i)) { const k = Math.min(2, q.goods[m.good]); q.goods[m.good] -= k; n += k; }
      me.goods[m.good] += n; me.stolen += n;
      ev.push(say(`{p} terima upeti ${n} ${GOODS[m.good].toLowerCase()}`, me.id));
    }
    me.cards.splice(at, 1);
    this.played = true;
    if (id === "jaga") {
      me.guards++;
      if (me.guards >= GUARD_MIN && this.admiral !== p && (this.admiral === null || me.guards > this.players[this.admiral].guards)) { this.admiral = p; ev.push(say("{p} jadi Laksamana", me.id)); }
      this.back = this.phase;
      this.enter("pirate");
    } else this.seq++;
    return ev;
  }

  // ---------- bot ----------

  timeout(id: string): GameEvent[] {
    if (this.phase === "main") return this.act(id, { t: "end" });
    if (this.phase === "roll") return this.act(id, { t: "roll" });
    if (this.phase === "trade") return this.act(id, { t: id === this.turn ? "cancel" : "decline" });
    return this.bot(id);
  }

  /** Nilai titik untuk membangun: seberapa sering panen, barang yang belum dipunya, dan pelabuhan */
  private worth(p: number, v: number, st: Style = STYLE.sedang) {
    const mine = none();
    for (const [w, t] of this.towns) if (t.p === p) for (const c of this.grid.verts[w].cells) if (this.map.good[c] >= 0) mine[this.map.good[c]] += chance(this.map.num[c]);
    let n = 0;
    const seen = new Set<number>();
    for (const c of this.grid.verts[v].cells) {
      const g = this.map.good[c];
      if (g < 0) continue;
      // Isi kabut tidak diintip: dinilai rata-rata, ditambah barang penemuannya
      if (this.dim(c)) { n += 4; continue; }
      const k = chance(this.map.num[c]);
      n += k * (mine[g] ? 1 : st.fresh) * (seen.has(g) ? 0.8 : 1);
      seen.add(g);
    }
    if (this.ocean) for (const f of this.ocean.fish) if (this.grid.verts[v].cells.includes(f.c)) n += chance(f.n);
    const port = portAt(this.map, v), me = this.players[p], quest = me.done ? null : me.quest;
    if (port) n += st.port * (port.good < 0 ? 1.5 : mine[port.good] > 4 ? 3 : 0.8);
    if (quest === "pelabuhan" && port) n += 4;
    if (quest === "angka") { const known = new Set([...this.towns].flatMap(([w, t]) => (t.p === p ? this.grid.verts[w].cells.map((c) => this.map.num[c]) : []))); n += 1.5 * new Set(this.grid.verts[v].cells.filter((c) => !this.dim(c)).map((c) => this.map.num[c]).filter((x) => x && !known.has(x))).size; }
    if (!this.setup && !this.players[p].isles.has(islandAt(this.map, v))) n += st.isle;
    return n;
  }
  /** Sisi pertama menuju titik kosong terbaik, dihitung dari jaringan sendiri */
  private headFor(p: number, st: Style = STYLE.sedang): number | null {
    let best: { e: number; n: number } | null = null;
    const dist = new Map<number, { d: number; e: number }>(), queue: number[] = [];
    for (const v of this.reach(p)) if (this.linked(p, v)) { dist.set(v, { d: 0, e: -1 }); queue.push(v); }
    for (let v = queue.shift(); v !== undefined; v = queue.shift()) {
      const at = dist.get(v)!;
      if (at.d && this.roomy(v)) { const n = this.worth(p, v, st) / (at.d + st.near); if (!best || n > best.n) best = { e: at.e, n }; }
      const t = this.towns.get(v);
      if (at.d >= 4 || (t && this.foe(p, t.p))) continue;
      for (const e of this.grid.verts[v].edges) {
        const w = this.grid.edges[e].a === v ? this.grid.edges[e].b : this.grid.edges[e].a;
        if (this.routes.has(e) || dist.has(w) || !this.passable(e)) continue;
        dist.set(w, { d: at.d + 1, e: at.d ? at.e : e });
        // Harta dan kolam ikan juga layak didatangi. Jalur ke laut mahal ditunda
        if (this.ocean && seaEdge(this.map, e)) {
          const near = this.grid.edges[e].cells, n = (near.filter((c) => this.ocean!.loot.includes(c)).length * 14 + this.ocean.fish.filter((f) => near.includes(f.c) && !this.touches(p, f.c)).reduce((a, f) => a + chance(f.n), 0)) / (at.d + 1 + st.near);
          if (n && (!best || n > best.n)) best = { e: at.d ? at.e : e, n };
        }
        queue.push(w);
      }
    }
    return best && best.e;
  }
  /** Yang ingin dibangun, yang terpenting duluan */
  private wishes(p: number): Build[] {
    const out: Build[] = [];
    if (this.townSpots(p).length) out.push("kampung");
    if (this.bigSpots(p).length) out.push("bandar");
    if (!out.includes("kampung") && this.count(p, false) < this.size.stock.kampung && this.routeCount(p) < this.size.stock.jalur && this.headFor(p) !== null) out.push("jalur");
    if (this.deck.length) out.push("kartu");
    return out;
  }
  private lack(p: number, what: Build) { return this.cost(what).map((n, i) => Math.max(0, n - this.players[p].goods[i])); }

  private pickPirate(): object {
    const score = (tile: number) => this.grid.cells[tile].verts.reduce((a, v) => {
      const t = this.towns.get(v);
      return t ? a + chance(this.map.num[tile]) * (t.big ? 2 : 1) * (this.foe(this.cur, t.p) ? 1 + this.open(t.p) / 6 : -3) : a;
    }, this.victims(tile, this.cur).length ? 3 : 0) + this.rng();
    const tiles = this.map.island.flatMap((x, i) => (x >= 0 && i !== this.pirate && !this.dim(i) ? [i] : []));
    const tile = tiles.map((i) => ({ i, n: score(i) })).sort((a, b) => b.n - a.n)[0].i;
    const from = this.victims(tile, this.cur).sort((a, b) => Number(!!this.players[a].fish) - Number(!!this.players[b].fish) || this.open(b) - this.open(a))[0];
    return { t: "pirate", tile, from: this.players[from]?.id };
  }
  /** Barang yang paling tidak dibutuhkan dibuang duluan */
  private spare(p: number, n: number) {
    const left = [...this.players[p].goods], out = none(), want = this.cost(this.wishes(p)[0] ?? "kartu");
    for (let k = 0; k < n; k++) { const i = left.map((x, g) => (x ? x - want[g] * 1.5 : -99)).reduce((b, x, g, xs) => (x > xs[b] ? g : b), 0); left[i]--; out[i]++; }
    return out;
  }

  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    // Ronde yang dihidupkan lagi dari simpanan membawa peta yang belum dibekukan
    Object.freeze(this.map);
    const usual = this.habit(id, level === "sulit" ? STYLE.sulit : STYLE.sedang);
    if (slips(level, this.rng, 0.5)) {
      const p = this.at(id);
      if (this.phase === "town") return this.act(id, { t: "town", v: pickAny(this.townSpots(p), this.rng) });
      if (this.phase === "main") return this.act(id, { t: "end" });
    }
    if (level !== "sulit" || this.phase === "discard") return this.act(id, usual);
    return this.act(id, ponder(this, id, [usual, ...this.others(id, usual)], this.rng, { steps: 1600, depth: 45, habit: true, score: (g) => g.outlook(this.at(id)) }));
  }
  /** Pilihan lain yang layak dibandingkan dengan kebiasaan bot */
  private others(id: string, usual: object): object[] {
    const p = this.at(id), me = this.players[p], best = (vs: number[], n: number) => vs.map((v) => ({ v, n: this.worth(p, v) })).sort((a, b) => b.n - a.n).slice(0, n).map((x) => x.v), out: object[] = [];
    if (this.phase === "town") out.push(...best(this.townSpots(p), 5).map((v) => ({ t: "town", v })));
    else if (this.phase === "route") out.push(...this.routeSpots(p).map((e) => ({ t: "route", e })));
    else if (this.phase === "trade") { if (p === this.cur) return []; out.push({ t: "decline" }, ...(covers(me.goods, this.trade!.get) ? [{ t: "accept" }] : [])); }
    else if (this.phase === "main") {
      out.push({ t: "end" });
      if (this.royal && covers(me.goods, this.royal.want)) out.push({ t: "order" });
      if (covers(me.goods, this.cost("bandar"))) out.push(...best(this.bigSpots(p), 2).map((v) => ({ t: "city", v })));
      if (covers(me.goods, this.cost("kampung"))) out.push(...best(this.townSpots(p), 2).map((v) => ({ t: "town", v })));
      { const e = this.headFor(p); if (e !== null && covers(me.goods, this.toll(e)) && this.routeSpots(p).includes(e)) out.push({ t: "route", e }); }
      if (this.canHit(p)) out.push({ t: "harpoon" });
      { const tile = this.feasts(p).sort((a, b) => chance(this.map.num[b]) - chance(this.map.num[a]))[0]; if (tile !== undefined) out.push({ t: "feast", tile }); }
      if (covers(me.goods, this.cost("kartu")) && this.deck.length) out.push({ t: "buy" });
      // Menukar kelebihan ke bank untuk melengkapi yang kurang satu
      for (const w of this.wishes(p).slice(0, 3)) {
        const lack = this.lack(p, w), g = lack.findIndex((x) => x > 0);
        if (total(lack) !== 1) continue;
        if (me.coins >= this.coin) out.push({ t: "coin", get: g });
        const from = me.goods.findIndex((x, i) => i !== g && x - this.cost(w)[i] >= this.rate(p, i));
        if (from >= 0) out.push({ t: "bank", give: from, get: g });
      }
    } else if (this.phase === "roll") out.push({ t: "roll" });
    const seen = new Set([JSON.stringify(usual)]);
    return out.filter((m) => !seen.has(JSON.stringify(m)) && seen.add(JSON.stringify(m)));
  }
  /** Posisi p dibanding lawan terbaiknya, 0-1: poin, hasil panen, dan isi tangan */
  private outlook(p: number) {
    if (this.winner) return this.winners.includes(this.players[p].id) ? 1 : 0;
    const value = (q: number) => {
      let n = this.points(q) + total(this.players[q].goods) * 0.08 + this.players[q].coins * 0.04 + this.players[q].cards.length * 0.25 + this.length(q) * 0.05;
      const x = this.players[q];
      if (x.quest && !x.done) n += Math.min(1, this.progress(q, x.quest) / questGoal(x.quest, this.map.size));
      const kinds = new Set<number>();
      for (const [v, t] of this.towns) if (t.p === q) for (const c of this.grid.verts[v].cells) if (this.map.good[c] >= 0) { n += chance(this.map.num[c]) * (t.big ? 2 : 1) * 0.16; kinds.add(this.map.good[c]); }
      return n + kinds.size * 0.25;
    };
    const team = (q: number) => this.side(q).reduce((a, x) => a + value(x), 0);
    return 1 / (1 + Math.exp((Math.max(...this.players.map((_, q) => (this.foe(p, q) ? team(q) : -9))) - team(p)) / 1.6));
  }
  /** Isi tangan dan kartu lawan ditebak ulang; jumlahnya terlihat semua orang */
  blur(id: string, rng: Rng) {
    const foes = this.players.filter((_, q) => this.foe(this.at(id), q)), pool = shuffle([...this.deck, ...foes.flatMap((x) => x.cards.map((c) => c.id))], rng);
    // Yang menawar pasti punya barangnya, begitu juga yang sudah setuju
    const sure = (x: Player) => (!this.trade ? none() : x === this.players[this.cur] ? this.trade.give : this.trade.yes.includes(x.id) ? this.trade.get : none());
    const goods = shuffle(foes.flatMap((x) => x.goods.flatMap((n, g) => Array<number>(n - sure(x)[g]).fill(g))), rng);
    for (const x of foes) {
      for (const c of x.cards) c.id = pool.pop()!;
      const n = total(x.goods) - total(sure(x)); x.goods = [...sure(x)]; for (let k = 0; k < n; k++) x.goods[goods.pop()!]++;
    }
    this.deck = pool;
    // Isi kabut juga ditebak: petak yang tertutup diacak ulang di antara sesamanya
    if (this.fog?.size) {
      const at = [...this.fog], mix = shuffle([...at], rng), good = [...this.map.good], num = [...this.map.num];
      at.forEach((c, i) => { good[c] = this.map.good[mix[i]]; num[c] = this.map.num[mix[i]]; });
      this.map = { ...this.map, good, num };
    }
    // Misi lawan yang belum tuntas juga rahasia: ditebak dari yang belum terbuka dan memang belum terpenuhi
    if (this.extra.quests) {
      const open = shuffle(questsOf(this.map.size).filter((q) => !this.players.some((x) => (!foes.includes(x) || x.done) && x.quest === q)), rng);
      for (const x of foes) if (!x.done) x.quest = open.splice(Math.max(0, open.findIndex((q) => this.progress(this.at(x.id), q) < questGoal(q, this.map.size))), 1)[0];
    }
  }
  /** Langkah kebiasaan bot; bot tingkat Sulit memakainya sebagai pembanding */
  private habit(id: string, st: Style = STYLE.sedang): object {
    const p = this.players.findIndex((x) => x.id === id), me = this.players[p];
    const top = (vs: number[]) => vs.map((v) => ({ v, n: this.worth(p, v, st) + this.rng() * st.noise })).sort((a, b) => b.n - a.n)[0].v;
    switch (this.phase) {
      case "town": return { t: "town", v: top(this.townSpots(p)) };
      case "route": {
        // Arahkan ke titik kosong terbaik dua langkah dari kampung baru
        const far = (e: number) => { const w = this.grid.edges[e].a === this.placed ? this.grid.edges[e].b : this.grid.edges[e].a; return Math.max(0, ...this.grid.verts[w].near.map((x) => (this.roomy(x) ? this.worth(p, x, st) : 0))); };
        return { t: "route", e: this.routeSpots(p).map((e) => ({ e, n: far(e) })).sort((a, b) => b.n - a.n)[0].e };
      }
      case "discard": return { t: "discard", goods: this.spare(p, this.owe.get(id)!) };
      case "pirate": return this.pickPirate();
      case "trade": return this.botTrade(p);
      case "roll": {
        const hurt = this.pirate >= 0 && this.grid.cells[this.pirate].verts.some((v) => this.towns.get(v)?.p === p);
        return hurt && this.usable(me, "jaga") ? { t: "card", card: "jaga" } : { t: "roll" };
      }
    }
    if (this.free) { const e = this.headFor(p, st) ?? this.routeSpots(p)[0]; if (e !== undefined && this.routeSpots(p).includes(e)) return { t: "route", e }; if (this.routeSpots(p).length) return { t: "route", e: this.routeSpots(p)[0] }; }
    const wish = this.wishes(p), royal = this.royal?.want;
    if (royal && covers(me.goods, royal) && (this.sum(p) + 1 >= this.goal || !wish.some((w) => (w === "kampung" || w === "bandar") && covers(me.goods, this.cost(w))))) return { t: "order" };
    if (this.usable(me, "telik") && this.spied(p)) return { t: "card", card: "telik" };
    if (this.usable(me, "bantuan") && this.richer(p).length) return { t: "card", card: "bantuan" };
    if (this.usable(me, "guling")) {
      // Barang yang paling berlebih diubah kalau itu melengkapi bangunan
      for (const w of wish.slice(0, 2)) {
        const lack = this.lack(p, w), g = lack.findIndex((x) => x > 0), from = me.goods.findIndex((x, i) => i !== g && !this.cost(w)[i] && x >= lack[g]);
        if (g >= 0 && lack.filter(Boolean).length === 1 && from >= 0) return { t: "card", card: "guling", good: from, good2: g };
      }
    }
    if (this.usable(me, "harta")) { const lack = wish[0] ? this.lack(p, wish[0]) : none(), want = lack.flatMap((n, g) => Array<number>(n).fill(g)); return { t: "card", card: "harta", good: want[0] ?? 4, good2: want[1] ?? want[0] ?? 2 }; }
    if (this.usable(me, "lumbung") && total(me.goods) <= 5) return { t: "card", card: "lumbung" };
    if (this.usable(me, "ekspedisi") && covers(me.goods, this.cost("kampung")) && this.farSpots(p).length) return { t: "card", card: "ekspedisi", v: top(this.farSpots(p)) };
    if (this.usable(me, "mandor") && wish.includes("jalur") && this.headFor(p, st) !== null) return { t: "card", card: "mandor" };
    if (st.city && wish[0] === "kampung" && wish[1] === "bandar") wish.splice(0, 2, "bandar", "kampung");
    {
      // Pupuk: petak yang paling banyak hasilnya buat sendiri. Sengketa: yang paling merugikan pemimpin
      const gain = (c: number) => this.grid.cells[c].verts.reduce((a, v) => { const t = this.towns.get(v), k = t?.big ? 2 : 1; return t ? a + (this.foe(p, t.p) ? -k * (this.now!.id === "pupuk" ? 0.5 : 1 + this.open(t.p) / 6) : k) : a; }, 0) * (this.now!.id === "pupuk" ? 1 : -1);
      const tile = this.tends(p).sort((a, b) => gain(b) - gain(a))[0];
      if (tile !== undefined) return { t: "tend", tile };
    }
    const kraken = this.ocean?.kraken;
    if (kraken && this.canHit(p) && (kraken.hp <= HARPOON_MAX || me.goods[0] > 1 || this.touches(p, kraken.at))) return { t: "harpoon" };
    for (const w of wish) {
      if (w === "jalur") { const e = this.headFor(p, st); if (e !== null && covers(me.goods, this.toll(e)) && this.routeSpots(p).includes(e)) return { t: "route", e }; continue; }
      if (!covers(me.goods, this.cost(w))) continue;
      if (w === "kampung") return { t: "town", v: top(this.townSpots(p)) };
      if (w === "bandar") return { t: "city", v: top(this.bigSpots(p)) };
      if (total(me.goods) > st.card || (me.quest === "kabar" && !me.done) || !wish.includes("bandar")) return { t: "buy" };
    }
    const aim = wish[0];
    {
      // Ikan dipakai buat barang yang kurang; satu disimpan untuk menahan rampasan, kecuali langsung melengkapi bangunan
      const lack = aim ? this.lack(p, aim) : none(), gain = (c: number) => this.grid.cells[c].verts.reduce((a, v) => { const t = this.towns.get(v); return t?.p === p ? a + (t.big ? 2 : 1) : a; }, 0), n = (c: number) => Math.min(gain(c), lack[this.map.good[c]]) * 3 + gain(c);
      const tile = this.feasts(p).sort((a, b) => n(b) - n(a))[0];
      if (tile !== undefined && (me.fish! > 1 ? total(me.goods) < SAFE : total(lack) > 0 && gain(tile) >= total(lack) && lack[this.map.good[tile]] === total(lack))) return { t: "feast", tile };
    }
    if (this.usable(me, "jaga") && (me.guards >= 1 || total(me.goods) < 6)) return { t: "card", card: "jaga" };
    if (this.usable(me, "panen")) {
      const lack = aim ? this.lack(p, aim) : none(), yields = (c: number) => this.grid.cells[c].verts.reduce((a, v) => { const t = this.towns.get(v), k = t?.big ? 2 : 1; return t ? a + (this.foe(p, t.p) ? -k * 0.7 : k) : a; }, 0) + (lack[this.map.good[c]] ? 1 : 0);
      const tile = this.farms(p).sort((a, b) => yields(b) - yields(a))[0];
      if (yields(tile) >= 2) return { t: "card", card: "panen", tile };
    }
    for (const w of wish.slice(0, 2)) {
      const lack = this.lack(p, w), n = total(lack), g = lack.findIndex((x) => x > 0);
      if (!n) continue;
      if (this.usable(me, "muson") && me.goods.reduce((a, x, i) => a + Math.floor(Math.max(0, x - this.cost(w)[i]) / 2), 0) >= n) return { t: "card", card: "muson" };
      if (this.usable(me, "upeti") && this.players.reduce((a, q, i) => a + (this.foe(p, i) ? Math.min(2, q.goods[g]) : 0), 0) >= 2) return { t: "card", card: "upeti", good: g };
      // Hanya ditukar kalau sesudahnya barangnya lengkap, atau tangannya sudah kepenuhan
      const extra = me.goods.map((x, i) => Math.floor(Math.max(0, x - this.cost(w)[i]) / this.rate(p, i)));
      if (total(extra) + Math.floor(me.coins / this.coin) < n && total(me.goods) <= SAFE && me.coins < COIN_MAX) continue;
      if (me.coins >= this.coin) return { t: "coin", get: g };
      const from = extra.findIndex((x) => x > 0);
      if (from >= 0) return { t: "bank", give: from, get: g };
    }
    if (royal) {
      const lack = royal.map((n, i) => Math.max(0, n - me.goods[i])), g = lack.findIndex((x) => x > 0), from = me.goods.findIndex((x, i) => i !== g && x - royal[i] >= this.rate(p, i));
      if (total(lack) === 1 && me.coins >= this.coin) return { t: "coin", get: g };
      if (total(lack) === 1 && from >= 0) return { t: "bank", give: from, get: g };
    }
    if (this.usable(me, "gembok") && total(me.goods) >= SAFE) return { t: "card", card: "gembok" };
    const gift = this.gift(p, aim);
    if (gift) return gift;
    if (aim && !this.offers && this.rng() < st.offer) {
      const lack = this.lack(p, aim), g = lack.findIndex((x) => x > 0), over = me.goods.map((x, i) => x - this.cost(aim)[i]), s = over.indexOf(Math.max(...over));
      if (g >= 0 && total(lack) <= 2 && over[s] > 0 && s !== g) return { t: "offer", give: none().map((_, i) => Number(i === s)), get: none().map((_, i) => Number(i === g)) };
    }
    return { t: "end" };
  }
  /** Kiriman yang melengkapi bangunan teman, atau menyelamatkan tangan yang kepenuhan dari angka 7 */
  private gift(p: number, aim?: Build): object | null {
    if (!this.extra.team || this.sent) return null;
    const me = this.players[p], keep = aim ? this.cost(aim) : none(), over = me.goods.map((x, i) => Math.max(0, x - keep[i]));
    for (const q of this.side(p)) {
      if (q === p) continue;
      for (const w of this.wishes(q).slice(0, 2)) { const lack = this.lack(q, w), n = total(lack); if (n && n <= SEND_MAX && covers(over, lack)) return { t: "send", to: this.players[q].id, goods: lack }; }
    }
    const to = this.side(p).filter((q) => q !== p).sort((a, b) => total(this.players[a].goods) - total(this.players[b].goods))[0], n = Math.min(SEND_MAX, total(me.goods) - SAFE, SAFE - total(this.players[to].goods), total(over));
    if (n <= 0) return null;
    const goods = none();
    for (let k = 0; k < n; k++) { const i = over.indexOf(Math.max(...over)); over[i]--; goods[i]++; }
    return { t: "send", to: this.players[to].id, goods };
  }
  private usable(p: Player, id: CardId) { return !this.played && p.cards.some((c) => c.id === id && c.turn < this.turnNo); }
  private botTrade(p: number): object {
    const t = this.trade!;
    if (p === this.cur) return { t: "deal", p: [...t.yes].sort((a, b) => Number(this.foe(p, this.at(a))) - Number(this.foe(p, this.at(b))) || this.shown(this.at(a)) - this.shown(this.at(b)))[0] };
    const me = this.players[p], after = me.goods.map((n, i) => n - t.get[i] + t.give[i]);
    // Yang hampir menang tidak dibantu
    let ok = covers(me.goods, t.get) && (!this.foe(p, this.cur) || this.shown(this.cur) < this.goal - 2);
    if (ok) {
      const gap = (goods: Goods) => Math.min(...this.wishes(p).map((w) => total(this.cost(w).map((n, i) => Math.max(0, n - goods[i])))));
      const now = gap(me.goods), then = gap(after);
      ok = then < now || (then === now && total(t.give) > total(t.get));
    }
    return { t: ok ? "accept" : "decline" };
  }
  private task(p: number) { const x = this.players[p]; return x.quest ? { id: x.quest, have: this.progress(p, x.quest), n: questGoal(x.quest, this.map.size), done: x.done } : null; }
  private at(id: string) { return this.players.findIndex((p) => p.id === id); }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.at(id);
    if (p < 0) return { cards: 0, called: false, score: "" };
    return { cards: total(this.players[p].goods), called: false, score: `${this.winner ? this.points(p) : this.open(p)} poin` };
  }
  view(id: string): Omit<RempahView, "remainingMs" | "totalMs"> {
    const p = this.at(id), me = this.players[p], mine = p === this.cur && !this.winner, main = mine && this.phase === "main";
    const afford = (w: Build) => main && covers(me.goods, this.cost(w));
    return {
      kind: "rempah", turn: this.turn, winner: this.winner, winners: this.winners, phase: this.phase, goal: this.goal, turnNo: this.turnNo, round: this.round, map: this.fog?.size ? { ...this.map, good: this.map.good.map((g, c) => (this.dim(c) ? -1 : g)), num: this.map.num.map((n, c) => (this.dim(c) ? 0 : n)) } : this.map, fog: [...(this.fog ?? [])],
      order: this.royal ? { want: this.royal.want, left: Math.max(1, ORDER_LAST - (this.round - this.royal.since)), can: main && covers(me.goods, this.royal.want) } : null, dice: this.dice, pirate: this.pirate, deck: this.deck.length,
      ocean: this.ocean ? { ...this.ocean, hit: main && this.canHit(p) } : null,
      towns: [...this.towns].map(([v, t]) => ({ v, p: this.players[t.p].id, big: t.big })),
      routes: [...this.routes].map(([e, q]) => ({ e, p: this.players[q].id })),
      players: this.players.map((x, i) => ({
        id: x.id, goods: total(x.goods), coins: x.coins, fish: x.fish ?? 0, cards: x.cards.length, guards: x.guards, points: this.winner ? this.points(i) : this.open(i), bonus: x.bonus,
        length: this.length(i), longest: this.longest === i, admiral: this.admiral === i, owes: this.owe.get(x.id) ?? 0, safe: !!x.safe,
        quest: x.quest && (x.done || this.winner) ? { id: x.quest, done: x.done } : null,
      })),
      hand: me ? [...me.goods] : none(),
      cards: me ? me.cards.map((c) => ({ id: c.id, ready: this.fits(p, c.id) && c.turn < this.turnNo && !this.played && mine && (this.phase === "main" || this.phase === "roll") })) : [],
      secret: me ? this.sum(p) - this.shown(p) : 0,
      rates: GOODS.map((_, g) => (me ? this.rate(p, g) : 4)),
      spots: {
        town: mine && (this.phase === "town" || this.phase === "main") ? this.townSpots(p) : [],
        city: main ? this.bigSpots(p) : [],
        route: mine && (this.phase === "route" || this.phase === "main") ? this.routeSpots(p) : [],
        feast: main ? this.feasts(p) : [],
        tend: main ? this.tends(p) : [],
        expedition: main ? this.farSpots(p) : [],
      },
      free: mine ? this.free : 0,
      can: { roll: mine && this.phase === "roll", end: main, jalur: main && (this.free > 0 || (this.ocean ? this.routeSpots(p).some((e) => covers(me.goods, this.toll(e))) : covers(me.goods, this.cost("jalur")))), kampung: afford("kampung"), bandar: afford("bandar"), kartu: afford("kartu") && this.deck.length > 0, offer: main && this.offers < MAX_OFFERS, send: main && this.extra.team && !this.sent },
      mates: me ? this.side(p).filter((q) => q !== p).map((q) => ({ id: this.players[q].id, goods: [...this.players[q].goods], cards: this.players[q].cards.map((c) => c.id), quest: this.task(q) })) : [],
      extra: this.extra, now: this.now, next: this.next,
      quest: me ? this.task(p) : null,
      wind: mine && this.wind,
      trade: this.trade && { by: this.turn, ...this.trade, wait: this.waiting },
    };
  }
  recap(ids: string[]) {
    const at = ids.map((id) => this.at(id)), often = this.rolls.indexOf(Math.max(...this.rolls));
    return {
      rows: [
        { label: "Kampung", v: at.map((p) => this.count(p, false)) }, { label: "Bandar", v: at.map((p) => this.count(p, true)) },
        { label: "Jalur terpanjang", v: at.map((p) => this.length(p)) }, { label: "Kapal jaga", v: at.map((p) => this.players[p].guards) },
        { label: "Pulau baru dirintis", v: at.map((p) => this.players[p].bonus) }, { label: "Kartu pusaka", v: at.map((p) => this.points(p) - this.open(p)) },
        { label: "Barang dihasilkan", v: at.map((p) => this.players[p].got) }, { label: "Barang dirampas", v: at.map((p) => this.players[p].stolen) }, { label: "Barter", v: at.map((p) => this.players[p].deals) },
        ...(this.extra.orders ? [{ label: "Pesanan raja", v: at.map((p) => this.players[p].orders ?? 0) }] : []),
        ...(this.extra.sea ? [{ label: "Harta hanyut", v: at.map((p) => this.players[p].loot ?? 0) }] : []),
        ...(this.extra.wild ? [{ label: "Gurita ditumbangkan", v: at.map((p) => this.players[p].slain ?? 0) }] : []),
        ...(this.extra.quests ? [{ label: "Poin misi", v: at.map((p) => (this.players[p].done ? QUEST_POINTS : 0)) }] : []),
      ],
      facts: [
        { label: "Peta", text: `${this.map.name}, ${Math.max(1, this.round)} putaran`, p: "", q: "" },
        ...(this.best.n ? [{ label: "Panen terbesar", text: `{p}, ${this.best.n} barang sekaligus`, p: this.best.p, q: "" }] : []),
        ...(this.rolls[often] ? [{ label: "Angka paling sering", text: `${often}, keluar ${this.rolls[often]} kali`, p: "", q: "" }] : []),
      ],
    };
  }
}

const isGood = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) < GOODS.length;
const isGoods = (x: unknown): x is Goods => Array.isArray(x) && x.length === GOODS.length && x.every((n) => Number.isInteger(n) && n >= 0 && n <= 999);
const list = (g: Goods) => g.flatMap((n, i) => (n ? [`${n} ${GOODS[i].toLowerCase()}`] : [])).join(" + ");
