// Tipe yang dipakai bersama server dan client (client hanya import type).
import type { ThemeId } from "./juragan-data.js";

export type Color = "cabai" | "kunyit" | "pandan" | "telang";
export type GameId = "satu" | "capsa" | "blackjack" | "juragan" | "mahjong";
/** Varian aturan game "satu" */
export type Mode = "normal" | "reverse" | "attack";
export type Value =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "skip" | "reverse" | "draw2" | "wild" | "wild4";

export interface Card {
  id: string;
  /** null = kartu wild */
  color: Color | null;
  value: Value;
}

export type Action =
  | { t: "play"; cardId: string; color?: Color }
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
  | "single" | "pair" | "triple" | "straight" | "flush" | "fullhouse" | "four" | "straightflush";

export type CapsaAction = { t: "play"; cards: string[] } | { t: "pass" };

/** Event publik. Jangan pernah menaruh isi kartu yang ditarik di sini. */
export type GameEvent =
  | { t: "start" }
  | { t: "play"; p: string; card: Card; color: Color }
  | { t: "draw"; p: string; n: number; why: "ambil" | "hukuman" | "mesin" }
  | { t: "pass"; p: string }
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
  | { t: "card"; p: string; text: string }
  | { t: "discard"; p: string; tile: MjTile };

// ---------- blackjack ----------

export interface BjHand {
  cards: PCard[]; bet: number; done: boolean; net: number;
  result: "menang" | "kalah" | "seri" | "bust" | "blackjack" | null;
}

// ---------- mahjong ----------

/** kind 0-33, lihat tiles.ts */
export interface MjTile { id: string; kind: number }
export interface MjMeld { type: "chi" | "pon" | "kan"; tiles: MjTile[]; /** false = kan tertutup */ open: boolean }
export interface MjClaim { hu: boolean; pon: boolean; kan: boolean; /** Pilihan pasangan ubin dari tangan */ chi: string[][] }

export interface SeatView {
  id: string;
  name: string;
  bot: boolean;
  online: boolean;
  /** Pemain asli yang sedang dimainkan otomatis */
  autopilot: boolean;
  cards: number;
  called: boolean;
  /** Skor akhir siap tampil, misalnya "sisa 3" atau "1250 chip" */
  score: string;
  wins: number;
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
    id: string; chips: number; bet: number; out: boolean;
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
  phase: "roll" | "offer";
  round: number;
  rounds: number;
  dice: [number, number] | null;
  pot: number;
  card: string | null;
  players: { id: string; pos: number; cash: number; worth: number; jailed: boolean; out: boolean }[];
  own: { tile: number; p: string; level: number; rent: number }[];
  /** from terisi = ambil alih dari pemain itu */
  offer: { tile: number; price: number; from: string | null } | null;
  buildable: number[];
  canRoll: boolean;
  canBail: boolean;
}

export interface MahjongView extends BaseView {
  kind: "mahjong";
  hand: MjTile[];
  drawnId: string | null;
  wall: number;
  players: { id: string; wind: number; discards: MjTile[]; melds: MjMeld[] }[];
  last: string | null;
  lastBy: string | null;
  claiming: boolean;
  claim: MjClaim | null;
  canHu: boolean;
  kans: number[];
  /** Ubin yang ditunggu kalau tanganmu tinggal satu lagi */
  waits: number[];
  result: { hand: MjTile[]; melds: MjMeld[]; fans: { name: string; fan: number }[]; from: string | null } | null;
}

export type GameView = SatuView | CapsaView | BlackjackView | JuraganView | MahjongView;

export interface RoomView {
  code: string;
  phase: "lobby" | "playing" | "over";
  gameId: GameId;
  /** Mode atau tema dari game terpilih; "" kalau tidak punya */
  mode: string;
  you: string;
  host: string | null;
  minSeats: number;
  maxSeats: number;
  seats: SeatView[];
  game: GameView | null;
  events: { n: number; e: GameEvent }[];
}
