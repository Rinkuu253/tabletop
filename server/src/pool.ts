// Billiard. 8-ball: habiskan tujuh bola kelompokmu, lalu masukkan bola 8. 9-ball: selalu kena angka terkecil duluan, bola 9 masuk = menang.
// Keduanya bisa ditambah bola kacau (MAGIC di pool-modes.ts), yang geraknya dihitung di table8.ts.
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { GameEvent, Magic, MagicId, PoolView } from "./protocol.js";
import { MAGIC } from "./pool-modes.js";
import {
  BALLS,
  clipSpin,
  free,
  groupOf,
  isOut,
  isSide,
  KITCHEN,
  LONG,
  MAX_POWER,
  MIN_POWER,
  OUT,
  POCKETS,
  R,
  simulate,
  WIDE,
  type Balls,
} from "./table8.js";

const GROUP = ["polos", "belang"];
/** Susunan segitiga: 8 di tengah, dua pojok belakang beda kelompok */
export function rack(rng: Rng): Balls {
  const rest = shuffle([1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15], rng),
    order: number[] = new Array(15).fill(0);
  order[4] = 8;
  const take = (g: number) =>
      rest.splice(
        rest.findIndex((b) => groupOf(b) === g),
        1,
      )[0],
    side = rng() < 0.5 ? 0 : 1;
  order[10] = take(side);
  order[14] = take(1 - side);
  for (let i = 0; i < 15; i++) if (!order[i]) order[i] = rest.pop()!;
  const b: Balls = new Array(BALLS * 2).fill(0);
  b[0] = KITCHEN;
  b[1] = WIDE / 2;
  let k = 0;
  for (let col = 0; col < 5; col++)
    for (let row = 0; row <= col; row++, k++) {
      b[order[k] * 2] = LONG * 0.73 + col * R * 1.745 + (rng() - 0.5) * 0.02;
      b[order[k] * 2 + 1] =
        WIDE / 2 + (row - col / 2) * R * 2.012 + (rng() - 0.5) * 0.02;
    }
  return b;
}

/** Susunan ketupat 9-ball: 1 di depan, 9 di tengah */
export function rack9(rng: Rng): Balls {
  const rest = shuffle([2, 3, 4, 5, 6, 7, 8], rng),
    b: Balls = new Array(BALLS * 2).fill(OUT);
  b[0] = KITCHEN;
  b[1] = WIDE / 2;
  let k = 0;
  [1, 2, 3, 2, 1].forEach((many, col) => {
    for (let row = 0; row < many; row++, k++) {
      const n = k === 0 ? 1 : k === 4 ? 9 : rest.pop()!;
      b[n * 2] = LONG * 0.73 + col * R * 1.745 + (rng() - 0.5) * 0.02;
      b[n * 2 + 1] =
        WIDE / 2 + (row - (many - 1) / 2) * R * 2.012 + (rng() - 0.5) * 0.02;
    }
  });
  return b;
}
/** Bola mana yang kacau di babak ini. Di 8-ball tiap kelompok dapat tiga; bola 8 dan bola 9 selalu biasa */
export function enchant(nine: boolean, rng: Rng): Magic {
  const kinds = shuffle(Object.keys(MAGIC) as MagicId[], rng);
  const at = nine
    ? shuffle([1, 2, 3, 4, 5, 6, 7, 8], rng).slice(0, 4)
    : [
        ...shuffle([1, 2, 3, 4, 5, 6, 7], rng).slice(0, 3),
        ...shuffle([9, 10, 11, 12, 13, 14, 15], rng).slice(0, 3),
      ];
  return Object.fromEntries(at.map((b, i) => [b, kinds[i]]));
}

/** Tempat kosong terdekat dari titik itu */
function near(b: Balls, x: number, y: number, skip: number): [number, number] {
  for (let r = 0; r < 60; r += 1.5)
    for (let k = 0; k < 16; k++) {
      const px = x + r * Math.cos((k * Math.PI) / 8),
        py = y + r * Math.sin((k * Math.PI) / 8);
      if (free(b, px, py, skip)) return [px, py];
    }
  return [x, y];
}

/** Berapa sodokan yang dicoba bot dulu, dan seberapa jauh bidikannya bisa meleset (radian) */
const AIM: Record<BotLevel, { plans: number; miss: number }> = {
  pemula: { plans: 3, miss: 0.06 },
  mudah: { plans: 3, miss: 0.06 },
  sedang: { plans: 10, miss: 0.02 },
  sulit: { plans: 16, miss: 0.006 },
};

