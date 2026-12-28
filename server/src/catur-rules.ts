// Aturan catur dan mesin berpikirnya. Petak 0 = a1, 7 = h1, 63 = h8. Buah putih positif, hitam negatif.
import type { Rng } from "./game.js";

export const P = 1,
  N = 2,
  B = 3,
  R = 4,
  Q = 5,
  K = 6;
/** Langkah dibungkus satu angka: asal, tujuan, promosi, dan tanda khusus */
export type Move = number;
const EP = 1,
  CASTLE = 2,
  DOUBLE = 3;
export const from = (m: Move) => m & 63,
  to = (m: Move) => (m >> 6) & 63,
  promo = (m: Move) => (m >> 12) & 7;
const flag = (m: Move) => m >> 15;
const pack = (a: number, b: number, up = 0, f = 0): Move =>
  a | (b << 6) | (up << 12) | (f << 15);
/** Hak rokade: 1 putih pendek, 2 putih panjang, 4 hitam pendek, 8 hitam panjang */
const LOSE = new Uint8Array(64).fill(15);
for (const [sq, keep] of [
  [0, 13],
  [4, 12],
  [7, 14],
  [56, 7],
  [60, 3],
  [63, 11],
])
  LOSE[sq] = keep;

const file = (s: number) => s & 7,
  rank = (s: number) => s >> 3;
const ray = (s: number, dx: number, dy: number, far: boolean) => {
  const out: number[] = [];
  for (
    let x = file(s) + dx, y = rank(s) + dy;
    x >= 0 && x < 8 && y >= 0 && y < 8;
    x += dx, y += dy
  ) {
    out.push(y * 8 + x);
    if (!far) break;
  }
  return out;
};
const ROOK = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  BISHOP = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  HOP = [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ];
const each = <T>(f: (s: number) => T) =>
  Array.from({ length: 64 }, (_, s) => f(s));
const RAYS_R = each((s) =>
    ROOK.map(([x, y]) => ray(s, x, y, true)).filter((r) => r.length),
  ),
  RAYS_B = each((s) =>
    BISHOP.map(([x, y]) => ray(s, x, y, true)).filter((r) => r.length),
  );
const RAYS_Q = each((s) => [...RAYS_R[s], ...RAYS_B[s]]);
const KNIGHT = each((s) => HOP.flatMap(([x, y]) => ray(s, x, y, false))),
  KING = each((s) =>
    [...ROOK, ...BISHOP].flatMap(([x, y]) => ray(s, x, y, false)),
  );
/** Petak yang dipukul pion di s: [putih, hitam] */
const PAWN = [1, -1].map((d) =>
  each((s) => [...ray(s, -1, d, false), ...ray(s, 1, d, false)]),
);

// Sidik posisi, untuk mengenali posisi yang berulang
let seed = 20261224;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) | 0;
};
const Z1 = Int32Array.from({ length: 13 * 64 }, rand),
  Z2 = Int32Array.from({ length: 13 * 64 }, rand);
const C1 = Int32Array.from({ length: 16 }, rand),
  C2 = Int32Array.from({ length: 16 }, rand),
  E1 = Int32Array.from({ length: 65 }, rand),
  E2 = Int32Array.from({ length: 65 }, rand),
  S1 = rand(),
  S2 = rand();

interface Undo {
  m: Move;
  took: number;
  castle: number;
  ep: number;
  half: number;
  h1: number;
  h2: number;
}

export class Position {
  board = new Int8Array(64);
  side: 1 | -1 = 1;
  castle = 0;
  /** Petak yang bisa dipukul en passant, -1 = tidak ada */
  ep = -1;
  /** Setengah langkah sejak pion terakhir jalan atau ada yang dimakan */
  half = 0;
  h1 = 0;
  h2 = 0;
  /** Letak raja [putih, hitam] */
  king = [4, 60];
  private undo: Undo[] = [];

