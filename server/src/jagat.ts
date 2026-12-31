// Jagat Rempah: Jalur Rempah ditambah jurusan kampung (tambang, bengkel, benteng), satu jagoan tiap pemain,
// dan monster. Dagang, jalur, perompak, dan panennya tetap dari Rempah.
import { need, RuleError, say, shuffle, type Rng } from "./game.js";
import {
  BAJAK_GAP,
  LANUN_STAY,
  lanunOf,
  payOf,
  TROPHY_MAX,
  affords,
  autoLevy,
  inflationAt,
  evenMax,
  evenOut,
  OLD_RISES,
  type Rise,
  risesFor,
  nextInflation,
  BRACE,
  LAIRS,
  CLOSED_ROUNDS,
  DEEPEST,
  depthAt,
  DIG,
  jobPrice,
  SMITHY,
  METAL_RATE,
  METAL_VALUE,
  MINE_NUMBERS,
  ORE_PRICE,
  RECRUIT,
  WAKE,
  BAZAAR_EVERY,
  BEASTS,
  BRUTE_ROUND,
  CASH,
  DRAGON_PER,
  DRAGON_ROUND,
  EMAS,
  fameOf,
  GEAR,
  GEAR_IDS,
  HERO_HP,
  HERO_MOVE,
  JAGAT_KERATON,
  PALACES,
  JAGAT_PURSE,
  JAGAT_SIZES,
  JOB_IDS,
  JOBS,
  LEVELS_XP,
  levelOf,
  METAL_MAX,
  wildOn,
  MINES,
  ORDERS_COINS,
  WISH_COINS,
  WISH_EVERY,
  WISH_FIRST,
  WISH_MAX,
  WISH_POINTS,
  WISH_SIZE,
  HAMA_EVERY,
  HAMA_FIRST,
  HAMA_STAY,
  ORDERS_MAX,
  ORDERS_OPEN,
  ORDERS_POINTS,
  PERAK,
  SPAWN_EVERY,
  SPAWN_FIRST,
  HEIRLOOMS,
  lostOf,
  SHIELDS,
  VAULT,
  WARE_MAX,
  CARD_BUYS,
  CARD_HOLD,
  CARD_REFUND,
  cardLevy,
  COW_LOAD,
  COWS_MAX,
  FODDER,
  HERDS,
  HERD_WAIT,
  RENT_ACT,
  RENT_GAP,
  RENT_GOLD,
  RENT_HITS,
  RENT_MAX,
  RENT_ROUNDS,
  WARES,
  type Beast,
  type Gear,
  type Job,
  type JagatSize,
  type Metals,
  STUCK,
} from "./jagat-data.js";
import {
  BACK,
  GUARD_COINS,
  CHEAP_MAX,
  drift,
  emptyCargo,
  fills,
  HAUL,
  hop,
  KINDS,
  loadAt,
  makeCities,
  roundsFor,
  sell,
  stepOf,
  type Caravan,
  type Cargo,
  type City,
  wareAt,
} from "./jagat-dagang.js";
import {
  ACTS,
  opensAt,
  actAt,
  NEWS_KEPT,
  type News,
  type NewsKind,
  ALAM_GAP,
  ALAM_LAST,
  effect,
  PANCAROBA_ODDS,
  QUAKE_PAIRS,
  QUAKE_REACH,
  quakeSwaps,
  seasonSwaps,
  BLESS,
  BLIGHT,
  SKY_FIRST,
  CLEAR_MIN,
  CLEAR_ODDS,
  lastOf,
  SKY_GAP,
  SKY_LAST,
  STORM_ACT,
  STORM_ODDS,
  TITLES,
  WRECKS,
  type Alam,
  type Langit,
  type Shift,
  type Sky,
} from "./jagat-alam.js";
import {
  chartOf,
  fogBlobs,
  FOUNDER,
  ISLE_NAMES,
  scopeOf,
} from "./jagat-peta.js";
import {
  crops,
  drawSecrets,
  raiseIsles,
  RISE,
  SECRET_POINTS,
  SECRETS,
  type Secret,
} from "./jagat-babak3.js";
import {
  drawMissions,
  FLEET,
  FLEET_ACT,
  FLEET_GAP,
  FLEET_LEAD,
  fleetPath,
  HERO_POINTS,
  HERO_TIE,
  MISSION_POINTS,
  MISSIONS,
  RANSACK,
  SHARE_COINS,
  shareOf,
  worthOf,
  type Fleet,
  type Mission,
} from "./jagat-armada.js";
import {
  alive,
  chartSea,
  fishAt,
  floats,
  moveTo,
  NET_REST,
  sailOf,
  SHIP,
  stockPonds,
  WRECK_REST,
} from "./jagat-kapal.js";
import {
  alwaysAt,
  eased,
  MUSIM,
  musimAt,
  swing,
  YEAR_PART,
} from "./jagat-musim.js";
import {
  GUNUNG,
  GURUN,
  ICE_MINES,
  KUTUB,
  OASE,
  PLAIN,
  RIMBA,
  TERRAIN_NAMES,
} from "./jagat-lingkungan.js";
import type { BotLevel } from "./bots.js";
import type {
  GameEvent,
  JagatView,
  PointSource,
  RempahView,
} from "./protocol.js";
import {
  FISH_MAX,
  frozen,
  lootAt,
  openSea,
  routeCost,
  seaEdge,
  shut,
  stormy,
  type Pond,
} from "./rempah-laut.js";
import {
  coinsOf,
  FAIR,
  HELP,
  helpOf,
  fairness,
  MARKET,
  BARN,
  fillMarket,
  gapOf,
  marketCost,
  supplyOf,
  tightOf,
  titheOf,
  newMarket,
  progressOf,
  shiftOf,
  surplus,
  swapOf,
  type Market,
} from "./jagat-pasar.js";
import { list, Rempah, STYLE, type Harvest, type Town } from "./rempah.js";
import {
  chance,
  covers,
  goodName,
  BATU,
  DOMBA,
  GOODS,
  goodsOf,
  grows,
  JAGAT_COST,
  PADI,
  tilesOf,
  gridOf,
  hasSea,
  icy,
  makeMap,
  METALS,
  ORE,
  islandAt,
  total,
  vast,
  SEASON_IDS,
  type SeasonId,
  type Build,
  type CardId,
  type Extra,
  WARE,
  type Goods,
  type Grid,
  type RempahMap,
} from "./rempah-map.js";

interface Hero {
  at: number;
  hp: number;
  xp: number;
  weapon: number;
  armor: number;
  potion: number;
  /** Gugur: harus merekrut jagoan baru */ out: boolean;
}
interface Monster {
  id: number;
  kind: Beast;
  at: number;
  hp: number;
  max: number;
  /** Arah hantamannya putaran ini, 0-5 */ dir: number;
}
interface Mine {
  c: number;
  metal: number;
  left: number;
  level: number;
  /** Pemain yang sudah buka galian, dan yang sudah bayar tingkat sekarang */ digs: number[];
  paid: number[];
  /** Putaran waktu habis, -1 = masih buka */ closed: number;
  warned: boolean;
}
interface Rent {
  p: number;
  c: number;
  /** Sisa giliran pemiliknya sebelum pergi */ left: number;
}
interface Kit {
  /** Petak kapalnya, sisa giliran istirahatnya, dan berapa kali menjala */ ship: {
    c: number;
    rest: number;
  } | null;
  nets: number;
  /** Jenis ikan yang pernah dijala kapalnya, kota yang pernah dicapai karavannya, dan logam yang pernah digali */ kinds: number[];
  ports: number[];
  dug: number[];
  /** Poin dari misi, dan dari membela pantai */ deeds: number;
  valor: number;
  /** Sapi yang sudah jinak */ cows: number;
  /** Petak kabut yang disingkap, dan pulau yang ditemukan pertama kali */ charted: number;
  found: number;
  metals: Metals;
  wares: number[];
  orders: number;
  /** Permintaan pasar yang sudah dipenuhi */ wishes: number;
  hunted: number;
  /** Poin dari monster besar, dan dari aturan yang sudah dihapus atau dimatikan di tengah ronde */ trophy: number;
  /** Karavan yang sampai, dan koin hasilnya */ trips: number;
  earned: number;
  /** Punya brankas */ vault: boolean;
  hero: Hero | null;
}

const extraOf = (size: JagatSize): Extra => [
  ...(vast(size) ? (["kabut"] as Extra) : []),
  ...(hasSea(size)
    ? ([
        "ikan",
        "hanyut",
        ...(icy(size) ? [] : ["arus"]),
        ...(wildOn(size) ? ["gurita"] : []),
      ] as Extra)
    : []),
  // tikus = hama, pesanan = permintaan pasar; gratis cuma di peta yang punya caranya (`GIFTS`)
  ...(vast(size) ? (["tikus", "pesanan", "gratis"] as Extra) : []),
  "keraton",
];
type Player = Rempah["players"][number];
const wrap = (xs: number[]) => xs as Goods;
/** Monster cuma merampas dari yang memegang lebih dari sekian */
const ROB_FROM = 6;
/** Jarak antar petak cuma bergantung pada kisinya, jadi dihitung sekali */
const DIST = new WeakMap<Grid, Map<number, number[]>>();
const NONE: Metals = METALS.map(() => 0);

/** Peta Jalur Rempah dengan sebagian petak jadi tambang: diambil merata dari tiap barang, tidak bersebelahan, dan angkanya bukan yang paling jarang */
export function mineMap(rng: Rng, size: JagatSize): RempahMap {
  const map = makeMap(rng, size),
    { cells } = gridOf(size),
    good = [...map.good];
  // Sebagian tambang sengaja di kutub, supaya wilayah yang panennya sedikit tetap diperebutkan
  /** Pulaunya masih punya barang yang sama di petak lain, jadi jenisnya tidak hilang */
  const ample = (c: number) =>
    map.island[c] === 0 ||
    good.some(
      (g, d) => d !== c && g === good[c] && map.island[d] === map.island[c],
    );
  let turn = Math.floor(rng() * GOODS.length),
    cold = map.terrain ? ICE_MINES : 0;
  MINES[size].forEach((count, metal) => {
    for (let k = 0; k < count; k++) {
      const from = turn++ % GOODS.length;
      const fits = good.flatMap((g, c) =>
        g === from &&
        ample(c) &&
        map.num[c] > 2 &&
        map.num[c] < 12 &&
        cells[c].near.every((d) => good[d] < ORE)
          ? [c]
          : [],
      );
      const ice =
        cold && k % 2 === 0
          ? good.flatMap((g, c) =>
              g >= 0 &&
              g < ORE &&
              ample(c) &&
              map.terrain![c] === KUTUB &&
              cells[c].near.every((d) => good[d] < ORE)
                ? [c]
                : [],
            )
          : [];
      if (ice.length) cold--;
      const pool = ice.length
        ? ice
        : fits.length
          ? fits
          : good.flatMap((g, c) => (g >= 0 && g < ORE ? [c] : []));
      good[pool[Math.floor(rng() * pool.length)]] = ORE + metal;
    }
  });
  // Angka tambang sesuai mahalnya logam: ditukar dengan petak barang supaya sebaran angkanya tetap
  const num = [...map.num],
    red = (n: number) => n === 6 || n === 8,
    clash = (c: number) =>
      red(num[c]) && cells[c].near.some((d) => red(num[d]));
  good.forEach((g, c) => {
    if (g < ORE || MINE_NUMBERS[g - ORE].includes(num[c])) return;
    const swaps = good.flatMap((x, d) =>
      x >= 0 && x < ORE && MINE_NUMBERS[g - ORE].includes(num[d]) ? [d] : [],
    );
    const d = swaps.find((d) => {
      [num[c], num[d]] = [num[d], num[c]];
      const ok = !clash(c) && !clash(d);
      [num[c], num[d]] = [num[d], num[c]];
      return ok;
    });
    if (d !== undefined) [num[c], num[d]] = [num[d], num[c]];
    else
      num[c] =
        MINE_NUMBERS[g - ORE].find(
          (n) => !red(n) || cells[c].near.every((e) => !red(num[e])),
        ) ?? MINE_NUMBERS[g - ORE][0];
  });
  return { ...map, good, num };
}

export class Jagat extends Rempah {
  protected get patience() {
    return STUCK;
  }
  protected get coined() {
    return true;
  }
  protected get handBrim() {
    return 8;
  }
  /** Permainannya panjang: mejanya boleh dijeda dan disimpan 7 hari */
  readonly keepMs = 7 * 24 * 60 * 60_000;
  protected kits: Kit[];
  protected monsters: Monster[] = [];
  private nextId = 1;
  private dragon = false;
  /** Kota dagang, karavan yang sedang jalan (satu tiap pemain), dan kota tempat bazaar berikutnya */
  protected cities: City[];
  protected caravans: Caravan[] = [];
  protected fairAt = 0;
  /** Pesanan kota: dua barang jadi yang diminta */
  protected asks: { city: number; wares: number[] }[] = [];
  private walked = false;
  /** Jembatan yang sudah diperkuat besi */
  protected iron = new Set<number>();
  private fought = false;
  /** Berapa kali bengkelnya sudah bekerja giliran ini */
  private busy = 0;
  protected mines: Mine[];
  protected lairs: number[];
  /** Tambang runtuh yang menunggu muncul lagi di tempat lain */
  protected pending: { metal: number; c: number; round: number }[] = [];

  /** Gempa atau Pancaroba yang diumumkan atau sedang berlaku, putaran pengumuman berikutnya, yang terakhir terjadi, dan yang dirugikannya */
  protected shift: Shift | null = null;
  protected shiftAt = 0;
  /** Sudah babak akhir: gempa dan pancaroba boleh terjadi */
  protected late = false;
  private lastAlam: Alam = "gempa";
  /** Cuaca, putaran paling awal cuaca berikutnya, yang terakhir, dan petak yang kena dalam lemparan ini */
  protected sky: Sky | null = null;
  private skyAt = SKY_FIRST;
  private lastSky: Langit = "badai";
  private omens: string[] = [];
  protected hurtBy: number[] = [];

  /** Babak yang sedang berjalan, dan yang belum menekan Lanjut waktu istirahat antar babak */
  protected stage = 1;
  protected waits: string[] = [];
  protected news: News[] = [];
  private told = 0;

  /** Perompak sewaan yang sedang bertugas, dan putaran waktu petak bekas sewaan boleh ditutup lagi */
  protected rents: Rent[] = [];
  /** Zaman Perompak: tempat tiap lanun, dan tujuannya yang sudah ditandai. -1 = tidak ada */
  protected lanun: { c: number; next: number }[] = [];
  /** Hama: petak berikutnya yang sudah ditandai (-1 = tidak ada), dan sisa kepindahannya. Tempatnya sekarang di `land.rat` */
  protected hama = { next: -1, left: 0 };
  /** Permintaan pasar yang terbuka, sampai putaran `until` */
  protected wish: {
    city: number;
    good: number;
    n: number;
    until: number;
  } | null = null;
  protected calm = new Map<number, number>();
  /** Yang terakhir memindahkan perompak, -1 = belum ada */
  protected captain = -1;
  /** Petak yang ada kawanan sapinya, dan putaran munculnya kawanan pengganti */
  protected herds: number[] = [];
  protected strays: number[] = [];
  /** Kartu yang sudah dibeli giliran ini */
  private bought = 0;
  /** Misi penjelajah ronde ini, dan yang sudah menyelesaikannya berurutan */
  protected quests: { id: Mission; by: number[] }[] = [];
  /** Armada yang sedang mendekat, dan putaran paling awal armada berikutnya terlihat (0 = begitu babaknya tiba) */
  protected fleet: Fleet | null = null;
  protected fleetAt = 0;
  /** Musim pertama ronde ini, -1 = tanpa musim */
  protected yearFrom = -1;
  /** Kapalnya sudah berlayar giliran ini */
  private sailed = false;

  /** Harga bangunan naik mengikuti putaran. Ronde yang mulai sebelum aturan ini ada tetap memakai harga lama */
  protected inflates = true;
  /** Jadwal kenaikannya, dihitung sekali dari target poin waktu ronde mulai */
  protected rises: Rise[] = risesFor(this.goal);
  /** Yang bangunannya jauh di atas rata-rata bayar lebih mahal, yang di bawah lebih murah. Ronde lama tidak */
  protected evens = true;
  /** Harga menurut keadaan meja, cuma di mode beta. null = jadwal inflasi biasa */
  protected market: Market | null = null;
  /** Babak 3 mode beta: nomor pulau yang baru muncul, dan misi rahasia tiap pemain. `from` = hitungan waktu misinya dibagikan */
  protected risen: number[] = [];
  protected secrets: { id: Secret; from: number; done: boolean }[][] = [];
  /** Barang tambahan yang dipilih pemain untuk bangunan yang sedang dibelinya; kosong = dipilihkan */
  private levy: unknown = null;

  constructor(
    ids: string[],
    goal: number,
    first: number,
    rng: Rng,
    size: JagatSize = JAGAT_SIZES[0],
    /** Mode beta: harga dari model */
    learning = false,
  ) {
    super(ids, goal, first, rng, size, extraOf(size), mineMap(rng, size));
    if (learning) this.market = newMarket(GOODS.length, ids.length);
    this.kits = ids.map(() => ({
      metals: METALS.map(() => 0),
      wares: WARES.map(() => 0),
      orders: 0,
      wishes: 0,
      hunted: 0,
      trophy: 0,
      trips: 0,
      earned: 0,
      vault: false,
      hero: null,
      charted: 0,
      found: 0,
      cows: 0,
      ship: null,
      nets: 0,
      kinds: [],
      ports: [],
      dug: [],
      deeds: 0,
      valor: 0,
    }));
    this.mines = this.survey();
    this.lairs = this.dens();
    this.cities = this.found();
    if (this.on("kabut"))
      this.fog = fogBlobs(
        rng,
        this.map,
        ids.length,
        this.cities.map((x) => x.c),
      );
    for (let k = 0; k < HERDS; k++) this.graze();
    if (this.ocean) stockPonds(rng, this.map, this.ocean);
    if (this.map.terrain?.length)
      this.yearFrom = Math.floor(rng() * SEASON_IDS.length);
    this.quests = this.map.terrain?.length
      ? drawMissions(rng, size).map((id) => ({ id, by: [] }))
      : [];
  }
  /** Ronde lama dilengkapi. Dari sebelum ada kota dagang: kotanya didirikan di petak kosong, dan barang jualan lama jadi koin */
  mend() {
    super.mend();
    // Peta segara dari sebelum ada lingkungan tetap dimainkan tanpa lingkungan
    if (this.map.size === "segara") {
      this.map.terrain ??= [];
      this.map.river ??= [];
    }
    if (this.shift === undefined) {
      this.shift = null;
      this.shiftAt = 0;
      this.lastAlam = "gempa";
      this.hurtBy = [];
    }
    for (const k of this.kits as (Kit & { noble?: number })[]) {
      k.vault ??= false;
      k.charted ??= 0;
      k.found ??= 0;
      k.cows ??= 0;
      k.ship ??= null;
      k.nets ??= 0;
      k.kinds ??= [];
      k.ports ??= [];
      k.dug ??= [];
      k.deeds ??= 0;
      k.valor ??= 0;
      k.wishes ??= 0;
      if (k.noble !== undefined) {
        k.trophy += k.noble;
        delete k.noble;
      }
    }
    // Ronde dari sebelum ada cuaca: badai keliling yang lama diganti
    if (this.sky === undefined) {
      this.sky = null;
      this.skyAt = this.round + SKY_FIRST;
      this.lastSky = "badai";
      this.omens = [];
      (this as { extra: Extra }).extra = this.extra.filter(
        (x) => x !== "topan",
      );
      if (this.ocean) this.ocean.storm = -1;
    }
    // Cuaca yang sudah berjalan sebelum petaknya ditunjukkan
    if (this.sky && !this.sky.tiles) {
      this.sky.tiles = this.omen(this.sky.kind);
      this.sky.edges =
        this.sky.kind === "badai" && this.round < this.sky.at
          ? this.doomed()
          : [];
    }
    this.late ??= false;
    this.stage ??= this.late ? 3 : 1;
    this.waits ??= [];
    this.news ??= [];
    this.told ??= 0;
    this.inflates ??= false;
    this.rises ??= OLD_RISES;
    this.evens ??= false;
    this.levy ??= null;
    this.market ??= null;
    if (this.market) fillMarket(this.market);
    this.risen ??= [];
    this.secrets ??= [];
    this.widen();
    this.restock();
    // Celah tukar logam yang lama bisa membuat daftar logamnya kurang satu
    for (const k of this.kits)
      if (k.metals)
        k.metals = METALS.map((_, i) =>
          Number.isInteger(k.metals[i]) ? k.metals[i] : 0,
        );
    this.rents ??= [];
    this.lanun ??= [];
    this.hama ??= { next: -1, left: 0 };
    this.wish ??= null;
    this.royal = null;
    this.calm ??= new Map();
    this.bought ??= 0;
    this.captain ??= -1;
    this.strays ??= [];
    if (!this.herds) {
      this.herds = [];
      for (let k = 0; k < HERDS; k++) this.graze();
    }
    if (!this.wild) this.tame();
    this.sailed ??= false;
    // Ronde yang mulai sebelum ada musim diselesaikan tanpa musim
    this.yearFrom ??= -1;
    // Ronde yang mulai sebelum ada armada dan misi diselesaikan tanpa keduanya
    this.quests ??= [];
    if (this.fleet === undefined) {
      this.fleet = null;
      this.fleetAt = Infinity;
    }
    if (this.ocean?.fish.some((f) => f.left === undefined))
      stockPonds(this.rng, this.map, this.ocean);
    if (typeof this.busy !== "number") this.busy = 0;
    this.merge();
    // Ronde yang mulai sebelum ada pesanan kecil: yang pertama dikurangi jadi 1 barang
    if (
      this.cities &&
      this.asks.length &&
      !this.asks.some((a) => a.wares.length === 1)
    )
      this.asks[0].wares.length = 1;
    if (this.cities) return;
    this.caravans = [];
    this.fairAt = 0;
    for (const [p, k] of this.kits.entries()) {
      const [a = 0, b = 0, c = 0, ring = 0, gold = 0] = k.wares;
      this.players[p].coins = Math.min(
        this.purse,
        this.players[p].coins + (a + b + c) * 5,
      );
      k.wares = WARES.map((_, w) => (w === 2 ? ring : w === 3 ? gold : 0));
      k.trips = 0;
      k.earned = 0;
    }
    this.cities = this.found();
    this.asks = [];
    while (this.asks.length < ORDERS_OPEN) this.asks.push(this.newAsk());
  }
  /** Ronde dari sebelum ada batu dan domba: nomor logam digeser, dan sebagian petak barang lama jadi batu atau domba supaya harga barunya bisa dibayar */
  private widen() {
    if (this.players[0].goods.length === GOODS.length) return;
    const more = GOODS.length - BATU,
      pad = (xs: number[], fill = [0, 0]) => [
        ...xs.slice(0, BATU),
        ...fill,
        ...xs.slice(BATU),
      ];
    for (const p of this.players) p.goods = pad(p.goods);
    this.dealt = this.none();
    if (this.trade) {
      this.trade.give = pad(this.trade.give);
      this.trade.get = pad(this.trade.get);
    }
    for (const x of this.caravans ?? []) x.cargo = pad(x.cargo);
    (this.cities ?? []).forEach((x, k, all) => {
      const fresh = [1 + ((k + 1) % all.length), 1 + ((k + 3) % all.length)];
      x.base = pad(x.base, fresh);
      x.now = pad(x.now, fresh);
    });
    const good = this.map.good.map((g) => (g >= BATU ? g + more : g)),
      land = good
        .flatMap((g, c) => (g >= 0 && g < BATU ? [c] : []))
        .sort((a, b) => ((a * 37 + 11) % 101) - ((b * 37 + 11) % 101) || a - b);
    const share = tilesOf(this.map.size),
      all = share.reduce((a, b) => a + b, 0),
      want = share.map((n) => Math.round((n * land.length) / all)),
      have = (g: number) => land.filter((c) => good[c] === g).length;
    for (let k = 0; k < want[BATU] + want[DOMBA]; k++) {
      const to = k % 2 ? DOMBA : BATU,
        from = [0, 1, 2, 3, 4].sort(
          (a, b) => have(b) - want[b] - have(a) + want[a],
        );
      if (have(to) >= want[to]) continue;
      const c = from
        .map((g) =>
          land.find(
            (d) =>
              good[d] === g &&
              grows(this.map.terrain?.[d], to) &&
              this.grid.cells[d].near.filter((e) => good[e] === to).length < 2,
          ),
        )
        .find((d) => d !== undefined);
      if (c !== undefined) good[c] = to;
    }
    this.map = { ...this.map, good };
    this.tell(
      "tambang",
      "Batu dan domba ditemukan",
      "Sebagian petak barang sekarang jadi batu atau domba, dan harga semua bangunan ikut disesuaikan. Barang di tanganmu tidak berubah.",
    );
  }
  /** Ronde dari sebelum ada Kain dan Arca: gudang, muatan, tawaran, dan harga kotanya ditambah dua barang itu */
  private restock() {
    const fill = (xs: number[], n: number) => {
      while (xs.length < n) xs.push(0);
    };
    for (const k of this.kits) fill(k.wares, WARES.length);
    for (const x of this.caravans ?? []) fill(x.cargo, KINDS);
    (this.cities ?? []).forEach((x, k) => {
      for (let i = x.base.length; i < KINDS; i++) {
        const n = wareAt(i - ORE, k, x);
        x.base.push(n);
        x.now[i] = n;
      }
    });
  }
  /** Monster dan jagoan menyala atau tidak */
  protected get wild() {
    return wildOn(this.map.size);
  }
  /** Ronde yang mulai waktu monster masih ada: monster dan jagoan pergi, poin level jagoannya tetap */
  private tame() {
    this.monsters = [];
    this.lairs = [];
    (this as { extra: Extra }).extra = this.extra.filter(
      (x) => x !== "gurita",
    ) as Extra;
    if (this.ocean) this.ocean.kraken = null;
    for (const k of this.kits)
      if (k.hero) {
        k.trophy += fameOf(k.hero.xp);
        k.hero = null;
      }
    for (const x of this.caravans ?? []) x.escort = false;
  }
  /** Ronde dari sebelum bengkel punya level: bengkelnya digabung jadi satu, yang lain kembali jadi kampung biasa. Poinnya tidak berkurang */
  private merge() {
    this.players.forEach((_, p) => {
      const shops = [...this.towns.values()].filter(
          (t) => t.p === p && t.job === "bengkel",
        ),
        was = (t: { made?: number }) => (t.made ?? 0) >= 4;
      if (!shops.length || shops.every((t) => t.level)) return;
      const [best, ...rest] = shops.sort(
          (a, b) =>
            Number(was(b)) - Number(was(a)) || (b.made ?? 0) - (a.made ?? 0),
        ),
        known = shops.flatMap((t) => (t.skill === undefined ? [] : [t.skill]));
      const plain = known.find((w) => !WARES[w].jewel),
        jewel = known.find((w) => WARES[w].jewel);
      best.level = shops.some(was)
        ? 3
        : rest.length || jewel !== undefined
          ? 2
          : 1;
      delete best.skill;
      delete best.jewel;
      if (plain !== undefined) best.skill = plain;
      if (jewel !== undefined) best.jewel = jewel;
      this.kits[p].trophy += Math.max(0, shops.filter(was).length - 1);
      for (const t of rest) {
        delete t.job;
        delete t.skill;
        delete t.made;
      }
    });
  }
  private found() {
    const { cells } = this.grid,
      clear = (c: number) =>
        this.map.good[c] >= 0 &&
        this.map.good[c] < ORE &&
        c !== this.pirate &&
        !this.lairs.includes(c) &&
        !this.monsters.some((m) => m.at === c);
    const empty = (c: number) =>
      clear(c) &&
      cells[c].verts.every((v) => !this.towns.has(v)) &&
      this.lairs.every((d) => !cells[c].near.includes(d));
    const cities = makeCities(
      this.rng,
      this.map,
      this.map.good.some((_, c) => empty(c)) ? empty : clear,
    );
    // Petak kota tidak panen
    const at = new Set(cities.map((x) => x.c));
    this.map = {
      ...this.map,
      good: this.map.good.map((g, c) => (at.has(c) ? -1 : g)),
      num: this.map.num.map((n, c) => (at.has(c) ? 0 : n)),
    };
    return cities;
  }
  private cityAt(c: number) {
    return !!this.cities?.some((x) => x.c === c);
  }
  /** Perompak juga tidak masuk ke petak kosong, rimba, dan petak di sebelah rimba yang sudah terlihat */
  protected guarded(c: number) {
    return (
      super.guarded(c) ||
      this.cityAt(c) ||
      (!!this.map.terrain?.length &&
        (this.map.good[c] < 0 ||
          this.grid.cells[c].near.some((d) => this.lies(d) === RIMBA)))
    );
  }
  /** Lingkungan petak ini sejauh yang terlihat pemain */
  private lies(c: number) {
    return this.dim(c) ? 0 : (this.map.terrain?.[c] ?? 0);
  }
  /** Barisan gunung tidak bisa ditembus: jalurnya harus memutar lewat ujungnya */
  protected passable(e: number) {
    const { cells } = this.grid.edges[e];
    return (
      super.passable(e) &&
      !(
        cells.length === 2 &&
        cells.every((c) => this.map.terrain?.[c] === GUNUNG)
      )
    );
  }
  /** Harga jalur cuma dari lingkungan yang sudah terlihat, supaya angkanya sama dengan yang di layar */
  protected toll(e: number) {
    const map =
      !this.map.terrain?.length ||
      !this.grid.edges[e].cells.some((c) => this.dim(c))
        ? this.map
        : {
            ...this.map,
            terrain: this.map.terrain.map((_, c) => this.lies(c)),
            river: this.rivers(),
          };
    return routeCost(
      eased(map, this.musim?.id),
      this.ocean,
      this.now,
      e,
      this.climate,
    );
  }
  /** Ruas sungai yang salah satu tepinya sudah terbuka */
  private rivers() {
    return (this.map.river ?? []).map((r) =>
      r.filter((e) => this.grid.edges[e].cells.some((c) => !this.dim(c))),
    );
  }
  protected cold(c: number) {
    const id = this.musim?.id;
    return (
      (this.map.terrain?.[c] === KUTUB && id !== "panas") ||
      swing(this.map, id, c) < 0
    );
  }
  protected warm(c: number) {
    return swing(this.map, this.musim?.id, c) > 0;
  }
  /** Musim yang sedang berjalan */
  private get musim() {
    const id = alwaysAt(this.map.size);
    return id
      ? { id, next: id, left: 0 }
      : this.yearFrom < 0
        ? null
        : musimAt(this.yearFrom, this.round);
  }
  /** Peta untuk karavan: di musim gugur pasirnya tidak berat */
  private get roads() {
    return eased(this.map, this.musim?.id);
  }
  /** Jembatan sungguhan: di laut, dan bukan di atas laut beku */
  private bridge(e: number) {
    return seaEdge(this.map, e) && !frozen(this.map, e);
  }

