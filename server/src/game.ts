import type { BotLevel, Levels } from "./bots.js";
import type { GameEvent, GameView, RecapView } from "./protocol.js";

type Bare<T> = T extends unknown ? Omit<T, "remainingMs" | "totalMs"> : never;
export type BareView = Bare<GameView>;
export type Rng = () => number;

/** Kesalahan yang boleh ditampilkan ke pemain. */
export class RuleError extends Error {}

/** Kontrak antara room (kursi, timer, socket) dan satu game. */
export interface Game {
  /** Pemain yang ditandai sedang jalan; "" kalau semua bergerak bersamaan */
  readonly turn: string;
  /** Id pemain, "house" (bandar), atau "draw" */
  readonly winner: string | null;
  /** Semua yang sedang ditunggu. Kosong = game jalan sendiri lewat step() */
  readonly actors: string[];
  /** Naik tiap kali penantian baru dimulai; room mengulang timer karenanya */
  readonly seq: number;
  readonly clockMs: number;
  /** Jeda ekstra sebelum bot jalan, supaya animasi sempat selesai */
  readonly lagMs?: number;
  readonly pauseMs?: number;
  /** Game panjang: orang yang sedang terputus tetap diberi waktu penuh, bukan beberapa detik */
  readonly patient?: boolean;
  /** Lama meja kosong disimpan selama rondenya masih jalan */
  readonly keepMs?: number;
  /** Sedang istirahat tanpa batas waktu: orang tidak pernah kehabisan waktu, dan yang keluar tetap memegang kursinya. Host bisa melanjutkannya lewat wake() */
  readonly rests?: boolean;
  wake?(): GameEvent[];
  /** Jeda sebelum bot bereaksi di luar giliran; bawaannya 3 detik */
  readonly reactMs?: number;
  step?(): GameEvent[];
  /** Untuk game serentak yang jalan terus: room memanggil pulse() tiap tickMs, dan menyiarkan packets()-nya. actors-nya kosong */
  readonly tickMs?: number;
  pulse?(): GameEvent[];
  /** Untuk game beregu: semua yang ikut menang. `winner` diisi nama regunya */
  readonly winners?: string[];
  /** Untuk game yang dimainkan sampai semua peringkat ketahuan: id dari juara 1 ke bawah */
  readonly finishOrder?: string[];
  /** Dipanggil sebelum timer disusun: siapa yang bot, siapa yang sedang tidak tersambung, dan tingkat tiap bot */
  crew?(bots: string[], away: string[], levels?: Levels): void;
  /** Pesan cepat yang tidak mengubah tampilan meja, misalnya goresan gambar. Hasilnya dibalas ke pengirimnya saja */
  quick?(id: string, msg: any): unknown;
  /** Paket cepat yang menunggu disiarkan ke semua orang di meja; dikosongkan begitu diambil */
  packets?(): unknown[];

  /** Game bertaruh (taruhan-data.ts): chip milik tiap pemain saat ini, tidak termasuk yang sudah ditaruh di tangan yang belum selesai. Dipakai untuk mengembalikan poin */
  chips?(): Record<string, number>;

  seat(id: string): { cards: number; called: boolean; score: string };
  view(id: string): BareView;
  /** Pesan mentah dari client. Melempar RuleError kalau tidak sah. */
  act(id: string, msg: any): GameEvent[];
  timeout(id: string): GameEvent[];
  /** `level`: tingkat kesulitan bot ini, bawaannya "sedang". Tidak boleh memakai yang tidak terlihat pemain itu */
  bot(id: string, level?: BotLevel): GameEvent[];
  /** Kesempatan bot bereaksi di luar giliran */
  react?(botIds: string[], levels?: Levels): (() => GameEvent[]) | null;
  /** Rekap khusus game ini; angkanya berurutan sesuai ids. Tanpa ini room memakai hitungan umum di recap.ts */
  recap?(ids: string[]): Partial<Pick<RecapView, "chart" | "rows" | "facts">>;
}

export const say = (text: string, p = "", q = ""): GameEvent => ({
  t: "log",
  text,
  p,
  q,
});
export function need(ok: unknown, msg: string): asserts ok {
  if (!ok) throw new RuleError(msg);
}
export function shuffle<T>(xs: T[], rng: Rng): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}
