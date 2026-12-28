// Mini soccer: bergantian menyentil satu pion untuk menendang bola sampai gol.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import {
  BALL,
  BALL_AT,
  DISC,
  formError,
  FORMS,
  GOAL,
  kickoff,
  L,
  MAX_SPEED,
  MIN_SPEED,
  simulate,
  TEAM,
  W,
  type Form,
  type Spots,
} from "./pitch.js";
import type { BolaView, GameEvent } from "./protocol.js";

/** Berapa tendangan yang ditimbang bot, dan seberapa jauh bidikannya bisa meleset (radian) */
const AIM: Record<BotLevel, { tries: number; miss: number }> = {
  pemula: { tries: 12, miss: 0.2 },
  mudah: { tries: 12, miss: 0.2 },
  sedang: { tries: 70, miss: 0.07 },
  sulit: { tries: 150, miss: 0.015 },
};

export class Bola implements Game {
  seq = 0;
  winner: string | null = null;
  cur: number;
  spots: Spots = kickoff();
  /** Gol di babak ini */
  score = [0, 0];
  /** Babak yang dimenangkan */
  sets = [0, 0];
  /** Babak ke berapa, mulai dari 1 */
  round = 1;
  /** Tendangan di babak ini */
  kicks = 0;
  /** Supaya babak tidak berjalan selamanya; makin banyak golnya makin panjang */
  readonly maxKicks: number;
  private readonly first: number;
  /** Hanya yang benar-benar ditendang; giliran yang hangus tidak dihitung */
  shots = 0;
  lagMs = 0;
  pauseMs = 0;
  /** setup: kedua pemain menyusun formasi bersamaan, sekali di awal */
  phase: "setup" | "play" = "setup";
  forms: Form[] = [FORMS[0].form, FORMS[0].form];
  ready = [false, false];
  get clockMs() {
    return this.phase === "play" ? 25_000 : 45_000;
  }
  /** Gol atau waktu habis: hasilnya baru berlaku setelah bolanya berhenti di layar */
  private pending: "goal" | "end" | null = null;

  constructor(
    readonly ids: string[],
    readonly target: number,
    first: number,
    private rng: Rng,
    readonly bestOf = 1,
  ) {
    need(ids.length === 2, "Mini soccer untuk 2 pemain");
    this.cur = this.first = first % 2;
    this.maxKicks = 20 + 20 * target;
  }
  get turn() {
    return this.pending || this.winner || this.phase === "setup"
      ? ""
      : this.ids[this.cur];
  }
  get actors() {
    if (this.phase === "setup" && !this.winner)
      return this.ids.filter((_, p) => !this.ready[p]);
    return this.turn ? [this.turn] : [];
  }
  private setReady(p: number): GameEvent[] {
    this.ready[p] = true;
    if (!this.ready.every(Boolean)) return [];
    this.phase = "play";
    this.seq++;
    this.lagMs = 600; // pion lawan muncul dulu
    this.spots = kickoff(...(this.forms as [Form, Form]));
    return [say("{p} mulai dari tengah", this.ids[this.cur])];
  }

  act(id: string, m: any): GameEvent[] {
    if (this.phase === "setup") {
      const p = this.ids.indexOf(id);
      need(p >= 0 && m?.t === "place", "Atur posisi dulu");
      need(!this.ready[p], "Kamu sudah siap");
      const wrong = formError(m.form);
      need(!wrong, wrong);
      this.forms[p] = m.form.map((v: number) => Math.round(v * 100) / 100);
      return m.ready === true ? this.setReady(p) : [];
    }
    need(this.actors.includes(id), "Belum giliran kamu");
    need(
      m?.t === "kick" &&
        Number.isInteger(m.disc) &&
        m.disc >= 0 &&
        m.disc < TEAM,
      "Pilih pionmu dulu",
    );
    need(
      Number.isFinite(m.vx) && Number.isFinite(m.vy),
      "Arah tendangan tidak dikenal",
    );
    let { vx, vy } = m as { vx: number; vy: number };
    const s = Math.sqrt(vx * vx + vy * vy);
    need(s >= MIN_SPEED && Number.isFinite(s), "Tarik lebih jauh");
    if (s > MAX_SPEED) {
      vx *= MAX_SPEED / s;
      vy *= MAX_SPEED / s;
    }
    const disc = this.cur * TEAM + m.disc,
      from = this.spots;
    const run = simulate(from, disc, vx, vy, false);
    this.seq++;
    this.kicks++;
    this.shots++;
    this.spots = run.spots;
    this.lagMs = Math.round(run.ms) + 250;
    const ev: GameEvent[] = [
      { t: "kick", p: id, disc, vx, vy, from, no: this.shots },
    ];
    if (run.goal !== null) {
      this.score[run.goal]++;
      const own = run.goal !== this.cur;
      ev.push(
        say(
          own
            ? `{p} gol bunuh diri, ${this.score.join("-")}`
            : `{p} GOL, ${this.score.join("-")}`,
          id,
        ),
      );
      this.pending = "goal";
      this.pauseMs = this.lagMs + 1500;
      this.cur = 1 - run.goal; // yang kebobolan mulai dari tengah
      return ev;
    }
    return [...ev, ...this.pass()];
  }
  private pass(): GameEvent[] {
    if (this.kicks >= this.maxKicks) {
      this.pending = "end";
      this.pauseMs = this.lagMs + 300;
      return [say("Waktu habis")];
    }
    this.cur = 1 - this.cur;
    return [];
  }
  step(): GameEvent[] {
    this.seq++;
    this.lagMs = 0;
    const [a, b] = this.score,
      late = this.kicks >= this.maxKicks;
    this.pending = null;
    if (late || Math.max(a, b) >= this.target) {
      if (a !== b) this.sets[a > b ? 0 : 1]++;
      const [x, y] = this.sets;
      if (Math.max(x, y) * 2 > this.bestOf || this.round >= this.bestOf) {
        if (x === y) {
          this.winner = "draw";
          return [];
        }
        this.winner = this.ids[x > y ? 0 : 1];
        return [{ t: "win", p: this.winner }];
      }
      // Babak baru: gol dari nol, dan yang mulai bergantian
      const over =
        a === b
          ? say(`Babak ${this.round} seri`)
          : say(`{p} menang babak ${this.round}`, this.ids[a > b ? 0 : 1]);
      this.round++;
      this.score = [0, 0];
      this.kicks = 0;
      this.cur = (this.first + this.round - 1) % 2;
      this.lagMs = 1200;
      this.spots = kickoff(...(this.forms as [Form, Form]));
      return [over];
    }
    // Formasi hanya disusun sekali di awal; habis gol semua kembali ke susunan itu
    this.lagMs = 600;
    this.spots = kickoff(...(this.forms as [Form, Form]));
    return [say("{p} mulai dari tengah", this.ids[this.cur])];
  }
  timeout(id: string) {
    if (this.phase === "setup") return this.setReady(this.ids.indexOf(id));
    this.seq++;
    this.kicks++;
    this.lagMs = 0;
    return [say("{p} kehabisan waktu", id), ...this.pass()];
  }