  /** Sarang dipilih berjauhan, satu di tiap pulau dulu; yang pertama di pulau terbesar, tempat naga */
  private dens() {
    if (!this.wild) return [];
    const { cells } = this.grid,
      size = (k: number) => this.map.island.filter((x) => x === k).length;
    const isles = [...new Set(this.map.island.filter((x) => x >= 0))].sort(
      (a, b) => size(b) - size(a),
    );
    const spots = this.map.good.flatMap((g, c) =>
        g >= 0 && g < ORE ? [c] : [],
      ),
      out: number[] = [];
    const gap = (c: number) =>
      out.length
        ? Math.min(
            ...out.map((d) =>
              Math.hypot(cells[c].x - cells[d].x, cells[c].y - cells[d].y),
            ),
          )
        : 0;
    for (let i = 0; i < LAIRS; i++) {
      const home = isles[i % isles.length],
        pool = spots.filter(
          (c) => this.map.island[c] === home && !out.includes(c),
        );
      // Di pulau pertama diambil yang paling di tengah, berikutnya yang paling jauh dari sarang lain
      const mid = (c: number) =>
        cells[c].near.filter((d) => this.map.island[d] === home).length;
      const best = pool.sort(
        (a, b) =>
          (out.length ? gap(b) - gap(a) : mid(b) - mid(a)) || this.rng() - 0.5,
      )[0];
      if (best !== undefined) out.push(best);
    }
    return out;
  }

  /** Kabut tersingkap, darat maupun laut. Tiap chartOf petak memberi 1 poin, dan penemunya dapat 1 barang dari salah satu petak darat */
  protected clear(p: number, vs: number[], ev: GameEvent[]) {
    this.uncover(
      p,
      vs.flatMap((v) => this.grid.verts[v].cells),
      ev,
    );
  }
  /** `gift`: penemunya dapat 1 barang. Dari kapal cuma terlihat, jadi tidak ada barangnya */
  private uncover(p: number, cells: number[], ev: GameEvent[], gift = true) {
    const found = [...new Set(cells)].filter((c) => this.dim(c)),
      me = this.players[p],
      k = this.kits[p];
    if (!found.length) return;
    for (const c of found) this.fog.delete(c);
    const land = found.filter((c) => this.map.good[c] >= 0),
      chart = chartOf(this.map.size),
      was = Math.floor(k.charted / chart);
    k.charted += found.length;
    ev.push(
      say(
        `{p} menyingkap kabut: ${[...land.map((c) => `${goodName(this.map.good[c]).toLowerCase()} ${this.map.num[c]}`), ...new Set(found.flatMap((c) => (this.map.good[c] >= 0 ? [] : this.map.island[c] < 0 ? ["laut"] : [(TERRAIN_NAMES[this.map.terrain?.[c] ?? 0] || "daratan kosong").toLowerCase()])))].join(", ")}`,
        me.id,
      ),
    );
    if (gift && land.length) {
      const tile = land[Math.floor(this.rng() * land.length)],
        good = this.map.good[tile];
      this.stock(p, good, 1);
      ev.push({ t: "yield", got: [{ p: me.id, good, n: 1, tile }], dry: [] });
      this.lagMs += 900;
    }
    if (Math.floor(k.charted / chart) > was)
      ev.push(say(`{p} sudah memetakan ${k.charted} petak, 1 poin`, me.id));
  }
  protected settle(p: number, v: number, ev: GameEvent[]) {
    const isle = islandAt(this.map, v),
      first =
        !this.setup &&
        this.on("kabut") &&
        !this.players.some((x) => x.isles.has(isle));
    super.settle(p, v, ev);
    // Dari kaki gunung pandangannya lebih jauh
    const around = this.grid.verts[v].cells;
    if (
      this.on("kabut") &&
      around.some((c) => this.map.terrain?.[c] === GUNUNG)
    )
      this.clear(
        p,
        around.flatMap((c) => this.grid.cells[c].verts),
        ev,
      );
    if (!first) return;
    this.kits[p].found++;
    const name = ISLE_NAMES[isle] ?? "Pulau baru";
    this.tell(
      "pulau",
      `${name} ditemukan`,
      `Penemunya dapat ${1 + FOUNDER} poin. Yang menyusul membangun di sana dapat 1 poin.`,
    );
    ev.push(
      say(`{p} menemukan ${name}, tambah ${FOUNDER} poin`, this.players[p].id),
    );
  }
  /** Tebakan bot soal isi kabut: petak barang yang tertutup diacak di antara sesamanya. Pulau, tambang, dan lautnya tetap */
  protected mist() {
    return [...this.fog].filter((c) => this.shaky(c));
  }

  private survey(): Mine[] {
    return this.map.good.flatMap((g, c) =>
      g >= ORE ? [this.fresh(c, g - ORE)] : [],
    );
  }
  private fresh(c: number, metal: number): Mine {
    return {
      c,
      metal,
      left: depthAt(1).left[metal],
      level: 1,
      digs: [],
      paid: [],
      closed: -1,
      warned: false,
    };
  }

  // ---------- bangunan ----------