export class Pool implements Game {
  seq = 0;
  winner: string | null = null;
  cur: number;
  balls: Balls;
  /** Kelompok tiap pemain; null = belum ditentukan */
  groups: (0 | 1 | null)[] = [null, null];
  /** Bola putih boleh ditaruh sendiri: "dapur" saat break, "bebas" setelah lawan pelanggaran */
  hand: "dapur" | "bebas" | null = "dapur";
  /** Babak yang dimenangkan */
  sets = [0, 0];
  round = 1;
  shots = 0;
  lagMs = 0;
  pauseMs = 0;
  readonly clockMs = 40_000;
  /** Sodokan di babak ini, supaya babak tidak berjalan selamanya */
  private turns = 0;
  private pending: 0 | 1 | null = null;
  private readonly first: number;
  // Hanya terisi di mode baru. `declare`: 8-ball biasa tidak punya isian ini, jadi ronde lama yang tersimpan tetap cocok
  /** 9-ball: bola yang sudah dimasukkan tiap pemain di babak ini */
  declare got?: number[];
  declare magic?: Magic;

  constructor(
    readonly ids: string[],
    first: number,
    private rng: Rng,
    readonly bestOf = 1,
    nine = false,
    magic = false,
  ) {
    need(ids.length === 2, "Billiard untuk 2 pemain");
    this.cur = this.first = first % 2;
    if (nine) this.got = [0, 0];
    this.balls = nine ? rack9(rng) : rack(rng);
    if (magic) this.magic = enchant(nine, rng);
  }
  get nine() {
    return !!this.got;
  }
  get turn() {
    return this.pending !== null || this.winner ? "" : this.ids[this.cur];
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }
  /** Sisa bola kelompok g di meja */
  left(g: 0 | 1, b = this.balls) {
    let n = 0;
    for (let i = 1; i < BALLS; i++) if (groupOf(i) === g && !isOut(b, i)) n++;
    return n;
  }
  /** Bola yang boleh disentuh duluan oleh pemain p */
  targets(p = this.cur): number[] {
    const g = this.groups[p],
      on = [...Array(BALLS).keys()].filter((i) => i && !isOut(this.balls, i));
    if (this.nine) return on.slice(0, 1);
    if (g === null) return on.filter((i) => i !== 8 || on.length === 1);
    const own = on.filter((i) => groupOf(i) === g);
    return own.length ? own : [8];
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    need(
      m?.t === "shot" && Number.isFinite(m.vx) && Number.isFinite(m.vy),
      "Arah sodokan tidak dikenal",
    );
    let { vx, vy } = m as { vx: number; vy: number };
    const s = Math.sqrt(vx * vx + vy * vy);
    need(s >= MIN_POWER && Number.isFinite(s), "Tarik stiknya lebih jauh");
    if (s > MAX_POWER) {
      vx *= MAX_POWER / s;
      vy *= MAX_POWER / s;
    }
    need(
      [m.sx ?? 0, m.sy ?? 0].every(Number.isFinite),
      "Titik sodok tidak dikenal",
    );
    const [sx, sy] = clipSpin(m.sx ?? 0, m.sy ?? 0);
    const from = [...this.balls];
    if (this.hand && (m.x !== undefined || m.y !== undefined)) {
      need(
        Number.isFinite(m.x) && Number.isFinite(m.y),
        "Letak bola putih tidak dikenal",
      );
      need(free(from, m.x, m.y), "Bola putih tidak muat di situ");
      need(
        this.hand !== "dapur" || m.x <= KITCHEN,
        "Taruh bola putih di belakang garis",
      );
      from[0] = m.x;
      from[1] = m.y;
    }
    const me = this.cur,
      foe = 1 - me,
      legal = this.targets(),
      breaking = this.turns === 0;
    // Bom baru aktif setelah break
    const magic = this.live(breaking),
      run = simulate(from, vx, vy, false, [sx, sy], magic),
      b = (this.balls = run.balls);
    this.seq++;
    this.shots++;
    this.turns++;
    this.hand = null;
    this.lagMs = Math.round(run.ms) + 900;
    const shot: Extract<GameEvent, { t: "shot" }> = {
      t: "shot",
      p: id,
      vx,
      vy,
      sx,
      sy,
      from,
      no: this.shots,
      ...(magic && { magic }),
    };
    const ev: GameEvent[] = [shot];
    const potted = run.pots.map((q) => q.ball),
      scratch = potted.includes(0),
      eight = potted.includes(8);
    const foul = scratch
      ? "bola putih masuk"
      : run.first === null
        ? "tidak kena bola"
        : (!breaking || this.nine) && !legal.includes(run.first)
          ? "salah bola duluan"
          : "";

    for (const x of run.booms) {
      delete this.magic![x.ball];
      ev.push(say(`Bom di bola ${x.ball} meledak`, id));
    }
    if (this.nine) {
      if (potted.includes(9) && !foul) {
        this.got![me]++;
        ev.push(say("{p} masukkan bola 9", id));
        return this.over(me, ev);
      }
      if (potted.includes(9)) {
        [b[18], b[19]] = near(b, LONG * 0.73, WIDE / 2, 9);
        ev.push(say("Bola 9 masuk sambil pelanggaran, ditaruh lagi"));
      }
    } else if (eight && breaking) {
      // break tidak bisa langsung menang atau kalah
      [b[16], b[17]] = near(b, LONG * 0.73, WIDE / 2, 8);
      ev.push(say("Bola 8 masuk waktu break, ditaruh lagi"));
    } else if (eight) {
      const won = !foul && legal.length === 1 && legal[0] === 8;
      ev.push(
        say(
          won
            ? "{p} masukkan bola 8"
            : `{p} kalah, bola 8 masuk ${foul ? "sambil pelanggaran" : "terlalu cepat"}`,
          id,
        ),
      );
      return this.over(won ? me : foe, ev);
    }
    if (scratch) [b[0], b[1]] = near(b, KITCHEN, WIDE / 2, 0);
    const good = potted.filter((i) =>
      this.nine ? i > 0 && i < 9 : groupOf(i) !== null,
    );
    if (
      !this.nine &&
      !foul &&
      !breaking &&
      this.groups[me] === null &&
      good.length
    ) {
      const g = groupOf(good[0])!;
      this.groups[me] = g;
      this.groups[foe] = (1 - g) as 0 | 1;
      ev.push(say(`{p} pegang bola ${GROUP[g]}`, id));
    }
    const own = this.groups[me],
      mine = good.filter((i) => own === null || groupOf(i) === own),
      again = !foul && mine.length > 0;
    if (foul) {
      this.hand = "bebas";
      ev.push(say(`{p} pelanggaran: ${foul}`, id));
    } else if (again) {
      if (this.nine) this.got![me] += mine.length;
      ev.push(say(`{p} masukkan ${mine.length} bola, lanjut`, id));
      if (mine.some((i) => magic?.[i] === "emas")) {
        this.hand = "bebas";
        ev.push(
          say("{p} dapat bola emas, bola putih boleh ditaruh di mana saja", id),
        );
      }
    }
    if (this.turns >= 150) {
      // Terlalu lama: yang sisa bolanya lebih sedikit menang
      const n = this.got
        ? this.got.map((x) => -x)
        : [0, 1].map((p) =>
            this.groups[p] === null ? 7 : this.left(this.groups[p]!),
          );
      ev.push(say("Babak terlalu lama, dihitung dari sisa bola"));
      return this.over(n[me] <= n[foe] ? me : foe, ev);
    }
    this.haunt(shot);
    if (!again) this.cur = foe;
    return ev;
  }
  /** Efek yang berlaku di sodokan berikutnya */
  private live(breaking = this.turns === 0): Magic | undefined {
    return this.magic && breaking
      ? Object.fromEntries(
          Object.entries(this.magic).filter(([, x]) => x !== "bom"),
        )
      : this.magic && { ...this.magic };
  }
  /** Bola hantu yang masih di meja pindah ke tempat kosong acak */
  private haunt(shot: Extract<GameEvent, { t: "shot" }>) {
    const b = this.balls,
      ball = Number(
        Object.entries(this.magic ?? {}).find(([, x]) => x === "hantu")?.[0] ??
          0,
      );
    if (!ball || isOut(b, ball)) return;
    for (let k = 0; k < 80; k++) {
      const x = Math.round((R * 3 + this.rng() * (LONG - R * 6)) * 100) / 100,
        y = Math.round((R * 3 + this.rng() * (WIDE - R * 6)) * 100) / 100;
      if (!free(b, x, y, ball)) continue;
      b[ball * 2] = x;
      b[ball * 2 + 1] = y;
      shot.hantu = { ball, x, y };
      this.lagMs += 700;
      return;
    }
  }
  private over(p: number, ev: GameEvent[]) {
    this.pending = p as 0 | 1;
    this.pauseMs = this.lagMs + 900;
    return ev;
  }
  step(): GameEvent[] {
    this.seq++;
    const p = this.pending!;
    this.pending = null;
    this.lagMs = 0;
    this.sets[p]++;
    if (this.sets[p] * 2 > this.bestOf) {
      this.winner = this.ids[p];
      return [{ t: "win", p: this.winner }];
    }
    const over = say(`{p} menang babak ${this.round}`, this.ids[p]);
    this.round++;
    this.cur = (this.first + this.round - 1) % 2;
    this.groups = [null, null];
    this.hand = "dapur";
    this.turns = 0;
    this.balls = this.nine ? rack9(this.rng) : rack(this.rng);
    if (this.nine) this.got = [0, 0];
    if (this.magic) this.magic = enchant(this.nine, this.rng);
    this.lagMs = 1200;
    return [over];
  }
  timeout(id: string) {
    this.seq++;
    this.turns++;
    this.lagMs = 0;
    // Break yang hangus tetap break untuk lawan
    if (this.turns === 1) this.turns = 0;
    else this.hand = "bebas";
    this.cur = 1 - this.cur;
    return [say("{p} kehabisan waktu", id)];
  }

