// Halma di papan bintang: geser satu lubang atau lompat beruntun, sampai semua pion pindah ke sudut seberang.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import { away, camp, CORNERS, HOLES, opposite, reach } from "./halma-board.js";
import { pickAny, slips } from "./ponder.js";
import type { GameEvent, HalmaView } from "./protocol.js";

/** Mulai putaran ini, pion lawan yang belum keluar dari sudut tujuanmu tidak lagi menghalangi kemenanganmu */
export const FREE_ROUND = 30;
const MAX_ROUND = 200;
interface Side {
  id: string;
  corner: number;
  pawns: number[];
  home: Set<number>;
  goal: Set<number>;
  hops: number;
  best: number;
}

export class Halma implements Game {
  seq = 0;
  winner: string | null = null;
  lagMs = 0;
  readonly clockMs = 45_000;
  round = 1;
  private cur = 0;
  /** Urut giliran, searah jarum jam */
  private sides: Side[];
  private last: { p: string; pawn: number; path: number[] } | null = null;

  constructor(
    ids: string[],
    readonly men: number,
    first: number,
    private rng: Rng,
  ) {
    need(CORNERS[ids.length], "Halma untuk 2-6 pemain");
    const order = ids.map((_, i) => ids[(first + i) % ids.length]);
    // Kursi menentukan sudut, supaya urutan di papan sama dengan urutan duduk
    this.sides = order.map((id) => {
      const corner = CORNERS[ids.length][ids.indexOf(id)],
        pawns = camp(corner, men);
      return {
        id,
        corner,
        pawns,
        home: new Set(pawns),
        goal: new Set(camp(opposite(corner), men)),
        hops: 0,
        best: 0,
      };
    });
  }
  get turn() {
    return this.sides[this.cur].id;
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }

  // Getter, bukan isi objek: ronde yang disimpan tidak bisa memuat fungsi
  private get full() {
    return (h: number) => this.sides.some((s) => s.pawns.includes(h));
  }
  /** Tujuan yang sah; pion yang sudah masuk sudut tujuan tidak boleh keluar lagi */
  private moves(s: Side, k: number) {
    const out = reach(this.full, s.pawns[k]);
    if (s.goal.has(s.pawns[k]))
      for (const h of out.keys()) if (!s.goal.has(h)) out.delete(h);
    return out;
  }
  private done(s: Side) {
    const mine = s.pawns.filter((h) => s.goal.has(h)).length;
    if (mine === this.men) return true;
    if (this.round < FREE_ROUND || !mine) return false;
    const squat = this.sides
      .filter((x) => x !== s)
      .flatMap((x) =>
        x.pawns.filter((h) => s.goal.has(h) && x.home.has(h)),
      ).length;
    return mine + squat === this.men;
  }
  private go(k: number, path: number[]): GameEvent[] {
    const s = this.sides[this.cur],
      from = s.pawns[k],
      to = path[path.length - 1],
      jumps = this.isJump(path) ? path.length - 1 : 0;
    s.pawns[k] = to;
    s.hops += jumps;
    s.best = Math.max(s.best, jumps);
    this.last = { p: s.id, pawn: k, path };
    this.lagMs = path.length * 190 + 150;
    const ev: GameEvent[] = [
      { t: "leap", p: s.id, pawn: k, path },
      say(jumps ? `{p} lompat ${jumps} kali` : "{p} geser satu langkah", s.id),
    ];
    if (!s.goal.has(from) && s.goal.has(to))
      ev.push(
        say(`{p} memasukkan pion, ${this.inside(s)} dari ${this.men}`, s.id),
      );
    if (this.done(s)) {
      this.seq++;
      this.winner = s.id;
      return [...ev, { t: "win", p: s.id }];
    }
    return [...ev, ...this.next()];
  }
  private isJump(path: number[]) {
    const [a, b] = [HOLES[path[0]], HOLES[path[1]]];
    return Math.max(...a.map((v, i) => Math.abs(v - b[i]))) > 1;
  }
  private next(): GameEvent[] {
    this.seq++;
    const ev: GameEvent[] = [];
    for (let n = 0; n < this.sides.length; n++) {
      this.cur = (this.cur + 1) % this.sides.length;
      if (!this.cur && ++this.round > MAX_ROUND) return [...ev, ...this.stop()];
      const s = this.sides[this.cur];
      if (s.pawns.some((_, k) => this.moves(s, k).size)) return ev;
      ev.push(say("{p} tidak bisa jalan, dilewati", s.id));
    }
    return [...ev, ...this.stop()];
  }
  /** Terlalu lama atau semua terkunci: yang paling dekat ke tujuannya menang */
  private stop(): GameEvent[] {
    const far = this.sides.map((s) => this.distance(s)),
      low = Math.min(...far),
      best = this.sides.filter((_, i) => far[i] === low);
    this.winner = best.length > 1 ? "draw" : best[0].id;
    return best.length > 1
      ? [say("Terlalu lama, seri")]
      : [
          say("Terlalu lama, {p} paling dekat ke tujuan", best[0].id),
          { t: "win", p: best[0].id },
        ];
  }
  private distance(s: Side) {
    return s.pawns.reduce((n, h) => n + away(h, opposite(s.corner)), 0);
  }
  private inside(s: Side) {
    return s.pawns.filter((h) => s.goal.has(h)).length;
  }

