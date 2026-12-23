import { randomInt, randomUUID } from "node:crypto";
import { Room, ServerError, matchMaker, type Client, type Deferred } from "@colyseus/core";
import { GAMES, type Game } from "./games.js";
import type { GameEvent, GameId, Mode, RoomView } from "./protocol.js";
import { RuleError } from "./satu.js";

const OFFLINE_TURN_MS = 6_000;
const RECONNECT_SECONDS = 60;
const BOT_NAMES = ["Ujang", "Sari", "Bagas", "Wulan", "Togar", "Made"];
const MODES: Mode[] = ["normal", "reverse", "attack"];
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa I, O, 0, 1

const rng = () => randomInt(0, 2 ** 32) / 2 ** 32;
const cleanName = (x: unknown) =>
  (typeof x === "string" ? x : "").replace(/[\p{C}\s]+/gu, " ").trim().slice(0, 14) || "Tamu";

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
  wins: number;
}

export class CardRoom extends Room {
  // Kursi dijaga sendiri lewat maxSeats; slot ekstra memberi ruang untuk refresh/reconnect.
  maxClients = 20;
  maxMessagesPerSecond = 20;

  private gameId: GameId = "satu";
  private mode: Mode = "normal";
  private phase: RoomView["phase"] = "lobby";
  private seats: Seat[] = [];
  private game: Game | null = null;
  private rounds = 0;
  private events: { n: number; e: GameEvent }[] = [];
  private eventNo = 0;

  private turnTimer?: NodeJS.Timeout;
  private reactTimer?: NodeJS.Timeout;
  private deadline = 0;
  private turnMs = 0;
  private scheduledSeq = -1;

