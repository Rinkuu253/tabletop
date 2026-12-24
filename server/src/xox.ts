// XOX, tiga mode:
// "normal": papan 3x3 klasik; papan penuh diulang tanpa poin.
// "hilang": papan 3x3, tiap pemain cuma punya 3 tanda; tanda ke-4 menghapus yang paling lama.
// "luas": papan tumbuh terus, 5 berjajar menang.
import { need, say, type Game, type Rng } from "./game.js";
import type { GameEvent, XoxMode, XoxView } from "./protocol.js";

type Cell = [number, number];
const DIRS: Cell[] = [[1, 0], [0, 1], [1, 1], [1, -1]];
/** Mode normal gampang seri, jadi dibatasi sekian papan; setelah itu poin terbanyak menang */
export const MAX_BOARDS = 9;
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

  constructor(readonly ids: string[], readonly mode: XoxMode, private first: number, private rng: Rng) {
    need(ids.length === 2, "XOX untuk 2 pemain");
    this.cur = this.first %= 2;
    this.need = mode === "luas" ? 5 : 3;
    this.target = mode === "luas" ? 1 : 3;
  }
  get turn() { return this.phase === "play" && !this.winner ? this.ids[this.cur] : ""; }
  get actors() { return this.turn ? [this.turn] : []; }

  /** Batas papan yang boleh diisi: 3x3, atau 3 petak di luar tanda terluar */
  bounds() {
    if (this.mode !== "luas") return { x0: 0, y0: 0, x1: 2, y1: 2 };
    const xs = this.moves.map((m) => m.x), ys = this.moves.map((m) => m.y);
    return { x0: Math.min(-4, ...xs.map((x) => x - 3)), y0: Math.min(-4, ...ys.map((y) => y - 3)), x1: Math.max(4, ...xs.map((x) => x + 3)), y1: Math.max(4, ...ys.map((y) => y + 3)) };
  }
  private run(g: Map<string, number>, x: number, y: number, p: number): Cell[] {
    for (const [dx, dy] of DIRS) {
      const cells: Cell[] = [[x, y]];
      for (const s of [1, -1]) for (let k = 1; g.get(key(x + dx * k * s, y + dy * k * s)) === p; k++) cells.push([x + dx * k * s, y + dy * k * s]);
      if (cells.length >= this.need) return cells;
    }
    return [];
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    const b = this.bounds();
    need(m?.t === "put" && Number.isInteger(m.x) && Number.isInteger(m.y) && m.x >= b.x0 && m.x <= b.x1 && m.y >= b.y0 && m.y <= b.y1, "Di luar papan");
    need(!this.grid.has(key(m.x, m.y)), "Petak itu sudah terisi");
    const p = this.cur;
    if (this.mode === "hilang") {
      const mine = this.moves.filter((v) => v.p === p);
      if (mine.length === 3) { this.grid.delete(key(mine[0].x, mine[0].y)); this.moves = this.moves.filter((v) => v !== mine[0]); }
    }
    this.grid.set(key(m.x, m.y), p);
    this.moves.push({ x: m.x, y: m.y, p });
    this.count++;
    this.seq++;
    this.line = this.run(this.grid, m.x, m.y, p);
    if (this.line.length) {
      this.score[p]++;
      if (this.score[p] >= this.target) { this.winner = id; return [{ t: "win", p: id }]; }
      this.phase = "show";
      return [say(`{p} dapat poin, ${this.score[0]}-${this.score[1]}`, id)];
    }
    if (this.mode === "normal" && this.count === 9) {
      if (this.board < MAX_BOARDS) { this.phase = "show"; return [say("Papan penuh, seri")]; }
      const [a, b] = this.score;
      this.winner = a === b ? "draw" : this.ids[a > b ? 0 : 1];
      return [say(`Sudah ${MAX_BOARDS} papan`), ...(a === b ? [] : [{ t: "win" as const, p: this.winner }])];
    }
    if (this.count >= (this.mode === "hilang" ? 60 : 300)) {
      if (this.mode === "luas") { this.winner = "draw"; return [say("Terlalu lama, seri")]; }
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
    const b = this.bounds(), out: Cell[] = [];
    for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (!this.grid.has(key(x, y))) out.push([x, y]);
    return out;
  }
  /** Nilai menaruh tanda p di (x,y): panjang jajaran dan ujung yang masih terbuka, di 4 arah */
  private shape(x: number, y: number, p: number) {
    let v = 0;
    for (const [dx, dy] of DIRS) {
      let len = 1, open = 0;
      for (const s of [1, -1]) {
        let k = 1;
        while (this.grid.get(key(x + dx * k * s, y + dy * k * s)) === p) { len++; k++; }
        if (!this.grid.has(key(x + dx * k * s, y + dy * k * s))) open++;
      }
      v += len >= 5 ? 1e6 : len === 4 ? (open === 2 ? 5e4 : open ? 4e3 : 0) : len === 3 ? (open === 2 ? 3e3 : open ? 200 : 0) : len === 2 ? (open === 2 ? 120 : 15) : open;
    }
    return v;
  }
  /** Tanda yang tersisa setelah pemain ini menaruh satu lagi */
  private keep(mine: Cell[]) { return this.mode === "hilang" && mine.length === 3 ? mine.slice(1) : mine; }
  private search(mine: Cell[], foe: Cell[], depth: number): number {
    // mine = tanda pemain yang jalan, urut dari yang paling lama
    if (!depth || mine.length + foe.length === 9) return 0;
    let best = -100;
    const after = this.keep(mine);
    for (let i = 0; i < 9; i++) {
      const c: Cell = [i % 3, Math.floor(i / 3)];
      if ([...mine, ...foe].some(([x, y]) => x === c[0] && y === c[1])) continue;
      const next = [...after, c];
      const g = new Map(next.map(([x, y]) => [key(x, y), 1]));
      const v = this.run(g, c[0], c[1], 1).length ? 10 + depth : -this.search(foe, next, depth - 1);
      if (v > best) best = v;
      if (best >= 10) break;
    }
    return best;
  }
  bot(id: string) {
    const p = this.cur;
    let rated: { c: Cell; v: number }[];
    if (this.mode === "luas") {
      rated = this.free().map((c) => ({ c, v: this.shape(...c, p) * 1.1 + this.shape(...c, 1 - p) - Math.hypot(...c) * 0.01 + this.rng() }));
    } else {
      const of = (q: number) => this.moves.filter((m) => m.p === q).map((m): Cell => [m.x, m.y]);
      const mine = of(p), foe = of(1 - p), after = this.keep(mine);
      rated = this.free().map((c) => {
        const next = [...after, c];
        const win = this.run(new Map(next.map(([x, y]) => [key(x, y), 1])), c[0], c[1], 1).length;
        // Sengaja tidak melihat terlalu jauh supaya masih bisa dikalahkan
        return { c, v: (win ? 100 : -this.search(foe, next, 3)) + this.rng() * 3 + (c[0] === 1 && c[1] === 1 ? 0.5 : 0) };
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
  seat(id: string) { return { cards: 0, called: false, score: this.target > 1 ? `${this.score[this.ids.indexOf(id)] ?? 0} poin` : "" }; }
  view(): Omit<XoxView, "remainingMs" | "totalMs"> {
    const mine = this.moves.filter((m) => m.p === this.cur);
    return {
      kind: "xox", mode: this.mode, turn: this.turn, winner: this.winner, ids: this.ids, moves: this.moves, line: this.line, score: this.score, target: this.target,
      bounds: this.bounds(), fading: this.mode === "hilang" && this.phase === "play" && mine.length === 3 ? [mine[0].x, mine[0].y] : null,
    };
  }
}
