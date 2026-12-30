import { randomInt, randomUUID } from "node:crypto";
import {
  CloseCode,
  Room,
  ServerError,
  matchMaker,
  type Client,
  type Deferred,
} from "@colyseus/core";
import type { Dompet } from "./dompet.js";
import {
  botName,
  LEVEL_NAME,
  levelFor,
  levelsOf,
  type BotLevel,
  type Levels,
} from "./bots.js";
import { RuleError, shuffle, type Game } from "./game.js";
import { GAMES, hasMode } from "./games.js";
import {
  minutesOf,
  pointsFor,
  type Outfit,
  type Prize,
} from "./kosmetik-data.js";
import { Recap } from "./recap.js";
import { maxFor, minFor } from "./seats.js";
import { decode, encode, stale, type Round } from "./snapshot.js";
import type { Saved, Store } from "./store.js";
import { TARUHAN } from "./taruhan-data.js";
import type {
  GameEvent,
  GameId,
  OpeningView,
  Payout,
  Peek,
  RoomView,
} from "./protocol.js";
import { INTRO_MS, INTRO_READ_MS, INTRO_WAIT_MS } from "./protocol.js";

/** Lama layar pembuka: animasi penentuannya, lalu waktu membaca urutan main. Lebih cepat kalau semua menekan siap. */
const OFFLINE_TURN_MS = 6_000;
/** Di game panjang: kursi yang sudah pergi baru dijalankan otomatis selama ini, supaya sempat kembali */
const GONE_MS = 30_000;
const RECONNECT_SECONDS = 60;
/** Meja kosong menunggu selama ini kalau ada yang hilang tanpa pamit (browser ditutup, sinyal putus) */
const EMPTY_MS = 10 * 60_000;
/** Banyaknya stiker, dan jarak minimal antar stiker dari orang yang sama */
const STICKERS = 6,
  STICKER_MS = 900;
/** Setelah meja dihidupkan lagi: ronde menunggu yang lain selama ini sejak orang pertama kembali */
const HOLD_MS = 15_000;
/** Sisa waktu giliran paling sedikit setelah meja dihidupkan lagi */
const LEAST_MS = 10_000;
/** Kode tutup koneksi saat server mati; client tahu mejanya akan muncul lagi */
const MOVING = 4100;
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa I, O, 0, 1

const rng = () => randomInt(0, 2 ** 32) / 2 ** 32;
const cleanName = (x: unknown) =>
  (typeof x === "string" ? x : "")
    .replace(/[\p{C}\s]+/gu, " ")
    .trim()
    .slice(0, 14) || "Tamu";

let store: Store | null = null;
export const useStore = (x: Store | null) => {
  store = x;
};
/** Poin dan kosmetik; null = tidak ada tempat menyimpan, jadi tidak ada yang dibagikan */
let dompet: Dompet | null = null;
export const useDompet = (x: Dompet | null) => {
  dompet = x;
};
/** Simpanan yang sedang dihidupkan. Kuncinya acak, jadi tidak bisa ditebak lewat opsi dari client */
const reviving = new Map<string, Saved>();
/** Naikkan kalau bentuk Shell berubah; simpanan lama lalu dibuang */
const SHELL = 1;
/** Meja yang boleh dipegang satu orang sekaligus: yang rondenya sedang jalan atau dijeda */
const ACTIVE_MAX = 3;
const tables = new Set<CardRoom>();
interface Shell {
  v: number;
  gameId: GameId;
  modes: Partial<Record<GameId, string>>;
  phase: RoomView["phase"];
  eventNo: number;
  kicked: { id: string; name: string; pid: string; device: string | null }[];
  events: { n: number; e: GameEvent }[];
  seats: (Pick<
    Seat,
    "id" | "pid" | "name" | "bot" | "gone" | "device" | "wins"
  > & { on: boolean })[];
  /** Tingkat bot; simpanan dari sebelum ada pilihannya tidak memuat ini */
  level?: BotLevel;
  /** Isi rondenya (encode), rev gamenya, dan sisa waktu giliran */
  round: string | null;
  rev: number;
  left: number;
  paused?: boolean;
  /** Mode hardcore, dan siapa yang sudah setuju */
  hard?: boolean;
  agreed?: string[];
  /** Nomor ronde untuk pembagian poin, dan siapa saja yang jalan sendiri atau kehabisan waktu */
  roundId?: string;
  played?: [string, Turns][];
  champ?: { game: GameId; seat: string };
}

const TWIN = "Koleksi yang sama ikut dari browser lain di meja ini.";

/** `did` = giliran yang dijalankan sendiri, `missed` = yang habis waktu atau diteruskan otomatis */
interface Turns {
  did: number;
  missed: number;
}

interface Seat {
  id: string;
  /** Rahasia milik pemain, dipakai untuk mengambil lagi kursinya setelah refresh */
  pid: string | null;
  name: string;
  bot: boolean;
  client: Client | null;
  sessionId: string | null;
  reconnection: Deferred<Client> | null;
  /** Pemain sudah pergi; kursinya dimainkan otomatis sampai ronde selesai */
  gone: boolean;
  /** Tombol Auto: pemiliknya masih di meja, tapi giliran dimainkan bot. Sengaja tidak ikut disimpan */
  auto: boolean;
  /** Penanda browser, supaya yang dikeluarkan tidak masuk lagi lewat tab baru */
  device: string | null;
  wins: number;
  /** Kapan terakhir kirim stiker */
  stuck: number;
  /** Kosmetik yang sedang dipakai */
  worn: Outfit;
}

export class CardRoom extends Room {
  // Kursi dijaga sendiri lewat maxSeats; slot ekstra memberi ruang untuk refresh/reconnect.
  maxClients = 20;
  maxMessagesPerSecond = 20;

