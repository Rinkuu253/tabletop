// Monopoly, 40 petak. Selesai setelah sekian putaran (kekayaan terbesar menang) atau saat tinggal satu pemain.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import {
  ACTIONS, buildCost, CARD_MS, PAY_MS, TURN_MS, builtCost, DRY, heat, JAIL, KILAT, LANDMARK, levelName, MAX_LEVEL, OPEN_TAKE, PALAK, rentOf, kilatWorth, saleOf, SIZE, stationRent, stepMs, takeoverOf, THEMES, utilRent, NEWS_EVERY, NEWS_LAST, newsBuild, newsRent,
  gateTo, hidden0, MINI, PRIZES, SHOP_PRICE, TOUR_FEE, LAVA_FEE, RAID, LOOT, LOOT_GROW, BITE_FEE,
  type ActionId, type Cells, type Effect, type Length, type PrizeId, type Theme, type ThemeId, type Tile,
} from "./juragan-data.js";
import { slips } from "./ponder.js";
import type { GameEvent, JuraganView, RecapView } from "./protocol.js";

interface Player {
  id: string; pos: number; cash: number; jailed: boolean; tries: number; out: boolean;
  /** Pinjaman sudah dipakai; sekali seumur permainan */
  loaned: boolean;
  /** Kartu aksi yang disimpan */
  card: ActionId | null;
  /** Sewa petaknya dobel sampai gilirannya lagi; giliran berikutnya dilewati */
  boost: boolean; skip: boolean;
}
interface Own { p: number; level: number }
/** Tukar petak: `by` memberi give dan (kalau cash > 0) uang, menerima get dan (kalau cash < 0) uang */
interface Deal { by: number; to: number; give: number[]; get: number[]; cash: number }
const MAX_ASKS = 2, MAX_TILES = 4;
/** Keadaan papan hidup */
interface Live {
  /** Petak yang belum pernah diinjak */
  hidden: number[];
  /** Petak yang jadi lava: sisa kejadian sebelum jadi tanah baru, warna dan harga aslinya */
  molten: Record<number, { left: number; group: number; price: number }>;
  /** Diberi tanda, jadi lava di kejadian berikutnya */
  warn: number[];
  /** Warna yang lagi ramai (sewa 2x), -1 = tidak ada */
  hot: number;
  tickets: number[];
  /** Boleh pergi ke mana saja di gilirannya */
  tour: boolean[];
  boss: { hp: number; max: number };
  risen: number;
  /** Bajak laut: letak harta dan isinya */
  treasure: number; loot: number;
  /** Zombie: lahan yang tertular (paling lama duluan), dan siapa yang tergigit */
  sick: number[]; bitten: boolean[];
}
const BOSS_HP = 20, ARCADE_EVERY = 3, GUNUNG_EVERY = 2, DUNGEON_EVERY = 4, MAX_MOLTEN = 6, ZOMBIE_EVERY = 2, MAX_SICK = 10, ORBIT_EVERY = 2, ORBIT_STEP = 3;
/** Serangan yang bisa dibatalkan korbannya dengan kartu Tolak */
interface Attack { kind: "takeover" | ActionId; victim: number; tile: number | null; cost: number }

/** Uang yang disisakan bot setelah membangun, membeli petak, mengambil alih, dan melengkapi warna; dan jarak putaran antar tawaran tukar petak */
export interface Style { build: number; buy: number; take: number; close: number; nag: number; /** Mencari tukaran apa saja yang menguntungkan, bukan cuma yang melengkapi warna */ sly: boolean }
export const STYLE: Record<"sedang" | "sulit", Style> = { sedang: { build: 150, buy: 150, take: 150, close: 60, nag: 4, sly: false }, sulit: { build: 150, buy: 150, take: 150, close: 60, nag: 2, sly: true } };

export class Juragan implements Game {
  seq = 0;
  winner: string | null = null;
  phase: JuraganView["phase"] = "roll";
  round = 1;
  dice: [number, number] | null = null;
  pot = 0;
  lagMs = 0;
  pauseMs = 0;
  /** Permainan sudah berakhir; pemenangnya diumumkan setelah pion terakhir berhenti */
  private closing = false;
  /** null = main sampai tinggal satu pemain */
  readonly rounds: number | null;
  cur = 0;
  players: Player[];
  own: Record<number, Own> = {};
  /** Tagihan yang belum sanggup dibayar pemain di giliran ini. to null = kas */
  private debt: { n: number; to: number | null } | null = null;
  /** Sewa yang menunggu keputusan: bayar penuh, atau pakai kartu */
  private due: { n: number; to: number } | null = null;
  private fresh: ActionId | null = null;
  private attack: Attack | null = null;
  private built = false;
  private bought: number[] = [];
  private doubles = 0;
  private again = false;
  /** Jalan lagi karena kartu, bukan karena angka kembar */
  private treat = false;
  /** Isi tiap tumpukan di T.decks. Angka = kartu pasif, teks = kartu aksi */
  decks: (number | ActionId)[][];
  private lastCard: string | null = null;
  private ev: GameEvent[] = [];
  /** Tawaran tukar petak yang menunggu jawaban, dan berapa kali pemain ini sudah menawar di gilirannya */
  private deal: Deal | null = null;
  private asked = 0;
  /** Putaran terakhir tiap bot menawar, supaya tidak cerewet */
  private nagged: number[];
  private news: { i: number; until: number } | null = null;
  private upcoming: number[] = [];
  /** Catatan untuk halaman hasil */
  private lease: number | null = null;
  private worths: number[][];
  private tally: Record<"paid" | "got" | "built" | "taken" | "traded", number[]>;
  private income: Record<number, number> = {};
  private priciest: { n: number; from: number; to: number; tile: number } | null = null;
  private first: number;
  /** Isi papan hidup saat ini; kosong di tema biasa */
  private grid?: Tile[];
  private names?: string[];
  live?: Live;
  get clockMs() { return this.phase === "react" ? 12_000 : this.phase === "trade" ? 20_000 : this.phase === "mini" ? 30_000 : 25_000; }

  constructor(ids: string[], readonly theme: ThemeId, first: number, private rng: Rng, length: Length = "30") {
    this.rounds = length === "x" ? null : Number(length);
    need(ids.length >= 2 && ids.length <= 4, "Monopoly untuk 2-4 pemain");
    this.players = ids.map((id) => ({ id, pos: 0, cash: this.T.start, jailed: false, tries: 0, out: false, loaned: false, card: null, boost: false, skip: false }));
    this.cur = this.first = first % ids.length;
    this.decks = this.T.decks.map(() => []);
    const zero = () => ids.map(() => 0);
    this.nagged = zero();
    if (this.T.live) this.raise();
    if (this.rounds === KILAT.rounds) this.dealTiles();
    this.worths = ids.map((_, p) => [this.worth(p)]);
    this.tally = { paid: zero(), got: zero(), built: zero(), taken: zero(), traded: zero() };
  }

  /** Kilat: satu petak acak dari tiap kelas harga, sisanya uang */
  private dealTiles() {
    for (const groups of KILAT.deal) {
      const pool = shuffle(this.B.flatMap((t, i) => (t.t === "prop" && groups.includes(t.group) ? [i] : [])), this.rng);
      this.players.forEach((_, p) => { this.own[pool[p]] = { p, level: 0 }; if (this.live) this.live.hidden = this.live.hidden.filter((i) => i !== pool[p]); });
    }
    this.players.forEach((x, p) => { x.cash = kilatWorth(this.T) - this.assets(p).land; });
  }

