// Congklak. Lubang 0-6 milik pemain 0, 7 lumbungnya; 8-14 milik pemain 1, 15 lumbungnya.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import type { CongklakView, GameEvent } from "./protocol.js";

export const store = (p: number) => 7 + p * 8;
const owner = (i: number) => (i < 8 ? 0 : 1);
const holes = (p: number) => [0, 1, 2, 3, 4, 5, 6].map((k) => p * 8 + k);
/** Giliran tambahan paling banyak per giliran; langkah pembuka kedua pemain tidak dapat */
const MAX_EXTRA = 2;
type End = "again" | "stop" | "shoot";

/** Lama satu biji di layar. Langkah yang sangat panjang dipercepat supaya totalnya tidak lebih dari 20 detik. */
const BEAT = 300,
  LONGEST = 20_000;
/** Mengambil isi lubang dihitung dua ketukan, supaya kelihatan dari mana biji berikutnya datang */
export const beats = (n: number) => (n === 0 ? 2 : 1);
export const beatMs = (steps: [number, number][]) =>
  Math.min(BEAT, LONGEST / steps.reduce((t, [, n]) => t + beats(n), 0));
export const sowMs = (steps: [number, number][]) =>
  beatMs(steps) * steps.reduce((t, [, n]) => t + beats(n), 0);

/** Menjalankan satu langkah. steps = [lubang, isi sesudahnya] berurutan untuk animasi. */
export function sow(
  pits: number[],
  p: number,
  from: number,
): { pits: number[]; steps: [number, number][]; end: End; got: number } {
  const b = [...pits],
    steps: [number, number][] = [];
  const set = (i: number, n: number) => {
    b[i] = n;
    steps.push([i, n]);
  };
  let at = from,
    hand = b[from];
  set(from, 0);
  let drops = 0;
  for (;;) {
    while (hand) {
      at = (at + 1) % 16;
      if (at === store(1 - p)) continue; // lumbung lawan dilewati
      set(at, b[at] + 1);
      hand--;
      drops++;
    }
    if (at === store(p)) return { pits: b, steps, end: "again", got: 0 };
    if (b[at] > 1 && drops < 1500) {
      hand = b[at];
      set(at, 0);
      continue;
    }
    break;
  }
  // Berhenti di lubang kosong sendiri: tembak isi lubang seberang
  const across = 14 - at;
  if (owner(at) === p && b[across]) {
    const got = b[across] + b[at];
    set(across, 0);
    set(at, 0);
    set(store(p), b[store(p)] + got);
    return { pits: b, steps, end: "shoot", got };
  }
  return { pits: b, steps, end: "stop", got: 0 };
}

const NODES = 25_000,
  STOP = new Error("jatah hitungan habis");
/** Sama dengan sow(), tapi mengubah b langsung dan tanpa catatan animasi. true = berhenti di lumbung sendiri */
function glide(b: Int16Array, p: number, from: number): boolean {
  let at = from,
    hand = b[from],
    drops = 0;
  const home = store(p),
    skip = store(1 - p);
  b[from] = 0;
  for (;;) {
    while (hand) {
      at = (at + 1) & 15;
      if (at === skip) continue;
      b[at]++;
      hand--;
      drops++;
    }
    if (at === home) return true;
    if (b[at] > 1 && drops < 1500) {
      hand = b[at];
      b[at] = 0;
      continue;
    }
    break;
  }
  if (owner(at) === p && b[14 - at]) {
    b[home] += b[14 - at] + b[at];
    b[14 - at] = 0;
    b[at] = 0;
  }
  return false;
}

export class Congklak implements Game {
  seq = 0;
  winner: string | null = null;
  pits: number[] = Array.from({ length: 16 }, (_, i) => (i % 8 === 7 ? 0 : 7));
  cur: number;
  lagMs = 0;
  pauseMs = 0;
  /** Pemenang yang diumumkan setelah biji terakhir selesai berjalan di layar */
  private result: string | null = null;
  /** Giliran ke berapa di ronde ini, dan sudah berapa kali jalan di giliran ini */
  private turns = 0;
  private streak = 0;
  readonly clockMs = 30_000;

  constructor(
    readonly ids: string[],
    first: number,
    private rng: Rng,
  ) {
    need(ids.length === 2, "Congklak untuk 2 pemain");
    this.cur = first % 2;
  }
  get turn() {
    return this.result ? "" : this.ids[this.cur];
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }
  step(): GameEvent[] {
    this.seq++;
    this.winner = this.result;
    return this.winner === "draw" ? [] : [{ t: "win", p: this.winner! }];
  }
  private options(p = this.cur, b = this.pits) {
    return holes(p).filter((i) => b[i]);
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    need(
      m?.t === "sow" && this.options().includes(m.pit),
      "Pilih lubangmu yang ada isinya",
    );
    const r = sow(this.pits, this.cur, m.pit);
    this.pits = r.pits;
    this.seq++;
    this.lagMs = Math.round(sowMs(r.steps)) + 400;
    this.pauseMs = this.lagMs;
    const ev: GameEvent[] = [{ t: "sow", p: id, steps: r.steps }];
    if (r.end === "shoot") ev.push(say(`{p} nembak ${r.got} biji`, id));
    // Tanpa batas ini yang jalan duluan hampir selalu menang sebelum lawan sempat jalan (lihat tes)
    const extra = this.turns < 2 ? 0 : MAX_EXTRA;
    if (
      r.end === "again" &&
      (this.streak < extra || !this.options(1 - this.cur).length)
    ) {
      this.streak++;
      ev.push(say("{p} masuk lumbung, jalan lagi", id));
    } else {
      if (r.end === "again")
        ev.push(
          say(
            extra
              ? "{p} masuk lumbung, tapi jatah tambahannya habis"
              : "{p} masuk lumbung. Langkah pembuka tidak dapat tambahan",
            id,
          ),
        );
      this.cur = 1 - this.cur;
      this.turns++;
      this.streak = 0;
    }
    // Yang jalan sudah kosong: sisa biji milik pemilik lubangnya
    if (!this.options().length) {
      for (const p of [0, 1])
        for (const i of holes(p)) {
          this.pits[store(p)] += this.pits[i];
          this.pits[i] = 0;
        }
      const [a, b] = [this.pits[7], this.pits[15]];
      this.result = a === b ? "draw" : this.ids[a > b ? 0 : 1];
    } else if (this.pits[7] > 49 || this.pits[15] > 49) {
      const w = this.ids[this.pits[7] > 49 ? 0 : 1];
      this.result = w;
      ev.push(say("{p} sudah pegang lebih dari separuh biji", w));
    }
    return ev;
  }