  private gameId: GameId = "satu";
  /** Juara ronde terakhir, untuk game yang rondenya dibuka juaranya */
  private champ?: { game: GameId; seat: string };
  /** Mode terakhir yang dipilih untuk tiap game */
  private modes: Partial<Record<GameId, string>> = {};
  /** Tingkat bot pilihan host; berlaku untuk semua bot, dan terbawa waktu ganti game */
  private botLevel: BotLevel = "sedang";
  /** Yang dikeluarkan host, sampai diizinkan lagi */
  private kicked: {
    id: string;
    name: string;
    pid: string;
    device: string | null;
  }[] = [];
  private phase: RoomView["phase"] = "lobby";
  /** Mode hardcore: tanpa bot, chipnya dari poin (taruhan-data.ts) */
  private hard = false;
  private agreed = new Set<string>();
  /** Hasil taruhan ronde yang baru selesai, tiap kursi */
  private payouts = new Map<string, Payout>();
  /** Game panjang yang dijeda: tidak ada waktu yang jalan, dan yang pergi tetap memegang kursinya */
  private paused = false;
  private seats: Seat[] = [];
  private game: Game | null = null;
  private recap: Recap | null = null;
  /** Jeda giliran pertama selama dadu pembuka diputar di layar */
  private openMs = 0;
  private again = new Set<string>();
  private opening:
    | (Omit<OpeningView, "leftMs" | "ready"> & {
        until: number;
        ready: Set<string>;
      })
    | null = null;
  private openTimer?: NodeJS.Timeout;
  /** Sampai kapan meja kosong ditunggu, dan timer untuk membubarkannya */
  private waitUntil = 0;
  private emptyTimer?: NodeJS.Timeout;
  /** Kursi yang hilang tanpa pamit (sinyal putus, tab ditutup). Selama ada, meja kosong masih ditunggu */
  private lost = new Set<string>();
  private lag = 0;
  private events: { n: number; e: GameEvent }[] = [];
  private eventNo = 0;
  private roundId = "";
  private played = new Map<string, Turns>();
  /** Poin ronde yang baru selesai, tiap kursi */
  private prizes = new Map<string, Prize>();

  /** Satu timer untuk tiap pemain yang sedang ditunggu */
  private timers = new Map<
    string,
    { at: number; auto: boolean; timer: NodeJS.Timeout }
  >();
  private stepTimer?: NodeJS.Timeout;
  private reactTimer?: NodeJS.Timeout;
  /** Detak game serentak */
  private ticker?: NodeJS.Timeout;
  /** Batas waktu penantian yang sekarang, untuk pemain yang online */
  private deadline = 0;
  private scheduledSeq = -1;

  /** Sudah diserahkan ke server lain; tidak boleh ada yang berubah lagi */
  private frozen = false;
  /** Setelah dihidupkan lagi: kursi yang belum kembali */
  private late = new Set<string>();
  /** Yang tersambung tepat sebelum pindah; ronde ditahan sampai mereka lengkap */
  private holdFor = new Set<string>();
  private holding = false;
  private holdTimer?: NodeJS.Timeout;
  private lateTimer?: NodeJS.Timeout;
  private okTimer?: NodeJS.Timeout;
  /** Sisa waktu giliran dari server sebelumnya */
  private carry: number | null = null;
  /** Kabar untuk tiap kursi yang kembali, kalau rondenya tidak bisa diteruskan */
  private sorry = new Set<string>();

  /** Menghidupkan lagi satu meja dari simpanan */
  static async restore(x: Saved) {
    const key = randomUUID();
    reviving.set(key, x);
    try {
      await matchMaker.createRoom("kartu", { revive: key });
    } finally {
      reviving.delete(key);
    }
  }

  /** opts.game: game yang dipilih di halaman depan */
  async onCreate(opts?: any) {
    this.handlers();
    tables.add(this);
    const old =
      typeof opts?.revive === "string" ? reviving.get(opts.revive) : undefined;
    if (old) {
      this.roomId = old.code;
      this.revive(old);
      await this.setPrivate(true);
      store?.keep(this);
      return;
    }
    if (typeof opts?.game === "string" && Object.hasOwn(GAMES, opts.game))
      this.gameId = opts.game as GameId;
    if (hasMode(this.gameId, opts?.mode)) this.modes[this.gameId] = opts.mode;
    for (let i = 0; i < 20; i++) {
      const code = Array.from(
        { length: 4 },
        () => CODE_CHARS[randomInt(CODE_CHARS.length)],
      ).join("");
      if (
        !store?.has(code) &&
        !(await matchMaker.query({ roomId: code })).length
      ) {
        this.roomId = code;
        break;
      }
    }
    await this.setPrivate(true);
    store?.keep(this);
  }

