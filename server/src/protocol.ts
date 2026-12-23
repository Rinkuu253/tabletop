// Tipe yang dipakai bersama server dan client (client hanya import type).

export type Color = "cabai" | "kunyit" | "pandan" | "telang";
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
  | { t: "win"; p: string };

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

export interface GameView {
  top: Card;
  color: Color;
  dir: 1 | -1;
  turn: string;
  pending: number;
  deck: number;
  remainingMs: number;
  totalMs: number;
  /** Kosong kecuali untuk pemilik view ini */
  hand: Card[];
  playable: string[];
  drawnId: string | null;
  canDraw: boolean;
  canPass: boolean;
  canCall: boolean;
  canCatch: boolean;
  winner: string | null;
}

export interface RoomView {
  code: string;
  phase: "lobby" | "playing" | "over";
  mode: Mode;
  you: string;
  host: string | null;
  maxSeats: number;
  seats: SeatView[];
  game: GameView | null;
  events: { n: number; e: GameEvent }[];
}
