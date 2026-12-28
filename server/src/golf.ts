// Mini Golf. Semua orang main di lubang yang sama dan memukul bersamaan; pukulan paling sedikit menang.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { GameEvent, GolfShot, GolfView } from "./protocol.js";
import {
  distance,
  HOLES,
  MAX_POWER,
  MAX_STROKES,
  MIN_POWER,
  MISSED,
  simulate,
} from "./golf-rules.js";

export const GOLF_MODES = ["6", "3", "9"];
/** Arah dan tenaga yang dicoba bot, dan seberapa jauh bisa meleset (radian, dan bagian tenaga) */
const AIM: Record<BotLevel, { angles: number; miss: number; slack: number }> = {
  pemula: { angles: 24, miss: 0.3, slack: 0.34 },
  mudah: { angles: 24, miss: 0.3, slack: 0.34 },
  sedang: { angles: 48, miss: 0.16, slack: 0.2 },
  sulit: { angles: 72, miss: 0.05, slack: 0.07 },
};
const POWERS = [30, 48, 68, 90, 115, 142, 172, 208, 250];

interface Player {
  id: string;
  x: number;
  y: number;
  strokes: number;
  holed: boolean;
  scores: number[];
  aces: number;
  shot: [number, number] | null;
  idle: boolean;
}

export class Golf implements Game {
  seq = 0;
  winner: string | null = null;
  lagMs = 600;
  volleys = 0;
  readonly clockMs = 30_000;
  /** Nomor lubang di HOLES, urut dimainkan */
  course: number[];
  at = 0;
  players: Player[];