  private handlers() {
    this.onMessage("sync", (c) => this.sendView(c));
    this.onMessage("action", (c, m) =>
      this.guard(c, (seat) => {
        if (this.phase !== "playing" || !this.game)
          throw new RuleError("Ronde belum mulai");
        if (this.paused) throw new RuleError("Mejanya sedang dijeda");
        const waited = !this.game.rests && this.game.actors.includes(seat.id),
          since = Date.now() - (this.deadline - this.game.clockMs);
        const events = this.game.act(seat.id, m);
        seat.auto = false; // main sendiri lagi
        if (waited) {
          this.recap?.think(seat.id, since);
          this.count(seat.id, "did");
        }
        this.done(events);
      }),
    );
    // Goresan gambar dan sejenisnya: lewat jalur sendiri, tanpa mengirim ulang isi meja
    this.onMessage("live", (c, m) =>
      this.guard(c, (seat) => {
        // Game yang jalan terus tidak boleh bergerak selagi dijeda atau menunggu yang lain
        if (
          this.game?.tickMs &&
          (this.phase !== "playing" || this.paused || this.holding)
        )
          return;
        const back = this.game?.quick?.(seat.id, m);
        if (back !== undefined) c.send("live", back);
        this.relay();
      }),
    );
    this.onMessage("sticker", (c, k) =>
      this.guard(c, (seat) => {
        if (
          !Number.isInteger(k) ||
          k < 0 ||
          k >= STICKERS ||
          Date.now() - seat.stuck < STICKER_MS
        )
          return;
        seat.stuck = Date.now();
        this.broadcast("sticker", { p: seat.id, k });
      }),
    );
    // Kosmetik diganti lewat halaman koleksi; meja cukup membaca ulang yang dipakai
    this.onMessage("dress", (c) =>
      this.guard(c, (seat) => {
        this.dress(seat);
        if (seat.auto && !this.member(seat)) seat.auto = false; // keluar dari akunnya
        this.changed();
      }),
    );
    // Auto (Jagat Rempah), cuma untuk yang sudah punya akun: giliran dimainkan bot selevel antara Mudah dan Sedang. Dihitung seperti giliran terlewat
    this.onMessage("auto", (c, on) =>
      this.guard(c, (seat) => {
        if (
          this.phase !== "playing" ||
          this.gameId !== "jagat" ||
          seat.auto === !!on
        )
          return;
        if (on && !this.member(seat))
          throw new RuleError(
            "Auto khusus yang punya akun. Masuk atau daftar dulu",
          );
        seat.auto = !!on;
        this.changed();
      }),
    );
    // Jeda: siapa saja di meja boleh menekannya, supaya bisa pindah main yang lain tanpa digantikan bot
    this.onMessage("pause", (c, on) =>
      this.guard(c, () => {
        if (this.phase !== "playing" || !this.keepMs || this.paused === !!on)
          return;
        if (on) {
          this.carry = this.left;
          this.stopTimers();
          this.go();
          this.opening = null;
          this.openMs = 0;
        } else {
          // Yang belum kembali dimainkan otomatis; begitu masuk lagi, kursinya miliknya lagi
          for (const s of this.seats) if (!s.bot && !s.client) s.gone = true;
        }
        this.paused = !!on;
        this.changed();
      }),
    );
    // Istirahat antar babak: host boleh melanjutkan tanpa menunggu semua orang
    this.onMessage("wake", (c) =>
      this.guard(c, (seat) => {
        if (this.phase !== "playing" || !this.game?.rests || this.paused)
          return;
        if (seat !== this.host)
          throw new RuleError("Cuma host yang bisa melanjutkan untuk semua");
        for (const s of this.seats) if (!s.bot && !s.client) s.gone = true;
        this.done(this.game.wake!());
      }),
    );
    // Melepas kursi di meja yang dijeda. Keluar biasa tidak melepasnya
    this.onMessage("quit", (c) =>
      this.guard(c, (seat) => {
        seat.gone = true;
        this.lost.delete(seat.id);
        this.changed();
      }),
    );
    this.onMessage("ready", (c) =>
      this.guard(c, (seat) => {
        if (!this.opening) return;
        this.opening.ready.add(seat.id);
        this.changed();
      }),
    );
    this.onMessage("again", (c) =>
      this.guard(c, (seat) => {
        if (this.phase !== "over") return;
        if (!this.again.delete(seat.id)) this.again.add(seat.id);
        this.changed();
      }),
    );
    this.onMessage("hardcore", (c, on) =>
      this.asHost(c, () => {
        if (this.phase === "playing" || this.hard === !!on) return;
        if (on && (!TARUHAN[this.gameId] || !dompet))
          throw new RuleError("Game ini tidak punya mode hardcore");
        this.hard = !!on;
        this.agreed.clear();
        if (this.hard) this.seats = this.seats.filter((s) => !s.bot);
      }),
    );
    // Setiap orang harus setuju sendiri sebelum poinnya dipertaruhkan
    this.onMessage("agree", (c) =>
      this.guard(c, (seat) => {
        if (this.phase === "playing" || !this.hard) return;
        if (!this.agreed.delete(seat.id)) this.agreed.add(seat.id);
        this.changed();
      }),
    );
    this.onMessage("mode", (c, m) =>
      this.asHost(c, () => {
        if (this.phase === "playing" || !hasMode(this.gameId, m)) return;
        this.fit(maxFor(this.gameId, m));
        this.modes[this.gameId] = m;
      }),
    );
    this.onMessage("level", (c, m) =>
      this.asHost(c, () => {
        if (
          this.phase !== "playing" &&
          typeof m === "string" &&
          Object.hasOwn(LEVEL_NAME, m)
        )
          this.botLevel = m as BotLevel;
      }),
    );
    this.onMessage("game", (c, m) =>
      this.asHost(c, () => {
        if (
          this.phase === "playing" ||
          typeof m !== "string" ||
          !Object.hasOwn(GAMES, m)
        )
          return;
        const id = m as GameId,
          people = this.seats.filter((s) => !s.bot).length,
          usual = this.modes[id] ?? GAMES[id].modes[0] ?? "";
        // Kalau mode biasanya tidak muat, pakai mode pertama yang muat
        const mode =
          maxFor(id, usual) >= people
            ? usual
            : (GAMES[id].modes.find((x) => maxFor(id, x) >= people) ?? usual);
        this.fit(maxFor(id, mode));
        if (mode !== usual) this.modes[id] = mode;
        if (id !== this.gameId) {
          this.hard = false;
          this.agreed.clear();
        }
        this.gameId = id;
      }),
    );
    // Truf: yang duduk berhadapan satu tim, jadi menukar pasangan = memutar tiga kursi selain host
    this.onMessage("pairs", (c) =>
      this.asHost(c, () => {
        if (this.phase === "playing") return;
        // Tim Jalur Rempah selang-seling, dan bisa berenam: kursi selain host diacak
        if (this.gameId === "rempah") {
          const [host, ...rest] = [
              this.host!,
              ...this.seats.filter((s) => s !== this.host),
            ],
            at = this.seats.indexOf(host),
            side = () =>
              this.seats
                .filter((_, i) => i % 2 === at % 2)
                .map((s) => s.id)
                .sort()
                .join(),
            old = side();
          for (let k = 0; k < 20 && side() === old; k++) {
            this.seats = shuffle(rest, rng);
            this.seats.splice(at, 0, host);
          }
          return;
        }
        if (this.gameId !== "truf") return;
        if (this.seats.length !== 4)
          throw new RuleError("Isi dulu keempat kursinya");
        const host = this.host!,
          at = this.seats.indexOf(host),
          [a, b, d] = this.seats.filter((s) => s !== host);
        this.seats = [b, d, a];
        this.seats.splice(at, 0, host);
      }),
    );
    this.onMessage("addBot", (c) =>
      this.asHost(c, () => {
        if (this.phase === "playing") return;
        if (this.hard) throw new RuleError("Mode hardcore tidak pakai bot");
        if (this.seats.length >= this.maxSeats)
          throw new RuleError("Meja sudah penuh");
        this.addBot();
      }),
    );
    this.onMessage("removeBot", (c, id) =>
      this.asHost(c, () => {
        if (this.phase === "playing") return;
        this.seats = this.seats.filter((s) => !(s.bot && s.id === id));
      }),
    );
    this.onMessage("kick", (c, id) => this.asHost(c, () => this.kick(id)));
    this.onMessage("unkick", (c, id) =>
      this.asHost(c, () => {
        this.kicked = this.kicked.filter((k) => k.id !== id);
      }),
    );
    this.onMessage("start", (c) => this.asHost(c, () => this.start()));
  }