  /** Mencoba beberapa puluh tendangan dan memilih yang terbaik, lalu bidikannya dibuat sedikit meleset. */
  bot(id: string, level: BotLevel = "sedang") {
    const { tries, miss } = AIM[level];
    if (this.phase === "setup") {
      const p = this.ids.indexOf(id);
      this.forms[p] = FORMS[Math.floor(this.rng() * FORMS.length)].form;
      return this.setReady(p);
    }
    const me = this.cur,
      own = me * TEAM,
      s = this.spots;
    const bx = s[BALL_AT * 2],
      by = s[BALL_AT * 2 + 1],
      gx = me ? 0 : L;
    // Makin besar makin bagus untuk tim ini
    const rate = (at: Spots) => {
      const x = at[BALL_AT * 2],
        y = at[BALL_AT * 2 + 1];
      const ahead = me ? L - x : x;
      const foe = (1 - me) * TEAM,
        gap = Math.min(
          ...[0, 1, 2, 3, 4].map((k) =>
            Math.hypot(at[(foe + k) * 2] - x, at[(foe + k) * 2 + 1] - y),
          ),
        );
      return ahead - Math.abs(y - W / 2) * 0.25 + Math.min(gap, 30) * 0.4;
    };
    let best = {
      disc: 0,
      a: me ? Math.PI : 0,
      v: MAX_SPEED * 0.6,
      r: -Infinity,
    };
    for (let k = 0; k < tries; k++) {
      const disc = k % TEAM,
        x = s[(own + disc) * 2],
        y = s[(own + disc) * 2 + 1];
      // Titik kontak di belakang bola supaya bola lari ke gawang
      const ty = GOAL[0] + 4 + this.rng() * (GOAL[1] - GOAL[0] - 8),
        d = Math.hypot(gx - bx, ty - by) || 1;
      const cx = bx - ((gx - bx) / d) * (DISC + BALL) * 0.95,
        cy = by - ((ty - by) / d) * (DISC + BALL) * 0.95;
      const a =
          Math.atan2(cy - y, cx - x) +
          (this.rng() - 0.5) * (k < 25 ? 0.05 : 0.5),
        v = MAX_SPEED * (0.45 + this.rng() * 0.55);
      const run = simulate(
        s,
        own + disc,
        Math.cos(a) * v,
        Math.sin(a) * v,
        false,
      );
      const r =
        run.goal === me
          ? 1000
          : run.goal !== null
            ? -1000
            : rate(run.spots) + (run.touched ? 6 : 0) - (disc === 0 ? 8 : 0);
      if (r > best.r) best = { disc, a, v, r };
    }
    const a = best.a + (this.rng() + this.rng() - 1) * miss,
      v = Math.min(
        MAX_SPEED,
        Math.max(MIN_SPEED + 1, best.v * (0.94 + this.rng() * 0.12)),
      );
    return this.act(id, {
      t: "kick",
      disc: best.disc,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
    });
  }
  seat(id: string) {
    return {
      cards: 0,
      called: false,
      score:
        this.bestOf > 1
          ? `${this.sets[this.ids.indexOf(id)] ?? 0} babak`
          : `${this.score[this.ids.indexOf(id)] ?? 0} gol`,
    };
  }
  view(id: string): Omit<BolaView, "remainingMs" | "totalMs"> {
    const me = this.ids.indexOf(id),
      setup = this.phase === "setup" && !this.winner;
    return {
      kind: "bola",
      turn: this.turn,
      winner: this.winner,
      ids: this.ids,
      side: this.ids.indexOf(id) === 1 ? 1 : 0,
      // Formasi lawan dirahasiakan sampai keduanya siap
      setup: setup
        ? {
            form: this.forms[Math.max(0, me)],
            ready: this.ids.filter((_, p) => this.ready[p]),
          }
        : null,
      spots: setup ? kickoff() : this.spots,
      score: this.score,
      target: this.target,
      sets: this.sets,
      bestOf: this.bestOf,
      round: this.round,
      left: this.maxKicks - this.kicks,
      shots: this.shots,
    };
  }
}
