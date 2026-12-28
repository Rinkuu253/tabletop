// Balik Warna: taruh keping untuk menjepit keping lawan sampai berubah warna. Terbanyak saat papan buntu yang menang.
import { flips, movesOf, opening } from "./balik-board.js";
import type { BotLevel } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import { pickAny, slips } from "./ponder.js";
import type { BalikView, GameEvent } from "./protocol.js";

/** Batas posisi yang dihitung bot Sulit tiap langkah; inilah yang menjaga server tidak tertahan */
const NODES = 6000;
/** Mulai sisa petak sebanyak ini, bot Sulit menghitung sampai habis */
const ENDGAME = 9;

/** Nilai letak: pojok tidak bisa dibalik lagi, petak di sebelahnya membuka pojok untuk lawan */
function weights(n: number) {
  const out = new Array<number>(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const a = Math.min(x, n - 1 - x),
        b = Math.min(y, n - 1 - y),
        lo = Math.min(a, b),
        hi = Math.max(a, b);
      out[y * n + x] =
        hi === 0
          ? 100
          : lo === 0 && hi === 1
            ? -22
            : lo === 1 && hi === 1
              ? -45
              : lo === 0
                ? 10
                : lo === 1
                  ? -4
                  : 1;
    }
  return out;
}

export class Balik implements Game {
  seq = 0;
  winner: string | null = null;
  lagMs = 0;
  readonly clockMs = 40_000;
  readonly n: number;
  private cells: number[];
  private cur: number;
  private last: { p: string; at: number; flipped: number[] } | null = null;
  private most = [0, 0];
  private passes = [0, 0];

