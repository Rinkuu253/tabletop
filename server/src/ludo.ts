// Ludo. Posisi pion: -1 kandang, 0-50 jalur umum (dihitung dari petak keluar), 51-55 jalur pulang, 56 finis.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { GameEvent, LudoView } from "./protocol.js";

export const HOME = 56,
  TRACK = 52;
/** Petak aman di jalur umum: petak keluar tiap warna dan bintang */
export const SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
export const absolute = (color: number, pos: number) =>
  (color * 13 + pos) % TRACK;

interface Player {
  id: string;
  color: number;
  pawns: number[];
}

export class Ludo implements Game {
  seq = 0;
  winner: string | null = null;
  phase: "roll" | "move" = "roll";
  die: number | null = null;
  cur: number;
  players: Player[];
  lagMs = 0;
  private sixes = 0;
  readonly clockMs = 20_000;

  constructor(
    ids: string[],
    pawns: number,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 4, "Ludo untuk 2-4 pemain");
    const colors = ids.length === 2 ? [0, 2] : [0, 1, 2, 3];
    // Satu pion sudah keluar sejak awal supaya tidak lama menunggu angka 6
    this.players = ids.map((id, i) => ({
      id,
      color: colors[i],
      pawns: Array.from({ length: pawns }, (_, k) => (k ? -1 : 0)),
    }));
    this.cur = first % ids.length;
  }
  get turn() {
    return this.players[this.cur].id;
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }
  private movable() {
    const d = this.die!;
    return this.players[this.cur].pawns.flatMap((x, i) =>
      (x === -1 ? d === 6 : x + d <= HOME) && x !== HOME ? [i] : [],
    );
  }
  private pass() {
    this.cur = (this.cur + 1) % this.players.length;
    this.sixes = 0;
    this.phase = "roll";
  }

  act(id: string, m: any): GameEvent[] {
    need(!this.winner, "Ronde sudah selesai");
    need(id === this.turn, "Belum giliran kamu");
    // seq baru naik setelah pesannya sah: kalau tidak, pesan yang ditolak mengulang waktu giliran
    if (this.phase === "roll") {
      need(m?.t === "roll", "Lempar dadu dulu");
      this.seq++;
      this.die = 1 + Math.floor(this.rng() * 6);
      this.lagMs = 450;
      const ev: GameEvent[] = [{ t: "die", p: id, n: this.die }];
      if (this.die === 6 && ++this.sixes === 3) {
        this.pass();
        return [...ev, say("{p} dapat 6 tiga kali, giliran hangus", id)];
      }
      const can = this.movable();
      if (!can.length) {
        this.pass();
        this.lagMs += 200;
        return [...ev, say(`{p} dapat ${this.die}, tidak bisa jalan`, id)];
      }
      this.phase = "move";
      // Tidak ada yang perlu dipilih kalau semua pilihan sama saja
      const pawns = this.players[this.cur].pawns;
      if (can.every((i) => pawns[i] === pawns[can[0]]))
        return [...ev, ...this.go(can[0])];
      return ev;
    }
    need(
      m?.t === "move" && this.movable().includes(m.pawn),
      "Pion itu tidak bisa jalan",
    );
    this.seq++;
    this.lagMs = 0;
    return this.go(m.pawn);
  }

  private hits(i: number, to: number) {
    const me = this.players[this.cur];
    if (to > 50) return [];
    const at = absolute(me.color, to);
    if (SAFE.includes(at)) return [];
    return this.players.flatMap((p) =>
      p === me
        ? []
        : p.pawns.flatMap((x, k) =>
            x >= 0 && x <= 50 && absolute(p.color, x) === at ? [{ p, k }] : [],
          ),
    );
  }
  private go(i: number): GameEvent[] {
    const me = this.players[this.cur],
      d = this.die!;
    const from = me.pawns[i],
      to = from === -1 ? 0 : from + d;
    const hit = this.hits(i, to);
    me.pawns[i] = to;
    this.lagMs += (from === -1 ? 1 : d) * 105 + 100;
    const ev: GameEvent[] = [{ t: "pawn", p: me.id, pawn: i, from, to }];
    for (const h of hit) {
      ev.push(
        { t: "pawn", p: h.p.id, pawn: h.k, from: h.p.pawns[h.k], to: -1 },
        say("{p} makan pion {q}", me.id, h.p.id),
      );
      h.p.pawns[h.k] = -1;
      this.lagMs += 400;
    }
    if (to === HOME) ev.push(say("{p} satu pion sampai", me.id));
    if (me.pawns.every((x) => x === HOME)) {
      this.winner = me.id;
      return [...ev, { t: "win", p: me.id }];
    }
    if (d === 6 || hit.length || to === HOME) {
      this.phase = "roll";
      if (d !== 6) this.sixes = 0;
      ev.push(say("{p} jalan lagi", me.id));
    } else this.pass();
    return ev;
  }

  /** Terbaik menurut hitungan cepat: makan, pulang, keluar kandang, lalu hindari bahaya. */
  private pick() {
    const me = this.players[this.cur],
      d = this.die!;
    const danger = (pos: number) => {
      if (pos < 0 || pos > 50 || SAFE.includes(absolute(me.color, pos)))
        return 0;
      const at = absolute(me.color, pos);
      return this.players
        .filter((p) => p !== me)
        .flatMap((p) =>
          p.pawns.map((x) =>
            x >= 0 && x <= 50
              ? (at - absolute(p.color, x) + TRACK) % TRACK
              : 99,
          ),
        )
        .filter((g) => g > 0 && g <= 6).length;
    };
    return this.movable()
      .map((i) => {
        const from = me.pawns[i],
          to = from === -1 ? 0 : from + d;
        let v = to / 20 + (danger(from) - danger(to)) * (2 + from / 15);
        for (const h of this.hits(i, to)) v += 8 + h.p.pawns[h.k] / 6;
        if (from === -1) v += 6;
        if (to === HOME) v += 5;
        else if (to > 50 && from <= 50) v += 4;
        return { i, v };
      })
      .sort((a, b) => b.v - a.v)[0].i;
  }
  timeout(id: string) {
    return this.act(
      id,
      this.phase === "roll" ? { t: "roll" } : { t: "move", pawn: this.pick() },
    );
  }
  /** Seberapa jauh pemain ini di depan lawan terdekatnya, 0-1; dihitung dari langkah yang sudah ditempuh semua pionnya */
  private lead(id: string) {
    const far = (p: Player) =>
      p.pawns.reduce((n, x) => n + (x < 0 ? -8 : x + (x === HOME ? 6 : 0)), 0);
    const me = this.players.find((p) => p.id === id)!,
      foe = Math.max(...this.players.filter((p) => p !== me).map(far));
    return this.winner === id
      ? 1
      : this.winner
        ? 0
        : 1 / (1 + Math.exp((foe - far(me)) / 25));
  }
  /** Tidak ada yang tersembunyi di ludo */
  blur() {}
  bot(id: string, level: BotLevel = "sedang") {
    if (this.phase === "roll") return this.timeout(id);
    if (slips(level, this.rng, 0.85, 0.15))
      return this.act(id, {
        t: "move",
        pawn: pickAny(this.movable(), this.rng),
      });
    if (level === "sulit")
      return this.act(
        id,
        ponder(
          this,
          id,
          this.movable().map((pawn) => ({ t: "move", pawn })),
          this.rng,
          { steps: 5000, depth: 40, score: (g) => g.lead(id) },
        ),
      );
    return this.timeout(id);
  }
  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: 0,
      called: false,
      score: p
        ? `${p.pawns.filter((x) => x === HOME).length} dari ${p.pawns.length} pion`
        : "",
    };
  }
  view(id: string): Omit<LudoView, "remainingMs" | "totalMs"> {
    const mine = this.turn === id && !this.winner;
    return {
      kind: "ludo",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      die: this.die,
      players: this.players,
      movable: mine && this.phase === "move" ? this.movable() : [],
      canRoll: mine && this.phase === "roll",
    };
  }
}
