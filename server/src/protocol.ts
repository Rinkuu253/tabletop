// Tipe yang dipakai bersama server dan client (client hanya import type).
import type { KhasView } from "./juragan-khas.js";
import type { BotLevel } from "./bots.js";
import type { ActionId, Cells, ThemeId } from "./juragan-data.js";
import type { ArtOp, Dare } from "./gambar-data.js";
import type { Outfit, Prize } from "./kosmetik-data.js";
import type { Role } from "./werewolf-data.js";
import type { Terrain, Units } from "./front-map.js";
import type { Ship } from "./kapal-map.js";
import type { Fence } from "./labirin-board.js";
import type { Board } from "./petasan-map.js";
import type { BomEventId, BomKind } from "./bom-cards.js";
import type { Man, Part } from "./kampung-tiles.js";
import type { Bill, Dish, DishCard } from "./padang-cards.js";
import type { GoodsId, PasarAct, PasarCard, Stall } from "./pasar-cards.js";
import type { SchoolId } from "./duel-cards.js";
import type { Perk, Pile } from "./permata-cards.js";
import type { BuildId, Haul, PlaceId } from "./nelayan-data.js";
import type { Bekal } from "./bohong-cards.js";
import type {
  CardId,
  Extra,
  Goods,
  Hap,
  QuestId,
  RempahMap,
  Season,
} from "./rempah-map.js";
import type { Ocean } from "./rempah-laut.js";
import type { Beast, Job } from "./jagat-data.js";
import type { Mission } from "./jagat-armada.js";
import type { Musim } from "./jagat-musim.js";
import type { Alam, Langit, News, Swap } from "./jagat-alam.js";
import type { City } from "./jagat-dagang.js";
import type { Land } from "./rempah-darat.js";
import type { SurakartaMove } from "./surakarta-board.js";

export type Color =
  | "cabai"
  | "kunyit"
  | "pandan"
  | "telang"
  /* sisi gelap UNO Flip */
  | "mawar"
  | "toska"
  | "jingga"
  | "lembayung";
export type GameId =
  | "satu"
  | "capsa"
  | "blackjack"
  | "juragan"
  | "mahjong"
  | "gaple"
  | "remi"
  | "poker"
  | "ludo"
  | "congklak"
  | "xox"
  | "ular"
  | "bola"
  | "pool"
  | "cangkul"
  | "rempah"
  | "catur"
  | "kapal"
  | "halma"
  | "kampung"
  | "bom"
  | "werewolf"
  | "gambar"
  | "truf"
  | "empatsatu"
  | "pasar"
  | "bohong"
  | "receh"
  | "padang"
  | "permata"
  | "kereta"
  | "front"
  | "macanan"
  | "surakarta"
  | "gundu"
  | "labirin"
  | "balik"
  | "duel"
  | "nelayan"
  | "jagat"
  | "golf"
  | "boling"
  | "petasan";
/** Varian aturan game "satu" */
/** Gabungan aturan rumah UNO, lihat uno-rules.ts */
export type Mode = string;
export type Value =
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "skip"
  | "reverse"
  | "draw2"
  | "wild"
  | "wild4"
  /* UNO Flip */
  | "draw1"
  | "wild2"
  | "flip"
  | "draw5"
  | "skipall"
  | "hunt"
  /* Tanpa Ampun; purge = buang semua yang sewarna */
  | "wild6"
  | "wild10"
  | "purge";

/** Satu sisi kartu */
export interface Side {
  color: Color | null;
  value: Value;
  /** Sisi gelap UNO Flip */ dark?: boolean;
}
export interface Card extends Side {
  id: string;
  /** Sisi sebaliknya, hanya di UNO Flip */ back?: Side;
}

export type Action =
  | {
      t: "play";
      cardId: string;
      color?: Color;
      /** Lawan tukar tangan untuk kartu 7 */ target?: string;
    }
  /** Menantang +4 yang baru dilempar ke kamu */
  | { t: "dare" }
  | { t: "draw" }
  | { t: "pass" }
  | { t: "call" }
  | { t: "catch" };

// ---------- capsa ----------

/** Urutan indeks = urutan kekuatan: wajik < keriting < hati < sekop */
export type Suit = 0 | 1 | 2 | 3;
export interface PCard {
  id: string;
  /** 3-10, 11 J, 12 Q, 13 K, 14 A, 15 = kartu 2 (paling tinggi) */
  rank: number;
  suit: Suit;
}
export type ComboType =
  | "single"
  | "pair"
  | "triple"
  | "straight"
  | "flush"
  | "fullhouse"
  | "four"
  | "straightflush";

export type CapsaAction = { t: "play"; cards: string[] } | { t: "pass" };