  constructor(
    fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  ) {
    const [rows, side, castle, ep, half] = fen.split(" ");
    rows.split("/").forEach((row, r) => {
      let x = 0;
      for (const c of row) {
        if (c >= "1" && c <= "8") {
          x += Number(c);
          continue;
        }
        const k = "pnbrqk".indexOf(c.toLowerCase()) + 1,
          s = (7 - r) * 8 + x++;
        this.put(s, c === c.toLowerCase() ? -k : k);
        if (k === K) this.king[c === "K" ? 0 : 1] = s;
      }
    });
    if (side === "b") {
      this.side = -1;
      this.h1 ^= S1;
      this.h2 ^= S2;
    }
    for (const c of castle ?? "-")
      this.castle |= { K: 1, Q: 2, k: 4, q: 8 }[c] ?? 0;
    if (ep && ep !== "-")
      this.ep = ep.charCodeAt(0) - 97 + (Number(ep[1]) - 1) * 8;
    this.half = Number(half ?? 0) || 0;
    this.h1 ^= C1[this.castle] ^ E1[this.ep + 1];
    this.h2 ^= C2[this.castle] ^ E2[this.ep + 1];
  }
  private put(s: number, p: number) {
    const old = this.board[s];
    if (old) {
      const i = (old + 6) * 64 + s;
      this.h1 ^= Z1[i];
      this.h2 ^= Z2[i];
    }
    if (p) {
      const i = (p + 6) * 64 + s;
      this.h1 ^= Z1[i];
      this.h2 ^= Z2[i];
    }
    this.board[s] = p;
  }

  attacked(s: number, by: 1 | -1) {
    const b = this.board;
    for (const a of PAWN[by === 1 ? 1 : 0][s]) if (b[a] === P * by) return true;
    for (const a of KNIGHT[s]) if (b[a] === N * by) return true;
    for (const a of KING[s]) if (b[a] === K * by) return true;
    for (const line of RAYS_R[s])
      for (const a of line)
        if (b[a]) {
          if (b[a] === R * by || b[a] === Q * by) return true;
          break;
        }
    for (const line of RAYS_B[s])
      for (const a of line)
        if (b[a]) {
          if (b[a] === B * by || b[a] === Q * by) return true;
          break;
        }
    return false;
  }
  get check() {
    return this.attacked(
      this.king[this.side === 1 ? 0 : 1],
      -this.side as 1 | -1,
    );
  }

