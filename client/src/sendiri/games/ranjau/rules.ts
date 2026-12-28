export const LEVEL = {
  mudah: { name: "Mudah", w: 8, h: 11, mines: 11 },
  sedang: { name: "Sedang", w: 9, h: 13, mines: 20 },
  sulit: { name: "Sulit", w: 10, h: 15, mines: 31 },
} as const;
export type Level = keyof typeof LEVEL;
/** open/flag per petak. mines kosong sebelum petak pertama dibuka */
export interface Run {
  level: Level;
  mines: number[];
  open: boolean[];
  flag: boolean[];
  ms: number;
  hints: number;
  boom: number;
}

const cache = new Map<number, number[][]>();
/** Tetangga tiap petak */
export function around(w: number, h: number) {
  const key = w * 100 + h;
  if (!cache.has(key))
    cache.set(
      key,
      Array.from({ length: w * h }, (_, k) => {
        const x = k % w,
          y = Math.floor(k / w),
          out: number[] = [];
        for (let b = -1; b <= 1; b++)
          for (let a = -1; a <= 1; a++)
            if ((a || b) && x + a >= 0 && x + a < w && y + b >= 0 && y + b < h)
              out.push((y + b) * w + x + a);
        return out;
      }),
    );
  return cache.get(key)!;
}
export const near = (r: Run) => {
  const { w, h } = LEVEL[r.level],
    set = new Set(r.mines);
  return around(w, h).map((ns) => ns.filter((n) => set.has(n)).length);
};

/** Yang pasti aman dan pasti ranjau, hanya dari angka yang sudah terbuka. Tidak pernah menebak */
export function deduce(
  w: number,
  h: number,
  total: number,
  open: boolean[],
  num: (k: number) => number,
  known: Set<number> = new Set(),
) {
  const nb = around(w, h),
    safe = new Set<number>(),
    mines = new Set(known);
  for (let more = true; more && !safe.size;) {
    more = false;
    const facts: { set: number[]; n: number }[] = [];
    open.forEach((o, k) => {
      if (!o) return;
      const set = nb[k].filter((n) => !open[n] && !mines.has(n));
      if (set.length)
        facts.push({
          set,
          n: num(k) - nb[k].filter((n) => mines.has(n)).length,
        });
    });
    const rest = open.flatMap((o, k) => (o || mines.has(k) ? [] : [k]));
    if (rest.length && rest.length <= 12)
      facts.push({ set: rest, n: total - mines.size });
    const learn = (set: number[], n: number) => {
      if (n === 0) set.forEach((k) => safe.add(k));
      else if (n === set.length)
        set.forEach((k) => {
          if (!mines.has(k)) {
            mines.add(k);
            more = true;
          }
        });
    };
    if (rest.length && total === mines.size) rest.forEach((k) => safe.add(k));
    facts.forEach((f) => learn(f.set, f.n));
    if (more || safe.size) continue;
    // Kalau semua petak A ada di dalam B, selisihnya juga pasti
    for (const a of facts)
      for (const b of facts)
        if (
          a !== b &&
          a.set.length < b.set.length &&
          a.set.every((k) => b.set.includes(k))
        )
          learn(
            b.set.filter((k) => !a.set.includes(k)),
            b.n - a.n,
          );
  }
  return { safe: [...safe], mines };
}