/** Event publik. Jangan pernah menaruh isi kartu yang ditarik di sini. */
export type GameEvent =
  | { t: "start" }
  /** Dadu pembuka menunjuk siapa yang mulai */
  | {
      t: "opener";
      p: string;
      /** null = lempar koin, untuk ronde yang cuma diikuti 2 orang */ dice:
        [number, number] | null;
      role: string;
    }
  | { t: "play"; p: string; card: Card; color: Color }
  | { t: "draw"; p: string; n: number; why: "ambil" | "hukuman" | "mesin" }
  | { t: "pass"; p: string }
  /** Mini Golf: semua pukulan dilepas bersamaan di lubang `hole` (golf-rules.ts) */
  | { t: "golf"; hole: number; shots: GolfShot[]; no: number }
  /** Bowling: satu lemparan ke pin `from` yang masih berdiri (boling-rules.ts) */
  | {
      t: "boling";
      p: string;
      x: number;
      a: number;
      power: number;
      spin: number;
      from: number[];
      no: number;
    }
  /** Gundu: gaco disentil; `from` posisi semua gundu sebelumnya (lihat gundu-rules.ts) */
  | {
      t: "flick";
      p: string;
      vx: number;
      vy: number;
      from: number[];
      no: number;
    }
  /** UNO: p menantang +4 dari q. ok = q memang masih punya warnanya */
  | { t: "dare"; p: string; q: string; ok: boolean }
  /** UNO: kartu 7, p dan q bertukar tangan */
  | { t: "swap"; p: string; q: string }
  /** UNO: kartu 0, semua tangan bergeser. moves = dari siapa ke siapa */
  | { t: "shift"; p: string; moves: [string, string][] }
  /** UNO Flip: semua kartu dibalik */
  | { t: "flip"; p: string; dark: boolean }
  /** UNO: p melempar kartu kembar di luar gilirannya */
  | { t: "jump"; p: string }
  /** UNO Tanpa Ampun: n kartu sewarna ikut terbuang */
  | { t: "purge"; p: string; n: number; color: Color }
  /** UNO Tanpa Ampun: p tersingkir karena memegang n kartu */
  | { t: "out"; p: string; n: number }
  /** UNO dengan skor: p menang ronde dan dapat n poin */
  | { t: "points"; p: string; n: number }
  | { t: "skip"; p: string }
  | { t: "bounce"; p: string; n: number }
  | { t: "call"; p: string }
  | { t: "catch"; p: string; victim: string }
  | { t: "win"; p: string }
  | { t: "combo"; p: string; cards: PCard[]; type: ComboType }
  /** Semua lawan lewat, pemain ini bebas membuka lagi */
  | { t: "lead"; p: string }
  /** Kalimat jadi; {p} dan {q} diganti nama pemain di client */
  | { t: "log"; text: string; p: string; q: string }
  | { t: "roll"; p: string; dice: [number, number] }
  /** steps 0 = pindah langsung (masuk penjara) */
  | { t: "move"; p: string; from: number; steps: number }
  /** deck = nomor tumpukan di THEMES[tema].decks */
  | { t: "card"; p: string; text: string; deck: number }
  /** Uang berpindah dari p ke q; "" = bank atau kas */
  | { t: "pay"; p: string; q: string; n: number }
  /** Kejadian papan Monopoly, nomor di THEMES[tema].news */
  | { t: "news"; i: number }
  /** Pengumuman papan hidup Monopoly: peta berubah, monster, bos */
  | { t: "alert"; title: string; text: string; good: boolean }
  /** Adegan di papan Dungeon. serang = p melukai naga n dan membalas hurt; sembur = naga menyerang semua; sisanya kejadian di petak itu */
  | {
      t: "scene";
      what: "serang" | "sembur" | "pintu" | "monster" | "jebakan" | "peti";
      p: string;
      tile: number;
      good: boolean;
      n: number;
      hurt: number;
      hp: number;
      crit: boolean;
    }
  /** Jalur Rempah: hasil panen satu lemparan; dry = yang tidak dapat apa-apa dan menerima 1 koin */
  | {
      t: "yield";
      got: { p: string; good: number; n: number; tile: number }[];
      dry: string[];
    }
  /** Jalur Rempah: kolam ikan yang panen, dan pukulan p ke gurita */
  | {
      t: "ikan";
      got: {
        p: string;
        tile: number;
        n: number;
        /** Jagat Rempah: koin dari jenis ikannya */ coins?: number;
      }[];
    }
  | { t: "gurita"; p: string; tile: number; hit: number; hp: number }
  /** Catur: satu buah berpindah; take = memakan */
  | { t: "place"; p: string; take: boolean }
  /** Perang Kapal: tembakan p ke laut lawan */
  | { t: "fire"; p: string; at: number; hit: boolean }
  /** Perang Kapal: senjata khusus p ke laut lawan. spot = titik sasarannya. Hasil radar tidak ikut di sini, cuma ada di `seen` pemiliknya */
  | {
      t: "arm";
      p: string;
      arm: Arm;
      spot: number;
      at: { at: number; hit: boolean }[];
    }
  /** Halma: lubang yang diinjak pion, termasuk asalnya */
  | { t: "leap"; p: string; pawn: number; path: number[] }
  /** Bangun Kampung: satu ubin ditaruh; satu wilayah memberi p sebanyak n */
  | { t: "ubin"; p: string }
  | { t: "panen"; p: string; n: number }
  | { t: "discard"; p: string; tile: MjTile }
  /** Kartu Bom. take = p menerima satu kartu dari q, tanpa menyebut kartunya */
  | {
      t: "bom";
      do:
        | "play"
        | "retur"
        | "open"
        | "tick"
        | "safe"
        | "hide"
        | "boom"
        | "take"
        | "mix"
        | "event";
      p: string;
      q: string;
    }
  /** Kereta Nusantara. cards = yang diambil dari peron atau dibayarkan, menurut muatan; yang tertutup tidak diisi */
  | {
      t: "kereta";
      do: "take" | "deck" | "rute" | "build" | "order";
      p: string;
      line: number;
      cards: number[];
    }
  /** Juragan Pasar. kinds = kartu yang terlihat semua orang; pay = p menyerahkan ke q */
  | {
      t: "pasar";
      do: "draw" | "put" | "bank" | "use" | "ogah" | "pay";
      p: string;
      q: string;
      kinds: string[];
    }
  /** Juragan Permata. at = nomor nampan atau pesanan, card = kartu yang dibeli, gems = butir yang berpindah */
  /** Duel Pendekar: dek sudah siap, atau kedua jurus dibuka */
  | { t: "duel"; do: "start" | "reveal" }
  /** Desa Nelayan. gain = barang dan koin yang didapat (minus = dibayar); at = tempatnya */
  | {
      t: "desa";
      do: "go" | "build" | "night" | "open";
      p: string;
      at: PlaceId | null;
      gain: Haul;
    }
  | {
      t: "permata";
      do: "take" | "buy" | "drop" | "order";
      p: string;
      at: number;
      card: number;
      gems: Pile;
    }
  /** Bohong Dong. n = banyaknya kartu; isinya tidak pernah ikut */
  | {
      t: "bohong";
      do: "play" | "open" | "take" | "clear";
      p: string;
      n: number;
    }
  /** Kartu Receh: jawaban terkumpul semua, atau juri sudah memilih */
  | { t: "receh"; do: "show" | "pick"; p: string }
  /** Nasi Padang: semua pilihan dibuka bersamaan, atau babaknya selesai */
  | { t: "padang"; do: "serve" | "bill"; got: { p: string; kinds: Dish[] }[] }
  | { t: "toss"; p: string; card: PCard }
  | { t: "die"; p: string; n: number }
  /** Posisi seperti di ludo.ts; to -1 = dimakan */
  | { t: "pawn"; p: string; pawn: number; from: number; to: number }
  /** Urutan [lubang, isi sesudahnya] */
  | { t: "sow"; p: string; steps: [number, number][] }
  /** Jalan `die` petak dari `from`; lewat 100 memantul */
  | { t: "hop"; p: string; from: number; die: number }
  /** Naik tangga atau turun lewat ular */
  | { t: "slide"; p: string; from: number; to: number }
  /** Kartu iseng Ular Tangga. q = yang dikerjai, n = petak yang dipasangi atau angka dadu yang dipilih */
  | { t: "iseng"; p: string; card: IsengId; q: string; n: number }
  /** Pion digeser lurus ke petak lain, dan pemain mendapat kartu dari petak kado */
  | { t: "geser"; p: string; from: number; to: number }
  | { t: "kado"; p: string }
  /** Client memutar ulang tendangan ini dengan simulate() dari pitch.ts */
  | {
      t: "kick";
      p: string;
      disc: number;
      vx: number;
      vy: number;
      from: number[];
      no: number;
      /** Bola kacau yang masih berefek di sodokan ini */ magic?: Magic;
      /** Bola hantu pindah ke sini sesudahnya */ hantu?: {
        ball: number;
        x: number;
        y: number;
      };
    }
  /** Sodokan billiard; diputar ulang dengan simulate() dari table8.ts */
  | {
      t: "shot";
      p: string;
      vx: number;
      vy: number;
      /** Titik sodok, lihat Spin di table8.ts */ sx: number;
      sy: number;
      from: number[];
      no: number;
      /** Bola kacau yang masih berefek di sodokan ini */ magic?: Magic;
      /** Bola hantu pindah ke sini sesudahnya */ hantu?: {
        ball: number;
        x: number;
        y: number;
      };
    };

/** a di kiri, b di kanan */
export interface Domino {
  id: string;
  a: number;
  b: number;
}

// ---------- blackjack ----------

export interface BjHand {
  cards: PCard[];
  bet: number;
  done: boolean;
  net: number;
  result: "menang" | "kalah" | "seri" | "bust" | "blackjack" | null;
}

// ---------- mahjong ----------

/** kind 0-33, lihat tiles.ts */
export interface MjTile {
  id: string;
  kind: number;
}
export interface MjMeld {
  type: "chi" | "pon" | "kan";
  tiles: MjTile[];
  /** false = kan tertutup */ open: boolean;
}
export interface MjClaim {
  hu: boolean;
  pon: boolean;
  kan: boolean;
  /** Pilihan pasangan ubin dari tangan */ chi: string[][];
}

export interface SeatView {
  id: string;
  name: string;
  bot: boolean;
  online: boolean;
  /** Pemain asli yang sedang dimainkan otomatis */
  autopilot: boolean;
  /** Pemainnya menyalakan tombol Auto */
  auto: boolean;
  cards: number;
  called: boolean;
  /** Skor akhir siap tampil, misalnya "sisa 3" atau "1250 chip" */
  score: string;
  wins: number;
  /** Kosmetik yang dipakai pemain ini */
  worn: Outfit;
}

interface BaseView {
  turn: string;
  /** Id pemain, "house" (bandar), atau "draw" */
  winner: string | null;
  remainingMs: number;
  totalMs: number;
}

export interface CapsaView extends BaseView {
  kind: "capsa";
  hand: PCard[];
  /** Kombinasi terakhir di meja; tetap ditampilkan walau meja sudah bebas */
  table: { by: string; cards: PCard[]; type: ComboType } | null;
  /** true = tidak ada yang harus dikalahkan */
  open: boolean;
  passed: string[];
  /** Kartu yang wajib ikut di langkah pertama ronde */
  must: string | null;
}

export interface SatuMatch {
  goal: number;
  round: number;
  scores: Record<string, number>;
  /** Hasil ronde yang baru selesai, selama jeda sebelum ronde berikutnya dan di akhir. hands = isi tangan yang jadi poin */
  last: {
    p: string;
    n: number;
    hands: { id: string; cards: number; points: number; out: boolean }[];
    pauseMs: number;
  } | null;
}
export interface SatuView extends BaseView {
  kind: "satu";
  top: Card;
  color: Color;
  dir: 1 | -1;
  pending: number;
  deck: number;
  /** Kosong kecuali untuk pemilik view ini */
  hand: Card[];
  playable: string[];
  /** Kartu kembar yang bisa dilempar sekarang walau bukan giliranmu */
  jump: string[];
  mode: Mode;
  /** UNO Flip: sisi yang sedang dimainkan, sisi belakang tangan tiap pemain, dan sisi belakang tumpukan. null di mode lain */
  flip: {
    dark: boolean;
    behind: Record<string, Side[]>;
    deck: Side | null;
  } | null;
  /** Hukuman yang menunggu bukan sejumlah kartu, tapi ambil sampai dapat warnanya */
  hunt: boolean;
  /** Siapa yang jalan setelah giliran sekarang, kalau tidak ada kartu aksi */
  next: string;
  /** Pelempar +4 yang bisa kamu tantang */
  dare: string | null;
  /** Yang tersingkir di Tanpa Ampun */
  out: string[];
  /** Sisa satu kartu dan belum bilang UNO: dia berebut tombol dengan yang mau menangkapnya */
  race: string | null;
  /** Main sampai sekian poin; null = satu ronde saja */
  match: SatuMatch | null;
  drawnId: string | null;
  canDraw: boolean;
  canPass: boolean;
  canCall: boolean;
  canCatch: boolean;
}