  act(id: string, m: any): GameEvent[] {
    need(this.turn === id && !this.winner, "Belum giliran kamu");
    const s = this.sides[this.cur];
    need(
      m?.t === "move" &&
        Number.isInteger(m.pawn) &&
        m.pawn >= 0 &&
        m.pawn < this.men,
      "Pesan tidak dikenal",
    );
    const path = this.moves(s, m.pawn).get(m.to);
    need(path, "Pion itu tidak bisa ke situ");
    return this.go(m.pawn, path);
  }

  // ---------- bot ----------

  /** Makin kecil makin bagus: jarak ke lubang tujuan yang masih kosong, dan yang tertinggal di belakang dihukum lebih berat */
  private rate(s: Side, sharp = false) {
    const tip = opposite(s.corner),
      open = [...s.goal].filter((h) => !this.full(h));
    let v = 0;
    for (const h of s.pawns) {
      const d = away(h, tip);
      v += d + d * d * (sharp ? 0.12 : 0.045);
      if (!s.goal.has(h)) {
        v += 1.5;
        if (open.length)
          v += Math.min(...open.map((g) => this.gap(h, g))) * 0.35;
      }
      // Lewat tengah papan lebih banyak batu loncatan
      const [x, y, z] = HOLES[h],
        c = s.corner % 3 === 0 ? x - y : s.corner % 3 === 1 ? y - z : z - x;
      v += Math.abs(c) * (sharp ? 0.1 : 0.03);
    }
    return v;
  }
  private gap(a: number, b: number) {
    return Math.max(...HOLES[a].map((v, i) => Math.abs(v - HOLES[b][i])));
  }
  bot(_id = this.turn, level: BotLevel = "sedang"): GameEvent[] {
    const s = this.sides[this.cur],
      sharp = level === "sulit",
      base = this.rate(s, sharp),
      back = this.last?.p === s.id ? this.last : this.trail.get(s.id);
    const all: { k: number; path: number[]; v: number }[] = [];
    s.pawns.forEach((from, k) => {
      for (const [to, path] of this.moves(s, k)) {
        s.pawns[k] = to;
        // Bolak-balik di tempat yang sama tidak ada gunanya
        all.push({
          k,
          path,
          v:
            base -
            this.rate(s, sharp) +
            this.rng() * 0.6 -
            (back && back.pawn === k && back.path[0] === to ? 3 : 0),
        });
        s.pawns[k] = from;
      }
    });
    all.sort((a, b) => b.v - a.v);
    if (slips(level, this.rng, 0.75, 0.12)) {
      const m = pickAny(all.slice(0, Math.ceil(all.length * 0.45)), this.rng);
      this.trail.set(s.id, { p: s.id, pawn: m.k, path: m.path });
      return this.go(m.k, m.path);
    }
    const near =
      level === "sulit"
        ? this.plan(s, all)
        : all
            .slice(0, 10)
            .map((m) => {
              const from = s.pawns[m.k],
                now =
                  ((s.pawns[m.k] = m.path[m.path.length - 1]), this.rate(s));
              let next = 0;
              s.pawns.forEach((h, k) => {
                for (const to of this.moves(s, k).keys()) {
                  s.pawns[k] = to;
                  next = Math.max(next, now - this.rate(s));
                  s.pawns[k] = h;
                }
              });
              s.pawns[m.k] = from;
              return { ...m, v: m.v + next * 0.55 };
            })
            .sort((a, b) => b.v - a.v)[0];
    const ev = this.go(near.k, near.path);
    this.trail.set(s.id, { p: s.id, pawn: near.k, path: near.path });
    return ev;
  }
  /** Tingkat Sulit: tiga langkah sendiri ke depan, cabangnya makin sempit */
  private plan(s: Side, all: { k: number; path: number[]; v: number }[]) {
    const best = (depth: number, wide: number): number => {
      const now = this.rate(s, true),
        next: { k: number; to: number; v: number }[] = [];
      s.pawns.forEach((h, k) => {
        for (const to of this.moves(s, k).keys()) {
          s.pawns[k] = to;
          next.push({ k, to, v: now - this.rate(s, true) });
          s.pawns[k] = h;
        }
      });
      next.sort((a, b) => b.v - a.v);
      if (depth === 1 || !next.length) return next[0]?.v ?? 0;
      return Math.max(
        ...next.slice(0, wide).map((m) => {
          const h = s.pawns[m.k];
          s.pawns[m.k] = m.to;
          const v = m.v + 0.85 * best(depth - 1, wide);
          s.pawns[m.k] = h;
          return v;
        }),
      );
    };
    return all
      .slice(0, 8)
      .map((m) => {
        const h = s.pawns[m.k];
        s.pawns[m.k] = m.path[m.path.length - 1];
        const v = m.v + 0.85 * best(2, 4);
        s.pawns[m.k] = h;
        return { ...m, v };
      })
      .sort((a, b) => b.v - a.v)[0];
  }
  /** Langkah terakhir tiap bot */
  private trail = new Map<
    string,
    { p: string; pawn: number; path: number[] }
  >();
  timeout(id: string): GameEvent[] {
    return [say("Waktu {p} habis, langkahnya dipilihkan", id), ...this.bot()];
  }