  /** Tingkat Sulit: menghitung ke depan dengan aturan jatah tambahan yang sebenarnya, makin dalam sampai jatah NODES habis */
  private deep(): number {
    const me = this.cur;
    let nodes = 0;
    const look = (
      b: Int16Array,
      p: number,
      streak: number,
      turns: number,
      depth: number,
      lo: number,
      hi: number,
    ): number => {
      if (b[7] > 49 || b[15] > 49)
        return b[store(me)] > 49 ? 1000 + depth : -1000 - depth;
      const from = p * 8,
        sign = p === me ? 1 : -1;
      let open = false;
      for (let i = from; i < from + 7; i++) if (b[i]) open = true;
      if (!open) {
        let d = 0;
        for (let i = 0; i < 16; i++) d += (i < 8 ? 0 : 1) === me ? b[i] : -b[i];
        return d * 20;
      }
      if (!depth) return b[store(me)] - b[store(1 - me)];
      let best = -Infinity;
      for (let i = from + 6; i >= from; i--) {
        if (!b[i]) continue;
        const v = sign * after(b, p, i, streak, turns, depth, lo, hi);
        if (v > best) best = v;
        if (sign > 0) lo = Math.max(lo, v);
        else hi = Math.min(hi, -v);
        if (lo >= hi) break;
      }
      return sign * best;
    };
    const after = (
      b: Int16Array,
      p: number,
      pit: number,
      streak: number,
      turns: number,
      depth: number,
      lo: number,
      hi: number,
    ) => {
      if (++nodes > NODES) throw STOP;
      const c = b.slice(),
        again = glide(c, p, pit);
      let other = false;
      for (let k = (1 - p) * 8, e = k + 7; k < e; k++) if (c[k]) other = true;
      return again && (streak < (turns < 2 ? 0 : MAX_EXTRA) || !other)
        ? look(c, p, streak + 1, turns, depth - 1, lo, hi)
        : look(c, 1 - p, 0, turns + 1, depth - 1, lo, hi);
    };
    const start = Int16Array.from(this.pits);
    let order = this.options();
    if (order.length < 2) return order[0];
    try {
      for (let depth = 2; depth <= 14; depth++) {
        const rated = order
          .map((i) => ({
            i,
            v:
              after(
                start,
                me,
                i,
                this.streak,
                this.turns,
                depth,
                -Infinity,
                Infinity,
              ) +
              this.rng() * 0.5,
          }))
          .sort((a, b) => b.v - a.v);
        order = rated.map((x) => x.i);
      }
    } catch (e) {
      if (e !== STOP) throw e;
    }
    return order[0];
  }
  private value(b: number[], p: number, me: number, depth: number): number {
    const opts = this.options(p, b);
    if (!opts.length || !depth) return b[store(me)] - b[store(1 - me)];
    const vals = opts.map((i) => {
      const r = sow(b, p, i);
      return this.value(r.pits, r.end === "again" ? p : 1 - p, me, depth - 1);
    });
    return p === me ? Math.max(...vals) : Math.min(...vals);
  }
  timeout(id: string) {
    return this.act(id, { t: "sow", pit: this.options()[0] });
  }
  bot(id: string, level: BotLevel = "sedang") {
    const p = this.cur;
    if (level === "sulit") return this.act(id, { t: "sow", pit: this.deep() });
    if (level === "mudah" && this.rng() < 0.6) {
      const all = this.options();
      return this.act(id, {
        t: "sow",
        pit: all[Math.floor(this.rng() * all.length)],
      });
    }
    const best = this.options()
      .map((i) => {
        const r = sow(this.pits, p, i);
        return {
          i,
          v:
            this.value(r.pits, r.end === "again" ? p : 1 - p, p, 2) +
            this.rng() * 4,
        };
      })
      .sort((a, b) => b.v - a.v)[0];
    return this.act(id, { t: "sow", pit: best.i });
  }
  seat(id: string) {
    return {
      cards: 0,
      called: false,
      score: `${this.pits[store(this.ids.indexOf(id))] ?? 0} biji`,
    };
  }
  view(id: string): Omit<CongklakView, "remainingMs" | "totalMs"> {
    return {
      kind: "congklak",
      turn: this.turn,
      winner: this.winner,
      pits: this.pits,
      side: Math.max(0, this.ids.indexOf(id)) as 0 | 1,
      ids: this.ids,
      options: this.turn === id && !this.winner ? this.options() : [],
    };
  }
}
