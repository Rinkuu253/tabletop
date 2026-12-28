// Gundu (kelereng). Gundu taruhan dikumpulkan di lingkaran; sentil gacomu, yang terpental keluar jadi milikmu.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import type { GameEvent, GunduView } from "./protocol.js";
import {
  EDGE,
  free,
  GACO_R,
  inRing,
  isOut,
  LINE,
  MAX_POWER,
  MIN_POWER,
  OUT,
  R,
  radius,
  RING,
  simulate,
  WIDE,
  type Balls,
} from "./gundu-rules.js";

export const GUNDU_MODES = ["13", "7", "21"];
/** Sentilan paling banyak, supaya ronde tidak berjalan selamanya */
const LIMIT = 80;
const TURN = 2;
/** Berapa sentilan yang dicoba bot dulu, dan seberapa jauh bisa meleset (radian, dan bagian tenaga) */
const AIM: Record<BotLevel, { tries: number; miss: number; slack: number }> = {
  pemula: { tries: 8, miss: 0.07, slack: 0.12 },
  mudah: { tries: 8, miss: 0.07, slack: 0.12 },
  sedang: { tries: 24, miss: 0.035, slack: 0.08 },
  sulit: { tries: 90, miss: 0.008, slack: 0.02 },
};

/** Susunan awal: disebar rata di dalam lingkaran (pola biji bunga matahari), diputar acak */
function scatter(n: number, rng: Rng): Balls {
  const turn = rng() * Math.PI * 2;
  return Array.from({ length: n }, (_, i) => {
    const r = RING.r * 0.7 * Math.sqrt((i + 0.5) / n),
      a = turn + i * 2.39996;
    return [
      RING.x + r * Math.cos(a) + (rng() - 0.5),
      RING.y + r * Math.sin(a) + (rng() - 0.5),
    ];
  }).flat();
}

export class Gundu implements Game {
  seq = 0;
  winner: string | null = null;
  cur: number;
  balls: Balls;
  got = [0, 0];
  shots = 0;
  lagMs = 0;
  readonly clockMs = 30_000;
  readonly total: number;
  /** Sudah merampas di giliran ini */
  private stole = false;
  /** Sentilan yang sudah dipakai di giliran ini */
  /** Sentilan yang sudah dipakai di giliran ini */
  private used = 0;