export interface BlackjackView extends BaseView {
  kind: "blackjack";
  phase: "bet" | "play" | "dealer" | "show";
  handNo: number;
  hands: number;
  dealer: PCard[];
  /** Kartu kedua bandar masih tertutup */
  hidden: boolean;
  dealerTotal: number;
  players: {
    id: string;
    chips: number;
    bet: number;
    out: boolean;
    hands: (BjHand & { total: number; soft: boolean; active: boolean })[];
  }[];
  canBet: boolean;
  maxBet: number;
  canDouble: boolean;
  canSplit: boolean;
}

export interface JuraganView extends BaseView {
  kind: "juragan";
  theme: ThemeId;
  /** react = pemain yang diserang memutuskan mau menolak atau tidak */
  /** mini = pemain di giliran ini sedang main mesin arcade; fight = memilih gerakan melawan naga */
  phase:
    | "roll"
    | "offer"
    | "debt"
    | "rent"
    | "swap"
    | "react"
    | "trade"
    | "mini"
    | "fight";
  round: number;
  /** null = main sampai tinggal satu pemain */
  rounds: number | null;
  /** Pengali sewa; naik terus di akhir mode sampai bangkrut */
  heat: number;
  dice: [number, number] | null;
  pot: number;
  card: string | null;
  players: {
    id: string;
    pos: number;
    cash: number;
    /** cash + land + build */ worth: number;
    land: number;
    build: number;
    jailed: boolean;
    out: boolean;
    loaned: boolean;
    /** Menyimpan kartu aksi; isinya rahasia */ holding: boolean;
    /** Sewa petaknya sedang dobel */ boost: boolean;
  }[];
  /** rent untuk listrik/air = pengali jumlah dadu */
  own: { tile: number; p: string; level: number; rent: number }[];
  /**
   * from terisi = ambil alih dari pemain itu; build > 0 = membangun sampai tingkat itu di lahan sendiri.
   * price null = tidak bisa dibeli dengan uang; card = bisa diambil dengan kartu yang disimpan
   */
  offer: {
    tile: number;
    price: number | null;
    from: string | null;
    build: number;
    card: boolean;
    /** Terisi saat berhenti di Start: lahan yang boleh dibangun, pilih satu */ sites: number[];
  } | null;
  /** Pemain di giliran ini tidak sanggup bayar n; pilih jual petak atau pinjam (sekali) */
  debt: {
    n: number;
    to: string | null;
    loan: boolean;
    sell: { tile: number; price: number }[];
    auto: { tiles: number[]; total: number } | null;
  } | null;
  /** Kartu aksimu */
  hand: ActionId | null;
  /** Kartu di tanganmu bisa dipakai sekarang, sebelum lempar dadu */
  canPlay: boolean;
  /** Kena sewa dan kamu punya kartu yang bisa meringankannya */
  rent: {
    n: number;
    to: string;
    card: boolean;
    /** Yang harus dibayar nanti kalau kasbon; null = tidak bisa kasbon */ kasbon:
      number | null;
  } | null;
  /** Dapat kartu aksi baru padahal sudah menyimpan satu */
  swap: ActionId | null;
  /** Kamu diserang dan punya kartu Tolak */
  attack: {
    by: string;
    kind: "takeover" | ActionId;
    tile: number | null;
  } | null;
  canRoll: boolean;
  canTrade: boolean;
  /** Tawaran tukar petak yang sedang dijawab `to`. cash > 0 = penawar menambah uang, < 0 = meminta uang */
  trade: Trade | null;
  /** Terisi di papan hidup. tour = kamu boleh pergi ke petak mana saja sekarang */
  live: {
    cells: Cells;
    warn: number[];
    hot: number[];
    tickets: { id: string; n: number }[];
    tour: boolean;
    boss: { hp: number; max: number } | null;
    /** Bajak laut */ treasure: { tile: number; n: number } | null;
    /** Zombie */ sick: number[];
    bitten: string[];
  } | null;
  /** Mekanik khas tema, lihat juragan-khas.ts */
  khas: KhasView;
  /** Kejadian papan yang sedang berlaku, sampai putaran `until` selesai */
  news: { i: number; until: number } | null;
}
export interface Trade {
  by: string;
  to: string;
  give: number[];
  get: number[];
  cash: number;
}

export interface MahjongView extends BaseView {
  kind: "mahjong";
  hand: MjTile[];
  drawnId: string | null;
  wall: number;
  players: {
    id: string;
    wind: number;
    discards: MjTile[];
    melds: MjMeld[];
    riichi: boolean;
    /** Buangan yang direbahkan sebagai tanda riichi */ sideways: string | null;
  }[];
  last: string | null;
  lastBy: string | null;
  claiming: boolean;
  claim: MjClaim | null;
  canHu: boolean;
  /** Ubin yang boleh dibuang sambil menyatakan riichi */
  riichi: string[];
  kans: number[];
  /** Ubin yang ditunggu kalau tanganmu tinggal satu lagi */
  waits: number[];
  result: {
    hand: MjTile[];
    melds: MjMeld[];
    fans: { name: string; fan: number }[];
    from: string | null;
  } | null;
}

export interface GapleView extends BaseView {
  kind: "gaple";
  chain: Domino[];
  hand: Domino[];
  /** Ujung yang cocok untuk tiap batu; kosong kalau bukan giliranmu */
  sides: Record<string, ("l" | "r")[]>;
  /** Yang baru saja lewat karena tidak punya */
  skipped: string[];
  blocked: boolean;
}

export interface RemiView extends BaseView {
  kind: "remi";
  phase: "draw" | "discard";
  deck: number;
  top: PCard | null;
  /** Tanganmu, sudah disusun server */
  melds: PCard[][];
  rest: PCard[];
  dead: number;
  freshId: string | null;
  takenId: string | null;
  /** Kartu yang kalau dibuang langsung menutup permainan */
  closers: string[];
  reveal: { id: string; melds: PCard[][]; rest: PCard[] }[] | null;
}

export interface PokerView extends BaseView {
  kind: "poker";
  phase: "bet" | "run" | "show";
  handNo: number;
  hands: number;
  blinds: [number, number];
  board: PCard[];
  pot: number;
  high: number;
  players: {
    id: string;
    chips: number;
    bet: number;
    folded: boolean;
    dealer: boolean;
    inHand: boolean;
    won: number;
    /** Kosong kalau tertutup */
    cards: PCard[];
    name: string | null;
  }[];
  mine: string | null;
  call: number;
  raise: { min: number; max: number } | null;
}

export interface LudoView extends BaseView {
  kind: "ludo";
  phase: "roll" | "move";
  die: number | null;
  players: { id: string; color: number; pawns: number[] }[];
  movable: number[];
  canRoll: boolean;
}

export interface CongklakView extends BaseView {
  kind: "congklak";
  pits: number[];
  side: 0 | 1;
  ids: string[];
  options: number[];
}

export type XoxMode = "normal" | "hilang" | "luas";
export interface XoxView extends BaseView {
  kind: "xox";
  mode: XoxMode;
  ids: string[];
  moves: { x: number; y: number; p: number }[];
  line: [number, number][];
  score: number[];
  target: number;
  bounds: { x0: number; y0: number; x1: number; y1: number };
  /** Tanda yang akan hilang begitu pemain di giliran ini jalan */
  fading: [number, number] | null;
}

export type IsengId =
  "tukar" | "pasang" | "kebal" | "pilih" | "dorong" | "tidur" | "dobel";
export interface UlarView extends BaseView {
  kind: "ular";
  die: number | null;
  /** to > from = tangga, to < from = ular */
  jumps: { from: number; to: number }[];
  players: { id: string; pos: number }[];
  canRoll: boolean;
  /** Hanya di mode kartu iseng, lihat ular-kartu.ts */
  iseng: IsengView | null;
}
export interface IsengView {
  /** Kartumu sendiri; milik orang lain hanya jumlahnya */
  hand: IsengId[];
  players: { id: string; cards: number; kebal: boolean; tidur: boolean }[];
  /** Kepala ular kecil yang dipasang pemain */
  traps: number[];
  gifts: number[];
  /** Boleh memainkan kartu sekarang */
  canPlay: boolean;
  /** Lemparan berikutnya digandakan */
  dobel: boolean;
}

