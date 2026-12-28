// Ular tangga dengan papan acak: jumlah, letak, dan arah ular serta tangga berbeda tiap ronde.
// Petak 1-100 berkelok dari kiri bawah; 0 = belum masuk papan.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import type { GameEvent, UlarView } from "./protocol.js";

export const END = 100;
export interface Jump {
  from: number;
  to: number;
}
type XY = [number, number];
/** Titik tengah petak; y = 0 baris paling bawah */
export const cellAt = (n: number): XY => {
  const row = Math.floor((n - 1) / 10),
    k = (n - 1) % 10;
  return [row % 2 ? 9 - k : k, row];
};
const numberAt = (x: number, y: number) => y * 10 + 1 + (y % 2 ? 9 - x : x);

function gap(p: XY, a: XY, b: XY) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy),
    ),
  );
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const side = (a: XY, b: XY, c: XY) =>
  Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const cross = (a: XY, b: XY, c: XY, d: XY) =>
  side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);

/** Rata-rata lemparan sampai finis untuk satu pemain */
export function pace(jumps: Jump[], rng: Rng, runs = 200) {
  const go = new Map(jumps.map((j) => [j.from, j.to]));
  let total = 0;
  for (let i = 0; i < runs; i++)
    for (let at = 0; at !== END && total < runs * 200; total++) {
      at = land(at, 1 + Math.floor(rng() * 6));
      at = go.get(at) ?? at;
    }
  return total / runs;
}
/** Lewat dari 100 memantul mundur */
export const land = (at: number, die: number) =>
  at + die > END ? 2 * END - at - die : at + die;

export function makeBoard(rng: Rng): Jump[] {
  const int = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  let best: Jump[] = [];
  for (let tries = 0; tries < 300; tries++) {
    const want = { up: int(4, 9), down: int(4, 9) };
    const out: Jump[] = [];
    let crossings = 0;
    for (let k = 0; k < 500 && want.up + want.down > 0; k++) {
      const up = rng() * (want.up + want.down) < want.up;
      const y0 = int(0, 8),
        y1 = Math.min(9, y0 + int(1, 6)),
        x0 = int(0, 9),
        x1 = int(Math.max(0, x0 - 5), Math.min(9, x0 + 5));
      const lo = numberAt(x0, y0),
        hi = numberAt(x1, y1);
      if (lo === 1 || hi === END || hi - lo < 5) continue;
      const a: XY = [x0, y0],
        b: XY = [x1, y1];
      const near = out.some((j) => {
        const c = cellAt(j.from),
          d = cellAt(j.to);
        return (
          gap(a, c, d) < 0.8 ||
          gap(b, c, d) < 0.8 ||
          gap(c, a, b) < 0.8 ||
          gap(d, a, b) < 0.8
        );
      });
      if (near) continue;
      const x = out.filter((j) =>
        cross(a, b, cellAt(j.from), cellAt(j.to)),
      ).length;
      if (crossings + x > 3) continue;
      crossings += x;
      out.push(up ? { from: lo, to: hi } : { from: hi, to: lo });
      want[up ? "up" : "down"]--;
    }
    if (want.up + want.down) continue;
    best = out;
    const avg = pace(out, rng);
    if (avg >= 15 && avg <= 38) return out;
  }
  return best;
}

export class Ular implements Game {
  seq = 0;
  winner: string | null = null;
  die: number | null = null;
  cur: number;
  lagMs = 0;
  pauseMs = 0;
  readonly jumps: Jump[];
  readonly players: { id: string; pos: number }[];
  readonly clockMs: number = 15_000;
  protected sixes = 0;
  /** Sudah sampai 100; hasilnya diumumkan setelah pionnya selesai berjalan di layar */
  protected done = false;

  constructor(
    ids: string[],
    first: number,
    protected rng: Rng,
    jumps?: Jump[],
  ) {
    need(ids.length >= 2 && ids.length <= 6, "Ular tangga untuk 2-6 pemain");
    this.players = ids.map((id) => ({ id, pos: 0 }));
    this.cur = first % ids.length;
    this.jumps = jumps ?? makeBoard(rng);
  }
  get turn() {
    return this.players[this.cur].id;
  }
  get actors() {
    return this.winner || this.done ? [] : [this.turn];
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    need(m?.t === "roll", "Lempar dadu dulu");
    this.seq++;
    const d = 1 + Math.floor(this.rng() * 6);
    return this.go(d, d);
  }
  /** Dadunya d, majunya `steps` petak */
  protected go(d: number, steps: number): GameEvent[] {
    const me = this.players[this.cur],
      id = me.id,
      from = me.pos,
      at = land(from, steps);
    this.die = d;
    const ev: GameEvent[] = [
      { t: "die", p: id, n: d },
      { t: "hop", p: id, from, die: steps },
    ];
    this.lagMs = 550 + steps * 170;
    if (from + steps > END) ev.push(say("{p} kelebihan, mundur lagi", id));
    this.arrive(this.cur, at, ev);
    if (me.pos === END) {
      this.done = true;
      this.pauseMs = this.lagMs + 300;
      return ev;
    }
    if (d === 6 && ++this.sixes < 3)
      ev.push(say("{p} dapat 6, lempar lagi", id));
    else {
      this.sixes = 0;
      this.pass(ev);
    }
    return ev;
  }
  /** Pemain k berhenti di petak itu: naik tangga atau digigit ular kalau ada */
  protected arrive(k: number, at: number, ev: GameEvent[]) {
    const p = this.players[k],
      j = this.jumps.find((x) => x.from === at);
    p.pos = j?.to ?? at;
    if (!j) return;
    ev.push(
      say(
        j.to > at
          ? `{p} naik tangga ke ${j.to}`
          : `{p} digigit ular, turun ke ${j.to}`,
        p.id,
      ),
      { t: "slide", p: p.id, from: at, to: j.to },
    );
    this.lagMs += 1000;
  }
  protected pass(_ev: GameEvent[]) {
    this.cur = (this.cur + 1) % this.players.length;
  }
  step(): GameEvent[] {
    this.seq++;
    this.winner = this.turn;
    return [{ t: "win", p: this.turn }];
  }
  timeout(id: string): GameEvent[] {
    return this.act(id, { t: "roll" });
  }
  bot(id: string, _level?: BotLevel): GameEvent[] {
    return this.timeout(id);
  }
  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return { cards: 0, called: false, score: p ? `petak ${p.pos}` : "" };
  }
  view(id: string): Omit<UlarView, "remainingMs" | "totalMs"> {
    return {
      kind: "ular",
      turn: this.done && !this.winner ? "" : this.turn,
      winner: this.winner,
      die: this.die,
      jumps: this.jumps,
      players: this.players,
      canRoll: this.actors.includes(id),
      iseng: null,
    };
  }
}
