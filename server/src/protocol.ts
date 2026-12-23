// Tipe yang dipakai bersama server dan client (client hanya import type).

export type Color = "cabai" | "kunyit" | "pandan" | "telang";
export type GameId = "satu" | "capsa";
/** Varian aturan; hanya dipakai game "satu" */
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
  | { t: "lead"; p: string };

export interface SeatView {
  id: string;
  name: string;
  bot: boolean;
  online: boolean;
  /** Pemain asli yang sedang dimainkan otomatis */
  autopilot: boolean;
  cards: number;
  called: boolean;
  wins: number;
}

interface BaseView {
  turn: string;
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

export type GameView = SatuView | CapsaView;

export interface RoomView {
  code: string;
  phase: "lobby" | "playing" | "over";
  gameId: GameId;
  mode: Mode;
  you: string;
  host: string | null;
  maxSeats: number;
  seats: SeatView[];
  game: GameView | null;
  events: { n: number; e: GameEvent }[];
}