export function flood(
  w: number,
  h: number,
  open: boolean[],
  num: number[],
  from: number,
  flag?: boolean[],
) {
  const next = [...open],
    todo = [from],
    nb = around(w, h);
  while (todo.length) {
    const k = todo.pop()!;
    if (next[k] || flag?.[k]) continue;
    next[k] = true;
    if (!num[k]) todo.push(...nb[k]);
  }
  return next;
}
export function solvable(w: number, h: number, mines: number[], first: number) {
  const set = new Set(mines),
    num = around(w, h).map((ns) => ns.filter((n) => set.has(n)).length);
  let open = flood(w, h, Array<boolean>(w * h).fill(false), num, first),
    known = new Set<number>();
  for (;;) {
    if (open.filter(Boolean).length === w * h - mines.length) return true;
    const d = deduce(w, h, mines.length, open, (k) => num[k], known);
    if (!d.safe.length) return false;
    known = d.mines;
    for (const k of d.safe) open = flood(w, h, open, num, k);
  }
}
/** Ranjau disebar setelah petak pertama ditekan: sekelilingnya kosong, dan papannya selalu bisa selesai tanpa menebak */
export function lay(level: Level, first: number, rand = Math.random) {
  const { w, h, mines: m } = LEVEL[level],
    keep = new Set([first, ...around(w, h)[first]]);
  let mines: number[] = [];
  for (let t = 0; t < 600; t++) {
    const free = Array.from({ length: w * h }, (_, k) => k).filter(
      (k) => !keep.has(k),
    );
    for (let i = 0; i < m; i++) {
      const j = i + Math.floor(rand() * (free.length - i));
      [free[i], free[j]] = [free[j], free[i]];
    }
    mines = free.slice(0, m);
    if (solvable(w, h, mines, first)) break;
  }
  return mines;
}

export const fresh = (level: Level): Run => {
  const n = LEVEL[level].w * LEVEL[level].h;
  return {
    level,
    mines: [],
    open: Array(n).fill(false),
    flag: Array(n).fill(false),
    ms: 0,
    hints: 0,
    boom: -1,
  };
};
export const won = (r: Run) =>
  r.mines.length > 0 &&
  r.boom < 0 &&
  r.open.filter(Boolean).length === r.open.length - r.mines.length;

/** Ketuk petak tertutup: buka. Ketuk angka yang benderanya sudah pas: buka sisanya */
export function dig(r: Run, k: number, rand = Math.random): Run {
  const { w, h } = LEVEL[r.level];
  if (r.boom >= 0 || won(r) || (r.flag[k] && !r.open[k])) return r;
  if (!r.mines.length) r = { ...r, mines: lay(r.level, k, rand) };
  const num = near(r),
    set = new Set(r.mines);
  let go = [k];
  if (r.open[k]) {
    const ns = around(w, h)[k];
    if (!num[k] || ns.filter((n) => r.flag[n]).length !== num[k]) return r;
    go = ns.filter((n) => !r.open[n] && !r.flag[n]);
    if (!go.length) return r;
  }
  const bad = go.find((n) => set.has(n));
  if (bad !== undefined) return { ...r, boom: bad };
  let open = r.open;
  for (const n of go) open = flood(w, h, open, num, n, r.flag);
  return { ...r, open };
}
export const mark = (r: Run, k: number): Run =>
  r.open[k] || r.boom >= 0 || won(r)
    ? r
    : { ...r, flag: r.flag.with(k, !r.flag[k]) };

/** Petunjuk: satu petak yang pasti aman, atau bendera yang salah tempat */
export function hint(r: Run): { at: number; wrong: boolean } | null {
  if (!r.mines.length) return null;
  const set = new Set(r.mines),
    wrong = r.flag.findIndex((f, k) => f && !r.open[k] && !set.has(k));
  if (wrong >= 0) return { at: wrong, wrong: true };
  const { w, h } = LEVEL[r.level],
    num = near(r),
    d = deduce(w, h, r.mines.length, r.open, (k) => num[k]);
  const at = d.safe[0] ?? r.open.findIndex((o, k) => !o && !set.has(k));
  return at >= 0 ? { at, wrong: false } : null;
}
export const okRun = (r: Run) => {
  const l = LEVEL[r?.level];
  if (!l) return false;
  const n = l.w * l.h;
  return (
    Array.isArray(r.open) &&
    r.open.length === n &&
    Array.isArray(r.flag) &&
    r.flag.length === n &&
    Array.isArray(r.mines) &&
    r.mines.length === l.mines &&
    r.mines.every((k) => k >= 0 && k < n) &&
    r.boom === -1 &&
    typeof r.ms === "number" &&
    typeof r.hints === "number"
  );
};