  get turn() { return this.players[this.cur].id; }
  get actors() { return this.winner || this.closing ? [] : [this.phase === "react" ? this.players[this.attack!.victim].id : this.phase === "trade" ? this.players[this.deal!.to].id : this.turn]; }
  private get T() { return THEMES[this.theme]; }
  private get B() { return this.grid ?? this.T.board; }
  private get N() { return this.names ?? this.T.tiles; }
  private price(i: number) { const t = this.B[i]; return "price" in t ? t.price : 0; }
  private group(i: number) {
    const t = this.B[i];
    if (t.t === "prop") return this.B.flatMap((x, j) => (x.t === "prop" && x.group === t.group ? [j] : []));
    return this.B.flatMap((x, j) => (x.t === t.t ? [j] : []));
  }
  private full(i: number, p: number) {
    const t = this.B[i], held = this.group(i).filter((j) => this.own[j]?.p === p).length;
    return held === (t.t === "prop" ? this.T.sizes[t.group] : this.group(i).length);
  }
  private hot(i: number) { const t = this.B[i]; return t.t === "prop" && t.group === this.live?.hot ? 2 : 1; }
  /** Pengali sewa saat ini */
  get heat() { return this.rounds === null ? heat(this.round) : 1; }
  rent(i: number): number { return this.live?.sick?.includes(i) ? 0 : this.lasting(i) * newsRent(this.T, this.newsFx, i); }
  private lasting(i: number) { return this.base(i) * this.heat * this.hot(i) * (this.own[i] && this.players[this.own[i].p].boost ? 2 : 1); }
  private get newsFx() { return this.news && this.T.news[this.news.i].fx; }
  private cost(i: number, level: number) { return buildCost(this.price(i), level) * newsBuild(this.newsFx); }
  private base(i: number): number {
    const o = this.own[i];
    if (!o) return 0;
    const held = () => this.group(i).filter((j) => this.own[j]?.p === o.p).length;
    if (this.B[i].t === "station") return stationRent(held());
    if (this.B[i].t === "util") return utilRent(held()) * (this.dice ? this.dice[0] + this.dice[1] : 7);
    return rentOf(this.price(i), o.level, this.full(i, o.p));
  }
  /** Rincian kekayaan: uang, harga petak, biaya bangunan */
  assets(p: number) {
    let land = 0, build = 0;
    for (const [i, o] of Object.entries(this.own)) if (o.p === p) { land += this.price(+i); build += builtCost(this.price(+i), o.level); }
    return { land, build };
  }
  worth(p: number) { const { land, build } = this.assets(p); return this.players[p].cash + land + build; }
  private assetsOf(p: number) { return Object.keys(this.own).map(Number).filter((i) => this.own[i].p === p); }
  private takeoverCost(i: number) { return takeoverOf(Math.max(this.lasting(i), this.rent(i))); }
  /** Satu tingkat tiap giliran, dan lahan yang baru dibeli belum boleh dibangun di giliran yang sama */
  private canBuild(i: number, p: number) {
    const o = this.own[i];
    return !this.built && !this.bought.includes(i) && o?.p === p && this.B[i].t === "prop" && o.level < MAX_LEVEL && this.players[p].cash >= this.cost(i, o.level + 1);
  }
  private sites(p: number) { return this.B.flatMap((_, i) => (this.canBuild(i, p) ? [i] : [])); }
  private canRush(p: number) { const o = this.own[this.players[p].pos]; return o?.p === p && this.players[p].card === "kilat" && o.level + 2 <= MAX_LEVEL; }
  /** Petak lawan tempat p berdiri bisa diambil dengan kartu yang dia simpan */
  private cardTakes(p: number) {
    const o = this.own[this.players[p].pos], c = this.players[p].card;
    return !!o && o.p !== p && this.B[this.players[p].pos].t === "prop" && (o.level === LANDMARK ? c === "ambilmark" : c === "ambil3");
  }
  /** Kartu di tangan yang dimainkan sebelum lempar dadu */
  private playable(p: number) {
    const me = this.players[p], foes = this.players.some((x, q) => q !== p && !x.out);
    switch (me.card) {
      case "bebas": return me.jailed;
      case "langkah": return !me.jailed;
      case "gusur": return this.razeable(p).length > 0;
      case "palak": case "lapor": return foes;
      default: return false;
    }
  }
  private razeable(p: number) { return Object.entries(this.own).flatMap(([i, o]) => (o.p !== p && o.level > 0 && o.level < LANDMARK ? [+i] : [])); }

  // ---------- uang ----------

  /** Satu-satunya tempat uang berpindah, supaya layar bisa memperlihatkannya. null = bank */
  private flow(from: number | null, to: number | null, n: number) {
    if (n <= 0) return;
    if (from !== null) this.players[from].cash -= n;
    if (to !== null) this.players[to].cash += n;
    this.ev.push({ t: "pay", p: from === null ? "" : this.players[from].id, q: to === null ? "" : this.players[to].id, n });
    this.lagMs += PAY_MS;
  }
  /** Bayar seadanya; tidak pernah membuat bangkrut */
  private give(p: number, n: number, to: number | null) {
    const paid = Math.min(this.players[p].cash, n);
    this.flow(p, to, paid);
    if (to === null) this.pot += paid;
    else if (this.lease !== null) {
      this.tally.paid[p] += paid; this.tally.got[to] += paid;
      this.income[this.lease] = (this.income[this.lease] ?? 0) + paid;
      if (paid > (this.priciest?.n ?? 0)) this.priciest = { n: paid, from: p, to, tile: this.lease };
    }
  }
  /** Tagihan pemain yang sedang jalan. Kalau uangnya kurang dia memilih sendiri: jual petak, atau pinjam. */
  private pay(p: number, n: number, to: number | null) {
    const me = this.players[p];
    if (me.cash >= n) return this.give(p, n, to);
    const most = me.cash + this.assetsOf(p).reduce((a, i) => a + saleOf(this.base(i)), 0);
    if (!me.loaned || most >= n) { this.debt = { n, to }; this.phase = "debt"; return; }
    // Dijual semua pun tidak cukup dan pinjaman sudah dipakai: uangnya habis untuk penagih, petaknya kembali ke bank (di settle)
    this.give(p, n, to);
    me.out = true;
    this.ev.push(to === null ? say("{p} bangkrut", me.id) : say("{p} bangkrut, semua uangnya untuk {q}", me.id, this.players[to].id));
  }
  private charge(p: number, n: number, to: number) {
    this.ev.push(say(`{p} bayar sewa ${n} ke {q}`, this.players[p].id, this.players[to].id));
    this.lease = this.players[p].pos;
    this.pay(p, n, to);
    this.offerTakeover(p);
  }
  /** Setelah urusan sewa, petaknya boleh diambil alih beserta bangunannya */
  private offerTakeover(p: number) {
    const i = this.players[p].pos, o = this.own[i];
    if (this.phase !== "roll" || this.players[p].out || this.B[i].t !== "prop" || !o || o.p === p) return;
    if ((o.level <= OPEN_TAKE && this.players[p].cash >= this.takeoverCost(i)) || this.cardTakes(p)) this.phase = "offer";
  }
  private settleDebt(id: string, m: any) {
    const p = this.cur, me = this.players[p], { n, to } = this.debt!;
    if (m?.t === "sellauto") {
      const plan = this.salePlan();
      need(plan, "Dijual semua pun tidak cukup");
      for (const tile of plan.tiles) this.settleDebt(id, { t: "sell", tile });
      return;
    }
    if (m?.t === "loan") {
      need(!me.loaned, "Pinjaman cuma sekali");
      me.loaned = true;
      this.ev.push(to === null ? say("{p} pinjam, uangnya habis", id) : say("{p} pinjam, semua uangnya untuk {q}", id, this.players[to].id));
      this.give(p, n, to);
    } else {
      need(m?.t === "sell" && Number.isInteger(m.tile) && this.own[m.tile]?.p === p, "Pilih petak yang dijual, atau pinjam");
      const got = saleOf(this.base(m.tile)); // tanpa pengali akhir permainan, supaya uang baru tidak terus tercetak
      delete this.own[m.tile];
      this.ev.push(say(`{p} jual ${this.N[m.tile]} ${got}`, id));
      this.flow(null, p, got);
      if (me.cash < n && !me.loaned) { this.seq++; return; }
    }
    this.debt = null;
    this.phase = "roll";
    if (m.t === "sell") {
      this.pay(p, n, to); // masih kurang: tagihannya muncul lagi, atau bangkrut kalau sudah tidak tertolong
      if (this.debt) { this.seq++; return; }
      if (!me.out) { this.ev.push(to === null ? say(`{p} lunas ${n}`, id) : say(`{p} lunas ${n} ke {q}`, id, this.players[to].id)); if (to !== null) this.offerTakeover(p); }
    }
    this.settle();
  }

  // ---------- kartu aksi ----------