  constructor(
    ids: string[],
    mode: string,
    _first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 2 && ids.length <= 6, "Mini Golf untuk 2-6 pemain");
    const n = Math.min(HOLES.length, Number(mode) || 6);
    this.course = shuffle(
      HOLES.map((_, i) => i),
      rng,
    )
      .slice(0, n)
      .sort((a, b) => a - b);
    const [x, y] = HOLES[this.course[0]].tee;
    this.players = ids.map((id) => ({
      id,
      x,
      y,
      strokes: 0,
      holed: false,
      scores: [],
      aces: 0,
      shot: null,
      idle: false,
    }));
  }
  get hole() {
    return HOLES[this.course[this.at]];
  }
  get turn() {
    return "";
  }
  private playing(p: Player) {
    return !p.holed && p.strokes < MAX_STROKES;
  }
  get actors() {
    return this.winner
      ? []
      : this.players
          .filter((p) => this.playing(p) && !p.shot && !p.idle)
          .map((p) => p.id);
  }
  total(p: Player) {
    return p.scores.reduce((a, b) => a + b, 0) + p.strokes;
  }

  act(id: string, m: any): GameEvent[] {
    const p = this.players.find((x) => x.id === id);
    need(p, "Kamu tidak ikut ronde ini");
    need(!this.winner && this.playing(p), "Bolamu sudah selesai di lubang ini");
    need(
      m?.t === "putt" && Number.isFinite(m.vx) && Number.isFinite(m.vy),
      "Arah pukulan tidak dikenal",
    );
    let { vx, vy } = m as { vx: number; vy: number };
    const s = Math.sqrt(vx * vx + vy * vy);
    need(s >= MIN_POWER && Number.isFinite(s), "Tarik lebih jauh");
    if (s > MAX_POWER) {
      vx *= MAX_POWER / s;
      vy *= MAX_POWER / s;
    }
    p.shot = [vx, vy]; // boleh diganti selama yang lain belum selesai membidik
    p.idle = false;
    return this.actors.length ? [] : this.volley();
  }
  timeout(id: string): GameEvent[] {
    const p = this.players.find((x) => x.id === id)!;
    p.idle = true;
    const late = [say("{p} kehabisan waktu", id)];
    return this.actors.length ? late : [...late, ...this.volley()];
  }

  /** Semua pukulan dilepas bersamaan */
  private volley(): GameEvent[] {
    const hole = this.hole,
      shots: GolfShot[] = [],
      ev: GameEvent[] = [];
    let ms = 0;
    for (const p of this.players) {
      if (!this.playing(p)) continue;
      // Waktu habis tetap dihitung satu pukulan, supaya lubangnya pasti selesai
      p.strokes++;
      p.idle = false;
      if (!p.shot) continue;
      const [vx, vy] = p.shot,
        run = simulate(hole, p.x, p.y, vx, vy, false);
      shots.push({ p: p.id, x: p.x, y: p.y, vx, vy });
      p.x = run.x;
      p.y = run.y;
      p.holed = run.holed;
      p.shot = null;
      ms = Math.max(ms, run.ms);
      if (run.water) {
        p.strokes = Math.min(MAX_STROKES, p.strokes + 1);
        ev.push(say("{p} kecebur, kena 1 pukulan tambahan", p.id));
      }
      if (run.holed) {
        if (p.strokes === 1) {
          p.aces++;
          ev.push(say("HOLE IN ONE! {p} sekali pukul langsung masuk", p.id));
        } else ev.push(say(`{p} masuk dalam ${p.strokes} pukulan`, p.id));
      }
    }
    this.seq++;
    this.volleys++;
    this.lagMs = Math.round(ms) + 900;
    ev.unshift({
      t: "golf",
      hole: this.course[this.at],
      shots,
      no: this.volleys,
    });
    if (this.players.some((p) => this.playing(p))) return ev;
    return [...ev, ...this.next()];
  }
  private next(): GameEvent[] {
    for (const p of this.players) {
      p.scores.push(p.holed ? p.strokes : MISSED);
      p.strokes = 0;
      p.holed = false;
      p.shot = null;
    }
    if (this.at + 1 >= this.course.length) {
      const [a, b] = [...this.players].sort(
        (x, y) => this.total(x) - this.total(y) || y.aces - x.aces,
      );
      this.winner =
        this.total(a) === this.total(b) && a.aces === b.aces ? "draw" : a.id;
      return [{ t: "win", p: this.winner }];
    }
    this.at++;
    const [x, y] = this.hole.tee;
    for (const p of this.players) {
      p.x = x;
      p.y = y;
    }
    this.lagMs += 1500;
    return [say(`Lubang ${this.at + 1}: ${this.hole.name}`)];
  }

  /** Mencoba banyak arah dan tenaga di simulasi, memilih yang paling dekat ke lubang, lalu dipukul sedikit meleset. */
  bot(id: string, level: BotLevel = "sedang") {
    const { angles, miss, slack } = AIM[level],
      rng = this.rng,
      hole = this.hole,
      p = this.players.find((x) => x.id === id)!;
    let best = { vx: 0, vy: -90, rank: Infinity };
    const off = rng() * 0.2;
    for (let k = 0; k < angles; k++) {
      const a = off + (k / angles) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a);
      for (const v of POWERS) {
        const run = simulate(hole, p.x, p.y, c * v, s * v, false);
        const rank = run.holed
          ? v * 0.001 - 100
          : run.water
            ? 1e8
            : distance(hole, run.x, run.y) + v * 0.01;
        if (rank < best.rank) best = { vx: c * v, vy: s * v, rank };
      }
    }
    const a = Math.atan2(best.vy, best.vx) + (rng() + rng() - 1) * miss,
      v = Math.max(
        MIN_POWER + 1,
        Math.hypot(best.vx, best.vy) * (1 + (rng() * 2 - 1) * slack),
      );
    return this.act(id, {
      t: "putt",
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
    });
  }
  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: 0,
      called: false,
      score: `${p ? this.total(p) : 0} pukulan`,
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.players.find((x) => x.id === id)!;
    return {
      chart: {
        label: "Pukulan",
        x: "Lubang",
        lines: ids.map((id) =>
          of(id).scores.reduce((a, n) => [...a, a.at(-1)! + n], [0]),
        ),
      },
      rows: [
        ...this.course.map((h, i) => ({
          label: `${i + 1}. ${HOLES[h].name}`,
          v: ids.map((id) => of(id).scores[i] ?? 0),
        })),
        { label: "Hole in one", v: ids.map((id) => of(id).aces) },
      ],
      facts: [],
    };
  }
  view(id: string): Omit<GolfView, "remainingMs" | "totalMs"> {
    const me = this.players.find((x) => x.id === id);
    return {
      kind: "golf",
      turn: "",
      winner: this.winner,
      hole: this.course[this.at],
      no: this.at + 1,
      holes: this.course.length,
      volleys: this.volleys,
      waiting: this.actors,
      shot: me?.shot ?? null,
      players: this.players.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        strokes: p.strokes,
        holed: p.holed,
        total: this.total(p),
      })),
    };
  }
}