  /** Langkah yang mungkin tanpa memeriksa rajanya. `loud` = cuma makan dan promosi */
  gen(loud = false): Move[] {
    const out: Move[] = [],
      b = this.board,
      me = this.side,
      up = me === 1 ? 8 : -8;
    const pawn = (a: number, t: number, f = 0) => {
      if (rank(t) === (me === 1 ? 7 : 0))
        for (const k of [Q, N, R, B]) out.push(pack(a, t, k));
      else out.push(pack(a, t, 0, f));
    };
    for (let a = 0; a < 64; a++) {
      const p = b[a] * me;
      if (p <= 0) continue;
      if (p === P) {
        const one = a + up;
        if (!b[one] && (!loud || rank(one) === (me === 1 ? 7 : 0))) {
          pawn(a, one);
          if (!loud && rank(a) === (me === 1 ? 1 : 6) && !b[one + up])
            out.push(pack(a, one + up, 0, DOUBLE));
        }
        for (const t of PAWN[me === 1 ? 0 : 1][a]) {
          if (b[t] * me < 0) pawn(a, t);
          else if (t === this.ep) out.push(pack(a, t, 0, EP));
        }
      } else if (p === N || p === K) {
        for (const t of (p === N ? KNIGHT : KING)[a])
          if (b[t] * me < 0 || (!loud && !b[t])) out.push(pack(a, t));
        if (p === K && !loud) {
          const own = me === 1 ? this.castle & 3 : this.castle >> 2,
            foe = -me as 1 | -1;
          if (own && !this.attacked(a, foe)) {
            if (own & 1 && !b[a + 1] && !b[a + 2] && !this.attacked(a + 1, foe))
              out.push(pack(a, a + 2, 0, CASTLE));
            if (
              own & 2 &&
              !b[a - 1] &&
              !b[a - 2] &&
              !b[a - 3] &&
              !this.attacked(a - 1, foe)
            )
              out.push(pack(a, a - 2, 0, CASTLE));
          }
        }
      } else
        for (const line of (p === R ? RAYS_R : p === B ? RAYS_B : RAYS_Q)[a])
          for (const t of line) {
            if (!b[t]) {
              if (!loud) out.push(pack(a, t));
              continue;
            }
            if (b[t] * me < 0) out.push(pack(a, t));
            break;
          }
    }
    return out;
  }
  /** false = rajanya jadi kena skak; langkahnya sudah dibatalkan lagi */
  make(m: Move): boolean {
    const a = from(m),
      t = to(m),
      f = flag(m),
      me = this.side,
      p = this.board[a],
      hole = f === EP ? t - 8 * me : t,
      took = this.board[hole];
    this.undo.push({
      m,
      took,
      castle: this.castle,
      ep: this.ep,
      half: this.half,
      h1: this.h1,
      h2: this.h2,
    });
    this.h1 ^= C1[this.castle] ^ E1[this.ep + 1] ^ S1;
    this.h2 ^= C2[this.castle] ^ E2[this.ep + 1] ^ S2;
    if (took) this.put(hole, 0);
    this.put(a, 0);
    this.put(t, promo(m) ? promo(m) * me : p);
    if (f === CASTLE) {
      const [r0, r1] = t > a ? [a + 3, a + 1] : [a - 4, a - 1];
      this.put(r0, 0);
      this.put(r1, R * me);
    }
    if (p === K * me) this.king[me === 1 ? 0 : 1] = t;
    this.castle &= LOSE[a] & LOSE[t];
    // Dicatat cuma kalau memang ada pion lawan yang bisa memukul, supaya posisi berulang dikenali dengan benar
    this.ep =
      f === DOUBLE &&
      PAWN[me === 1 ? 0 : 1][a + 8 * me].some((x) => this.board[x] === -P * me)
        ? a + 8 * me
        : -1;
    this.half = took || p === P * me ? 0 : this.half + 1;
    this.side = -me as 1 | -1;
    this.h1 ^= C1[this.castle] ^ E1[this.ep + 1];
    this.h2 ^= C2[this.castle] ^ E2[this.ep + 1];
    if (this.attacked(this.king[me === 1 ? 0 : 1], this.side)) {
      this.unmake();
      return false;
    }
    return true;
  }
  unmake() {
    const u = this.undo.pop()!,
      a = from(u.m),
      t = to(u.m),
      f = flag(u.m),
      me = -this.side as 1 | -1,
      b = this.board;
    b[a] = promo(u.m) ? P * me : b[t];
    b[t] = 0;
    if (u.took) b[f === EP ? t - 8 * me : t] = u.took;
    if (f === CASTLE) {
      const [r0, r1] = t > a ? [a + 3, a + 1] : [a - 4, a - 1];
      b[r0] = R * me;
      b[r1] = 0;
    }
    if (b[a] === K * me) this.king[me === 1 ? 0 : 1] = a;
    this.castle = u.castle;
    this.ep = u.ep;
    this.half = u.half;
    this.h1 = u.h1;
    this.h2 = u.h2;
    this.side = me;
  }
  /** Lewat tanpa jalan, cuma dipakai saat bot berpikir */
  skip() {
    this.undo.push({
      m: 0,
      took: 0,
      castle: this.castle,
      ep: this.ep,
      half: this.half,
      h1: this.h1,
      h2: this.h2,
    });
    this.h1 ^= S1 ^ E1[this.ep + 1] ^ E1[0];
    this.h2 ^= S2 ^ E2[this.ep + 1] ^ E2[0];
    this.ep = -1;
    this.half++;
    this.side = -this.side as 1 | -1;
  }
  unskip() {
    const u = this.undo.pop()!;
    this.ep = u.ep;
    this.half = u.half;
    this.h1 = u.h1;
    this.h2 = u.h2;
    this.side = -this.side as 1 | -1;
  }

  legal(): Move[] {
    return this.gen().filter((m) => {
      if (!this.make(m)) return false;
      this.unmake();
      return true;
    });
  }
  isCastle(m: Move) {
    return flag(m) === CASTLE;
  }
  /** Petak buah yang dimakan langkah ini, -1 = tidak ada */
  prey(m: Move) {
    return flag(m) === EP
      ? to(m) - 8 * this.side
      : this.board[to(m)]
        ? to(m)
        : -1;
  }
  get key() {
    return `${this.h1},${this.h2}`;
  }
  /** Kedua pihak tidak mungkin lagi membuat skakmat */
  get bare() {
    const rest: [number, number][] = [];
    for (let s = 0; s < 64; s++) {
      const k = Math.abs(this.board[s]);
      if (k && k !== K) rest.push([k, s]);
    }
    if (rest.some(([k]) => k !== N && k !== B)) return false;
    return (
      rest.length < 2 ||
      rest.every(
        ([k, s]) =>
          k === B &&
          (file(s) + rank(s)) % 2 === (file(rest[0][1]) + rank(rest[0][1])) % 2,
      )
    );
  }
}