  private useCard(p: number) {
    const c = this.players[p].card!;
    this.players[p].card = null;
    this.ev.push(say(`{p} pakai kartu ${ACTIONS[c].name}`, this.players[p].id));
    return c;
  }
  /** Kalau korbannya memegang Tolak, dia ditanya dulu */
  private strike(a: Attack) {
    if (this.players[a.victim].card === "tolak") { this.attack = a; this.phase = "react"; this.seq++; return; }
    this.hit(a);
  }
  private hit(a: Attack) {
    const p = this.cur, me = this.players[p], foe = this.players[a.victim];
    switch (a.kind) {
      case "takeover": case "ambil3": case "ambilmark": {
        const i = a.tile!;
        this.ev.push(say(`{p} ambil alih ${this.N[i]} dari {q}`, me.id, foe.id));
        this.flow(p, a.victim, a.cost);
        this.tally.taken[p]++;
        this.own[i] = { p, level: this.own[i].level };
        // Putaran pertama cuma dapat tanahnya; mulai putaran kedua boleh langsung dibangun
        if (this.round < 2) this.bought.push(i);
        break;
      }
      case "palak": {
        const n = Math.min(PALAK, foe.cash);
        this.ev.push(say(`{p} palak ${n} dari {q}`, me.id, foe.id));
        this.flow(a.victim, p, n);
        break;
      }
      case "lapor": this.toJail(a.victim); break;
      case "gusur": this.own[a.tile!].level--; this.ev.push(say(`{p} gusur satu ${this.T.house} {q} di ${this.N[a.tile!]}`, me.id, foe.id)); break;
    }
    this.afterStrike(a);
  }
  private afterStrike(a: Attack) {
    this.attack = null;
    this.phase = "roll";
    // Ambil alih menutup langkah; kartu lain dimainkan sebelum lempar dadu, jadi gilirannya masih jalan
    if (!["takeover", "ambil3", "ambilmark"].includes(a.kind)) { this.seq++; return; }
    if (this.canBuild(a.tile!, this.cur)) this.phase = "offer";
    this.settle();
  }
  private playCard(p: number, m: any) {
    need(this.playable(p), "Kartumu belum bisa dipakai sekarang");
    const me = this.players[p], foe = this.players.findIndex((x) => x.id === m.target);
    switch (me.card) {
      case "bebas": this.useCard(p); me.jailed = false; this.ev.push(say("{p} bebas", me.id)); this.seq++; return;
      case "langkah":
        need(Number.isInteger(m.steps) && m.steps >= 1 && m.steps <= 6, "Pilih 1 sampai 6 langkah");
        this.useCard(p); this.again = false; this.lastCard = null; this.move(p, m.steps); this.settle(); return;
      case "gusur":
        need(Number.isInteger(m.tile) && this.razeable(p).includes(m.tile), "Pilih petak lawan yang ada rumahnya");
        this.useCard(p); return this.strike({ kind: "gusur", victim: this.own[m.tile].p, tile: m.tile, cost: 0 });
      case "palak": case "lapor":
        need(foe >= 0 && foe !== p && !this.players[foe].out, "Pilih pemainnya");
        return this.strike({ kind: this.useCard(p), victim: foe, tile: null, cost: 0 });
    }
  }
  private anyAction() {
    const acts = (Object.keys(ACTIONS) as ActionId[]).flatMap((a) => new Array<ActionId>(ACTIONS[a].n).fill(a));
    return acts[Math.floor(this.rng() * acts.length)];
  }
  /** Isi satu tumpukan. Di papan dengan dua tumpukan kartu pasifnya lebih banyak, jadi tiap kartu aksi cukup selembar per tumpukan. */
  private fill(deck: number) {
    const acts = (Object.keys(ACTIONS) as ActionId[]).flatMap((a) => new Array<ActionId>(this.T.decks.length > 1 ? 1 : ACTIONS[a].n).fill(a));
    return shuffle<number | ActionId>([...this.T.cards.flatMap((c, i) => (c.deck === deck ? [i] : [])), ...acts], this.rng);
  }
  private draw(p: number, deck: number) {
    const me = this.players[p];
    if (!this.decks[deck].length) this.decks[deck] = this.fill(deck);
    const c = this.decks[deck].pop()!;
    this.lagMs += CARD_MS + 200;
    this.lastCard = typeof c === "number" ? this.T.cards[c].text : "Dapat kartu aksi";
    this.ev.push({ t: "card", p: me.id, text: this.lastCard, deck });
    if (typeof c === "number") this.effect(p, this.T.cards[c].fx); else this.gain(p, c);
  }
  /** Isinya rahasia: orang lain cuma tahu dia dapat kartu */
  private gain(p: number, c: ActionId) {
    this.ev.push(say("{p} dapat kartu aksi", this.players[p].id));
    if (!this.players[p].card) this.players[p].card = c; else { this.fresh = c; this.phase = "swap"; }
  }
  /** Rumah di petak termahal p roboh satu; landmark aman */
  private shake(p: number) {
    const i = this.assetsOf(p).filter((x) => this.own[x].level > 0 && this.own[x].level < LANDMARK).sort((a, b) => this.price(b) - this.price(a))[0];
    if (i === undefined) return;
    this.own[i].level--;
    this.ev.push(say(`{p} kehilangan satu ${this.T.house} di ${this.N[i]}`, this.players[p].id));
  }

  // ---------- papan hidup ----------