  constructor(
    readonly ids: string[],
    mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length === 2, "Balik Warna untuk 2 pemain");
    this.n = mode === "6" ? 6 : 8;
    this.cells = opening(this.n);
    this.cur = first % 2;
  }
  get turn() {
    return this.winner ? "" : this.ids[this.cur];
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }
  private count(p: number) {
    return this.cells.reduce((k, c) => k + Number(c === p), 0);
  }

  act(id: string, m: any): GameEvent[] {
    need(this.turn === id, "Belum giliran kamu");
    need(
      m?.t === "put" &&
        Number.isInteger(m.at) &&
        m.at >= 0 &&
        m.at < this.cells.length,
      "Pesan tidak dikenal",
    );
    need(
      flips(this.cells, this.n, m.at, this.cur).length,
      "Di situ tidak ada yang terjepit",
    );
    return this.put(m.at);
  }
  private put(at: number): GameEvent[] {
    const p = this.cur,
      id = this.ids[p],
      turned = flips(this.cells, this.n, at, p),
      events: GameEvent[] = [];
    for (const c of turned) this.cells[c] = p;
    this.cells[at] = p;
    this.last = { p: id, at, flipped: turned };
    this.most[p] = Math.max(this.most[p], turned.length);
    this.lagMs = 500;
    this.seq++;
    if (movesOf(this.cells, this.n, 1 - p).length) {
      this.cur = 1 - p;
      return events;
    }
    if (movesOf(this.cells, this.n, p).length) {
      this.passes[1 - p]++;
      events.push(
        say("{p} tidak bisa jalan, giliran dilewati", this.ids[1 - p]),
      );
      return events;
    }
    const a = this.count(0),
      b = this.count(1);
    this.winner = a === b ? "draw" : this.ids[a > b ? 0 : 1];
    events.push(
      say(`Papan buntu, ${Math.max(a, b)} lawan ${Math.min(a, b)}`),
      ...(a === b ? [] : [{ t: "win" as const, p: this.winner }]),
    );
    return events;
  }

  // ---------- bot ----------

  /** Nilai papan untuk p: letak, kebebasan melangkah, dan di akhir jumlah keping */
  private rate(cells: number[], p: number, w: number[]) {
    let place = 0,
      filled = 0,
      diff = 0,
      free = 0;
    const n = this.n;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (c === -1) continue;
      const s = c === p ? 1 : -1;
      filled++;
      diff += s;
      // Petak di sebelah pojok tidak berbahaya lagi kalau pojoknya sudah terisi
      const x = i % n < n / 2 ? 0 : n - 1,
        y = i < (n * n) / 2 ? 0 : n - 1;
      place += s * (w[i] < 0 && cells[y * n + x] !== -1 ? 2 : w[i]);
    }
    free = movesOf(cells, n, p).length - movesOf(cells, n, 1 - p).length;
    return place + free * 9 + diff * (filled > cells.length * 0.8 ? 6 : -1);
  }
  private apply(cells: number[], at: number, p: number) {
    const next = cells.slice();
    for (const c of flips(cells, this.n, at, p)) next[c] = p;
    next[at] = p;
    return next;
  }
  /** Tingkat Sulit: menimbang balasan demi balasan; mendekati akhir dihitung sampai papan buntu */
  private plan(moves: number[]) {
    const w = weights(this.n),
      p = this.cur,
      empty = this.cells.filter((c) => c === -1).length;
    let nodes = 0,
      cap = NODES,
      exact = false;
    const final = (cells: number[], q: number) =>
      cells.reduce((k, c) => k + (c === q ? 1 : c === 1 - q ? -1 : 0), 0) *
      1000;
    const look = (
      cells: number[],
      q: number,
      depth: number,
      lo: number,
      hi: number,
      passed: boolean,
    ): number => {
      nodes++;
      if (!exact && !depth) return this.rate(cells, q, w);
      const all = movesOf(cells, this.n, q);
      if (!all.length)
        return passed
          ? final(cells, q)
          : -look(cells, 1 - q, depth, -hi, -lo, true);
      let top = -Infinity;
      for (const at of all.sort((a, b) => w[b] - w[a])) {
        const v = -look(
          this.apply(cells, at, q),
          1 - q,
          depth - 1,
          -hi,
          -lo,
          false,
        );
        top = Math.max(top, v);
        lo = Math.max(lo, v);
        if (lo >= hi || nodes > cap) break;
      }
      return top;
    };
    let order = [...moves].sort((a, b) => w[b] - w[a]);
    const search = (depth: number) => {
      let lo = -Infinity;
      const rated: { at: number; v: number }[] = [];
      for (const at of order) {
        const v = -look(
          this.apply(this.cells, at, p),
          1 - p,
          depth - 1,
          -Infinity,
          -lo,
          false,
        );
        if (nodes > cap) return null;
        rated.push({ at, v: v + this.rng() * 0.5 });
        lo = Math.max(lo, v);
      }
      return rated.sort((a, b) => b.v - a.v).map((x) => x.at);
    };
    for (let depth = 2; depth <= 7; depth++) {
      const next = search(depth);
      if (!next) break;
      order = next;
    }
    if (empty <= ENDGAME) {
      exact = true;
      nodes = 0;
      cap = NODES * 2;
      order = search(empty) ?? order;
    }
    return order[0];
  }
  private choose(level: BotLevel): number {
    const moves = movesOf(this.cells, this.n, this.cur);
    if (moves.length < 2) return moves[0];
    if (level === "sulit") return this.plan(moves);
    if (slips(level, this.rng, 0.45, 0.1)) return pickAny(moves, this.rng);
    const w = weights(this.n),
      p = this.cur;
    const rated = moves.map((at) => {
      // Mudah cuma ingin membalik sebanyak-banyaknya; Sedang melihat letak dan balasan lawan
      if (level !== "sedang")
        return {
          at,
          v:
            flips(this.cells, this.n, at, p).length +
            (w[at] === 100 ? 5 : 0) +
            this.rng() * 2,
        };
      const next = this.apply(this.cells, at, p);
      return {
        at,
        v:
          w[at] -
          movesOf(next, this.n, 1 - p).length * 8 -
          flips(this.cells, this.n, at, p).length +
          this.rng() * 12,
      };
    });
    return rated.sort((a, b) => b.v - a.v)[0].at;
  }
  bot(_id = this.turn, level: BotLevel = "sedang") {
    return this.put(this.choose(level));
  }
  timeout(id: string): GameEvent[] {
    return [
      say("Waktu {p} habis, kepingnya ditaruhkan", id),
      ...this.put(pickAny(movesOf(this.cells, this.n, this.cur), this.rng)),
    ];
  }

  seat(id: string) {
    const p = this.ids.indexOf(id);
    return {
      cards: 0,
      called: false,
      score: p < 0 ? "" : `${this.count(p)} keping`,
    };
  }
  recap(ids: string[]) {
    const of = (f: (p: number) => number) =>
      ids.map((id) => f(this.ids.indexOf(id)));
    return {
      rows: [
        { label: "Keping di akhir", v: of((p) => this.count(p)) },
        { label: "Balikan terbanyak", v: of((p) => this.most[p]) },
        { label: "Giliran dilewati", v: of((p) => this.passes[p]) },
      ],
    };
  }
  view(): Omit<BalikView, "remainingMs" | "totalMs"> {
    return {
      kind: "balik",
      n: this.n,
      turn: this.turn,
      winner: this.winner,
      ids: this.ids,
      cells: this.cells,
      last: this.last,
      score: [this.count(0), this.count(1)],
      legal: this.winner ? [] : movesOf(this.cells, this.n, this.cur),
    };
  }
}