/** Huruf notasi Indonesia: Kuda, Gajah, Benteng, Menteri, Raja */
const LETTER = ["", "", "K", "G", "B", "M", "R"];
export const square = (s: number) => "abcdefgh"[file(s)] + (rank(s) + 1);
/** Notasi langkah, dipanggil sebelum langkahnya dijalankan */
export function note(pos: Position, m: Move): string {
  const a = from(m),
    t = to(m),
    k = Math.abs(pos.board[a]),
    eats = pos.prey(m) >= 0;
  let s: string;
  if (pos.isCastle(m)) s = t > a ? "O-O" : "O-O-O";
  else if (k === P)
    s =
      (eats ? `${square(a)[0]}x` : "") +
      square(t) +
      (promo(m) ? `=${LETTER[promo(m)]}` : "");
  else {
    const twins = pos
      .legal()
      .filter(
        (x) =>
          to(x) === t && from(x) !== a && Math.abs(pos.board[from(x)]) === k,
      )
      .map(from);
    const which = !twins.length
      ? ""
      : twins.every((x) => file(x) !== file(a))
        ? square(a)[0]
        : twins.every((x) => rank(x) !== rank(a))
          ? square(a)[1]
          : square(a);
    s = LETTER[k] + which + (eats ? "x" : "") + square(t);
  }
  pos.make(m);
  if (pos.check) s += pos.legal().length ? "+" : "#";
  pos.unmake();
  return s;
}

// ---------- mesin berpikir ----------