  onJoin(client: Client, opts: any) {
    if (this.frozen) throw new ServerError(MOVING, "Meja sedang pindah server");
    const pid =
      typeof opts?.pid === "string" && /^[\w-]{16,64}$/.test(opts.pid)
        ? opts.pid
        : null;
    if (!pid) throw new ServerError(4400, "Identitas pemain tidak valid");

    const device =
      typeof opts?.device === "string" && /^[\w-]{16,64}$/.test(opts.device)
        ? opts.device
        : null;

    const mine = this.seats.find((s) => s.pid === pid);
    // Tab lain di browser yang sama boleh kembali ke kursinya sendiri
    if (
      this.kicked.some(
        (k) => k.pid === pid || (!mine && device && k.device === device),
      )
    )
      throw new ServerError(4403, "Kamu dikeluarkan host dari meja ini.");
    if (mine) {
      // refresh atau buka lagi: ambil alih kursi lama
      const old = mine.client;
      mine.name = this.uniqueName(cleanName(opts.name), mine);
      if (device) mine.device = device;
      this.dress(mine);
      this.bind(mine, client);
      mine.reconnection?.reject(new Error("diganti"));
      mine.reconnection = null;
      if (old) old.leave(4001);
    } else {
      if (this.phase === "playing")
        throw new ServerError(
          4403,
          "Ronde sedang berjalan. Coba lagi setelah selesai.",
        );
      if (this.seats.length >= this.maxSeats)
        throw new ServerError(4403, "Meja sudah penuh");
      if (
        device &&
        [...tables].filter((t) => t !== this && t.holds(device)).length >=
          ACTIVE_MAX
      )
        throw new ServerError(
          4403,
          `Kamu sudah punya ${ACTIVE_MAX} meja aktif. Selesaikan atau lepas salah satu dulu.`,
        );
      const seat = this.seat({
        name: this.uniqueName(cleanName(opts.name)),
        pid,
        device,
      });
      this.dress(seat);
      this.bind(seat, client);
      this.seats.push(seat);
    }
    clearTimeout(this.emptyTimer);
    this.autoDispose = true;
    this.lost.delete(this.seatOf(client)?.id ?? "");
    this.back();
    this.changed();
    if (this.sorry.delete(this.seatOf(client)?.id ?? ""))
      client.send(
        "oops",
        "Gamenya baru diperbarui, jadi ronde tadi tidak bisa diteruskan. Mulai ronde baru, ya.",
      );
  }

  onDrop(client: Client) {
    if (this.frozen) return;
    const seat = this.seatOf(client);
    if (!seat) return;
    seat.client = null;
    const r = this.allowReconnection(client, RECONNECT_SECONDS);
    seat.reconnection = r;
    r.catch(() => {}); // hasil akhirnya ditangani onReconnect / onLeave
    this.changed();
  }

  onReconnect(client: Client) {
    const seat = this.seats.find((s) => s.sessionId === client.sessionId);
    if (!seat) return;
    seat.reconnection = null;
    this.bind(seat, client);
    this.lost.delete(seat.id);
    this.changed();
  }

  onLeave(client: Client, code?: number) {
    if (this.frozen) return;
    const seat = this.seats.find((s) => s.sessionId === client.sessionId);
    // Kursinya sudah diambil koneksi baru (refresh): bukan orang yang hilang
    if (!seat) return this.hold();
    if (code === CloseCode.CONSENTED) this.lost.delete(seat.id);
    else this.lost.add(seat.id);
    seat.client = null;
    seat.reconnection = null;
    if (!this.paused && !this.resting) seat.gone = true;
    if (this.phase !== "playing")
      this.seats = this.seats.filter((s) => s !== seat);
    this.hold();
    this.changed();
  }

  /** Masih ada kursi orang yang belum dilepas di ronde yang belum selesai */
  private holds(device: string) {
    return (
      this.phase === "playing" &&
      this.seats.some((s) => s.device === device && !s.gone)
    );
  }

  /** Ditunggu kalau ada yang hilang tanpa pamit, atau masih memegang kursi game panjang yang dijeda. Selain itu pamit berarti bubar */
  private hold() {
    const wanted =
      this.lost.size > 0 ||
      (!!this.keepMs && this.seats.some((s) => !s.bot && !s.gone));
    if (wanted) this.waitUntil = Date.now() + (this.keepMs || EMPTY_MS);
    else {
      this.waitUntil = 0;
      clearTimeout(this.emptyTimer);
      this.autoDispose = true;
    }
    this.waitIfEmpty();
  }

  /** Semua orang hilang: meja jangan langsung bubar, supaya yang browsernya tertutup bisa kembali. */
  private waitIfEmpty() {
    const ms = this.waitUntil - Date.now();
    if (this.clients.length || ms <= 0) return;
    this.autoDispose = false;
    clearTimeout(this.emptyTimer);
    this.emptyTimer = setTimeout(() => {
      this.autoDispose = true;
    }, ms);
  }

  /** Istirahat antar babak: kursi yang ditinggal tidak dilepas */
  private get resting() {
    return this.phase === "playing" && !!this.game?.rests;
  }

  private get keepMs() {
    return this.phase === "playing" ? (this.game?.keepMs ?? 0) : 0;
  }

  private kick(id: unknown) {
    const seat = this.seats.find((s) => s.id === id && !s.bot);
    if (!seat) return;
    if (seat === this.host)
      throw new RuleError("Kamu tidak bisa mengeluarkan diri sendiri");
    this.kicked = [
      ...this.kicked.filter((k) => k.id !== seat.id),
      { id: seat.id, name: seat.name, pid: seat.pid!, device: seat.device },
    ].slice(-20);
    const { client, reconnection } = seat;
    seat.client = seat.sessionId = seat.reconnection = null; // onLeave tidak perlu mengurusnya lagi
    seat.gone = true;
    // Di tengah ronde kursinya diteruskan bot, sama seperti orang yang keluar sendiri
    if (this.phase !== "playing")
      this.seats = this.seats.filter((s) => s !== seat);
    reconnection?.reject(new Error("dikeluarkan"));
    client?.leave(4002);
  }

  onDispose() {
    tables.delete(this);
    this.stopTimers();
    // Ditinggal semua orang di tengah ronde: chip yang tersisa dibayarkan, yang sudah di tengah hangus
    if (!this.frozen && this.phase === "playing" && this.hard) this.cashOut();
    clearTimeout(this.openTimer);
    clearTimeout(this.emptyTimer);
    for (const t of [this.holdTimer, this.lateTimer, this.okTimer])
      clearTimeout(t);
    if (!this.frozen) store?.drop(this.roomId);
  }

  // ---------- pindah server ----------

  /** Isi meja untuk disimpan. Berisi kartu semua orang dan kunci kursinya: jangan pernah dikirim ke client */
  snapshot(): string {
    const { gameId, modes, phase, eventNo, kicked, events, game, recap } = this;
    const shell: Shell = {
      v: SHELL,
      gameId,
      modes,
      level: this.botLevel,
      paused: this.paused,
      hard: this.hard,
      agreed: [...this.agreed],
      phase,
      eventNo,
      kicked,
      events,
      seats: this.seats.map(
        ({ id, pid, name, bot, gone, device, wins, client }) => ({
          id,
          pid,
          name,
          bot,
          gone,
          device,
          wins,
          on: !!client || this.holdFor.has(id),
        }),
      ),
      round:
        game && phase !== "lobby"
          ? encode({ game, recap } satisfies Round, rng)
          : null,
      rev: GAMES[gameId].rev ?? 0,
      left: this.left,
      roundId: this.roundId,
      played: [...this.played],
      champ: this.champ,
    };
    return JSON.stringify(shell);
  }