  constructor(
    readonly ids: string[],
    mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length === 2, "Gundu untuk 2 pemain");
    this.cur = first % 2;
    this.total = Number(mode) || 13;
    this.balls = [OUT, OUT, OUT, OUT, ...scatter(this.total, rng)];
  }
  get turn() {
    return this.winner ? "" : this.ids[this.cur];
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }
  get atLine() {
    return isOut(this.balls, this.cur);
  }
  private left() {
    let n = 0;
    for (let i = 2; i * 2 < this.balls.length; i++)
      if (!isOut(this.balls, i)) n++;
    return n;
  }

  /** Halaman dengan gaco gilirannya ditaruh di garis pada x */
  private placed(x: number) {
    const b = [...this.balls],
      w = this.cur;
    if (!this.atLine) return b;
    for (let k = 0; k < 40; k++) {
      const at = x + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * GACO_R;
      if (at >= EDGE && at <= WIDE - EDGE && free(b, at, LINE, GACO_R, w)) {
        b[w * 2] = at;
        b[w * 2 + 1] = LINE;
        return b;
      }
    }
    b[w * 2] = x;
    b[w * 2 + 1] = LINE;
    return b;
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    need(
      m?.t === "flick" && Number.isFinite(m.vx) && Number.isFinite(m.vy),
      "Arah sentilan tidak dikenal",
    );
    let { vx, vy } = m as { vx: number; vy: number };
    const s = Math.sqrt(vx * vx + vy * vy);
    need(s >= MIN_POWER && Number.isFinite(s), "Tarik lebih jauh");
    if (s > MAX_POWER) {
      vx *= MAX_POWER / s;
      vy *= MAX_POWER / s;
    }
    need(m.x === undefined || Number.isFinite(m.x), "Letak gaco tidak dikenal");
    const me = this.cur,
      foe = 1 - me;
    const from = this.placed(
      Math.max(EDGE, Math.min(WIDE - EDGE, m.x ?? RING.x)),
    );
    const run = simulate(from, me, vx, vy, false),
      b = (this.balls = run.balls);
    this.seq++;
    this.shots++;
    this.lagMs = Math.round(run.ms) + 900;
    const ev: GameEvent[] = [
      { t: "flick", p: id, vx, vy, from, no: this.shots },
    ];

    let won = 0;
    for (let i = 2; i * 2 < b.length; i++)
      if (!isOut(b, i) && !inRing(b[i * 2], b[i * 2 + 1])) {
        b[i * 2] = b[i * 2 + 1] = OUT;
        won++;
      }
    if (won) {
      this.got[me] += won;
      ev.push(say(`{p} keluarkan ${won} gundu`, id));
    }
    let stolen = false;
    if (!this.stole && run.touched.includes(foe) && this.got[foe] > 0) {
      this.got[foe]--;
      this.got[me]++;
      this.stole = stolen = true;
      ev.push(say("{p} kena gaco lawan, rampas 1 gundu", id));
    }
    let again = won > 0 || stolen;
    if (!won && !stolen && inRing(b[me * 2], b[me * 2 + 1])) {
      // Gaco nyangkut: diangkat ke garis, dan satu gundu balik ke lingkaran
      b[me * 2] = b[me * 2 + 1] = OUT;
      if (this.got[me] > 0) {
        this.got[me]--;
        this.putBack();
        ev.push(say("Gaco {p} nyangkut di lingkaran, 1 gundu balik", id));
      } else ev.push(say("Gaco {p} nyangkut di lingkaran, balik ke garis", id));
    }
    const half = this.total / 2;
    if (
      this.got[me] > half ||
      this.got[foe] > half ||
      !this.left() ||
      this.shots >= LIMIT
    )
      return this.over(ev);
    // Kena berarti dapat satu sentilan lagi, tapi paling banyak dua sentilan tiap giliran
    if (again && ++this.used < TURN) ev.push(say("{p} jalan lagi", id));
    else this.pass();
    return ev;
  }
  private pass() {
    this.cur = 1 - this.cur;
    this.stole = false;
    this.used = 0;
  }
  private putBack() {
    const b = this.balls;
    let i = 2;
    while (i * 2 < b.length && !isOut(b, i)) i++;
    if (i * 2 >= b.length) return;
    for (let k = 0; k < 200; k++) {
      const r = (k / 200) * (RING.r - R * 2),
        x = RING.x + r * Math.cos(k * 2.4),
        y = RING.y + r * Math.sin(k * 2.4);
      if (!free(b, x, y, R)) continue;
      b[i * 2] = x;
      b[i * 2 + 1] = y;
      return;
    }
  }
  private over(ev: GameEvent[]) {
    const [a, c] = this.got;
    this.winner = a === c ? "draw" : this.ids[a > c ? 0 : 1];
    if (a !== c) ev.push({ t: "win", p: this.winner });
    return ev;
  }
  timeout(_id: string) {
    const id = this.turn;
    this.seq++;
    this.shots++;
    this.lagMs = 0;
    const ev = [say("{p} kehabisan waktu", id)];
    if (this.shots >= LIMIT) return this.over(ev);
    this.pass();
    return ev;
  }

  /** Mengarang beberapa sentilan yang masuk akal, mencobanya di simulasi, lalu yang terbaik disentil sedikit meleset. */
  bot(id: string, level: BotLevel = "sedang") {
    const { tries, miss, slack } = AIM[level],
      me = this.cur,
      foe = 1 - me,
      rng = this.rng;
    const xs = this.atLine
      ? [RING.x, 30, 70, 14, 86].slice(0, level === "sulit" ? 5 : 3)
      : [RING.x];
    interface Plan {
      x: number;
      a: number;
      s: number;
      rank: number;
    }
    const plans: Plan[] = [];
    for (const x of xs) {
      const b = this.placed(x),
        gx = b[me * 2],
        gy = b[me * 2 + 1];
      for (let i = 0; i * 2 < b.length; i++) {
        if (
          i === me ||
          isOut(b, i) ||
          (i === foe && (this.got[foe] === 0 || this.stole))
        )
          continue;
        const bx = b[i * 2],
          by = b[i * 2 + 1],
          dist = Math.hypot(bx - gx, by - gy) || 1;
        // Arah dorong: dari tengah lingkaran keluar, atau lurus saja
        const ox = bx - RING.x,
          oy = by - RING.y,
          o = Math.hypot(ox, oy);
        for (const [px, py] of o > 1 && i !== foe
          ? [
              [ox / o, oy / o],
              [(bx - gx) / dist, (by - gy) / dist],
            ]
          : [[(bx - gx) / dist, (by - gy) / dist]]) {
          const reach = GACO_R + radius(i),
            tx = bx - px * reach,
            ty = by - py * reach,
            len = Math.hypot(tx - gx, ty - gy) || 1;
          const cut = ((tx - gx) * px + (ty - gy) * py) / len;
          if (cut < 0.25) continue;
          const need = i === foe ? 4 : Math.max(4, RING.r - o) / cut;
          for (const k of [1, 1.45]) {
            const s = Math.min(MAX_POWER, (40 + len * 1.05 + need * 2.1) * k);
            plans.push({
              x,
              a: Math.atan2(ty - gy, tx - gx),
              s,
              rank: cut * 40 - len * 0.3 - need * 0.6 - (k - 1) * 8 + rng() * 6,
            });
          }
        }
      }
    }
    plans.sort((p, q) => q.rank - p.rank);
    const pick = plans.slice(0, tries);
    while (pick.length < Math.min(8, tries))
      pick.push({
        x: xs[0],
        a: -Math.PI / 2 + (rng() - 0.5),
        s: 120 + rng() * 120,
        rank: -50,
      });
    const rate = (p: Plan) => {
      const b = simulate(
        this.placed(p.x),
        me,
        Math.cos(p.a) * p.s,
        Math.sin(p.a) * p.s,
        false,
      );
      let won = 0;
      for (let i = 2; i * 2 < b.balls.length; i++)
        if (!isOut(b.balls, i) && !inRing(b.balls[i * 2], b.balls[i * 2 + 1]))
          won++;
      const steal = !this.stole && this.got[foe] > 0 && b.touched.includes(foe);
      const stuck =
        !won && !steal && inRing(b.balls[me * 2], b.balls[me * 2 + 1]);
      return (
        won * 100 +
        (steal ? 110 : 0) -
        (stuck ? 40 + (this.got[me] ? 90 : 0) : 0) +
        p.rank * 0.2
      );
    };
    const best = pick
      .map((p) => ({ p, r: rate(p) }))
      .sort((a, b) => b.r - a.r)[0].p;
    const a = best.a + (rng() + rng() - 1) * miss,
      s = Math.max(MIN_POWER + 1, best.s * (1 + (rng() * 2 - 1) * slack));
    return this.act(id, {
      t: "flick",
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      x: best.x,
    });
  }
  seat(id: string) {
    return {
      cards: 0,
      called: false,
      score: `${this.got[this.ids.indexOf(id)] ?? 0} gundu`,
    };
  }
  view(id: string): Omit<GunduView, "remainingMs" | "totalMs"> {
    return {
      kind: "gundu",
      turn: this.turn,
      winner: this.winner,
      ids: this.ids,
      side: this.ids.indexOf(id) === 1 ? 1 : 0,
      balls: this.balls,
      got: this.got,
      total: this.total,
      atLine: !!this.turn && this.atLine,
      shots: this.shots,
    };
  }
}
