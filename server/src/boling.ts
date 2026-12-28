// Bowling. Bergantian satu frame tiap orang; skornya seperti bowling sungguhan.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import type { BolingView, GameEvent } from "./protocol.js";
import {
  ALL,
  BALL,
  framesOf,
  lastDone,
  MAX_ANGLE,
  simulate,
  SPOTS,
  totalOf,
  WIDE,
  type Throw,
} from "./boling-rules.js";

export const BOLING_MODES = ["5", "10"];
/** Seberapa jauh bot meleset (arah dan posisi) */
const AIM: Record<BotLevel, { miss: number; drift: number }> = {
  pemula: { miss: 0.26, drift: 13 },
  mudah: { miss: 0.26, drift: 13 },
  sedang: { miss: 0.12, drift: 7 },
  sulit: { miss: 0.035, drift: 2 },
};
/** Goyangan kecil di tiap lemparan, supaya tarikan yang sama tidak selalu jadi strike */
const WOBBLE = 0.006;

export class Boling implements Game {
  seq = 0;
  winner: string | null = null;
  lagMs = 0;
  readonly clockMs = 30_000;
  readonly frames: number;
  cur: number;
  /** Lemparan yang sudah selesai digilirkan, untuk tahu kapan satu frame habis */
  private done = 0;
  standing = ALL.slice();
  rolls: number[][];
  throws = 0;
  private strikes: number[];

  constructor(
    readonly ids: string[],
    mode: string,
    private first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 6, "Bowling untuk 2-6 pemain");
    this.frames = Number(mode) || 5;
    this.cur = first % ids.length;
    this.rolls = ids.map(() => []);
    this.strikes = ids.map(() => 0);
  }
  get turn() {
    return this.winner ? "" : this.ids[this.cur];
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }
  get frame() {
    return Math.min(this.frames - 1, Math.floor(this.done / this.ids.length));
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    need(
      m?.t === "bowl" && [m.x, m.a, m.power, m.spin].every(Number.isFinite),
      "Lemparannya tidak dikenal",
    );
    const clip = (lo: number, x: number, hi: number) =>
      Math.max(lo, Math.min(hi, x));
    const t: Throw = {
      x: clip(BALL, m.x, WIDE - BALL),
      power: clip(0, m.power, 1),
      spin: clip(-1, Math.round(m.spin), 1),
      a:
        clip(-MAX_ANGLE, m.a, MAX_ANGLE) +
        (this.rng() + this.rng() - 1) * WOBBLE,
    };
    const from = this.standing,
      run = simulate(from, t, false);
    this.lagMs = Math.round(run.ms) + 1400;
    return this.score(
      run.felled,
      [{ t: "boling", p: id, ...t, from, no: this.throws + 1 }],
      run.gutter,
    );
  }
  timeout(_id: string) {
    this.lagMs = 0;
    return this.score([], [say("{p} kehabisan waktu", this.turn)], false);
  }

  private score(
    felled: number[],
    ev: GameEvent[],
    gutter: boolean,
  ): GameEvent[] {
    const id = this.turn,
      i = this.cur,
      mine = this.rolls[i],
      n = felled.length;
    const fresh = this.standing.length === 10;
    this.seq++;
    this.throws++;
    mine.push(n);
    this.standing = this.standing.filter((k) => !felled.includes(k));
    if (!this.standing.length) {
      if (fresh) {
        this.strikes[i]++;
        ev.push(say("STRIKE! {p} merobohkan semuanya", id));
      } else ev.push(say("SPARE! {p} menghabiskan sisanya", id));
    } else
      ev.push(
        say(gutter && !n ? "{p} masuk got" : `{p} merobohkan ${n} pin`, id),
      );
    const last = this.frame === this.frames - 1,
      mineNow = framesOf(mine, this.frames)[this.frame] ?? [];
    const over = last
      ? lastDone(mineNow)
      : !this.standing.length || mineNow.length === 2;
    if (!over) {
      if (!this.standing.length) this.standing = ALL.slice(); // bonus di frame terakhir
      return ev;
    }
    this.standing = ALL.slice();
    this.done++;
    if (this.done >= this.frames * this.ids.length) return this.over(ev);
    this.cur = (this.cur + 1) % this.ids.length;
    return ev;
  }
  private over(ev: GameEvent[]) {
    const total = (i: number) => totalOf(this.rolls[i], this.frames);
    const [a, b] = this.ids
      .map((_, i) => i)
      .sort((x, y) => total(y) - total(x) || this.strikes[y] - this.strikes[x]);
    this.winner =
      total(a) === total(b) && this.strikes[a] === this.strikes[b]
        ? "draw"
        : this.ids[a];
    return [...ev, { t: "win" as const, p: this.winner }];
  }

  /** Mencoba banyak lemparan di simulasi, memilih yang merobohkan paling banyak, lalu dilempar sedikit meleset. */
  bot(id: string, level: BotLevel = "sedang") {
    const { miss, drift } = AIM[level],
      rng = this.rng,
      from = this.standing;
    const mid = from.reduce((s, k) => s + SPOTS[k][0], 0) / from.length;
    let best: Throw = { x: WIDE / 2, a: 0, power: 0.7, spin: 0 },
      top = -1;
    for (const x of [8, 14, 20, 26, 32])
      for (const spin of [-1, 0, 1])
        for (const power of [0.55, 0.85]) {
          const aim = (mid - x) / 81;
          for (const d of [-0.04, -0.015, 0, 0.015, 0.04]) {
            const t = {
              x,
              spin,
              power,
              a: Math.max(
                -MAX_ANGLE,
                Math.min(MAX_ANGLE, aim - spin * 0.045 + d),
              ),
            };
            const got = simulate(from, t, false).felled.length + rng() * 0.3;
            if (got > top) {
              top = got;
              best = t;
            }
          }
        }
    return this.act(id, {
      t: "bowl",
      ...best,
      x: best.x + (rng() * 2 - 1) * drift,
      a: best.a + (rng() + rng() - 1) * miss,
    });
  }
  seat(id: string) {
    const i = this.ids.indexOf(id);
    return {
      cards: 0,
      called: false,
      score: `${i < 0 ? 0 : totalOf(this.rolls[i], this.frames)} poin`,
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.ids.indexOf(id);
    return {
      rows: [
        { label: "Strike", v: ids.map((id) => this.strikes[of(id)]) },
        {
          label: "Pin roboh",
          v: ids.map((id) => this.rolls[of(id)].reduce((a, b) => a + b, 0)),
        },
        {
          label: "Lemparan kosong",
          v: ids.map((id) => this.rolls[of(id)].filter((n) => !n).length),
        },
      ],
      facts: [],
    };
  }
  view(_id: string): Omit<BolingView, "remainingMs" | "totalMs"> {
    return {
      kind: "boling",
      turn: this.turn,
      winner: this.winner,
      ids: this.ids,
      frames: this.frames,
      frame: this.frame,
      standing: this.standing,
      rolls: this.rolls,
      throws: this.throws,
    };
  }
}