  /** Sisa waktu giliran yang sedang jalan; 0 = tidak ada yang ditunggu */
  private get left() {
    const g = this.game;
    return this.phase === "playing" &&
      g?.actors.length &&
      this.scheduledSeq === g.seq
      ? this.deadline - Date.now()
      : (this.carry ?? 0);
  }

  private revive({ state, tries, code }: Saved) {
    const s = JSON.parse(state) as Shell;
    if (s.v !== SHELL || !Object.hasOwn(GAMES, s.gameId))
      throw new Error("bentuk simpanannya sudah berubah");
    this.gameId = s.gameId;
    this.modes = Object.fromEntries(
      Object.entries(s.modes).filter(
        ([id, m]) => GAMES[id as GameId] && hasMode(id as GameId, m),
      ),
    );
    this.botLevel =
      s.level && Object.hasOwn(LEVEL_NAME, s.level) ? s.level : "sedang";
    this.phase = s.phase;
    this.hard = !!s.hard && !!TARUHAN[s.gameId];
    this.agreed = new Set(s.agreed);
    this.eventNo = s.eventNo;
    this.kicked = s.kicked;
    this.events = s.events;
    this.seats = s.seats.map(({ on, ...x }) => this.seat(x));
    for (const x of this.seats) this.dress(x);
    this.roundId = s.roundId ?? "";
    this.champ = s.champ;
    this.played = new Map(s.played);
    if (s.round) {
      // Ronde yang sudah berkali-kali dihidupkan tapi servernya mati terus: kemungkinan rondenya sendiri penyebabnya
      const bad =
        tries > 3
          ? "server mati terus"
          : stale(
              s.round,
              s.gameId,
              this.mode,
              s.seats.map((x) => x.id),
              rng,
              s.rev,
            );
      if (bad) {
        console.error(
          `Ronde ${s.gameId} di meja ${code} tidak diteruskan: ${bad}`,
        );
        if (this.phase === "playing")
          this.sorry = new Set(
            this.seats.filter((x) => !x.bot).map((x) => x.id),
          );
        if (this.phase === "playing" && this.hard)
          dompet?.settle(this.roundId, null);
        this.phase = "lobby";
        this.events = [];
        this.seats = this.seats.filter((x) => x.bot || !x.gone);
      } else {
        const { game, recap } = decode<Round>(s.round, rng);
        this.game = game;
        this.recap = recap;
        this.carry = s.left > 0 ? s.left : null;
      }
    }
    this.late = new Set(
      this.seats.filter((x) => !x.bot && !x.gone).map((x) => x.id),
    );
    this.paused = this.phase === "playing" && !!s.paused;
    this.holding = this.phase === "playing" && !this.paused;
    // Yang tadinya sudah putus tidak ikut ditunggu
    this.holdFor = new Set(s.seats.filter((x) => x.on).map((x) => x.id));
    // Yang tadinya tersambung, atau masih memegang kursinya, mungkin kembali. Kalau semuanya sudah pamit, mejanya tidak usah disimpan
    this.lost = new Set(
      s.seats.filter((x) => !x.bot && (x.on || !x.gone)).map((x) => x.id),
    );
    this.waitUntil = this.lost.size
      ? Date.now() + (this.keepMs || EMPTY_MS)
      : 0;
    this.waitIfEmpty();
    this.okTimer = setTimeout(() => store?.healthy(this.roomId), 60_000);
  }
  /** Ada yang duduk lagi setelah meja dihidupkan: hitung siapa yang masih ditunggu */
  private back() {
    if (!this.late.size && !this.holding) return;
    for (const s of this.seats)
      if (s.client) {
        this.late.delete(s.id);
        this.holdFor.delete(s.id);
      }
    if (this.holding && !this.holdFor.size) this.go();
    if (this.holding)
      this.holdTimer ??= setTimeout(() => {
        this.go();
        this.changed();
      }, HOLD_MS);
    // Sama seperti jatah menyambung lagi: yang tidak kembali dianggap pergi
    if (this.late.size)
      this.lateTimer ??= setTimeout(() => {
        const lost =
          this.paused || this.resting
            ? []
            : this.seats.filter((s) => this.late.has(s.id) && !s.client);
        this.late.clear();
        for (const s of lost) s.gone = true;
        if (this.phase !== "playing")
          this.seats = this.seats.filter((s) => !lost.includes(s));
        this.changed();
      }, RECONNECT_SECONDS * 1000);
  }
  private go() {
    clearTimeout(this.holdTimer);
    this.holding = false;
    this.holdFor.clear();
  }

  freeze() {
    this.carry = this.left; // dicatat sebelum timernya hilang
    this.stopTimers();
    this.frozen = true;
    for (const t of [
      this.openTimer,
      this.emptyTimer,
      this.holdTimer,
      this.lateTimer,
      this.okTimer,
    ])
      clearTimeout(t);
  }
  evict() {
    this.freeze();
    void this.disconnect(MOVING);
  }
  onBeforeShutdown() {
    void this.disconnect(MOVING);
  }

  // ---------- kursi ----------

  private seat(x: Partial<Seat>): Seat {
    return {
      id: randomUUID().slice(0, 8),
      pid: null,
      name: "Tamu",
      bot: false,
      client: null,
      sessionId: null,
      reconnection: null,
      gone: false,
      auto: false,
      device: null,
      wins: 0,
      stuck: 0,
      worn: {},
      ...x,
    };
  }

  private addBot() {
    this.seats.push(
      this.seat({
        name: botName(
          this.seats.map((s) => s.name),
          rng,
        ),
        bot: true,
      }),
    );
  }

  private bind(seat: Seat, client: Client) {
    seat.client = client;
    seat.sessionId = client.sessionId;
    seat.gone = false;
  }

  private dress(seat: Seat) {
    try {
      seat.worn = seat.device && dompet ? dompet.worn(seat.device) : {};
    } catch (e) {
      console.error("Kosmetik tidak terbaca:", e);
    }
  }

  /** Browser di kursi ini sedang masuk ke akun, bukan tamu */
  private member(seat: Seat) {
    try {
      return !!(seat.device && dompet?.look(seat.device).akun);
    } catch (e) {
      console.error("Akun tidak terbaca:", e);
      return false;
    }
  }

  private uniqueName(name: string, self?: Seat) {
    let out = name;
    for (let i = 2; this.seats.some((s) => s !== self && s.name === out); i++)
      out = `${name.slice(0, 11)} ${i}`;
    return out;
  }

  private seatOf(client: Client) {
    return this.seats.find((s) => s.client?.sessionId === client.sessionId);
  }

