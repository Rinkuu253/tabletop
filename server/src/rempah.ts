// Jalur Rempah: dagang dan membangun di kepulauan segi enam. Petanya ada di rempah-map.ts.
import { longestTrail, type Link, type Trail } from "./terpanjang.js";
import type { BotLevel } from "./bots.js";
import type { Job } from "./jagat-data.js";
import { need, RuleError, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { GameEvent, PointSource, RempahView } from "./protocol.js";
import {
  FISH,
  FISH_MAX,
  HARPOON,
  HARPOON_COINS,
  HARPOON_MAX,
  KRAKEN_HP,
  KRAKEN_POINTS,
  KRAKEN_ROUND,
  LOOT_GOODS,
  lootKind,
  makeOcean,
  openSea,
  routeCost,
  seaEdge,
  shut,
  swim,
  wet,
  type Ocean,
  type Pond,
} from "./rempah-laut.js";
import {
  FEVER_EVERY,
  FEVER_MIN,
  idleOf,
  HOARD,
  LOT_STEPS,
  RAT_ROUND,
  SHOO,
  SMOKE_EVERY,
  SMOKE_FIRST,
  wearOf,
  type Fair,
  type Land,
} from "./rempah-darat.js";
import {
  barren,
  poorer,
  richer,
  shifted,
  cardCount,
  CARDS,
  FULL_LAST,
  STUCK_WARN,
  COST,
  PALACE_ISLES,
  PALACE_MAX,
  PALACE_POINTS,
  hasSea,
  hapTurn,
  seasonAt,
  seasonCrop,
  SEASON_IDS,
  SEASONS,
  suits,
  type Season,
  type SeasonId,
  fogOf,
  makeOrder,
  ORDER_LAST,
  chance,
  COIN_MAX,
  coinPrice,
  costOf,
  covers,
  GIFTS,
  goodName,
  GOODS,
  goodsOf,
  safeOf,
  gridOf,
  HAPS,
  HOLD,
  drawable,
  RARITY,
  hapAbout,
  hapName,
  PLAIN,
  COIN_PRICE,
  groupOf,
  isHap,
  kept,
  PRICE_MAX,
  PRICE_MIN,
  PURSE,
  renew,
  sellPrice,
  type RuleId,
  sizeFor,
  teamGoal,
  SEND_MAX,
  QUEST_POINTS,
  questGoal,
  QUESTS,
  questsOf,
  GUARD_MIN,
  islandAt,
  LONG_MIN,
  makeMap,
  portAt,
  SAFE,
  sailable,
  SIZES,
  total,
  VOID,
  type Build,
  type CardId,
  type Extra,
  type Gift,
  type Goods,
  type Hap,
  type HapId,
  type QuestId,
  type RempahMap,
  type SizeId,
} from "./rempah-map.js";

const MAX_OFFERS = 3;

interface Player {
  id: string;
  goods: Goods;
  coins: number;
  /** turn = dibeli di giliran ke berapa; baru boleh dipakai di giliran berikutnya */
  cards: { id: CardId; turn: number }[];
  guards: number;
  /** Pulau yang sudah ditinggali; home = tempat mulai, tidak dapat bonus perintis */
  isles: Set<number>;
  bonus: number;
  got: number;
  stolen: number;
  deals: number;
  /** Berapa kali menukar di pasar dan membeli kartu */
  swaps: number;
  bought: number;
  quest: QuestId | null;
  done: boolean;
  /** Gudang Rahasia: barangnya aman sampai gilirannya lagi */
  safe?: boolean;
  /** Pesanan raja yang sudah dipenuhi, 1 poin tiap pesanan */
  orders?: number;
  /** Mutiara dari harta hanyut, 1 poin tiap butir; harta yang ditemukan; dan gurita yang ditumbangkan */
  fish?: number;
  pearls?: number;
  loot?: number;
  slain?: number;
  /** Poin dari demam rempah */
  trends?: number;
}
/** Bot mengincar keraton kalau kurangnya tinggal segini */
const PALACE_NEAR = 3;
type Phase = RempahView["phase"];
export interface Harvest {
  p: string;
  good: number;
  n: number;
  tile: number;
}
interface Trade {
  give: Goods;
  get: Goods;
  yes: string[];
  no: string[];
}

/** Selera bot: seberapa penting jenis barang baru, seberapa asal pilihannya, seberapa sering menawar, dan kapan membeli kartu */
export const STYLE = {
  sedang: {
    fresh: 1.45,
    noise: 0.6,
    offer: 0.35,
    card: 4,
    city: false,
    near: 0.8,
    isle: 5,
    port: 1,
  },
  sulit: {
    fresh: 1.45,
    noise: 0,
    offer: 1,
    card: 7,
    city: false,
    near: 0.8,
    isle: 9,
    port: 1,
  },
};
type Style = typeof STYLE.sedang;

export interface Town {
  p: number;
  big: boolean;
  /** Sudah jadi keraton; big tetap true */ top?: boolean;
  /** Cuma di Jagat Rempah: jurusan yang dipilih kampung ini */ job?: Job;
  /** Level bengkelnya */ level?: number;
  /** Keahlian bengkelnya: nomor barang jadi, dan perhiasannya mulai level 2 */ skill?: number;
  jewel?: number;
  /** Banyaknya barang jadi yang sudah dibuat di sini */ made?: number;
}

/** Jalur terpanjang yang terakhir dihitung; di luar permainannya supaya tidak ikut tersimpan */
const TRAILS = new WeakMap<Rempah, { key: string; trail: Trail }[]>();

/** Paling banyak sekali kirim untuk dagang borongan */
const BULK_MAX = 99;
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
  protected fog = new Set<number>();
  /** Pesanan raja yang terbuka, dan sejak putaran berapa */
  protected royal: { want: Goods; since: number } | null = null;
  /** Kolam ikan, harta, arus, badai, dan gurita */
  protected ocean: Ocean | null = null;
  /** Sudah memukul gurita di giliran ini */
  protected struck = false;
  /** Sudah memakai ikan untuk panen di giliran ini */
  protected feasted = false;
  /** Sudah memilih petak untuk peristiwa di giliran ini */
  protected tended = false;
  protected land: Land | null = null;
  protected fair: Fair | null = null;
  /** Sudah mengusir tikus di giliran ini */
  protected shooed = false;
  /** Musyawarah: suara per barang. Lelang: tawaran tertinggi, koinnya sudah dibayar */
  protected poll: number[] | null = null;
  protected bid: { p: number; tile: number; n: number } | null = null;
  /** Ada pulau lain yang bisa dituju lewat laut */
  protected readonly sea: boolean;
  /** Pasar hidup: harga tiap barang dalam koin */
  protected prices: number[] | null = null;
  /** Yang sudah dibeli (1) atau dijual (-1) di Pasar hidup pada giliran ini: tidak bisa dibalik di giliran yang sama */
  protected dealt: number[] = [];
  readonly players: Player[];
  /** Titik -> pemilik (nomor pemain) dan ukurannya */
  readonly towns = new Map<number, Town>();
  readonly routes = new Map<number, number>();
  /** Peristiwa putaran ini, dan yang sudah diumumkan untuk putaran depan */
  now: Hap | null = null;
  next: Hap | null = null;
  /** Kejadian yang sudah lewat, terbaru di depan, dan barang yang terakhir kena musim atau kemarau */
  protected past: HapId[] = [];
  protected lastGood = -1;
  /** Per petak: perubahan angka terakhirnya */
  protected moved: ({ why: string; up: boolean; round: number } | null)[] = [];
  /** Angka petak di awal ronde; petak yang diistirahatkan pulih paling tinggi satu tingkat di atas ini */
  protected origin: number[] = [];
  /** Empat musim: musim pertama ronde ini, -1 = tidak menyala */
  protected yearAt = -1;
  /** Putaran waktu petanya penuh, -1 = belum */
  protected fullAt = -1;
  /** Poin tertinggi yang pernah dicapai tiap pemain, dan putaran terakhir ada yang naik */
  protected peaks: number[] = [];
  protected roseAt = 0;
  longest: number | null = null;
  admiral: number | null = null;
  trade: Trade | null = null;
  protected owe = new Map<string, number>();
  protected deck: CardId[];
  /** Urutan menaruh di awal: maju lalu mundur */
  protected order: number[];
  protected placed = -1;
  /** Angin Muson sedang berlaku */
  protected wind = false;
  protected played = false;
  protected offers = 0;
  /** Sudah mengirim barang ke teman di giliran ini */
  protected sent = false;
  protected turnNo = 0;
  /** Kembali ke sini setelah perompak dipindah */
  protected back: Phase = "main";
  protected best = { p: "", n: 0 };
  protected rolls = Array<number>(13).fill(0);
  /** Sisa jalur gratis dari Mandor Jalan */
  protected free = 0;

  readonly goal: number;
  /** Target yang dipilih di lobby, sebelum dikalikan mode tim */
  protected base: number;
  constructor(
    ids: string[],
    goal: number,
    first: number,
    protected rng: Rng,
    size: SizeId = "sedang",
    readonly extra: Extra = PLAIN,
    map?: RempahMap,
  ) {
    need(
      // Sendirian cuma dari mode latihan; meja biasa dijaga kursi minimalnya di games.ts
      ids.length >= 1 && ids.length <= SIZES[size].seats,
      `Peta ${SIZES[size].name} untuk 2-${SIZES[size].seats} pemain`,
    );
    const on = (id: RuleId) => extra.includes(id);
    need(
      !on("tim") || ids.length === 4 || ids.length === 6,
      "Mode tim butuh 4 atau 6 pemain",
    );
    this.base = goal;
    this.goal = on("tim") ? teamGoal(goal, ids.length / 2) : goal;
    // Peta tidak pernah berubah, jadi salinan untuk bot cukup memakainya bersama
    this.map = Object.freeze(map ?? makeMap(rng, size));
    this.origin = [...this.map.num];
    this.sea = sailable(this.map);
    if (on("kabut")) this.fog = new Set(fogOf(this.map, ids.length));
    this.players = ids.map((id) => ({
      id,
      goods: this.none(),
      coins: 0,
      cards: [],
      guards: 0,
      isles: new Set(),
      bonus: 0,
      got: 0,
      stolen: 0,
      deals: 0,
      swaps: 0,
      bought: 0,
      quest: null,
      done: false,
    }));
    if (this.sea && extra.some((id) => groupOf(id) === "laut"))
      this.ocean = makeOcean(rng, this.map, extra);
    if (extra.some((id) => groupOf(id) === "tanah"))
      this.land = {
        wear: this.map.num.map(() => 0),
        idle: this.map.num.map(() => 0),
        rat: -1,
        volcano: null,
      };
    if (on("iklim")) this.yearAt = Math.floor(rng() * SEASON_IDS.length);
    this.dealt = this.none();
    if (on("harga")) this.prices = this.kinds.map(() => COIN_PRICE);
    if (on("misi")) {
      const pool = shuffle(questsOf(size), rng);
      for (const p of this.players) p.quest = pool.pop()!;
    }
    const seats = ids.map((_, i) => (first + i) % ids.length);
    this.order = [...seats, ...[...seats].reverse()];
    this.cur = this.order[0];
    this.deck = shuffle(
      (Object.keys(CARDS) as CardId[]).flatMap((c) =>
        Array<CardId>(cardCount(c, this.map.size, extra, this.size.decks)).fill(
          c,
        ),
      ),
      rng,
    );
  }

  /** Lemparan tanpa panen memberi koin. Jalur Rempah tidak memakai koin lagi, kecuali ronde lama dengan Pasar hidup */
  protected get coined() {
    return !!this.prices;
  }
  /** Isi tangan yang dianggap bot sudah penuh */
  protected get handBrim() {
    return SAFE;
  }
  /** Barang yang ada di peta ini: lima di Jalur Rempah, tujuh di Jagat Rempah */
  protected get kinds() {
    return goodsOf(this.map.size);
  }
  protected none(): Goods {
    return this.kinds.map(() => 0);
  }
  protected isGood(x: unknown): x is number {
    return (
      Number.isInteger(x) &&
      (x as number) >= 0 &&
      (x as number) < this.kinds.length
    );
  }
  protected isGoods(x: unknown): x is Goods {
    return (
      Array.isArray(x) &&
      x.length === this.kinds.length &&
      x.every((n) => Number.isInteger(n) && n >= 0 && n <= 999)
    );
  }
  /** Lebih dari ini dibuang separuh waktu angka 7 */
  protected get handMax() {
    return safeOf(this.map.size);
  }
  /** Perompak merampas barang di petak yang didatanginya; di Jagat Rempah dia cuma menutup petaknya */
  protected get robs() {
    return true;
  }
  protected get grid() {
    return gridOf(this.map.size);
  }
  protected cost(what: Build) {
    return costOf(what, this.now, this.climate);
  }
  protected get season(): Season | null {
    return this.yearAt < 0
      ? null
      : seasonAt(this.yearAt, this.round, this.map.size);
  }
  protected get climate(): SeasonId | null {
    return this.season?.id ?? null;
  }
  /** Ada pesanan raja; di Jagat Rempah gantinya permintaan pasar */
  protected get kingly() {
    return this.on("pesanan");
  }
  /** Aturan tambahan ini menyala */
  protected on(id: RuleId) {
    return this.extra.includes(id);
  }
  /** Dipanggil snapshot.ts: melengkapi ronde yang disimpan sebelum aturannya dipisah satu-satu, waktu aturannya masih objek benar-salah */
  mend() {
    if (!Array.isArray(this.extra)) {
      (this as { extra: Extra }).extra = renew(this.extra, this.map.size);
      this.land = this.fair = this.poll = this.bid = this.prices = null;
      this.dealt = this.none();
      this.shooed = false;
    }
    (this as { extra: Extra }).extra = kept(this.extra) as Extra;
    if (this.now && !isHap(this.now.id)) this.now = null;
    if (this.next && !isHap(this.next.id)) this.next = null;
    this.past ??= [];
    this.lastGood ??= -1;
    this.moved ??= [];
    this.yearAt ??= -1;
    this.fullAt ??= -1;
    this.peaks ??= [];
    this.roseAt ??= this.round;
    this.origin ??= [...this.map.num];
  }
  /** Harga beli satu barang di pasar, dalam koin, dan koin paling banyak yang bisa disimpan */
  protected price(good: number) {
    return coinPrice(this.now, this.prices, good);
  }
  protected canBuy(p: number, good: number) {
    return (
      this.players[p].coins >= this.price(good) &&
      (!this.prices || this.dealt[good] >= 0)
    );
  }
  /** Koin yang didapat kalau menjual satu, 0 = tidak bisa */
  protected resale(good: number) {
    return this.prices && this.dealt[good] <= 0
      ? sellPrice(this.prices, good)
      : 0;
  }
  protected get purse(): number {
    return this.prices ? PURSE : COIN_MAX;
  }
  protected get size() {
    return sizeFor(this.map.size, this.base);
  }
  get turn() {
    return this.players[this.cur].id;
  }
  get actors() {
    if (this.winner) return [];
    if (this.phase === "discard") return [...this.owe.keys()];
    if (this.phase === "trade") {
      const wait = this.waiting;
      return wait.length ? wait : [this.turn];
    }
    return [this.turn];
  }
  get clockMs() {
    return {
      town: 60_000,
      route: 40_000,
      roll: 25_000,
      discard: 30_000,
      pirate: 35_000,
      main: 80_000,
      trade: 22_000,
      /** Tidak dipakai: istirahatnya tanpa batas waktu */ rest: 60_000,
    }[this.phase];
  }
  protected get waiting() {
    const t = this.trade;
    return t
      ? this.players
          .filter(
            (p, i) =>
              i !== this.cur && !t.yes.includes(p.id) && !t.no.includes(p.id),
          )
          .map((p) => p.id)
      : [];
  }
  protected get setup() {
    return this.phase === "town" || this.phase === "route";
  }

  /** Petak tertutup yang isinya ditebak ulang oleh bot */
  protected mist() {
    return [...this.fog];
  }
  /** Ronde yang disimpan sebelum kabut ada tidak punya daftarnya */
  protected dim(c: number) {
    return !!this.fog?.has(c);
  }

  // ---------- hitungan ----------

  /** Semua yang setim dengan p, termasuk p sendiri. Duduknya selang-seling */
  protected side(p: number) {
    return this.on("tim")
      ? this.players.flatMap((_, i) => (i % 2 === p % 2 ? [i] : []))
      : [p];
  }
  protected foe(p: number, q: number) {
    return this.on("tim") ? p % 2 !== q % 2 : p !== q;
  }
  /** Poin yang dihitung untuk menang: digabung kalau main tim */
  sum(p: number) {
    return this.side(p).reduce((a, q) => a + this.points(q), 0);
  }
  /** Yang terlihat semua orang, tanpa pusaka */
  protected shown(p: number) {
    return this.side(p).reduce((a, q) => a + this.open(q), 0);
  }
  get winners() {
    return this.winner
      ? this.side(this.at(this.winner)).map((p) => this.players[p].id)
      : [];
  }

  /** Tanpa kartu pusaka: itu rahasia sampai akhir */
  open(p: number) {
    return this.earned(p).reduce((a, x) => a + x.points, 0);
  }
  /** Dari mana saja poin yang terlihat itu. Semua hitungan poin lewat sini, jadi rinciannya tidak mungkin beda dengan jumlahnya */
  protected earned(p: number): PointSource[] {
    const me = this.players[p],
      towns = new Map<string, PointSource & { n: number }>();
    for (const t of this.towns.values())
      if (t.p === p) {
        const name = this.townName(t),
          x = towns.get(name) ?? { name, n: 0, points: 0 };
        x.n++;
        x.points += this.townWorth(t);
        towns.set(name, x);
      }
    return [
      ...towns.values(),
      { name: "Pulau baru dirintis", n: me.bonus, points: me.bonus },
      { name: "Jalur terpanjang", points: this.longest === p ? 2 : 0 },
      { name: "Laksamana", points: this.admiral === p ? 2 : 0 },
      { name: "Pesanan raja", n: me.orders ?? 0, points: me.orders ?? 0 },
      { name: "Misi rahasia", points: me.done ? QUEST_POINTS : 0 },
      { name: "Mutiara", n: me.pearls ?? 0, points: me.pearls ?? 0 },
      {
        name: "Gurita tumbang",
        n: me.slain ?? 0,
        points: (me.slain ?? 0) * KRAKEN_POINTS,
      },
      { name: "Raja demam rempah", n: me.trends ?? 0, points: me.trends ?? 0 },
    ];
  }
  protected townName(t: Town): string {
    return t.top ? "Keraton" : t.big ? "Bandar" : "Kampung";
  }
  protected townWorth(t: Town) {
    return t.top ? this.palaceWorth : t.big ? 2 : 1;
  }
  points(p: number) {
    return (
      this.open(p) +
      Math.min(
        this.heirlooms,
        this.players[p].cards.filter((c) => c.id === "pusaka").length,
      )
    );
  }
  protected get palaceWorth() {
    return PALACE_POINTS;
  }
  /** Paling banyak sekian kartu Pusaka yang dihitung */
  protected get heirlooms() {
    return Infinity;
  }
  protected count(p: number, big: boolean) {
    let n = 0;
    for (const t of this.towns.values()) if (t.p === p && t.big === big) n++;
    return n;
  }
  protected routeCount(p: number) {
    let n = 0;
    for (const q of this.routes.values()) if (q === p) n++;
    return n;
  }

  /** Titik kosong di darat yang tidak bersebelahan dengan kampung lain */
  protected roomy(v: number) {
    return (
      islandAt(this.map, v) >= 0 &&
      !this.towns.has(v) &&
      this.grid.verts[v].near.every((w) => !this.towns.has(w))
    );
  }
  townSpots(p: number): number[] {
    if (this.count(p, false) >= this.size.stock.kampung) return [];
    if (this.setup) {
      const all = this.grid.verts.flatMap((_, v) => (this.roomy(v) ? [v] : [])),
        clear = all.filter(
          (v) => !this.grid.verts[v].cells.some((c) => this.dim(c)),
        );
      return clear.length ? clear : all;
    }
    return this.reach(p).filter((v) => this.roomy(v));
  }
  protected bigSpots(p: number) {
    return this.count(p, true) >= this.size.stock.bandar
      ? []
      : [...this.towns].flatMap(([v, t]) => (t.p === p && !t.big ? [v] : []));
  }
  /** Bandar yang boleh dinaikkan jadi keraton */
  protected palaceSpots(p: number) {
    if (!this.on("keraton")) return [];
    const mine = [...this.towns].filter(([, t]) => t.p === p);
    return mine.filter(([, t]) => t.top).length >= PALACE_MAX ||
      new Set(mine.map(([v]) => islandAt(this.map, v))).size < PALACE_ISLES
      ? []
      : mine.flatMap(([v, t]) => (t.big && !t.top ? [v] : []));
  }
  /** Petak di sekeliling keraton: perompak tidak bisa masuk */
  protected guarded(c: number) {
    return (
      this.on("keraton") &&
      this.grid.cells[c].verts.some((v) => this.towns.get(v)?.top)
    );
  }
  /** Titik yang disentuh jalur, kampung, atau bandar p. Dihitung dari bangunannya, bukan dari seluruh papan, supaya bot tetap cepat di peta Kerajaan */
  protected reach(p: number) {
    const { edges } = this.grid,
      out = new Set<number>();
    for (const [v, t] of this.towns) if (t.p === p) out.add(v);
    for (const [e, q] of this.routes)
      if (q === p) {
        out.add(edges[e].a);
        out.add(edges[e].b);
      }
    return [...out].sort((a, b) => a - b);
  }
  /** Jaringan p bisa diteruskan dari titik ini */
  protected linked(p: number, v: number) {
    const t = this.towns.get(v);
    return t && (t.p === p || this.foe(p, t.p))
      ? t.p === p
      : this.grid.verts[v].edges.some((e) => this.routes.get(e) === p);
  }
  routeSpots(p: number): number[] {
    if (this.routeCount(p) >= this.size.stock.jalur) return [];
    const from =
      this.phase === "route"
        ? [this.placed]
        : this.reach(p).filter((v) => this.linked(p, v));
    return [...new Set(from.flatMap((v) => this.grid.verts[v].edges))]
      .filter((e) => !this.routes.has(e) && this.passable(e))
      .sort((a, b) => a - b);
  }
  /** Di peta satu daratan, jalur tidak bisa keluar ke laut */
  protected passable(e: number) {
    return (
      this.grid.edges[e].cells.every((c) => this.map.island[c] !== VOID) &&
      ((this.sea && this.now?.id !== "badai") ||
        this.grid.edges[e].cells.some((c) => this.map.island[c] >= 0))
    );
  }
  /** Jalur terpanjang tanpa melewati sisi yang sama dua kali; terputus oleh kampung lawan */
  length(p: number) {
    const { edges } = this.grid,
      links: Link[] = [];
    for (const [e, q] of this.routes)
      if (q === p) links.push([e, edges[e].a, edges[e].b]);
    const stop = (v: number) => {
        const t = this.towns.get(v);
        return !!t && this.foe(p, t.p);
      },
      key = links
        .map(([e, a, b]) => `${e}${stop(a) ? "a" : ""}${stop(b) ? "b" : ""}`)
        .join(),
      known = TRAILS.get(this) ?? [];
    TRAILS.set(this, known);
    if (known[p]?.key !== key)
      known[p] = { key, trail: longestTrail(links, stop, known[p]?.trail) };
    return known[p].trail.edges.length;
  }
  rate(p: number, good: number) {
    if ((this.wind && p === this.cur) || this.now?.id === "pasar") return 2;
    if (this.now?.id === "badai") return 4;
    let r =
      good === 1 && this.climate === "panas" && !hasSea(this.map.size) ? 2 : 4;
    for (const [v, t] of this.towns) {
      const port = t.p === p ? portAt(this.map, v) : undefined;
      if (port) r = Math.min(r, port.good === good ? 2 : port.good < 0 ? 3 : 4);
    }
    return r;
  }
  /** Banyaknya `give` untuk 1 `get` di pasar. Di Jagat Rempah tergantung harga keduanya */
  protected swap(p: number, give: number, _get: number) {
    return this.rate(p, give);
  }
  /** Yang kena kartu Upeti dari p */
  protected tributary(p: number, q: number) {
    return this.foe(p, q);
  }
  protected victims(tile: number, by: number) {
    return [
      ...new Set(
        this.grid.cells[tile].verts.flatMap((v) => {
          const t = this.towns.get(v);
          return t &&
            this.foe(by, t.p) &&
            !this.players[t.p].safe &&
            total(this.players[t.p].goods)
            ? [t.p]
            : [];
        }),
      ),
    ];
  }

  /** Harga jalur di sisi ini; di laut bisa lebih murah atau lebih mahal */
  protected toll(e: number) {
    return routeCost(this.map, this.ocean, this.now, e, this.climate);
  }
  /** Pemain ini punya kampung atau jalur di tepi petak itu */
  protected touches(p: number, c: number) {
    const cell = this.grid.cells[c];
    return (
      cell.verts.some((v) => this.towns.get(v)?.p === p) ||
      cell.edges.some((e) => this.routes.get(e) === p)
    );
  }
  /** Gurita bisa dipukul dari petaknya atau petak di sebelahnya */
  protected inReach(p: number) {
    const at = this.ocean?.kraken?.at;
    return (
      at !== undefined &&
      [at, ...this.grid.cells[at].near].some(
        (c) => wet(this.map, c) && this.touches(p, c),
      )
    );
  }
  protected canHit(p: number) {
    return (
      this.phase === "main" &&
      !this.struck &&
      covers(this.players[p].goods, HARPOON) &&
      this.inReach(p)
    );
  }

  // ---------- perubahan ----------

  protected enter(phase: Phase) {
    this.phase = phase;
    this.seq++;
  }
  protected pay(p: Player, cost: Goods) {
    cost.forEach((n, i) => {
      p.goods[i] -= n;
    });
  }
  protected give(p: Player, goods: Goods) {
    goods.forEach((n, i) => {
      p.goods[i] += n;
      p.got += n;
    });
  }

  protected crown(ev: GameEvent[]) {
    const len = this.players.map((_, i) => this.length(i)),
      top = Math.max(...len),
      old = this.longest;
    if (old === null || len[old] < top || top < LONG_MIN) {
      const lead = len.flatMap((n, i) =>
        n === top && top >= LONG_MIN ? [i] : [],
      );
      this.longest = lead.length === 1 ? lead[0] : null;
    }
    if (this.longest !== null && this.longest !== old)
      ev.push(
        say(
          `{p} punya jalur terpanjang, ${top} ruas`,
          this.players[this.longest].id,
        ),
      );
    else if (old !== null && this.longest === null)
      ev.push(say("Jalur terpanjang {p} terputus", this.players[old].id));
  }
  /** Kabut tersingkap di petak yang disentuh titik-titik ini. Penemunya dapat 1 barang dari tiap petaknya */
  protected clear(p: number, vs: number[], ev: GameEvent[]) {
    const found = [
        ...new Set(vs.flatMap((v) => this.grid.verts[v].cells)),
      ].filter((c) => this.dim(c)),
      me = this.players[p];
    if (!found.length) return;
    for (const c of found) {
      this.fog.delete(c);
      me.goods[this.map.good[c]]++;
      me.got++;
    }
    ev.push(
      say(
        `{p} menyingkap kabut: ${found.map((c) => `${goodName(this.map.good[c]).toLowerCase()} ${this.map.num[c]}`).join(", ")}`,
        me.id,
      ),
      {
        t: "yield",
        got: found.map((tile) => ({
          p: me.id,
          good: this.map.good[tile],
          n: 1,
          tile,
        })),
        dry: [],
      },
    );
    this.lagMs += 900;
  }
  protected lay(p: number, e: number, ev: GameEvent[]) {
    this.routes.set(e, p);
    ev.push(say("{p} buka jalur", this.players[p].id));
    this.clear(p, [this.grid.edges[e].a, this.grid.edges[e].b], ev);
    this.salvage(p, e, ev);
  }
  /** Jalur laut pertama yang lewat di tepi petak harta mendapat isinya, yang baru diundi sekarang */
  protected salvage(p: number, e: number, ev: GameEvent[]) {
    const sea = this.ocean;
    if (!sea?.loot.length || !seaEdge(this.map, e)) return;
    for (const c of this.grid.edges[e].cells.filter((x) =>
      sea.loot.includes(x),
    ))
      this.unpack(p, c, ev);
  }
  /** p mengambil harta hanyut di petak ini */
  protected unpack(p: number, c: number, ev: GameEvent[]) {
    const sea = this.ocean!,
      me = this.players[p],
      kind = lootKind(this.prize(c));
    sea.loot = sea.loot.filter((x) => x !== c);
    me.loot = (me.loot ?? 0) + 1;
    if (kind === "mutiara") {
      me.pearls = (me.pearls ?? 0) + 1;
      ev.push(say("{p} menemukan harta hanyut: mutiara, 1 poin", me.id));
    } else if (kind === "barang" || !this.deck.length) {
      const got = this.windfall(p, LOOT_GOODS);
      this.give(me, got);
      ev.push(say(`{p} menemukan harta hanyut: ${list(got)}`, me.id), {
        t: "yield",
        got: got.flatMap((n, good) =>
          n ? [{ p: me.id, good, n, tile: c }] : [],
        ),
        dry: [],
      });
    } else {
      ev.push(say("{p} menemukan harta hanyut: kartu kabar", me.id));
      this.pocket(me, ev);
    }
    this.lagMs += 900;
  }
  /** Undian isi harta di petak ini, 0-100, dan barang gratis untuk p. Di Jagat Rempah dua-duanya sudah bisa ditebak */
  protected prize(_c: number) {
    return this.rng() * 100;
  }
  protected windfall(_p: number, n: number) {
    const got = this.none();
    for (let k = 0; k < n; k++)
      got[Math.floor(this.rng() * this.kinds.length)]++;
    return got;
  }
  /** Diperiksa sebelum kartunya dibayar */
  protected mayPick(_pick: unknown) {}
  /** Kartu yang diambil waktu membeli; Jagat Rempah memilih satu dari dua */
  protected topCard(_pick: unknown): CardId {
    return this.deck.pop()!;
  }
  protected settle(p: number, v: number, ev: GameEvent[]) {
    this.towns.set(v, { p, big: false });
    const me = this.players[p],
      isle = islandAt(this.map, v);
    const pioneer = !this.setup && !me.isles.has(isle);
    me.isles.add(isle);
    ev.push(say("{p} bangun kampung", me.id));
    if (pioneer) {
      me.bonus++;
      ev.push(say("{p} merintis pulau baru, bonus 1 poin", me.id));
      this.present(me, "pulau", "merintis pulau", ev);
    }
    if (!this.setup && portAt(this.map, v))
      this.present(me, "pelabuhan", "pelabuhan baru", ev);
    this.clear(p, [v], ev);
  }
  /** Kartu gratis, kalau cara itu berlaku di ukuran peta ini */
  protected present(p: Player, how: Gift, why: string, ev: GameEvent[]) {
    // Ronde dari sebelum ada mode normal tidak punya `cards`, dan waktu itu kartu gratis selalu ada
    if (
      !this.on("gratis") ||
      !GIFTS[this.map.size].includes(how) ||
      !this.deck.length
    )
      return;
    ev.push(say(`{p} dapat kartu kabar dari ${why}`, p.id));
    this.pocket(p, ev);
  }
  /** Kartu gratis masuk ke tangan; Jagat Rempah punya batasnya */
  protected pocket(p: Player, _ev: GameEvent[]) {
    p.cards.push({ id: this.deck.pop()!, turn: this.turnNo });
  }
  /** Titik di pulau yang belum ditinggali, untuk kartu Ekspedisi */
  protected farSpots(p: number) {
    const me = this.players[p];
    return this.count(p, false) >= this.size.stock.kampung
      ? []
      : this.grid.verts.flatMap((_, v) =>
          this.roomy(v) && !me.isles.has(islandAt(this.map, v)) ? [v] : [],
        );
  }
  /** Lawan yang poinnya lebih tinggi dan punya barang, untuk Bantuan Desa */
  protected richer(p: number) {
    return this.players.filter(
      (q, i) =>
        this.foe(p, i) && this.open(i) > this.open(p) && total(q.goods) > 0,
    );
  }
  /** Lawan dengan kartu terbanyak, untuk Telik Sandi */
  protected spied(p: number) {
    return this.players
      .filter((q, i) => this.foe(p, i) && q.cards.length)
      .sort((a, b) => b.cards.length - a.cards.length)[0];
  }
  /** Syarat kartu di luar giliran dan jatahnya */
  protected fits(p: number, id: CardId) {
    return id === "ekspedisi"
      ? this.phase === "main" && this.farSpots(p).length > 0
      : id === "bantuan"
        ? this.richer(p).length > 0
        : id === "telik"
          ? !!this.spied(p)
          : id === "guling"
            ? total(this.players[p].goods) > 0
            : id !== "pusaka";
  }
  protected take(from: Player, to: Player, stolen = true) {
    const pool = from.goods.flatMap((n, i) => Array<number>(n).fill(i));
    const good = pool[Math.floor(this.rng() * pool.length)];
    from.goods[good]--;
    to.goods[good]++;
    if (stolen) to.stolen++;
  }
  /** Menang hanya di giliran sendiri */
  protected judge(ev: GameEvent[]) {
    this.tally(ev);
    if (!this.winner && !this.setup && this.sum(this.cur) >= this.goal)
      this.end(this.cur, ev);
    return ev;
  }
  protected end(p: number, ev: GameEvent[]) {
    this.winner = this.players[p].id;
    this.trade = null;
    ev.push({ t: "win", p: this.winner });
  }

  /** Tertutup abu gunung, atau panennya dimakan tikus */
  protected ruined(tile: number) {
    const l = this.land;
    return (
      !!l &&
      (l.rat === tile ||
        (!!l.volcano?.ash &&
          (l.volcano.at === tile ||
            this.grid.cells[l.volcano.at].near.includes(tile))))
    );
  }
  /** Petak darat yang sudah terbuka di sebelah petak ini */
  protected beside(tile: number) {
    return this.grid.cells[tile].near.filter((c) => this.tasty(c));
  }
  /** Petak barang yang terbuka: bukan tambang, kota, atau petak lingkungan */
  private tasty(c: number) {
    return (
      !this.dim(c) &&
      this.map.good[c] >= 0 &&
      this.map.good[c] < this.kinds.length
    );
  }
  /** Kali lipat hasil barang ini di putaran sekarang */
  protected crop(tile: number) {
    const good = this.map.good[tile];
    return barren(this.now, good, this.map.num[tile]) || this.ruined(tile)
      ? 0
      : this.now?.id === "musim" && this.now.good === good
        ? 2
        : seasonCrop(this.climate, good);
  }
  protected stock(p: number, good: number, n: number) {
    this.players[p].goods[good] += n;
    this.players[p].got += n;
  }
  /** Satu petak panen untuk semua kampung dan bandar yang menempel, atau cuma milik `only` */
  protected reap(tile: number, got: Harvest[], only?: number) {
    if (!this.crop(tile)) return;
    for (const v of this.grid.cells[tile].verts) {
      const t = this.towns.get(v);
      if (!t || (only !== undefined && t.p !== only)) continue;
      const rain =
        this.now?.id === "hujan" && [2, 3, 11, 12].includes(this.map.num[tile])
          ? 2
          : 1;
      const good = this.map.good[tile],
        k =
          (this.warm(tile)
            ? 2
            : t.big && !this.cold(tile)
              ? this.now?.id === "festival"
                ? 3
                : 2
              : 1) *
          this.crop(tile) *
          rain,
        p = this.players[t.p],
        same = got.find((g) => g.p === p.id && g.tile === tile);
      this.stock(t.p, good, k);
      if (same) same.n += k;
      else got.push({ p: p.id, good, n: k, tile });
    }
  }
  /** Di petak ini bandar cuma panen sebanyak kampung */
  protected cold(_tile: number) {
    return false;
  }
  /** Di petak ini kampung panen sebanyak bandar */
  protected warm(_tile: number) {
    return false;
  }
  /** Petak yang menempel ke kampung atau bandar p */
  farms(p: number) {
    return [
      ...new Set(
        [...this.towns].flatMap(([v, t]) =>
          t.p === p
            ? this.grid.verts[v].cells.filter(
                (c) => this.map.good[c] >= 0 && this.crop(c),
              )
            : [],
        ),
      ),
    ];
  }
  /** Musyawarah: tidak memilih petak */
  protected get picks() {
    return (
      this.phase === "main" && !this.tended && this.now?.id === "musyawarah"
    );
  }
  /** Ke mana tikus bisa diusir: petak sebelahnya, oleh yang kampungnya menempel */
  protected ratTo(p: number) {
    const at = this.land?.rat ?? -1;
    return at >= 0 &&
      this.phase === "main" &&
      !this.shooed &&
      covers(this.players[p].goods, SHOO) &&
      this.grid.cells[at].verts.some((v) => this.towns.get(v)?.p === p)
      ? this.beside(at)
      : [];
  }
  /** Tikusnya baru diusir */
  protected scatter() {}
  /** Petak yang boleh dipilih di peristiwa Pupuk subsidi (punya sendiri) dan Sengketa lahan (punya lawan) */
  protected tends(p: number) {
    const id = this.now?.id;
    if (
      this.tended ||
      this.phase !== "main" ||
      (id !== "pupuk" &&
        id !== "sengketa" &&
        id !== "lelang" &&
        id !== "rotasi")
    )
      return [];
    if (id === "lelang" && this.players[p].coins <= (this.bid?.n ?? 0))
      return [];
    const up = id !== "sengketa",
      own = (c: number, q: (t: { p: number }) => boolean) =>
        this.grid.cells[c].verts.some((v) => {
          const t = this.towns.get(v);
          return t && q(t);
        });
    return this.map.num.flatMap((n, c) =>
      n &&
      !this.dim(c) &&
      (up
        ? (id === "rotasi"
            ? this.beside(c).some((d) => this.map.num[d] !== n)
            : richer(n) !== n) && own(c, (t) => t.p === p)
        : poorer(n) !== n &&
          !this.held(c, false) &&
          !own(c, (t) => !this.foe(p, t.p)) &&
          own(c, () => true))
        ? [c]
        : [],
    );
  }
  /** Petak ini baru diubah ke arah sebaliknya oleh hal lain, jadi belum boleh dibalik */
  protected held(c: number, up: boolean, why = "") {
    const m = this.moved[c];
    return !!m && m.up !== up && m.why !== why && this.round - m.round < HOLD;
  }
  /** Mengubah angka petak. Yang dipilih atau dibayar pemain (sure) selalu jadi; sisanya melewati petak yang belum boleh dibalik */
  protected renumber(
    why: string,
    f: (n: number, c: number) => number,
    sure = false,
  ) {
    this.map = {
      ...this.map,
      num: this.map.num.map((n, c) => {
        const to = f(n, c),
          up = chance(to) > chance(n);
        if (chance(to) === chance(n)) return to;
        if (!sure && this.held(c, up, why)) return n;
        this.moved[c] = { why, up, round: this.round };
        return to;
      }),
    };
  }
  /** Petak yang bisa dipanen lagi pakai ikan */
  protected feasts(p: number) {
    return this.players[p].fish && !this.feasted && this.phase === "main"
      ? this.farms(p).filter((c) => c !== this.pirate)
      : [];
  }

  protected roll(id: string): GameEvent[] {
    const d = (this.dice = [
        1 + Math.floor(this.rng() * 6),
        1 + Math.floor(this.rng() * 6),
      ]),
      n = d[0] + d[1];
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
      this.owe = new Map(
        this.players.flatMap((p) =>
          total(p.goods) > this.handMax && !p.safe
            ? [
                [
                  p.id,
                  this.lost(
                    this.players.indexOf(p),
                    Math.floor(total(p.goods) / 2),
                  ),
                ] as const,
              ]
            : [],
        ),
      );
      this.enter(this.owe.size ? "discard" : "pirate");
      return ev;
    }
    if (d[0] === d[1] && (d[0] === 1 || d[0] === 6))
      this.present(this.players[this.cur], "kembar", "dadu kembar", ev);
    const got: Harvest[] = [];
    this.map.num.forEach((x, tile) => {
      if (x === n && tile !== this.pirate) this.reap(tile, got);
    });
    if (this.land && this.on("capek")) {
      // Petak yang sering panen jadi capek; angkanya sudah keluar, jadi hitungan istirahatnya mulai lagi
      const l = this.land,
        tired: number[] = [];
      this.map.num.forEach((x, c) => {
        if (x === n) l.idle[c] = 0;
      });
      for (const c of new Set(got.map((g) => g.tile)))
        if (
          !this.held(c, false) &&
          ++l.wear[c] >= wearOf(this.players.length)
        ) {
          l.wear[c] = 0;
          if (poorer(n) !== n) tired.push(c);
        }
      if (tired.length) {
        this.renumber("capek", (x, c) => (tired.includes(c) ? poorer(x) : x));
        ev.push(
          say(
            `Petak ${[...new Set(tired.map((c) => goodName(this.map.good[c]).toLowerCase()))].join(" dan ")} capek, ${n} jadi ${poorer(n)}`,
          ),
        );
      }
    }
    const sea = this.ocean,
      fish = (sea?.fish ?? [])
        .filter(
          (f) => f.n === n && this.swarms(f) && !shut(this.map, sea!, f.c),
        )
        .flatMap((f) =>
          this.players.flatMap((p, i) =>
            this.touches(i, f.c)
              ? [
                  {
                    p: p.id,
                    tile: f.c,
                    n: this.shoal(f).n,
                    ...this.shoal(f).more,
                  },
                ]
              : [],
          ),
        );
    for (const f of fish) {
      const p = this.players[this.at(f.p)];
      p.fish = Math.min(FISH_MAX, (p.fish ?? 0) + f.n);
    }
    const dry = this.players.filter(
      (p) => !got.some((g) => g.p === p.id) && !fish.some((f) => f.p === p.id),
    );
    if (this.coined)
      for (const p of dry)
        p.coins = Math.min(
          this.purse,
          p.coins + (this.climate === "salju" ? 2 : 1),
        );
    for (const p of this.players) {
      const k = got.reduce((a, g) => a + (g.p === p.id ? g.n : 0), 0);
      if (k > this.best.n) this.best = { p: p.id, n: k };
    }
    ev.push(
      { t: "yield", got, dry: dry.map((p) => p.id) },
      say(
        got.length
          ? `Angka ${n}: ${total(got.map((g) => g.n))} barang dipanen`
          : `Angka ${n}: tidak ada yang panen`,
      ),
    );
    if (fish.length)
      ev.push(
        { t: "ikan", got: fish },
        ...fish.map((f) => say(`{p} menjala ${f.n} ikan`, f.p)),
      );
    this.fished(fish, ev);
    this.lagMs += 900 * (Number(got.length > 0) + Number(fish.length > 0));
    this.enter("main");
    return ev;
  }

  /** Hasil satu kolam. Jagat Rempah punya beberapa jenis ikan, dan kolamnya bisa habis lalu pindah */
  protected shoal(_f: Pond): { n: number; more?: { coins: number } } {
    return { n: FISH };
  }
  protected swarms(_f: Pond) {
    return true;
  }
  protected fished(
    _got: { p: string; tile: number; n: number }[],
    _ev: GameEvent[],
  ) {}

  /** Awal putaran: peristiwa dimulai, selesai, atau diumumkan */
  protected dawn(ev: GameEvent[]) {
    if (
      this.kingly &&
      (!this.royal || this.round - this.royal.since >= ORDER_LAST)
    ) {
      this.royal = {
        want: makeOrder(this.rng, this.map.size),
        since: this.round,
      };
      ev.push(say(`Pesanan raja: ${list(this.royal.want)}`));
    }
    this.settleUp(ev);
    this.tide(ev);
    this.quake(ev);
    this.turnSeason(ev);
    this.trend(ev);
    // Pasar hidup: harga perlahan kembali ke harga biasa
    if (this.prices)
      this.prices = this.prices.map((n) => n + Math.sign(COIN_PRICE - n));
    if (!this.haps.length && !this.next) {
      this.now = null;
      return;
    }
    this.now = null;
    const due = hapTurn(this.round, this.season);
    if (due === "now" && this.next) {
      [this.now, this.next] = [this.next, null];
      if (this.now.id === "patroli") this.pirate = -1;
      ev.push(say(`${hapName(this.now)}! ${hapAbout(this.now)}`));
      const id = this.now.id;
      this.poll = id === "musyawarah" ? this.none() : null;
      this.renumber(id, (n) => shifted(id, n));
      if (this.now.id === "rezeki")
        for (const p of this.players)
          p.goods[Math.floor(this.rng() * this.kinds.length)]++;
    } else if (due === "next") {
      const id = this.draw();
      if (!id) return;
      this.past.unshift(id);
      const goods = this.kinds.flatMap((_, g) =>
          g === this.lastGood ? [] : [g],
        ),
        good =
          id === "musim" || id === "kemarau"
            ? (this.lastGood = goods[Math.floor(this.rng() * goods.length)])
            : -1;
      this.next = { id, good };
      ev.push(say(`Putaran depan: ${hapName(this.next)}`));
    }
  }
  /** Musim berganti, dan Panen Akbar di putaran terakhirnya: petak barang jayanya panen tanpa dadu. Hasilnya tidak ikut dobel */
  protected turnSeason(ev: GameEvent[]) {
    const now = this.season,
      was =
        this.round > 1 && this.yearAt >= 0
          ? seasonAt(this.yearAt, this.round - 1, this.map.size).id
          : null;
    if (!now) return;
    const { name, double } = SEASONS[now.id],
      names = double.map((g) => GOODS[g].toLowerCase()).join(" dan ");
    if (now.id !== was)
      ev.push(say(`Musim ${name.toLowerCase()}: panen ${names} dobel`));
    if (now.left !== 1) return;
    const got: Harvest[] = [];
    this.map.good.forEach((g, c) => {
      if (
        !double.includes(g) ||
        c === this.pirate ||
        this.dim(c) ||
        this.ruined(c)
      )
        return;
      for (const v of this.grid.cells[c].verts) {
        const t = this.towns.get(v);
        if (!t) continue;
        const p = this.players[t.p],
          n = t.big ? 2 : 1,
          same = got.find((x) => x.p === p.id && x.tile === c);
        p.goods[g] += n;
        p.got += n;
        if (same) same.n += n;
        else got.push({ p: p.id, good: g, n, tile: c });
      }
    });
    const dry = this.players.filter((p) => !got.some((x) => x.p === p.id));
    for (const p of dry) p.coins = Math.min(this.purse, p.coins + 2);
    ev.push(
      { t: "yield", got, dry: dry.map((p) => p.id) },
      say(
        `Panen Akbar! Semua petak ${names} panen, yang tidak punya dapat 2 koin`,
      ),
    );
    this.lagMs += 900;
  }
  /** Hasil musyawarah dan lelang putaran yang baru selesai */
  protected settleUp(ev: GameEvent[]) {
    const top = Math.max(0, ...(this.poll ?? []));
    if (top) {
      const tied = this.poll!.flatMap((n, g) => (n === top ? [g] : [])),
        g = tied[Math.floor(this.rng() * tied.length)];
      this.renumber(
        "musyawarah",
        (n, c) => (this.map.good[c] === g ? richer(n) : n),
        true,
      );
      ev.push(
        say(
          `Hasil musyawarah: semua petak ${GOODS[g].toLowerCase()} naik satu tingkat`,
        ),
      );
    }
    if (this.bid) {
      const { p, tile, n } = this.bid,
        was = this.map.num[tile];
      this.renumber(
        "lelang",
        (x, c) => {
          if (c !== tile) return x;
          for (let k = 0; k < LOT_STEPS; k++) x = richer(x);
          return x;
        },
        true,
      );
      ev.push(
        say(
          `{p} menang lelang ${n} koin: petak ${goodName(this.map.good[tile]).toLowerCase()} ${was} jadi ${this.map.num[tile]}`,
          this.players[p].id,
        ),
      );
    }
    this.poll = null;
    this.bid = null;
  }
  /** Awal putaran di darat: petak yang lama diam pulih, gunung, dan tikus */
  protected quake(ev: GameEvent[]) {
    const l = this.land,
      any = (xs: number[]) => xs[Math.floor(this.rng() * xs.length)];
    if (!l) return;
    const idle = idleOf(this.players.length, this.map.size),
      rested = !this.on("capek")
        ? []
        : l.idle.flatMap((n, c) => {
            const x = this.map.num[c];
            if (!x) return [];
            l.idle[c] = n + 1;
            if (
              n + 1 < idle ||
              chance(x) > chance(this.origin[c]) ||
              this.held(c, true)
            )
              return [];
            l.idle[c] = 0;
            return [c];
          });
    if (rested.length)
      this.renumber("pulih", (n, c) => (rested.includes(c) ? richer(n) : n));
    // Yang dipilih selalu dekat kampung, supaya terasa
    const lived = () => [
      ...new Set(
        [...this.towns.keys()].flatMap((v) =>
          this.grid.verts[v].cells.filter((c) => this.tasty(c)),
        ),
      ),
    ];
    const v = l.volcano;
    if (v?.ash) {
      const area = [v.at, ...this.grid.cells[v.at].near];
      this.renumber("gunung", (n, c) =>
        area.includes(c) && n ? richer(n) : n,
      );
      l.volcano = null;
      ev.push(
        say("Abu gunung jadi pupuk, petak di sekitarnya naik satu tingkat"),
      );
    } else if (v) {
      v.ash = true;
      ev.push(
        say("Gunung meletus! Petak di sekitarnya gagal panen putaran ini"),
      );
    } else if (this.on("gunung") && this.round % SMOKE_EVERY === SMOKE_FIRST) {
      l.volcano = { at: any(lived()), ash: false };
      ev.push(
        say(
          `Gunung di petak ${goodName(this.map.good[l.volcano.at]).toLowerCase()} berasap, meletus putaran depan`,
        ),
      );
    }
    if (l.rat >= 0) l.rat = any(this.beside(l.rat)) ?? any(lived());
    else if (this.on("tikus") && this.round >= RAT_ROUND) {
      l.rat = any(lived());
      ev.push(say("Tikus datang! Panen di petaknya habis dimakan"));
    }
    // Tikusnya juga masuk gudang: yang menimbun di sebelahnya kehilangan 1 barang
    if (l.rat >= 0)
      this.players.forEach((p, i) => {
        if (
          total(p.goods) <= HOARD ||
          !this.grid.cells[l.rat].verts.some((v) => this.towns.get(v)?.p === i)
        )
          return;
        const g = any(p.goods.flatMap((n, k) => Array<number>(n).fill(k)));
        p.goods[g]--;
        ev.push(
          say(
            `Tikus menggerogoti gudang {p}: hilang 1 ${GOODS[g].toLowerCase()}`,
            p.id,
          ),
        );
      });
  }
  /** Demam rempah: yang paling banyak menjual barangnya dapat 1 poin, lalu barangnya diganti */
  protected trend(ev: GameEvent[]) {
    if (!this.on("demam")) return;
    const f = this.fair;
    if (f && this.round - f.since < FEVER_EVERY) return;
    if (f) {
      const most = Math.max(...f.sold),
        who = f.sold.flatMap((n, p) => (n === most ? [p] : []));
      if (most >= FEVER_MIN && who.length === 1) {
        const x = this.players[who[0]];
        x.trends = (x.trends ?? 0) + 1;
        ev.push(
          say(`{p} raja demam ${GOODS[f.hot].toLowerCase()}, 1 poin`, x.id),
        );
      }
    }
    const pool = this.kinds.flatMap((_, g) =>
        g === f?.hot || !seasonCrop(this.climate, g) ? [] : [g],
      ),
      hot = pool[Math.floor(this.rng() * pool.length)];
    this.fair = { hot, since: this.round, sold: this.players.map(() => 0) };
    ev.push(
      say(
        `Demam ${GOODS[hot].toLowerCase()}! Yang paling banyak menjualnya ke pasar dapat 1 poin`,
      ),
    );
  }
  /** Awal putaran di laut: badai bergeser, gurita datang atau mendekati pemimpin lalu merenggut barang */
  protected tide(ev: GameEvent[]) {
    const sea = this.ocean,
      { cells } = this.grid;
    if (!sea) return;
    const mid = openSea(this.map);
    if (sea.storm >= 0 && this.on("topan")) {
      const to = cells[sea.storm].near.filter((c) => mid.includes(c));
      if (to.length) sea.storm = to[Math.floor(this.rng() * to.length)];
    }
    if (this.round === KRAKEN_ROUND && this.on("gurita")) {
      const hp = KRAKEN_HP * this.players.length,
        deep = mid.filter(
          (c) => !this.players.some((_, p) => this.touches(p, c)),
        );
      sea.kraken = {
        at: deep[Math.floor(this.rng() * deep.length)] ?? mid[0],
        hp,
        max: hp,
      };
      ev.push(say(`Gurita raksasa muncul! Nyawanya ${hp}`));
      return;
    }
    if (!sea.kraken) return;
    const top = this.players
      .map((_, p) => p)
      .sort((a, b) => this.open(b) - this.open(a));
    // Mengejar yang poinnya paling banyak; kalau dia tidak menyentuh laut, urutan berikutnya
    for (const p of top) {
      const aims = cells.flatMap((_, c) =>
        wet(this.map, c) && this.touches(p, c) ? [c] : [],
      );
      if (aims.length) {
        sea.kraken.at = swim(this.map, sea.kraken.at, aims, 2);
        break;
      }
    }
    for (const [p, x] of this.players.entries()) {
      if (
        x.safe ||
        (!total(x.goods) && !x.fish) ||
        !this.touches(p, sea.kraken.at)
      )
        continue;
      if (x.fish) {
        x.fish--;
        ev.push(say("Gurita kenyang makan 1 ikan dari {p}", x.id));
        continue;
      }
      const pool = x.goods.flatMap((n, g) => Array<number>(n).fill(g)),
        g = pool[Math.floor(this.rng() * pool.length)];
      x.goods[g]--;
      ev.push(
        say(`Gurita merenggut 1 ${GOODS[g].toLowerCase()} dari {p}`, x.id),
      );
    }
  }
  protected get haps() {
    return this.extra.filter(isHap);
  }
  /** Undian berbobot: yang sering lebih sering keluar. Yang belum lama keluar dilewati */
  protected draw(): HapId | undefined {
    const pool = drawable(
        this.haps.filter((id) => suits(id, this.climate)),
        this.past,
      ),
      weight = (id: HapId) => RARITY[HAPS[id].rarity].weight;
    let x = this.rng() * pool.reduce((a, id) => a + weight(id), 0);
    return pool.find((id) => (x -= weight(id)) < 0) ?? pool[pool.length - 1];
  }
  /** Kemajuan pemain ini di misi tertentu */
  protected progress(p: number, id: QuestId): number {
    const me = this.players[p],
      { verts } = this.grid,
      mine = [...this.towns].filter(([, t]) => t.p === p).map(([v]) => v);
    switch (id) {
      case "pelabuhan":
        return new Set(mine.flatMap((v) => portAt(this.map, v)?.edge ?? []))
          .size;
      case "jalur":
        return this.routeCount(p);
      case "bandar":
        return this.count(p, true);
      case "pasar":
        return me.swaps;
      case "angka":
        return new Set(
          mine.flatMap((v) =>
            verts[v].cells.map((c) => this.map.num[c]).filter(Boolean),
          ),
        ).size;
      case "kabar":
        return me.bought;
      case "gudang":
        return total(me.goods);
      case "rampas":
        return me.stolen;
      case "pulau":
        return new Set(mine.map((v) => islandAt(this.map, v))).size;
    }
  }
  /** Misi yang baru tuntas dibuka dan poinnya tidak bisa hilang lagi */
  protected tally(ev: GameEvent[]) {
    if (!this.on("misi") || this.setup || this.winner) return;
    for (const [p, x] of this.players.entries()) {
      if (
        x.done ||
        !x.quest ||
        this.progress(p, x.quest) < questGoal(x.quest, this.map.size)
      )
        continue;
      x.done = true;
      ev.push(
        say(
          `{p} menuntaskan misi ${QUESTS[x.quest].name}, ${QUEST_POINTS} poin`,
          x.id,
        ),
      );
    }
  }

  protected endTurn(ev: GameEvent[]) {
    this.wind = false;
    this.played = false;
    this.offers = 0;
    this.sent = false;
    this.struck = false;
    this.feasted = false;
    this.tended = false;
    this.shooed = false;
    this.dealt = this.none();
    this.free = 0;
    this.trade = null;
    this.turnNo++;
    this.cur = (this.cur + 1) % this.players.length;
    this.players[this.cur].safe = false;
    if (this.cur === this.order[0]) {
      this.round++;
      this.dawn(ev);
    }
    this.enter("roll");
    const key = (i: number) =>
      this.sum(i) * 1000 + total(this.players[i].goods);
    if (this.round > this.size.last) {
      ev.push(
        say(
          `Terlalu lama, poin terbanyak setelah ${this.size.last} putaran yang menang`,
        ),
      );
      this.end(
        this.players.map((_, i) => i).sort((a, b) => key(b) - key(a))[0],
        ev,
      );
    }
    // Tidak ada yang bertambah poinnya lagi: tanpa ini rondenya bisa jalan puluhan putaran tanpa hasil
    else if (this.cur === this.order[0] && this.stalled(ev))
      this.end(
        this.players.map((_, i) => i).sort((a, b) => key(b) - key(a))[0],
        ev,
      );
    // Peta sudah penuh: tanpa ini target tinggi berempat atau berenam bisa macet ratusan putaran
    else if (this.cur === this.order[0]) {
      if (this.fullAt < 0 && this.full) {
        this.fullAt = this.round;
        ev.push(
          say(
            `Peta sudah penuh! ${FULL_LAST} putaran lagi, poin terbanyak menang`,
          ),
        );
      } else if (this.fullAt >= 0 && this.round >= this.fullAt + FULL_LAST) {
        ev.push(say("Peta sudah penuh, poin terbanyak menang"));
        this.end(
          this.players.map((_, i) => i).sort((a, b) => key(b) - key(a))[0],
          ev,
        );
      }
    }
    return this.judge(ev);
  }

  /** Setelah sekian putaran tanpa poin yang naik, poin terbanyak menang; 0 = aturannya tidak dipakai */
  protected get patience() {
    return 0;
  }
  /** Sisa putaran sebelum selesai karena mentok, 0 = masih jauh */
  protected get mentok() {
    const left = this.roseAt + this.patience - this.round;
    return this.patience && this.round && left <= STUCK_WARN
      ? Math.max(1, left)
      : 0;
  }
  /** Dipanggil tiap awal putaran. Gelar yang cuma berpindah tangan tidak dihitung naik, karena yang dibandingkan poin tertinggi tiap pemain */
  private stalled(ev: GameEvent[]) {
    if (!this.patience) return false;
    this.players.forEach((_, i) => {
      const n = this.open(i);
      if (n <= (this.peaks[i] ?? -1)) return;
      this.peaks[i] = n;
      this.roseAt = this.round;
    });
    const quiet = this.round - this.roseAt;
    if (quiet >= this.patience) {
      ev.push(
        say(
          `${this.patience} putaran tidak ada poin yang naik, poin terbanyak menang`,
        ),
      );
      return true;
    }
    if (quiet === this.patience - STUCK_WARN)
      ev.push(
        say(
          `Sudah ${quiet} putaran tidak ada poin yang naik. Kalau ${STUCK_WARN} putaran lagi tetap begitu, poin terbanyak menang`,
        ),
      );
    return false;
  }

  /** Yang benar-benar hilang dari n barang yang terancam angka 7. Jagat Rempah punya perlindungannya */
  protected lost(_p: number, n: number) {
    return n;
  }
  protected movePirate(id: string, tile: unknown, from: unknown) {
    need(
      typeof tile === "number" && this.map.island[tile] >= 0,
      "Pilih petak di darat",
    );
    need(!this.dim(tile), "Petak itu masih tertutup kabut");
    need(
      !this.guarded(tile),
      "Petak di sekeliling keraton dijaga, perompak tidak bisa masuk",
    );
    need(tile !== this.pirate, "Perompak harus pindah ke petak lain");
    const at = this.robs ? this.victims(tile, this.cur) : [];
    const q =
      at.length > 1 ? at.find((i) => this.players[i].id === from) : at[0];
    need(q !== undefined || !at.length, "Pilih siapa yang dirampas");
    this.pirate = tile;
    const ev = [
      say(
        `{p} kirim perompak ke ${goodName(this.map.good[tile]).toLowerCase()} ${this.map.num[tile]}`,
        id,
      ),
    ];
    if (q !== undefined && this.players[q].fish) {
      this.players[q].fish!--;
      ev.push(say("{p} menyogok perompak dengan 1 ikan", this.players[q].id));
    } else if (q !== undefined) {
      const n = Math.min(
        this.climate === "gugur" ? 2 : 1,
        total(this.players[q].goods),
      );
      for (let k = 0; k < n; k++)
        this.take(this.players[q], this.players[this.cur]);
      ev.push(say(`{p} rampas ${n} barang dari {q}`, id, this.players[q].id));
    }
    this.enter(this.back);
    return ev;
  }

  protected answer(id: string, yes: boolean): GameEvent[] {
    const t = this.trade!,
      p = this.players.find((x) => x.id === id)!;
    need(this.waiting.includes(id), "Kamu sudah menjawab");
    need(!yes || this.holds(this.at(id), t.get), "Barangmu tidak cukup");
    (yes ? t.yes : t.no).push(id);
    if (this.waiting.length) return [];
    if (t.yes.length === 1) return this.deal(t.yes[0]);
    if (!t.yes.length) {
      this.trade = null;
      this.enter("main");
      return [say("Tawaran {p} tidak ada yang mau", this.turn)];
    }
    this.enter("trade"); // lebih dari satu yang mau: penawar memilih
    return [];
  }
  protected deal(id: unknown): GameEvent[] {
    const t = this.trade!,
      me = this.players[this.cur],
      p = this.players.find((x) => x.id === id);
    need(p && t.yes.includes(p.id), "Pemain itu tidak menerima tawaranmu");
    const a = this.cur,
      b = this.players.indexOf(p);
    need(
      this.holds(a, t.give) && this.holds(b, t.get),
      "Barangnya sudah tidak cukup",
    );
    this.hand(a, b, t.give);
    this.hand(b, a, t.get);
    me.deals++;
    p.deals++;
    this.trade = null;
    this.enter("main");
    return [say("{p} sepakat barter dengan {q}", me.id, p.id)];
  }

  /** Isi barter: barang apa yang sah, siapa yang punya, pindahnya, dan sebutannya. Jagat Rempah menambah logam */
  protected bundle(x: unknown): x is Goods {
    return this.isGoods(x);
  }
  protected holds(p: number, g: Goods) {
    return covers(this.players[p].goods, g);
  }
  protected hand(from: number, to: number, g: Goods) {
    g.forEach((n, i) => {
      this.players[from].goods[i] -= n;
      this.players[to].goods[i] += n;
    });
  }
  protected listed(g: Goods) {
    return list(g);
  }

  act(id: string, m: any): GameEvent[] {
    return this.judge(this.play(id, m));
  }
  /** Dagang beberapa kali sekaligus. Berhenti begitu yang berikutnya tidak bisa; yang pertama gagal = ditolak utuh */
  protected bulk(id: string, { n, ...m }: any): GameEvent[] {
    need(
      Number.isInteger(n) && n >= 1 && n <= BULK_MAX,
      "Jumlah dagangnya tidak bisa",
    );
    const ev: GameEvent[] = [];
    let line = -1,
      k = 0;
    for (; k < n; k++) {
      let got: GameEvent[];
      try {
        got = this.play(id, m);
      } catch (e) {
        if (!k || !(e instanceof RuleError)) throw e;
        break;
      }
      // Baris dagangnya digabung jadi satu; kabar lain tetap ikut
      const [head, ...rest] = got;
      if (line < 0) line = ev.push(head) - 1;
      else ev[line] = head;
      ev.push(...rest);
    }
    const head = ev[line];
    if (head.t === "log")
      ev[line] = {
        ...head,
        text: head.text
          .replace(
            /tukar (\d+) (.+) jadi 1 /,
            (_, r, give) => `tukar ${r * k} ${give} jadi ${k} `,
          )
          .replace("beli 1 ", `beli ${k} `),
      };
    return ev;
  }
  protected play(id: string, m: any): GameEvent[] {
    if ((m?.t === "bank" || m?.t === "coin") && m.n !== undefined)
      return this.bulk(id, m);
    const p = this.players.findIndex((x) => x.id === id),
      me = this.players[p];
    need(me, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Permainan sudah selesai");
    this.lagMs = 0;
    const t = m?.t,
      ev: GameEvent[] = [];
    if (this.phase === "discard") {
      const n = this.owe.get(id);
      need(n && t === "discard", "Tunggu yang lain membuang barang");
      need(
        this.isGoods(m.goods) &&
          total(m.goods) === n &&
          covers(me.goods, m.goods),
        `Pilih tepat ${n} barang`,
      );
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
      if (t === "cancel") {
        this.trade = null;
        this.enter("main");
        return [say("{p} batal menawar", id)];
      }
      need(t === "deal" && !this.waiting.length, "Tunggu jawaban yang lain");
      return this.deal(m.p);
    }
    if (this.phase === "town") {
      need(
        t === "town" && this.townSpots(p).includes(m.v),
        "Tidak bisa di titik itu",
      );
      this.settle(p, m.v, ev);
      this.placed = m.v;
      // Kampung kedua langsung menghasilkan satu barang dari tiap petak di sekitarnya
      if (this.towns.size > this.players.length) {
        const got = this.grid.verts[m.v as number].cells
          .filter((c) => this.map.good[c] >= 0)
          .map((tile) => ({ p: id, good: this.map.good[tile], n: 1, tile }));
        for (const g of got) this.stock(p, g.good, 1);
        ev.push({ t: "yield", got, dry: [] });
      }
      this.enter("route");
      return ev;
    }
    if (this.phase === "route") {
      need(
        t === "route" && this.routeSpots(p).includes(m.e),
        "Jalurnya harus menempel ke kampung barumu",
      );
      this.lay(p, m.e, ev);
      const k = this.routes.size;
      if (k < this.order.length) {
        this.cur = this.order[k];
        this.enter("town");
      } else {
        this.cur = this.order[0];
        this.round = 1;
        this.dawn(ev);
        this.enter("roll");
      }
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
      case "end":
        return this.endTurn(ev);
      case "route": {
        need(this.routeSpots(p).includes(m.e), "Tidak bisa di sisi itu");
        if (this.free) this.free--;
        else this.buy(me, "jalur", this.toll(m.e));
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
        need(
          this.bigSpots(p).includes(m.v),
          "Bandar dibangun di atas kampungmu sendiri",
        );
        this.buy(me, "bandar");
        this.towns.set(m.v, { p, big: true });
        ev.push(say("{p} bangun bandar besar", id));
        this.present(me, "bandar", "bandar baru", ev);
        break;
      case "palace":
        need(
          this.palaceSpots(p).includes(m.v),
          `Keraton dibangun di atas bandarmu, setelah kamu tinggal di ${PALACE_ISLES} pulau`,
        );
        this.buy(me, "keraton");
        this.towns.set(m.v, { p, big: true, top: true });
        ev.push(say("{p} mendirikan keraton", id));
        if (this.pirate >= 0 && this.guarded(this.pirate)) {
          this.pirate = -1;
          ev.push(say("Perompak kabur dari penjaga keraton"));
        }
        break;
      case "buy":
        need(this.deck.length, "Kartunya sudah habis");
        this.mayPick(m.pick);
        this.buy(me, "kartu");
        me.cards.push({ id: this.topCard(m.pick), turn: this.turnNo });
        me.bought++;
        ev.push(say("{p} beli kartu kabar", id));
        break;
      case "feast": {
        need(me.fish, "Kamu belum punya ikan");
        need(!this.feasted, "Panen pakai ikan cukup sekali tiap giliran");
        need(
          this.feasts(p).includes(m.tile),
          "Pilih petak yang ada kampung atau bandarmu",
        );
        me.fish--;
        this.feasted = true;
        const got: Harvest[] = [];
        this.reap(m.tile, got, p);
        ev.push(
          { t: "yield", got, dry: [] },
          say(
            `{p} pakai ikan, dapat ${got.map((g) => `${g.n} ${goodName(g.good).toLowerCase()}`).join(" + ")}`,
            id,
          ),
        );
        this.lagMs = 900;
        break;
      }
      case "tend": {
        need(
          this.now?.id === "pupuk" || this.now?.id === "sengketa",
          "Peristiwanya sudah lewat",
        );
        need(
          this.tends(p).includes(m.tile),
          this.now?.id === "sengketa"
            ? "Pilih petak lawan yang bukan petakmu"
            : "Pilih petakmu yang angkanya masih bisa naik",
        );
        const was = this.map.num[m.tile],
          now = this.now!.id === "pupuk" ? richer(was) : poorer(was);
        this.renumber(this.now!.id, (n, c) => (c === m.tile ? now : n), true);
        this.tended = true;
        ev.push(
          say(
            `{p} ${now === richer(was) ? "memupuk" : "menggugat"} petak ${goodName(this.map.good[m.tile]).toLowerCase()}: ${was} jadi ${now}`,
            id,
          ),
        );
        this.lagMs = 900;
        break;
      }
      case "vote":
        need(
          this.picks && this.now?.id === "musyawarah" && this.poll,
          "Tidak ada musyawarah sekarang",
        );
        need(this.isGood(m.good), "Pilih barangnya");
        this.poll[m.good]++;
        this.tended = true;
        ev.push(
          say(`{p} memilih ${GOODS[m.good].toLowerCase()} di musyawarah`, id),
        );
        break;
      case "bid": {
        need(this.now?.id === "lelang", "Tidak ada lelang sekarang");
        const top = this.bid?.n ?? 0;
        need(
          Number.isInteger(m.n) && m.n > top,
          `Tawaranmu harus lebih dari ${top} koin`,
        );
        need(me.coins >= m.n, "Koinmu tidak cukup");
        need(
          this.tends(p).includes(m.tile),
          "Pilih petakmu yang angkanya masih bisa naik",
        );
        if (this.bid) {
          const old = this.players[this.bid.p];
          old.coins = Math.min(this.purse, old.coins + this.bid.n);
        }
        me.coins -= m.n;
        this.bid = { p, tile: m.tile, n: m.n };
        this.tended = true;
        ev.push(say(`{p} menawar ${m.n} koin di lelang tanah`, id));
        break;
      }
      case "rotate": {
        need(
          this.now?.id === "rotasi" && this.tends(p).includes(m.a),
          "Pilih petakmu dulu",
        );
        need(
          this.beside(m.a).includes(m.b) &&
            this.map.num[m.a] !== this.map.num[m.b],
          "Pilih petak di sebelahnya yang angkanya beda",
        );
        const a = this.map.num[m.a],
          b = this.map.num[m.b];
        this.renumber(
          "rotasi",
          (n, c) => (c === m.a ? b : c === m.b ? a : n),
          true,
        );
        this.tended = true;
        ev.push(
          say(
            `{p} merotasi tanam: ${goodName(this.map.good[m.a]).toLowerCase()} jadi ${b}, ${goodName(this.map.good[m.b]).toLowerCase()} jadi ${a}`,
            id,
          ),
        );
        this.lagMs = 900;
        break;
      }
      case "shoo":
        need(this.land && this.land.rat >= 0, "Tidak ada tikus");
        need(
          this.ratTo(p).includes(m.tile),
          this.shooed
            ? "Mengusir tikus cukup sekali tiap giliran"
            : "Usir tikusnya dari petakmu ke petak sebelahnya, ongkosnya 1 padi",
        );
        this.pay(me, SHOO);
        this.shooed = true;
        this.land.rat = m.tile;
        this.scatter();
        ev.push(
          say(
            `{p} mengusir tikus ke petak ${goodName(this.map.good[m.tile]).toLowerCase()} ${this.map.num[m.tile]}`,
            id,
          ),
        );
        this.lagMs = 900;
        break;
      case "harpoon": {
        const k = this.ocean?.kraken;
        need(k, "Tidak ada gurita");
        need(!this.struck, "Memukul gurita cukup sekali tiap giliran");
        need(
          this.inReach(p),
          "Guritanya terlalu jauh dari kampung dan jalurmu",
        );
        need(
          covers(me.goods, HARPOON),
          `Butuh ${list(HARPOON)} untuk tombaknya`,
        );
        this.pay(me, HARPOON);
        this.struck = true;
        const hit = Math.min(k.hp, 1 + Math.floor(this.rng() * HARPOON_MAX));
        k.hp -= hit;
        me.coins = Math.min(this.purse, me.coins + HARPOON_COINS);
        ev.push({ t: "gurita", p: id, tile: k.at, hit, hp: k.hp });
        if (k.hp) ev.push(say(`{p} menombak gurita, sisa ${k.hp}`, id));
        else {
          me.slain = (me.slain ?? 0) + 1;
          this.ocean!.kraken = null;
          ev.push(
            say(`{p} menumbangkan gurita raksasa, ${KRAKEN_POINTS} poin`, id),
          );
        }
        this.lagMs = 900;
        break;
      }
      case "order": {
        const want = this.royal?.want;
        need(this.on("pesanan") && want, "Belum ada pesanan raja");
        need(covers(me.goods, want), "Barangmu belum cukup untuk pesanan ini");
        this.pay(me, want);
        me.orders = (me.orders ?? 0) + 1;
        this.royal = null;
        ev.push(say(`{p} memenuhi pesanan raja, 1 poin`, id));
        break;
      }
      case "bank": {
        need(
          this.isGood(m.give) && this.isGood(m.get) && m.give !== m.get,
          "Pilih dua barang yang berbeda",
        );
        const r = this.swap(p, m.give, m.get);
        need(
          me.goods[m.give] >= r,
          `Butuh ${r} ${GOODS[m.give].toLowerCase()}`,
        );
        me.goods[m.give] -= r;
        me.goods[m.get]++;
        me.swaps++;
        if (this.fair?.hot === m.give) this.fair!.sold[p] += r;
        ev.push(
          say(
            `{p} tukar ${r} ${GOODS[m.give].toLowerCase()} jadi 1 ${GOODS[m.get].toLowerCase()} di pasar`,
            id,
          ),
        );
        break;
      }
      case "coin":
        need(this.isGood(m.get), "Pilih barangnya");
        need(
          !this.prices || this.dealt[m.get] >= 0,
          `${GOODS[m.get]} baru kamu jual di giliran ini`,
        );
        need(me.coins >= this.price(m.get), `Butuh ${this.price(m.get)} koin`);
        me.coins -= this.price(m.get);
        me.goods[m.get]++;
        if (this.prices) {
          this.prices[m.get] = Math.min(PRICE_MAX, this.prices[m.get] + 1);
          this.dealt[m.get] = 1;
        }
        ev.push(
          say(
            `{p} beli 1 ${GOODS[m.get].toLowerCase()} pakai koin${this.prices ? `, harganya jadi ${this.prices[m.get]}` : ""}`,
            id,
          ),
        );
        break;
      case "sell": {
        need(this.prices, "Pasar hidup tidak menyala di meja ini");
        need(
          this.isGood(m.give) && me.goods[m.give] > 0,
          "Barangnya tidak ada",
        );
        need(
          this.dealt[m.give] <= 0,
          `${GOODS[m.give]} baru kamu beli di giliran ini`,
        );
        const n = sellPrice(this.prices, m.give);
        need(n > 0, `${GOODS[m.give]} sedang tidak laku`);
        need(me.coins < this.purse, "Dompetmu penuh");
        me.goods[m.give]--;
        me.coins = Math.min(this.purse, me.coins + n);
        me.swaps++;
        this.prices[m.give] = Math.max(PRICE_MIN, this.prices[m.give] - 1);
        this.dealt[m.give] = -1;
        if (this.fair?.hot === m.give) this.fair!.sold[p]++;
        ev.push(
          say(
            `{p} jual 1 ${GOODS[m.give].toLowerCase()} seharga ${n} koin, harganya jadi ${this.prices[m.give]}`,
            id,
          ),
        );
        break;
      }
      case "offer": {
        const { give, get } = m;
        need(
          this.bundle(give) &&
            this.bundle(get) &&
            total(give) > 0 &&
            total(get) > 0 &&
            give.every((n, i) => !n || !get[i]),
          "Isi barang yang diberi dan yang diminta",
        );
        need(this.holds(p, give), "Barangmu tidak cukup");
        need(
          this.offers < MAX_OFFERS,
          `Paling banyak ${MAX_OFFERS} tawaran tiap giliran`,
        );
        this.offers++;
        this.trade = { give: [...give], get: [...get], yes: [], no: [] };
        this.enter("trade");
        return [
          say(
            `{p} menawar ${this.listed(give)}, minta ${this.listed(get)}`,
            id,
          ),
        ];
      }
      case "send": {
        const to = this.players.findIndex((x) => x.id === m.to);
        need(
          this.on("tim") && to >= 0 && to !== p && !this.foe(p, to),
          "Barang hanya bisa dikirim ke teman setim",
        );
        need(!this.sent, "Kirim barang cukup sekali tiap giliran");
        need(
          this.isGoods(m.goods) &&
            total(m.goods) > 0 &&
            total(m.goods) <= SEND_MAX,
          `Pilih 1 sampai ${SEND_MAX} barang`,
        );
        need(covers(me.goods, m.goods), "Barangmu tidak cukup");
        this.pay(me, m.goods);
        (m.goods as Goods).forEach((n, i) => {
          this.players[to].goods[i] += n;
        });
        this.sent = true;
        ev.push(
          say(`{p} kirim ${list(m.goods)} ke {q}`, id, this.players[to].id),
        );
        break;
      }
      default:
        throw new RuleError("Pesan tidak dikenal");
    }
    this.seq++;
    return this.judge(ev);
  }
  protected buy(p: Player, what: Build, price = this.cost(what)) {
    need(covers(p.goods, price), "Barangmu belum cukup");
    this.pay(p, price);
  }

  protected playCard(p: number, m: any): GameEvent[] {
    const me = this.players[p],
      at = me.cards.findIndex((c) => c.id === m.card && c.turn < this.turnNo),
      id = me.cards[at]?.id;
    need(
      id && id !== "pusaka",
      me.cards.some((c) => c.id === m.card)
        ? "Kartu yang baru dibeli dipakai mulai giliran depan"
        : "Kamu tidak punya kartu itu",
    );
    need(!this.played, "Satu kartu tiap giliran");
    const ev = [say(`{p} pakai kartu ${CARDS[id].name}`, me.id)];
    if (id === "guling") {
      need(
        this.isGood(m.good) &&
          this.isGood(m.good2) &&
          m.good !== m.good2 &&
          me.goods[m.good],
        "Pilih barang yang kamu punya, lalu barang gantinya",
      );
      const n = me.goods[m.good];
      me.goods[m.good] = 0;
      me.goods[m.good2] += n;
      ev.push(
        say(
          `{p} mengubah ${n} ${GOODS[m.good].toLowerCase()} jadi ${GOODS[m.good2].toLowerCase()}`,
          me.id,
        ),
      );
    }
    if (id === "gembok") me.safe = true;
    if (id === "bantuan") {
      const from = this.richer(p);
      need(
        from.length,
        "Tidak ada lawan yang poinnya lebih tinggi dan punya barang",
      );
      for (const q of from) this.take(q, me, false);
      ev.push(say(`{p} dapat ${from.length} barang bantuan`, me.id));
    }
    if (id === "telik") {
      const q = this.spied(p);
      need(q, "Tidak ada lawan yang punya kartu");
      me.cards.push({
        id: q.cards.splice(Math.floor(this.rng() * q.cards.length), 1)[0].id,
        turn: this.turnNo,
      });
      ev.push(say("{p} mengambil 1 kartu dari {q}", me.id, q.id));
    }
    if (id === "muson") this.wind = true;
    if (id === "harta") {
      need(this.isGood(m.good) && this.isGood(m.good2), "Pilih dua barangnya");
      me.goods[m.good]++;
      me.goods[m.good2]++;
      ev.push(
        say(
          `{p} menggali 1 ${GOODS[m.good].toLowerCase()} dan 1 ${GOODS[m.good2].toLowerCase()}`,
          me.id,
        ),
      );
    }
    if (id === "mandor") {
      need(this.routeSpots(p).length, "Tidak ada tempat lagi untuk jalur");
      this.free = Math.min(2, this.size.stock.jalur - this.routeCount(p));
    }
    if (id === "lumbung") {
      const n = Math.min(5, this.count(p, false) + this.count(p, true)),
        got = this.none();
      for (let k = 0; k < n; k++)
        got[Math.floor(this.rng() * this.kinds.length)]++;
      this.give(me, got);
      ev.push(say(`{p} menerima ${list(got)} dari lumbung`, me.id));
    }
    if (id === "ekspedisi") {
      need(this.phase === "main", "Ekspedisi dipakai setelah lempar dadu");
      need(
        this.farSpots(p).includes(m.v),
        "Pilih titik di pulau yang belum kamu tinggali",
      );
      this.buy(me, "kampung");
      this.settle(p, m.v, ev);
      this.crown(ev);
    }
    if (id === "panen") {
      need(
        this.farms(p).includes(m.tile),
        "Pilih petak yang ada kampung atau bandarmu",
      );
      const got: Harvest[] = [];
      this.reap(m.tile, got);
      ev.push(
        { t: "yield", got, dry: [] },
        say(
          `{p} panen raya di ${goodName(this.map.good[m.tile]).toLowerCase()} ${this.map.num[m.tile]}`,
          me.id,
        ),
      );
    }
    if (id === "upeti") {
      need(this.isGood(m.good), "Pilih barangnya");
      need(
        this.players.some((_, i) => this.tributary(p, i)),
        "Panenmu paling banyak di meja, jadi tidak ada yang bisa ditagih upeti",
      );
      let n = 0;
      for (const [i, q] of this.players.entries())
        if (this.tributary(p, i)) {
          const k = Math.min(2, q.goods[m.good]);
          q.goods[m.good] -= k;
          n += k;
        }
      me.goods[m.good] += n;
      me.stolen += n;
      ev.push(
        say(`{p} terima upeti ${n} ${GOODS[m.good].toLowerCase()}`, me.id),
      );
    }
    me.cards.splice(at, 1);
    this.played = true;
    if (id === "jaga") {
      me.guards++;
      if (
        me.guards >= GUARD_MIN &&
        this.admiral !== p &&
        (this.admiral === null || me.guards > this.players[this.admiral].guards)
      ) {
        this.admiral = p;
        ev.push(say("{p} jadi Laksamana", me.id));
      }
      this.back = this.phase;
      this.enter("pirate");
    } else this.seq++;
    return ev;
  }

  // ---------- bot ----------

  timeout(id: string): GameEvent[] {
    if (this.phase === "main") return this.act(id, { t: "end" });
    if (this.phase === "roll") return this.act(id, { t: "roll" });
    if (this.phase === "trade")
      return this.act(id, { t: id === this.turn ? "cancel" : "decline" });
    return this.bot(id);
  }

  /** Angka petak yang menetap, dipakai bot menimbang tempat membangun */
  protected lasting(c: number) {
    return this.map.num[c];
  }
  /** Nilai titik untuk membangun: seberapa sering panen, barang yang belum dipunya, dan pelabuhan */
  protected worth(p: number, v: number, st: Style = STYLE.sedang) {
    const mine = this.none();
    for (const [w, t] of this.towns)
      if (t.p === p)
        for (const c of this.grid.verts[w].cells)
          if (this.map.good[c] >= 0)
            mine[this.map.good[c]] += chance(this.lasting(c));
    let n = 0;
    const seen = new Set<number>();
    for (const c of this.grid.verts[v].cells) {
      const g = this.map.good[c];
      if (g < 0) continue;
      // Isi kabut tidak diintip: dinilai rata-rata, ditambah barang penemuannya
      if (this.dim(c)) {
        n += 4;
        continue;
      }
      const k = chance(this.lasting(c));
      n += k * (mine[g] ? 1 : st.fresh) * (seen.has(g) ? 0.8 : 1);
      seen.add(g);
    }
    if (this.ocean)
      for (const f of this.ocean.fish)
        if (this.grid.verts[v].cells.includes(f.c)) n += chance(f.n);
    const port = portAt(this.map, v),
      me = this.players[p],
      quest = me.done ? null : me.quest;
    if (port)
      n += st.port * (port.good < 0 ? 1.5 : mine[port.good] > 4 ? 3 : 0.8);
    if (quest === "pelabuhan" && port) n += 4;
    if (quest === "angka") {
      const known = new Set(
        [...this.towns].flatMap(([w, t]) =>
          t.p === p ? this.grid.verts[w].cells.map((c) => this.map.num[c]) : [],
        ),
      );
      n +=
        1.5 *
        new Set(
          this.grid.verts[v].cells
            .filter((c) => !this.dim(c))
            .map((c) => this.map.num[c])
            .filter((x) => x && !known.has(x)),
        ).size;
    }
    if (!this.setup && !this.players[p].isles.has(islandAt(this.map, v)))
      n += st.isle;
    return n;
  }
  /** Kartunya habis, dan tidak ada yang masih bisa membangun kampung atau bandar, sejauh apa pun jalurnya */
  protected get full() {
    return (
      !this.deck.length &&
      this.players.every(
        (_, p) =>
          !this.bigSpots(p).length &&
          !this.palaceSpots(p).length &&
          !this.roomLeft(p),
      )
    );
  }
  /** Masih ada titik kosong yang terjangkau dengan sisa jalur p */
  protected roomLeft(p: number) {
    if (this.count(p, false) >= this.size.stock.kampung) return false;
    const { verts, edges } = this.grid,
      seen = new Set(this.reach(p));
    if ([...seen].some((v) => this.roomy(v))) return true;
    let ring = [...seen].filter((v) => this.linked(p, v));
    for (
      let left = this.size.stock.jalur - this.routeCount(p);
      left > 0 && ring.length;
      left--
    ) {
      const out: number[] = [];
      for (const v of ring)
        for (const e of verts[v].edges) {
          const w = edges[e].a === v ? edges[e].b : edges[e].a,
            t = this.towns.get(w);
          if (this.routes.has(e) || seen.has(w) || !this.passable(e)) continue;
          if (this.roomy(w)) return true;
          seen.add(w);
          if (!t || !this.foe(p, t.p)) out.push(w);
        }
      ring = out;
    }
    return false;
  }
  /** Sisi pertama menuju titik kosong terbaik, dihitung dari jaringan sendiri */
  protected headFor(
    p: number,
    st: Style = STYLE.sedang,
    far = 4,
  ): number | null {
    let best: { e: number; n: number } | null = null;
    const dist = new Map<number, { d: number; e: number }>(),
      queue: number[] = [];
    for (const v of this.reach(p))
      if (this.linked(p, v)) {
        dist.set(v, { d: 0, e: -1 });
        queue.push(v);
      }
    for (let v = queue.shift(); v !== undefined; v = queue.shift()) {
      const at = dist.get(v)!;
      if (at.d && this.roomy(v)) {
        const n = this.worth(p, v, st) / (at.d + st.near);
        if (!best || n > best.n) best = { e: at.e, n };
      }
      const t = this.towns.get(v);
      if (at.d >= far || (t && this.foe(p, t.p))) continue;
      for (const e of this.grid.verts[v].edges) {
        const w =
          this.grid.edges[e].a === v
            ? this.grid.edges[e].b
            : this.grid.edges[e].a;
        if (this.routes.has(e) || dist.has(w) || !this.passable(e)) continue;
        dist.set(w, { d: at.d + 1, e: at.d ? at.e : e });
        // Harta dan kolam ikan juga layak didatangi. Jalur ke laut mahal ditunda
        if (this.ocean && seaEdge(this.map, e)) {
          const near = this.grid.edges[e].cells,
            n =
              (near.filter((c) => this.ocean!.loot.includes(c)).length * 14 +
                this.ocean.fish
                  .filter((f) => near.includes(f.c) && !this.touches(p, f.c))
                  .reduce((a, f) => a + chance(f.n), 0)) /
              (at.d + 1 + st.near);
          if (n && (!best || n > best.n)) best = { e: at.d ? at.e : e, n };
        }
        queue.push(w);
      }
    }
    // Di sekitarnya sudah habis: lihat lebih jauh, misalnya pulau kosong di seberang
    return best ? best.e : far < 5 ? this.headFor(p, st, 14) : null;
  }
  /** Cuma di Jagat Rempah: bengkel yang sudah membuat sekian barang jadi */
  protected famed(_town: { level?: number }) {
    return false;
  }
  /** Yang ingin dibangun, yang terpenting duluan */
  protected wishes(p: number): Build[] {
    const out: Build[] = [];
    if (this.townSpots(p).length) out.push("kampung");
    if (this.bigSpots(p).length) out.push("bandar");
    if (
      !out.includes("kampung") &&
      this.count(p, false) < this.size.stock.kampung &&
      this.routeCount(p) < this.size.stock.jalur &&
      this.headFor(p) !== null
    )
      out.push("jalur");
    // Harganya mahal: diincar kalau barangnya hampir lengkap, supaya bot tidak berhenti membangun demi keraton
    if (this.palaceSpots(p).length) {
      if (total(this.lack(p, "keraton")) <= PALACE_NEAR) out.unshift("keraton");
      else out.push("keraton");
    }
    if (this.deck.length) out.push("kartu");
    return out;
  }
  /** Barangnya cukup; Jagat Rempah menambah inflasi */
  protected affords(p: number, what: Build) {
    return covers(this.players[p].goods, this.cost(what));
  }
  protected lack(p: number, what: Build) {
    return this.cost(what).map((n, i) =>
      Math.max(0, n - this.players[p].goods[i]),
    );
  }

  /** Alasan lain mendaratkan perompak di petak ini; Jagat Rempah menambah karavan lawan yang bisa ditahan */
  protected lure(_tile: number) {
    return 0;
  }
  protected pickPirate(): object {
    const score = (tile: number) =>
      this.grid.cells[tile].verts.reduce(
        (a, v) => {
          const t = this.towns.get(v);
          return t
            ? a +
                chance(this.map.num[tile]) *
                  (t.big ? 2 : 1) *
                  (this.foe(this.cur, t.p) ? 1 + this.open(t.p) / 6 : -3)
            : a;
        },
        this.victims(tile, this.cur).length ? 3 : 0,
      ) +
      this.lure(tile) +
      this.rng();
    const tiles = this.map.island.flatMap((x, i) =>
      x >= 0 && i !== this.pirate && !this.dim(i) && !this.guarded(i)
        ? [i]
        : [],
    );
    const tile = tiles
      .map((i) => ({ i, n: score(i) }))
      .sort((a, b) => b.n - a.n)[0].i;
    const from = this.victims(tile, this.cur).sort(
      (a, b) =>
        Number(!!this.players[a].fish) - Number(!!this.players[b].fish) ||
        this.open(b) - this.open(a),
    )[0];
    return { t: "pirate", tile, from: this.players[from]?.id };
  }
  /** Barang yang paling tidak dibutuhkan dibuang duluan */
  protected spare(p: number, n: number) {
    const left = [...this.players[p].goods],
      out = this.none(),
      want = this.cost(this.wishes(p)[0] ?? "kartu");
    for (let k = 0; k < n; k++) {
      const i = left
        .map((x, g) => (x ? x - want[g] * 1.5 : -99))
        .reduce((b, x, g, xs) => (x > xs[b] ? g : b), 0);
      left[i]--;
      out[i]++;
    }
    return out;
  }

  /** Seberapa jauh bot Sulit menimbang. Peta yang lebih besar dapat jatah lebih kecil supaya server tidak tertahan */
  protected get thinking() {
    return { steps: 1600, depth: 45 };
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    // Ronde yang dihidupkan lagi dari simpanan membawa peta yang belum dibekukan
    Object.freeze(this.map);
    const usual = this.habit(
      id,
      level === "sulit" ? STYLE.sulit : STYLE.sedang,
    );
    if (slips(level, this.rng, 0.5)) {
      const p = this.at(id);
      if (this.phase === "town")
        return this.act(id, {
          t: "town",
          v: pickAny(this.townSpots(p), this.rng),
        });
      if (this.phase === "main") return this.act(id, { t: "end" });
    }
    if (level !== "sulit" || this.phase === "discard" || this.phase === "rest")
      return this.act(id, usual);
    return this.act(
      id,
      ponder(this, id, [usual, ...this.others(id, usual)], this.rng, {
        ...this.thinking,
        habit: true,
        score: (g) => g.outlook(this.at(id)),
      }),
    );
  }
  /** Pilihan lain yang layak dibandingkan dengan kebiasaan bot */
  protected others(id: string, usual: object): object[] {
    const p = this.at(id),
      me = this.players[p],
      best = (vs: number[], n: number) =>
        vs
          .map((v) => ({ v, n: this.worth(p, v) }))
          .sort((a, b) => b.n - a.n)
          .slice(0, n)
          .map((x) => x.v),
      out: object[] = [];
    if (this.phase === "town")
      out.push(...best(this.townSpots(p), 5).map((v) => ({ t: "town", v })));
    else if (this.phase === "route")
      out.push(...this.routeSpots(p).map((e) => ({ t: "route", e })));
    else if (this.phase === "trade") {
      if (p === this.cur) return [];
      out.push(
        { t: "decline" },
        ...(covers(me.goods, this.trade!.get) ? [{ t: "accept" }] : []),
      );
    } else if (this.phase === "main") {
      out.push({ t: "end" });
      if (this.royal && covers(me.goods, this.royal.want))
        out.push({ t: "order" });
      if (this.affords(p, "keraton"))
        out.push(
          ...this.palaceSpots(p)
            .slice(0, 1)
            .map((v) => ({ t: "palace", v })),
        );
      if (this.affords(p, "bandar"))
        out.push(...best(this.bigSpots(p), 2).map((v) => ({ t: "city", v })));
      if (this.affords(p, "kampung"))
        out.push(...best(this.townSpots(p), 2).map((v) => ({ t: "town", v })));
      {
        const e = this.headFor(p);
        if (
          e !== null &&
          covers(me.goods, this.toll(e)) &&
          this.routeSpots(p).includes(e)
        )
          out.push({ t: "route", e });
      }
      if (this.canHit(p)) out.push({ t: "harpoon" });
      {
        const tile = this.feasts(p).sort(
          (a, b) => chance(this.map.num[b]) - chance(this.map.num[a]),
        )[0];
        if (tile !== undefined) out.push({ t: "feast", tile });
      }
      if (covers(me.goods, this.cost("kartu")) && this.deck.length)
        out.push({ t: "buy" });
      // Menukar kelebihan ke bank untuk melengkapi yang kurang satu
      for (const w of this.wishes(p).slice(0, 3)) {
        const lack = this.lack(p, w),
          g = lack.findIndex((x) => x > 0);
        if (total(lack) !== 1) continue;
        if (this.canBuy(p, g)) out.push({ t: "coin", get: g });
        const from = me.goods.findIndex(
          (x, i) => i !== g && x - this.cost(w)[i] >= this.swap(p, i, g),
        );
        if (from >= 0) out.push({ t: "bank", give: from, get: g });
      }
    } else if (this.phase === "roll") out.push({ t: "roll" });
    const seen = new Set([JSON.stringify(usual)]);
    return out.filter(
      (m) => !seen.has(JSON.stringify(m)) && seen.add(JSON.stringify(m)),
    );
  }
  /** Posisi p dibanding lawan terbaiknya, 0-1: poin, hasil panen, dan isi tangan */
  protected outlook(p: number) {
    if (this.winner) return this.winners.includes(this.players[p].id) ? 1 : 0;
    const value = (q: number) => {
      let n =
        this.points(q) +
        total(this.players[q].goods) * 0.08 +
        this.players[q].coins * 0.04 +
        this.players[q].cards.length * 0.25 +
        this.length(q) * 0.05;
      const x = this.players[q];
      if (x.quest && !x.done)
        n += Math.min(
          1,
          this.progress(q, x.quest) / questGoal(x.quest, this.map.size),
        );
      const kinds = new Set<number>();
      for (const [v, t] of this.towns)
        if (t.p === q)
          for (const c of this.grid.verts[v].cells)
            if (this.map.good[c] >= 0) {
              n += chance(this.lasting(c)) * (t.big ? 2 : 1) * 0.16;
              kinds.add(this.map.good[c]);
            }
      return n + kinds.size * 0.25;
    };
    const team = (q: number) => this.side(q).reduce((a, x) => a + value(x), 0);
    return (
      1 /
      (1 +
        Math.exp(
          (Math.max(
            ...this.players.map((_, q) => (this.foe(p, q) ? team(q) : -9)),
          ) -
            team(p)) /
            1.6,
        ))
    );
  }
  /** Isi tangan dan kartu lawan ditebak ulang; jumlahnya terlihat semua orang */
  blur(id: string, rng: Rng) {
    const foes = this.players.filter((_, q) => this.foe(this.at(id), q)),
      pool = shuffle(
        [...this.deck, ...foes.flatMap((x) => x.cards.map((c) => c.id))],
        rng,
      );
    // Yang menawar pasti punya barangnya, begitu juga yang sudah setuju
    const sure = (x: Player) =>
      !this.trade
        ? this.none()
        : x === this.players[this.cur]
          ? this.trade.give
          : this.trade.yes.includes(x.id)
            ? this.trade.get
            : this.none();
    const goods = shuffle(
      foes.flatMap((x) =>
        x.goods.flatMap((n, g) => Array<number>(n - sure(x)[g]).fill(g)),
      ),
      rng,
    );
    for (const x of foes) {
      for (const c of x.cards) c.id = pool.pop()!;
      const n = total(x.goods) - total(sure(x));
      x.goods = [...sure(x)];
      for (let k = 0; k < n; k++) x.goods[goods.pop()!]++;
    }
    this.deck = pool;
    // Isi kabut juga ditebak: petak yang tertutup diacak ulang di antara sesamanya
    if (this.fog?.size) {
      const at = this.mist(),
        mix = shuffle([...at], rng),
        good = [...this.map.good],
        num = [...this.map.num];
      at.forEach((c, i) => {
        good[c] = this.map.good[mix[i]];
        num[c] = this.map.num[mix[i]];
      });
      this.map = { ...this.map, good, num };
    }
    // Misi lawan yang belum tuntas juga rahasia: ditebak dari yang belum terbuka dan memang belum terpenuhi
    if (this.on("misi")) {
      const open = shuffle(
        questsOf(this.map.size).filter(
          (q) =>
            !this.players.some(
              (x) => (!foes.includes(x) || x.done) && x.quest === q,
            ),
        ),
        rng,
      );
      for (const x of foes)
        if (!x.done)
          x.quest = open.splice(
            Math.max(
              0,
              open.findIndex(
                (q) =>
                  this.progress(this.at(x.id), q) < questGoal(q, this.map.size),
              ),
            ),
            1,
          )[0];
    }
  }
  /** Langkah kebiasaan bot; bot tingkat Sulit memakainya sebagai pembanding */
  protected habit(id: string, st: Style = STYLE.sedang): object {
    const p = this.players.findIndex((x) => x.id === id),
      me = this.players[p];
    const top = (vs: number[]) =>
      vs
        .map((v) => ({ v, n: this.worth(p, v, st) + this.rng() * st.noise }))
        .sort((a, b) => b.n - a.n)[0].v;
    switch (this.phase) {
      case "town":
        return { t: "town", v: top(this.townSpots(p)) };
      case "route": {
        // Arahkan ke titik kosong terbaik dua langkah dari kampung baru
        const far = (e: number) => {
          const w =
            this.grid.edges[e].a === this.placed
              ? this.grid.edges[e].b
              : this.grid.edges[e].a;
          return Math.max(
            0,
            ...this.grid.verts[w].near.map((x) =>
              this.roomy(x) ? this.worth(p, x, st) : 0,
            ),
          );
        };
        return {
          t: "route",
          e: this.routeSpots(p)
            .map((e) => ({ e, n: far(e) }))
            .sort((a, b) => b.n - a.n)[0].e,
        };
      }
      case "rest":
        return { t: "lanjut" };
      case "discard":
        return { t: "discard", goods: this.spare(p, this.owe.get(id)!) };
      case "pirate":
        return this.pickPirate();
      case "trade":
        return this.botTrade(p);
      case "roll": {
        const hurt =
          this.pirate >= 0 &&
          this.grid.cells[this.pirate].verts.some(
            (v) => this.towns.get(v)?.p === p,
          );
        return hurt && this.usable(me, "jaga")
          ? { t: "card", card: "jaga" }
          : { t: "roll" };
      }
    }
    if (this.free) {
      const e = this.headFor(p, st) ?? this.routeSpots(p)[0];
      if (e !== undefined && this.routeSpots(p).includes(e))
        return { t: "route", e };
      if (this.routeSpots(p).length)
        return { t: "route", e: this.routeSpots(p)[0] };
    }
    const wish = this.wishes(p),
      royal = this.royal?.want;
    if (
      royal &&
      covers(me.goods, royal) &&
      (this.sum(p) + 1 >= this.goal ||
        !wish.some(
          (w) =>
            (w === "kampung" || w === "bandar") &&
            covers(me.goods, this.cost(w)),
        ))
    )
      return { t: "order" };
    if (this.usable(me, "telik") && this.spied(p))
      return { t: "card", card: "telik" };
    if (this.usable(me, "bantuan") && this.richer(p).length)
      return { t: "card", card: "bantuan" };
    if (this.usable(me, "guling")) {
      // Barang yang paling berlebih diubah kalau itu melengkapi bangunan
      for (const w of wish.slice(0, 2)) {
        const lack = this.lack(p, w),
          g = lack.findIndex((x) => x > 0),
          from = me.goods.findIndex(
            (x, i) => i !== g && !this.cost(w)[i] && x >= lack[g],
          );
        if (g >= 0 && lack.filter(Boolean).length === 1 && from >= 0)
          return { t: "card", card: "guling", good: from, good2: g };
      }
    }
    if (this.usable(me, "harta")) {
      const lack = wish[0] ? this.lack(p, wish[0]) : this.none(),
        want = lack.flatMap((n, g) => Array<number>(n).fill(g));
      return {
        t: "card",
        card: "harta",
        good: want[0] ?? 4,
        good2: want[1] ?? want[0] ?? 2,
      };
    }
    if (this.usable(me, "lumbung") && total(me.goods) <= 5)
      return { t: "card", card: "lumbung" };
    if (
      this.usable(me, "ekspedisi") &&
      this.affords(p, "kampung") &&
      this.farSpots(p).length
    )
      return { t: "card", card: "ekspedisi", v: top(this.farSpots(p)) };
    if (
      this.usable(me, "mandor") &&
      wish.includes("jalur") &&
      this.headFor(p, st) !== null
    )
      return { t: "card", card: "mandor" };
    if (st.city && wish[0] === "kampung" && wish[1] === "bandar")
      wish.splice(0, 2, "bandar", "kampung");
    {
      // Pupuk: petak yang paling banyak hasilnya buat sendiri. Sengketa: yang paling merugikan pemimpin
      const gain = (c: number) =>
        this.grid.cells[c].verts.reduce((a, v) => {
          const t = this.towns.get(v),
            k = t?.big ? 2 : 1;
          return t
            ? a +
                (this.foe(p, t.p)
                  ? -k *
                    (this.now!.id === "pupuk" ? 0.5 : 1 + this.open(t.p) / 6)
                  : k)
            : a;
        }, 0) * (this.now!.id === "pupuk" ? 1 : -1);
      const tile = this.tends(p).sort((a, b) => gain(b) - gain(a))[0],
        id = this.now?.id;
      if (tile !== undefined && (id === "pupuk" || id === "sengketa"))
        return { t: "tend", tile };
      // Bangunan sendiri di petak ini dikurangi setengah bangunan lawan
      const share = (c: number) =>
          this.grid.cells[c].verts.reduce((a, v) => {
            const t = this.towns.get(v),
              k = t?.big ? 2 : 1;
            return t ? a + (this.foe(p, t.p) ? -k / 2 : k) : a;
          }, 0),
        rise = (c: number, to: number) =>
          (chance(to) - chance(this.map.num[c])) * share(c);
      if (tile !== undefined && id === "lelang") {
        const best = this.tends(p).sort(
            (a, b) =>
              rise(b, richer(richer(this.map.num[b]))) -
              rise(a, richer(richer(this.map.num[a]))),
          )[0],
          top = this.bid?.n ?? 0;
        if (top < 5 && (!this.bid || this.foe(p, this.bid.p)))
          return {
            t: "bid",
            tile: best,
            n: Math.min(me.coins, top + 1 + Math.floor(this.rng() * 2)),
          };
      }
      if (tile !== undefined && id === "rotasi") {
        const best = this.tends(p)
          .flatMap((a) =>
            this.beside(a).map((b) => ({
              a,
              b,
              n: rise(a, this.map.num[b]) + rise(b, this.map.num[a]),
            })),
          )
          .sort((x, y) => y.n - x.n)[0];
        if (best && best.n > 0) return { t: "rotate", a: best.a, b: best.b };
      }
      if (this.picks) {
        const good = this.kinds
          .map((_, g) => ({
            g,
            n: this.map.good.reduce(
              (a, x, c) =>
                a +
                (x === g && !this.dim(c)
                  ? rise(c, richer(this.map.num[c]))
                  : 0),
              0,
            ),
          }))
          .sort((a, b) => b.n - a.n)[0];
        return { t: "vote", good: good.g };
      }
      const flee = this.ratTo(p).sort(
        (a, b) =>
          chance(this.map.num[a]) * share(a) -
          chance(this.map.num[b]) * share(b),
      )[0];
      if (
        flee !== undefined &&
        (me.goods[2] > 1 || chance(this.map.num[this.land!.rat]) > 3) &&
        chance(this.map.num[flee]) * share(flee) <
          chance(this.map.num[this.land!.rat]) * share(this.land!.rat)
      )
        return { t: "shoo", tile: flee };
    }
    const kraken = this.ocean?.kraken;
    if (
      kraken &&
      this.canHit(p) &&
      (kraken.hp <= HARPOON_MAX ||
        me.goods[0] > 1 ||
        this.touches(p, kraken.at))
    )
      return { t: "harpoon" };
    for (const w of wish) {
      if (w === "jalur") {
        const e = this.headFor(p, st);
        if (
          e !== null &&
          covers(me.goods, this.toll(e)) &&
          this.routeSpots(p).includes(e)
        )
          return { t: "route", e };
        continue;
      }
      if (!this.affords(p, w)) continue;
      if (w === "kampung") return { t: "town", v: top(this.townSpots(p)) };
      if (w === "keraton") return { t: "palace", v: this.palaceSpots(p)[0] };
      if (w === "bandar") return { t: "city", v: top(this.bigSpots(p)) };
      if (
        total(me.goods) > st.card ||
        (me.quest === "kabar" && !me.done) ||
        !wish.includes("bandar")
      )
        return { t: "buy" };
    }
    const aim = wish[0];
    {
      // Ikan dipakai buat barang yang kurang; satu disimpan untuk menahan rampasan, kecuali langsung melengkapi bangunan
      const lack = aim ? this.lack(p, aim) : this.none(),
        gain = (c: number) =>
          this.grid.cells[c].verts.reduce((a, v) => {
            const t = this.towns.get(v);
            return t?.p === p ? a + (t.big ? 2 : 1) : a;
          }, 0),
        n = (c: number) =>
          Math.min(gain(c), lack[this.map.good[c]]) * 3 + gain(c);
      const tile = this.feasts(p).sort((a, b) => n(b) - n(a))[0];
      if (
        tile !== undefined &&
        (me.fish! > 1
          ? total(me.goods) < this.handBrim
          : total(lack) > 0 &&
            gain(tile) >= total(lack) &&
            lack[this.map.good[tile]] === total(lack))
      )
        return { t: "feast", tile };
    }
    if (this.usable(me, "jaga") && (me.guards >= 1 || total(me.goods) < 6))
      return { t: "card", card: "jaga" };
    if (this.usable(me, "panen")) {
      const lack = aim ? this.lack(p, aim) : this.none(),
        yields = (c: number) =>
          this.grid.cells[c].verts.reduce((a, v) => {
            const t = this.towns.get(v),
              k = t?.big ? 2 : 1;
            return t ? a + (this.foe(p, t.p) ? -k * 0.7 : k) : a;
          }, 0) + (lack[this.map.good[c]] ? 1 : 0);
      const tile = this.farms(p).sort((a, b) => yields(b) - yields(a))[0];
      if (tile !== undefined && yields(tile) >= 2)
        return { t: "card", card: "panen", tile };
    }
    for (const w of wish.slice(0, 2)) {
      const lack = this.lack(p, w),
        n = total(lack),
        g = lack.findIndex((x) => x > 0);
      if (!n) continue;
      if (
        this.usable(me, "muson") &&
        me.goods.reduce(
          (a, x, i) => a + Math.floor(Math.max(0, x - this.cost(w)[i]) / 2),
          0,
        ) >= n
      )
        return { t: "card", card: "muson" };
      if (
        this.usable(me, "upeti") &&
        this.players.reduce(
          (a, q, i) => a + (this.tributary(p, i) ? Math.min(2, q.goods[g]) : 0),
          0,
        ) >= 2
      )
        return { t: "card", card: "upeti", good: g };
      // Hanya ditukar kalau sesudahnya barangnya lengkap, atau tangannya sudah kepenuhan
      const extra = me.goods.map((x, i) =>
        Math.floor(Math.max(0, x - this.cost(w)[i]) / this.swap(p, i, g)),
      );
      // Pasar hidup: kelebihan barang yang paling mahal dijual kalau koinnya jadi cukup untuk yang kurang
      const over = me.goods.map((x, i) => Math.max(0, x - this.cost(w)[i])),
        sale =
          this.prices && this.dealt[g] >= 0 && me.coins < this.price(g)
            ? over
                .map((x, i) => ({ i, n: x && i !== g ? this.resale(i) : 0 }))
                .sort((a, b) => b.n - a.n)
            : [];
      if (
        n === 1 &&
        sale[0]?.n &&
        me.coins + sale.reduce((a, x) => a + x.n, 0) >= this.price(g) &&
        !extra.some(Boolean)
      )
        return { t: "sell", give: sale[0].i };
      if (
        total(extra) + Math.floor(me.coins / this.price(g)) < n &&
        total(me.goods) <= this.handMax &&
        me.coins < this.purse
      )
        continue;
      if (this.canBuy(p, g)) return { t: "coin", get: g };
      const from = extra.findIndex((x) => x > 0);
      if (from >= 0) return { t: "bank", give: from, get: g };
    }
    if (royal) {
      const lack = royal.map((n, i) => Math.max(0, n - me.goods[i])),
        g = lack.findIndex((x) => x > 0),
        from = me.goods.findIndex(
          (x, i) => i !== g && x - royal[i] >= this.swap(p, i, g),
        );
      if (total(lack) === 1 && this.canBuy(p, g)) return { t: "coin", get: g };
      if (total(lack) === 1 && from >= 0)
        return { t: "bank", give: from, get: g };
    }
    if (this.fair) {
      // Demam rempah: kelebihan barang yang laku dijual kalau itu bisa merebut poinnya
      const { hot, sold } = this.fair,
        r = this.rate(p, hot),
        rest = Math.max(FEVER_MIN - 1, ...sold.filter((_, q) => q !== p)),
        over = me.goods[hot] - (aim ? this.cost(aim)[hot] : 0),
        lack = aim ? this.lack(p, aim) : this.none();
      const want = lack
        .map((n, g) => ({ n, g }))
        .filter((x) => x.g !== hot)
        .sort((a, b) => b.n - a.n)[0].g;
      if (
        over >= r &&
        sold[p] <= rest &&
        sold[p] + Math.floor(over / r) * r > rest
      )
        return { t: "bank", give: hot, get: want };
    }
    if (
      this.prices &&
      total(me.goods) >= this.handBrim &&
      me.coins < this.purse
    ) {
      const over = me.goods
        .map((x, i) => ({
          i,
          n: x > (aim ? this.cost(aim)[i] : 0) ? this.resale(i) : 0,
        }))
        .sort((a, b) => b.n - a.n)[0];
      if (over.n) return { t: "sell", give: over.i };
    }
    if (this.usable(me, "gembok") && total(me.goods) >= this.handBrim)
      return { t: "card", card: "gembok" };
    const gift = this.gift(p, aim);
    if (gift) return gift;
    if (aim && !this.offers && this.rng() < st.offer) {
      const lack = this.lack(p, aim),
        g = lack.findIndex((x) => x > 0),
        over = me.goods.map((x, i) => x - this.cost(aim)[i]),
        s = over.indexOf(Math.max(...over));
      if (g >= 0 && total(lack) <= 2 && over[s] > 0 && s !== g)
        return {
          t: "offer",
          give: this.none().map((_, i) => Number(i === s)),
          get: this.none().map((_, i) => Number(i === g)),
        };
    }
    return { t: "end" };
  }
  /** Kiriman yang melengkapi bangunan teman, atau menyelamatkan tangan yang kepenuhan dari angka 7 */
  protected gift(p: number, aim?: Build): object | null {
    if (!this.on("tim") || this.sent) return null;
    const me = this.players[p],
      keep = aim ? this.cost(aim) : this.none(),
      over = me.goods.map((x, i) => Math.max(0, x - keep[i]));
    for (const q of this.side(p)) {
      if (q === p) continue;
      for (const w of this.wishes(q).slice(0, 2)) {
        const lack = this.lack(q, w),
          n = total(lack);
        if (n && n <= SEND_MAX && covers(over, lack))
          return { t: "send", to: this.players[q].id, goods: lack };
      }
    }
    const to = this.side(p)
        .filter((q) => q !== p)
        .sort(
          (a, b) => total(this.players[a].goods) - total(this.players[b].goods),
        )[0],
      n = Math.min(
        SEND_MAX,
        total(me.goods) - this.handBrim,
        this.handBrim - total(this.players[to].goods),
        total(over),
      );
    if (n <= 0) return null;
    const goods = this.none();
    for (let k = 0; k < n; k++) {
      const i = over.indexOf(Math.max(...over));
      over[i]--;
      goods[i]++;
    }
    return { t: "send", to: this.players[to].id, goods };
  }
  protected usable(p: Player, id: CardId) {
    return (
      !this.played && p.cards.some((c) => c.id === id && c.turn < this.turnNo)
    );
  }
  protected botTrade(p: number): object {
    const t = this.trade!;
    if (p === this.cur)
      return {
        t: "deal",
        p: [...t.yes].sort(
          (a, b) =>
            Number(this.foe(p, this.at(a))) - Number(this.foe(p, this.at(b))) ||
            this.shown(this.at(a)) - this.shown(this.at(b)),
        )[0],
      };
    const me = this.players[p],
      after = me.goods.map((n, i) => n - t.get[i] + t.give[i]);
    // Yang hampir menang tidak dibantu
    let ok =
      covers(me.goods, t.get) &&
      (!this.foe(p, this.cur) || this.shown(this.cur) < this.goal - 2);
    if (ok) {
      const gap = (goods: Goods) =>
        Math.min(
          ...this.wishes(p).map((w) =>
            total(this.cost(w).map((n, i) => Math.max(0, n - goods[i]))),
          ),
        );
      const now = gap(me.goods),
        then = gap(after);
      ok = then < now || (then === now && total(t.give) > total(t.get));
    }
    return { t: ok ? "accept" : "decline" };
  }
  protected task(p: number) {
    const x = this.players[p];
    return x.quest
      ? {
          id: x.quest,
          have: this.progress(p, x.quest),
          n: questGoal(x.quest, this.map.size),
          done: x.done,
        }
      : null;
  }
  protected at(id: string) {
    return this.players.findIndex((p) => p.id === id);
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.at(id);
    if (p < 0) return { cards: 0, called: false, score: "" };
    return {
      cards: total(this.players[p].goods),
      called: false,
      score: `${this.winner ? this.points(p) : this.open(p)} poin`,
    };
  }
  view(id: string): Omit<RempahView, "remainingMs" | "totalMs"> {
    const p = this.at(id),
      me = this.players[p],
      mine = p === this.cur && !this.winner,
      main = mine && this.phase === "main";
    const afford = (w: Build) => main && this.affords(p, w);
    return {
      kind: "rempah",
      turn: this.turn,
      winner: this.winner,
      winners: this.winners,
      phase: this.phase,
      goal: this.goal,
      turnNo: this.turnNo,
      round: this.round,
      map: this.fog?.size
        ? {
            ...this.map,
            good: this.map.good.map((g, c) => (this.dim(c) ? -1 : g)),
            num: this.map.num.map((n, c) => (this.dim(c) ? 0 : n)),
          }
        : this.map,
      fog: [...(this.fog ?? [])],
      order: this.royal
        ? {
            want: this.royal.want,
            left: Math.max(1, ORDER_LAST - (this.round - this.royal.since)),
            can: main && covers(me.goods, this.royal.want),
          }
        : null,
      dice: this.dice,
      pirate: this.pirate,
      deck: this.deck.length,
      dry: this.map.num.flatMap((n, c) =>
        n && !this.dim(c) && !this.crop(c) ? [c] : [],
      ),
      season: this.season,
      full:
        this.fullAt < 0 ? 0 : Math.max(1, this.fullAt + FULL_LAST - this.round),
      idle: this.mentok,
      land: this.land
        ? {
            wear: this.land.wear,
            rat: this.land.rat,
            volcano: this.land.volcano,
          }
        : null,
      fair: this.fair
        ? {
            hot: this.fair.hot,
            left: Math.max(1, FEVER_EVERY - (this.round - this.fair.since)),
            sold: this.fair.sold,
          }
        : null,
      poll: this.poll,
      bid: this.bid ? { p: this.players[this.bid.p].id, n: this.bid.n } : null,
      ocean: this.ocean ? { ...this.ocean, hit: main && this.canHit(p) } : null,
      towns: [...this.towns].map(([v, t]) => ({
        v,
        p: this.players[t.p].id,
        big: t.big,
        top: !!t.top,
        ...(t.job ? { job: t.job } : {}),
        ...(this.famed(t) ? { famed: true } : {}),
      })),
      routes: [...this.routes].map(([e, q]) => ({ e, p: this.players[q].id })),
      players: this.players.map((x, i) => ({
        id: x.id,
        goods: total(x.goods),
        coins: x.coins,
        fish: x.fish ?? 0,
        cards: x.cards.length,
        guards: x.guards,
        points: this.winner ? this.points(i) : this.open(i),
        // Pusaka rahasia sampai ronde selesai; punyamu sendiri dikirim lewat `secret`
        from: [
          ...this.earned(i),
          {
            name: "Kartu Pusaka",
            points: this.winner ? this.points(i) - this.open(i) : 0,
          },
        ].filter((s) => s.points),
        bonus: x.bonus,
        length: this.length(i),
        longest: this.longest === i,
        admiral: this.admiral === i,
        owes: this.owe.get(x.id) ?? 0,
        safe: !!x.safe,
        quest:
          x.quest && (x.done || this.winner)
            ? { id: x.quest, done: x.done }
            : null,
      })),
      hand: me ? [...me.goods] : this.none(),
      cards: me
        ? me.cards.map((c) => ({
            id: c.id,
            ready:
              this.fits(p, c.id) &&
              c.turn < this.turnNo &&
              !this.played &&
              mine &&
              (this.phase === "main" || this.phase === "roll"),
          }))
        : [],
      secret: me ? this.sum(p) - this.shown(p) : 0,
      rates: this.kinds.map((_, g) => (me ? this.rate(p, g) : 4)),
      spots: {
        town:
          mine && (this.phase === "town" || this.phase === "main")
            ? this.townSpots(p)
            : [],
        city: main ? this.bigSpots(p) : [],
        palace: main ? this.palaceSpots(p) : [],
        route:
          mine && (this.phase === "route" || this.phase === "main")
            ? this.routeSpots(p)
            : [],
        feast: main ? this.feasts(p) : [],
        tend: main ? this.tends(p) : [],
        rat: main ? this.ratTo(p) : [],
        expedition: main ? this.farSpots(p) : [],
      },
      free: mine ? this.free : 0,
      can: {
        roll: mine && this.phase === "roll",
        end: main,
        jalur:
          main &&
          (this.free > 0 ||
            (this.ocean || this.climate
              ? this.routeSpots(p).some((e) => covers(me.goods, this.toll(e)))
              : covers(me.goods, this.cost("jalur")))),
        kampung: afford("kampung"),
        bandar: afford("bandar"),
        kartu: afford("kartu") && this.deck.length > 0,
        offer: main && this.offers < MAX_OFFERS,
        pick: main && this.picks,
        send: main && this.on("tim") && !this.sent,
      },
      mates: me
        ? this.side(p)
            .filter((q) => q !== p)
            .map((q) => ({
              id: this.players[q].id,
              goods: [...this.players[q].goods],
              cards: this.players[q].cards.map((c) => c.id),
              quest: this.task(q),
            }))
        : [],
      extra: this.extra,
      prices: this.prices,
      dealt: this.dealt,
      now: this.now,
      next: this.next,
      quest: me ? this.task(p) : null,
      wind: mine && this.wind,
      trade: this.trade && { by: this.turn, ...this.trade, wait: this.waiting },
    };
  }
  recap(ids: string[]) {
    const at = ids.map((id) => this.at(id)),
      often = this.rolls.indexOf(Math.max(...this.rolls));
    const tops = (p: number) =>
      [...this.towns.values()].filter((t) => t.p === p && t.top).length;
    return {
      rows: [
        { label: "Kampung", v: at.map((p) => this.count(p, false)) },
        { label: "Bandar", v: at.map((p) => this.count(p, true) - tops(p)) },
        ...(this.on("keraton") ? [{ label: "Keraton", v: at.map(tops) }] : []),
        { label: "Jalur terpanjang", v: at.map((p) => this.length(p)) },
        { label: "Kapal jaga", v: at.map((p) => this.players[p].guards) },
        {
          label: "Pulau baru dirintis",
          v: at.map((p) => this.players[p].bonus),
        },
        {
          label: "Kartu pusaka",
          v: at.map((p) => this.points(p) - this.open(p)),
        },
        { label: "Barang dihasilkan", v: at.map((p) => this.players[p].got) },
        { label: "Barang dirampas", v: at.map((p) => this.players[p].stolen) },
        { label: "Barter", v: at.map((p) => this.players[p].deals) },
        ...(this.kingly
          ? [
              {
                label: "Pesanan raja",
                v: at.map((p) => this.players[p].orders ?? 0),
              },
            ]
          : []),
        ...(this.on("hanyut")
          ? [
              {
                label: "Harta hanyut",
                v: at.map((p) => this.players[p].loot ?? 0),
              },
            ]
          : []),
        ...(this.on("demam")
          ? [
              {
                label: "Raja demam rempah",
                v: at.map((p) => this.players[p].trends ?? 0),
              },
            ]
          : []),
        ...(this.on("gurita")
          ? [
              {
                label: "Gurita ditumbangkan",
                v: at.map((p) => this.players[p].slain ?? 0),
              },
            ]
          : []),
        ...(this.on("misi")
          ? [
              {
                label: "Poin misi",
                v: at.map((p) => (this.players[p].done ? QUEST_POINTS : 0)),
              },
            ]
          : []),
      ],
      facts: [
        {
          label: "Peta",
          text: `${this.map.name}, ${Math.max(1, this.round)} putaran`,
          p: "",
          q: "",
        },
        ...(this.best.n
          ? [
              {
                label: "Panen terbesar",
                text: `{p}, ${this.best.n} barang sekaligus`,
                p: this.best.p,
                q: "",
              },
            ]
          : []),
        ...(this.rolls[often]
          ? [
              {
                label: "Angka paling sering",
                text: `${often}, keluar ${this.rolls[often]} kali`,
                p: "",
                q: "",
              },
            ]
          : []),
      ],
    };
  }
}

export const list = (g: Goods) =>
  g
    .flatMap((n, i) => (n ? [`${n} ${GOODS[i].toLowerCase()}`] : []))
    .join(" + ");