  async onCreate(opts: any) {
    if (MODES.includes(opts?.mode)) this.mode = opts.mode;
    for (let i = 0; i < 20; i++) {
      const code = Array.from({ length: 4 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");
      if (!(await matchMaker.query({ roomId: code })).length) { this.roomId = code; break; }
    }
    await this.setPrivate(true);

    this.onMessage("sync", (c) => this.sendView(c));
    this.onMessage("action", (c, m) => this.guard(c, (seat) => {
      if (this.phase !== "playing" || !this.game) throw new RuleError("Ronde belum mulai");
      this.done(this.game.act(seat.id, m));
    }));
    this.onMessage("mode", (c, m) => this.asHost(c, () => {
      if (this.phase === "playing" || !MODES.includes(m)) return;
      this.mode = m;
    }));
    this.onMessage("game", (c, m) => this.asHost(c, () => {
      if (this.phase === "playing" || typeof m !== "string" || !Object.hasOwn(GAMES, m)) return;
      const max = GAMES[m as GameId].maxSeats;
      if (this.seats.length > max) throw new RuleError(`Game ini maksimal ${max} pemain. Keluarkan bot dulu.`);
      this.gameId = m as GameId;
    }));
    this.onMessage("addBot", (c) => this.asHost(c, () => {
      if (this.phase === "playing") return;
      if (this.seats.length >= this.maxSeats) throw new RuleError("Meja sudah penuh");
      const name = BOT_NAMES.find((n) => !this.seats.some((s) => s.name === n)) ?? "Bot";
      this.seats.push(this.seat({ name, bot: true }));
    }));
    this.onMessage("removeBot", (c, id) => this.asHost(c, () => {
      if (this.phase === "playing") return;
      this.seats = this.seats.filter((s) => !(s.bot && s.id === id));
    }));
    this.onMessage("start", (c) => this.asHost(c, () => this.start()));
  }

  onJoin(client: Client, opts: any) {
    const pid = typeof opts?.pid === "string" && /^[\w-]{16,64}$/.test(opts.pid) ? opts.pid : null;
    if (!pid) throw new ServerError(4400, "Identitas pemain tidak valid");

    const mine = this.seats.find((s) => s.pid === pid);
    if (mine) { // refresh atau buka lagi: ambil alih kursi lama
      const old = mine.client;
      mine.name = cleanName(opts.name);
      this.bind(mine, client);
      mine.reconnection?.reject(new Error("diganti"));
      mine.reconnection = null;
      if (old) old.leave(4001);
    } else {
      if (this.phase === "playing") throw new ServerError(4403, "Ronde sedang berjalan. Coba lagi setelah selesai.");
      if (this.seats.length >= this.maxSeats) throw new ServerError(4403, "Meja sudah penuh");
      const seat = this.seat({ name: this.uniqueName(cleanName(opts.name)), pid });
      this.bind(seat, client);
      this.seats.push(seat);
    }
    this.changed(true);
  }

  onDrop(client: Client) {
    const seat = this.seatOf(client);
    if (!seat) return;
    seat.client = null;
    const r = this.allowReconnection(client, RECONNECT_SECONDS);
    seat.reconnection = r;
    r.catch(() => {}); // hasil akhirnya ditangani onReconnect / onLeave
    this.changed(true);
  }

  onReconnect(client: Client) {
    const seat = this.seats.find((s) => s.sessionId === client.sessionId);
    if (!seat) return;
    seat.reconnection = null;
    this.bind(seat, client);
    this.changed(true);
  }

  onLeave(client: Client) {
    const seat = this.seats.find((s) => s.sessionId === client.sessionId);
    if (!seat) return; // kursinya sudah diambil koneksi baru
    seat.client = null;
    seat.reconnection = null;
    seat.gone = true;
    if (this.phase !== "playing") this.seats = this.seats.filter((s) => s !== seat);
    this.changed(true);
  }

  onDispose() {
    clearTimeout(this.turnTimer);
    clearTimeout(this.reactTimer);
  }

  // ---------- kursi ----------

  private seat(x: Partial<Seat>): Seat {
    return {
      id: randomUUID().slice(0, 8), pid: null, name: "Tamu", bot: false, client: null,
      sessionId: null, reconnection: null, gone: false, wins: 0, ...x,
    };
  }

  private bind(seat: Seat, client: Client) {
    seat.client = client;
    seat.sessionId = client.sessionId;
    seat.gone = false;
  }

  private uniqueName(name: string) {
    let out = name;
    for (let i = 2; this.seats.some((s) => s.name === out); i++) out = `${name.slice(0, 11)} ${i}`;
    return out;
  }

  private seatOf(client: Client) {
    return this.seats.find((s) => s.client?.sessionId === client.sessionId);
  }

  private get maxSeats() {
    return GAMES[this.gameId].maxSeats;
  }

  private get host() {
    return this.seats.find((s) => !s.bot && s.client) ?? null;
  }

  // ---------- aksi ----------

  private guard(client: Client, fn: (seat: Seat) => void) {
    const seat = this.seatOf(client);
    if (!seat) return;
    try {
      fn(seat);
    } catch (e) {
      if (!(e instanceof RuleError)) console.error(e);
      client.send("oops", e instanceof RuleError ? e.message : "Ada error di server");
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
    if (this.seats.length < 2) throw new RuleError("Butuh minimal 2 pemain. Ajak teman atau tambah bot.");
    this.game = GAMES[this.gameId].create(this.seats.map((s) => s.id), this.mode, this.rounds++, rng);
    this.phase = "playing";
    this.events = [];
    this.scheduledSeq = -1;
    this.log([{ t: "start" }]);
  }

  /** Dipanggil setelah game berubah. */
  private done(events: GameEvent[]) {
    this.log(events);
    const winner = this.game!.winner;
    if (winner) {
      this.phase = "over";
      const w = this.seats.find((s) => s.id === winner);
      if (w) w.wins++;
    }
    this.changed();
  }

  private log(es: GameEvent[]) {
    for (const e of es) this.events.push({ n: ++this.eventNo, e });
    this.events = this.events.slice(-12);
  }

  // ---------- timer ----------

  private changed(presence = false) {
    this.schedule(presence);
    for (const c of this.clients) this.sendView(c);
  }

  private schedule(force: boolean) {
    clearTimeout(this.reactTimer);
    if (this.phase !== "playing" || !this.game) {
      clearTimeout(this.turnTimer);
      return;
    }
    this.scheduleReaction();
    if (!force && this.game.seq === this.scheduledSeq) return; // giliran belum berubah
    const sameTurn = this.game.seq === this.scheduledSeq;
    const left = this.deadline - Date.now();
    this.scheduledSeq = this.game.seq;
    clearTimeout(this.turnTimer);

    const seat = this.seats.find((s) => s.id === this.game!.turn)!;
    const auto = seat.bot || seat.gone;
    this.turnMs = GAMES[this.gameId].turnMs;
    let wait = auto ? 1100 + rng() * 900 : seat.client ? this.turnMs : OFFLINE_TURN_MS;
    // Orang lain keluar-masuk tidak boleh memperpanjang giliran yang sedang jalan
    if (sameTurn) wait = Math.min(wait, Math.max(left, 0));
    this.deadline = Date.now() + wait;
    this.turnTimer = setTimeout(() => this.timeout(seat, auto), wait);
  }

  private timeout(seat: Seat, auto: boolean) {
    if (!this.game || this.phase !== "playing" || this.game.turn !== seat.id) return;
    this.done(auto ? this.game.bot() : this.game.timeout());
  }

  /** Beri waktu manusia untuk bereaksi dulu, baru bot. */
  private scheduleReaction() {
    const game = this.game!;
    const run = game.react?.(this.seats.filter((s) => s.bot).map((s) => s.id));
    if (!run) return;
    this.reactTimer = setTimeout(() => {
      if (this.phase !== "playing" || this.game !== game) return;
      const events = run();
      if (events.length) this.done(events);
    }, 3000);
  }

  // ---------- view ----------

  private sendView(client: Client) {
    const seat = this.seatOf(client);
    if (seat) client.send("view", this.viewFor(seat));
  }

  /** Satu-satunya tempat state keluar dari server. Tangan orang lain hanya dikirim jumlahnya. */
  private viewFor(seat: Seat): RoomView {
    const g = this.game;
    return {
      code: this.roomId, phase: this.phase, gameId: this.gameId, mode: this.mode, you: seat.id,
      host: this.host?.id ?? null, maxSeats: this.maxSeats,
      seats: this.seats.map((s) => {
        return {
          id: s.id, name: s.name, bot: s.bot, online: s.bot || !!s.client, autopilot: !s.bot && s.gone,
          ...(g?.seat(s.id) ?? { cards: 0, called: false }), wins: s.wins,
        };
      }),
      game: g && this.phase !== "lobby"
        ? { ...g.view(seat.id), remainingMs: Math.max(0, this.deadline - Date.now()), totalMs: this.turnMs }
        : null,
      events: this.events,
    };
  }
}