  /** Bot yang kelebihan mengalah, dari yang terakhir masuk; orang tidak pernah dikeluarkan */
  private fit(max: number) {
    if (this.seats.filter((s) => !s.bot).length > max)
      throw new RuleError(`Pilihan ini maksimal ${max} pemain`);
    while (this.seats.length > max)
      this.seats.splice(
        this.seats.findLastIndex((s) => s.bot),
        1,
      );
  }
  private get maxSeats() {
    return maxFor(this.gameId, this.mode);
  }

  private get mode() {
    return this.modes[this.gameId] ?? GAMES[this.gameId].modes[0] ?? "";
  }

  private get level() {
    return levelFor(this.gameId, this.botLevel, this.mode);
  }
  /** Kursi yang ditinggal pemiliknya tidak tercatat di sini, jadi dimainkan dengan tingkat bawaan */
  private get levels(): Levels {
    return Object.fromEntries(
      this.seats.filter((s) => s.bot).map((s) => [s.id, this.level]),
    );
  }

  private get host() {
    return this.seats.find((s) => !s.bot && s.client) ?? null;
  }

  // ---------- aksi ----------

  private guard(client: Client, fn: (seat: Seat) => void) {
    const seat = this.seatOf(client);
    if (!seat || this.frozen) return;
    try {
      fn(seat);
    } catch (e) {
      if (!(e instanceof RuleError)) console.error(e);
      client.send(
        "oops",
        e instanceof RuleError ? e.message : "Ada error di server",
      );
      this.sendView(client); // samakan lagi tampilan client
    }
  }

  private asHost(client: Client, fn: () => void) {
    this.guard(client, (seat) => {
      if (seat !== this.host) throw new RuleError("Cuma host yang bisa");
      fn();
      this.changed();
    });
  }

  private start() {
    if (this.phase === "playing") return;
    this.seats = this.seats.filter((s) => s.bot || !s.gone);
    for (const s of this.seats) s.auto = false;
    const min = minFor(this.gameId);
    const stake = this.hard ? TARUHAN[this.gameId] : undefined;
    if (stake) {
      if (this.seats.some((s) => s.bot || !s.device))
        throw new RuleError("Mode hardcore cuma untuk orang, tanpa bot");
      const waiting = this.seats.filter(
        (s) => s !== this.host && !this.agreed.has(s.id),
      );
      if (waiting.length)
        throw new RuleError(
          `${waiting.map((s) => s.name).join(", ")} belum setuju ikut taruhan`,
        );
    } else if (min === this.maxSeats)
      while (this.seats.length < min) this.addBot(); // mahjong: kursi kosong diisi bot
    if (this.seats.length < min)
      throw new RuleError(
        `Butuh minimal ${min} pemain. Ajak teman atau tambah bot.`,
      );
    const entry = GAMES[this.gameId],
      { create, opener: role } = entry;
    const champ =
      this.champ?.game === this.gameId
        ? this.seats.findIndex((s) => s.id === this.champ!.seat)
        : -1;
    const why = (champ >= 0 && entry.champ) || entry.why || "";
    const opener = typeof role === "function" ? role(this.mode) : role;
    // Seperti di meja sungguhan: jumlah dadu dihitung berurutan mulai dari kursi pertama
    // Berdua cukup lempar koin
    const dice: [number, number] | null =
      this.seats.length === 2 ? null : [1 + randomInt(6), 1 + randomInt(6)];
    const first = dice
      ? (dice[0] + dice[1] - 1) % this.seats.length
      : randomInt(2);
    const roundId = randomUUID(),
      stacks = stake
        ? dompet!.hold(
            roundId,
            this.roomId,
            this.seats.map((s) => ({
              seat: s.id,
              name: s.name,
              device: s.device!,
            })),
            stake,
          )
        : undefined;
    try {
      this.game = create(
        this.seats.map((s) => s.id),
        this.mode,
        first,
        rng,
        stacks,
        champ,
      );
    } catch (e) {
      if (stacks) dompet!.settle(roundId, null);
      throw e;
    }
    this.agreed.clear();
    this.payouts.clear();
    this.recap = new Recap(
      this.gameId,
      this.game,
      this.seats.map((s) => s.id),
    );
    this.phase = "playing";
    this.roundId = roundId;
    this.played.clear();
    this.prizes.clear();
    this.again.clear();
    this.events = [];
    this.stopTimers();
    this.log([
      { t: "start" },
      ...(opener
        ? [
            {
              t: "opener" as const,
              p: this.seats[first].id,
              dice,
              role: opener,
            },
          ]
        : []),
    ]);
    clearTimeout(this.openTimer);
    this.opening = null;
    this.openMs = 0;
    // Semua game dibuka dengan judul dan aturan; kompasnya cuma kalau ada yang diundi atau ditunjuk
    const ordered = !!(opener || why),
      rempah = this.gameId === "rempah" || this.gameId === "jagat";
    // Yang jalan pertama ditanyakan ke gamenya: di poker itu bukan dealernya
    const ids = this.seats.map((s) => s.id),
      lead = Math.max(0, ids.indexOf(this.game.turn));
    const totalMs =
      INTRO_MS.title +
      (rempah ? INTRO_MS.map : 0) +
      (ordered ? INTRO_MS.spin + INTRO_READ_MS : INTRO_WAIT_MS);
    this.openMs = totalMs;
    this.opening = {
      n: this.eventNo,
      order: ordered ? [...ids.slice(lead), ...ids.slice(0, lead)] : [],
      p: !ordered ? "" : why ? ids[lead] : ids[first],
      role: opener ?? "jalan duluan",
      dice: why || !ordered ? null : dice,
      why,
      ready: new Set(),
      until: Date.now() + totalMs,
      totalMs,
    };
    this.openTimer = setTimeout(() => {
      this.opening = null;
      this.changed();
    }, totalMs);
  }

  /** Dipanggil setelah game berubah. */
  private done(events: GameEvent[]) {
    this.log(events);
    this.recap?.add(events);
    const winner = this.game!.winner;
    if (winner) {
      this.recap?.finish(
        winner,
        (id) => this.seats.find((s) => s.id === id)?.name ?? "Pemain",
        this.game!.winners,
      );
      this.phase = "over";
      this.champ = { game: this.gameId, seat: winner };
      for (const s of this.seats)
        if (this.game!.winners?.includes(s.id) ?? s.id === winner) s.wins++;
      // Hardcore dibayar dari chipnya, tidak ditambah poin main
      if (this.hard) this.cashOut();
      else this.reward(winner);
    }
    this.relay();
    this.changed();
  }

