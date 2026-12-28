// Pagar Labirin: balapan ke sisi seberang. Tiap giliran melangkah satu petak, atau memasang pagar untuk memutar jalan lawan.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import {
  cut,
  field,
  fenceError,
  goalRow,
  links,
  SIZES,
  start,
  steps,
  type Fence,
  type LabirinMode,
} from "./labirin-board.js";
import { pickAny, slips } from "./ponder.js";
import type { GameEvent, LabirinView } from "./protocol.js";

/** Sesudah sekian langkah (berdua dijumlah) yang paling dekat ke seberang menang, supaya tidak ada ronde tanpa akhir */
export const MAX_PLY = 160;
/** Batas posisi yang dinilai bot Sulit tiap langkah; inilah yang menjaga server tidak tertahan */
const NODES = 1300;

type Wall = Pick<Fence, "x" | "y" | "h">;
type Move = { to: number } | { fence: Wall };
interface Pos {
  pawns: number[];
  fences: Fence[];
  left: number[];
  to: Int8Array;
}

export class Labirin implements Game {
  seq = 0;
  winner: string | null = null;
  readonly clockMs = 45_000;
  readonly n: number;
  private cur: number;
  private pawns: number[];
  private fences: Fence[] = [];
  private left: number[];
  private ply = 0;
  private last: {
    p: string;
    from: number | null;
    fence: number | null;
  } | null = null;
  /** Petak yang baru ditinggalkan tiap pemain, supaya bot tidak mondar-mandir */
  private back = [-1, -1];