  private raise() {
    const zero = this.players.map(() => 0);
    this.grid = this.T.board.slice();
    this.names = this.T.tiles.slice();
    this.live = { hidden: hidden0(this.T), molten: {}, warn: [], hot: -1, tickets: zero.slice(), tour: zero.map(() => false), boss: { hp: BOSS_HP, max: BOSS_HP }, risen: 0, treasure: -1, loot: LOOT, sick: [], bitten: zero.map(() => false) };
    if (this.T.live === "bajak") this.bury();
    // Di dungeon isi petak selain lahan dan stasiun diacak tiap permainan
    if (this.T.live === "dungeon") this.shuffleRooms(this.live.hidden.filter((i) => !this.price(i)));
  }
  // Bajak laut
  private bury() {
    const at = this.B.flatMap((_, i) => (i % 10 && i !== this.live!.treasure && !this.players.some((x) => x.pos === i) ? [i] : []));
    this.live!.treasure = at[Math.floor(this.rng() * at.length)];
  }
  private dig(p: number) {
    const live = this.live!, n = live.loot;
    this.alert("Harta karun!", `Dapat ${n}. Harta berikutnya dikubur di tempat lain`, true);
    this.ev.push(say(`{p} menggali harta karun, dapat ${n}`, this.players[p].id));
    this.flow(null, p, n);
    live.loot = LOOT;
    this.bury();
  }
  /** Menyalip atau menyusul kapal lawan: rampas sebagian uangnya */
  private raid(p: number, from: number, steps: number) {
    this.players.forEach((x, q) => {
      const ahead = (x.pos - from + SIZE) % SIZE;
      if (q === p || x.out || x.jailed || !ahead || ahead > steps) return;
      const n = Math.min(RAID, x.cash);
      if (!n) return;
      this.ev.push(say(`{p} merampok {q}, dapat ${n}`, this.players[p].id, x.id));
      this.give(q, n, p);
    });
  }
  // Zombie
  private cure(p: number) {
    if (!this.live!.bitten[p]) return;
    this.live!.bitten[p] = false;
    this.ev.push(say("{p} sembuh dari gigitan", this.players[p].id));
  }
  private infect(i: number) {
    const sick = this.live!.sick;
    if (sick.includes(i)) return;
    sick.push(i);
    if (sick.length > MAX_SICK) sick.shift();
    this.ev.push(say(`Wabah menular ke ${this.N[i]}`));
  }
  private outbreak(p: number, i: number) {
    const live = this.live!, me = this.players[p];
    if (live.sick.includes(i)) {
      if (this.own[i]?.p === p) { live.sick = live.sick.filter((x) => x !== i); this.ev.push(say(`{p} membersihkan ${this.N[i]}`, me.id)); return; }
      live.bitten[p] = true;
      this.ev.push(say(`{p} tergigit di ${this.N[i]}, bayar ${BITE_FEE}`, me.id));
      this.give(p, BITE_FEE, null);
    } else if (live.bitten[p]) { live.bitten[p] = false; this.infect(i); }
  }
  private spread() {
    const live = this.live!, land = this.B.flatMap((t, i) => (t.t === "prop" ? [i] : []));
    const from = live.sick.length ? live.sick[Math.floor(this.rng() * live.sick.length)] : land[Math.floor(this.rng() * land.length)];
    let k = land.indexOf(from), hit = from;
    for (let n = 0; n < land.length && live.sick.includes(hit); n++) hit = land[++k % land.length];
    this.infect(hit);
    this.alert("Wabah menyebar", `${this.N[hit]} tertular. Sewanya mati sampai pemiliknya singgah`, false);
  }
  // Luar angkasa
  /** Semua petak selain pojok bergeser; kepemilikan dan bangunannya ikut */
  private rotate() {
    const ring = this.B.flatMap((_, i) => (i % 10 ? [i] : [])), to = (i: number) => (i % 10 ? ring[(ring.indexOf(i) + ORBIT_STEP) % ring.length] : i);
    const tiles = this.B.slice(), names = this.N.slice(), own: Record<number, Own> = {}, income: Record<number, number> = {};
    for (const i of ring) { this.grid![to(i)] = tiles[i]; this.names![to(i)] = names[i]; }
    for (const [i, o] of Object.entries(this.own)) own[to(+i)] = o;
    for (const [i, n] of Object.entries(this.income)) income[to(+i)] = n;
    this.own = own;
    this.income = income;
    this.bought = this.bought.map(to);
    if (this.priciest) this.priciest = { ...this.priciest, tile: to(this.priciest.tile) };
    this.alert("Stasiun berputar", `Semua petak bergeser ${ORBIT_STEP} langkah ke depan`, true);
    this.ev.push(say("Stasiun berputar, semua petak bergeser"));
  }
  private shuffleRooms(at: number[]) {
    const rooms = shuffle(at.map((i) => ({ t: this.B[i], name: this.N[i] })), this.rng);
    at.forEach((i, k) => { this.grid![i] = rooms[k].t; this.names![i] = rooms[k].name; });
  }
  private reveal(i: number) {
    this.live!.hidden = this.live!.hidden.filter((x) => x !== i);
    this.ev.push(say(`Petak terbuka: ${this.N[i]}`));
    this.lagMs += 500;
  }
  /** Pengumuman di tengah layar untuk semua orang */
  private alert(title: string, text: string, good: boolean) {
    this.ev.push({ t: "alert", title, text, good });
    this.lagMs += CARD_MS + 200;
  }
  private strikeBoss(p: number, hit: number) {
    const boss = this.live!.boss, me = this.players[p], dealt = Math.min(hit, boss.hp);
    boss.hp -= dealt;
    this.ev.push(say(`{p} melukai naga ${dealt}, dapat ${dealt * 10}`, me.id));
    this.flow(null, p, dealt * 10);
    if (boss.hp) return;
    // Pukulan terakhir: bonus dan kartu; kalau tangannya sudah penuh, bonusnya lebih besar
    const bonus = me.card ? 500 : 300;
    if (!me.card) me.card = this.anyAction();
    this.alert("Naga tumbang!", `Pukulan terakhir dapat ${bonus}${bonus === 300 ? " dan satu kartu aksi" : ""}. Naga yang lebih besar bangun`, true);
    this.ev.push(say(`{p} menumbangkan naga, bonus ${bonus}`, me.id));
    this.flow(null, p, bonus);
    boss.max += 10;
    boss.hp = boss.max;
  }
  /** Dua lahan bersebelahan (urutan lahan) diberi tanda lava */
  private warnMore() {
    const live = this.live!, room = MAX_MOLTEN - Object.keys(live.molten).length - live.warn.length;
    const land = this.B.flatMap((t, i) => (t.t === "prop" && !live.warn.includes(i) ? [i] : []));
    if (room <= 0 || !land.length) return;
    const k = Math.floor(this.rng() * land.length), pick = [...new Set([land[k], land[(k + 1) % land.length]])].slice(0, room);
    live.warn.push(...pick);
    this.alert("Gunung bergolak", `${pick.map((i) => this.N[i]).join(" dan ")} akan ditelan lava`, false);
    this.ev.push(say(`Awas lava: ${pick.map((i) => this.N[i]).join(", ")}`));
  }
  private erupt() {
    const live = this.live!;
    // Lava lama mendingin jadi tanah baru yang lebih mahal
    for (const [k, m] of Object.entries(live.molten)) {
      const i = +k;
      if (--m.left > 0) continue;
      delete live.molten[i];
      this.grid![i] = { t: "prop", group: m.group, price: m.price };
      this.names![i] = `Tanah Baru ${++live.risen}`;
      this.ev.push(say(`Lava mendingin, muncul ${this.N[i]}`));
    }
    const hit = live.warn.splice(0);
    for (const i of hit) {
      const t = this.B[i], o = this.own[i];
      if (t.t !== "prop") continue;
      if (o) {
        const back = Math.round((t.price + builtCost(t.price, o.level)) / 20) * 10;
        this.ev.push(say(`{p} kehilangan ${this.N[i]}, diganti ${back}`, this.players[o.p].id));
        delete this.own[i];
        this.flow(null, o.p, back);
      }
      // Harga tanah baru 1,4x harga asli; tanah yang sudah pernah jadi lava tidak naik lagi
      const price = this.N[i].startsWith("Tanah Baru") ? t.price : Math.round(t.price * 0.14) * 10;
      live.molten[i] = { left: 2, group: t.group, price };
      this.grid![i] = { t: "lava" };
      this.names![i] = "Lava";
    }
    if (hit.length) this.alert("Lava turun!", `${hit.length} petak ditelan lava`, false);
  }
  /** Kejadian yang mengubah peta, di awal putaran */
  private shift() {
    const live = this.live!;
    if (this.T.live === "bajak") live.loot += LOOT_GROW;
    if (this.T.live === "zombie" && this.round % ZOMBIE_EVERY === 0) this.spread();
    if (this.T.live === "orbit" && this.round % ORBIT_EVERY === 1) this.rotate();
    if (this.T.live === "gunung" && this.round % GUNUNG_EVERY === 0) { this.erupt(); this.warnMore(); }
    if (this.T.live === "arcade" && this.round % ARCADE_EVERY === 1) {
      live.hot = (Math.max(0, live.hot) + 1 + Math.floor(this.rng() * 7)) % 8;
      // Tiap mesin bertukar tempat dengan petak kartu atau pajak
      const spots = shuffle(this.B.flatMap((t, i) => (t.t === "card" || t.t === "tax" ? [i] : [])), this.rng);
      this.B.flatMap((t, i) => (t.t === "mini" ? [i] : [])).slice(0, spots.length).forEach((from, k) => {
        const to = spots[k];
        [this.grid![from], this.grid![to]] = [this.grid![to], this.grid![from]];
        [this.names![from], this.names![to]] = [this.names![to], this.names![from]];
      });
      const busy = this.B.flatMap((t, i) => (t.t === "prop" && t.group === live.hot ? [this.N[i]] : [])).join(", ");
      this.alert("Mesin pindah!", `Sekarang lagi ramai, sewa 2x: ${busy}`, true);
      this.ev.push(say(`Mesin pindah. Sewa 2x di ${busy}`));
    }
    if (this.T.live === "dungeon" && this.round % DUNGEON_EVERY === 1) {
      const open = this.B.flatMap((t, i) => (i % 10 && !this.price(i) && t.t !== "boss" && !live.hidden.includes(i) ? [i] : []));
      const moved = shuffle(open, this.rng).slice(0, 4);
      this.shuffleRooms(moved);
      live.hidden.push(...moved);
      live.boss.max += 4;
      live.boss.hp += 4;
      this.alert("Lorong bergeser", moved.length ? `${moved.length} ruangan tertutup lagi dan naga makin kuat` : "Naga makin kuat", false);
      this.ev.push(say("Lorong bergeser, naga makin kuat"));
    }
  }
  private tour(p: number, tile: number) {
    const me = this.players[p];
    need(this.live?.tour[p] && !me.jailed, "Kamu belum bisa keliling");
    need(Number.isInteger(tile) && tile >= 0 && tile < SIZE && tile !== me.pos, "Pilih petak tujuan");
    need(me.cash >= TOUR_FEE, "Uangmu tidak cukup untuk ongkosnya");
    this.live!.tour[p] = false;
    this.lagMs = 0;
    this.dice = null;
    this.lastCard = null;
    this.ev.push(say(`{p} keliling ke ${this.live!.hidden.includes(tile) ? "petak tertutup" : this.N[tile]}`, me.id));
    this.give(p, TOUR_FEE, null);
    this.move(p, (tile - me.pos + SIZE) % SIZE);
    this.settle();
  }
  private redeem(p: number, prize: PrizeId, tile: number) {
    const me = this.players[p], live = this.live, it = PRIZES[prize];
    need(live && this.T.live === "arcade" && it && Object.hasOwn(PRIZES, prize), "Hadiahnya tidak ada");
    need(live!.tickets[p] >= it.cost, "Tiketmu kurang");
    this.lagMs = 0;
    if (prize === "kartu") { need(!me.card, "Pakai dulu kartu yang kamu pegang"); me.card = this.anyAction(); }
    else if (prize === "bangun") { const o = this.own[tile]; need(o?.p === p && this.B[tile].t === "prop" && o.level < MAX_LEVEL, "Pilih petakmu yang bisa dibangun"); o.level++; this.tally.built[p]++; }
    else { need(Number.isInteger(tile) && this.B[tile]?.t === "prop" && !this.own[tile], "Pilih lahan yang belum ada pemiliknya"); this.own[tile] = { p, level: 0 }; this.bought.push(tile); }
    live!.tickets[p] -= it.cost;
    this.ev.push(say(`{p} tukar ${it.cost} tiket: ${it.name}${prize === "kartu" ? "" : ` di ${this.N[tile]}`}`, me.id));
    this.seq++;
  }
  private cells(): Cells {
    const out: Cells = {}, live = this.live!, fog = new Set(hidden0(this.T));
    this.B.forEach((t, i) => {
      if (live.hidden.includes(i)) return;
      if (fog.has(i) || this.N[i] !== this.T.tiles[i] || JSON.stringify(t) !== JSON.stringify(this.T.board[i])) out[i] = { t, name: this.N[i] };
    });
    return out;
  }

  // ---------- gerak ----------

  private move(p: number, steps: number) {
    const me = this.players[p];
    const from = me.pos;
    me.pos = (from + steps + SIZE) % SIZE;
    this.ev.push({ t: "move", p: me.id, from, steps });
    this.lagMs += Math.abs(steps) * stepMs(steps) + 500;
    if (this.T.live === "bajak") this.raid(p, from, steps);
    if (this.T.live === "zombie" && steps > 0 && from + steps >= SIZE) this.cure(p);
    if (steps > 0 && from + steps >= SIZE && (this.rounds !== null || this.round < DRY)) {
      const pay = this.T.salary * (this.newsFx && "salary" in this.newsFx ? this.newsFx.salary : 1);
      this.ev.push(say(`{p} lewat ${this.N[0]}, dapat ${pay}`, me.id));
      this.flow(null, p, pay);
    }
    this.land(p);
  }
  private toJail(p: number) {
    const me = this.players[p];
    this.ev.push({ t: "move", p: me.id, from: me.pos, steps: 0 }, say(`{p} masuk ${this.N[JAIL]}`, me.id));
    Object.assign(me, { pos: JAIL, jailed: true, tries: 0 });
    if (p === this.cur) this.again = false;
    this.lagMs += 600;
  }