export interface BolaView extends BaseView {
  kind: "bola";
  ids: string[];
  /** Timmu: 0 menyerang ke kanan, 1 ke kiri */
  side: 0 | 1;
  /** Lihat pitch.ts */
  spots: number[];
  score: number[];
  target: number;
  /** Babak yang dimenangkan tiap tim */
  sets: number[];
  bestOf: number;
  round: number;
  /** Terisi saat formasi sedang disusun; form = formasimu dilihat dari sisi kiri, lihat pitch.ts */
  setup: { form: number[]; ready: string[] } | null;
  /** Nomor tendangan terakhir, sama dengan `no` di event kick */
  shots: number;
  /** Sisa tendangan sebelum pertandingan dihentikan */
  left: number;
}

export type MagicId = "bom" | "berat" | "licin" | "karet" | "hantu" | "emas";
/** Bola nomor berapa punya efek apa */
export type Magic = Record<number, MagicId>;
export interface GolfShot {
  p: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface GolfView extends BaseView {
  kind: "golf";
  /** Nomor lubang di HOLES (golf-rules.ts) */
  hole: number;
  /** Lubang ke berapa dari `holes` */
  no: number;
  holes: number;
  volleys: number;
  /** Yang masih membidik */
  waiting: string[];
  /** Bidikanmu yang belum dilepas */
  shot: [number, number] | null;
  players: {
    id: string;
    x: number;
    y: number;
    strokes: number;
    holed: boolean;
    total: number;
  }[];
}
export interface BolingView extends BaseView {
  kind: "boling";
  ids: string[];
  frames: number;
  /** Mulai dari 0 */
  frame: number;
  /** Nomor pin yang masih berdiri */
  standing: number[];
  /** Jumlah pin tiap lemparan, urut sesuai ids */
  rolls: number[][];
  throws: number;
}

export interface GunduView extends BaseView {
  kind: "gundu";
  ids: string[];
  side: 0 | 1;
  /** Gundu 0 dan 1 = gaco, sisanya taruhan (gundu-rules.ts) */
  balls: number[];
  got: number[];
  total: number;
  /** Gaco yang sedang jalan disentil dari garis */
  atLine: boolean;
  shots: number;
}
export interface PoolView extends BaseView {
  kind: "pool";
  ids: string[];
  side: 0 | 1;
  /** Lihat table8.ts */
  balls: number[];
  /** 0 polos, 1 belang, null belum ditentukan */
  groups: (0 | 1 | null)[];
  /** Pemain di giliran ini boleh menaruh bola putih sendiri */
  hand: "dapur" | "bebas" | null;
  /** Bola yang boleh disentuh duluan */
  targets: number[];
  nine: boolean;
  /** 9-ball: bola yang sudah dimasukkan tiap pemain di babak ini */
  got: number[];
  /** Mode kacau: jenis tiap bola menurut nomornya */
  magic: Magic | null;
  sets: number[];
  bestOf: number;
  round: number;
  /** Nomor sodokan terakhir, sama dengan `no` di event shot */
  shots: number;
}

export interface BomCard {
  id: string;
  kind: BomKind;
}
export interface BomView extends BaseView {
  kind: "bom";
  /** window = kartu yang baru dimainkan masih bisa diretur; boom = bom terbuka tanpa gunting, sebentar lagi meledak */
  phase: "turn" | "window" | "give" | "bom" | "hide" | "boom" | "sort";
  /** Pemilik giliran; turn bisa orang lain yang sedang ditunggu */
  cur: string;
  left: number;
  next: string;
  deck: number;
  bombs: number;
  /** Peluang paket teratas berisi bom menurut yang kamu tahu, 0 sampai 1 */
  /** null = tidak kelihatan, lampu mati */
  risk: number | null;
  dir: 1 | -1;
  /** Mati Lampu dan Gerbang Retur Ditutup yang sedang berlaku */
  dark: boolean;
  locked: boolean;
  /** Kejadian terakhir; n naik tiap ada yang baru */
  happened: { n: number; id: BomEventId } | null;
  /** Sekian paket lagi sampai kejadian berikutnya; null = meja tanpa kejadian */
  soon: number | null;
  hand: BomCard[];
  /** Kartu buangan terakhir, yang teratas paling belakang */
  pile: { kind: BomKind; p: string }[];
  /** off = sedang diretur; last = pemain kartu terakhir di rangkaian ini */
  pending: {
    what: "card" | "pair" | "trio";
    kind: BomKind;
    p: string;
    q: string;
    want: BomKind | null;
    off: boolean;
    last: string;
  } | null;
  canRetur: boolean;
  /** Paket yang kamu tahu isinya; at 0 = paling atas */
  known: { at: number; kind: BomKind }[];
  /** Yang sudah meledak, berurutan */
  out: string[];
  /** Kartu yang baru kamu dapat atau hilang; cuma dikirim ke kamu */
  news: {
    n: number;
    how: "open" | "got" | "lost" | "swap" | "bonus" | "seized";
    kind: BomKind | null;
    who: string;
    id: string | null;
  } | null;
}

export interface CangkulView extends BaseView {
  kind: "cangkul";
  deck: number;
  /** p kosong = kartu pembuka dari tumpukan */
  trick: { p: string; card: PCard }[];
  suit: Suit | null;
  /** Pemenang putaran yang baru selesai */
  top: string | null;
  hand: PCard[];
  /** draw = harus mencangkul, take = tumpukan habis jadi ambil kartu meja; null kalau bukan giliranmu */
  must: "play" | "draw" | "take" | null;
  playable: string[];
  /** Kartu yang baru masuk ke tanganmu */
  fresh: string[];
}

export interface TrufRound {
  targets: number[];
  took: number[];
  gains: number[];
  trump: Suit;
}
/** Semua daftar berisi dua angka urut tim: pemain ke-1 dan ke-3 tim 0, ke-2 dan ke-4 tim 1 */
export interface TrufView extends BaseView {
  kind: "truf";
  /** reveal = tebakan dibuka, shift = jumlahnya pas 13 jadi penebak tertinggi naik atau turun, trick = trik selesai, score = poin ronde */
  phase: "bid" | "reveal" | "shift" | "play" | "trick" | "score";
  /** Tim yang menang; `winner` berisi "tim-0" atau "tim-1" */
  winners: string[];
  round: number;
  rounds: number;
  score: number[];
  /** card dan bid baru terisi setelah semua orang menebak */
  players: {
    id: string;
    team: 0 | 1;
    ready: boolean;
    card: PCard | null;
    bid: number | null;
    took: number;
  }[];
  targets: number[] | null;
  took: number[];
  trump: Suit | null;
  /** Truf sudah pernah keluar, jadi boleh dipakai membuka trik */
  broken: boolean;
  trick: { p: string; card: PCard }[];
  prev: { p: string; card: PCard }[];
  /** Pemenang trik yang baru selesai */
  top: string | null;
  hand: PCard[];
  playable: string[];
  /** Kartu tebakanmu, dan kartu yang disarankan untuk menebak */
  mine: string | null;
  tip: string | null;
  history: TrufRound[];
  pauseMs: number;
}

export interface EmpatSatuHand {
  id: string;
  hand: PCard[];
  /** Lambang yang dihitung */ suit: Suit;
  value: number;
}
export interface EmpatSatuView extends BaseView {
  kind: "empatsatu";
  phase: "draw" | "discard" | "show";
  round: number;
  rounds: number;
  deck: number;
  /** Buangan tiap pemain, yang teratas paling belakang */
  players: { id: string; score: number; pile: PCard[] }[];
  /** Buangan pemain sebelumnya yang boleh kamu ambil sekarang */
  offer: PCard | null;
  /** Pemilik buangan yang bisa diambil pemain di giliran ini */
  from: string | null;
  hand: PCard[];
  suit: Suit;
  value: number;
  freshId: string | null;
  takenId: string | null;
  canClose: boolean;
  /** Tumpukan habis: ambil buangan, atau buka semua kartu */
  empty: boolean;
  /** Isi tangan semua orang setelah ronde ditutup, dari nilai tertinggi */
  result: {
    hands: EmpatSatuHand[];
    by: string;
    how: "tutup" | "pas" | "habis";
  } | null;
  history: { p: string; values: Record<string, number> }[];
  pauseMs: number;
}

/** Barang selalu berupa 5 angka, urutannya sama dengan GOODS di rempah-map.ts */
export interface RempahView extends BaseView {
  kind: "rempah";
  /** Cuma ada di Jagat Rempah, yang memakai papan dan tampilan yang sama */
  jagat?: JagatView;
  /** town dan route = menaruh kampung dan jalur awal; discard = yang kelebihan barang membuang separuh */
  /** rest = istirahat antar babak, cuma di Jagat Rempah */
  phase:
    | "town"
    | "route"
    | "roll"
    | "discard"
    | "pirate"
    | "main"
    | "trade"
    | "rest";
  goal: number;
  /** Berapa giliran sudah berjalan; dipakai untuk waktu di papan */
  turnNo: number;
  round: number;
  map: RempahMap;
  dice: [number, number] | null;
  /** Petak yang ditempati perompak, -1 = belum datang */
  pirate: number;
  deck: number;
  towns: {
    v: number;
    p: string;
    big: boolean;
    /** Sudah jadi keraton */ top: boolean;
    /** Jurusan kampung di Jagat Rempah */ job?: Job;
    /** Bengkel ternama */ famed?: boolean;
  }[];
  routes: { e: number; p: string }[];
  /** points tanpa kartu pusaka, kecuali permainannya sudah selesai */
  players: {
    id: string;
    goods: number;
    coins: number;
    fish: number;
    cards: number;
    guards: number;
    points: number;
    bonus: number;
    length: number;
    longest: boolean;
    admiral: boolean;
    /** Misinya, terbuka begitu tuntas atau permainan selesai */ quest: {
      id: QuestId;
      done: boolean;
    } | null;
    /** Banyaknya barang yang masih harus dibuang */ owes: number;
    /** Gudang Rahasia sedang berlaku */ safe: boolean;
  }[];
  /** Petak yang masih tertutup kabut. Barang dan angkanya tidak dikirim: di `map` tertulis -1 dan 0 */
  fog: number[];
  /** Pesanan raja yang terbuka; left = sisa putaran sebelum diganti */
  order: { want: Goods; left: number; can: boolean } | null;
  /** Isi laut kalau Laut hidup atau Laut ganas menyala. hit = kamu bisa memukul gurita sekarang */
  /** Petak yang sekarang tidak menghasilkan: kejadian, abu gunung, atau tikus */
  dry: number[];
  /** Empat musim, null kalau tidak menyala */
  season: Season | null;
  /** Peta penuh: sisa putaran sebelum poin terbanyak menang, 0 = belum penuh */
  full: number;
  /** Tanah hidup */
  land: Omit<Land, "idle"> | null;
  /** Demam rempah: barangnya, sisa putarannya, dan yang sudah dijual tiap pemain */
  fair: { hot: number; left: number; sold: number[] } | null;
  /** Suara per barang di Musyawarah pulau, tawaran tertinggi di Lelang tanah, dan taruhanku yang masih jalan */
  /** Pasar hidup: harga tiap barang, null kalau tidak menyala */ prices:
    number[] | null;
  /** Per barang di giliran ini: 1 sudah dibeli, -1 sudah dijual */ dealt: number[];
  poll: number[] | null;
  bid: { p: string; n: number } | null;
  ocean: (Ocean & { hit: boolean }) | null;
  hand: Goods;
  cards: { id: CardId; ready: boolean }[];
  /** Poin dari kartu pusakamu, dan milik teman setim */
  secret: number;
  /** Berapa barang sejenis untuk 1 barang lain di pasar */
  rates: Goods;
  /** Tempat yang sah, walau barangnya belum cukup */
  spots: {
    town: number[];
    city: number[];
    /** Bandar yang boleh naik jadi keraton */ palace: number[];
    route: number[];
    /** Petakku yang bisa dipanen lagi pakai ikan */ feast: number[];
    /** Petak yang boleh kupilih untuk pupuk atau sengketa */ tend: number[];
    /** Petak tujuan mengusir tikus */ rat: number[];
    expedition: number[];
  };
  /** Sisa jalur gratis dari kartu Mandor Jalan */
  free: number;
  can: {
    roll: boolean;
    end: boolean;
    jalur: boolean;
    kampung: boolean;
    bandar: boolean;
    kartu: boolean;
    offer: boolean;
    /** Mengirim barang ke teman setim */ /** Musyawarah bisa diisi sekarang */ pick: boolean;
    send: boolean;
  };
  /** Aturan tambahan di ronde ini */
  extra: Extra;
  /** Mode tim: teman setimmu, dengan isi tangan, kartu, dan misinya. Pemain ke-i ada di tim i % 2. Kosong kalau main sendiri-sendiri */
  mates: {
    id: string;
    goods: Goods;
    cards: CardId[];
    quest: { id: QuestId; have: number; n: number; done: boolean } | null;
  }[];
  /** Semua yang menang; satu orang kalau bukan mode tim */
  winners: string[];
  /** Peristiwa yang sedang berlaku, dan yang sudah diumumkan untuk putaran depan */
  now: Hap | null;
  next: Hap | null;
  /** Misi rahasiamu */
  quest: { id: QuestId; have: number; n: number; done: boolean } | null;
  /** Angin Muson berlaku di giliranmu ini */
  wind: boolean;
  /** wait = yang belum menjawab. Kalau kosong, penawar memilih salah satu dari yes */
  trade: {
    by: string;
    give: Goods;
    get: Goods;
    yes: string[];
    no: string[];
    wait: string[];
  } | null;
}

export interface JagatView {
  heroes: {
    p: string;
    at: number;
    hp: number;
    max: number;
    atk: number;
    move: number;
    level: number;
    xp: number;
    /** Pengalaman untuk level berikutnya, 0 = sudah mentok */ next: number;
    out: boolean;
    weapon: number;
    armor: number;
    potion: number;
  }[];
  monsters: {
    id: number;
    kind: Beast;
    at: number;
    hp: number;
    max: number;
    atk: number;
  }[];
  /** Yang terlihat semua orang */
  kits: {
    p: string;
    metals: number[];
    wares: number[];
    /** Level bengkel (0 = belum punya) dan barang jadi keahliannya */ level: number;
    skills: number[];
    orders: number;
    wishes: number;
    hunted: number;
    /** Petak kabut yang disingkap, dan pulau yang ditemukan pertama kali */ charted: number;
    found: number;
    /** Persen yang masih hilang waktu angka 7, dan perlindungannya */ share: number;
    by: string;
    /** Sapi yang sudah jinak */ cows: number;
  }[];
  /** Brankas bisa kubeli (bahannya belum tentu cukup) */
  vault: boolean;
  /** Gempa atau Pancaroba. swaps kosong = baru diumumkan; left = putaran sampai mulai atau sampai angkanya kembali */
  alam: {
    kind: Alam;
    area: number[];
    swaps: Swap[];
    /** Pertukaran yang akan terjadi, selama masih diumumkan */ plan: Swap[];
    left: number;
  } | null;
  /** Dua kartu teratas, cuma untuk yang sedang jalan */
  offer: CardId[];
  /** Cuaca yang sedang berlaku, atau badai yang diumumkan untuk putaran depan (on = false) */
  langit: {
    kind: Langit;
    on: boolean;
    left: number;
    /** Petak yang panennya dobel atau gagal */ tiles: number[];
  } | null;
  /** Logamku (besi, perunggu, perak, emas), barang jadi, gelar, dan pesanan kota */
  metals: number[];
  wares: number[];
  asks: { city: number; wares: number[] }[];
  /** Permintaan pasar yang terbuka; left = sisa putaran */
  wish: { city: number; good: number; n: number; left: number } | null;
  /** Petak yang akan didatangi hama putaran depan, -1 = tidak ada */
  hama: number;
  /** Kota dagang, dan kota tempat bazaar berikutnya */
  cities: City[];
  fairAt: number;
  /** Karavan semua pemain: titik yang masih harus dilewati (yang pertama = tempatnya sekarang) dan sisa putarannya */
  caravans: {
    p: string;
    city: number;
    cargo: number[];
    path: number[];
    rounds: number;
    /** Membayar pengawal, dan sudah kecurian di perjalanan ini */ guard: boolean;
    robbed: boolean;
    escort: boolean;
    safe: boolean;
  }[];
  /** Kota yang terjangkau jalurku */
  trips: {
    city: number;
    path: number[];
    rounds: number;
    bonus: number;
    /** Jalannya lewat di tepi petak perompak */ danger: boolean;
    escort: boolean;
  }[];
  /** Barang jadi yang bisa dibuat bengkelku sekarang, dan yang sudah jadi keahliannya */
  makes: number[];
  skills: number[];
  /** Putaran sampai bazaar berikutnya, 0 = sedang buka */
  bazaar: number;
  /** Tambang: sisa isi, tingkat galian, putaran sebelum runtuh (0 = buka), pemilik galian dan yang sudah bayar tingkat ini */
  /** Babak 1 sampai 3, yang belum menekan Lanjut waktu istirahat, dan kabar besar (yang terbaru paling akhir) */
  /** Petak berkabut yang wilayahnya samar terlihat: kutub atau gurun */
  haze: { c: number; kind: number }[];
  /** Sisi sungai yang masih tertutup kabut: alirannya terlihat samar */
  streams: number[];
  /** Musim sekarang; null di ronde yang mulai sebelum ada musim */
  musim: Musim | null;
  /** Kawanan sapi yang terlihat, yang bisa kujinakkan sekarang, dan muatan karavanku */
  herds: number[];
  tame: number[];
  load: number;
  /** Perompak sewaan (left = sisa giliran pemiliknya), dan petak yang bisa kututup dengan perompak sewaan */
  /** Zaman Perompak: petak tiap lanun, dan petak tujuannya. -1 = tidak ada */
  lanun: { c: number; next: number }[];
  rents: { p: string; c: number; left: number }[];
  rentable: number[];
  /** Barang tambahan untuk kartu kabar putaran ini */
  cardAdd: number;
  /** Armada yang mendekat: sisa putaran, kekuatannya, bagian dan pertahanan tiap pemain (urutan kursi), dan petaknya sekarang (-1 = belum terlihat) */
  fleet: {
    left: number;
    need: number;
    share: number[];
    guard: number[];
    at: number;
  } | null;
  /** Misi penjelajah: yang sudah menyelesaikan berurutan, dan kemajuan tiap pemain (urutan kursi) */
  quests: { id: Mission; by: string[]; at: number[] }[];
  /** Kapal semua pemain, petaknya, dan sisa giliran istirahatnya */
  ships: { p: string; c: number; rest: number }[];
  /** Petak yang bisa dilayari kapalku sekarang, petak tempat kapal baru bisa dilepas, dan kolam di bawah kapalku yang bisa dijala */
  sail: number[];
  yards: number[];
  net: boolean;
  act: number;
  waits: string[];
  news: News[];
  /** Kenapa belum bisa dibangun: `short` untuk tombolnya, `note` waktu tombolnya ditekan. null = bisa */
  why: Record<
    "kampung" | "bandar" | "keraton" | "kartu" | "galian" | "kapal" | Job,
    { short: string; note: string } | null
  >;
  /** Barang tambahan untuk tiap bangunan putaran ini, dan kenaikan berikutnya */
  /** add = tambahan yang kamu bayar, sudah termasuk tilt: geseran harga dari banyaknya bangunanmu */
  inflasi: {
    add: number;
    tilt: number;
    next: { from: number; add: number } | null;
  };
  mines: {
    c: number;
    metal: number;
    left: number;
    level: number;
    closing: number;
    digs: string[];
    paid: string[];
  }[];
  /** Tambang yang bisa kubuka galiannya, yang bisa kugali lebih dalam, bisa merekrut jagoan, dan petak yang terancam monster */
  digs: number[];
  deeps: { c: number; level: number; coins: number; cost: number[] }[];
  recruit: boolean;
  areas: number[];
  /** Sarang monster */ lairs: number[];
  /** Jembatan berbesi, jembatan yang sedang kena badai, dan jembatanku yang bisa diperkuat sekarang */
  iron: number[];
  risk: number[];
  braces: number[];
  /** Berapa kali lagi bengkelku bisa bekerja giliran ini, dan levelnya (0 = belum punya) */
  forge: number;
  smithy: number;
  /** Tujuan jagoan, monster yang bisa diserang, dan kampung yang bisa diberi jurusan */
  moves: number[];
  targets: number[];
  jobs: Record<Job, number[]>;
}

/** Satu baris obrolan; p kosong = moderator. {q} diganti nama pemain di client */
export interface ChatLine {
  n: number;
  p: string;
  text: string;
  q?: string;
}

export interface WerewolfView extends BaseView {
  kind: "werewolf";
  /** role = melihat kartu peran, dawn = kabar pagi, hunt = pemburu memilih, shot = hasilnya, verdict = hasil pemungutan suara */
  phase:
    "role" | "night" | "dawn" | "hunt" | "shot" | "talk" | "vote" | "verdict";
  day: number;
  /** Semua yang menang; kosong selama permainan jalan. `winner` berisi "warga" atau "serigala" */
  winners: string[];
  /** Peranmu sendiri */
  role: Role;
  /** Susunan peran di ronde ini; terbuka untuk semua */
  deck: Role[];
  /** role orang lain hanya terisi kalau sudah gugur, sesama serigala, atau permainan selesai */
  players: {
    id: string;
    alive: boolean;
    role: Role | null;
    /** Yang sedang dia curigai, terbuka untuk semua */ point: string | null;
    ready: boolean;
  }[];
  /** Yang boleh kamu pilih sekarang; kosong = tidak ada yang perlu dipilih */
  targets: string[];
  /** Pilihanmu: "" = lewat, null = belum memilih */
  pick: string | null;
  /** Pilihan sesama serigala malam ini */
  pack: { by: string; to: string }[];
  /** Berapa orang yang sudah memilih, dari berapa */
  done: number;
  total: number;
  /** Hasil terawanganmu */
  seen: { id: string; wolf: boolean }[];
  /** Dukun: santetnya masih ada */
  curse: boolean;
  /** Yang gugur di kabar terakhir */
  fallen: string[];
  /** Hasil pemungutan suara terakhir; to kosong = tidak memilih */
  ballot: { by: string; to: string }[];
  /** Ruang obrolanmu sekarang; null = tidak boleh bicara */
  room: "all" | "wolf" | "ghost" | null;
  lines: (ChatLine & { room: "all" | "wolf" | "ghost" })[];
  /** Hari ini sudah mengaku penerawang */
  claimed: boolean;
  /** Peranmu di baris rekap akhir: kisah tiap malam dan siang; terisi setelah selesai */
  story: { day: number; night: boolean; text: string; p: string; q: string }[];
}

export interface GambarView extends BaseView {
  kind: "gambar";
  phase: "pick" | "draw" | "reveal";
  /** Yang sedang menggambar */
  artist: string;
  round: number;
  rounds: number;
  /** Nomor gambar, dan banyaknya goresan yang sudah tercatat di server */
  pic: number;
  /** Tantangan untuk gambar ini, terbuka untuk semua */
  dare: Dare | null;
  /** Tiga pilihan kata, hanya untuk yang menggambar */
  choices: string[];
  /** Kata lengkap: untuk yang menggambar, yang sudah menebak benar, dan semua orang setelah waktunya habis */
  word: string | null;
  /** Satu isi per huruf; "" = belum dibuka, " " = spasi */
  mask: string[];
  left: number;
  limit: number;
  players: { id: string; score: number; gain: number; hit: boolean }[];
  /** hit = tebakan benar; isi tebakannya tidak pernah ikut dikirim */
  chat: (ChatLine & { hit: boolean })[];
  /** Tebakan terakhirmu nyaris benar */
  near: string | null;
  canGuess: boolean;
}
/** Paket goresan; n = nomor goresan pertama di dalamnya. all = isi lengkap, menggantikan yang ada di layar */
export interface ArtPacket {
  pic: number;
  n: number;
  ops: ArtOp[];
  all?: boolean;
}

export type CaturEnd =
  "mat" | "menyerah" | "sepakat" | "pat" | "ulang" | "limapuluh" | "kurang";
/** Petak 0 = a1, 63 = h8 */
export interface CaturView extends BaseView {
  kind: "catur";
  /** [putih, hitam] */
  ids: string[];
  /** k: 1 pion, 2 kuda, 3 gajah, 4 benteng, 5 menteri, 6 raja */
  men: { id: number; k: number; side: 0 | 1; at: number }[];
  /** [asal, tujuan, promosi atau 0]; kosong kalau bukan giliranmu */
  moves: [number, number, number][];
  last: [number, number] | null;
  /** Petak raja yang sedang diskak */
  check: number | null;
  notes: string[];
  /** Buah yang dimakan tiap sisi */
  taken: number[][];
  /** Yang sedang menawar seri */
  offer: string | null;
  canOffer: boolean;
  end: CaturEnd | null;
}

export type KapalMode = "beruntun" | "klasik" | "salvo";
export type Arm = "radar" | "bom" | "torpedo";
export interface KapalView extends BaseView {
  kind: "kapal";
  mode: KapalMode;
  phase: "setup" | "fire";
  /** Banyaknya petak yang harus dipilih di giliran ini */
  rounds: number;
  /** Laut tiap pemain. shots = tembakan lawan ke sana; spot null = letaknya masih rahasia */
  players: {
    id: string;
    ready: boolean;
    shots: { at: number; hit: boolean }[];
    ships: { spot: Ship | null; sunk: boolean }[];
    /** Senjata khusus yang belum dipakai */ arms: Arm[];
  }[];
  /** Senjata khusus yang dipakai di ronde ini */
  arms: Arm[];
  /** Hasil radarmu di laut lawan */
  seen: { at: number; ship: boolean }[];
}

/** Satu tagihan atau serangan yang menunggu jawaban */
export interface PasarAsk {
  p: string;
  q: string;
  act: PasarAct;
  /** Yang harus dibayar, 0 = bukan tagihan */
  n: number;
  /** Barang yang diincar, barang penukarnya, atau lapak yang diborong */
  card: string | null;
  give: string | null;
  g: GoodsId | null;
  /** Sedang ditolak dengan Ogah; yang ditunggu sekarang `p` */
  refused: boolean;
  /** Banyaknya Ogah yang sudah keluar */
  chain: number;
}
export interface PasarView extends BaseView {
  kind: "pasar";
  /** ask = menunggu yang ditagih, discard = kartu di tangan kebanyakan */
  phase: "turn" | "ask" | "discard";
  goal: number;
  round: number;
  /** Pemilik giliran; turn bisa orang lain yang sedang ditunggu */
  cur: string;
  plays: number;
  /** Pengali tagihan berikutnya */
  boost: number;
  deck: number;
  top: string | null;
  hand: PasarCard[];
  /** Laci dan lapak terbuka untuk semua */
  players: { id: string; cash: PasarCard[]; stalls: Stall[] }[];
  asks: PasarAsk[];
  /** Yang harus kamu jawab sekarang */
  mine: PasarAsk | null;
  /** Saran pembayaran untuk tagihanmu */
  auto: string[];
  waiting: string[];
}

/** Hasil adu jurus satu babak */
export interface DuelLast {
  round: number;
  /** card = nomor kartu di duel-cards.ts, -1 = tarik napas; worked false = siasat terpotong atau tangkisan meleset */
  sides: {
    id: string;
    card: number;
    worked: boolean;
    hurt: number;
    blocked: number;
    poisonHurt: number;
    heal: number;
    draw: number;
    discard: number;
  }[];
}
export interface DuelView extends BaseView {
  kind: "duel";
  phase: "dek" | "main";
  round: number;
  hand: number[];
  /** Jurusmu yang sudah dikunci babak ini */
  pick: number | null;
  /** Sisa dekmu, tanpa urutan */
  deck: number[];
  /** school null = belum dibuka; ready = sudah mengunci dek atau jurus */
  players: {
    id: string;
    school: SchoolId | null;
    ready: boolean;
    hp: number;
    max: number;
    energy: number;
    poison: number;
    focus: number;
    chain: boolean;
    hand: number;
    pile: number;
    used: number[];
  }[];
  last: DuelLast | null;
}

/** Nomor kartu, permata, dan pesanan ada di permata-cards.ts */
export interface PermataView extends BaseView {
  kind: "permata";
  /** drop = kotaknya kepenuhan, harus mengembalikan butir */
  phase: "turn" | "drop";
  goal: number;
  round: number;
  /** Sudah ada yang mencapai target; putaran ini diselesaikan dulu */
  last: boolean;
  trays: Pile[];
  bag: number;
  /** Perajin lalu perhiasan; yang paling kanan sedang diobral sebesar sale */
  rows: [number[], number[]];
  decks: [number, number];
  sale: [number, number];
  orders: { k: number; by: string[] }[];
  /** secret null = pesanan rahasia lawan yang belum terpenuhi */
  players: {
    id: string;
    gems: Pile;
    cut: Pile;
    perks: Perk[];
    types: Pile;
    crew: number;
    cards: number[];
    points: number;
    secret: number | null;
    paid: boolean;
  }[];
}

/** Tempat dan bangunannya ada di nelayan-data.ts */
export interface NelayanView extends BaseView {
  kind: "nelayan";
  round: number;
  rounds: number;
  /** Tempat yang sudah dibuka, urut dibukanya; pile = tambahan karena dibiarkan */
  spots: { id: PlaceId; taken: string[]; pile: Haul }[];
  /** Tempat yang masih tertutup */
  closed: number;
  players: {
    id: string;
    goods: [number, number, number];
    coin: number;
    built: BuildId[];
    first: BuildId[];
    free: number;
    men: number;
    feasts: number;
    hungry: number;
    points: number;
  }[];
  /** Makan malam terakhir */
  night: {
    round: number;
    list: {
      p: string;
      ikan: number;
      padi: number;
      short: number;
      coin: number;
    }[];
  } | null;
}

export interface BekalCard {
  id: string;
  kind: Bekal;
}
export interface BohongView extends BaseView {
  kind: "bohong";
  /** window = semua boleh menuduh; accused = sudah dituduh, belum dibuka; open = kotaknya dibuka */
  phase: "turn" | "window" | "accused" | "open";
  cur: string;
  hand: BekalCard[];
  /** Isi yang harus diakui sampai kotaknya kosong; null = bebas memilih */
  claim: Bekal | null;
  /** Yang ada di permainan ini, dan berapa lembar tiap jenis */
  kinds: Bekal[];
  copies: number;
  /** Kiriman terakhir */
  last: { p: string; n: number } | null;
  /** Banyaknya kartu di kotak */
  pile: number;
  /** Yang lewat sejak kiriman terakhir */
  passed: string[];
  /** Yang sudah bilang percaya */
  trust: string[];
  canAccuse: boolean;
  /** Terisi saat kotaknya dibuka */
  proof: {
    by: string;
    p: string;
    cards: Bekal[];
    lie: boolean;
    loser: string;
    n: number;
  } | null;
  /** Kartu yang baru kamu angkut */
  fresh: string[];
}

export interface RecehView extends BaseView {
  kind: "receh";
  phase: "answer" | "judge" | "show";
  round: number;
  goal: number;
  judge: string;
  /** Kalimat dengan ___ sebanyak pick */
  prompt: string;
  pick: number;
  hand: { id: string; text: string }[];
  /** Kartu yang sudah kamu kirim */
  sent: string[];
  /** Yang belum mengirim; kosong setelah semuanya terkumpul */
  waiting: string[];
  /** Diacak, tanpa nama. mine hanya benar di layar pengirimnya */
  answers: {
    texts: string[];
    laughs: number;
    mine: boolean;
    laughed: boolean;
  }[];
  /** Nomor jawaban pilihan juri dan pengirimnya */
  won: { at: number; p: string } | null;
  players: { id: string; score: number }[];
  /** Jatah ganti semua kartu masih ada */
  canSwap: boolean;
}

export interface PadangView extends BaseView {
  kind: "padang";
  /** pick = semua memilih bersamaan, bill = hitungan di akhir babak */
  phase: "pick" | "bill";
  round: number;
  rounds: number;
  /** Berapa kali baki sudah digeser di babak ini */
  no: number;
  /** Baki di depanmu, dan yang sudah kamu pilih (belum terlihat orang lain) */
  tray: DishCard[];
  pick: string[];
  /** Jatah Tambuah (ambil dua sekaligus) masih ada */
  extra: boolean;
  /** Sudah menekan lanjut di hitungan babak */
  ok: boolean;
  waiting: string[];
  /** Baki datang dari siapa, dan digeser ke siapa. dir 1 = ke kursi berikutnya */
  from: string;
  to: string;
  dir: number;
  last: { p: string; kinds: Dish[] }[];
  /** Isi piring terbuka untuk semua. total sudah termasuk piring yang sekarang */
  players: {
    id: string;
    plate: DishCard[];
    extra: boolean;
    scores: number[];
    total: number;
    bill: Bill;
  }[];
}

/** Hitungan akhir satu pemain Kereta Nusantara */
export interface KeretaResult {
  id: string;
  track: number;
  orders: number;
  /** r = nomor di RUTE; via = jalur lawan yang ditumpangi */
  routes: { r: number; v: number; ok: boolean; via: number | null }[];
  secret: number;
  /** Biaya menumpang, dikurangi yang diterima dari penumpang */
  ride: number;
  wilayah: number;
  wide: number;
  total: number;
}
/** Nomor kota, jalur, rute, dan pesanan ada di kereta-map.ts */
export interface KeretaView extends BaseView {
  kind: "kereta";
  /** pick = semua memilih rute awal, choose = pemilik giliran memilih rute baru */
  phase: "pick" | "turn" | "choose";
  cur: string;
  round: number;
  /** Banyaknya kartu tiap muatan */
  hand: number[];
  perons: number[][];
  deck: number;
  routeDeck: number;
  /** Pemilik tiap jalur */
  owners: string[][];
  orders: number[];
  orderDeck: number;
  /** Giliran yang tersisa setelah peluit terakhir */
  last: number | null;
  recent: { p: string; line: number } | null;
  /** Rute rahasiamu, dan yang sedang ditawarkan ke kamu */
  routes: number[];
  offer: number[];
  waiting: string[];
  canPass: boolean;
  players: {
    id: string;
    rel: number;
    routes: number;
    points: number;
    orders: number[];
  }[];
  result: KeretaResult[] | null;
}

export interface FrontDraft {
  builds: { at: number; kind: number }[];
  /** n = [infanteri, meriam, tank, pesawat] */
  moves: { from: number; to: number; n: Units }[];
  strikes: { from: number; to: number; n: number }[];
  rocket: number | null;
  /** Wilayah tempat pemberontak muncul, untuk yang sudah kehilangan semuanya */
  rise: number | null;
}
/** Satu pertempuran di laporan. by dan def nomor pemain; -1 = netral */
export interface FrontBattle {
  at: number;
  kind: "darat" | "udara" | "roket";
  by: number;
  def: number;
  lost: number;
  killed: number;
  took: boolean;
}
/** Nomor petak, pasukan, dan negara ada di front-map.ts */
export interface FrontView extends BaseView {
  kind: "front";
  phase: "orders" | "report";
  round: number;
  turns: number;
  act: number;
  event: string | null;
  land: Terrain[];
  /** Nomor pemain di tiap petak; -1 = netral */
  owner: number[];
  units: Units[];
  /** Petak yang terputus dari pasokan */
  cut: number[];
  players: {
    id: string;
    nation: number;
    points: number;
    regions: number;
    capitals: number;
    army: number;
    ready: boolean;
    traitor: boolean;
  }[];
  /** Poin untuk menang seketika */
  goal: number;
  me: {
    industry: number;
    oil: number;
    income: { industry: number; oil: number };
    spent: { industry: number; oil: number };
    draft: FrontDraft;
  } | null;
  pacts: string[][];
  /** [yang menawarkan, yang ditawari] */
  offers: string[][];
  leaving: string[][];
  whispers: { from: string; to: string; text: string; round: number }[];
  battles: FrontBattle[];
  waiting: string[];
}

/** Nomor lubang dan sudutnya ada di halma-board.ts */
export interface HalmaView extends BaseView {
  kind: "halma";
  /** Pion tiap pemain, 6 atau 10 */
  men: number;
  round: number;
  /** Urut giliran. home = pion yang sudah masuk sudut tujuan */
  players: { id: string; corner: number; pawns: number[]; home: number }[];
  last: { p: string; pawn: number; path: number[] } | null;
}

/** Petak, pagar, dan aturannya ada di labirin-board.ts */
export interface LabirinView extends BaseView {
  kind: "labirin";
  mode: string;
  n: number;
  /** Urut kursi: pemain pertama menuju baris 0. left = sisa pagar, away = langkah terpendek ke seberang */
  players: { id: string; pawn: number; left: number; away: number }[];
  fences: Fence[];
  /** from = petak asal pion, fence = nomor pagar yang baru dipasang */
  last: { p: string; from: number | null; fence: number | null } | null;
}

/** Aturan jepitnya ada di balik-board.ts */
/** Isi papannya ada di petasan-map.ts; perubahannya menyusul lewat jalur "live" */
export interface PetasanView extends BaseView {
  kind: "petasan";
  ids: string[];
  /** Ronde yang harus dimenangkan */
  target: number;
  s: Board;
}
export interface BalikView extends BaseView {
  kind: "balik";
  n: number;
  ids: string[];
  /** -1 = kosong, 0 dan 1 = keping pemain menurut ids */
  cells: number[];
  score: number[];
  /** Petak yang boleh diisi pemain yang sedang jalan */
  legal: number[];
  last: { p: string; at: number; flipped: number[] } | null;
}

/** Isi ubin dan hitungan wilayahnya ada di kampung-tiles.ts */
export interface KampungView extends BaseView {
  kind: "kampung";
  mode: string;
  /** Sawah boleh dijaga petani */
  farm: boolean;
  /** Banyaknya ubin satu permainan, dan yang masih di tumpukan */
  total: number;
  left: number;
  /** [macam, x, y, putaran], urut sesuai ditaruh */
  tiles: [number, number, number, number][];
  men: Man[];
  /** Ubin yang harus ditaruh sekarang; terlihat semua orang */
  now: number | null;
  /** Urut giliran. men = warga yang belum bertugas */
  players: { id: string; score: number; men: number }[];
  /** Ubin terakhir, dan wilayah yang jadi karenanya. men = warga yang pulang */
  last: {
    p: string;
    i: number;
    f: number | null;
    got: { p: string; n: number; t: Part; tiles: number[]; men: Man[] }[];
  } | null;
  /** Hitungan akhir untuk wilayah yang belum jadi dan sawah. i = ubin tempat warganya */
  ending: { p: string; n: number; t: Part; i: number; tiles: number }[] | null;
}

/** Titik dan garisnya ada di macanan-board.ts */
export interface MacananView extends BaseView {
  kind: "macanan";
  /** [macan, orang] */
  ids: string[];
  tigers: 1 | 2;
  /** 0 kosong, 1 orang, 2 macan */
  cells: number[];
  hand: number;
  dens: number;
  side: 0 | 1;
  /** Orang yang belum dimakan, di papan maupun di tangan */
  left: number;
  last: { from: number; to: number; eat: number[] } | null;
}
/** Titik dan lintasannya ada di surakarta-board.ts */
export interface SurakartaView extends BaseView {
  kind: "surakarta";
  ids: string[];
  /** 0 kosong, 1 = bidak ids[0], 2 = bidak ids[1] */
  cells: number[];
  last: SurakartaMove | null;
  /** Langkah berturut-turut tanpa ada yang makan */
  quiet: number;
}

export type GameView =
  | SatuView
  | CapsaView
  | BlackjackView
  | JuraganView
  | MahjongView
  | GapleView
  | RemiView
  | PokerView
  | LudoView
  | CongklakView
  | XoxView
  | UlarView
  | BolaView
  | PoolView
  | GunduView
  | GolfView
  | BolingView
  | CangkulView
  | RempahView
  | CaturView
  | KapalView
  | HalmaView
  | KampungView
  | BomView
  | WerewolfView
  | GambarView
  | TrufView
  | EmpatSatuView
  | PasarView
  | BohongView
  | RecehView
  | PadangView
  | PermataView
  | KeretaView
  | FrontView
  | MacananView
  | SurakartaView
  | LabirinView
  | BalikView
  | DuelView
  | NelayanView
  | PetasanView;

/** Rekap ronde untuk halaman hasil; urutan pemain sudah dari juara pertama */
export interface RecapView {
  ms: number;
  /** seat = nomor kursi, supaya warnanya sama dengan di meja */
  players: { id: string; name: string; score: string; seat: number }[];
  /** Satu garis per pemain, urutannya sama dengan players */
  chart: { label: string; x: string; lines: number[][] } | null;
  /** Satu angka per pemain; null = tidak ada datanya */
  rows: { label: string; v: (number | null)[]; unit?: string }[];
  /** {p} dan {q} diganti nama pemain di client */
  facts: { label: string; text: string; p: string; q: string }[];
}

export interface OpeningView {
  /** Nomor ronde, supaya "main lagi" dikenali sebagai pembuka baru */
  n: number;
  /** Kursi menurut giliran, mulai dari yang pertama jalan */
  order: string[];
  /** Yang ditunjuk dadu atau koin, dan sebutannya */
  p: string;
  role: string;
  /** Cara menentukannya; null = lempar koin kalau berdua */
  dice: [number, number] | null;
  /** Diisi kalau kartunya sendiri yang menentukan, tanpa dadu dan koin */
  why: string;
  /** Yang sudah menekan siap */
  ready: string[];
  leftMs: number;
  totalMs: number;
}

/** Yang boleh dilihat pemegang link sebelum duduk */
export interface Peek {
  gameId: GameId;
  mode: string;
  paused: boolean;
  phase: RoomView["phase"];
  maxSeats: number;
  host: string | null;
  seats: { name: string; bot: boolean }[];
}

export interface RoomView {
  code: string;
  phase: "lobby" | "playing" | "over";
  gameId: GameId;
  /** Mode atau tema dari game terpilih; "" kalau tidak punya */
  mode: string;
  /** Tingkat kesulitan semua bot di meja ini */
  level: BotLevel;
  you: string;
  host: string | null;
  minSeats: number;
  maxSeats: number;
  seats: SeatView[];
  game: GameView | null;
  /** Yang dikeluarkan host dan belum diizinkan masuk lagi */
  kicked: { id: string; name: string }[];
  events: { n: number; e: GameEvent }[];
  /** Layar pembuka: siapa mulai dan urutannya. null = permainan sudah jalan */
  opening: OpeningView | null;
  /** Server baru diperbarui: ronde ditahan sebentar sampai yang lain tersambung lagi */
  resuming: boolean;
  /** Game panjang yang sedang dijeda */
  paused: boolean;
  /** Terisi begitu ronde selesai */
  recap: RecapView | null;
  /** Yang menekan "Siap lagi" di halaman hasil */
  again: string[];
  /** Poin kosmetik dari ronde ini; null = tidak ikut, atau server tidak menyimpan apa-apa */
  prize: Prize | null;
}
