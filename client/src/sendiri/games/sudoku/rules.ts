// Sudoku: pemecah bertahap, tingkat kesulitan, dan pengacak soal. Soal jadinya di bank.ts,
// dibuat oleh tools/soal-sudoku.ts. Tingkat ditentukan oleh teknik yang dibutuhkan, bukan cuma jumlah angkanya.
import { shuffle } from "../../acak";
import { BANK } from "./bank";

export const LEVELS = [
  { id: "gampang", name: "Gampang" },
  { id: "sedang", name: "Sedang" },
  { id: "susah", name: "Susah" },
  { id: "ahli", name: "Ahli" },
] as const;
export type Level = (typeof LEVELS)[number]["id"];

export const ROWS = Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 9 }, (_, c) => r * 9 + c),
);
export const COLS = Array.from({ length: 9 }, (_, c) =>
  Array.from({ length: 9 }, (_, r) => r * 9 + c),
);
export const BOXES = Array.from({ length: 9 }, (_, b) =>
  Array.from(
    { length: 9 },
    (_, i) =>
      (Math.floor(b / 3) * 3 + Math.floor(i / 3)) * 9 + (b % 3) * 3 + (i % 3),
  ),
);
export const UNITS = [...ROWS, ...COLS, ...BOXES];
export const PEERS = Array.from({ length: 81 }, (_, i) =>
  [...new Set(UNITS.filter((u) => u.includes(i)).flat())].filter(
    (x) => x !== i,
  ),
);

const bit = (v: number) => 1 << v,
  ALL = 0b1111111110;
const count = (m: number) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};
const digits = (m: number) =>
  [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => m & bit(v));

/** Angka yang masih mungkin di tiap kotak kosong, sebagai bit */
export const options = (g: number[]) =>
  g.map((v, i) => (v ? 0 : PEERS[i].reduce((m, p) => m & ~bit(g[p]), ALL)));

/** Jumlah jawaban, berhenti di 2: soal yang sah punya tepat satu */
export function solutions(
  g: number[],
  limit = 2,
  out?: number[][],
  rnd?: () => number,
): number {
  const grid = [...g],
    cand = options(g);
  let n = 0;
  const go = (): void => {
    let at = -1,
      few = 10;
    for (let i = 0; i < 81; i++)
      if (!grid[i]) {
        const c = count(cand[i]);
        if (c < few) {
          few = c;
          at = i;
          if (c < 2) break;
        }
      }
    if (at < 0) {
      n++;
      out?.push([...grid]);
      return;
    }
    const vs = digits(cand[at]);
    for (const v of rnd ? shuffle(vs, rnd) : vs) {
      const hit = PEERS[at].filter((p) => !grid[p] && cand[p] & bit(v));
      grid[at] = v;
      hit.forEach((p) => {
        cand[p] &= ~bit(v);
      });
      go();
      grid[at] = 0;
      hit.forEach((p) => {
        cand[p] |= bit(v);
      });
      if (n >= limit) return;
    }
  };
  // Dua angka sama dalam satu baris, kolom, atau kotak: tidak ada jawabannya
  if (g.some((v, i) => v && PEERS[i].some((p) => g[p] === v))) return 0;
  go();
  return n;
}
export const solve = (g: number[]): number[] | null => {
  const out: number[][] = [];
  solutions(g, 1, out);
  return out[0] ?? null;
};

/** 1 = tunggal, 2 = angka terkunci, 3 = pasangan, 4 = tigaan, 5 = X-Wing */
export type Tech = 1 | 2 | 3 | 4 | 5;
export interface Step {
  cell: number;
  val: number;
  how: "sisa" | "baris" | "kolom" | "kotak";
  /** Petak yang jadi alasannya */ unit: number[];
  /** Teknik tersulit untuk sampai ke sini */ tech: Tech;
}

function place(cand: number[]): Omit<Step, "tech"> | null {
  for (let k = 0; k < 27; k++) {
    const u = UNITS[(k + 18) % 27]; // kotak 3x3 dulu: paling gampang dilihat orang
    for (let v = 1; v <= 9; v++) {
      const at = u.filter((i) => cand[i] & bit(v));
      if (at.length === 1)
        return {
          cell: at[0],
          val: v,
          how: k < 9 ? "kotak" : k < 18 ? "baris" : "kolom",
          unit: u,
        };
    }
  }
  const one = cand.findIndex((m) => m && !(m & (m - 1)));
  return one < 0
    ? null
    : { cell: one, val: digits(cand[one])[0], how: "sisa", unit: PEERS[one] };
}

function* choose<T>(xs: T[], k: number, from = 0): Generator<T[]> {
  if (!k) {
    yield [];
    return;
  }
  for (let i = from; i <= xs.length - k; i++)
    for (const rest of choose(xs, k - 1, i + 1)) yield [xs[i], ...rest];
}