  private land(p: number) {
    const me = this.players[p], i = me.pos;
    if (this.live?.hidden.includes(i)) this.reveal(i);
    const tile = this.B[i], name = this.N[i];
    if (this.T.live === "bajak" && i === this.live!.treasure) this.dig(p);
    if (this.T.live === "zombie" && tile.t === "prop") this.outbreak(p, i);
    switch (tile.t) {
      case "mini": this.phase = "mini"; return;
      case "gate": {
        const to = gateTo(this.B, i);
        this.ev.push(say(`{p} lewat ${name} ke ${this.N[to]}`, me.id));
        return this.move(p, (to - i + SIZE) % SIZE);
      }
      case "tour":
        this.live!.tour[p] = true;
        this.ev.push(say(`{p} sampai di ${name}, giliran depan boleh ke mana saja`, me.id));
        return;
      case "lava": this.ev.push(say(`{p} kena lava, bayar ${LAVA_FEE}`, me.id)); return this.pay(p, LAVA_FEE, null);
      case "monster": {
        const d = 1 + Math.floor(this.rng() * 6), win = d >= tile.power, n = tile.power * (win ? 40 : 30);
        this.alert(name, `Butuh ${tile.power}, keluar ${d}. ${win ? `Menang, dapat ${n}` : `Kalah, bayar ${n}`}`, win);
        this.ev.push(say(win ? `{p} mengalahkan ${name}, dapat ${n}` : `{p} dihajar ${name}, bayar ${n}`, me.id));
        if (win) this.flow(null, p, n); else this.pay(p, n, null);
        return;
      }
      case "trap": {
        const k = Math.floor(this.rng() * 3), what = ["bayar 100", "terpental mundur 3 petak", "giliran depan hangus"][k];
        this.alert(name, `Jebakan: ${what}`, false);
        this.ev.push(say(`{p} kena ${name}, ${what}`, me.id));
        if (k === 0) this.pay(p, 100, null);
        else if (k === 1) this.move(p, -3);
        else { me.skip = true; this.again = false; }
        return;
      }
      case "chest": {
        if (this.rng() < 0.65) { const n = 100 + 50 * Math.floor(this.rng() * 4); this.alert(name, `Isinya ${n} gold`, true); this.ev.push(say(`{p} buka peti, dapat ${n}`, me.id)); this.flow(null, p, n); }
        else { this.alert(name, "Ada gulungan sakti di dalamnya", true); this.gain(p, this.anyAction()); }
        return;
      }
      case "shop": if (me.cash >= SHOP_PRICE) this.phase = "offer"; return;
      case "boss": return this.strikeBoss(p, this.dice ? this.dice[0] + this.dice[1] : 7);
      // Berhenti pas di Start: boleh membangun satu tingkat di lahan mana saja miliknya
      case "start": if (this.sites(p).length) this.phase = "offer"; return;
      // Angka kembar tidak berlaku lagi begitu berhenti di petak penjara
      case "jail": this.again = false; return;
      case "gotojail": return this.toJail(p);
      case "tax":
        this.ev.push(say(`{p} bayar ${name} ${this.T.tax}`, me.id));
        return this.pay(p, this.T.tax, null);
      case "free":
        if (this.pot) {
          this.ev.push(say(`{p} dapat uang kas ${this.pot}`, me.id));
          this.flow(null, p, this.pot);
          this.pot = 0;
        }
        return;
      case "card": return this.draw(p, tile.deck);
      case "prop": case "station": case "util": {
        const o = this.own[i];
        if (!o) { if (me.cash >= tile.price) this.phase = "offer"; return; }
        // Berhenti di lahan sendiri: boleh membangun satu tingkat di situ
        if (o.p === p) { if (this.canBuild(i, p)) this.phase = "offer"; return; }
        const n = this.rent(i);
        if (!n) { this.ev.push(say(`{p} gratis sewa di ${name}`, me.id)); return this.offerTakeover(p); }
        if (me.card === "gratis" || me.card === "diskon") { this.due = { n, to: o.p }; this.phase = "rent"; return; }
        this.charge(p, n, o.p);
      }
    }
  }

  private effect(p: number, fx: Effect) {
    const me = this.players[p];
    const sum = "money" in fx ? fx.money : "each" in fx ? fx.each : "salary" in fx ? this.T.salary : 0;
    if (sum) this.ev.push(say(`{p} ${sum > 0 ? "dapat" : "bayar"} ${Math.abs(sum)}${"each" in fx ? (sum > 0 ? " dari tiap pemain" : " ke tiap pemain") : ""}`, me.id));
    if ("money" in fx) { if (fx.money > 0) this.flow(null, p, fx.money); else this.pay(p, -fx.money, null); }
    else if ("salary" in fx) this.flow(null, p, this.T.salary);
    else if ("each" in fx) {
      this.players.forEach((x, q) => {
        if (q === p || x.out) return;
        if (fx.each > 0) this.give(q, fx.each, p); else this.give(p, -fx.each, q);
      });
    }
    else if ("to" in fx) this.move(p, (fx.to - me.pos + SIZE) % SIZE || SIZE);
    else if ("back" in fx) this.move(p, -fx.back);
    else if ("station" in fx) { let k = 1; while (this.B[(me.pos + k) % SIZE].t !== "station") k++; this.move(p, k); }
    else if ("jail" in fx) this.toJail(p);
    else if ("wealth" in fx) { const n = Math.round((this.worth(p) * fx.wealth) / 1000) * 10; if (n) { this.ev.push(say(`{p} bayar ${n}`, me.id)); this.pay(p, n, null); } }
    else if ("quake" in fx) this.shake(p);
    else if ("quakeAll" in fx) this.players.forEach((x, q) => { if (!x.out) this.shake(q); });
    else if ("all" in fx) { this.ev.push(say(`Semua bayar ${fx.all} ke kas`)); this.players.forEach((x, q) => { if (!x.out) this.give(q, fx.all, null); }); }
    else if ("gamble" in fx) {
      const lucky = this.rng() < 0.5;
      this.ev.push(say(lucky ? `{p} untung ${fx.gamble}` : `{p} rugi ${fx.gamble}`, me.id));
      if (lucky) this.flow(null, p, fx.gamble); else this.pay(p, fx.gamble, null);
    }
    else if ("rob" in fx || "alms" in fx) {
      const foes = this.players.flatMap((x, q) => (q !== p && !x.out ? [q] : [])).sort((a, b) => this.players[b].cash - this.players[a].cash);
      const q = "rob" in fx ? foes[0] : foes[foes.length - 1], n = "rob" in fx ? fx.rob : fx.alms;
      this.ev.push(say("rob" in fx ? `{p} dapat ${n} dari {q}` : `{p} beri ${n} ke {q}`, me.id, this.players[q].id));
      if ("rob" in fx) this.give(q, n, p); else this.give(p, n, q);
    }
    else if ("again" in fx) this.again = this.treat = true;
    else if ("skip" in fx) { me.skip = true; this.again = false; this.ev.push(say("{p} lewat satu giliran nanti", me.id)); }
    else if ("swap" in fx) {
      const pool = this.players.filter((x) => x !== me && !x.out && !x.jailed);
      if (!pool.length) return;
      const foe = pool[Math.floor(this.rng() * pool.length)];
      this.ev.push(say("{p} tukar tempat dengan {q}", me.id, foe.id), { t: "move", p: me.id, from: me.pos, steps: 0 }, { t: "move", p: foe.id, from: foe.pos, steps: 0 });
      [me.pos, foe.pos] = [foe.pos, me.pos];
      this.lagMs += 800;
    }
    else if ("treasure" in fx) this.move(p, (this.live!.treasure - me.pos + SIZE) % SIZE || SIZE);
    else if ("bite" in fx) { this.live!.bitten[p] = true; this.ev.push(say("{p} tergigit", me.id)); }
    else if ("vaccine" in fx) { this.cure(p); this.flow(null, p, 50); }
    else if ("tickets" in fx) { this.live!.tickets[p] += fx.tickets; this.ev.push(say(`{p} dapat ${fx.tickets} tiket`, me.id)); }
    else if ("tour" in fx) this.live!.tour[p] = true;
    else if ("erupt" in fx) this.warnMore();
    else if ("strike" in fx) this.strikeBoss(p, fx.strike);
    else if ("reveal" in fx) { for (let k = 0; k < fx.reveal && this.live!.hidden.length; k++) this.reveal(this.live!.hidden[Math.floor(this.rng() * this.live!.hidden.length)]); }
    else if ("vacant" in fx) { for (let k = 1; k < SIZE; k++) { const at = (me.pos + k) % SIZE; if (this.price(at) && !this.own[at]) return this.move(p, k); } }
    else if ("boost" in fx) { me.boost = true; this.ev.push(say("{p} sewanya dobel sampai giliran berikutnya", me.id)); }
    else if ("action" in fx) this.gain(p, this.anyAction());
    else if ("freeze" in fx) { this.players.forEach((x, q) => { if (q !== p && !x.out) x.skip = true; }); this.ev.push(say("Semua lawan {p} lewat satu giliran", me.id)); }
    else if ("scatter" in fx) {
      this.ev.push(say("Semua orang nyasar ke petak acak"));
      for (const x of this.players) if (!x.out && !x.jailed) {
        this.ev.push({ t: "move", p: x.id, from: x.pos, steps: 0 });
        x.pos = Math.floor(this.rng() * SIZE);
      }
      this.lagMs += 400 * this.players.length;
    }
    else if ("even" in fx) {
      const pool = this.players.flatMap((x, q) => (q !== p && !x.out ? [q] : [])), q = pool[Math.floor(this.rng() * pool.length)];
      const n = Math.trunc((me.cash - this.players[q].cash) / 2);
      this.ev.push(say("{p} dan {q} bagi rata uangnya", me.id, this.players[q].id));
      if (n > 0) this.flow(p, q, n); else this.flow(q, p, -n);
    }
    else if ("seize" in fx) {
      const i = this.assetsOf(p).filter((x) => this.B[x].t === "prop" && !this.own[x].level).sort((a, b) => this.price(a) - this.price(b))[0];
      if (i === undefined) return;
      delete this.own[i];
      this.ev.push(say(`{p} kehilangan ${this.N[i]}, diganti setengah harga`, me.id));
      this.flow(null, p, this.price(i) / 2);
    }
    else if ("drop" in fx) { if (me.card) this.ev.push(say("{p} kehilangan kartu aksinya", me.id)); me.card = null; }
    else {
      const n = Object.values(this.own).reduce((x, o) => x + (o.p === p ? 1 + o.level : 0), 0) * fx.repair;
      if (n) { this.ev.push(say(`{p} bayar ${n}`, me.id)); this.pay(p, n, null); }
    }
  }