  /** Mencari sodokan langsung ke tiap lubang, mencobanya di simulasi, lalu bidikannya dibuat sedikit meleset. */
  bot(id: string, level: BotLevel = "sedang") {
    const { plans: many, miss } = AIM[level];
    const hit = (a: number, s: number, at?: [number, number]) =>
      this.act(id, {
        t: "shot",
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        ...(at && { x: at[0], y: at[1] }),
      });
    if (this.turns === 0) {
      const y = WIDE / 2 + (this.rng() - 0.5) * 30,
        x = KITCHEN - this.rng() * 12,
        b = this.balls;
      const top = this.nine
        ? 1
        : [...Array(BALLS).keys()]
            .slice(1)
            .sort((i, j) => b[i * 2] - b[j * 2])[0];
      return hit(
        Math.atan2(b[top * 2 + 1] - y, b[top * 2] - x) +
          (this.rng() - 0.5) * 0.01,
        MAX_POWER * (0.9 + this.rng() * 0.1),
        [x, y],
      );
    }
    const legal = this.targets(),
      me = this.cur,
      own = this.groups[me];
    const clear = (
      b: Balls,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      skip: number[],
    ) => {
      const dx = x1 - x0,
        dy = y1 - y0,
        len = Math.hypot(dx, dy) || 1;
      for (let i = 1; i < BALLS; i++) {
        if (skip.includes(i) || isOut(b, i)) continue;
        const ex = b[i * 2] - x0,
          ey = b[i * 2 + 1] - y0,
          t = (ex * dx + ey * dy) / len;
        if (
          t > 0 &&
          t < len &&
          Math.abs(ex * dy - ey * dx) / len < 2 * R * 0.98
        )
          return false;
      }
      return true;
    };
    interface Plan {
      a: number;
      s: number;
      r: number;
      at?: [number, number];
    }
    const plans: Plan[] = [];
    const spots: ([number, number] | undefined)[] = [undefined];
    if (this.hand)
      for (let k = 0; k < 60; k++) {
        const q: [number, number] = [
          R + this.rng() * (LONG - 2 * R),
          R + this.rng() * (WIDE - 2 * R),
        ];
        if (free(this.balls, ...q)) spots.push(q);
      }
    for (const at of spots) {
      const x = at?.[0] ?? this.balls[0],
        y = at?.[1] ?? this.balls[1];
      for (const t of legal)
        for (const h of POCKETS) {
          const bx = this.balls[t * 2],
            by = this.balls[t * 2 + 1],
            hx = Math.max(1, Math.min(LONG - 1, h.x)),
            hy = Math.max(0, Math.min(WIDE, h.y));
          const d = Math.hypot(hx - bx, hy - by) || 1,
            gx = bx - ((hx - bx) / d) * 2 * R,
            gy = by - ((hy - by) / d) * 2 * R;
          const c = Math.hypot(gx - x, gy - y) || 1,
            cut = ((gx - x) * (hx - bx) + (gy - y) * (hy - by)) / (c * d);
          // Lubang samping sulit dimasuki dari arah miring
          const slant = isSide(h) ? Math.abs(hy - by) / d : 1;
          if (
            cut < 0.25 ||
            slant < 0.55 ||
            !clear(this.balls, bx, by, hx, hy, [t]) ||
            !clear(this.balls, x, y, gx, gy, [t])
          )
            continue;
          const s = Math.min(MAX_POWER * 0.8, 95 + (c * 0.55 + d / cut) * 1.05);
          plans.push({
            a: Math.atan2(gy - y, gx - x),
            s,
            r: cut * 60 - c * 0.12 - d * 0.18 + slant * 10,
            at,
          });
        }
    }
    plans.sort((p, q) => q.r - p.r);
    const best = plans.slice(0, many);
    // 9-ball sasarannya cuma satu: kalau tidak ada jalur ke lubang, setidaknya kena bolanya. Kadang bola 9 ikut masuk
    if (this.nine && best.length < 4)
      for (let k = 0; k < 40; k++) {
        const x = this.balls[0],
          y = this.balls[1],
          bx = this.balls[legal[0] * 2] - x,
          by = this.balls[legal[0] * 2 + 1] - y;
        best.push({
          a:
            Math.atan2(by, bx) +
            ((this.rng() - 0.5) * 3.6 * R) / Math.hypot(bx, by),
          s: 90 + this.rng() * 230,
          r: -20,
        });
      }
    if (best.length < 4)
      for (let k = 0; k < 60; k++)
        best.push({
          a: this.rng() * Math.PI * 2,
          s: 90 + this.rng() * 170,
          r: -40,
        });
    const magic = this.live();
    const rate = (p: Plan) => {
      const from = [...this.balls];
      if (p.at) {
        from[0] = p.at[0];
        from[1] = p.at[1];
      }
      const run = simulate(
          from,
          Math.cos(p.a) * p.s,
          Math.sin(p.a) * p.s,
          false,
          [0, 0],
          magic,
        ),
        got = run.pots.map((q) => q.ball);
      if (this.nine)
        return got.includes(0) || run.first !== legal[0]
          ? -200
          : got.includes(9)
            ? 1000
            : got.length * 100 + p.r * 0.5;
      if (got.includes(8))
        return legal[0] === 8 &&
          legal.length === 1 &&
          run.first === 8 &&
          !got.includes(0)
          ? 1000
          : -1000;
      if (got.includes(0) || run.first === null || !legal.includes(run.first))
        return -200;
      return (
        got.reduce(
          (n, i) => n + (own === null || groupOf(i) === own ? 100 : -30),
          0,
        ) +
        p.r * 0.5
      );
    };
    const pick = best
      .map((p) => ({ p, r: rate(p) }))
      .sort((a, b) => b.r - a.r)[0].p;
    return hit(
      pick.a + (this.rng() + this.rng() - 1) * miss,
      Math.max(MIN_POWER + 1, pick.s * (0.94 + this.rng() * 0.12)),
      pick.at,
    );
  }
  seat(id: string) {
    const p = this.ids.indexOf(id),
      g = this.groups[p];
    if (this.got && this.bestOf === 1)
      return { cards: 0, called: false, score: `${this.got[p] ?? 0} bola` };
    return {
      cards: 0,
      called: false,
      score:
        this.bestOf > 1
          ? `${this.sets[p] ?? 0} babak`
          : g === null || g === undefined
            ? ""
            : `sisa ${this.left(g)}`,
    };
  }
  view(id: string): Omit<PoolView, "remainingMs" | "totalMs"> {
    return {
      kind: "pool",
      turn: this.turn,
      winner: this.winner,
      ids: this.ids,
      side: this.ids.indexOf(id) === 1 ? 1 : 0,
      balls: this.balls,
      groups: this.groups,
      hand: this.turn ? this.hand : null,
      targets: this.turn ? this.targets() : [],
      sets: this.sets,
      bestOf: this.bestOf,
      round: this.round,
      shots: this.shots,
      nine: this.nine,
      got: this.got ?? [],
      magic: this.magic ?? null,
    };
  }
}