/** Mencoret kemungkinan dengan teknik termudah yang ada hasilnya. 0 = tidak ada lagi */
function strike(cand: number[], max: Tech): Tech | 0 {
  const cut = (cells: number[], m: number) => {
    let hit = false;
    for (const i of cells)
      if (cand[i] & m) {
        cand[i] &= ~m;
        hit = true;
      }
    return hit;
  };
  if (max >= 2)
    for (const u of UNITS)
      for (let v = 1; v <= 9; v++) {
        const at = u.filter((i) => cand[i] & bit(v));
        if (at.length < 2 || at.length > 3) continue;
        for (const w of UNITS)
          if (
            w !== u &&
            at.every((i) => w.includes(i)) &&
            cut(
              w.filter((i) => !at.includes(i)),
              bit(v),
            )
          )
            return 2;
      }
  for (const k of [2, 3])
    if (max >= k + 1)
      for (const u of UNITS) {
        const open = u.filter((i) => cand[i]);
        if (open.length <= k) continue;
        for (const set of choose(
          open.filter((i) => count(cand[i]) <= k),
          k,
        )) {
          const m = set.reduce((a, i) => a | cand[i], 0);
          if (
            count(m) === k &&
            cut(
              open.filter((i) => !set.includes(i)),
              m,
            )
          )
            return (k + 1) as Tech;
        }
        for (const vs of choose(
          digits(open.reduce((a, i) => a | cand[i], 0)),
          k,
        )) {
          const m = vs.reduce((a, v) => a | bit(v), 0),
            at = open.filter((i) => cand[i] & m);
          if (at.length === k && cut(at, ALL & ~m)) return (k + 1) as Tech;
        }
      }
  if (max >= 5)
    for (const [A, B] of [
      [ROWS, COLS],
      [COLS, ROWS],
    ])
      for (let v = 1; v <= 9; v++) {
        const lines = A.map((l) =>
          l.map((i, x) => (cand[i] & bit(v) ? x : -1)).filter((x) => x >= 0),
        )
          .map((xs, l) => ({ xs, l }))
          .filter((o) => o.xs.length === 2);
        for (const [p, q] of choose(lines, 2))
          if (
            p.xs[0] === q.xs[0] &&
            p.xs[1] === q.xs[1] &&
            cut(
              p.xs
                .flatMap((x) => B[x])
                .filter((i) => !A[p.l].includes(i) && !A[q.l].includes(i)),
              bit(v),
            )
          )
            return 5;
      }
  return 0;
}

/** Langkah logis berikutnya, dipakai petunjuk dan penilai tingkat. null = butuh teknik yang lebih sulit atau sudah penuh */
export function nextStep(
  g: number[],
  max: Tech = 5,
  cand = options(g),
): Step | null {
  let tech: Tech = 1;
  for (;;) {
    const p = place(cand);
    if (p) return { ...p, tech };
    const t = strike(cand, max);
    if (!t) return null;
    if (t > tech) tech = t;
  }
}

/** Teknik tersulit yang dibutuhkan sampai penuh; 0 = tidak bisa tanpa menebak */
export function grade(g: number[]): Tech | 0 {
  const grid = [...g],
    cand = options(g);
  let hard: Tech = 1;
  while (grid.includes(0)) {
    const s = nextStep(grid, 5, cand);
    if (!s) return 0;
    if (s.tech > hard) hard = s.tech;
    grid[s.cell] = s.val;
    cand[s.cell] = 0;
    for (const p of PEERS[s.cell]) cand[p] &= ~bit(s.val);
  }
  return hard;
}

/** Bisa selesai hanya dengan melihat satu baris, kolom, atau kotak pada satu waktu */
export const levelOf = (g: number[]): Level | null => {
  const t = grade(g),
    given = g.filter(Boolean).length;
  return !t
    ? null
    : t >= 3
      ? "ahli"
      : t === 2
        ? "susah"
        : given >= 38
          ? "gampang"
          : given <= 33
            ? "sedang"
            : null;
};

export const parse = (s: string) => [...s].map((c) => (c === "." ? 0 : +c));

/** Soal baru: ambil dari bank, lalu tukar angkanya, baris, kolom, dan arahnya. Tingkat dan jawaban tunggalnya tidak berubah. */
export function puzzle(
  level: Level,
  rnd: () => number = Math.random,
): number[] {
  const bank = BANK[level],
    from = parse(bank[Math.floor(rnd() * bank.length)]);
  const map = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd)];
  const order = () =>
    shuffle([0, 1, 2], rnd).flatMap((b) =>
      shuffle([0, 1, 2], rnd).map((x) => b * 3 + x),
    );
  const rows = order(),
    cols = order(),
    flip = rnd() < 0.5;
  return ROWS.flat().map((_, i) => {
    const r = rows[Math.floor(i / 9)],
      c = cols[i % 9];
    return map[from[flip ? c * 9 + r : r * 9 + c]];
  });
}