  private roll() {
    const p = this.cur, me = this.players[p];
    const d = (): number => 1 + Math.floor(this.rng() * 6);
    this.dice = [d(), d()];
    this.lastCard = null;
    this.lagMs = 700;
    const [a, b] = this.dice, dbl = a === b;
    this.ev.push({ t: "roll", p: me.id, dice: this.dice });
    if (me.jailed) {
      this.again = false;
      if (dbl) { me.jailed = false; this.ev.push(say("{p} dapat angka kembar, bebas", me.id)); }
      else {
        // Giliran terakhirnya tetap hangus; giliran berikutnya jalan seperti biasa
        if (++me.tries >= this.T.term) me.jailed = false;
        this.ev.push(say(me.jailed ? "{p} belum bebas" : "{p} selesai ditahan, giliran depan bebas", me.id));
        return this.settle();
      }
    } else {
      this.again = dbl;
      if (dbl && ++this.doubles >= 3) { this.toJail(p); return this.settle(); }
    }
    if (this.live && this.T.live === "dungeon" && dbl && !me.jailed) this.strikeBoss(p, a + b);
    if (this.live) this.live.tour[p] = false;
    this.move(p, a + b);
    this.settle();
  }

  /** Setelah langkah selesai: bangkrut, keputusan yang ditunggu, atau pindah giliran. */
  private settle() {
    this.seq++;
    if (this.phase !== "debt") this.lease = null;
    for (const [i, o] of Object.entries(this.own)) if (this.players[o.p].out) delete this.own[+i];
    for (const x of this.players) if (x.out) x.card = null;
    const alive = this.players.filter((x) => !x.out);
    if (alive.length === 1) return this.finish();
    const me = this.players[this.cur];
    if (me.out) this.phase = "roll";
    if (this.phase !== "roll") return;
    if (this.again && !me.out && !me.jailed) { this.ev.push(say(this.treat ? "{p} jalan lagi" : "{p} dapat angka kembar, jalan lagi", me.id)); this.treat = false; return; }
    this.doubles = this.asked = 0;
    this.lagMs += TURN_MS;
    this.again = this.built = this.treat = false;
    this.bought = [];
    do {
      this.cur = (this.cur + 1) % this.players.length;
      if (this.cur === this.first) {
        this.round++;
        this.players.forEach((x, k) => this.worths[k].push(x.out ? 0 : this.worth(k)));
        if (this.news && this.round > this.news.until) this.news = null;
        if (this.round % NEWS_EVERY === 0 && this.round < (this.rounds ?? 200)) this.breaking();
        if (this.live && this.round <= (this.rounds ?? 200)) this.shift();
        if (this.round === this.rounds) this.ev.push(say("Putaran terakhir"));
        if (this.rounds === null && this.round === DRY) this.ev.push(say("Gaji berhenti, sewa jadi 2x"));
        else if (this.rounds === null && this.heat > heat(this.round - 1)) this.ev.push(say(`Sewa naik jadi ${this.heat}x`));
      }
      if (this.players[this.cur].skip && !this.players[this.cur].out) { this.players[this.cur].skip = false; this.players[this.cur].boost = false; this.ev.push(say("{p} dilewati", this.turn)); continue; }
      if (!this.players[this.cur].out) break;
    } while (true);
    this.players[this.cur].boost = false; // sewa dobelnya berakhir di gilirannya sendiri
    // Batas 200 hanya jaring pengaman untuk mode sampai bangkrut
    if (this.round > (this.rounds ?? 200)) this.finish();
  }
  /** Kejadian untuk seluruh papan; tidak berulang sebelum semuanya pernah keluar */
  private breaking() {
    // Gaji dobel percuma begitu gajinya sendiri sudah berhenti
    const useful = (i: number) => !("salary" in this.T.news[i].fx) || this.rounds !== null || this.round < DRY;
    if (!this.upcoming.some(useful)) this.upcoming = shuffle([...this.T.news.keys()], this.rng);
    const i = this.upcoming.splice(this.upcoming.findIndex(useful), 1)[0], fx = this.T.news[i].fx;
    this.ev.push({ t: "news", i }, say(`Kabar: ${this.T.news[i].text}`));
    this.lagMs += CARD_MS + 200;
    if ("pay" in fx) this.players.forEach((x, p) => { if (x.out) return; if (fx.pay > 0) this.flow(null, p, fx.pay); else this.give(p, -fx.pay, null); });
    else this.news = { i, until: this.round + NEWS_LAST - 1 };
  }

  // ---------- tukar petak ----------

  private propose(p: number, m: any) {
    need(this.asked < MAX_ASKS, `Cuma boleh menawar ${MAX_ASKS} kali tiap giliran`);
    const to = this.players.findIndex((x) => x.id === m.target), cash = m.cash ?? 0;
    need(to >= 0 && to !== p && !this.players[to].out, "Pilih lawan tukarnya");
    const mine = (xs: unknown, who: number): xs is number[] => Array.isArray(xs) && xs.length <= MAX_TILES && new Set(xs).size === xs.length && xs.every((i) => Number.isInteger(i) && this.own[i]?.p === who);
    need(mine(m.give, p) && mine(m.get, to), `Pilih petak yang ditukar, paling banyak ${MAX_TILES} dari tiap pihak`);
    need(m.give.length + m.get.length > 0, "Pilih minimal satu petak");
    need(Number.isInteger(cash), "Jumlah uangnya tidak sah");
    need(cash <= this.players[p].cash, "Uangmu tidak cukup");
    need(-cash <= this.players[to].cash, "Uangnya tidak cukup");
    this.asked++;
    this.deal = { by: p, to, give: [...m.give], get: [...m.get], cash };
    this.phase = "trade";
    this.ev.push(say("{p} menawar tukar petak ke {q}", this.players[p].id, this.players[to].id));
    this.seq++;
  }
  private answerDeal(m: any) {
    need(m?.t === "accept" || m?.t === "decline", "Terima atau tolak tawarannya");
    const d = this.deal!, a = this.players[d.by], b = this.players[d.to];
    this.deal = null;
    this.phase = "roll";
    this.seq++;
    if (m.t === "decline") { this.ev.push(say("{p} tidak mau tawaran {q}", b.id, a.id)); return; }
    this.own = this.swapped(d);
    const list = (xs: number[], cash: number) => [...xs.map((i) => this.N[i]), ...(cash > 0 ? [`uang ${cash}`] : [])].join(" + ") || "gratis";
    this.ev.push(say(`{p} sepakat tukar dengan {q}: ${list(d.give, d.cash)} untuk ${list(d.get, -d.cash)}`, a.id, b.id));
    if (d.cash > 0) this.flow(d.by, d.to, d.cash); else this.flow(d.to, d.by, -d.cash);
    this.tally.traded[d.by]++; this.tally.traded[d.to]++;
  }
  private swapped(d: Deal) {
    const own = { ...this.own };
    for (const i of d.give) own[i] = { p: d.to, level: own[i].level };
    for (const i of d.get) own[i] = { p: d.by, level: own[i].level };
    return own;
  }
  /** Nilai semua petak p menurut bot: harga, bangunan, dan bonus kalau satu warna (hampir) lengkap */
  private value(p: number, own: Record<number, Own>) {
    let sum = 0;
    const kinds = new Map<string, number[]>();
    this.B.forEach((t, i) => { if (this.price(i)) { const k = t.t === "prop" ? `g${t.group}` : t.t; kinds.set(k, [...(kinds.get(k) ?? []), i]); } });
    for (const [k, all] of kinds) {
      const held = all.filter((i) => own[i]?.p === p), worth = held.reduce((x, i) => x + this.price(i), 0);
      sum += worth + held.reduce((x, i) => x + builtCost(this.price(i), own[i].level), 0);
      if (k[0] !== "g") sum += held.length > 1 ? held.length * 50 : 0;
      else if (held.length === all.length) sum += worth * 0.8;
      else if (held.length === all.length - 1) sum += worth * 0.2;
    }
    return sum;
  }
  private gains(d: Deal) {
    const own = this.swapped(d), gain = (p: number) => this.value(p, own) - this.value(p, this.own);
    return { by: gain(d.by) - d.cash, to: gain(d.to) + d.cash };
  }
  /** Bot mau kalau dia untung, dan untungnya tidak kalah jauh dari yang menawar */
  private fair(d: Deal, share = 0.4) {
    const g = this.gains(d), cash = this.players[d.to].cash;
    return g.to >= 20 + share * Math.max(0, g.by) && cash + d.cash >= Math.min(50, cash);
  }
  /** Tingkat Sulit mencari tukaran yang paling menguntungkannya tapi masih pantas diterima lawan: satu petak, dibayar uang dan mungkin satu petak balasan */
  private bargain(p: number): Deal | null {
    const mine = this.assetsOf(p);
    let best: { d: Deal; n: number } | null = null;
    for (let i = 0; i < SIZE; i++) {
      const o = this.own[i];
      if (!o || o.p === p) continue;
      for (const g of [null, ...mine]) {
        const d: Deal = { by: p, to: o.p, give: g === null ? [] : [g], get: [i], cash: 0 }, x = this.gains(d);
        // Uang yang pas supaya lawan merasa untungnya sepadan, lihat fair()
        d.cash = Math.ceil((20 + 0.4 * Math.max(0, x.by) - x.to) / 1.4 / 10) * 10;
        if (d.cash > this.players[p].cash - 100 || -d.cash > this.players[o.p].cash - 50 || !this.fair(d)) continue;
        const n = this.gains(d).by;
        if (n >= 30 && (!best || n > best.n)) best = { d, n };
      }
    }
    return best && best.d;
  }
  /** Bot mencari petak terakhir yang melengkapi satu warna */
  private wish(p: number): Deal | null {
    for (let i = 0; i < SIZE; i++) {
      const o = this.own[i];
      if (this.B[i].t !== "prop" || !o || o.p === p || !this.group(i).every((j) => j === i || this.own[j]?.p === p)) continue;
      for (let cash = this.price(i); cash <= this.players[p].cash - 150; cash += 10) {
        const d = { by: p, to: o.p, give: [], get: [i], cash };
        if (this.gains(d).by < 20) break;
        if (this.fair(d)) return d;
      }
    }
    return null;
  }

