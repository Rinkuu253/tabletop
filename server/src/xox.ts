// XOX, tiga mode:
// "normal": papan 3x3 klasik; papan penuh diulang tanpa poin.
// "hilang": papan 3x3, tiap pemain cuma punya 3 tanda; tanda ke-4 menghapus yang paling lama.
// "luas": papan tumbuh terus, 5 berjajar menang.
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import { pickAny, slips } from "./ponder.js";
import type { GameEvent, XoxMode, XoxView } from "./protocol.js";

type Cell = [number, number];
const DIRS: Cell[] = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];
/** Mode normal gampang seri, jadi dibatasi sekian papan; setelah itu poin terbanyak menang */
export const MAX_BOARDS = 9;
/** Delapan garis papan 3x3, tiap petak satu bit */
const LINES = [0o7, 0o70, 0o700, 0o111, 0o222, 0o444, 0o421, 0o124];
const key = (x: number, y: number) => `${x},${y}`;

export class Xox implements Game {
  seq = 0;
  winner: string | null = null;
  phase: "play" | "show" = "play";
  cur: number;
  /** Urut dari yang paling lama */
  moves: { x: number; y: number; p: number }[] = [];
  score = [0, 0];
  line: Cell[] = [];
  board = 1;
  private grid = new Map<string, number>();
  private count = 0;
  private readonly need: number;
  readonly target: number;
  readonly clockMs = 20_000;
  readonly pauseMs = 2200;

  constructor(
    readonly ids: string[],
    readonly mode: XoxMode,
    private first: number,
    private rng: Rng,
  ) {
    need(ids.length === 2, "XOX untuk 2 pemain");
    this.cur = this.first %= 2;
    this.need = mode === "luas" ? 5 : 3;
    this.target = mode === "luas" ? 1 : 3;
  }
  get turn() {
    return this.phase === "play" && !this.winner ? this.ids[this.cur] : "";
  }
  get actors() {
    return this.turn ? [this.turn] : [];
  }

  /** Batas papan yang boleh diisi: 3x3, atau 3 petak di luar tanda terluar */
  bounds() {
    if (this.mode !== "luas") return { x0: 0, y0: 0, x1: 2, y1: 2 };
    const xs = this.moves.map((m) => m.x),
      ys = this.moves.map((m) => m.y);
    return {
      x0: Math.min(-4, ...xs.map((x) => x - 3)),
      y0: Math.min(-4, ...ys.map((y) => y - 3)),
      x1: Math.max(4, ...xs.map((x) => x + 3)),
      y1: Math.max(4, ...ys.map((y) => y + 3)),
    };
  }
  private run(g: Map<string, number>, x: number, y: number, p: number): Cell[] {
    for (const [dx, dy] of DIRS) {
      const cells: Cell[] = [[x, y]];
      for (const s of [1, -1])
        for (let k = 1; g.get(key(x + dx * k * s, y + dy * k * s)) === p; k++)
          cells.push([x + dx * k * s, y + dy * k * s]);
      if (cells.length >= this.need) return cells;
    }
    return [];
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    const b = this.bounds();
    need(
      m?.t === "put" &&
        Number.isInteger(m.x) &&
        Number.isInteger(m.y) &&
        m.x >= b.x0 &&
        m.x <= b.x1 &&
        m.y >= b.y0 &&
        m.y <= b.y1,
      "Di luar papan",
    );
    need(!this.grid.has(key(m.x, m.y)), "Petak itu sudah terisi");
    const p = this.cur;
    if (this.mode === "hilang") {
      const mine = this.moves.filter((v) => v.p === p);
      if (mine.length === 3) {
        this.grid.delete(key(mine[0].x, mine[0].y));
        this.moves = this.moves.filter((v) => v !== mine[0]);
      }
    }
    this.grid.set(key(m.x, m.y), p);
    this.moves.push({ x: m.x, y: m.y, p });
    this.count++;
    this.seq++;
    this.line = this.run(this.grid, m.x, m.y, p);
    if (this.line.length) {
      this.score[p]++;
      if (this.score[p] >= this.target) {
        this.winner = id;
        return [{ t: "win", p: id }];
      }
      this.phase = "show";
      return [say(`{p} dapat poin, ${this.score[0]}-${this.score[1]}`, id)];
    }
    if (this.mode === "normal" && this.count === 9) {
      if (this.board < MAX_BOARDS) {
        this.phase = "show";
        return [say("Papan penuh, seri")];
      }
      const [a, b] = this.score;
      this.winner = a === b ? "draw" : this.ids[a > b ? 0 : 1];
      return [
        say(`Sudah ${MAX_BOARDS} papan`),
        ...(a === b ? [] : [{ t: "win" as const, p: this.winner }]),
      ];
    }
    if (this.count >= (this.mode === "hilang" ? 60 : 300)) {
      if (this.mode === "luas") {
        this.winner = "draw";
        return [say("Terlalu lama, seri")];
      }
      this.phase = "show";
      return [say("Terlalu lama, papan diulang tanpa poin")];
    }
    this.cur = 1 - p;
    return [];
  }
  step(): GameEvent[] {
    this.grid.clear();
    this.moves = [];
    this.line = [];
    this.count = 0;
    this.board++;
    this.first = 1 - this.first;
    this.cur = this.first;
    this.phase = "play";
    this.seq++;
    return [say(`Papan ke-${this.board}`)];
  }