  seat(id: string) {
    const s = this.sides.find((x) => x.id === id);
    return {
      cards: 0,
      called: false,
      score: s ? `${this.inside(s)} pion sampai` : "",
    };
  }
  recap(ids: string[]) {
    const of = (f: (s: Side) => number) =>
      ids.map((id) => f(this.sides.find((s) => s.id === id)!));
    return {
      rows: [
        { label: "Lompatan", v: of((s) => s.hops) },
        { label: "Beruntun terpanjang", v: of((s) => s.best) },
        {
          label: "Sisa jarak",
          v: of(
            (s) =>
              this.distance(s) -
              camp(s.corner, this.men).reduce(
                (n, h) => n + away(h, s.corner),
                0,
              ),
          ),
        },
      ],
      facts: [
        {
          label: "Lama permainan",
          text: `${Math.min(this.round, MAX_ROUND)} putaran`,
          p: "",
          q: "",
        },
      ],
    };
  }
  view(): Omit<HalmaView, "remainingMs" | "totalMs"> {
    return {
      kind: "halma",
      men: this.men,
      round: this.round,
      turn: this.winner ? "" : this.turn,
      winner: this.winner,
      players: this.sides.map((s) => ({
        id: s.id,
        corner: s.corner,
        pawns: s.pawns,
        home: this.inside(s),
      })),
      last: this.last,
    };
  }
}