  private finish() {
    this.round = Math.min(this.round, this.rounds ?? 200);
    this.phase = "roll";
    this.closing = true;
    this.pauseMs = this.lagMs + 900;
  }
  step(): GameEvent[] {
    this.seq++;
    // Berhenti karena batas putaran sudah tercatat waktu putarannya berganti
    if (this.players.filter((x) => !x.out).length === 1) this.players.forEach((x, k) => this.worths[k].push(x.out ? 0 : this.worth(k)));
    this.winner = this.players.map((x, i) => ({ x, w: x.out ? -1 : this.worth(i) })).reduce((a, b) => (b.w > a.w ? b : a)).x.id;
    return [{ t: "win", p: this.winner }];
  }

  act(id: string, m: any): GameEvent[] {
    need(!this.winner && !this.closing, "Ronde sudah selesai");
    need(this.actors.includes(id), "Belum giliran kamu");
    this.ev = [];
    const p = this.cur, me = this.players[p], i = me.pos;
    if (this.phase !== "roll") this.lagMs = 0;
    switch (this.phase) {
      case "react": {
        const a = this.attack!;
        need(m?.t === "block" || m?.t === "allow", "Pilih: tolak atau biarkan");
        if (m.t === "allow") this.hit(a);
        else { this.useCard(a.victim); this.ev.push(say("{p} MENOLAK {q}", this.players[a.victim].id, me.id)); this.afterStrike(a); }
        return this.ev;
      }
      case "debt": this.settleDebt(id, m); return this.ev;
      case "rent": {
        const { n, to } = this.due!;
        need(m?.t === "pay" || m?.t === "card", "Bayar, atau pakai kartu");
        this.due = null;
        this.phase = "roll";
        if (m.t === "pay") this.charge(p, n, to);
        else if (this.useCard(p) === "diskon") this.charge(p, Math.round(n / 10) * 5, to);
        else this.offerTakeover(p);
        this.settle();
        return this.ev;
      }
      case "swap": {
        need(m?.t === "keep" && typeof m.fresh === "boolean", "Pilih satu kartu untuk disimpan");
        if (m.fresh) me.card = this.fresh;
        this.fresh = null;
        this.phase = "roll";
        this.settle();
        return this.ev;
      }
      case "offer": return this.answer(p, i, m);
      case "mini": {
        need(m?.t === "mini" && Number.isInteger(m.score) && m.score >= 0 && m.score <= 3, "Mainkan dulu mesinnya");
        const n = MINI.money[m.score], tickets = MINI.tickets[m.score];
        this.live!.tickets[p] += tickets;
        this.ev.push(say(`{p} main ${this.N[i]}, dapat ${n}${tickets ? ` dan ${tickets} tiket` : ""}`, me.id));
        this.flow(null, p, n);
        this.phase = "roll";
        this.settle();
        return this.ev;
      }
      case "trade": this.answerDeal(m); return this.ev;
    }
    if (m?.t === "trade") { this.lagMs = 0; this.propose(p, m); return this.ev; }
    if (m?.t === "card") { this.lagMs = 0; this.playCard(p, m); return this.ev; }
    if (m?.t === "tour") { this.tour(p, m.tile); return this.ev; }
    if (m?.t === "redeem") { this.redeem(p, m.prize, m.tile); return this.ev; }
    need(m?.t === "roll", "Pesan tidak dikenal");
    this.roll();
    return this.ev;
  }
  /** Beli, bangun, ambil alih, atau lewati */
  private answer(p: number, i: number, m: any) {
    const me = this.players[p], o = this.own[i];
    need(m?.t === "buy" || m?.t === "skip" || (m?.t === "card" && (this.cardTakes(p) || this.canRush(p))), "Pilih dulu: ambil atau lewati");
    if (this.B[i].t === "shop") {
      this.phase = "roll";
      if (m.t === "buy") { this.ev.push(say(`{p} belanja di ${this.N[i]}`, me.id)); this.flow(p, null, SHOP_PRICE); this.gain(p, this.anyAction()); }
      this.settle();
      return this.ev;
    }
    // Di Start pemain memilih sendiri lahannya
    const at = i === 0 && m.t === "buy" ? m.tile : i;
    if (i === 0 && m.t === "buy") need(Number.isInteger(at) && this.sites(p).includes(at), "Pilih lahanmu yang mau dibangun");
    if (o && o.p !== p && m.t !== "skip") {
      if (m.t === "buy") need(o.level <= OPEN_TAKE && me.cash >= this.takeoverCost(i), "Tidak bisa diambil alih dengan uang");
      const cost = m.t === "buy" ? this.takeoverCost(i) : 0, kind = m.t === "buy" ? "takeover" as const : this.useCard(p);
      this.strike({ kind, victim: o.p, tile: i, cost });
      return this.ev;
    }
    this.phase = "roll";
    if (m.t === "card") {
      const cost = this.cost(i, o.level + 1);
      this.useCard(p);
      o.level += 2; this.built = true; this.tally.built[p] += 2;
      this.ev.push(say(`{p} bangun ${levelName(this.T, o.level)} di ${this.N[i]}`, me.id));
      this.flow(p, null, cost);
    } else if (m.t === "buy" && this.own[at]?.p === p) {
      const level = ++this.own[at].level;
      this.built = true; this.tally.built[p]++;
      this.ev.push(say(`{p} bangun ${levelName(this.T, level)} di ${this.N[at]}`, me.id));
      this.flow(p, null, this.cost(at, level));
    } else if (m.t === "buy") {
      this.own[i] = { p, level: 0 };
      this.bought.push(i);
      this.ev.push(say(`{p} beli ${this.N[i]}`, me.id));
      this.flow(p, null, this.price(i));
    }
    this.settle();
    return this.ev;
  }