  // ---------- bot ----------

  private free() {
    const b = this.bounds(),
      out: Cell[] = [];
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++)
        if (!this.grid.has(key(x, y))) out.push([x, y]);
    return out;
  }
  /** Nilai menaruh tanda p di (x,y): panjang jajaran dan ujung yang masih terbuka, di 4 arah */
  private shape(x: number, y: number, p: number) {
    let v = 0;
    for (const [dx, dy] of DIRS) {
      let len = 1,
        open = 0;
      for (const s of [1, -1]) {
        let k = 1;
        while (this.grid.get(key(x + dx * k * s, y + dy * k * s)) === p) {
          len++;
          k++;
        }
        if (!this.grid.has(key(x + dx * k * s, y + dy * k * s))) open++;
      }
      v +=
        len >= 5
          ? 1e6
          : len === 4
            ? open === 2
              ? 5e4
              : open
                ? 4e3
                : 0
            : len === 3
              ? open === 2
                ? 3e3
                : open
                  ? 200
                  : 0
              : len === 2
                ? open === 2
                  ? 120
                  : 15
                : open;
    }
    return v;
  }
  /** Tanda yang tersisa setelah pemain ini menaruh satu lagi */
  private keep(mine: Cell[]) {
    return this.mode === "hilang" && mine.length === 3 ? mine.slice(1) : mine;
  }
  private search(mine: Cell[], foe: Cell[], depth: number): number {
    // mine = tanda pemain yang jalan, urut dari yang paling lama
    if (!depth || mine.length + foe.length === 9) return 0;
    let best = -100;
    const after = this.keep(mine);
    for (let i = 0; i < 9; i++) {
      const c: Cell = [i % 3, Math.floor(i / 3)];
      if ([...mine, ...foe].some(([x, y]) => x === c[0] && y === c[1]))
        continue;
      const next = [...after, c];
      const g = new Map(next.map(([x, y]) => [key(x, y), 1]));
      const v = this.run(g, c[0], c[1], 1).length
        ? 10 + depth
        : -this.search(foe, next, depth - 1);
      if (v > best) best = v;
      if (best >= 10) break;
    }
    return best;
  }
  /** Tingkat Sulit di papan 3x3: dihitung habis, dan kalau sama kuat dipilih yang paling banyak jebakannya */
  private solve(mine: number[], foe: number[]): number {
    const fade = this.mode === "hilang",
      memo = new Map<number, number>();
    const mask = (xs: number[]) => xs.reduce((m, x) => m | (1 << x), 0);
    /** Nilai untuk yang akan jalan, setelah lawannya selesai menaruh */
    const look = (a: number[], b: number[], depth: number): number => {
      if (!depth || a.length + b.length === 9) return 0;
      const key = [...a, 9, ...b].reduce((n, x) => n * 10 + x, depth),
        old = memo.get(key);
      if (old !== undefined) return old;
      let best = -1000;
      const used = mask(a) | mask(b),
        keep = fade && a.length === 3 ? a.slice(1) : a;
      for (let i = 0; i < 9 && best < 100; i++) {
        if (used & (1 << i)) continue;
        const next = [...keep, i];
        best = Math.max(
          best,
          LINES.some((l) => (mask(next) & l) === l)
            ? 100 + depth
            : -look(b, next, depth - 1),
        );
      }
      memo.set(key, best);
      return best;
    };
    const used = mask(mine) | mask(foe),
      keep = fade && mine.length === 3 ? mine.slice(1) : mine;
    return [0, 1, 2, 3, 4, 5, 6, 7, 8]
      .filter((i) => !(used & (1 << i)))
      .map((i) => {
        const next = [...keep, i];
        if (LINES.some((l) => (mask(next) & l) === l)) return { i, v: 1000 };
        // Jebakan: balasan lawan yang langsung membuatnya kalah
        const taken = mask(next) | mask(foe),
          after = fade && foe.length === 3 ? foe.slice(1) : foe;
        const replies = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(
            (r) => !(taken & (1 << r)),
          ),
          traps = replies.filter(
            (r) => look(next, [...after, r], 6) >= 100,
          ).length;
        return {
          i,
          v:
            -look(foe, next, 9) +
            (traps / Math.max(1, replies.length)) * 0.9 +
            this.rng() * 0.05,
        };
      })
      .sort((a, b) => b.v - a.v)[0].i;
  }
  /** Tingkat Sulit di papan luas: beberapa langkah ke depan di petak-petak yang paling panas */
  private hunt(p: number): Cell {
    const b = this.bounds(),
      W = b.x1 - b.x0 + 9,
      H = b.y1 - b.y0 + 9,
      g = new Int8Array(W * H).fill(-1),
      D = [1, W, W + 1, W - 1];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (x < 4 || y < 4 || x >= W - 4 || y >= H - 4) g[y * W + x] = 2;
    const at = (x: number, y: number) => (y - b.y0 + 4) * W + x - b.x0 + 4;
    for (const m of this.moves) g[at(m.x, m.y)] = m.p;
    if (!this.moves.length) return [0, 0];
    const shape = (c: number, q: number) => {
      let v = 0;
      for (const d of D) {
        let len = 1,
          open = 0;
        for (const s of [d, -d]) {
          let k = c + s;
          while (g[k] === q) {
            len++;
            k += s;
          }
          if (g[k] === -1) open++;
        }
        v +=
          len >= 5
            ? 1e6
            : len === 4
              ? open === 2
                ? 5e4
                : open
                  ? 4e3
                  : 0
              : len === 3
                ? open === 2
                  ? 3e3
                  : open
                    ? 200
                    : 0
                : len === 2
                  ? open === 2
                    ? 120
                    : 15
                  : open;
      }
      return v;
    };
    const hot = (q: number, n: number) => {
      const out: { c: number; own: number; v: number }[] = [],
        tried = new Set<number>();
      for (let i = 0; i < g.length; i++)
        if (g[i] === 0 || g[i] === 1)
          for (const d of D)
            for (const s of [1, -1, 2, -2]) {
              const c = i + d * s;
              if (g[c] !== -1 || tried.has(c)) continue;
              tried.add(c);
              const own = shape(c, q);
              out.push({ c, own, v: own * 1.1 + shape(c, 1 - q) });
            }
      return out.sort((x, y) => y.v - x.v).slice(0, n);
    };
    /** Nilai untuk q yang akan jalan */
    const look = (q: number, depth: number, lo: number, hi: number): number => {
      const all = hot(q, depth ? 6 : 1);
      if (!all.length) return 0;
      if (all.some((x) => x.own >= 1e6)) return 1e6 + depth;
      if (!depth) return all[0].own - (all[0].v - all[0].own * 1.1) * 0.5;
      let best = -Infinity;
      for (const x of all) {
        g[x.c] = q;
        const v = -look(1 - q, depth - 1, -hi, -lo);
        g[x.c] = -1;
        best = Math.max(best, v);
        lo = Math.max(lo, v);
        if (lo >= hi) break;
      }
      return best;
    };
    const rated = hot(p, 8).map((x, i) => {
      if (x.own >= 1e6) return { c: x.c, v: Infinity };
      g[x.c] = p;
      const v = -look(1 - p, 4, -Infinity, Infinity);
      g[x.c] = -1;
      return { c: x.c, v: v - i * 0.01 };
    });
    const { c } = rated.sort((x, y) => y.v - x.v)[0];
    return [(c % W) + b.x0 - 4, Math.floor(c / W) + b.y0 - 4];
  }
  bot(id: string, level: BotLevel = "sedang") {
    const p = this.cur;
    if (slips(level, this.rng, this.mode === "luas" ? 0.3 : 0.55)) {
      // Asal, tapi di papan luas tetap dekat tanda yang sudah ada
      const near = this.free().filter(
        ([x, y]) =>
          !this.moves.length ||
          this.moves.some(
            (m) => Math.max(Math.abs(m.x - x), Math.abs(m.y - y)) <= 1,
          ),
      );
      const [x, y] = pickAny(near.length ? near : this.free(), this.rng);
      return this.act(id, { t: "put", x, y });
    }
    if (level === "sulit") {
      const at = (q: number) =>
          this.moves.filter((m) => m.p === q).map((m) => m.y * 3 + m.x),
        i = this.mode === "luas" ? 0 : this.solve(at(p), at(1 - p));
      const [x, y] =
        this.mode === "luas" ? this.hunt(p) : [i % 3, Math.floor(i / 3)];
      return this.act(id, { t: "put", x, y });
    }
    let rated: { c: Cell; v: number }[];
    if (this.mode === "luas") {
      rated = this.free().map((c) => ({
        c,
        v:
          this.shape(...c, p) * 1.1 +
          this.shape(...c, 1 - p) -
          Math.hypot(...c) * 0.01 +
          this.rng(),
      }));
    } else {
      const of = (q: number) =>
        this.moves.filter((m) => m.p === q).map((m): Cell => [m.x, m.y]);
      const mine = of(p),
        foe = of(1 - p),
        after = this.keep(mine);
      rated = this.free().map((c) => {
        const next = [...after, c];
        const win = this.run(
          new Map(next.map(([x, y]) => [key(x, y), 1])),
          c[0],
          c[1],
          1,
        ).length;
        // Sengaja tidak melihat terlalu jauh supaya masih bisa dikalahkan
        return {
          c,
          v:
            (win ? 100 : -this.search(foe, next, 3)) +
            this.rng() * 3 +
            (c[0] === 1 && c[1] === 1 ? 0.5 : 0),
        };
      });
    }
    const [x, y] = rated.sort((a, b) => b.v - a.v)[0].c;
    return this.act(id, { t: "put", x, y });
  }
  timeout(id: string) {
    const f = this.free();
    const [x, y] = f[Math.floor(this.rng() * f.length)];
    return this.act(id, { t: "put", x, y });
  }
  seat(id: string) {
    return {
      cards: 0,
      called: false,
      score:
        this.target > 1 ? `${this.score[this.ids.indexOf(id)] ?? 0} poin` : "",
    };
  }
  view(): Omit<XoxView, "remainingMs" | "totalMs"> {
    const mine = this.moves.filter((m) => m.p === this.cur);
    return {
      kind: "xox",
      mode: this.mode,
      turn: this.turn,
      winner: this.winner,
      ids: this.ids,
      moves: this.moves,
      line: this.line,
      score: this.score,
      target: this.target,
      bounds: this.bounds(),
      fading:
        this.mode === "hilang" && this.phase === "play" && mine.length === 3
          ? [mine[0].x, mine[0].y]
          : null,
    };
  }
}