  private count(id: string, k: keyof Turns) {
    const t = this.played.get(id) ?? { did: 0, missed: 0 };
    t[k]++;
    this.played.set(id, t);
  }

  /** Sisa chip kembali jadi poin */
  private cashOut() {
    if (!dompet || !this.roundId) return;
    try {
      this.payouts = dompet.settle(this.roundId, this.game?.chips?.() ?? null);
    } catch (e) {
      // Titipannya masih ada, jadi kembali utuh setelah meja ini bubar (Dompet.orphans)
      console.error("Taruhan tidak terbayar:", e);
    }
  }

  /** Bagikan poin kosmetik. Cuma orang yang ikut sampai selesai yang dihitung, dan bot dilewati di peringkat */
  private reward(winner: string) {
    const recap = this.recap?.view();
    if (!dompet || !recap || !this.roundId) return;
    try {
      const why = new Map<string, string>(),
        seen = new Map<string, string>(),
        real: { seat: Seat; score: string }[] = [];
      for (const { id, score } of recap.players) {
        const seat = this.seats.find((s) => s.id === id),
          t = this.played.get(id);
        if (!seat || seat.bot || seat.gone || !seat.device) continue;
        const who = dompet.who(seat.device);
        if (t && t.missed > t.did)
          why.set(
            id,
            "Lebih dari separuh giliranmu habis waktu, jadi ronde ini tidak dapat poin.",
          );
        else if (seen.has(who)) why.set(id, TWIN);
        else {
          seen.set(who, id);
          real.push({ seat, score });
        }
      }
      // Melawan diri sendiri dari tab lain bukan lawan sungguhan, dan bukan juga bot
      if (real.length === 1 && [...why.values()].includes(TWIN))
        why.set(real.pop()!.seat.id, TWIN);
      const champs = this.game!.winners ?? [winner],
        minutes = minutesOf(this.gameId, this.mode);
      // Seri, atau bandar yang menang: tidak ada juaranya
      const none = winner === "draw" || winner === "house",
        team = champs.length > 1 || !recap.players.some((p) => p.id === winner);
      const place = (i: number): number =>
        champs.includes(real[i].seat.id)
          ? 1
          : none || team
            ? 0
            : i &&
                real[i].score === real[i - 1].score &&
                !champs.includes(real[i - 1].seat.id)
              ? place(i - 1)
              : i + 1;
      const alone = real.length < 2,
        n = recap.players.filter(
          (p) => this.seats.find((s) => s.id === p.id)?.bot,
        ).length;
      // Tanpa bot sama sekali (Blackjack sendirian lawan bandar), tingkat bot di pengaturan meja tidak ikut dihitung
      const bots = {
        n,
        level:
          n && levelsOf(this.gameId, this.mode).length
            ? this.level
            : ("sama" as const),
      };
      const wins = real.map((x, i) => ({
        device: x.seat.device!,
        n: pointsFor(
          minutes,
          recap.ms,
          real.length,
          alone ? Number(champs.includes(x.seat.id)) : place(i),
          bots,
        ),
      }));
      const paid = wins.length ? dompet.pay(this.roundId, wins) : null;
      for (const x of real) {
        const got = paid?.get(x.seat.device!);
        if (got)
          this.prizes.set(
            x.seat.id,
            got.n || got.why
              ? { ...got, ...(alone && got.n ? { alone } : {}) }
              : {
                  ...got,
                  why: "Rondenya terlalu singkat, jadi tidak dapat poin.",
                },
          );
      }
      for (const [id, text] of why)
        this.prizes.set(id, {
          n: 0,
          first: false,
          total: dompet.look(this.seats.find((s) => s.id === id)!.device!)
            .points,
          why: text,
        });
    } catch (e) {
      console.error("Poin tidak terbagi:", e);
    } // hasil rondenya tetap harus tampil
  }

  private relay() {
    const xs = this.game?.packets?.() ?? [];
    for (const x of xs) this.broadcast("live", x);
    if (xs.length) store?.touch(this.roomId);
  }

  private log(es: GameEvent[]) {
    for (const e of es) this.events.push({ n: ++this.eventNo, e });
    this.events = this.events.slice(-48);
  }

  // ---------- timer ----------

  private changed() {
    if (this.frozen) return;
    store?.touch(this.roomId);
    // Semua orang yang ada di meja sudah siap: langsung mulai, dengan waktu giliran yang utuh
    const people = this.seats.filter((s) => !s.bot && s.client);
    if (
      this.opening &&
      people.length &&
      people.every((s) => this.opening!.ready.has(s.id))
    ) {
      clearTimeout(this.openTimer);
      this.opening = null;
      this.openMs = 0;
      this.stopTimers();
    }
    this.schedule();
    for (const c of this.clients) this.sendView(c);
  }