/** Nilai buah dalam sentipion */
const WORTH = [0, 100, 320, 330, 500, 900, 0];
/** Bonus letak, dilihat dari sisi putih dengan baris 8 di atas */
const PLACE: Record<number, number[]> = {
  [P]: [
    0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30,
    20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5,
    -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0,
    0,
  ],
  [N]: [
    -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30,
    0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20,
    20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20,
    -40, -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  [B]: [
    -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0,
    5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10,
    0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20,
    -10, -10, -10, -10, -10, -10, -20,
  ],
  [R]: [
    0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0,
    -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0,
    0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0,
  ],
  [Q]: [
    -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5,
    5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5,
    5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10,
    -10, -20,
  ],
  [K]: [
    -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40,
    -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40,
    -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20,
    -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20,
  ],
};
const middle = (s: number) =>
  Math.abs(file(s) * 2 - 7) + Math.abs(rank(s) * 2 - 7);
/** [buah][petak] untuk putih; hitam memakai petak cerminnya */
const VALUE = WORTH.map((w, k) =>
  Int16Array.from({ length: 64 }, (_, s) => (k ? w + PLACE[k][s ^ 56] : 0)),
);

/** Nilai posisi dilihat dari yang sedang jalan */
export function evaluate(pos: Position): number {
  const b = pos.board,
    men = [0, 0],
    bishops = [0, 0],
    pawns = [new Uint8Array(8).fill(9), new Uint8Array(8).fill(9)];
  let v = 0;
  for (let s = 0; s < 64; s++) {
    const p = b[s];
    if (!p) continue;
    const c = p > 0 ? 0 : 1,
      k = c ? -p : p,
      own = c ? s ^ 56 : s;
    if (k !== K) {
      v += c ? -VALUE[k][own] : VALUE[k][own];
      if (k !== P) men[c] += WORTH[k];
    }
    if (k === B) bishops[c]++;
    if (k === P) pawns[c][file(s)] = Math.min(pawns[c][file(s)], rank(own));
  }
  if (bishops[0] > 1) v += 30;
  if (bishops[1] > 1) v -= 30;
  // Pion yang jalannya sudah bersih sampai ujung
  for (const c of [0, 1])
    for (let x = 0; x < 8; x++) {
      let top = 0;
      for (let y = 6; y > 0; y--)
        if (b[(c ? 7 - y : y) * 8 + x] === (c ? -P : P)) {
          top = y;
          break;
        }
      if (!top) continue;
      let free = true;
      for (let n = Math.max(0, x - 1); n <= Math.min(7, x + 1); n++)
        if (pawns[1 - c][n] < 7 - top) free = false;
      if (free) v += (c ? -1 : 1) * [0, 5, 10, 20, 35, 60, 100][top];
    }
  for (const c of [0, 1]) {
    const s = pos.king[c],
      late = men[1 - c] <= 1300,
      sign = c ? -1 : 1;
    v += sign * (late ? 30 - middle(s) * 5 : PLACE[K][(c ? s ^ 56 : s) ^ 56]);
  }
  // Tinggal menggiring raja: dorong ke pinggir dan dekati
  const lone =
    men[0] === 0 && men[1] >= 500 ? 0 : men[1] === 0 && men[0] >= 500 ? 1 : -1;
  if (lone >= 0) {
    const [a, z] = [pos.king[lone], pos.king[1 - lone]];
    v +=
      (lone ? 1 : -1) *
      (middle(a) * 12 -
        Math.max(Math.abs(file(a) - file(z)), Math.abs(rank(a) - rank(z))) *
          14);
  }
  return v * pos.side;
}

const MATE = 30_000;
class Stop extends Error {}
const TT = 1 << 16;
class Brain {
  nodes = 0;
  private k2 = new Int32Array(TT);
  private move = new Int32Array(TT);
  private info = new Int32Array(TT);
  private val = new Int32Array(TT);
  private killers: Move[][] = Array.from({ length: 64 }, () => [0, 0]);
  private history = new Int32Array(64 * 64);
  private path: string[] = [];
  constructor(
    private pos: Position,
    private limit: number,
    private seen: Map<string, number>,
  ) {}

  private order(ms: Move[], best: Move, ply: number) {
    const b = this.pos.board,
      [k1, k2] = this.killers[Math.min(63, ply)];
    const score = ms.map((m) => {
      if (m === best) return 1e9;
      const prey = this.pos.prey(m);
      if (prey >= 0 || promo(m))
        return (
          1e8 +
          (prey >= 0
            ? WORTH[Math.abs(b[prey])] * 16 - WORTH[Math.abs(b[from(m)])]
            : 0) +
          WORTH[promo(m)] * 16
        );
      return m === k1 ? 9e7 : m === k2 ? 8e7 : this.history[m & 4095];
    });
    return ms
      .map((_, i) => i)
      .sort((x, y) => score[y] - score[x])
      .map((i) => ms[i]);
  }
  /** Cuma melanjutkan yang saling makan, supaya bot tidak berhenti menghitung di tengah pertukaran */
  private calm(alpha: number, beta: number): number {
    if (++this.nodes > this.limit) throw new Stop();
    const stand = evaluate(this.pos);
    if (stand >= beta) return stand;
    let best = stand;
    alpha = Math.max(alpha, stand);
    for (const m of this.order(this.pos.gen(true), 0, 63)) {
      const prey = this.pos.prey(m);
      if (
        stand +
          (prey >= 0 ? WORTH[Math.abs(this.pos.board[prey])] : 0) +
          WORTH[promo(m)] +
          200 <
        alpha
      )
        continue;
      if (!this.pos.make(m)) continue;
      const v = -this.calm(-beta, -alpha);
      this.pos.unmake();
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }
  search(
    depth: number,
    alpha: number,
    beta: number,
    ply: number,
    skipped = false,
  ): number {
    const { pos } = this,
      key = pos.key;
    if (
      pos.half >= 100 ||
      pos.bare ||
      (this.seen.get(key) ?? 0) > 0 ||
      this.path.includes(key)
    )
      return 0;
    const check = pos.check;
    if (check && ply < 40) depth++;
    if (depth <= 0) return this.calm(alpha, beta);
    if (++this.nodes > this.limit) throw new Stop();
    const i = pos.h1 & (TT - 1),
      hit = this.k2[i] === pos.h2 && this.info[i] ? this.info[i] : 0;
    if (hit && hit >> 2 >= depth) {
      const v = this.val[i],
        kind = hit & 3;
      if (
        Math.abs(v) < MATE - 500 &&
        (kind === 1 || (kind === 2 && v >= beta) || (kind === 3 && v <= alpha))
      )
        return v;
    }
    if (
      !check &&
      !skipped &&
      depth >= 3 &&
      pos.board.some((p) => p * pos.side > P && p * pos.side < K) &&
      evaluate(pos) >= beta
    ) {
      pos.skip();
      let v: number;
      try {
        v = -this.search(depth - 3, -beta, -beta + 1, ply + 1, true);
      } finally {
        pos.unskip();
      }
      if (v >= beta) return beta;
    }
    this.path.push(key);
    let best = -Infinity,
      pick = 0,
      low = alpha,
      count = 0;
    for (const m of this.order(pos.gen(), hit ? this.move[i] : 0, ply)) {
      const quiet = pos.prey(m) < 0 && !promo(m);
      if (!pos.make(m)) continue;
      count++;
      let v: number;
      if (count === 1) v = -this.search(depth - 1, -beta, -low, ply + 1);
      else {
        const less = quiet && !check && depth >= 3 && count > 4 ? 1 : 0;
        v = -this.search(depth - 1 - less, -low - 1, -low, ply + 1);
        if (v > low && (less || v < beta))
          v = -this.search(depth - 1, -beta, -low, ply + 1);
      }
      pos.unmake();
      if (v > best) {
        best = v;
        pick = m;
      }
      if (v > low) low = v;
      if (low >= beta) {
        if (quiet) {
          const k = this.killers[Math.min(63, ply)];
          if (k[0] !== m) {
            k[1] = k[0];
            k[0] = m;
          }
          this.history[m & 4095] += depth * depth;
        }
        break;
      }
    }
    this.path.pop();
    if (!count) return check ? -MATE + ply : 0;
    this.k2[i] = pos.h2;
    this.move[i] = pick;
    this.val[i] = best;
    this.info[i] = (depth << 2) | (best >= beta ? 2 : best > alpha ? 1 : 3);
    return best;
  }
}

/** depth = sejauh apa ia menghitung; nodes = batas posisi yang diperiksa, supaya server tidak tertahan; noise = salah taksir; slip = peluang asal jalan */
export const LEVELS = {
  pemula: {
    name: "Pemula",
    about:
      "Sering asal jalan dan meninggalkan buahnya. Cocok untuk yang baru belajar.",
    depth: 1,
    nodes: 20_000,
    noise: 160,
    slip: 0.3,
  },
  mudah: {
    name: "Mudah",
    about: "Tahu cara makan dan membalas, tapi jarang berpikir jauh.",
    depth: 1,
    nodes: 20_000,
    noise: 60,
    slip: 0.08,
  },
  sedang: {
    name: "Sedang",
    about: "Menghitung beberapa langkah ke depan, dan kadang masih keliru.",
    depth: 2,
    nodes: 30_000,
    noise: 25,
    slip: 0,
  },
  sulit: {
    name: "Sulit",
    about: "Hampir tidak pernah memberi buah gratis. Siap-siap mikir.",
    depth: 20,
    nodes: 45_000,
    noise: 0,
    slip: 0,
  },
} as const;
export type Level = keyof typeof LEVELS;

/** Posisi disalin dulu lewat make/unmake yang seimbang; Stop di tengah pencarian memutus keseimbangan itu, jadi bekerja di salinan */
function copy(pos: Position) {
  const c = new Position("8/8/8/8/8/8/8/8 w - - 0 1");
  c.board = pos.board.slice();
  c.side = pos.side;
  c.castle = pos.castle;
  c.ep = pos.ep;
  c.half = pos.half;
  c.h1 = pos.h1;
  c.h2 = pos.h2;
  c.king = [...pos.king];
  return c;
}

/** Langkah pilihan bot dan nilainya dari sisinya sendiri. `seen` = posisi yang sudah pernah terjadi */
export function think(
  origin: Position,
  level: Level,
  rng: Rng,
  seen = new Map<string, number>(),
): { move: Move; score: number } {
  const { depth, nodes, noise, slip } = LEVELS[level],
    pos = copy(origin),
    moves = pos.legal();
  if (moves.length === 1) return { move: moves[0], score: evaluate(pos) };
  if (rng() < slip)
    return {
      move: moves[Math.floor(rng() * moves.length)],
      score: evaluate(pos),
    };
  const bias = new Map(
    moves.map((m) => [m, (rng() - 0.5) * 2 * noise + rng() * 8]),
  );
  let best = { move: moves[0], score: -Infinity },
    order = moves;
  const brain = new Brain(pos, nodes, seen);
  try {
    for (let d = 1; d <= depth; d++) {
      const rated: { move: Move; score: number }[] = [];
      let low = -Infinity;
      for (const m of order) {
        pos.make(m);
        const add = bias.get(m)!,
          v =
            -brain.search(
              d - 1,
              -MATE * 2,
              noise ? MATE * 2 : -(low - add),
              1,
            ) + add;
        pos.unmake();
        rated.push({ move: m, score: v });
        if (v > low) low = v;
      }
      rated.sort((a, b) => b.score - a.score);
      best = rated[0];
      order = rated.map((r) => r.move);
      if (Math.abs(best.score) > MATE - 200) break;
    }
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
  }
  if (best.score === -Infinity)
    return { move: moves[0], score: evaluate(copy(origin)) };
  return best;
}