  /** Petak termurah yang cukup menutup utang; kalau tidak ada yang cukup, yang termahal */
  private toSell() {
    const p = this.cur, short = this.debt!.n - this.players[p].cash;
    const all = this.assetsOf(p).map((i) => ({ i, v: saleOf(this.base(i)) })).sort((a, b) => a.v - b.v);
    return all.find((x) => x.v >= short) ?? all.at(-1);
  }
  /** Petak yang dijual otomatis sampai tagihannya tertutup; null kalau dijual semua pun kurang */
  private salePlan() {
    const own = this.own, me = this.players[this.cur], cash = me.cash, tiles: number[] = [];
    this.own = { ...own };
    try {
      while (me.cash < this.debt!.n) {
        const s = this.toSell();
        if (!s) return null;
        tiles.push(s.i); me.cash += s.v; delete this.own[s.i];
      }
      return { tiles, total: me.cash - cash };
    } finally { this.own = own; me.cash = cash; }
  }
  timeout(id: string): GameEvent[] {
    switch (this.phase) {
      case "roll": return this.act(id, { t: "roll" });
      case "offer": return this.act(id, { t: "skip" });
      case "rent": return this.act(id, { t: "pay" });
      case "swap": return this.act(id, { t: "keep", fresh: false });
      case "react": return this.act(id, { t: "allow" });
      case "trade": return this.act(id, { t: "decline" });
      case "mini": return this.act(id, { t: "mini", score: 0 });
    }
    const ev: GameEvent[] = [];
    while (this.phase === "debt" && this.turn === id && !this.closing) {
      // Pinjam dulu; petak baru dijual kalau pinjamannya sudah pernah dipakai
      ev.push(...this.act(id, this.players[this.cur].loaned ? { t: "sell", tile: this.toSell()!.i } : { t: "loan" }));
    }
    return ev;
  }

  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    // Mini game butuh tangan, jadi bot mendapat nilai acak sesuai tingkatnya
    if (this.phase === "mini") return this.act(id, { t: "mini", score: Math.floor(this.rng() * 3) + (level === "sulit" ? 1 : 0) });
    if (slips(level, this.rng, 0.45)) return this.timeout(id);
    return this.act(id, this.plan(level === "sulit" ? STYLE.sulit : STYLE.sedang));
  }
  private plan(st = STYLE.sedang): object {
    const p = this.cur, me = this.players[p], i = me.pos, o = this.own[i];
    const spare = (n: number, keep: number) => me.cash - n >= keep;
    switch (this.phase) {
      case "trade": return { t: this.fair(this.deal!, st.sly ? 0.9 : 0.4) ? "accept" : "decline" };
      case "react": {
        const a = this.attack!, level = a.tile === null ? 0 : this.own[a.tile].level;
        return { t: a.kind !== "takeover" || level > 0 || this.price(a.tile!) >= 200 ? "block" : "allow" };
      }
      case "debt": {
        const s = this.toSell(), short = this.debt!.n - me.cash;
        return !me.loaned && (!s || s.v < short || short > 300) ? { t: "loan" } : { t: "sell", tile: s!.i };
      }
      case "rent": return { t: this.due!.n >= (me.card === "gratis" ? 90 : 120) || this.due!.n > me.cash ? "card" : "pay" };
      case "swap": {
        const rank: ActionId[] = ["ambilmark", "ambil3", "tolak", "kilat", "gratis", "palak", "gusur", "langkah", "diskon", "lapor", "bebas"];
        return { t: "keep", fresh: rank.indexOf(this.fresh!) < rank.indexOf(me.card!) };
      }
      case "offer": {
        if (this.B[i].t === "shop") return { t: !me.card && spare(SHOP_PRICE, 200) ? "buy" : "skip" };
        if (i === 0) {
          const best = this.sites(p).filter((x) => spare(this.cost(x, this.own[x].level + 1), st.build)).pop();
          return best === undefined ? { t: "skip" } : { t: "buy", tile: best };
        }
        if (o?.p === p && this.canRush(p)) return { t: "card" };
        if (o?.p === p) return { t: spare(this.cost(i, o.level + 1), st.build) ? "buy" : "skip" };
        if (o && this.cardTakes(p) && o.level >= 1) return { t: "card" };
        if (o && (o.level > OPEN_TAKE || me.cash < this.takeoverCost(i))) return { t: "skip" };
        const completes = this.group(i).every((j) => j === i || this.own[j]?.p === p);
        return { t: spare(o ? this.takeoverCost(i) : this.price(i), completes ? st.close : o ? st.take : st.buy) ? "buy" : "skip" };
      }
    }
    const extra = this.live && this.extra(p, st);
    if (extra) return extra;
    if (!this.asked && this.round >= this.nagged[p] + st.nag && this.rng() < 0.5) {
      const d = st.sly ? this.bargain(p) : this.wish(p);
      if (d) { this.nagged[p] = this.round; return { t: "trade", target: this.players[d.to].id, give: d.give, get: d.get, cash: d.cash }; }
    }
    if (this.playable(p)) {
      const rich = this.players.filter((x) => !x.out && x !== me).sort((a, b) => b.cash - a.cash)[0];
      if (me.card === "bebas" && this.round < 15) return { t: "card" };
      if (me.card === "palak" && rich.cash >= PALAK) return { t: "card", target: rich.id };
      if (me.card === "lapor" && this.round > 3) return { t: "card", target: rich.id };
      if (me.card === "gusur") return { t: "card", tile: this.razeable(p).sort((a, b) => this.rent(b) - this.rent(a))[0] };
      if (me.card === "langkah") {
        const good = [1, 2, 3, 4, 5, 6].find((k) => { const at = (i + k) % SIZE, x = this.own[at]; return x ? x.p === p && this.canBuild(at, p) : this.price(at) > 0 && spare(this.price(at), 200); });
        if (good) return { t: "card", steps: good };
      }
    }
    return { t: "roll" };
  }

  /** Bot memakai tiket dan petak keliling */
  private extra(p: number, st: Style): object | null {
    const live = this.live!, me = this.players[p];
    const dearest = (xs: number[]) => xs.sort((a, b) => this.price(b) - this.price(a))[0];
    const empty = dearest(this.B.flatMap((t, i) => (t.t === "prop" && !this.own[i] ? [i] : [])));
    const mine = dearest(this.assetsOf(p).filter((i) => this.B[i].t === "prop" && this.own[i].level < MAX_LEVEL));
    if (this.T.live === "arcade") {
      if (live.tickets[p] >= PRIZES.lahan.cost && empty !== undefined) return { t: "redeem", prize: "lahan", tile: empty };
      if (live.tickets[p] >= PRIZES.bangun.cost && mine !== undefined) return { t: "redeem", prize: "bangun", tile: mine };
    }
    if (!live.tour[p] || me.jailed) return null;
    if (empty !== undefined && me.cash - TOUR_FEE - this.price(empty) >= st.buy && empty !== me.pos) return { t: "tour", tile: empty };
    const build = dearest(this.sites(p).filter((i) => i !== me.pos));
    return build !== undefined && me.cash - TOUR_FEE - this.cost(build, this.own[build].level + 1) >= st.build ? { t: "tour", tile: build } : null;
  }
  seat(id: string) {
    const p = this.players.findIndex((x) => x.id === id);
    return { cards: 0, called: false, score: p < 0 ? "" : this.players[p].out ? "bangkrut" : `${this.worth(p)} ${this.T.unit}` };
  }
  view(id: string) {
    const mine = this.actors.includes(id), self = this.players.find((x) => x.id === id), roll = mine && this.phase === "roll";
    const p = this.cur, me = this.players[p], i = me.pos, o = this.own[i], a = this.attack;
    return {
      kind: "juragan" as const, turn: this.turn, winner: this.winner, theme: this.theme, phase: this.phase,
      round: this.round, rounds: this.rounds, heat: this.heat, dice: this.dice, pot: this.pot, card: this.lastCard,
      players: this.players.map((x, k) => ({ id: x.id, pos: x.pos, cash: x.cash, worth: x.out ? 0 : this.worth(k), ...this.assets(k), jailed: x.jailed, out: x.out, loaned: x.loaned, holding: !!x.card, boost: x.boost })),
      own: Object.entries(this.own).map(([k, v]) => ({ tile: +k, p: this.players[v.p].id, level: v.level, rent: this.B[+k].t === "util" ? newsRent(this.T, this.newsFx, +k) * this.heat * (this.players[v.p].boost ? 2 : 1) * utilRent(this.group(+k).filter((j) => this.own[j]?.p === v.p).length) : this.rent(+k) })),
      offer: this.phase !== "offer" ? null : this.B[i].t === "shop" ? { tile: i, price: SHOP_PRICE, from: null, build: 0, card: false, sites: [] } : i === 0
        ? { tile: 0, price: 0, from: null, build: 0, card: false, sites: this.sites(p) } : o?.p === p
        ? { tile: i, price: this.cost(i, o.level + 1), from: null, build: o.level + 1, card: mine && this.canRush(p), sites: [] }
        : { tile: i, price: !o ? this.price(i) : o.level <= OPEN_TAKE && me.cash >= this.takeoverCost(i) ? this.takeoverCost(i) : null, from: o ? this.players[o.p].id : null, build: 0, card: mine && this.cardTakes(p), sites: [] },
      debt: this.debt && { n: this.debt.n, to: this.debt.to === null ? null : this.players[this.debt.to].id, loan: !me.loaned, sell: this.assetsOf(p).map((t) => ({ tile: t, price: saleOf(this.base(t)) })), auto: mine ? this.salePlan() : null },
      hand: self?.card ?? null, canPlay: roll && this.playable(p),
      rent: mine && this.due ? { n: this.due.n, to: this.players[this.due.to].id } : null,
      swap: mine && this.phase === "swap" ? this.fresh : null,
      attack: mine && a ? { by: this.turn, kind: a.kind, tile: a.tile } : null,
      canRoll: roll,
      canTrade: roll && this.asked < MAX_ASKS && Object.keys(this.own).length > 0,
      trade: this.deal && { ...this.deal, by: this.players[this.deal.by].id, to: this.players[this.deal.to].id },
      news: this.news,
      live: this.live ? {
        cells: this.cells(), warn: this.live.warn, hot: this.B.flatMap((t, i) => (this.hot(i) > 1 && !this.live!.hidden.includes(i) ? [i] : [])),
        tickets: this.players.map((x, k) => ({ id: x.id, n: this.live!.tickets[k] })),
        tour: roll && this.live.tour[p] && !me.jailed && me.cash >= TOUR_FEE,
        boss: this.T.live === "dungeon" ? this.live.boss : null,
        treasure: this.T.live === "bajak" ? { tile: this.live.treasure, n: this.live.loot } : null,
        sick: this.live.sick ?? [], bitten: this.players.filter((_, k) => this.live!.bitten?.[k]).map((x) => x.id),
      } : null,
    };
  }
  recap(ids: string[]): Pick<RecapView, "chart" | "rows" | "facts"> {
    const at = ids.map((id) => this.players.findIndex((x) => x.id === id)), row = (label: string, v: number[]) => ({ label, v: at.map((p) => v[p]) });
    const best = Object.entries(this.income).sort((a, b) => b[1] - a[1])[0], holder = best && this.own[+best[0]], top = this.priciest;
    return {
      chart: { label: `Total kekayaan (${this.T.unit})`, x: "Putaran", lines: at.map((p) => this.worths[p]) },
      rows: [row("Uang di tangan", this.players.map((x) => x.cash)), row("Harga petak", this.players.map((x, p) => (x.out ? 0 : this.assets(p).land))), row("Nilai bangunan", this.players.map((x, p) => (x.out ? 0 : this.assets(p).build))), row("Sewa diterima", this.tally.got), row("Sewa dibayar", this.tally.paid), row("Tingkat dibangun", this.tally.built), row("Ambil alih", this.tally.taken), row("Tukar petak", this.tally.traded)],
      facts: [
        ...(best ? [{ label: "Petak paling cuan", text: `${this.N[+best[0]]}, menghasilkan ${best[1]} dari sewa${holder ? ". Terakhir milik {p}" : ""}`, p: holder ? this.players[holder.p].id : "", q: "" }] : []),
        ...(top ? [{ label: "Sewa termahal", text: `{p} bayar ${top.n} ke {q} di ${this.N[top.tile]}`, p: this.players[top.from].id, q: this.players[top.to].id }] : []),
      ],
    };
  }
}