  private stopTimers() {
    for (const { timer } of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
    clearTimeout(this.stepTimer);
    clearTimeout(this.reactTimer);
    clearInterval(this.ticker);
    this.ticker = undefined;
    this.scheduledSeq = -1;
  }

  private schedule() {
    const g = this.game;
    // Tidak ada orang yang tersambung: ronde dijeda, bot tidak main sendirian
    if (this.phase !== "playing") this.paused = false;
    if (
      this.phase !== "playing" ||
      !g ||
      this.paused ||
      !this.seats.some((s) => s.client)
    )
      return this.stopTimers();
    if (this.holding) {
      // baru pindah server: tunggu yang lain dulu
      this.deadline = Date.now() + this.carried(g);
      return this.stopTimers();
    }
    clearTimeout(this.reactTimer);
    g.crew?.(
      this.seats.filter((s) => s.bot).map((s) => s.id),
      this.seats.filter((s) => !s.bot && !s.client).map((s) => s.id),
      this.levels,
    );
    if (g.tickMs) return this.beat(g);
    this.scheduleReaction();
    const now = Date.now();
    const fresh = g.seq !== this.scheduledSeq;
    if (fresh) {
      this.stopTimers();
      this.scheduleReaction();
      this.scheduledSeq = g.seq;
      this.lag = (g.lagMs ?? 0) + this.openMs;
      this.openMs = 0;
      this.deadline =
        now + (this.carry === null ? g.clockMs + this.lag : this.carried(g));
      this.carry = null;
    }
    const actors = g.actors;
    if (!actors.length) {
      if (fresh)
        this.stepTimer = setTimeout(() => {
          if (this.game === g && this.phase === "playing")
            this.safely(() => g.step!());
        }, g.pauseMs ?? 1000);
      return;
    }
    for (const [id, t] of this.timers)
      if (!actors.includes(id)) {
        clearTimeout(t.timer);
        this.timers.delete(id);
      }
    for (const id of actors) {
      const seat = this.seats.find((s) => s.id === id)!;
      const auto = seat.bot || seat.gone || seat.auto;
      const old = this.timers.get(id);
      if (g.rests && !auto) {
        if (old) {
          clearTimeout(old.timer);
          this.timers.delete(id);
        }
        continue;
      }
      if (old?.auto && auto && !(g.patient && seat.gone)) continue;
      // Orang lain keluar-masuk tidak boleh memperpanjang waktu yang sedang jalan
      // Kursi yang ditinggal di game panjang diberi jeda, dan tidak diulang dari awal tiap ada perubahan
      const slow = g.patient && seat.gone && !seat.bot;
      const at = slow
        ? Math.min(this.deadline, old?.at ?? now + this.lag + GONE_MS)
        : auto
          ? now + (fresh ? this.lag : 0) + 900 + rng() * 900
          : seat.client || g.patient
            ? this.deadline
            : Math.min(
                this.deadline,
                now + this.lag + OFFLINE_TURN_MS,
                old?.at ?? Infinity,
              );
      if (old && !old.auto && !auto && old.at === at) continue;
      if (old) clearTimeout(old.timer);
      const timer = setTimeout(
        () => {
          this.timers.delete(id);
          if (
            this.game !== g ||
            this.phase !== "playing" ||
            !g.actors.includes(id)
          )
            return;
          if (!seat.bot) this.count(id, "missed");
          this.safely(() =>
            // Chip sungguhan tidak pernah dimainkan bot: yang pergi dianggap kehabisan waktu
            auto && !this.hard
              ? g.bot(
                  id,
                  seat.bot
                    ? this.level
                    : seat.auto && !seat.gone
                      ? rng() < 0.5
                        ? "mudah"
                        : "sedang"
                      : "sedang",
                )
              : g.timeout(id),
          );
        },
        Math.max(0, at - now),
      );
      this.timers.set(id, { at, auto, timer });
    }
  }

  private beat(g: Game) {
    this.openMs = 0;
    this.carry = null;
    this.ticker ??= setInterval(() => {
      if (this.game !== g || this.phase !== "playing") return this.stopTimers();
      let events: GameEvent[];
      try {
        events = g.pulse!();
      } catch (e) {
        return this.safely(() => {
          throw e;
        });
      }
      if (events.length || g.winner) this.safely(() => events);
      else this.relay();
    }, g.tickMs);
  }

  /** Waktu giliran yang tersisa dari server sebelumnya, tapi cukup untuk melihat meja dulu */
  private carried(g: Game) {
    return this.carry === null
      ? g.clockMs
      : Math.min(g.clockMs, Math.max(this.carry, LEAST_MS));
  }

  /** Bug di satu game cukup membubarkan ronde itu, bukan mematikan server dan meja lain. */
  private safely(fn: () => GameEvent[]) {
    try {
      this.done(fn());
    } catch (e) {
      console.error(`Ronde ${this.gameId} dihentikan:`, e);
      this.stopTimers();
      this.game = null;
      this.phase = "lobby";
      for (const c of this.clients)
        c.send("oops", "Ada error di server, ronde dibatalkan");
      this.changed();
    }
  }

  /** Beri waktu manusia untuk bereaksi dulu, baru bot. */
  private scheduleReaction() {
    const game = this.game!;
    const run = game.react?.(
      this.seats.filter((s) => s.bot).map((s) => s.id),
      this.levels,
    );
    if (!run) return;
    this.reactTimer = setTimeout(() => {
      if (this.phase !== "playing" || this.game !== game) return;
      const events = run();
      if (events.length) this.done(events);
    }, game.reactMs ?? 3000);
  }

  // ---------- view ----------

  private sendView(client: Client) {
    const seat = this.seatOf(client);
    if (seat) client.send("view", this.viewFor(seat));
  }

  /** Untuk halaman undangan: cukup nama dan gamenya, tanpa id atau isi permainan */
  private stakeFor(seat: Seat): RoomView["stake"] {
    const limit = TARUHAN[this.gameId];
    if (!limit || !dompet) return null;
    let mine = { n: 0, why: null as string | null };
    if (this.hard && this.phase !== "playing" && seat.device)
      try {
        mine = dompet.bring(seat.device, limit);
      } catch (e) {
        console.error("Poin tidak terbaca:", e);
      }
    return {
      on: this.hard,
      bring: mine.n,
      why: mine.why,
      agreed: [...this.agreed],
    };
  }

  peek(): Peek {
    return {
      gameId: this.gameId,
      mode: this.mode,
      phase: this.phase,
      paused: this.paused,
      rests: this.resting,
      maxSeats: this.maxSeats,
      host: this.host?.name ?? null,
      seats: this.seats.map(({ name, bot }) => ({ name, bot })),
    };
  }

  /** Tempat state permainan keluar dari server. Tangan orang lain hanya dikirim jumlahnya. */
  private viewFor(seat: Seat): RoomView {
    const g = this.game;
    return {
      code: this.roomId,
      phase: this.phase,
      gameId: this.gameId,
      mode: this.mode,
      level: this.level,
      you: seat.id,
      host: this.host?.id ?? null,
      minSeats: minFor(this.gameId),
      maxSeats: this.maxSeats,
      seats: this.seats.map((s) => {
        return {
          id: s.id,
          name: s.name,
          bot: s.bot,
          online: s.bot || !!s.client,
          autopilot: !s.bot && s.gone,
          auto: s.auto,
          ...(g?.seat(s.id) ?? { cards: 0, called: false, score: "" }),
          wins: s.wins,
          worn: s.worn,
        };
      }),
      game:
        g && this.phase !== "lobby"
          ? {
              ...g.view(seat.id),
              remainingMs: g.rests
                ? 0
                : Math.max(0, this.deadline - Date.now()),
              totalMs: g.rests ? 0 : g.clockMs,
            }
          : null,
      kicked: this.kicked.map(({ id, name }) => ({ id, name })),
      events: this.events,
      paused: this.paused,
      rests: this.resting,
      resuming: this.phase === "playing" && this.holding,
      opening:
        this.phase === "playing" && this.opening
          ? (({ until, ready, ...o }) => ({
              ...o,
              ready: [...ready],
              leftMs: Math.max(0, until - Date.now()),
            }))(this.opening)
          : null,
      recap: this.phase === "over" ? (this.recap?.view() ?? null) : null,
      again:
        this.phase === "over"
          ? this.seats.filter((s) => this.again.has(s.id)).map((s) => s.id)
          : [],
      prize: this.phase === "over" ? (this.prizes.get(seat.id) ?? null) : null,
      payout:
        this.phase === "over" ? (this.payouts.get(seat.id) ?? null) : null,
      stake: this.stakeFor(seat),
    };
  }
}