  private jobs(p: number, job?: Job) {
    return [...this.towns]
      .filter(([, t]) => t.p === p && (job ? t.job === job : t.job))
      .map(([v]) => v);
  }
  protected count(p: number, big: boolean) {
    let n = 0;
    for (const t of this.towns.values())
      if (t.p === p && t.big === big && !t.job) n++;
    return n;
  }
  protected bigSpots(p: number) {
    return super.bigSpots(p).filter((v) => !this.towns.get(v)!.job);
  }
  private jobSpots(p: number, job: Job) {
    // Bengkel yang sudah ada naik level di tempatnya
    if (job === "bengkel" && this.level(p))
      return this.level(p) < SMITHY.length ? this.jobs(p, job) : [];
    return this.jobs(p, job).length >= JOBS[job].max
      ? []
      : [...this.towns].flatMap(([v, t]) =>
          t.p === p && !t.big && !t.job ? [v] : [],
        );
  }
  private shop(p: number) {
    return [...this.towns.values()].find(
      (t) => t.p === p && t.job === "bengkel",
    );
  }
  /** Level bengkel p, 0 = belum punya */
  private level(p: number) {
    return this.shop(p)?.level ?? 0;
  }
  /** Barang jadi yang sudah jadi keahlian bengkel p */
  private skills(p: number) {
    const t = this.shop(p);
    return [t?.skill, t?.jewel].filter((w): w is number => w !== undefined);
  }
  /** Bengkel p bisa membuat barang jadi itu: keahliannya, atau tempat keahliannya masih kosong */
  private makes(p: number, w: number) {
    const t = this.shop(p);
    return (
      !!t &&
      (WARES[w].jewel
        ? this.level(p) > 1 && (t.jewel ?? w) === w
        : (t.skill ?? w) === w)
    );
  }
  private get palaces() {
    return PALACES[this.map.size as JagatSize];
  }
  protected palaceSpots(p: number) {
    const mine = [...this.towns].filter(([, t]) => t.p === p);
    return mine.filter(([, t]) => t.top).length >= this.palaces ||
      !this.stocked(p, JAGAT_KERATON.metal)
      ? []
      : mine.flatMap(([v, t]) => (t.big && !t.top ? [v] : []));
  }
  protected cost(what: Build) {
    return what === "jalur" || what === "kartu"
      ? JAGAT_COST[what]
      : this.priced(this.cur, JAGAT_COST[what]);
  }
  /** Harga pasar sebuah bangunan untuk p. Ronde lama memakai harga pokoknya, dan tambahannya dibayar terpisah */
  private priced(p: number, base: Goods): Goods {
    return this.market
      ? marketCost(base, this.market.even, this.dearer + this.tilt(p))
      : base;
  }
  /** Harga bengkel dan benteng: cuma benteng yang mengikuti pasar */
  private jobCost(p: number, job: Job, level = 0) {
    const { cost, metal } = jobPrice(job, level);
    return {
      cost: job === "benteng" ? this.priced(p, cost) : cost,
      metal,
      add: job === "benteng" ? this.surcharge(p) : 0,
    };
  }
  /** Panen tiap pemain tiap putaran menurut peluang dadu, bangunan, dan musim sekarang: [pemain][barang] */
  private yields() {
    const out = this.players.map(() => GOODS.map(() => 0));
    for (const [v, t] of this.towns)
      for (const c of this.grid.verts[v].cells) {
        const g = this.map.good[c],
          x = this.map.num[c];
        if (g < 0 || g >= GOODS.length || !x) continue;
        out[t.p][g] +=
          (this.players.length *
            chance(x) *
            (this.warm(c) || (t.big && !this.cold(c)) ? 2 : 1) *
            this.crop(c)) /
          36;
      }
    return out;
  }
  /** Ciri map untuk model: titik darat dan petak barang per pemain, dan timpangnya jumlah petak antar barang */
  private terrain() {
    const n = this.players.length,
      count = GOODS.map(() => 0);
    this.map.good.forEach((g, c) => {
      if (g >= 0 && g < GOODS.length && this.map.num[c]) count[g]++;
    });
    const mean = total(count as Goods) / count.length,
      land = this.grid.verts.filter((v) =>
        v.cells.some((c) => this.map.island[c] >= 0),
      ).length;
    return {
      land: land / n,
      tiles: total(count as Goods) / n,
      skew:
        Math.sqrt(
          count.reduce((a, c) => a + (c - mean) ** 2, 0) / count.length,
        ) / mean,
    };
  }
  /** Sedekah Bumi p kalau dipungut sekarang, belum dibatasi isi tangannya */
  private offering(p: number, sums: number[], mean: number) {
    const m = this.market!;
    return m.barn && m.wealth[p] >= FAIR.from
      ? Math.max(
          0,
          Math.round((sums[p] - mean * BARN.above) * MARKET.every * m.tithe),
        )
      : 0;
  }
  /** Sedekah Bumi masuk Lumbung, dan tiap Festival isinya dibagi menurut kekurangan panen */
  private gather(
    own: number[][],
    sums: number[],
    mean: number,
    ev: GameEvent[],
  ) {
    const m = this.market!,
      barn = m.barn;
    if (!barn) return;
    this.players.forEach((q, p) => {
      const n = Math.min(
        this.offering(p, sums, mean),
        Math.floor(total(q.goods) / 2),
      );
      if (n < 1) return;
      for (let k = 0; k < n; k++) {
        const g = q.goods.indexOf(Math.max(...q.goods));
        q.goods[g]--;
        barn[g]++;
      }
      ev.push(say(`{p} menyerahkan ${n} barang untuk Sedekah Bumi`, q.id));
    });
    const last = m.log[m.log.length - 1];
    if (last) last.barn = total(barn as Goods);
    if ((this.round - 1) % BARN.feast) return;
    const need = sums.map(
        (n, p) => Math.max(0, mean * BARN.below - n) * m.help[p],
      ),
      lack = total(need as Goods),
      all = total(barn as Goods);
    if (!lack || !all) return;
    const got: string[][] = sums.map(() => []);
    for (let k = 0; k < all; k++) {
      const left = need.map((n, p) => (n / lack) * all - got[p].length),
        p = left.indexOf(Math.max(...left)),
        q = this.players[p];
      // Barang yang paling jarang dia punya, dari yang masih ada di Lumbung
      const want = own[p].map((n, g) =>
          barn[g] ? n + q.goods[g] * 0.7 : Infinity,
        ),
        g = want.indexOf(Math.min(...want));
      barn[g]--;
      this.stock(p, g, 1);
      got[p].push(goodName(g).toLowerCase());
    }
    this.tell(
      "festival",
      "Festival dimulai",
      `Isi Lumbung, ${all} barang, dibagikan. Yang panennya paling sedikit dapat paling banyak.`,
    );
    got.forEach((x, p) => {
      if (x.length)
        ev.push(
          say(
            `{p} dapat ${x.length} barang dari Festival: ${x.join(", ")}`,
            this.players[p].id,
          ),
        );
    });
  }
  /** Harga pasar dihitung ulang tiap ganti musim, dan bantuan dibagikan tiap putaran */
  private reprice(ev: GameEvent[]) {
    const m = this.market;
    if (!m || this.round < 2) return;
    const own = this.yields(),
      sums = own.map((x) => total(x as Goods)),
      mean = total(sums as Goods) / sums.length,
      seen = this.players.map((_, p) => this.open(p)),
      turn = (this.round - 1) % MARKET.every === 0 && mean > 0;
    m.help = seen.map((n) =>
      helpOf(n, total(seen as unknown as Goods) / seen.length),
    );
    m.lost = seen.map(() => 0);
    if (turn) {
      const top = seen,
        most = Math.max(...top),
        old = [...shiftOf(m.even), m.add].join(),
        { land, tiles, skew } = this.terrain(),
        traits = [
          most / this.goal,
          this.round / this.goal,
          (most - Math.min(...top)) / this.goal,
        ],
        supply = supplyOf(own);
      m.at = this.round;
      m.supply = supply.total;
      m.even = supply.even;
      m.wealth = sums.map((n) => Math.round((n / mean - 1) * 100));
      m.add = Math.max(
        m.add,
        surplus(
          progressOf([
            ...traits,
            [...this.towns.values()].filter((t) => t.big).length / top.length,
            land / this.goal,
            (tiles / this.goal) * 10,
            skew,
          ]),
          tightOf(land),
        ),
      );
      m.tithe = titheOf(
        gapOf([
          ...traits,
          Math.sqrt(
            sums.reduce((a, n) => a + (n / mean - 1) ** 2, 0) / sums.length,
          ),
        ]),
      );
      m.log.push({
        round: this.round,
        coins: coinsOf(m.supply),
        cost: [JAGAT_COST.kampung, JAGAT_COST.bandar, JAGAT_KERATON.cost].map(
          (c) => total(marketCost(c, m.even, m.add)),
        ),
        wealth: [...m.wealth],
        points: top,
        barn: total((m.barn ?? []) as unknown as Goods),
      });
      const shift = shiftOf(m.even);
      if ([...shift, m.add].join() !== old) {
        const list = (up: boolean) =>
            shift.flatMap((n, g) =>
              (up ? n > 0 : n < 0) ? [goodName(g).toLowerCase()] : [],
            ),
          text = [
            list(true).length &&
              `Melimpah, jadi naik: ${list(true).join(", ")}.`,
            list(false).length &&
              `Langka, jadi turun: ${list(false).join(", ")}.`,
            m.add && `Tiap bangunan juga minta ${m.add} bahan tambahan.`,
          ].filter(Boolean);
        this.tell(
          "pasar",
          "Harga bangunan berubah",
          text.join(" ") || "Semua bahan kembali ke harga biasa.",
        );
        ev.push(say("Harga pasar berubah, lihat bahan tiap bangunan"));
      }
    }
    // Bantuan: sebagian kekurangan panennya diganti, dengan barang yang paling jarang dia punya
    this.players.forEach((q, p) => {
      if (!this.aided(p)) return;
      m.owed[p] += Math.max(0, mean - sums[p]) * FAIR.aid * m.help[p];
      const got: string[] = [];
      while (m.owed[p] >= 1) {
        m.owed[p]--;
        const need = own[p].map((n, g) => n + q.goods[g] * 0.7),
          g = need.indexOf(Math.min(...need));
        this.stock(p, g, 1);
        got.push(goodName(g).toLowerCase());
      }
      if (got.length)
        ev.push(say(`{p} dapat bantuan: ${got.join(", ")}`, q.id));
    });
    if (turn) this.gather(own, sums, mean, ev);
  }
  /** p sedang dibantu: panennya jauh di bawah rata-rata dan poinnya tidak unggul */
  private aided(p: number) {
    const m = this.market;
    return !!m && m.wealth[p] <= -FAIR.from && m.help[p] > 0;
  }
  /** Nilai isi barter dalam barang biasa */
  private worthOf(g: Goods) {
    return g.reduce(
      (a, n, i) =>
        a +
        n *
          (i < ORE
            ? 1
            : i < WARE
              ? METAL_VALUE[i - ORE]
              : WARES[i - WARE].price / 3),
      0,
    );
  }
  /** Ruginya p kalau melepas `give` untuk `get`, dan apakah itu masih boleh selama dibantu */
  private spares(p: number, give: Goods, get: Goods) {
    return (
      !this.aided(p) ||
      this.market!.lost[p] + this.worthOf(give) - this.worthOf(get) <=
        HELP.loss + 1e-9
    );
  }
  protected answer(id: string, yes: boolean): GameEvent[] {
    const t = this.trade!;
    need(
      !yes || this.spares(this.at(id), t.get, t.give),
      "Kamu sedang dibantu, jadi barternya tidak boleh rugi lebih dari 1 barang tiap putaran",
    );
    return super.answer(id, yes);
  }
  protected deal(id: unknown): GameEvent[] {
    const t = this.trade!,
      a = this.cur,
      b = this.players.findIndex((x) => x.id === id),
      ev = super.deal(id),
      n = this.worthOf(t.give) - this.worthOf(t.get);
    if (this.market) {
      this.market.lost[a] += n;
      this.market.lost[b] -= n;
    }
    return ev;
  }
  protected price(good: number) {
    return this.market
      ? Math.max(
          1,
          coinsOf(this.market.supply)[good] -
            Number(this.now?.id === "saudagar"),
        )
      : super.price(good);
  }
  protected swap(p: number, give: number, get: number) {
    const r = this.rate(p, give);
    return this.market && give < ORE && get < ORE
      ? swapOf(r, coinsOf(this.market.supply), give, get)
      : r;
  }
  /** Upeti cuma ditagih dari yang panennya lebih banyak */
  protected tributary(p: number, q: number) {
    if (!this.market) return super.tributary(p, q);
    const n = this.yields().map((x) => total(x as Goods));
    return this.foe(p, q) && n[q] > n[p];
  }
  protected get purse() {
    return JAGAT_PURSE;
  }
  /** Mencoba-coba langkah di salinan ronde tidak cocok di sini: rondenya terlalu panjang untuk dinilai dari beberapa langkah, dan hasilnya kalah dari Sedang. Tingkat Sulit memakai kebiasaan yang sama tanpa kesalahan */
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    return level === "sulit"
      ? this.act(id, this.habit(id, STYLE.sulit))
      : super.bot(id, level);
  }
  /** Petak di sekeliling benteng, dan kota dagang: monster tidak bisa masuk */
  private warded(c: number) {
    return (
      this.cityAt(c) ||
      this.grid.cells[c].verts.some((v) => this.towns.get(v)?.job === "benteng")
    );
  }
  private beast(c: number) {
    return this.monsters.find((m) => m.at === c);
  }
  private mineAt(c: number) {
    return this.mines.find((m) => m.c === c);
  }
  /** p punya bangunan di sekeliling petak c */
  private lives(p: number, c: number) {
    return this.grid.cells[c].verts.some((v) => this.towns.get(v)?.p === p);
  }
  /** Boleh mengambil hasil tambang ini sekarang */
  private works(p: number, m: Mine) {
    return (
      m.closed < 0 &&
      m.left > 0 &&
      m.digs.includes(p) &&
      (m.level < 2 || m.paid.includes(p)) &&
      this.lives(p, m.c)
    );
  }
  protected crop(tile: number) {
    if (
      this.beast(tile) ||
      this.rents.some((x) => x.c === tile) ||
      this.lanun.some((x) => x.c === tile)
    )
      return 0;
    const m = this.mineAt(tile);
    if (!m) return super.crop(tile);
    return m.closed < 0 && super.crop(tile) ? 1 : 0;
  }
  /** Tambang selalu memberi 1 tiap pemain yang punya galian, bergiliran dari yang sedang jalan, sampai isinya habis */
  protected reap(tile: number, got: Harvest[], only?: number) {
    const m = this.mineAt(tile);
    if (!m) {
      // Cuaca cuma mengubah panen dari dadu, bukan dari kartu atau ikan
      const sky =
          this.phase === "roll" && this.sky?.tiles.includes(tile)
            ? this.weather
            : null,
        name = `${goodName(this.map.good[tile]).toLowerCase()} ${this.map.num[tile]}`,
        n = got.length;
      if (sky === "badai") {
        this.omens.push(`Badai merusak panen ${name}`);
        return;
      }
      super.reap(tile, got, only);
      if (sky === "hujan")
        for (const g of got.slice(n)) {
          this.stock(this.at(g.p), g.good, g.n);
          g.n *= 2;
          this.omens.push(`Hujan memberkahi ${name}, panennya dua kali lipat`);
        }
      return;
    }
    if (!this.crop(tile)) return;
    for (let k = 0; k < this.players.length && m.left > 0; k++) {
      const p = (this.cur + k) % this.players.length;
      if ((only !== undefined && p !== only) || !this.works(p, m)) continue;
      m.left--;
      this.mine(p, m.metal, 1);
      this.players[p].got++;
      got.push({ p: this.players[p].id, good: ORE + m.metal, n: 1, tile });
    }
  }
  protected roll(id: string) {
    this.omens = [];
    const ev = super.roll(id);
    ev.push(...[...new Set(this.omens)].map((x) => say(x)));
    return ev;
  }
  farms(p: number) {
    return super.farms(p).filter((c) => {
      const m = this.mineAt(c);
      return !m || this.works(p, m);
    });
  }
  townSpots(p: number) {
    const all = super.townSpots(p);
    if (!this.setup) return all;
    // Kampung awal tidak boleh menempel ke tambang perak atau emas, atau ke sarang monster dan sekelilingnya
    // dan harus menyentuh petak yang menghasilkan barang, bukan cuma gurun atau gunung
    const fair = all.filter(
      (v) =>
        this.grid.verts[v].cells.some((c) => this.map.good[c] >= 0) &&
        !this.grid.verts[v].cells.some(
          (c) =>
            this.map.good[c] >= ORE + PERAK ||
            this.lairs.some((d) => this.near(c, d)),
        ),
    );
    return fair.length ? fair : all;
  }
  private label(m: { metal: number }) {
    return METALS[m.metal].toLowerCase();
  }
  /** Setelah tiap perintah: peringatkan yang hampir habis, dan tutup yang habis */
  private settleMines(ev: GameEvent[]) {
    for (const m of [...this.mines]) {
      if (m.closed >= 0) continue;
      if (!m.left) {
        if (m.level >= DEEPEST) this.collapse(m, ev);
        else {
          m.closed = this.round;
          this.tell(
            "tambang",
            `Tambang ${this.label(m)} habis`,
            `Pemilik galiannya punya ${CLOSED_ROUNDS} putaran untuk menggali lebih dalam. Kalau tidak, tambangnya runtuh.`,
          );
          ev.push(
            say(
              `Tambang ${this.label(m)} habis. Pemilik galian bisa menggali lebih dalam selama ${CLOSED_ROUNDS} putaran`,
            ),
          );
        }
      } else if (m.left === 1 && !m.warned) {
        m.warned = true;
        ev.push(say(`Tambang ${this.label(m)} tinggal 1 lagi`));
      }
    }
  }
  /** Jadi petak rempah biasa dengan angka yang sama; rempahnya yang paling sedikit di peta */
  private collapse(m: Mine, ev: GameEvent[]) {
    const n = GOODS.map((_, g) =>
        !grows(this.map.terrain?.[m.c], g)
          ? Infinity
          : this.map.good.filter((x) => x === g).length,
      ),
      good = n.indexOf(Math.min(...n));
    this.map.good[m.c] = good;
    this.mines = this.mines.filter((x) => x !== m);
    this.pending.push({ metal: m.metal, c: m.c, round: this.round });
    ev.push(
      say(
        `Tambang ${this.label(m)} runtuh, petaknya jadi ${GOODS[good].toLowerCase()}`,
      ),
    );
  }
  private reopen(ev: GameEvent[]) {
    if (this.shift?.swaps.length) return; // tambang baru menunggu angkanya kembali
    for (const x of [...this.pending]) {
      if (this.round <= x.round) continue;
      const free = this.map.good.flatMap((g, c) =>
        !this.dim(c) &&
        g >= 0 &&
        g < ORE &&
        c !== x.c &&
        c !== this.pirate &&
        this.map.num[c] &&
        !this.beast(c) &&
        this.grid.cells[c].verts.every((v) => !this.towns.has(v))
          ? [c]
          : [],
      );
      const apart = free.filter((c) =>
        this.grid.cells[c].near.every((d) => this.map.good[d] < ORE),
      );
      let pool = apart.length ? apart : free;
      // Tidak ada petak kosong: tambang lama dibuka lagi setelah 3 putaran
      if (!pool.length)
        pool =
          this.round >= x.round + 3 && this.map.good[x.c] < ORE ? [x.c] : [];
      if (!pool.length) continue;
      const fit = pool.filter((c) =>
          MINE_NUMBERS[x.metal].includes(this.map.num[c]),
        ),
        list = fit.length ? fit : pool,
        c = list[Math.floor(this.rng() * list.length)];
      if (!fit.length)
        this.map.num[c] = MINE_NUMBERS[x.metal][Math.floor(this.rng() * 4)];
      this.map.good[c] = ORE + x.metal;
      this.mines.push(this.fresh(c, x.metal));
      this.pending.splice(this.pending.indexOf(x), 1);
      this.tell(
        "tambang",
        `Tambang ${this.label(x)} baru`,
        `Ditemukan di petak angka ${this.map.num[c]}. Yang pertama membangun di sebelahnya bisa menggali duluan.`,
      );
      ev.push(
        say(
          `Tambang ${this.label(x)} baru ditemukan di angka ${this.map.num[c]}`,
        ),
      );
    }
  }
  private digSpots(p: number) {
    return this.mines
      .filter((m) => m.closed < 0 && !m.digs.includes(p) && this.lives(p, m.c))
      .map((m) => m.c);
  }
  /** Tambang yang bisa p gali lebih dalam (atau ikut), dengan tingkat yang dituju */
  private deepSpots(p: number) {
    return this.mines.flatMap((m) => {
      if (!m.digs.includes(p)) return [];
      const to =
        m.closed >= 0 && m.level < DEEPEST
          ? m.level + 1
          : m.closed < 0 && m.level >= 2 && !m.paid.includes(p)
            ? m.level
            : 0;
      if (!to) return [];
      const { coins, cost } = depthAt(to);
      return [{ m, to, coins, cost }];
    });
  }
  private stocked(p: number, metal: Metals) {
    return metal.every((n, i) => this.kits[p].metals[i] >= n);
  }
  private mine(p: number, metal: number, n: number) {
    const m = this.kits[p].metals;
    m[metal] = Math.max(0, Math.min(METAL_MAX, m[metal] + n));
  }
  protected stock(p: number, good: number, n: number) {
    if (good < ORE) return super.stock(p, good, n);
    if (!this.setup) this.mine(p, good - ORE, n);
  }
  protected bundle(x: unknown): x is Goods {
    return (
      Array.isArray(x) &&
      x.length >= ORE &&
      x.length <= WARE + WARES.length &&
      x.every((n) => Number.isInteger(n) && n >= 0 && n <= 999)
    );
  }
  protected holds(p: number, g: Goods) {
    return g.every(
      (n, i) =>
        n <=
        (i < ORE
          ? this.players[p].goods[i]
          : i < WARE
            ? this.kits[p].metals[i - ORE]
            : this.kits[p].wares[i - WARE]),
    );
  }
  protected hand(from: number, to: number, g: Goods) {
    g.forEach((n, i) => {
      if (i < ORE) {
        this.players[from].goods[i] -= n;
        this.players[to].goods[i] += n;
      } else if (i < WARE) {
        this.mine(from, i - ORE, -n);
        this.mine(to, i - ORE, n);
      } else {
        this.kits[from].wares[i - WARE] -= n;
        this.kits[to].wares[i - WARE] += n;
      }
    });
  }
  protected listed(g: Goods) {
    return g
      .flatMap((n, i) => (n ? [`${n} ${goodName(i).toLowerCase()}`] : []))
      .join(" + ");
  }
  protected botTrade(p: number): object {
    const t = this.trade!;
    if (p !== this.cur && !this.spares(p, t.get, t.give))
      return { t: "decline" };
    if (p === this.cur || t.give.length === ORE) return super.botTrade(p);
    const ok =
      this.holds(p, t.get) &&
      this.shown(this.cur) < this.goal - 2 &&
      this.worthOf(t.give) > this.worthOf(t.get);
    return { t: ok ? "accept" : "decline" };
  }
  protected get heirlooms() {
    return HEIRLOOMS;
  }
  protected get palaceWorth() {
    return JAGAT_KERATON.points;
  }
  protected famed(t: { level?: number }) {
    return (t.level ?? 0) >= SMITHY.length;
  }
  protected townName(t: Town) {
    return t.job
      ? `${JOBS[t.job].name}${t.level ? ` level ${t.level}` : ""}`
      : super.townName(t);
  }
  /** Bengkel bernilai sesuai levelnya */
  protected townWorth(t: Town) {
    return super.townWorth(t) + (t.level ?? 1) - 1;
  }
  protected earned(p: number): PointSource[] {
    const k = this.kits?.[p],
      base = super.earned(p);
    if (!k) return base;
    const chart = chartOf(this.map.size);
    return [
      ...base,
      {
        name: "Pesanan kota",
        n: k.orders,
        points: k.orders * ORDERS_POINTS,
      },
      {
        name: "Permintaan pasar",
        n: k.wishes,
        points: k.wishes * WISH_POINTS,
      },
      { name: "Misi penjelajah", points: k.deeds },
      {
        name: "Misi rahasia babak 3",
        points:
          SECRET_POINTS *
          (this.secrets?.[p]?.filter((s) => s.done).length ?? 0),
      },
      { name: "Pembela Pantai", points: k.valor },
      {
        name: `Membuka kabut, tiap ${chart} petak`,
        points: Math.floor(k.charted / chart),
      },
      { name: "Penemu pulau", n: k.found, points: k.found * FOUNDER },
      { name: "Monster tumbang", points: k.trophy },
      { name: "Nama besar jagoan", points: k.hero ? fameOf(k.hero.xp) : 0 },
    ];
  }

  // ---------- jagoan ----------

  private maxHp(h: Hero) {
    return HERO_HP + Number(levelOf(h.xp) >= 2) + h.armor * 2;
  }
  private power(h: Hero) {
    return 1 + Number(levelOf(h.xp) >= 3) + h.weapon;
  }
  private stride(h: Hero) {
    return HERO_MOVE + Number(levelOf(h.xp) >= 4);
  }
  private dist(a: number, b: number) {
    const { cells } = this.grid,
      known = DIST.get(this.grid) ?? new Map<number, number[]>();
    DIST.set(this.grid, known);
    let row = known.get(a);
    if (!row) {
      row = cells.map(() => 99);
      row[a] = 0;
      const queue = [a];
      for (const c of queue)
        for (const d of cells[c].near)
          if (row[d] === 99) {
            row[d] = row[c] + 1;
            queue.push(d);
          }
      known.set(a, row);
    }
    return row[b];
  }
  /** Jagoan cuma menginjak darat: jalan petak demi petak, atau menyeberang lewat jembatannya sendiri ke pulau di ujungnya */
  private walk(p: number) {
    const h = this.kits[p].hero!,
      { cells } = this.grid;
    let ring = [h.at];
    const seen = new Set(ring);
    for (let d = 0; d < this.stride(h); d++)
      ring = ring.flatMap((c) =>
        cells[c].near.filter(
          (x) => this.map.island[x] >= 0 && !seen.has(x) && seen.add(x),
        ),
      );
    for (const c of this.across(p, h.at)) seen.add(c);
    return [...seen].filter((c) => c !== h.at);
  }
  /** Petak darat yang tersambung dengan c lewat rangkaian jembatan p */
  private across(p: number, c: number) {
    const { cells, edges } = this.grid,
      mine = [...this.routes].flatMap(([e, q]) =>
        q === p && seaEdge(this.map, e) ? [edges[e]] : [],
      );
    const spans = new Set(cells[c].verts);
    const used = new Set<object>();
    // Rangkaian dimulai dari jembatan yang ujungnya di petak ini
    for (let grew = true; grew;) {
      grew = false;
      for (const e of mine)
        if (!used.has(e) && (spans.has(e.a) || spans.has(e.b))) {
          used.add(e);
          spans.add(e.a).add(e.b);
          grew = true;
        }
    }
    if (!used.size) return [];
    const ends = new Set(
      mine.filter((e) => used.has(e)).flatMap((e) => [e.a, e.b]),
    );
    return this.map.island.flatMap((x, d) =>
      x >= 0 && d !== c && cells[d].verts.some((v) => ends.has(v)) ? [d] : [],
    );
  }
  private near(a: number, b: number) {
    return a === b || this.grid.cells[a].near.includes(b);
  }
  private targets(p: number) {
    const h = this.kits[p].hero;
    return h && !h.out
      ? this.monsters.filter((m) => this.near(h.at, m.at))
      : [];
  }
  /** Petak darat di sekeliling bangunan p */
  private home(p: number) {
    return [
      ...new Set(
        [...this.towns].flatMap(([v, t]) =>
          t.p === p
            ? this.grid.verts[v].cells.filter((c) => this.map.island[c] >= 0)
            : [],
        ),
      ),
    ];
  }
  protected inReach(p: number) {
    const h = this.kits[p].hero,
      at = this.ocean?.kraken?.at;
    return (
      super.inReach(p) ||
      (at !== undefined && !!h && !h.out && this.near(h.at, at))
    );
  }

  /** Petak di sebelah c ke arah d (0 = kanan, lalu tiap 60 derajat) */
  private nb(c: number, d: number) {
    const { cells } = this.grid,
      a = cells[c];
    return a.near.find(
      (n) =>
        (Math.round(
          Math.atan2(cells[n].y - a.y, cells[n].x - a.x) / (Math.PI / 3),
        ) +
          6) %
          6 ===
        d % 6,
    );
  }
  private area(m: Monster, dir = m.dir): number[] {
    const shape = BEASTS[m.kind].area;
    if (shape === "garis") {
      const a = this.nb(m.at, dir),
        b = a === undefined ? undefined : this.nb(a, dir);
      return [a, b].filter((c): c is number => c !== undefined);
    }
    return (shape === "satu" ? [0] : [0, 2, 4])
      .map((k) => this.nb(m.at, dir + k))
      .filter((c): c is number => c !== undefined);
  }
  /** Arah yang mengenai paling banyak daratan; naga selalu menyerong */
  private aim(m: Monster) {
    const dirs = m.kind === "naga" ? [1, 2, 4, 5] : [0, 1, 2, 3, 4, 5],
      land = (d: number) =>
        this.area(m, d).filter((c) => this.map.island[c] >= 0).length;
    const most = Math.max(...dirs.map(land)),
      best = dirs.filter((d) => land(d) === most);
    m.dir = best[Math.floor(this.rng() * best.length)];
  }
  private wound(p: number, n: number, ev: GameEvent[]) {
    const h = this.kits[p].hero!,
      who = this.players[p].id;
    h.hp = Math.max(0, h.hp - n);
    if (h.hp) return ev.push(say(`Nyawa jagoan {p} tinggal ${h.hp}`, who));
    Object.assign(h, { out: true, xp: 0, weapon: 0, armor: 0, potion: 0 });
    ev.push(
      say(
        "Jagoan {p} gugur. Levelnya hilang, rekrut yang baru untuk lanjut",
        who,
      ),
    );
  }
  /** Satu barang atau logam acak hilang */
  private loot(p: number) {
    const me = this.players[p],
      m = this.kits[p].metals,
      pool = [...me.goods, ...m].flatMap((n, i) => Array<number>(n).fill(i));
    if (me.safe || !pool.length) return false;
    const i = pool[Math.floor(this.rng() * pool.length)];
    if (i < ORE) me.goods[i]--;
    else this.mine(p, i - ORE, -1);
    return true;
  }
  /** Yang sedang terancam: petak tiap monster, dan sekeliling gurita */
  private threats() {
    const out = this.monsters.map((m) => ({
      name: BEASTS[m.kind].name,
      atk: BEASTS[m.kind].atk,
      robs: !!BEASTS[m.kind].robs,
      tiles: this.area(m),
      heroes: [...this.area(m), m.at],
    }));
    const k = this.ocean?.kraken;
    if (k)
      out.push({
        name: "Gurita",
        atk: 2,
        robs: true,
        tiles: this.grid.cells[k.at].near,
        heroes: this.grid.cells[k.at].near,
      });
    return out;
  }
  /** Awal putaran: semua yang ada di area hantaman kena. Jagoan terluka, dan pemilik bangunan di situ kehilangan 1 barang */
  private rampage(ev: GameEvent[]) {
    const robbed = new Set<number>();
    for (const t of this.threats()) {
      this.kits.forEach((k, p) => {
        if (k.hero && !k.hero.out && t.heroes.includes(k.hero.at)) {
          ev.push(say(`${t.name} menghantam jagoan {p}`, this.players[p].id));
          this.wound(p, t.atk, ev);
          this.lagMs += 500;
        }
      });
      // Cuma naga dan gurita yang merusak kampung, paling banyak 1 barang tiap pemain tiap putaran, dan yang barangnya sedikit dibiarkan
      if (!t.robs) continue;
      this.players.forEach((q, p) => {
        if (
          !robbed.has(p) &&
          total(q.goods) + total(this.kits[p].metals) > ROB_FROM &&
          t.tiles.some(
            (c) =>
              !this.warded(c) && this.map.island[c] >= 0 && this.lives(p, c),
          ) &&
          this.loot(p)
        ) {
          robbed.add(p);
          ev.push(
            say(`${t.name} mengobrak-abrik kampung {p}, 1 barang hilang`, q.id),
          );
        }
      });
    }
  }

  private hurt(m: Monster, n: number, p: number, ev: GameEvent[]) {
    const who = this.players[p].id,
      k = this.kits[p],
      kind = BEASTS[m.kind];
    m.hp = Math.max(0, m.hp - n);
    if (m.hp) return false;
    this.monsters = this.monsters.filter((x) => x !== m);
    k.hunted++;
    k.trophy += Math.max(0, Math.min(kind.points, TROPHY_MAX - k.trophy));
    kind.metal.forEach((n, i) => this.mine(p, i, n));
    const metals = kind.metal
      .flatMap((n, i) => (n ? [`${n} ${METALS[i].toLowerCase()}`] : []))
      .join(" + ");
    const got = wrap(GOODS.map(() => 0));
    for (let i = 0; i < kind.loot; i++)
      got[Math.floor(this.rng() * GOODS.length)]++;
    this.give(this.players[p], got);
    ev.push({
      t: "yield",
      got: got.flatMap((x, good) =>
        x ? [{ p: who, good, n: x, tile: m.at }] : [],
      ),
      dry: [],
    });
    ev.push(
      say(
        `{p} menumbangkan ${kind.name}: ${list(got)}${metals ? ` + ${metals}` : ""}${kind.points ? `, ${kind.points} poin` : ""}`,
        who,
      ),
    );
    if (k.hero) {
      const was = levelOf(k.hero.xp);
      k.hero.xp += kind.xp;
      if (levelOf(k.hero.xp) > was) {
        k.hero.hp = this.maxHp(k.hero);
        ev.push(say(`Jagoan {p} naik ke level ${levelOf(k.hero.xp)}`, who));
      }
    }
    this.lagMs = 900;
    return true;
  }
  private strike(p: number, m: Monster, ev: GameEvent[]) {
    const h = this.kits[p].hero!,
      who = this.players[p].id,
      kind = BEASTS[m.kind],
      die = 1 + Math.floor(this.rng() * 6),
      hit = this.power(h) + Number(die >= 5);
    this.fought = true;
    ev.push(
      say(
        `{p} menyerang ${kind.name}, kena ${Math.min(hit, m.hp)}${die >= 5 ? " (telak!)" : ""}`,
        who,
      ),
    );
    this.lagMs = 900;
    if (this.hurt(m, hit, p, ev)) return;
    ev.push(say(`${kind.name} membalas`, who));
    this.wound(p, kind.atk, ev);
  }

  // ---------- monster ----------

  /** Monster keluar dari sarang yang kosong; naga dari sarang terbesar. `by` = dibangunkan galian di petak itu */
  private spawn(kind: Beast, ev: GameEvent[], by?: number) {
    if (!this.wild) return false;
    const taken = new Set([
      ...this.monsters.map((m) => m.at),
      ...this.kits.flatMap((k) => (k.hero && !k.hero.out ? [k.hero.at] : [])),
      this.pirate,
    ]);
    const free = (c: number) =>
      this.map.island[c] >= 0 &&
      !taken.has(c) &&
      !this.warded(c) &&
      !!this.map.num[c];
    const pool =
      by !== undefined
        ? this.grid.cells[by].near.filter(free)
        : kind === "naga" && free(this.lairs[0])
          ? [this.lairs[0]]
          : this.lairs.filter(free);
    if (!pool.length) return false;
    const at = pool[Math.floor(this.rng() * pool.length)],
      hp =
        BEASTS[kind].hp +
        (kind === "naga" ? DRAGON_PER * this.players.length : 0);
    const m = { id: this.nextId++, kind, at, hp, max: hp, dir: 0 };
    this.aim(m);
    this.monsters.push(m);
    ev.push(
      say(
        `${BEASTS[kind].name} ${by === undefined ? "keluar dari sarang" : "terbangun"} di ${goodName(this.map.good[at]).toLowerCase()} ${this.map.num[at]}`,
      ),
    );
    return true;
  }
  /** Naga merayap satu petak ke bangunan pemimpin */
  private crawl() {
    const m = this.monsters.find((x) => x.kind === "naga");
    if (!m) return;
    const lead = this.players
        .map((_, p) => p)
        .sort((a, b) => this.open(b) - this.open(a))[0],
      aims = this.home(lead);
    if (!aims.length || aims.includes(m.at)) return;
    const d = (c: number) => Math.min(...aims.map((a) => this.dist(c, a)));
    const next = this.grid.cells[m.at].near
      .filter(
        (c) => this.map.island[c] >= 0 && !this.beast(c) && !this.warded(c),
      )
      .sort((a, b) => d(a) - d(b))[0];
    if (next !== undefined && d(next) < d(m.at)) m.at = next;
  }
  // ---------- gempa, pancaroba, dan perlindungan ----------

  protected lasting(c: number) {
    return this.shift?.swaps.find((s) => s.c === c)?.was ?? this.map.num[c];
  }
  /** Panen tiap pemain dari tiap petak: bandar dihitung dua */
  private weights() {
    const out = this.players.map(() => this.map.num.map(() => 0));
    for (const [v, t] of this.towns)
      for (const c of this.grid.verts[v].cells) out[t.p][c] += t.big ? 2 : 1;
    return out;
  }
  private shaky(c: number) {
    return (
      this.map.num[c] > 0 && this.map.good[c] >= 0 && this.map.good[c] < ORE
    );
  }
  private numbers(set: Map<number, number>) {
    this.map = {
      ...this.map,
      num: this.map.num.map((n, c) => set.get(c) ?? n),
    };
  }
  /** Wilayah gempa: petak di sekitar satu titik tengah, dicari yang pertukarannya bisa lengkap */
  private fault() {
    const spots = this.map.num.flatMap((_, c) => (this.shaky(c) ? [c] : [])),
      weigh = this.weights();
    let best: number[] = [],
      most = 0;
    for (let k = 0; k < 40 && most < QUAKE_PAIRS * 2; k++) {
      const at = spots[Math.floor(this.rng() * spots.length)],
        area = spots.filter((c) => this.dist(at, c) <= QUAKE_REACH),
        n = quakeSwaps(
          this.rng,
          this.map.num,
          area,
          weigh,
          this.hurtBy,
          8,
        ).length;
      if (n > most) {
        best = area;
        most = n;
      }
    }
    return best;
  }
  private plan(kind: Alam, area: number[]) {
    return (kind === "gempa" ? quakeSwaps : seasonSwaps)(
      this.rng,
      this.map.num,
      area.filter((c) => this.shaky(c)),
      this.weights(),
      this.hurtBy,
    );
  }
  /** Awal putaran: angkanya kembali, bertukar, atau diumumkan. Tidak pernah dua sekaligus */
  private stir(ev: GameEvent[]) {
    const x = this.shift;
    if (x?.swaps.length) {
      if (this.round < x.at + ALAM_LAST) return;
      this.numbers(new Map(x.swaps.map((s) => [s.c, s.was])));
      this.shift = null;
      this.shiftAt =
        this.round + ALAM_GAP[Math.floor(this.rng() * ALAM_GAP.length)];
      ev.push(
        say(`${TITLES[x.kind]} reda, semua angka petak kembali seperti semula`),
      );
    } else if (x) {
      const weigh = this.weights(),
        swaps = x.plan ?? this.plan(x.kind, x.area);
      this.lastAlam = x.kind;
      if (!swaps.length) {
        this.shift = null;
        this.shiftAt = this.round + ALAM_GAP[0];
        ev.push(
          say(
            `${TITLES.gempa} cuma getaran kecil, tidak ada angka yang bertukar`,
          ),
        );
        return;
      }
      this.hurtBy = effect(swaps, weigh).flatMap((n, p) => (n < 0 ? [p] : []));
      this.shift = { ...x, swaps };
      this.numbers(new Map(swaps.map((s) => [s.c, s.to])));
      this.lagMs += 900;
      ev.push(
        say(
          x.kind === "gempa"
            ? `${TITLES.gempa}! ${swaps.length / 2} pasang petak bertukar angka selama ${ALAM_LAST} putaran`
            : `${TITLES.pancaroba}! Angka semua petak selain tambang teracak selama ${ALAM_LAST} putaran`,
        ),
      );
    } else if (!this.late) {
      if (this.stage < ACTS.length) return;
      this.late = true;
      this.shiftAt = this.round + 1;
      // Yang pertama selalu gempa, supaya pancaroba yang mengacak seluruh peta jarang
      this.lastAlam = "pancaroba";
    } else if (this.round >= this.shiftAt && !this.sky) {
      const kind: Alam =
        this.lastAlam !== "pancaroba" && this.rng() < PANCAROBA_ODDS
          ? "pancaroba"
          : "gempa";
      const area =
        kind === "gempa"
          ? this.fault()
          : this.map.num.flatMap((_, c) => (this.shaky(c) ? [c] : []));
      if (!area.length) return;
      const plan = this.plan(kind, area);
      if (!plan.length) {
        this.shiftAt = this.round + 1;
        return;
      }
      this.shift = { kind, at: this.round + 1, area, swaps: [], plan };
      this.tell(
        "alam",
        TITLES[kind],
        kind === "gempa"
          ? "Tanah mulai retak. Putaran depan petak yang ditandai bertukar angka sementara. Angka barunya sudah terlihat di papan."
          : "Putaran depan angka semua petak selain tambang berganti sementara. Angka barunya sudah terlihat di papan.",
      );
      ev.push(
        say(
          kind === "gempa"
            ? "Tanah mulai retak. Putaran depan sebagian petak di situ bertukar angka"
            : "Angin berputar arah. Putaran depan angka semua petak selain tambang teracak",
        ),
      );
    }
  }
  private shield(p: number) {
    const towns = [...this.towns.values()].filter((t) => t.p === p);
    return SHIELDS[
      this.kits[p].vault
        ? 3
        : towns.some((t) => t.job === "benteng")
          ? 2
          : towns.some((t) => t.big)
            ? 1
            : 0
    ];
  }
  protected lost(p: number, n: number) {
    return lostOf(n, this.shield(p).share);
  }
  protected prize(c: number) {
    return lootAt(c);
  }
  /** Barang gratis selalu yang paling sedikit dipunyai */
  protected windfall(p: number, n: number) {
    const got = GOODS.map(() => 0),
      have = this.players[p].goods;
    for (let k = 0; k < n; k++)
      got[
        GOODS.map((_, i) => i).sort(
          (a, b) => have[a] + got[a] - have[b] - got[b] || a - b,
        )[0]
      ]++;
    return wrap(got);
  }
  /** Letak dua kartu yang ditawarkan: yang teratas, dan kartu berikutnya yang jenisnya lain. Terlihat oleh yang sedang jalan */
  private get offered() {
    const top = this.deck.length - 1,
      other = this.deck.findLastIndex((c) => c !== this.deck[top]);
    return top < 0 ? [] : other < 0 ? [top] : [top, other];
  }
  private get offer() {
    return this.offered.map((at) => this.deck[at]);
  }
  protected mayPick(pick: unknown) {
    const i = pick ?? 0;
    need(
      i === 0 || (i === 1 && this.offered.length > 1),
      "Pilih salah satu kartu yang ditawarkan",
    );
  }
  /** Yang tidak dipilih pindah ke dasar tumpukan */
  protected topCard(pick: unknown) {
    const at = this.offered,
      i = pick ?? 0;
    const got = at.map((k) => this.deck[k]);
    this.deck = this.deck.filter((_, k) => !at.includes(k));
    if (got.length > 1) this.deck.unshift(got[1 - (i as number)]);
    return got[i as number];
  }
  private canVault(p: number) {
    return !this.kits[p].vault && this.jobs(p, "benteng").length > 0;
  }

  // ---------- karavan ----------

  /** Rute lewat jalur p sendiri dari titik asal ke kota, atau dari bangunan terdekat kalau asalnya kosong */
  private way(p: number, city: number, from?: number): number[] | null {
    const { verts, edges, cells } = this.grid,
      roads = this.roads,
      back = new Map<number, number>(),
      far = new Map<number, number>(),
      open = [...cells[this.cities[city].c].verts],
      done = new Set<number>();
    for (const v of open) {
      back.set(v, -1);
      far.set(v, 0);
    }
    // Yang paling cepat, bukan yang paling pendek: lewat sungai ringan, lewat gurun berat
    while (open.length) {
      const v = open.splice(
        open.reduce((b, x, i) => (far.get(x)! < far.get(open[b])! ? i : b), 0),
        1,
      )[0];
      done.add(v);
      if (from === undefined ? this.towns.get(v)?.p === p : v === from) {
        const out = [v];
        for (let w = back.get(v)!; w >= 0; w = back.get(w)!) out.push(w);
        return out;
      }
      for (const e of verts[v].edges) {
        const w = edges[e].a === v ? edges[e].b : edges[e].a;
        if (this.routes.get(e) !== p || done.has(w)) continue;
        const n = far.get(v)! + stepOf(roads, e);
        if (n >= (far.get(w) ?? Infinity)) continue;
        if (!far.has(w)) open.push(w);
        far.set(w, n);
        back.set(w, v);
      }
    }
    return null;
  }
  /** Ongkos jalan */
  private haul(path: number[]) {
    return Math.floor((path.length - 1) / HAUL);
  }
  private trips(p: number) {
    return this.cities.flatMap((_, city) => {
      const path = this.way(p, city);
      return path
        ? [
            {
              city,
              path,
              rounds: roundsFor(this.roads, path),
              bonus: this.haul(path),
              danger: this.snares(p).some((s) =>
                path.slice(1).some((v) => this.touching(v, s.c)),
              ),
            },
          ]
        : [];
    });
  }
  /** Jagoan p bisa ikut dari titik ini: sudah di sana, atau terjangkau jalannya giliran ini */
  private canEscort(p: number, v: number) {
    const h = this.kits[p].hero,
      near = this.grid.verts[v].cells;
    return (
      !!h &&
      !h.out &&
      (near.includes(h.at) ||
        (!this.walked && this.walk(p).some((c) => near.includes(c))))
    );
  }
  /** Karavan aman kalau jagoannya ikut, atau ada di petak sebelahnya */
  private shielded(x: Caravan) {
    const h = this.kits[x.p].hero;
    return (
      !!h &&
      !h.out &&
      (x.escort ||
        this.grid.verts[x.path[x.at]].cells.some((c) => this.near(c, h.at)))
    );
  }
  private standing(v: number) {
    return this.grid.verts[v].cells.find(
      (c) => this.map.island[c] >= 0 && !this.cityAt(c),
    );
  }
  private follow(x: Caravan) {
    const to = this.standing(x.path[x.at]);
    if (x.escort && to !== undefined) this.kits[x.p].hero!.at = to;
  }
  /** Muatan kembali ke gudang pemiliknya */
  private unload(p: number, cargo: Cargo) {
    cargo.forEach((n, i) => {
      if (i < ORE) this.players[p].goods[i] += n;
      else this.kits[p].wares[i - ORE] += n;
    });
  }
  private names(cargo: Cargo) {
    return cargo
      .flatMap((n, i) =>
        n
          ? [`${n} ${goodName(i < ORE ? i : WARE + i - ORE).toLowerCase()}`]
          : [],
      )
      .join(" + ");
  }
  /** Yang ada di petak hantaman kehilangan separuh muatannya */
  private ambush(ev: GameEvent[]) {
    const all = this.threats();
    for (const x of [...this.caravans]) {
      const cells = this.grid.verts[x.path[x.at]].cells,
        by = all.find((t) =>
          cells.some((c) => t.tiles.includes(c) || t.heroes.includes(c)),
        ),
        id = this.players[x.p].id;
      if (!by || !x.at) continue; // yang baru dimuat masih di kampung
      this.lagMs += 500;
      if (this.shielded(x)) {
        ev.push(say(`Jagoan {p} mengusir ${by.name} dari karavannya`, id));
        continue;
      }
      const pool = x.cargo.flatMap((n, i) => Array<number>(n).fill(i)),
        lost = Math.ceil(pool.length / 2);
      for (let k = 0; k < lost; k++)
        x.cargo[pool.splice(Math.floor(this.rng() * pool.length), 1)[0]]--;
      ev.push(
        say(`${by.name} mencegat karavan {p}, ${lost} muatan hilang`, id),
      );
      if (!pool.length) this.caravans = this.caravans.filter((y) => y !== x);
    }
  }
  private travel(ev: GameEvent[]) {
    for (const x of [...this.caravans]) {
      const id = this.players[x.p].id,
        whole = x.path
          .slice(x.at)
          .every(
            (v, i, rest) =>
              !i ||
              this.grid.verts[v].edges.some(
                (e) =>
                  this.routes.get(e) === x.p &&
                  (this.grid.edges[e].a === rest[i - 1] ||
                    this.grid.edges[e].b === rest[i - 1]),
              ),
          );
      if (!whole) {
        // Jembatannya hanyut: cari jalan lain, atau pulang membawa semua muatan
        const path = this.way(x.p, x.city, x.path[x.at]);
        if (!path) {
          this.unload(x.p, x.cargo);
          this.caravans = this.caravans.filter((y) => y !== x);
          ev.push(
            say("Jalan karavan {p} terputus, muatannya dibawa pulang", id),
          );
          continue;
        }
        x.path = [...x.path.slice(0, x.at), ...path];
      }
      const from = x.at;
      x.at = hop(this.roads, x.path, x.at);
      const met = this.snares(x.p).find((s) =>
        x.path.slice(from + 1, x.at + 1).some((v) => this.touching(v, s.c)),
      );
      if (met) this.rob(x, met.p, ev);
      if (!this.caravans.includes(x)) continue;
      this.follow(x);
      if (x.at === x.path.length - 1) this.arrive(x, ev);
    }
  }
  private arrive(x: Caravan, ev: GameEvent[]) {
    const city = this.cities[x.city],
      k = this.kits[x.p],
      me = this.players[x.p],
      id = me.id;
    this.caravans = this.caravans.filter((y) => y !== x);
    const due =
      k.orders < ORDERS_MAX
        ? this.asks.findIndex(
            (a) => a.city === x.city && fills(a.wares, x.cargo.slice(ORE)),
          )
        : -1;
    if (due >= 0) {
      for (const w of this.asks[due].wares) x.cargo[ORE + w]--;
      k.orders++;
      this.asks[due] = this.newAsk(this.asks[due]);
      me.coins = Math.min(this.purse, me.coins + ORDERS_COINS);
      ev.push(
        say(
          `{p} memenuhi pesanan ${city.name}, ${ORDERS_POINTS} poin dan ${ORDERS_COINS} koin`,
          id,
        ),
      );
    }
    const wish = this.wish;
    if (
      wish?.city === x.city &&
      k.wishes < WISH_MAX &&
      x.cargo[wish.good] >= wish.n
    ) {
      x.cargo[wish.good] -= wish.n;
      k.wishes++;
      this.wish = null;
      me.coins = Math.min(this.purse, me.coins + WISH_COINS);
      ev.push(
        say(
          `{p} memenuhi permintaan pasar ${city.name}: ${wish.n} ${goodName(wish.good).toLowerCase()}, ${WISH_POINTS} poin dan ${WISH_COINS} koin`,
          id,
        ),
      );
    }
    const sold = sell(city, x.cargo, this.bazaar && this.fairAt === x.city);
    let coins =
        Math.floor(sold.coins * payOf(this.map.size)) + this.haul(x.path),
      text = "";
    city.now = sold.now;
    if (x.back) {
      const n = Math.min(BACK, Math.floor(coins / city.cheap));
      if (n) {
        coins -= n * city.cheap;
        me.goods[city.stuff] += n;
        city.cheap = Math.min(CHEAP_MAX, city.cheap + 1);
        text = ` dan ${n} ${goodName(city.stuff).toLowerCase()}`;
      }
    }
    if (!k.ports.includes(x.city)) k.ports.push(x.city);
    k.trips++;
    k.earned += coins;
    me.swaps++;
    me.coins = Math.min(this.purse, me.coins + coins);
    this.lagMs += 700;
    ev.push(
      say(`Karavan {p} sampai di ${city.name}, dapat ${coins} koin${text}`, id),
    );
  }
  protected get robs() {
    return false;
  }
  /** Petak yang berbahaya untuk karavan p, dan siapa yang menggerakkan perompaknya: yang terakhir memindahkan, atau yang menyewa */
  private snares(p: number) {
    return [{ p: this.captain, c: this.pirate }, ...this.rents]
      .filter((x) => x.c >= 0 && x.p >= 0 && x.p !== p)
      .concat(
        this.lanun.filter((x) => x.c >= 0).map((x) => ({ p: -1, c: x.c })),
      );
  }
  private touching(v: number, c: number) {
    return this.grid.verts[v].cells.includes(c);
  }
  /** Karavan kecurian 1 muatan, sekali tiap perjalanan: barang biasa dulu, yang paling banyak. Yang dikawal aman */
  private rob(x: Caravan, thief: number, ev: GameEvent[]) {
    if (x.guard || x.robbed || this.shielded(x)) return;
    const pick = (from: number, to: number) =>
        x.cargo
          .map((_, i) => i)
          .slice(from, to)
          .filter((i) => x.cargo[i])
          .sort((a, b) => x.cargo[b] - x.cargo[a] || a - b)[0],
      i = pick(0, ORE) ?? pick(ORE, KINDS),
      one = emptyCargo();
    if (i === undefined) return;
    one[i] = 1;
    x.cargo[i]--;
    x.robbed = true;
    if (thief >= 0) this.unload(thief, one);
    this.lagMs += 500;
    ev.push(
      thief < 0
        ? say(
            `Lanun mencuri ${this.names(one)} dari karavan {p}`,
            this.players[x.p].id,
          )
        : say(
            `Perompak {p} mencuri ${this.names(one)} dari karavan {q}`,
            this.players[thief].id,
            this.players[x.p].id,
          ),
    );
    if (!total(wrap(x.cargo))) {
      this.caravans = this.caravans.filter((y) => y !== x);
      ev.push(
        say("Karavan {p} pulang dengan tangan kosong", this.players[x.p].id),
      );
    }
  }
  /** Perompak baru datang di petak c: karavan yang sedang di tepinya kena */
  private raid(thief: number, c: number, ev: GameEvent[]) {
    for (const x of [...this.caravans])
      if (x.p !== thief && this.touching(x.path[x.at], c))
        this.rob(x, thief, ev);
  }
  protected movePirate(id: string, tile: unknown, from: unknown) {
    const thief = this.cur,
      ev = super.movePirate(id, tile, from);
    this.captain = thief;
    this.raid(thief, tile as number, ev);
    return ev;
  }
  /** Muatan yang bisa dicuri di petak ini sekarang, atau putaran depan */
  protected lure(tile: number) {
    return this.caravans.some(
      (x) =>
        x.p !== this.cur &&
        !x.guard &&
        !x.robbed &&
        x.path.slice(x.at, -1).some((v, i) => i < 4 && this.touching(v, tile)),
    )
      ? 4
      : 0;
  }

  // ---------- lanun ----------

  /** Petak berikutnya untuk lanun ke-k: milik pemain di urutan poin ke-k, tidak ditempati yang lain */
  private prey(k: number) {
    const q = this.players
        .map((_, p) => p)
        .sort((a, b) => this.open(b) - this.open(a))[k % this.players.length],
      busy = [
        this.pirate,
        ...this.rents.map((x) => x.c),
        ...this.lanun.flatMap((x) => [x.c, x.next]),
      ];
    const pool = this.map.num.flatMap((n, c) =>
      n &&
      this.map.good[c] >= 0 &&
      !this.dim(c) &&
      !this.guarded(c) &&
      !busy.includes(c) &&
      this.lives(q, c)
        ? [c]
        : [],
    );
    return pool.length ? pool[Math.floor(this.rng() * pool.length)] : -1;
  }
  /** Lanun pindah tiap LANUN_STAY putaran ke petak yang sudah ditandai sebelumnya */
  private prowl(ev: GameEvent[]) {
    const n = lanunOf(this.map.size);
    if (!n || this.round < 2 || this.round % LANUN_STAY) return;
    if (!this.lanun.length) {
      for (let k = 0; k < n; k++) this.lanun.push({ c: -1, next: -1 });
      ev.push(
        say(
          "Kapal lanun terlihat! Petak yang akan didatanginya sudah ditandai",
        ),
      );
    } else
      for (const x of this.lanun) {
        x.c = x.next >= 0 && !this.guarded(x.next) ? x.next : -1;
        if (x.c >= 0) this.raid(-1, x.c, ev);
      }
    for (const x of this.lanun) x.next = -1;
    this.lanun.forEach((x, k) => {
      x.next = this.prey(k);
    });
  }

  // ---------- permintaan pasar ----------

  protected get kingly() {
    return false;
  }
  /** Permintaan yang lewat waktunya ditutup, dan tiap WISH_EVERY putaran ada yang baru: bukan barang yang paling murah di kota itu, dan sebisanya bukan di kota yang sudah punya pesanan */
  private crave(ev: GameEvent[]) {
    if (!this.on("pesanan")) return;
    if (this.wish && this.round >= this.wish.until) {
      ev.push(
        say(
          `Permintaan pasar ${this.cities[this.wish.city].name} ditutup, tidak ada yang mengantar`,
        ),
      );
      this.wish = null;
    }
    if (
      this.wish ||
      this.round < WISH_FIRST ||
      (this.round - WISH_FIRST) % WISH_EVERY
    )
      return;
    const any = (xs: number[]) => xs[Math.floor(this.rng() * xs.length)],
      free = this.cities.flatMap((_, i) =>
        this.asks.some((a) => a.city === i) ? [] : [i],
      ),
      city = any(free.length ? free : this.cities.map((_, i) => i)),
      good = any(
        this.kinds.flatMap((_, g) =>
          g === this.cities[city].stuff ? [] : [g],
        ),
      );
    this.wish = { city, good, n: WISH_SIZE, until: this.round + WISH_EVERY };
    const text = `${WISH_SIZE} ${goodName(good).toLowerCase()}`;
    this.tell(
      "permintaan",
      `${this.cities[city].name} minta ${text}`,
      `Yang karavannya duluan sampai membawa semuanya dapat ${WISH_POINTS} poin dan ${WISH_COINS} koin. Berlaku ${WISH_EVERY} putaran.`,
    );
    ev.push(say(`Permintaan pasar: ${this.cities[city].name} butuh ${text}`));
  }

  // ---------- hama ----------

  /** Petak sebelah yang bisa didatangi hama: yang dijaga benteng aman */
  protected beside(tile: number) {
    return super.beside(tile).filter((c) => !this.guarded(c));
  }
  /** Hama mengincar petak pemain teratas. Tiap petak yang akan didatanginya ditandai satu putaran sebelumnya */
  protected quake(ev: GameEvent[]) {
    const l = this.land,
      x = this.hama;
    if (!l || !this.on("tikus")) return;
    if (x.next >= 0) {
      const safe = this.guarded(x.next);
      if (!safe) l.rat = x.next;
      x.left--;
      this.scatter();
      if (l.rat >= 0) this.gnaw(l.rat, ev);
    } else if (l.rat >= 0) {
      l.rat = -1;
      ev.push(say("Hama pergi, petaknya bisa panen lagi"));
    } else if (
      this.round >= HAMA_FIRST &&
      (this.round - HAMA_FIRST) % HAMA_EVERY === 0
    ) {
      x.next = this.prey(0);
      x.left = HAMA_STAY;
      if (x.next < 0) return;
      this.tell(
        "hama",
        "Hama mendekat",
        "Petak yang ditandai kedatangan hama putaran depan dan tidak panen. Kosongkan gudangmu, atau usir hamanya nanti.",
      );
      ev.push(
        say("Hama mendekat! Petak yang akan didatanginya sudah ditandai"),
      );
    }
  }
  /** Petak sebelah berikutnya ditandai, dihitung dari tempat hamanya sekarang */
  protected scatter() {
    const at = this.land!.rat,
      near = at >= 0 && this.hama.left > 0 ? this.beside(at) : [];
    this.hama.next = near.length
      ? near[Math.floor(this.rng() * near.length)]
      : -1;
  }
  /** Yang tinggal di petak hama dan menimbun lebih dari batas aman kehilangan 1 barang terbanyaknya */
  private gnaw(c: number, ev: GameEvent[]) {
    this.players.forEach((p, i) => {
      if (total(p.goods) <= this.handMax || !this.lives(i, c)) return;
      const g = p.goods.indexOf(Math.max(...p.goods));
      p.goods[g]--;
      ev.push(
        say(
          `Hama menggerogoti gudang {p}: hilang 1 ${goodName(g).toLowerCase()}`,
          p.id,
        ),
      );
    });
  }

  // ---------- perompak sewaan ----------

  /** Petak yang bisa ditutup p dengan perompak sewaan: semua yang tinggal di sana poinnya di atas p */
  private rentSpots(p: number) {
    if (
      this.stage < RENT_ACT ||
      this.kits[p].metals[EMAS] < RENT_GOLD ||
      this.rents.filter((x) => x.p === p).length >= RENT_MAX
    )
      return [];
    const live = (c: number) => [
        ...new Set(
          this.grid.cells[c].verts.flatMap((v) => {
            const t = this.towns.get(v);
            return t ? [t.p] : [];
          }),
        ),
      ],
      mine = this.open(p);
    const hits = this.players.map(
      (_, q) => this.rents.filter((x) => live(x.c).includes(q)).length,
    );
    return this.map.num.flatMap((n, c) => {
      if (
        !n ||
        this.map.good[c] < 0 ||
        c === this.pirate ||
        this.lanun.some((x) => x.c === c) ||
        this.dim(c) ||
        this.guarded(c) ||
        this.rents.some((x) => x.c === c) ||
        (this.calm.get(c) ?? 0) > this.round
      )
        return [];
      const at = live(c);
      return at.length &&
        at.every((q) => q !== p && this.open(q) > mine && hits[q] < RENT_HITS)
        ? [c]
        : [];
    });
  }
  private dismiss(gone: (x: Rent) => boolean) {
    const out = this.rents.filter(gone);
    for (const x of out) this.calm.set(x.c, this.round + RENT_GAP);
    this.rents = this.rents.filter((x) => !out.includes(x));
    return out;
  }
  /** Kapal Jaga: petakku yang tadinya ditutup perompak langsung memberi 1 hasilnya, dan perompak sewaan di petakku pergi */
  protected playCard(p: number, m: any) {
    const scope = m.card === "teropong",
      fog = [...this.fog];
    // Diperiksa sebelum kartunya terpakai
    if (scope && fog.length && this.usable(this.players[p], "teropong"))
      need(this.fog.has(m.tile), "Pilih petak berkabut");
    const ev = super.playCard(p, m);
    if (scope) {
      if (fog.length)
        this.uncover(p, scopeOf(this.map, fog, m.tile), ev, false);
      else {
        const me = this.players[p];
        me.coins = Math.min(this.purse, me.coins + CARD_REFUND);
        ev.push(
          say(
            `Kabutnya sudah habis, teropong {p} dijual ${CARD_REFUND} koin`,
            me.id,
          ),
        );
      }
      return ev;
    }
    const at = this.pirate,
      me = this.players[p];
    if (m.card !== "jaga") return ev;
    if (at >= 0 && this.map.good[at] >= 0 && this.lives(p, at)) {
      this.stock(p, this.map.good[at], 1);
      ev.push(
        {
          t: "yield",
          got: [{ p: me.id, good: this.map.good[at], n: 1, tile: at }],
          dry: [],
        },
        say(
          `{p} membebaskan petaknya, dapat 1 ${goodName(this.map.good[at]).toLowerCase()}`,
          me.id,
        ),
      );
    }
    if (this.dismiss((x) => this.lives(p, x.c)).length)
      ev.push(say("Perompak sewaan di petak {p} diusir", me.id));
    for (const x of this.lanun)
      if (x.c >= 0 && this.lives(p, x.c)) {
        x.c = -1;
        ev.push(say("Lanun di petak {p} diusir", me.id));
      }
    return ev;
  }

  // ---------- ternak dan ikan ----------

  /** Kawanan sapi baru: di petak padi atau domba yang belum ada bangunannya, tidak bersebelahan dengan kawanan lain */
  private graze() {
    const { cells } = this.grid,
      free = this.map.good.flatMap((g, c) =>
        (g === PADI || g === DOMBA) &&
        !this.herds.includes(c) &&
        cells[c].verts.every((v) => !this.towns.has(v)) &&
        cells[c].near.every((d) => !this.herds.includes(d))
          ? [c]
          : [],
      );
    if (free.length)
      this.herds.push(free[Math.floor(this.rng() * free.length)]);
  }
  /** Kawanan yang bisa dijinakkan p sekarang */
  private tameable(p: number) {
    return this.kits[p].cows < COWS_MAX
      ? this.herds.filter((c) => this.lives(p, c))
      : [];
  }
  /** Muatan karavan p: menurut babaknya, ditambah sapinya */
  private load(p: number) {
    return loadAt(this.stage) + this.kits[p].cows * COW_LOAD;
  }
  /** Di sini ikan jadi bahan makanan, bukan panen tambahan */
  protected feasts(_p: number): number[] {
    return [];
  }

  /** Isi satu kolam menurut jenisnya */
  protected shoal(f: Pond) {
    const { fish, coins } = fishAt(f);
    return coins ? { n: fish, more: { coins } } : { n: fish };
  }
  protected swarms(f: Pond) {
    return alive(f);
  }
  /** Koin dari ikannya dibayar, dan kolam yang kena jala berkurang isinya. Yang habis langsung menunjukkan tujuannya */
  protected fished(
    got: { p: string; tile: number; coins?: number }[],
    ev: GameEvent[],
  ) {
    const sea = this.ocean;
    if (!sea) return;
    for (const x of got)
      if (x.coins) {
        const me = this.players[this.at(x.p)];
        me.coins = Math.min(this.purse, me.coins + x.coins);
        ev.push(say(`{p} dapat ${x.coins} koin dari ikannya`, x.p));
      }
    for (const f of sea.fish.filter((f) => got.some((x) => x.tile === f.c))) {
      f.left = Math.max(0, (f.left ?? 1) - 1);
      if (f.left) continue;
      f.next = moveTo(this.rng, this.map, sea, f);
      if (!this.dim(f.c))
        ev.push(say(`Kolam ${fishAt(f).name} habis, putaran depan pindah`));
    }
  }
  private migrate(ev: GameEvent[]) {
    for (const f of this.ocean?.fish ?? []) {
      if (f.next === undefined) continue;
      const seen = !this.dim(f.next) || !this.dim(f.c);
      f.c = f.next;
      delete f.next;
      f.left = fishAt(f).stock;
      if (seen)
        ev.push(
          say(`Kolam ${fishAt(f).name} pindah tempat, isinya penuh lagi`),
        );
    }
  }

  // ---------- kapal ----------

  private stormAt(c: number) {
    return (
      !!this.ocean &&
      this.ocean.storm >= 0 &&
      stormy(this.map, this.ocean).includes(c)
    );
  }
  /** Laut di sebelah bangunan p, tempat kapalnya dilepas */
  private yards(p: number) {
    return this.ocean && !icy(this.map.size)
      ? this.map.island.flatMap((_, c) =>
          floats(this.map, c) && !this.dim(c) && this.lives(p, c) ? [c] : [],
        )
      : [];
  }
  private seas(p: number, most = Infinity) {
    const storm = this.weather === "badai" ? stormy(this.map, this.ocean!) : [];
    return chartSea(
      this.map,
      this.ocean!,
      this.kits[p].ship!.c,
      (c) => this.dim(c),
      (c) => storm.includes(c),
      most,
    );
  }
  /** Tujuan kapal p giliran ini. Petak berkabut di tepinya juga boleh: kabutnya terbuka */
  private sails(p: number) {
    const s = this.kits[p]?.ship;
    return !s || s.rest || this.sailed
      ? []
      : [...this.seas(p, sailOf(this.map.size)).far.keys()].filter(
          (c) => c !== s.c,
        );
  }
  /** Kolam di bawah kapal p yang bisa dijala sekarang */
  private catchable(p: number) {
    const s = this.kits[p]?.ship,
      sea = this.ocean;
    return s && !s.rest
      ? sea?.fish.find(
          (f) => f.c === s.c && alive(f) && !shut(this.map, sea, f.c),
        )
      : undefined;
  }
  /** Kapal yang masih di wilayah badai waktu badainya tiba terseret pulang */
  private strand(ev: GameEvent[]) {
    this.kits.forEach((k, p) => {
      if (!k.ship || !this.stormAt(k.ship.c)) return;
      const home = this.yards(p),
        safe = home.filter((c) => !this.stormAt(c));
      k.ship = {
        c: (safe.length ? safe : home.length ? home : [k.ship.c])[0],
        rest: Math.max(k.ship.rest, WRECK_REST),
      };
      ev.push(
        say(
          "Badai menyeret kapal {p} pulang, istirahat 1 giliran",
          this.players[p].id,
        ),
      );
    });
  }
  /** Kerja kapal untuk bot: harta dulu, lalu kabut dan kolam yang paling dekat */
  private helm(p: number): object | null {
    const s = this.kits[p].ship,
      me = this.players[p],
      sea = this.ocean;
    if (!s || s.rest || !sea) return null;
    const room = FISH_MAX - (me.fish ?? 0),
      pond = this.catchable(p),
      worth = (f: Pond) =>
        Math.min(room, fishAt(f).fish) * 4 + fishAt(f).coins * 2;
    if (pond && room && worth(pond) >= 4) return { t: "jala" };
    const can = this.sails(p);
    if (!can.length) return null;
    const { far, back } = this.seas(p),
      prize = new Map<number, number>();
    for (const c of this.fog) prize.set(c, 4);
    for (const c of sea.loot) if (!this.dim(c)) prize.set(c, 14);
    for (const f of sea.fish)
      if (!this.dim(f.c) && alive(f)) prize.set(f.c, worth(f));
    let goal = -1,
      best = 0;
    for (const [c, n] of prize) {
      const d = far.get(c);
      if (d === undefined || c === s.c || (this.stormAt(c) && !this.dim(c)))
        continue;
      const x = n / Math.ceil(d / sailOf(this.map.size));
      if (x > best) {
        best = x;
        goal = c;
      }
    }
    while (goal >= 0 && !can.includes(goal)) goal = back.get(goal) ?? -1;
    return goal >= 0 ? { t: "layar", tile: goal } : null;
  }

  // ---------- armada dan misi ----------

  /** Sejauh mana p di tiap misi */
  private feat(p: number, id: Mission): number {
    const k = this.kits[p],
      me = this.players[p];
    if (id === "peta") return k.charted;
    if (id === "harta") return me.loot ?? 0;
    if (id === "ikan") return k.kinds.length;
    if (id === "kota") return k.ports.length;
    if (id === "logam") return k.dug.length;
    if (id === "pulau") return me.isles.size;
    return new Set(
      [...this.towns]
        .flatMap(([v, t]) =>
          t.p === p
            ? this.grid.verts[v].cells.map((c) => this.map.terrain?.[c] ?? 0)
            : [],
        )
        .filter(Boolean),
    ).size;
  }
  /** Misi yang baru selesai langsung dibayar. Kalau bersamaan, mulai dari yang sedang jalan */
  private claim(ev: GameEvent[]) {
    if (this.setup) return;
    for (const [p, mine] of this.secrets.entries())
      for (const s of mine) {
        if (s.done || this.deed(p, s.id) - s.from < SECRETS[s.id].goal)
          continue;
        s.done = true;
        ev.push(
          say(
            `{p} menyelesaikan misi rahasia ${SECRETS[s.id].name}, ${SECRET_POINTS} poin`,
            this.players[p].id,
          ),
        );
      }
    for (const q of this.quests)
      for (
        let i = 0;
        i < this.players.length && q.by.length < MISSION_POINTS.length;
        i++
      ) {
        const p = (this.cur + i) % this.players.length;
        if (q.by.includes(p) || this.feat(p, q.id) < MISSIONS[q.id].goal)
          continue;
        const n = MISSION_POINTS[q.by.push(p) - 1];
        this.kits[p].deeds += n;
        ev.push(
          say(
            `{p} menyelesaikan misi ${MISSIONS[q.id].name}, ${n} poin`,
            this.players[p].id,
          ),
        );
      }
  }
  /** Pertahanan p: yang disetor ditambah bentengnya */
  private guardOf(p: number) {
    return (this.fleet?.given[p] ?? 0) + this.jobs(p, "benteng").length;
  }
  /** Awal putaran: armada terlihat, mendekat, atau tiba */
  private invade(ev: GameEvent[]) {
    const f = this.fleet,
      all = this.players.map((_, p) => p);
    if (f) {
      if (this.round >= f.at) this.repel(f, ev);
      return;
    }
    if (this.stage < FLEET_ACT || this.round < this.fleetAt || !this.ocean)
      return;
    const share = all.map((p) => {
      const top = [...this.towns.values()].filter(
        (t) => t.p === p && t.top,
      ).length;
      return shareOf(this.count(p, true) - top, top);
    });
    this.fleet = {
      at: this.round + FLEET_LEAD,
      share,
      given: all.map(() => 0),
      path: fleetPath(
        this.rng,
        this.map,
        (c) => !this.dim(c),
        (c) => all.some((p) => this.lives(p, c)),
        FLEET_LEAD + 1,
      ),
    };
    this.tell(
      "armada",
      `${FLEET} terlihat`,
      `Tiba ${FLEET_LEAD} putaran lagi dengan kekuatan ${total(wrap(share))}. Semua bersama-sama menyetor batu atau logam untuk pertahanan. Kalau kurang, yang paling kurang dari bagiannya kehilangan satu bandar.`,
    );
    ev.push(
      say(
        `${FLEET} terlihat di laut! Tiba ${FLEET_LEAD} putaran lagi, kekuatannya ${total(wrap(share))}`,
      ),
    );
  }
  private repel(f: Fleet, ev: GameEvent[]) {
    const all = this.players.map((_, p) => p),
      guard = all.map((p) => this.guardOf(p)),
      over = all.map((p) => guard[p] - f.share[p]),
      sum = guard.reduce((a, n) => a + n, 0),
      need = total(wrap(f.share));
    this.fleet = null;
    this.fleetAt =
      this.round + (this.map.size === "bajak" ? BAJAK_GAP : FLEET_GAP);
    if (sum >= need) {
      const best = Math.max(...over),
        top = all.filter((p) => over[p] === best),
        n = top.length > 1 ? HERO_TIE : HERO_POINTS;
      ev.push(say(`${FLEET} dipukul mundur, pertahanan ${sum} lawan ${need}`));
      for (const p of all)
        if (over[p] >= 0)
          this.players[p].coins = Math.min(
            this.purse,
            this.players[p].coins + SHARE_COINS,
          );
      for (const p of top) {
        this.kits[p].valor += n;
        ev.push(say(`{p} jadi Pembela Pantai, ${n} poin`, this.players[p].id));
      }
      this.tell(
        "armada",
        `${FLEET} dipukul mundur`,
        `Pertahanan ${sum} lawan ${need}. Semua yang memenuhi bagiannya dapat ${SHARE_COINS} koin.`,
      );
      return;
    }
    // Yang paling kurang dari bagiannya; kalau seri, yang poinnya paling tinggi
    const worst = Math.min(...over),
      p = all
        .filter((q) => over[q] === worst)
        .sort((a, b) => this.open(b) - this.open(a))[0],
      me = this.players[p];
    const weak = [...this.towns]
      .filter(([, t]) => t.p === p && t.big && !t.top)
      .sort(([a], [b]) => this.yieldAt(a) - this.yieldAt(b))[0];
    ev.push(say(`${FLEET} menembus pantai, pertahanan ${sum} lawan ${need}`));
    if (weak) {
      weak[1].big = false;
      ev.push(
        say(
          "Satu bandar {p} dihancurkan armada dan kembali jadi kampung",
          me.id,
        ),
      );
    } else {
      let n = 0;
      for (; n < RANSACK && total(me.goods); n++)
        me.goods[me.goods.indexOf(Math.max(...me.goods))]--;
      ev.push(say(`Armada menjarah ${n} barang {p}`, me.id));
    }
    this.tell(
      "armada",
      `${FLEET} menembus pantai`,
      `Pertahanan cuma ${sum}, padahal butuh ${need}. Yang paling kurang dari bagiannya menanggung akibatnya.`,
    );
    this.lagMs += 900;
  }
  /** Setoran bot: sampai bagiannya terpenuhi. Mendekati hari tiba, barang bangunan pun dipakai */
  private rally(p: number): object | null {
    const f = this.fleet,
      me = this.players[p],
      k = this.kits[p];
    if (
      !f ||
      this.guardOf(p) >= f.share[p] ||
      this.players.reduce((a, _, q) => a + this.guardOf(q), 0) >=
        total(wrap(f.share))
    )
      return null;
    const late = f.at - this.round <= 2,
      have = (i: number) =>
        i < ORE
          ? me.goods[i] - (late ? 0 : 2)
          : k.metals[i - ORE] - (late ? 0 : 1);
    const item = [ORE + 1, BATU, ORE, ORE + 2, ORE + 3].find(
      (i) => have(i) > 0,
    );
    return item === undefined ? null : { t: "bela", item };
  }

  // ---------- kartu ----------

  private get cardAdd() {
    return cardLevy(this.dearer);
  }
  private inHand(p: number) {
    return this.players[p].cards.filter((c) => c.id !== "pusaka").length;
  }
  /** Kartu gratis waktu tangannya penuh jadi koin */
  protected pocket(p: Player, ev: GameEvent[]) {
    if (this.inHand(this.players.indexOf(p)) < CARD_HOLD)
      return super.pocket(p, ev);
    p.coins = Math.min(this.purse, p.coins + CARD_REFUND);
    ev.push(
      say(
        `{p} sudah memegang ${CARD_HOLD} kartu, jadi dapat ${CARD_REFUND} koin`,
        p.id,
      ),
    );
  }
  private get bazaar() {
    return this.round > 0 && this.round % BAZAAR_EVERY === 0;
  }
  /** Barang yang mudah dibuat lebih sering diminta, dan separuh pesanan minta barang kembar. Selalu ada satu yang cuma minta 1 barang. `old` = pesanan yang digantikan */
  private newAsk(old?: { wares: number[] }) {
    const any = () => {
        const x = this.rng();
        return x < 0.24
          ? 0
          : x < 0.44
            ? 1
            : x < 0.58
              ? 2
              : x < 0.68
                ? 3
                : x < 0.84
                  ? 4
                  : 5;
      },
      a = any(),
      pair = this.asks.some((x) => x !== old && x.wares.length === 1),
      wares = pair ? [a, this.rng() < 0.5 ? a : any()].sort() : [a];
    const taken = this.asks.map((x) => x.city),
      free = this.cities.flatMap((_, i) => (taken.includes(i) ? [] : [i]));
    return { city: free[Math.floor(this.rng() * free.length)] ?? 0, wares };
  }

  /** Cuaca yang sedang berlaku; badai yang baru diumumkan belum dihitung */
  private get weather() {
    return this.sky && this.round >= this.sky.at ? this.sky.kind : null;
  }
  /** Jembatan tanpa besi yang akan kena badai putaran depan */
  private battered(now = false) {
    return this.sky?.kind !== "badai" || (this.weather && !now)
      ? []
      : this.sky.edges.filter((e) => this.routes.has(e) && !this.iron.has(e));
  }
  /** Jembatan tanpa besi di wilayah badai yang jadi sasaran, paling banyak WRECKS tiap pemain. Dipilih waktu badainya diumumkan */
  private doomed() {
    const storm = this.ocean ? stormy(this.map, this.ocean) : [],
      hit = this.players.map(() => 0);
    return shuffle([...this.routes.keys()], this.rng).filter(
      (e) =>
        !this.iron.has(e) &&
        this.bridge(e) &&
        this.grid.edges[e].cells.some((c) => storm.includes(c)) &&
        hit[this.routes.get(e)!]++ < WRECKS,
    );
  }
  /** Petak yang diberkahi hujan: undian murni dari seluruh peta, jadi yang petaknya banyak tidak diutamakan. Petak berkabut ikut diundi apa pun isinya, laut juga, supaya tandanya tidak membocorkan daratan */
  private blessed() {
    const all = this.map.num.flatMap((_, c) =>
      this.dim(c) || (this.shaky(c) && c !== this.pirate) ? [c] : [],
    );
    return shuffle(all, this.rng)
      .slice(0, Math.round(all.length * BLESS))
      .sort((a, b) => a - b);
  }
  /** Petak yang akan kena cuaca. Badai: kira-kira bagian yang sama dari panen tiap pemain, supaya tidak ada yang sial sendirian. Petak di sebelah benteng kebal */
  private omen(kind: Langit) {
    if (kind === "hujan") return this.blessed();
    const share = BLIGHT,
      weigh = this.weights(),
      walls = new Set(
        this.players.flatMap((_, p) =>
          this.jobs(p, "benteng").flatMap((v) => this.grid.verts[v].cells),
        ),
      ),
      out = new Set<number>();
    for (const w of weigh) {
      const worth = (c: number) => chance(this.map.num[c]) * w[c],
        all = w.flatMap((n, c) =>
          n && this.shaky(c) && c !== this.pirate ? [c] : [],
        ),
        goal = all.reduce((a, c) => a + worth(c), 0) * share;
      let sum = all.reduce((a, c) => a + (out.has(c) ? worth(c) : 0), 0);
      for (const c of shuffle(
        all.filter((c) => !out.has(c) && !walls.has(c)),
        this.rng,
      ))
        if (sum + worth(c) / 2 <= goal) {
          out.add(c);
          sum += worth(c);
        }
    }
    return [...out].sort((a, b) => a - b);
  }
  /** Badai tiba: jembatan tanpa besi di dalamnya hancur, tapi tidak lebih dari WRECKS tiap pemain */
  private surf(ev: GameEvent[]) {
    const gone = this.battered(true);
    for (const e of gone) {
      const p = this.routes.get(e)!;
      this.routes.delete(e);
      ev.push(say("Badai menghancurkan satu jembatan {p}", this.players[p].id));
      this.lagMs += 700;
    }
    if (gone.length) this.crown(ev);
  }
  /** Awal putaran: cuaca reda, badai tiba, atau cuaca baru datang. Tidak pernah bersamaan dengan angka yang bertukar, dan badai menghindari kenaikan harga */
  private heavens(ev: GameEvent[]) {
    const x = this.sky,
      sea = this.ocean;
    if (x) {
      if (this.round < x.at + lastOf(x.kind)) return;
      this.sky = null;
      this.lastSky = x.kind;
      if (sea) sea.storm = -1;
      this.skyAt =
        this.round +
        (x.kind === "badai"
          ? SKY_GAP[0]
          : SKY_GAP[Math.floor(this.rng() * SKY_GAP.length)]);
      ev.push(say(`${TITLES[x.kind]} reda`));
      return;
    }
    if (this.round < this.skyAt || this.shift) return;
    const dear =
      this.inflates &&
      (nextInflation(this.round, this.rises)?.from ?? Infinity) <=
        this.round + SKY_LAST;
    if (
      sea &&
      this.stage >= STORM_ACT &&
      this.lastSky !== "badai" &&
      !dear &&
      this.rng() < STORM_ODDS
    ) {
      // Pusatnya di laut yang ada jembatannya, kalau ada
      const { edges } = this.grid,
        mid = openSea(this.map),
        near = mid.filter((c) =>
          [...this.routes.keys()].some(
            (e) => seaEdge(this.map, e) && edges[e].cells.includes(c),
          ),
        ),
        from = near.length ? near : mid;
      if (from.length) {
        sea.storm = from[Math.floor(this.rng() * from.length)];
        this.sky = {
          kind: "badai",
          at: this.round + 1,
          tiles: this.omen("badai"),
          edges: this.doomed(),
        };
        this.tell(
          "badai",
          TITLES.badai,
          `Badai datang putaran depan. Jembatan yang ditandai hancur kalau tidak diperkuat besi, dan petak yang ditandai tidak panen selama ${SKY_LAST} putaran.`,
        );
        ev.push(
          say(
            `${TITLES.badai} bangkit! Yang akan kena sudah ditandai di papan`,
          ),
        );
        return;
      }
    }
    if (
      this.on("kabut") &&
      this.fog.size >= CLEAR_MIN &&
      this.lastSky !== "cerah" &&
      this.rng() < CLEAR_ODDS
    ) {
      this.sky = { kind: "cerah", at: this.round + 1, tiles: [], edges: [] };
      this.tell(
        "cerah",
        TITLES.cerah,
        "Putaran depan kabutnya menipis untuk semua orang, 1 putaran saja. Jenis petak di baliknya terlihat samar, angkanya tetap rahasia. Siapkan rencanamu.",
      );
      ev.push(
        say(
          `${TITLES.cerah} akan terbuka! Putaran depan kabutnya menipis untuk semua orang`,
        ),
      );
      return;
    }
    this.sky = {
      kind: "hujan",
      at: this.round + 1,
      tiles: this.omen("hujan"),
      edges: [],
    };
    this.tell(
      "berkah",
      TITLES.hujan,
      `Hujan turun putaran depan. Selama ${SKY_LAST} putaran, petak yang ditandai panen dua kali lipat untuk semua yang tinggal di sana. Tempatnya diundi dari seluruh peta, di balik kabut juga.`,
    );
    ev.push(
      say(
        `${TITLES.hujan} akan turun! Petak yang panennya dua kali lipat sudah ditandai`,
      ),
    );
  }
  private bracing(p: number) {
    return [...this.routes].flatMap(([e, q]) =>
      q === p && !this.iron.has(e) && this.bridge(e) ? [e] : [],
    );
  }

  /** Kabar besar: muncul di tengah papan, dan bisa dibaca lagi di daftar kabar */
  private tell(
    kind: NewsKind,
    title: string,
    about: string,
    prices?: [number, number],
    season?: SeasonId,
  ) {
    this.news = [
      ...this.news,
      {
        n: ++this.told,
        round: this.round,
        kind,
        title,
        about,
        ...(prices ? { prices } : {}),
        ...(season ? { season } : {}),
      },
    ].slice(-NEWS_KEPT);
  }
  /** Musim berganti di awal putaran */
  private nextSeason(ev: GameEvent[]) {
    const x = this.musim;
    if (!x || x.left !== YEAR_PART) return;
    const { name, up, down, land, perk, note } = MUSIM[x.id],
      list = (gs: number[]) =>
        gs.map((g) => goodName(g).toLowerCase()).join(" dan ");
    this.tell(
      "musim",
      `Musim ${name}`,
      `Kampung panen 2 ${list(up)}, sebanyak bandar. Bandar cuma panen 1 ${list(down)}.${note ? ` ${note}` : ""} ${land}: ${perk}`,
      undefined,
      x.id,
    );
    ev.push(
      say(
        `Musim ${name.toLowerCase()} tiba! Panen ${list(up)} naik, ${list(down)} turun`,
      ),
    );
  }
  /** Babak baru dimulai di awal putaran, dan semua istirahat dulu */
  private nextAct(ev: GameEvent[]) {
    const lead = this.players
        .map((_, p) => p)
        .sort((a, b) => this.open(b) - this.open(a))[0],
      act = actAt(this.open(lead), this.goal);
    if (act <= this.stage) return;
    this.stage = act;
    const { name } = ACTS[act - 1];
    let opens = opensAt(act - 1, !!this.ocean);
    if (act === ACTS.length && this.market && !this.risen.length)
      opens = [opens, this.raise()].join(" ");
    this.waits = this.players.map((p) => p.id);
    this.tell("babak", `Babak ${act}: ${name}`, opens);
    ev.push(
      say(
        `Babak ${act}, ${name}! {p} memimpin dengan ${this.open(lead)} poin. ${opens}`,
        this.players[lead].id,
      ),
    );
  }
  /** Babak 3 mode beta: pulau baru naik dari laut, dan tiap pemain dapat misi rahasia. Kembalinya kalimat pengumumannya */
  private raise() {
    const o = this.ocean;
    const map = this.map,
      blocked = new Set([
        ...(o?.fish.map((x) => x.c) ?? []),
        ...(o?.loot ?? []),
        ...(o?.flow ?? []),
        ...this.kits.flatMap((k) => (k.ship ? [k.ship.c] : [])),
        ...this.lanun.flatMap((x) => [x.c, x.next]),
        ...(this.fleet?.path ?? []),
        this.pirate,
      ]);
    const homes = this.players.map((_, p) =>
      [...this.towns].flatMap(([v, t]) =>
        t.p === p ? this.grid.verts[v].cells : [],
      ),
    );
    const isles = raiseIsles(
      this.rng,
      map,
      blocked,
      homes,
      this.players.length > 4 ? RISE.large : RISE.small,
    );
    const island = [...map.island],
      good = [...map.good],
      num = [...map.num],
      terrain = map.terrain && [...map.terrain],
      first = Math.max(...island) + 1;
    isles.forEach((cells, i) => {
      const got = crops(this.rng, cells.length);
      cells.forEach((c, k) => {
        island[c] = first + i;
        good[c] = got[k].good;
        num[c] = got[k].num;
        this.origin[c] = got[k].num;
        if (terrain?.length) terrain[c] = PLAIN;
        // Pulaunya kelihatan oleh semua, berikut laut di sekelilingnya
        this.fog.delete(c);
        for (const d of this.grid.cells[c].near) this.fog.delete(d);
      });
    });
    this.map = { ...map, island, good, num, ...(terrain && { terrain }) };
    this.risen = isles.map((_, i) => first + i);
    this.secrets = this.players.map((_, p) =>
      drawSecrets(this.rng)
        // Tanpa pulau baru, misi soal pulau tidak bisa dikerjakan
        .filter((id) => isles.length > 1 || !["koloni", "rantau"].includes(id))
        .map((id) => ({ id, from: this.deed(p, id), done: false })),
    );
    return `${isles.length} pulau baru muncul dari laut, dan tiap pemain dapat misi rahasia bernilai ${SECRET_POINTS} poin.`;
  }
  /** Hitungan p untuk satu misi rahasia */
  private deed(p: number, id: Secret) {
    const mine = () =>
      [...this.towns].flatMap(([v, t]) => {
        const isle = islandAt(this.map, v);
        return t.p === p && this.risen.includes(isle) ? [isle] : [];
      });
    switch (id) {
      case "koloni":
        return mine().length;
      case "rantau":
        return new Set(mine()).size;
      case "karavan":
        return this.kits[p].trips;
      case "bandar":
        return this.count(p, true);
      case "jalur":
        return this.routeCount(p);
    }
  }
  get actors() {
    return this.phase === "rest" && !this.winner
      ? [...this.waits]
      : super.actors;
  }
  /** Istirahat antar babak: tidak ada batas waktu, semua pemain harus menekan lanjut */
  get rests() {
    return this.phase === "rest" && !this.winner;
  }
  /** Host melanjutkan tanpa menunggu yang belum siap */
  wake(): GameEvent[] {
    need(this.rests, "Sedang tidak istirahat");
    this.lagMs = 0;
    this.waits = [];
    this.enter("roll");
    return [];
  }
  private resume(id: string, m: any): GameEvent[] {
    need(
      m?.t === "lanjut" && this.waits.includes(id),
      "Sedang istirahat, tunggu yang lain siap",
    );
    this.lagMs = 0;
    this.waits = this.waits.filter((x) => x !== id);
    if (!this.waits.length) this.enter("roll");
    return [];
  }
  protected dawn(ev: GameEvent[]) {
    if (this.sky?.kind === "badai" && this.round === this.sky.at) {
      this.surf(ev);
      this.strand(ev);
    }
    this.migrate(ev);
    if (this.round > 1) {
      this.rampage(ev);
      this.ambush(ev);
    }
    super.dawn(ev);
    const up =
      this.scheduled && this.rises.some((x) => x.add && x.from === this.round);
    if (up)
      ev.push(
        say(
          `Harga naik! Mulai putaran ini tiap bangunan minta ${this.dearer} barang tambahan`,
        ),
      );
    const soon = this.scheduled ? nextInflation(this.round, this.rises) : null;
    if (up)
      this.tell(
        "inflasi",
        `Harga naik jadi +${this.dearer}`,
        `Kampung, bandar, keraton, dan benteng minta ${this.dearer} barang tambahan.${soon ? ` Naik lagi di putaran ${soon.from}.` : ""}`,
        [inflationAt(this.round - 1, this.rises), this.dearer],
      );
    else if (soon?.from === this.round + 1)
      this.tell(
        "inflasi",
        "Putaran depan harga naik",
        `Tiap bangunan jadi +${soon.add} barang. Kalau bisa, bangun sekarang.`,
        [this.dearer, soon.add],
      );
    this.nextSeason(ev);
    this.reprice(ev);
    this.nextAct(ev);
    this.stir(ev);
    this.heavens(ev);
    this.invade(ev);
    this.prowl(ev);
    if (this.round === 1 && this.wild)
      this.kits.forEach((k, p) => {
        k.hero = {
          at: this.home(p).at(-1)!,
          hp: HERO_HP,
          xp: 0,
          weapon: 0,
          armor: 0,
          potion: 0,
          out: false,
        };
      });
    while (this.asks.length < ORDERS_OPEN) this.asks.push(this.newAsk());
    // Pesanan yang lama tidak dipenuhi diganti, satu tiap bazaar
    if (this.bazaar) {
      this.asks.shift();
      this.asks.push(this.newAsk());
    }
    if (this.bazaar)
      this.tell(
        "bazaar",
        `Bazaar di ${this.cities[this.fairAt].name}`,
        "Karavan yang sampai putaran ini dapat dua kali lipat untuk perhiasan, satu setengah kali untuk barang jadi lain.",
      );
    if (this.bazaar)
      ev.push(
        say(
          `Bazaar dibuka di ${this.cities[this.fairAt].name}! Perhiasan laku dua kali lipat, barang jadi lain satu setengah`,
        ),
      );
    this.travel(ev);
    this.crave(ev);
    // Kota bazaar berikutnya sudah diketahui jauh hari, supaya karavannya bisa diatur
    if (this.bazaar || this.round === 1) {
      this.fairAt =
        (this.fairAt + 1 + Math.floor(this.rng() * (this.cities.length - 1))) %
        this.cities.length;
      ev.push(
        say(
          `Bazaar berikutnya di ${this.cities[this.fairAt].name}, putaran ${(Math.floor(this.round / BAZAAR_EVERY) + 1) * BAZAAR_EVERY}`,
        ),
      );
    }
    const news = drift(this.rng, this.cities);
    if (news)
      ev.push(
        say(
          `${news.city.name} sedang mencari ${goodName(news.item < ORE ? news.item : WARE + news.item - ORE).toLowerCase()}, harganya naik`,
        ),
      );
    for (const m of [...this.mines])
      if (m.closed >= 0 && this.round - m.closed >= CLOSED_ROUNDS)
        this.collapse(m, ev);
    this.reopen(ev);
    while (this.strays.length && this.strays[0] <= this.round) {
      this.strays.shift();
      this.graze();
      const c = this.herds.at(-1);
      if (c !== undefined && !this.dim(c))
        ev.push(
          say(
            `Kawanan sapi terlihat di ${goodName(this.map.good[c]).toLowerCase()} ${this.map.num[c]}`,
          ),
        );
    }
    this.crawl();
    for (const m of this.monsters) this.aim(m);
    if (this.round < SPAWN_FIRST) return;
    if (!this.dragon && this.round >= DRAGON_ROUND && this.spawn("naga", ev))
      this.dragon = true;
    if ((this.round - SPAWN_FIRST) % SPAWN_EVERY) return;
    const most = Math.min(LAIRS, Math.max(3, this.players.length));
    if (this.monsters.filter((m) => m.kind !== "naga").length < most)
      this.spawn(
        this.round >= BRUTE_ROUND && this.rng() < 0.5 ? "gendruwo" : "babi",
        ev,
      );
  }

  protected endTurn(ev: GameEvent[]) {
    const p = this.cur;
    // Benteng memanah yang ada di sebelahnya, di akhir giliran pemiliknya
    for (const m of [...this.monsters])
      if (
        this.jobs(p, "benteng").some((v) =>
          this.grid.verts[v].cells.some((c) => this.near(c, m.at)),
        )
      ) {
        ev.push(
          say(`Benteng {p} memanah ${BEASTS[m.kind].name}`, this.players[p].id),
        );
        this.hurt(m, 1, p, ev);
      }
    const h = this.kits[p].hero;
    this.walked = false;
    this.fought = false;
    this.busy = 0;
    this.bought = 0;
    this.sailed = false;
    const ship = this.kits[p].ship;
    if (ship?.rest) ship.rest--;
    const out = super.endTurn(ev);
    for (const x of this.rents) if (x.p === this.cur) x.left--;
    if (this.dismiss((x) => x.left <= 0).length)
      out.push(say("Masa sewa perompak {p} habis", this.players[this.cur].id));
    if (this.waits.length && !this.winner) this.enter("rest");
    const next = this.kits[this.cur].hero;
    // Cuma pulih di rumah sendiri, 1 tiap giliran; di luar itu butuh ramuan
    if (next && !next.out && this.home(this.cur).includes(next.at))
      next.hp = Math.min(this.maxHp(next), next.hp + 1);
    return out;
  }

  // ---------- perintah ----------

  private pays(p: number, cost: Goods, metal: Metals) {
    return covers(this.players[p].goods, cost) && this.stocked(p, metal);
  }
  private charge(p: number, cost: Goods, metal: Metals, what: string, add = 0) {
    need(this.pays(p, cost, metal), `Kurang bahan untuk ${what.toLowerCase()}`);
    const more = this.bill(p, cost, metal, add);
    this.pay(this.players[p], wrap(cost.map((n, i) => n + more[i])));
    metal.forEach((n, i) => {
      const k = n + more[ORE + i];
      if (k) this.mine(p, i, -k);
    });
  }
  protected buy(p: Player, what: Build, price = this.cost(what)) {
    const i = this.players.indexOf(p);
    if (what === "jalur") return super.buy(p, what, price);
    if (what === "kartu")
      return this.charge(i, price, NONE, "kartu kabar", this.cardAdd);
    if (what === "keraton")
      need(
        this.stocked(i, JAGAT_KERATON.metal),
        "Keraton butuh 1 besi dan 1 emas",
      );
    this.charge(
      i,
      price,
      what === "keraton" ? JAGAT_KERATON.metal : NONE,
      what,
      this.surcharge(i),
    );
  }
  /** Ronde lama: harganya naik menurut jadwal putaran */
  private get scheduled() {
    return this.inflates && !this.market;
  }
  /** Tambahan harga bangunan putaran ini, sama untuk semua */
  private get dearer() {
    if (this.market) return this.market.add;
    return this.scheduled ? inflationAt(this.round, this.rises) : 0;
  }
  /** Geseran harga untuk p: positif kalau panennya (di ronde lama: bangunannya) jauh di atas rata-rata, negatif kalau jauh di bawah */
  private tilt(p: number) {
    if (this.market) {
      const n = p < 0 ? 0 : fairness(this.market.wealth[p]);
      return n < 0 ? Math.round(n * this.market.help[p]) || 0 : n;
    }
    if (p < 0 || !this.inflates || !this.evens) return 0;
    const homes = this.players.map(() => 0);
    for (const t of this.towns.values()) homes[t.p]++;
    return evenOut(homes, p, evenMax(this.map.size));
  }
  /** Tambahan barang bebas yang dibayar p; harga pasar sudah masuk ke bahannya */
  private surcharge(p: number) {
    return this.market ? 0 : Math.max(0, this.dearer + this.tilt(p));
  }
  /** Harga pasar di layar p */
  private stall(p: number): JagatView["pasar"] {
    const m = this.market!,
      metal = JAGAT_KERATON.metal,
      fort = this.jobCost(p, "benteng"),
      sums = this.yields().map((x) => total(x as Goods));
    return {
      harga: {
        kampung: this.priced(p, JAGAT_COST.kampung),
        bandar: this.priced(p, JAGAT_COST.bandar),
        keraton: [...this.priced(p, JAGAT_KERATON.cost), ...metal],
        benteng: [...fort.cost, ...fort.metal],
      },
      koin: GOODS.map((_, g) => this.price(g)),
      geser: shiftOf(m.even),
      add: m.add,
      tilt: this.tilt(p),
      panen: m.wealth[p],
      bantuan: this.aided(p),
      bagian: Math.round(m.help[p] * 100),
      next: MARKET.every - (Math.max(0, this.round - 1) % MARKET.every),
      lumbung: m.barn && {
        isi: m.barn,
        tarif: Math.round(m.tithe * 100),
        sedekah: this.offering(p, sums, total(sums as Goods) / sums.length),
        festival: BARN.feast - (Math.max(0, this.round - 1) % BARN.feast),
      },
      catatan: m.log,
    };
  }
  private stash(p: number) {
    return [...this.players[p].goods, ...this.kits[p].metals];
  }
  private canPay(
    p: number,
    cost: Goods,
    metal: Metals,
    add = this.surcharge(p),
  ) {
    return affords(this.stash(p), [...cost, ...metal], add);
  }
  protected affords(p: number, what: Build) {
    return what === "jalur"
      ? super.affords(p, what)
      : what === "kartu"
        ? !this.cardStop(p) &&
          affords(this.stash(p), [...this.cost(what), ...NONE], this.cardAdd)
        : this.canPay(
            p,
            this.cost(what),
            what === "keraton" ? JAGAT_KERATON.metal : NONE,
          );
  }
  /** Kenapa p tidak boleh membeli kartu lagi sekarang */
  private cardStop(p: number) {
    return this.bought >= CARD_BUYS
      ? {
          short: "Sudah beli giliran ini",
          note: "Kartu kabar cuma bisa dibeli sekali tiap giliran",
        }
      : this.inHand(p) >= CARD_HOLD
        ? {
            short: `Sudah pegang ${CARD_HOLD}`,
            note: `Kartu di tangan paling banyak ${CARD_HOLD}, Pusaka tidak dihitung. Pakai satu dulu`,
          }
        : null;
  }
  /** Alasan sebuah bangunan belum bisa dibuat: syarat tempatnya dulu, lalu bahannya */
  private why(p: number): JagatView["why"] {
    const mine = [...this.towns.values()].filter((t) => t.p === p),
      { stock } = this.size,
      plain = (short: string, note = short) => ({ short, note });
    const lack = (
      cost: Goods,
      metal: Metals = NONE,
      add = this.surcharge(p),
    ) => {
      const have = this.stash(p),
        all = [...cost, ...metal],
        short = all.flatMap((n, i) =>
          n > have[i] ? [`${n - have[i]} ${goodName(i).toLowerCase()}`] : [],
        );
      if (short.length) return plain(`Kurang ${short.join(", ")}`);
      const more = add - have.reduce((a, n, i) => a + n - all[i], 0);
      return more > 0
        ? plain(
            `Kurang ${more} barang tambahan`,
            `Harga bangunan sedang naik: butuh ${add} barang tambahan apa saja, kamu kurang ${more}`,
          )
        : null;
    };
    const near = this.mines.filter((m) => m.closed < 0 && this.lives(p, m.c));
    const job = (id: Job) => {
      const { name, max } = JOBS[id],
        level = id === "bengkel" ? this.level(p) : 0,
        { cost, metal, add } = this.jobCost(p, id, level);
      if (level)
        return level < SMITHY.length
          ? lack(cost, metal, 0)
          : plain(
              "Sudah level paling atas",
              `Bengkelmu sudah level ${level}, paling atas`,
            );
      return this.jobs(p, id).length >= max
        ? plain(
            `Sudah mentok ${max}`,
            `${name} paling banyak ${max} tiap pemain`,
          )
        : !this.jobSpots(p, id).length
          ? plain(
              "Tidak ada kampung biasa",
              `${name} dibangun di atas kampung biasa. Bangun kampung baru dulu`,
            )
          : lack(cost, metal, add);
    };
    return {
      kapal: this.kits[p].ship
        ? plain("Sudah punya", "Kapalmu cuma satu")
        : !this.yards(p).length
          ? plain(
              "Belum ada bangunan di pantai",
              "Kapal dilepas di laut sebelah bangunanmu. Bangun kampung di pantai dulu",
            )
          : lack(SHIP, NONE, 0),
      bengkel: job("bengkel"),
      benteng: job("benteng"),
      kampung:
        this.count(p, false) >= stock.kampung
          ? plain(
              `Sudah mentok ${stock.kampung}`,
              `Kampung paling banyak ${stock.kampung} sekaligus. Naikkan satu jadi bandar dulu`,
            )
          : !this.townSpots(p).length
            ? plain(
                "Belum ada titik",
                "Belum ada titik kosong di jalurmu. Panjangkan jalurnya dulu, jarak antar kampung minimal 2 jalur",
              )
            : lack(this.cost("kampung")),
      bandar:
        this.count(p, true) >= stock.bandar
          ? plain(
              `Sudah mentok ${stock.bandar}`,
              `Bandar paling banyak ${stock.bandar}, termasuk yang sudah jadi keraton`,
            )
          : !this.bigSpots(p).length
            ? mine.some((t) => t.job)
              ? plain(
                  "Tidak ada kampung biasa",
                  "Kampungmu yang tersisa sudah jadi bengkel atau benteng, dan itu permanen. Bangun kampung baru dulu, lalu naikkan jadi bandar",
                )
              : plain(
                  "Belum ada kampung",
                  "Bandar dibangun di atas kampung. Bangun kampung baru dulu",
                )
            : lack(this.cost("bandar")),
      keraton:
        mine.filter((t) => t.top).length >= this.palaces
          ? plain(
              `Sudah mentok ${this.palaces}`,
              `Keraton paling banyak ${this.palaces} tiap pemain`,
            )
          : !mine.some((t) => t.big && !t.top)
            ? plain(
                "Butuh bandar dulu",
                "Keraton dibangun di atas bandar. Naikkan satu kampung biasa jadi bandar dulu",
              )
            : lack(this.cost("keraton"), JAGAT_KERATON.metal),
      kartu: !this.deck.length
        ? plain("Kartunya habis")
        : (this.cardStop(p) ?? lack(this.cost("kartu"), NONE, this.cardAdd)),
      galian: !near.length
        ? plain(
            "Belum di sebelah tambang",
            "Galian dibuka di tambang yang menempel ke bangunanmu. Bangun kampung di sebelah tambang dulu",
          )
        : !this.digSpots(p).length
          ? plain(
              "Tambangmu sudah dibuka",
              "Semua tambang di sebelah bangunanmu sudah kamu buka",
            )
          : lack(DIG, NONE, 0),
    };
  }
  /** Tambahan inflasi yang dibayar: pilihan pemain kalau ada, atau yang paling banyak dipunya. Diperiksa sebelum ada yang dibayar */
  private bill(p: number, cost: Goods, metal: Metals, add: number) {
    const left = this.stash(p).map((n, i) => n - [...cost, ...metal][i]),
      pick = this.levy;
    need(
      left.reduce((a, n) => a + n, 0) >= add,
      `Harga bangunan sedang naik, butuh ${add} barang tambahan`,
    );
    if (!add || pick === null || pick === undefined) return autoLevy(left, add);
    need(
      Array.isArray(pick) &&
        pick.length === left.length &&
        pick.every((n, i) => Number.isInteger(n) && n >= 0 && n <= left[i]) &&
        pick.reduce((a, n) => a + n, 0) === add,
      `Pilih tepat ${add} barang tambahan dari yang tersisa`,
    );
    return pick as number[];
  }
  /** Berapa kali lagi bengkel p bisa bekerja giliran ini */
  private idle(p: number) {
    const n = this.level(p);
    return Math.max(0, (n >= SMITHY.length ? 2 : Math.min(n, 1)) - this.busy);
  }
  private canForge() {
    return this.idle(this.cur) > 0;
  }

  protected play(id: string, m: any): GameEvent[] {
    if (this.phase === "rest") return this.resume(id, m);
    if ((m?.t === "bank" || m?.t === "coin") && m.n !== undefined)
      return this.bulk(id, m);
    if (
      m?.t === "offer" &&
      Array.isArray(m.give) &&
      Array.isArray(m.get) &&
      [...m.give.slice(ORE), ...m.get.slice(ORE)].every((n) => n === 0)
    )
      m = { ...m, give: m.give.slice(0, ORE), get: m.get.slice(0, ORE) };
    if (m?.t === "offer" && this.bundle(m.give) && this.bundle(m.get))
      need(
        this.spares(this.at(id), m.give, m.get),
        "Kamu sedang dibantu, jadi barternya tidak boleh rugi lebih dari 1 barang tiap putaran",
      );
    this.levy = m?.levy ?? null;
    let ev: GameEvent[];
    try {
      ev = this.command(id, m);
    } finally {
      this.levy = null;
    }
    this.settleMines(ev);
    this.claim(ev);
    return ev;
  }
  private command(id: string, m: any): GameEvent[] {
    const t = m?.t;
    if (
      (t === "bank" && (m.give >= ORE || m.get >= ORE)) ||
      (t === "coin" && m.get >= ORE)
    )
      return this.barter(id, m);
    if (t === "buy" && this.phase === "main" && this.at(id) === this.cur) {
      const stop = this.cardStop(this.cur);
      need(!stop, stop?.note ?? "");
      const ev = super.play(id, m);
      this.bought++;
      return ev;
    }
    if (
      ![
        "bela",
        "kapal",
        "layar",
        "jala",
        "jinak",
        "masak",
        "sewa",
        "job",
        "walk",
        "strike",
        "drink",
        "forge",
        "craft",
        "kirim",
        "cash",
        "brace",
        "brankas",
        "dig",
        "deepen",
        "recruit",
      ].includes(t)
    )
      return super.play(id, m);
    const p = this.at(id),
      me = this.players[p],
      k = this.kits[p],
      ev: GameEvent[] = [];
    need(me, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Permainan sudah selesai");
    need(
      p === this.cur && this.phase === "main",
      "Lakukan di giliranmu, setelah lempar dadu",
    );
    this.lagMs = 0;
    need(
      this.wild || !["walk", "strike", "drink", "forge", "recruit"].includes(t),
      "Jagoan dan monster sedang tidak ada",
    );
    const h = k.hero!;
    switch (t) {
      case "job": {
        need(
          JOB_IDS.includes(m.job) &&
            this.jobSpots(p, m.job as Job).includes(m.v),
          "Pilih kampungmu yang belum punya jurusan",
        );
        const job = m.job as Job,
          name = JOBS[job].name.toLowerCase(),
          from = this.level(p),
          price = this.jobCost(p, job, from),
          up = job === "bengkel" && from > 0;
        this.charge(
          p,
          price.cost,
          price.metal,
          up ? `Bengkel level ${from + 1}` : name,
          price.add,
        );
        if (up) this.shop(p)!.level = from + 1;
        else
          this.towns.set(m.v, {
            p,
            big: false,
            job,
            ...(job === "bengkel" ? { level: 1 } : {}),
          });
        ev.push(
          say(
            up
              ? `{p} menaikkan bengkelnya ke level ${from + 1}, sekarang bernilai ${from + 1} poin`
              : `{p} membangun ${name}`,
            id,
          ),
        );
        break;
      }
      case "jinak": {
        need(k.cows < COWS_MAX, `Sapi paling banyak ${COWS_MAX} tiap pemain`);
        need(
          this.tameable(p).includes(m.tile),
          "Kawanan sapinya harus di sebelah bangunanmu",
        );
        this.charge(p, FODDER, NONE, "pakan sapi");
        k.cows++;
        this.herds = this.herds.filter((c) => c !== m.tile);
        this.strays.push(this.round + HERD_WAIT);
        ev.push(
          say(
            `{p} menjinakkan sapi, muatan karavannya jadi ${this.load(p)}`,
            id,
          ),
        );
        break;
      }
      case "bela": {
        need(this.fleet, "Tidak ada armada yang datang");
        const n = worthOf(m.item),
          metal = m.item - ORE;
        need(n, "Pertahanan cuma dari batu atau logam");
        need(
          metal >= 0 ? k.metals[metal] > 0 : me.goods[m.item] > 0,
          `Kamu tidak punya ${goodName(m.item).toLowerCase()}`,
        );
        if (metal >= 0) this.mine(p, metal, -1);
        else me.goods[m.item]--;
        this.fleet.given[p] += n;
        ev.push(
          say(
            `{p} menyetor 1 ${goodName(m.item).toLowerCase()} untuk pertahanan`,
            id,
          ),
        );
        break;
      }
      case "kapal": {
        need(!k.ship, "Kapalmu cuma satu");
        need(
          this.yards(p).includes(m.tile),
          "Kapal dilepas di laut sebelah bangunanmu",
        );
        this.charge(p, SHIP, NONE, "kapal");
        k.ship = { c: m.tile, rest: 0 };
        ev.push(say("{p} melepas kapal ke laut", id));
        break;
      }
      case "layar": {
        need(k.ship, "Kamu belum punya kapal");
        need(!k.ship.rest, "Kapalmu sedang istirahat");
        need(!this.sailed, "Kapalmu sudah berlayar giliran ini");
        need(
          this.sails(p).includes(m.tile),
          `Kapal berlayar paling jauh ${sailOf(this.map.size)} petak laut`,
        );
        const { back } = this.seas(p, sailOf(this.map.size)),
          to = m.tile as number;
        this.sailed = true;
        if (this.dim(to)) this.uncover(p, [to], ev, false);
        // Kalau di balik kabut ternyata darat, laut beku, atau badai, kapalnya berhenti di depannya
        k.ship.c =
          floats(this.map, to) &&
          !(this.weather === "badai" && this.stormAt(to))
            ? to
            : back.get(to)!;
        if (this.ocean!.loot.includes(k.ship.c)) this.unpack(p, k.ship.c, ev);
        this.lagMs += 500;
        break;
      }
      case "jala": {
        need(k.ship, "Kamu belum punya kapal");
        need(!k.ship.rest, "Kapalmu sedang istirahat");
        const f = this.catchable(p);
        need(f, "Kapalmu harus di atas kolam yang masih berisi");
        need(
          (me.fish ?? 0) < FISH_MAX,
          `Simpanan ikanmu sudah penuh, ${FISH_MAX}`,
        );
        const got = [
          {
            p: id,
            tile: f.c,
            n: fishAt(f).fish,
            ...(fishAt(f).coins ? { coins: fishAt(f).coins } : {}),
          },
        ];
        me.fish = Math.min(FISH_MAX, (me.fish ?? 0) + got[0].n);
        // Giliran ini ikut dihitung waktu gilirannya selesai
        k.ship.rest = NET_REST + 1;
        k.nets++;
        if (!k.kinds.includes(f.kind ?? 0)) k.kinds.push(f.kind ?? 0);
        ev.push(
          { t: "ikan", got },
          say(`Kapal {p} menjala ${got[0].n} ikan`, id),
        );
        this.fished(got, ev);
        this.lagMs += 900;
        break;
      }
      case "masak": {
        need(me.fish, "Kamu belum punya ikan");
        need(
          m.get === PADI || m.get === DOMBA,
          "Ikan cuma bisa menggantikan padi atau domba",
        );
        me.fish--;
        me.goods[m.get]++;
        ev.push(
          say(
            `{p} memakai 1 ikan sebagai pengganti 1 ${goodName(m.get).toLowerCase()}`,
            id,
          ),
        );
        break;
      }
      case "sewa": {
        need(
          this.stage >= RENT_ACT,
          `Perompak baru bisa disewa mulai babak ${RENT_ACT}`,
        );
        need(
          Number.isInteger(m.rounds) &&
            m.rounds >= 1 &&
            m.rounds <= RENT_ROUNDS,
          `Sewanya 1 sampai ${RENT_ROUNDS} putaran`,
        );
        need(
          k.metals[EMAS] >= m.rounds * RENT_GOLD,
          `Butuh ${m.rounds * RENT_GOLD} emas`,
        );
        need(
          this.rentSpots(p).includes(m.tile),
          "Perompak sewaan cuma bisa menutup petak yang semua penghuninya poinnya di atas kamu",
        );
        this.mine(p, EMAS, -m.rounds * RENT_GOLD);
        this.rents.push({ p, c: m.tile, left: m.rounds });
        ev.push(
          say(
            `{p} menyewa perompak untuk menutup ${goodName(this.map.good[m.tile]).toLowerCase()} ${this.map.num[m.tile]} selama ${m.rounds} putaran`,
            id,
          ),
        );
        this.raid(p, m.tile, ev);
        this.lagMs = 700;
        break;
      }
      case "dig": {
        need(
          this.digSpots(p).includes(m.tile),
          "Galian cuma di tambang sebelah kampungmu",
        );
        this.charge(p, DIG, NONE, "Galian");
        const mine = this.mineAt(m.tile)!;
        mine.digs.push(p);
        if (!k.dug.includes(mine.metal)) k.dug.push(mine.metal);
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
          Object.assign(mine, {
            level: spot.to,
            left: depthAt(spot.to).left[mine.metal],
            closed: -1,
            paid: [p],
            warned: false,
          });
          ev.push(
            say(
              `{p} menggali ke tingkat ${spot.to}, tambang ${this.label(mine)} buka lagi`,
              id,
            ),
          );
          if (spot.to === 3 && this.rng() < WAKE)
            this.spawn("gendruwo", ev, mine.c);
        } else {
          mine.paid.push(p);
          ev.push(say(`{p} ikut menggali ${this.label(mine)} yang dalam`, id));
        }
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
        h.at = m.tile;
        this.walked = true;
        for (const x of this.caravans) if (x.p === p) x.escort = false;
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
        h.potion--;
        h.hp = this.maxHp(h);
        ev.push(say("Jagoan {p} minum ramuan", id));
        break;
      case "forge": {
        need(GEAR_IDS.includes(m.gear), "Pilih yang mau dibikin");
        need(
          this.canForge(),
          this.level(p)
            ? "Bengkelmu sudah bekerja giliran ini"
            : "Kamu belum punya bengkel",
        );
        need(!h.out, "Jagoanmu sudah gugur");
        const g = GEAR[m.gear as Gear],
          key =
            m.gear === "tombak"
              ? "weapon"
              : m.gear === "zirah"
                ? "armor"
                : "potion";
        need(h[key] < g.max, `${g.name} sudah mentok`);
        this.charge(p, g.cost, g.metal, g.name);
        h[key]++;
        this.busy++;
        if (key === "armor") h.hp += 2;
        ev.push(say(`{p} menempa ${g.name.toLowerCase()}`, id));
        break;
      }
      case "craft": {
        const w = WARES[m.ware];
        need(Number.isInteger(m.ware) && w, "Pilih barang jualannya");
        need(
          this.canForge(),
          this.level(p)
            ? "Bengkelmu sudah bekerja giliran ini"
            : "Kamu belum punya bengkel",
        );
        need(!w.jewel || this.level(p) > 1, "Perhiasan butuh bengkel level 2");
        need(
          this.makes(p, m.ware),
          `Bengkelmu ahli barang lain, jadi tidak bisa membuat ${w.name.toLowerCase()}`,
        );
        need(
          k.wares[m.ware] < WARE_MAX,
          `Gudang ${w.name.toLowerCase()} penuh`,
        );
        this.charge(p, w.cost, w.metal, w.name);
        const shop = this.shop(p)!,
          slot = w.jewel ? "jewel" : "skill",
          first = shop[slot] === undefined;
        k.wares[m.ware]++;
        this.busy++;
        shop[slot] = m.ware;
        shop.made = (shop.made ?? 0) + 1;
        ev.push(
          say(
            `{p} membuat ${w.name.toLowerCase()}${first ? ", dan itu jadi keahlian bengkelnya" : ""}`,
            id,
          ),
        );
        break;
      }
      case "kirim": {
        need(!this.caravans.some((x) => x.p === p), "Karavanmu masih di jalan");
        const trip = this.trips(p).find((x) => x.city === m.city),
          cargo = (Array.isArray(m.cargo) ? [...m.cargo] : []) as Cargo;
        need(trip, "Jalurmu belum sampai ke kota itu");
        // Layar yang belum dimuat ulang masih mengirim daftar yang lebih pendek
        if (cargo.length >= ORE) while (cargo.length < KINDS) cargo.push(0);
        need(
          cargo.length === KINDS &&
            cargo.every((n) => Number.isInteger(n) && n >= 0) &&
            total(wrap(cargo)) > 0 &&
            total(wrap(cargo)) <= this.load(p),
          `Muat 1 sampai ${this.load(p)} barang`,
        );
        need(
          cargo.every(
            (n, i) => n <= (i < ORE ? me.goods[i] : k.wares[i - ORE]),
          ),
          "Barangmu tidak cukup",
        );
        need(
          !m.escort || this.canEscort(p, trip.path[0]),
          "Jagoanmu terlalu jauh untuk mengawal",
        );
        need(
          !m.guard || me.coins >= GUARD_COINS,
          `Pengawal butuh ${GUARD_COINS} koin`,
        );
        if (m.guard) me.coins -= GUARD_COINS;
        cargo.forEach((n, i) => {
          if (i < ORE) me.goods[i] -= n;
          else k.wares[i - ORE] -= n;
        });
        const x: Caravan = {
          p,
          city: trip.city,
          cargo: [...cargo],
          path: trip.path,
          at: 0,
          escort: !!m.escort,
          back: !!m.back,
          guard: !!m.guard,
        };
        this.caravans.push(x);
        if (x.escort) {
          this.walked = true;
          this.follow(x);
        }
        ev.push(
          say(
            `{p} mengirim karavan ke ${this.cities[x.city].name}: ${this.names(cargo)}${x.guard ? ", dikawal" : ""}`,
            id,
          ),
        );
        break;
      }
      case "cash": {
        // Harus nomor logam: kata seperti "length" juga ada isinya kalau dipakai membaca daftar
        need(
          Number.isInteger(m.metal) && CASH[m.metal] && k.metals[m.metal] > 0,
          "Logamnya tidak ada",
        );
        need(me.coins < this.purse, "Dompetmu penuh");
        this.mine(p, m.metal, -1);
        me.coins = Math.min(this.purse, me.coins + CASH[m.metal]);
        ev.push(
          say(
            `{p} menukar ${METALS[m.metal].toLowerCase()} jadi ${CASH[m.metal]} koin`,
            id,
          ),
        );
        break;
      }
      case "brace":
        need(
          this.bracing(p).includes(m.e),
          "Pilih jembatanmu yang belum diperkuat",
        );
        need(this.stocked(p, BRACE), "Butuh 1 besi");
        this.mine(p, 0, -1);
        this.iron.add(m.e);
        ev.push(say("{p} memperkuat jembatan dengan besi", id));
        break;
      case "brankas":
        need(!k.vault, "Kamu sudah punya brankas");
        need(
          this.canVault(p),
          "Brankas ditaruh di benteng, bangun benteng dulu",
        );
        this.charge(p, GOODS.map(() => 0) as Goods, VAULT, "Brankas");
        k.vault = true;
        ev.push(say("{p} memasang brankas di bentengnya", id));
        break;
      default:
        throw new RuleError("Pesan tidak dikenal");
    }
    this.seq++;
    return this.judge(ev);
  }

  /** Logam di pasar: 2 besi atau perunggu, atau 1 perak atau emas, jadi 1 barang. Beli besi atau perunggu dua kali harga barang */
  private barter(id: string, m: any): GameEvent[] {
    const p = this.at(id),
      me = this.players[p],
      k = this.kits[p];
    need(
      me && !this.winner && p === this.cur && this.phase === "main",
      "Lakukan di giliranmu, setelah lempar dadu",
    );
    const isGood = (g: unknown) =>
      Number.isInteger(g) &&
      (g as number) >= 0 &&
      (g as number) < ORE + METALS.length;
    need(
      isGood(m.get) && m.get < ORE + PERAK,
      "Perak dan emas cuma bisa digali",
    );
    need(
      m.get < ORE || k.metals[m.get - ORE] < METAL_MAX,
      "Gudang logammu penuh",
    );
    this.lagMs = 0;
    let text: string;
    if (m.t === "coin") {
      const cost = this.price(0) * ORE_PRICE;
      need(me.coins >= cost, `Butuh ${cost} koin`);
      me.coins -= cost;
      text = `{p} beli 1 ${goodName(m.get).toLowerCase()} pakai koin`;
    } else {
      need(isGood(m.give) && m.give !== m.get, "Pilih dua barang yang berbeda");
      const r =
          (m.give >= ORE ? METAL_RATE[m.give - ORE] : this.rate(p, m.give)) *
          (m.get >= ORE ? ORE_PRICE : 1),
        have = m.give >= ORE ? k.metals[m.give - ORE] : me.goods[m.give];
      need(have >= r, `Butuh ${r} ${goodName(m.give).toLowerCase()}`);
      if (m.give >= ORE) this.mine(p, m.give - ORE, -r);
      else me.goods[m.give] -= r;
      me.swaps++;
      text = `{p} tukar ${r} ${goodName(m.give).toLowerCase()} jadi 1 ${goodName(m.get).toLowerCase()} di pasar`;
    }
    if (m.get >= ORE) this.mine(p, m.get - ORE, 1);
    else me.goods[m.get]++;
    this.seq++;
    return this.judge([say(text, id)]);
  }

  // ---------- bot ----------

  /** Langkah khusus Jagat yang layak diambil sekarang; null = serahkan ke kebiasaan Jalur Rempah */
  private venture(p: number): object | null {
    const me = this.players[p],
      k = this.kits[p],
      h = k.hero;
    const deep = this.deepSpots(p).find(
      (x) => me.coins >= x.coins && covers(me.goods, x.cost),
    );
    if (deep) return { t: "deepen", tile: deep.m.c };
    const dig = this.digSpots(p).sort(
      (a, b) => chance(this.lasting(b)) - chance(this.lasting(a)),
    )[0];
    if (dig !== undefined && covers(me.goods, DIG))
      return { t: "dig", tile: dig };
    if (h?.out && covers(me.goods, RECRUIT) && this.home(p).length)
      return { t: "recruit" };
    if (h && !h.out) {
      if (h.potion && h.hp <= 2 && h.hp < this.maxHp(h)) return { t: "drink" };
      if (!this.fought) {
        const foe = this.targets(p)
          .filter((m) => h.hp > BEASTS[m.kind].atk || m.hp <= this.power(h))
          .sort((a, b) => a.hp - b.hp)[0];
        if (foe) return { t: "strike", id: foe.id };
      }
      const unsafe = this.threats().flatMap((t) =>
        t.atk >= h.hp ? t.heroes : [],
      );
      if (!this.walked && unsafe.includes(h.at)) {
        const out = this.walk(p).find((c) => !unsafe.includes(c));
        if (out !== undefined) return { t: "walk", tile: out };
      }
      if (!this.walked && !this.caravans.some((x) => x.p === p && x.escort)) {
        const d = (c: number) => this.dist(h.at, c),
          strong = h.hp > 2 || h.potion > 0;
        const prey = strong
          ? this.monsters
              .filter((m) => m.kind !== "naga" || this.power(h) > 1)
              .sort((a, b) => d(a.at) + a.hp - d(b.at) - b.hp)[0]
          : undefined;
        const goal = prey ? prey.at : this.home(p)[0];
        if (
          goal !== undefined &&
          !(prey ? this.near(h.at, goal) : this.home(p).includes(h.at))
        ) {
          const to = this.walk(p)
            .filter((c) => !unsafe.includes(c))
            .sort((a, b) => this.dist(a, goal) - this.dist(b, goal))[0];
          if (to !== undefined && this.dist(to, goal) < d(goal))
            return { t: "walk", tile: to };
        }
      }
    }
    const crew = this.helm(p);
    if (crew) return crew;
    const aid = this.rally(p);
    if (aid) return aid;
    const herd = this.tameable(p)[0];
    if (herd !== undefined && covers(me.goods, FODDER))
      return { t: "jinak", tile: herd };
    if (me.fish) {
      // Ikan dipakai kalau makanannya kurang, atau simpanannya hampir penuh
      const aim = this.wishes(p).find(
          (w) => w === "kampung" || w === "bandar" || w === "keraton",
        ),
        lack = aim ? this.lack(p, aim) : this.none(),
        get = [PADI, DOMBA].find((g) => lack[g] > 0);
      if (
        get !== undefined ||
        (me.fish >= FISH_MAX - 1 && total(me.goods) < this.handMax)
      )
        return {
          t: "masak",
          get: get ?? (me.goods[PADI] <= me.goods[DOMBA] ? PADI : DOMBA),
        };
    }
    const preys = this.rentSpots(p);
    if (preys.length && k.metals[EMAS] > Number(this.count(p, true) > 0)) {
      const hurt = (c: number) =>
          chance(this.map.num[c]) *
          this.grid.cells[c].verts.reduce(
            (a, v) =>
              a +
              (this.towns.has(v)
                ? (this.towns.get(v)!.big ? 2 : 1) *
                  this.open(this.towns.get(v)!.p)
                : 0),
            0,
          ),
        tile = preys.sort((a, b) => hurt(b) - hurt(a))[0];
      return {
        t: "sewa",
        tile,
        rounds: Math.min(
          RENT_ROUNDS,
          k.metals[EMAS] - Number(this.count(p, true) > 0),
        ),
      };
    }
    if (this.canVault(p) && this.stocked(p, VAULT)) return { t: "brankas" };
    const weak = this.bracing(p);
    if (weak.length && this.stocked(p, BRACE)) {
      const risk = this.battered().find((e) => weak.includes(e));
      if (risk !== undefined) return { t: "brace", e: risk };
      if (k.metals[0] > 3) return { t: "brace", e: weak[0] };
    }
    // Bahan bangunan yang diincar tidak dipakai untuk hal lain
    const wish = this.wishes(p).find(
        (w) => w === "kampung" || w === "bandar" || w === "keraton",
      ),
      keep = wish ? this.cost(wish) : GOODS.map(() => 0);
    const spare = (cost: Goods) =>
        covers(
          me.goods.map((n, i) => n - Math.min(n, keep[i])),
          cost,
        ),
      add = this.surcharge(p),
      rich = total(me.goods) > 7 + (this.market ? this.dearer : add);
    const nowBuild = (["keraton", "kampung", "bandar"] as Build[]).some(
      (w) => this.wishes(p).includes(w) && this.affords(p, w),
    );
    // Harga pokoknya sudah lengkap, tinggal tambahan inflasinya: dibeli pakai koin kalau cukup
    const near =
      add && !nowBuild
        ? this.wishes(p).find(
            (w) =>
              w !== "jalur" &&
              w !== "kartu" &&
              !total(this.lack(p, w)) &&
              (w !== "keraton" || this.stocked(p, JAGAT_KERATON.metal)),
          )
        : undefined;
    if (near) {
      const short =
          total(this.cost(near)) +
          (near === "keraton" ? 2 : 0) +
          add -
          total(wrap(this.stash(p))),
        g = GOODS.map((_, i) => i)
          .filter((i) => this.canBuy(p, i))
          .sort((a, b) => this.price(a) - this.price(b))[0];
      if (g !== undefined && me.coins >= short * this.price(g))
        return { t: "coin", get: g };
    }
    // Kapal dibeli begitu bahannya tidak terpakai bangunan; di awal didahulukan karena lautnya masih penuh kabut
    if (
      !k.ship &&
      this.round > 1 &&
      covers(me.goods, SHIP) &&
      (spare(SHIP) || !nowBuild)
    ) {
      const yard = this.yards(p)[0];
      if (yard !== undefined) return { t: "kapal", tile: yard };
    }
    const level = this.level(p),
      smith = level > 0,
      wanted = k.orders < ORDERS_MAX ? this.asks.flatMap((a) => a.wares) : [];
    const load = this.loadUp(p, keep, rich, wish ? add : 0);
    if (load) return load;
    // Perak dan emas: diuangkan kalau tidak ada bengkel atau sudah menumpuk. Satu emas disimpan untuk keraton
    const coin = [0, 1, PERAK, EMAS].find(
      (m) =>
        k.metals[m] >
        (m < PERAK
          ? 4 + Math.min(add, 3)
          : smith
            ? m === PERAK && level === 2
              ? 4
              : 2
            : m === EMAS && this.count(p, true)
              ? 1
              : 0),
    );
    if (coin !== undefined && me.coins + CASH[coin] <= this.purse)
      return { t: "cash", metal: coin };
    if (this.canForge()) {
      for (const g of (!h || h.out
        ? []
        : ["tombak", "zirah", "ramuan"]) as Gear[]) {
        const key =
          g === "tombak" ? "weapon" : g === "zirah" ? "armor" : "potion";
        if (
          h![key] < (g === "ramuan" ? 1 : GEAR[g].max) &&
          this.pays(p, GEAR[g].cost, GEAR[g].metal) &&
          (spare(GEAR[g].cost) || rich || (g === "tombak" && !nowBuild))
        )
          return { t: "forge", gear: g };
      }
      // Yang diminta kota dulu, lalu yang paling mahal
      // Perak disisakan untuk level 3, kecuali cincinnya sedang diminta
      const save = (i: number) =>
        i === 2 &&
        level === 2 &&
        !wanted.includes(i) &&
        k.metals[PERAK] < WARES[i].metal[PERAK] + SMITHY[2].metal[PERAK];
      const can = (i: number) =>
        k.wares[i] < 2 &&
        this.makes(p, i) &&
        !save(i) &&
        this.pays(p, WARES[i].cost, WARES[i].metal) &&
        (spare(WARES[i].cost) || rich || !nowBuild);
      // Keahlian pertama yang tanpa logam cuma untuk yang tidak punya besi atau perunggu
      const near =
        this.skills(p).some((i) => !WARES[i].jewel) ||
        !this.mines.some(
          (m) => m.metal < PERAK && m.closed < 0 && this.lives(p, m.c),
        );
      const make = WARES.map((_, i) => i)
        .filter((i) => can(i) && (total(WARES[i].metal) > 0 || near))
        .sort(
          (a, b) =>
            Number(wanted.includes(b)) - Number(wanted.includes(a)) ||
            WARES[b].price - WARES[a].price,
        )[0];
      if (make !== undefined) return { t: "craft", ware: make };
    }
    const open =
      this.caravans.some((x) => x.p === p) || this.trips(p).length > 0;
    if (!nowBuild && !open && (smith || rich)) {
      const e = this.toward(p);
      if (e !== undefined && covers(me.goods, this.toll(e)))
        return { t: "route", e };
    }
    // Pesanan yang bisa dipenuhi, tapi jalurnya belum sampai: sambungkan kalau tinggal sedikit
    if (!nowBuild && k.orders < ORDERS_MAX) {
      const skills = this.skills(p),
        reached = this.trips(p).map((t) => t.city);
      const far = this.asks
          .filter(
            (a) =>
              !reached.includes(a.city) &&
              (fills(a.wares, k.wares) ||
                a.wares.every((w) => skills.includes(w))),
          )
          .map((a) => a.city),
        e = far.length ? this.toward(p, far, 4) : undefined;
      if (e !== undefined && covers(me.goods, this.toll(e)))
        return { t: "route", e };
    }
    if (!nowBuild) {
      // Jurusan: bengkel dulu, lalu benteng. Jangan habiskan semua kampung kalau belum ada bandar
      const free =
        this.count(p, false) > 1 ||
        this.count(p, true) > 0 ||
        !this.townSpots(p).length;
      for (const job of (level < SMITHY.length
        ? smith
          ? ["bengkel", "benteng"]
          : ["bengkel"]
        : ["benteng"]) as Job[]) {
        const spots = this.jobSpots(p, job).sort(
          (a, b) => this.yieldAt(a) - this.yieldAt(b),
        );
        const price = this.jobCost(p, job, level);
        if (
          (free || (smith && job === "bengkel")) &&
          spots.length &&
          this.canPay(p, price.cost, price.metal, price.add)
        )
          return { t: "job", job, v: spots[0] };
      }
      // Besi atau perunggu kurang dan barang menumpuk: tukar di pasar
      const short = [0, 1].find((m) => !k.metals[m]),
        from = me.goods.findIndex(
          (n, i) => n - keep[i] >= this.rate(p, i) * ORE_PRICE,
        );
      if (
        short !== undefined &&
        (smith || this.towns.size > this.players.length * 2) &&
        rich &&
        from >= 0
      )
        return { t: "bank", give: from, get: ORE + short };
    }
    return null;
  }
  /** Kiriman terbaik sekarang: barang jadi, ditambah barang yang berlebih, ke kota yang bayarannya paling bagus tiap putaran */
  private loadUp(
    p: number,
    keep: Goods,
    rich: boolean,
    add: number,
  ): object | null {
    if (this.caravans.some((x) => x.p === p)) return null;
    const me = this.players[p],
      k = this.kits[p],
      full = total(me.goods);
    // Sebagian disimpan untuk tambahan inflasi, kecuali tangannya sudah kepenuhan
    const room = rich
      ? this.load(p)
      : full - total(keep) - Math.max(0, add - k.metals[0] - k.metals[1]);
    let best: { n: number; move: object } | null = null;
    const trips = this.trips(p),
      skills = this.skills(p);
    // Barang yang tinggal ditambah satu untuk memenuhi pesanan disimpan dulu
    const hold =
      k.orders < ORDERS_MAX
        ? this.asks
            .filter(
              (a) =>
                !fills(a.wares, k.wares) &&
                a.wares.every((w) => skills.includes(w)) &&
                trips.some((t) => t.city === a.city),
            )
            .flatMap((a) => a.wares)
        : [];
    if (!total(wrap(k.wares)) && full < 5) return null;
    for (const trip of trips) {
      const city = this.cities[trip.city],
        cargo = emptyCargo(),
        when = this.round + trip.rounds,
        fair = when % BAZAAR_EVERY === 0 && this.fairAt === trip.city;
      const ask =
        k.orders < ORDERS_MAX
          ? this.asks.find(
              (a) => a.city === trip.city && fills(a.wares, k.wares),
            )
          : undefined;
      if (ask) for (const w of ask.wares) cargo[ORE + w]++;
      const over = me.goods.map((n, i) =>
        Math.max(0, n - keep[i] - Number(!rich)),
      );
      const w = this.wish,
        wish =
          !!w &&
          w.city === trip.city &&
          k.wishes < WISH_MAX &&
          when < w.until &&
          me.goods[w.good] >= w.n &&
          total(wrap(cargo)) + w.n <= this.load(p);
      if (wish) cargo[w.good] += w.n;
      const prize = (ask ? 40 : 0) + (wish ? 20 : 0);
      for (let n = total(wrap(cargo)); n < this.load(p); n++) {
        const now = sell(city, cargo, fair),
          gain = (i: number) => {
            const more = [...cargo];
            more[i]++;
            return sell(city, more, fair).coins - now.coins;
          };
        const next = [
          ...over.map((x, i) => ({ i, left: x - cargo[i], n: gain(i) })),
          ...k.wares.map((x, w) => ({
            i: ORE + w,
            left:
              x -
              cargo[ORE + w] -
              (ask ? 0 : hold.filter((y) => y === w).length),
            n: gain(ORE + w),
          })),
        ]
          .filter(
            (x) =>
              x.left > 0 &&
              (x.i >= ORE || total(wrap(cargo.slice(0, ORE))) < room) &&
              x.n > (x.i < ORE ? (rich ? 1 : 2) : 0),
          )
          .sort((a, b) => b.n - a.n)[0];
        if (!next) break;
        cargo[next.i]++;
      }
      if (!total(wrap(cargo))) continue;
      const coins =
          Math.floor(sell(city, cargo, fair).coins * payOf(this.map.size)) +
          trip.bonus,
        n = (coins + prize) / (trip.rounds + 0.5);
      if (coins + prize < 12 || (best && best.n >= n)) continue;
      const h = k.hero,
        busy = this.targets(p).length > 0;
      best = {
        n,
        move: {
          t: "kirim",
          city: trip.city,
          cargo,
          escort:
            !busy &&
            !!h &&
            h.hp > 1 &&
            coins + prize >= 18 &&
            this.canEscort(p, trip.path[0]),
          back: me.coins >= 12 && full < 5,
          guard:
            me.coins >= GUARD_COINS && (trip.danger || coins + prize >= 20),
        },
      };
    }
    return best?.move ?? null;
  }
  /** Ruas berikutnya menuju yang terdekat dari kota-kota ini, kalau jaraknya paling jauh sekian ruas */
  private toward(
    p: number,
    goals = this.cities.map((_, i) => i),
    most = 8,
  ): number | undefined {
    const { verts, edges, cells } = this.grid,
      d = new Map<number, number>(),
      queue = goals.flatMap((i) => cells[this.cities[i].c].verts),
      spots = this.routeSpots(p);
    if (!spots.length) return undefined;
    for (const v of queue) d.set(v, 0);
    for (const v of queue)
      for (const e of verts[v].edges) {
        const w = edges[e].a === v ? edges[e].b : edges[e].a,
          t = this.towns.get(v);
        if (
          d.has(w) ||
          (this.routes.has(e) && this.routes.get(e) !== p) ||
          !this.passable(e) ||
          (t && t.p !== p)
        )
          continue;
        d.set(w, d.get(v)! + 1);
        queue.push(w);
      }
    const far = (e: number) =>
        Math.min(d.get(edges[e].a) ?? 99, d.get(edges[e].b) ?? 99),
      here = Math.min(...this.reach(p).map((v) => d.get(v) ?? 99));
    const e = spots.sort((a, b) => far(a) - far(b))[0];
    return far(e) < here && here <= most ? e : undefined;
  }
  private yieldAt(v: number) {
    return this.grid.verts[v].cells.reduce(
      (a, c) => a + (this.map.num[c] ? chance(this.lasting(c)) : 0),
      0,
    );
  }
  protected habit(id: string, st?: Parameters<Rempah["habit"]>[1]): object {
    const p = this.at(id);
    if (this.phase === "main" && !this.free) {
      const tile = this.spyglass(p);
      if (tile !== null) return { t: "card", card: "teropong", tile };
      const move = this.venture(p);
      if (move) return move;
    }
    // Yang menabung untuk harga yang sedang naik tidak menghabiskannya untuk kartu
    const move = super.habit(
      id,
      st && {
        ...st,
        card: st.card + (this.market ? this.dearer : this.surcharge(this.cur)),
      },
    ) as { t: string };
    return move.t === "buy" ? { ...move, pick: this.fancy(p) } : move;
  }
  /** Petak untuk teropong bot: yang membuka paling banyak, lalu yang paling dekat bangunannya. null = kartunya belum dipakai */
  private spyglass(p: number): number | null {
    if (!this.usable(this.players[p], "teropong")) return null;
    const fog = [...this.fog];
    if (!fog.length) return -1;
    const { cells, verts } = this.grid,
      own = this.home(p).map((v) => verts[v]),
      far = (c: number) =>
        Math.min(
          ...own.map((v) => Math.hypot(v.x - cells[c].x, v.y - cells[c].y)),
        ),
      seen = fog.map((c) => ({
        c,
        n: scopeOf(this.map, fog, c).length,
        d: far(c),
      }));
    return seen.sort((a, b) => b.n - a.n || a.d - b.d)[0].c;
  }
  /** Kartu yang lebih berguna dari dua yang terlihat */
  private fancy(p: number) {
    const old = this.players[p].cards.filter((c) => c.id === "pusaka").length,
      rank = (c: CardId | undefined) =>
        !c
          ? -1
          : c === "pusaka"
            ? old < HEIRLOOMS
              ? 9
              : 0
            : ({
                upeti: 5,
                panen: 4,
                jaga: 3,
                teropong: this.fog.size ? 3 : 0,
                muson: 2,
              }[c as string] ?? 1),
      [a, b] = this.offer;
    return Number(rank(b) > rank(a));
  }
  // ---------- tampilan ----------

  /** Kutub dan gurun terlihat samar dari balik kabut: wilayahnya, bukan isi petaknya. Laut di tepinya ikut, supaya pantainya tidak terbaca */
  private haze() {
    // Di laut beku semuanya kutub, jadi samarannya malah membocorkan bentuk pulau
    if (icy(this.map.size)) return [];
    const at = (c: number) => {
      const t = this.map.terrain?.[c] ?? 0;
      return t === OASE ? GURUN : t === KUTUB || t === GURUN ? t : 0;
    };
    return this.map.terrain?.length
      ? [...this.fog].flatMap((c) => {
          const kind =
            at(c) ||
            (this.map.island[c] < 0 &&
            this.grid.cells[c].near.some((d) => at(d) === GURUN)
              ? GURUN
              : 0);
          return kind ? [{ c, kind }] : [];
        })
      : [];
  }

  /** Yang terlihat samar waktu langit cerah: jenis petak daratnya saja, tanpa angka, harta, atau isi tambang. Yang tidak disebut berarti laut */
  private peek() {
    return this.weather === "cerah"
      ? [...this.fog]
          .filter((c) => this.map.island[c] >= 0)
          .map((c) => ({
            c,
            good: this.map.good[c],
            land: this.map.terrain?.[c] ?? 0,
          }))
      : [];
  }
  view(id: string): Omit<RempahView, "remainingMs" | "totalMs"> {
    const base = super.view(id),
      p = this.at(id),
      me = this.players[p],
      main = p === this.cur && !this.winner && this.phase === "main",
      h = this.kits[p]?.hero;
    const jagat: JagatView = {
      heroes: this.kits.flatMap((k, i) =>
        k.hero
          ? [
              {
                p: this.players[i].id,
                at: k.hero.at,
                hp: k.hero.hp,
                max: this.maxHp(k.hero),
                atk: this.power(k.hero),
                move: this.stride(k.hero),
                level: levelOf(k.hero.xp),
                xp: k.hero.xp,
                next: LEVELS_XP[levelOf(k.hero.xp) - 1] ?? 0,
                out: k.hero.out,
                weapon: k.hero.weapon,
                armor: k.hero.armor,
                potion: k.hero.potion,
              },
            ]
          : [],
      ),
      monsters: this.monsters.map((m) => ({ ...m, atk: BEASTS[m.kind].atk })),
      kits: this.kits.map((k, i) => ({
        p: this.players[i].id,
        metals: [...k.metals],
        wares: [...k.wares],
        level: this.level(i),
        skills: this.skills(i),
        orders: k.orders,
        wishes: k.wishes,
        charted: k.charted,
        found: k.found,
        hunted: k.hunted,
        share: this.shield(i).share,
        by: this.shield(i).name,
        cows: k.cows,
      })),
      metals: [...(this.kits[p]?.metals ?? METALS.map(() => 0))],
      wares: [...(this.kits[p]?.wares ?? WARES.map(() => 0))],
      asks: this.asks.map((a) => ({ ...a })),
      wish: this.wish && {
        city: this.wish.city,
        good: this.wish.good,
        n: this.wish.n,
        left: this.wish.until - this.round,
      },
      hama:
        this.hama.next >= 0 && !this.dim(this.hama.next) ? this.hama.next : -1,
      haze: this.haze(),
      musim: this.musim,
      streams: this.fog.size
        ? (this.map.river ?? [])
            .flat()
            .filter((e) => this.grid.edges[e].cells.every((c) => this.dim(c)))
        : [],
      herds: this.herds.filter((c) => !this.dim(c)),
      tame: main ? this.tameable(p) : [],
      load: me ? this.load(p) : 0,
      fleet: this.fleet && {
        left: this.fleet.at - this.round,
        need: total(wrap(this.fleet.share)),
        share: [...this.fleet.share],
        guard: this.players.map((_, q) => this.guardOf(q)),
        at: this.fleet.path[FLEET_LEAD - (this.fleet.at - this.round)] ?? -1,
      },
      quests: this.quests.map((q) => ({
        id: q.id,
        by: q.by.map((x) => this.players[x].id),
        at: this.players.map((_, x) => this.feat(x, q.id)),
      })),
      ships: this.kits.flatMap((x, i) =>
        x.ship
          ? [{ p: this.players[i].id, c: x.ship.c, rest: x.ship.rest }]
          : [],
      ),
      sail: main ? this.sails(p) : [],
      yards: main && !this.kits[p].ship ? this.yards(p) : [],
      net: main && !!this.catchable(p),
      lanun: this.lanun.map((x) => ({
        c: x.c,
        next: x.next >= 0 && !this.dim(x.next) ? x.next : -1,
      })),
      rents: this.rents.map((x) => ({
        p: this.players[x.p].id,
        c: x.c,
        left: x.left,
      })),
      rentable: main ? this.rentSpots(p) : [],
      cardAdd: this.cardAdd,
      act: this.stage,
      // Misi rahasia cuma dikirim ke pemiliknya
      secrets: (this.secrets[p] ?? []).map((s) => ({
        name: SECRETS[s.id].name,
        note: SECRETS[s.id].note,
        goal: SECRETS[s.id].goal,
        at: s.done
          ? SECRETS[s.id].goal
          : Math.max(
              0,
              Math.min(SECRETS[s.id].goal, this.deed(p, s.id) - s.from),
            ),
        done: s.done,
      })),
      risen: [...this.risen],
      waits: [...this.waits],
      news: this.news,
      why: main
        ? this.why(p)
        : {
            kampung: null,
            bandar: null,
            keraton: null,
            kartu: null,
            galian: null,
            kapal: null,
            bengkel: null,
            benteng: null,
          },
      inflasi: {
        add: this.surcharge(p),
        tilt: this.tilt(p),
        next: this.scheduled ? nextInflation(this.round, this.rises) : null,
        rises: this.scheduled ? this.rises : [],
      },
      pasar: this.market && this.stall(Math.max(0, p)),
      bazaar: this.bazaar ? 0 : BAZAAR_EVERY - (this.round % BAZAAR_EVERY),
      forge: main && me ? this.idle(p) : 0,
      smithy: me ? this.level(p) : 0,
      moves: main && h && !h.out && !this.walked ? this.walk(p) : [],
      targets: main && !this.fought ? this.targets(p).map((m) => m.id) : [],
      cities: this.cities.map((x) => ({
        c: x.c,
        name: x.name,
        stuff: x.stuff,
        cheap: x.cheap,
        dear: !!x.dear,
        base: [...x.base],
        now: [...x.now],
      })),
      fairAt: this.fairAt,
      caravans: this.caravans.map((x) => ({
        p: this.players[x.p].id,
        city: x.city,
        cargo: [...x.cargo],
        path: x.path.slice(x.at),
        rounds: roundsFor(this.roads, x.path.slice(x.at)),
        guard: !!x.guard,
        robbed: !!x.robbed,
        escort: x.escort,
        safe: this.shielded(x),
      })),
      trips: me
        ? this.trips(p).map((x) => ({
            ...x,
            escort: main && this.canEscort(p, x.path[0]),
          }))
        : [],
      makes:
        main && this.idle(p)
          ? WARES.flatMap((_, w) => (this.makes(p, w) ? [w] : []))
          : [],
      skills: me ? this.skills(p) : [],
      iron: [...this.iron],
      risk: this.battered(),
      mines: this.mines
        .filter((m) => !this.dim(m.c))
        .map((m) => ({
          c: m.c,
          metal: m.metal,
          left: m.left,
          level: m.level,
          closing:
            m.closed < 0
              ? 0
              : Math.max(1, m.closed + CLOSED_ROUNDS - this.round),
          digs: m.digs.map((q) => this.players[q].id),
          paid: m.paid.map((q) => this.players[q].id),
        })),
      digs: main ? this.digSpots(p) : [],
      deeps: main
        ? this.deepSpots(p).map((x) => ({
            c: x.m.c,
            level: x.to,
            coins: x.coins,
            cost: x.cost,
          }))
        : [],
      vault: !!me && main && this.canVault(p),
      alam: this.shift && {
        kind: this.shift.kind,
        area:
          this.shift.kind === "gempa"
            ? [...this.shift.area].filter((c) => !this.dim(c))
            : [],
        swaps: this.shift.swaps
          .filter((s) => !this.dim(s.c))
          .map((s) => ({ ...s })),
        plan: this.shift.swaps.length
          ? []
          : (this.shift.plan ?? [])
              .filter((s) => !this.dim(s.c))
              .map((s) => ({ ...s })),
        left: Math.max(
          1,
          (this.shift.swaps.length
            ? this.shift.at + ALAM_LAST
            : this.shift.at) - this.round,
        ),
      },
      offer: main && me ? this.offer : [],
      langit: this.sky && {
        kind: this.sky.kind,
        tiles: this.sky.tiles.filter((c) =>
          // Tanda hujan di kabut kelihatan, isinya tidak. Badai cuma menandai petak yang terbuka
          this.dim(c) ? this.sky!.kind === "hujan" : this.shaky(c),
        ),
        on: !!this.weather,
        left: this.weather
          ? this.sky.at + lastOf(this.sky.kind) - this.round
          : this.sky.at - this.round,
        peek: this.peek(),
      },
      recruit: main && !!h?.out && this.home(p).length > 0,
      lairs: this.lairs,
      areas: [...new Set(this.threats().flatMap((x) => x.tiles))],
      braces: main && this.kits[p].metals[0] > 0 ? this.bracing(p) : [],
      jobs: Object.fromEntries(
        JOB_IDS.map((j) => [j, main ? this.jobSpots(p, j) : []]),
      ) as Record<Job, number[]>,
    };
    // Di peta samudra bentuk pulaunya juga rahasia: petak yang tertutup tidak dibedakan darat atau laut
    if (this.on("kabut") && this.fog.size) {
      const { edges } = this.grid;
      base.map = {
        ...base.map,
        terrain: (base.map.terrain ?? []).map((_, c) => this.lies(c)),
        river: this.rivers(),
        island: base.map.island.map((x, c) => (this.dim(c) ? -1 : x)),
        ports: base.map.ports.filter((x) =>
          edges[x.edge].cells.every((c) => !this.dim(c)),
        ),
      };
      if (base.ocean)
        base.ocean = {
          ...base.ocean,
          fish: base.ocean.fish
            .filter((f) => !this.dim(f.c))
            .map((f) =>
              f.next !== undefined && this.dim(f.next) ? { ...f, next: -1 } : f,
            ),
          loot: base.ocean.loot.filter((c) => !this.dim(c)),
          flow: base.ocean.flow.filter((c) => !this.dim(c)),
        };
    }
    return { ...base, rates: [...base.rates, ...METAL_RATE] as Goods, jagat };
  }
  recap(ids: string[]) {
    const base = super.recap(ids),
      at = ids.map((id) => this.at(id));
    return {
      ...base,
      rows: [
        ...base.rows.filter(
          (r) =>
            r.label !== "Barang dirampas" &&
            (r.label !== "Keraton" || r.v.some(Boolean)),
        ),
        {
          label: "Jurusan (bengkel, benteng)",
          v: at.map((p) => this.jobs(p).length),
        },
        ...(this.wild
          ? [
              {
                label: "Monster ditumbangkan",
                v: at.map((p) => this.kits[p].hunted),
              },
              {
                label: "Level jagoan",
                v: at.map((p) => levelOf(this.kits[p].hero?.xp ?? 0)),
              },
            ]
          : []),
        ...(this.on("kabut")
          ? [
              {
                label: "Petak dipetakan",
                v: at.map((p) => this.kits[p].charted),
              },
              {
                label: "Pulau ditemukan",
                v: at.map((p) => this.kits[p].found),
              },
            ]
          : []),
        { label: "Sapi", v: at.map((p) => this.kits[p].cows) },
        ...(this.quests.length
          ? [
              {
                label: "Poin misi penjelajah",
                v: at.map((p) => this.kits[p].deeds),
              },
            ]
          : []),
        { label: "Poin Pembela Pantai", v: at.map((p) => this.kits[p].valor) },
        { label: "Kapal menjala", v: at.map((p) => this.kits[p].nets) },
        { label: "Karavan sampai", v: at.map((p) => this.kits[p].trips) },
        { label: "Koin dari karavan", v: at.map((p) => this.kits[p].earned) },
        { label: "Pesanan kota", v: at.map((p) => this.kits[p].orders) },
        { label: "Permintaan pasar", v: at.map((p) => this.kits[p].wishes) },
        { label: "Level bengkel", v: at.map((p) => this.level(p)) },
      ],
    };
  }
}
