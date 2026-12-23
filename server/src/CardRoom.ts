import { randomInt, randomUUID } from "node:crypto";
import { Room, ServerError, matchMaker, type Client, type Deferred } from "@colyseus/core";
import {
  apply, botAction, canCall, canCatch, canDraw, canPass, canPlay, newGame, RuleError, topCard, type State,
} from "./engine.js";
import type { Action, Color, GameEvent, GameView, Mode, RoomView } from "./protocol.js";

const MAX_SEATS = 6;
const TURN_MS = 25_000;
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

function parseAction(m: any): Action | null {
  if (!m || typeof m !== "object") return null;
  switch (m.t) {
    case "draw": case "pass": case "call": case "catch":
      return { t: m.t };
    case "play":
      return typeof m.cardId === "string" ? { t: "play", cardId: m.cardId, color: m.color as Color | undefined } : null;
    default:
      return null;
  }
}

export class CardRoom extends Room {
  // Kursi dijaga sendiri lewat MAX_SEATS; slot ekstra memberi ruang untuk refresh/reconnect.
  maxClients = 20;
  maxMessagesPerSecond = 20;

  private mode: Mode = "normal";
  private phase: RoomView["phase"] = "lobby";
  private seats: Seat[] = [];
  private game: State | null = null;
  private rounds = 0;
  private events: { n: number; e: GameEvent }[] = [];
  private eventNo = 0;

  private turnTimer?: NodeJS.Timeout;
  private catchTimer?: NodeJS.Timeout;
  private deadline = 0;
  private turnMs = TURN_MS;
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
      const a = parseAction(m);
      if (!a) throw new RuleError("Pesan tidak dikenal");
      this.act(seat, a);
    }));
    this.onMessage("mode", (c, m) => this.asHost(c, () => {
      if (this.phase === "playing" || !MODES.includes(m)) return;
      this.mode = m;
    }));
    this.onMessage("addBot", (c) => this.asHost(c, () => {
      if (this.phase === "playing") return;
      if (this.seats.length >= MAX_SEATS) throw new RuleError("Meja sudah penuh");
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
      if (this.seats.length >= MAX_SEATS) throw new ServerError(4403, "Meja sudah penuh");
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
    clearTimeout(this.catchTimer);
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
    this.game = newGame(this.seats.map((s) => s.id), this.mode, rng, this.rounds++);
    this.phase = "playing";
    this.events = [];
    this.scheduledSeq = -1;
    this.log([{ t: "start" }]);
  }

  private act(seat: Seat, a: Action) {
    if (this.phase !== "playing" || !this.game) throw new RuleError("Ronde belum mulai");
    const p = this.game.players.findIndex((x) => x.id === seat.id);
    if (p < 0) throw new RuleError("Kamu tidak ikut ronde ini");
    const { state, events } = apply(this.game, p, a, rng);
    this.game = state;
    this.log(events);
    if (state.winner !== null) {
      this.phase = "over";
      const id = state.players[state.winner].id;
      const w = this.seats.find((s) => s.id === id);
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
    clearTimeout(this.catchTimer);
    if (this.phase !== "playing" || !this.game) {
      clearTimeout(this.turnTimer);
      return;
    }
    this.scheduleCatch();
    if (!force && this.game.seq === this.scheduledSeq) return; // giliran belum berubah
    const sameTurn = this.game.seq === this.scheduledSeq;
    const left = this.deadline - Date.now();
    this.scheduledSeq = this.game.seq;
    clearTimeout(this.turnTimer);

    const seat = this.seats.find((s) => s.id === this.game!.players[this.game!.turn].id)!;
    const auto = seat.bot || seat.gone;
    this.turnMs = TURN_MS;
    let wait = auto ? 1100 + rng() * 900 : seat.client ? TURN_MS : OFFLINE_TURN_MS;
    // Orang lain keluar-masuk tidak boleh memperpanjang giliran yang sedang jalan
    if (sameTurn) wait = Math.min(wait, Math.max(left, 0));
    this.deadline = Date.now() + wait;
    this.turnTimer = setTimeout(() => this.timeout(seat, auto), wait);
  }

  private timeout(seat: Seat, auto: boolean) {
    if (!this.game || this.phase !== "playing") return;
    const p = this.game.players.findIndex((x) => x.id === seat.id);
    if (p !== this.game.turn) return;
    if (!auto) { // kehabisan waktu
      this.act(seat, this.game.drawnId ? { t: "pass" } : { t: "draw" });
      return;
    }
    const a = botAction(this.game, p, rng);
    if (a.t === "play" && canCall(this.game, p) && rng() < 0.8) this.act(seat, { t: "call" });
    this.act(seat, a);
  }

  /** Beri waktu manusia untuk bereaksi, lalu bot boleh menangkap. */
  private scheduleCatch() {
    const g = this.game!;
    if (g.catchable === null) return;
    const bots = this.seats.filter((s) => s.bot && s.id !== g.players[g.catchable!].id);
    if (!bots.length) return;
    this.catchTimer = setTimeout(() => {
      const bot = bots[randomInt(bots.length)];
      const p = this.game!.players.findIndex((x) => x.id === bot.id);
      if (this.phase === "playing" && p >= 0 && canCatch(this.game!, p) && rng() < 0.6) this.act(bot, { t: "catch" });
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
      code: this.roomId, phase: this.phase, mode: this.mode, you: seat.id,
      host: this.host?.id ?? null, maxSeats: MAX_SEATS,
      seats: this.seats.map((s) => {
        const pl = g?.players.find((x) => x.id === s.id);
        return {
          id: s.id, name: s.name, bot: s.bot, online: s.bot || !!s.client, autopilot: !s.bot && s.gone,
          cards: pl?.hand.length ?? 0, called: pl?.called ?? false, wins: s.wins,
        };
      }),
      game: g && this.phase !== "lobby" ? this.gameView(g, seat.id) : null,
      events: this.events,
    };
  }

  private gameView(g: State, id: string): GameView {
    const p = g.players.findIndex((x) => x.id === id);
    const me = g.players[p];
    return {
      top: topCard(g), color: g.color, dir: g.dir, turn: g.players[g.turn].id,
      pending: g.pending, deck: g.deck.length,
      remainingMs: Math.max(0, this.deadline - Date.now()), totalMs: this.turnMs,
      hand: me?.hand ?? [],
      playable: me ? me.hand.filter((c) => canPlay(g, p, c)).map((c) => c.id) : [],
      drawnId: me && g.turn === p ? g.drawnId : null,
      canDraw: !!me && canDraw(g, p), canPass: !!me && canPass(g, p),
      canCall: !!me && canCall(g, p), canCatch: !!me && canCatch(g, p),
      winner: g.winner === null ? null : g.players[g.winner].id,
    };
  }
}