  constructor(
    readonly ids: string[],
    readonly mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length === 2, "Pagar Labirin untuk 2 pemain");
    const size = SIZES[mode as LabirinMode] ?? SIZES.normal;
    this.n = size.n;
    this.cur = first % 2;
    this.pawns = [start(size.n, 0), start(size.n, 1)];
    this.left = [size.fences, size.fences];
  }
  get turn() {
    return this.winner ? "" : this.ids[this.cur];
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }

  act(id: string, m: any): GameEvent[] {
    need(this.turn === id, "Belum giliran kamu");
    if (m?.t === "move") {
      need(
        steps(
          this.n,
          links(this.n, this.fences),
          this.pawns,
          this.cur,
        ).includes(m.to),
        "Pion itu tidak bisa ke situ",
      );
      return this.go({ to: m.to });
    }
    need(m?.t === "fence" && typeof m.h === "boolean", "Pesan tidak dikenal");
    need(this.left[this.cur] > 0, "Pagarmu sudah habis");
    const wall = { x: m.x, y: m.y, h: m.h },
      error = fenceError(this.plot(), wall);
    need(!error, error);
    return this.go({ fence: wall });
  }
  private plot() {
    return { n: this.n, pawns: this.pawns, fences: this.fences };
  }

  private go(m: Move): GameEvent[] {
    const p = this.cur,
      id = this.ids[p],
      events: GameEvent[] = [];
    if ("to" in m) {
      this.last = { p: id, from: this.pawns[p], fence: null };
      this.back[p] = this.pawns[p];
      this.pawns = this.pawns.map((c, i) => (i === p ? m.to : c));
    } else {
      this.last = { p: id, from: null, fence: this.fences.length };
      this.fences = [...this.fences, { ...m.fence, p }];
      this.left = this.left.map((k, i) => (i === p ? k - 1 : k));
      this.back[p] = -1;
      events.push(say("{p} memasang pagar", id));
    }
    this.ply++;
    this.seq++;
    if (Math.floor(this.pawns[p] / this.n) === goalRow(this.n, p)) {
      this.winner = id;
      events.push({ t: "win", p: id });
      return events;
    }
    this.cur = 1 - p;
    if (this.ply >= MAX_PLY) {
      const [a, b] = this.distances();
      this.winner = a === b ? "draw" : this.ids[a < b ? 0 : 1];
      events.push(
        say("Terlalu lama, yang paling dekat ke seberang menang"),
        ...(a === b ? [] : [{ t: "win" as const, p: this.winner }]),
      );
    }
    return events;
  }
  private distances() {
    const to = links(this.n, this.fences);
    return [0, 1].map(
      (p) => field(this.n, to, goalRow(this.n, p))[this.pawns[p]],
    );
  }

  // ---------- bot ----------

  private pos(): Pos {
    return {
      pawns: [...this.pawns],
      fences: [...this.fences],
      left: [...this.left],
      to: links(this.n, this.fences),
    };
  }
  private after(s: Pos, p: number, m: Move): Pos {
    if ("to" in m)
      return { ...s, pawns: s.pawns.map((c, i) => (i === p ? m.to : c)) };
    const to = s.to.slice();
    cut(to, this.n, m.fence);
    return {
      pawns: s.pawns,
      fences: [...s.fences, { ...m.fence, p }],
      left: s.left.map((k, i) => (i === p ? k - 1 : k)),
      to,
    };
  }
  /** Nilai posisi untuk pemain p, padahal giliran berikutnya milik lawannya */
  private rate(s: Pos, p: number) {
    const mine = field(this.n, s.to, goalRow(this.n, p))[s.pawns[p]],
      foe = field(this.n, s.to, goalRow(this.n, 1 - p))[s.pawns[1 - p]];
    if (!mine) return 1000;
    // Lawan tinggal selangkah dan gilirannya sekarang
    if (foe <= 1) return -900 - mine;
    return foe - mine - 0.5 + (s.left[p] - s.left[1 - p]) * 0.55 - mine * 0.02;
  }
  /** Pagar di sekitar jalan terpendek pemain `foe`: cuma yang ini yang bisa memperpanjang jalannya */
  private walls(s: Pos, foe: number): Wall[] {
    const n = this.n,
      dist = field(n, s.to, goalRow(n, foe)),
      out: Wall[] = [],
      seen = new Set<number>();
    let c = s.pawns[foe];
    while (dist[c] > 0) {
      let next = -1;
      for (let d = 0; d < 4 && next < 0; d++) {
        const k = s.to[c * 4 + d];
        if (k >= 0 && dist[k] === dist[c] - 1) next = k;
      }
      const h = Math.abs(next - c) === n,
        low = Math.min(c, next),
        x = low % n,
        y = Math.floor(low / n);
      for (const [fx, fy] of h
        ? [
            [x - 1, y],
            [x, y],
          ]
        : [
            [x, y - 1],
            [x, y],
          ]) {
        const key = (fy * n + fx) * 2 + Number(h);
        if (fx < 0 || fy < 0 || fx >= n - 1 || fy >= n - 1 || seen.has(key))
          continue;
        seen.add(key);
        out.push({ x: fx, y: fy, h });
      }
      c = next;
    }
    return out;
  }
  /** Semua langkah yang layak dicoba, terbaik dulu */
  private options(s: Pos, p: number, wide: number) {
    const moves: Move[] = steps(this.n, s.to, s.pawns, p).map((to) => ({ to }));
    const rated = moves.map((m) => ({
      m,
      v: this.rate(this.after(s, p, m), p),
    }));
    if (s.left[p] > 0) {
      const plot = { n: this.n, pawns: s.pawns, fences: s.fences };
      const fences = this.walls(s, 1 - p)
        .filter((w) => !fenceError(plot, w))
        .map((fence) => ({
          m: { fence } as Move,
          v: this.rate(this.after(s, p, { fence }), p),
        }));
      rated.push(...fences.sort((a, b) => b.v - a.v).slice(0, wide));
    }
    return rated.sort((a, b) => b.v - a.v);
  }
  /** Tingkat Sulit: menimbang balasan demi balasan, makin dalam selama jatah hitungannya cukup */
  private plan(): Move {
    const s = this.pos(),
      p = this.cur;
    let nodes = 0,
      best = this.options(s, p, 14);
    const look = (
      s: Pos,
      p: number,
      depth: number,
      lo: number,
      hi: number,
    ): number => {
      let top = -Infinity;
      for (const x of this.options(s, p, 8)) {
        if (nodes > NODES) break;
        nodes++;
        let v = x.v;
        if (depth > 1 && v < 900)
          v = -look(this.after(s, p, x.m), 1 - p, depth - 1, -hi, -lo);
        top = Math.max(top, v);
        lo = Math.max(lo, v);
        if (lo >= hi) break;
      }
      // Jatah habis sebelum satu balasan pun dinilai
      return top === -Infinity ? 0 : top;
    };
    for (let depth = 2; depth <= 4 && best[0].v < 900; depth++) {
      let lo = -Infinity;
      const next: typeof best = [];
      for (const x of best) {
        if (nodes > NODES) break;
        const v =
          x.v >= 900 &&
          "to" in x.m &&
          Math.floor(x.m.to / this.n) === goalRow(this.n, p)
            ? x.v
            : -look(this.after(s, p, x.m), 1 - p, depth - 1, -Infinity, -lo);
        next.push({
          m: x.m,
          v: v - ("to" in x.m && x.m.to === this.back[p] ? 0.4 : 0),
        });
        lo = Math.max(lo, v);
      }
      // Putaran yang terpotong tidak dipakai: perbandingannya tidak adil
      if (next.length < best.length) break;
      // Yang tersingkir lebih awal cuma punya batas atas, jadi urutan lama dipakai untuk memecah seri
      best = next.sort((a, b) => b.v - a.v);
    }
    return best[0].m;
  }
  /** Langkah pion yang paling memendekkan jalan */
  private walk(): Move {
    const s = this.pos(),
      p = this.cur,
      dist = field(this.n, s.to, goalRow(this.n, p));
    const rated = steps(this.n, s.to, s.pawns, p).map((to) => ({
      to,
      v: dist[to] + (to === this.back[p] ? 0.6 : 0) + this.rng() * 0.4,
    }));
    return { to: rated.sort((a, b) => a.v - b.v)[0].to };
  }
  private choose(level: BotLevel): Move {
    const s = this.pos(),
      p = this.cur;
    if (level === "sulit") return this.plan();
    if (slips(level, this.rng, 0.45, 0.12)) {
      const walls =
        s.left[p] > 0 && this.rng() < 0.35
          ? this.walls(s, 1 - p).filter((w) => !fenceError(this.plot(), w))
          : [];
      return walls.length
        ? { fence: pickAny(walls, this.rng) }
        : { to: pickAny(steps(this.n, s.to, s.pawns, p), this.rng) };
    }
    // Sedang menimbang satu langkah; Mudah baru memagari kalau lawannya sudah lebih dekat
    const dist = this.distances();
    if (level !== "sedang" && (dist[1 - p] > dist[p] || this.rng() < 0.5))
      return this.walk();
    const all = this.options(s, p, 6).map((x) => ({
      m: x.m,
      v:
        x.v +
        this.rng() * 0.6 -
        ("to" in x.m && x.m.to === this.back[p] ? 0.8 : 0),
    }));
    return all.length ? all.sort((a, b) => b.v - a.v)[0].m : this.walk();
  }
  bot(_id = this.turn, level: BotLevel = "sedang") {
    return this.go(this.choose(level));
  }
  timeout(id: string): GameEvent[] {
    return [
      say("Waktu {p} habis, pionnya melangkah sendiri", id),
      ...this.go(this.walk()),
    ];
  }

  seat(id: string) {
    const p = this.ids.indexOf(id);
    return {
      cards: 0,
      called: false,
      score: p < 0 ? "" : `${this.distances()[p]} langkah lagi`,
    };
  }
  recap(ids: string[]) {
    const dist = this.distances(),
      of = (f: (p: number) => number) =>
        ids.map((id) => f(this.ids.indexOf(id)));
    return {
      rows: [
        {
          label: "Pagar dipasang",
          v: of((p) => this.fences.filter((f) => f.p === p).length),
        },
        { label: "Sisa jarak", v: of((p) => dist[p]) },
      ],
      facts: [
        {
          label: "Lama permainan",
          text: `${Math.ceil(this.ply / 2)} giliran`,
          p: "",
          q: "",
        },
      ],
    };
  }
  view(): Omit<LabirinView, "remainingMs" | "totalMs"> {
    const dist = this.distances();
    return {
      kind: "labirin",
      mode: this.mode,
      n: this.n,
      turn: this.turn,
      winner: this.winner,
      last: this.last,
      fences: this.fences,
      players: this.ids.map((id, i) => ({
        id,
        pawn: this.pawns[i],
        left: this.left[i],
        away: dist[i],
      })),
    };
  }
}
