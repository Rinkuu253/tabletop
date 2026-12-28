export type Dir = "up" | "down" | "left" | "right";
export const W = 13,
  H = 17;
export const D: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const BACK: Record<Dir, Dir> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};
/** Bonus: emas = poin yang menyusut, gunting = ekor dipotong, bintang = tembus badan dan batu, cabai = poin dobel tapi ngebut */
export const BONUS = ["emas", "gunting", "bintang", "cabai"] as const;
export type Bonus = (typeof BONUS)[number];
export const LAMA = { emas: 45, gunting: 55, bintang: 55, cabai: 55 } as const;
/** Lama efeknya, dalam langkah */
export const STAR = 45,
  HOT = 50;
/** ms: jeda awal tiap langkah, min: paling cepat, x: pengali poin */
export const PACE = {
  santai: {
    name: "Santai",
    about: "Pelan, tanpa batu",
    ms: 230,
    min: 150,
    x: 1,
    rocks: false,
  },
  normal: {
    name: "Normal",
    about: "Batu makin banyak",
    ms: 170,
    min: 100,
    x: 2,
    rocks: true,
  },
  ngebut: {
    name: "Ngebut",
    about: "Kencang dari awal",
    ms: 115,
    min: 72,
    x: 3,
    rocks: true,
  },
} as const;
export type Pace = keyof typeof PACE;

export interface Run {
  pace: Pace;
  body: number[];
  dir: Dir;
  turns: Dir[];
  grow: number;
  food: number;
  kind: number;
  /** Batu, dan batu yang baru akan mendarat (langkah tersisa) */
  rocks: number[];
  soon: { at: number; left: number } | null;
  bonus: { at: number; kind: Bonus; left: number } | null;
  star: number;
  hot: number;
  eaten: number;
  score: number;
  dead: "" | "badan" | "batu";
}
export type Event = "eat" | "bonus" | "rock" | "dead" | "warn";

const xy = (k: number) => [k % W, Math.floor(k / W)] as const;
export function ahead(at: number, d: Dir, n = 1) {
  const [x, y] = xy(at),
    [a, b] = D[d];
  return ((y + b * n + H * n) % H) * W + ((x + a * n + W * n) % W);
}
/** Jarak di papan yang tepinya tembus */
const far = (a: number, b: number) => {
  const [x, y] = xy(a),
    [u, v] = xy(b),
    p = Math.abs(x - u),
    q = Math.abs(y - v);
  return Math.min(p, W - p) + Math.min(q, H - q);
};

/** Petak kosong acak; `clear`: jarak minimal dari kepala. Petak yang nyaris terkurung batu dihindari */
function free(r: Run, rand: () => number, clear = 0) {
  const full = new Set([
    ...r.body,
    ...r.rocks,
    r.food,
    r.soon?.at,
    r.bonus?.at,
  ]);
  const open = (k: number) =>
    (["up", "down", "left", "right"] as const).filter(
      (d) => !r.rocks.includes(ahead(k, d)),
    ).length;
  const all = Array.from({ length: W * H }, (_, i) => i).filter(
    (k) => !full.has(k) && far(k, r.body[0]) >= clear && open(k) >= 3,
  );
  return all.length ? all[Math.floor(rand() * all.length)] : -1;
}
/** Batu tidak boleh menutup jalan: semua petak kosong tetap tersambung dan tidak ada gang buntu */
export function okRocks(rocks: number[]) {
  const set = new Set(rocks),
    seen = new Set<number>(),
    start = Array.from({ length: W * H }, (_, i) => i).find(
      (k) => !set.has(k),
    )!,
    todo = [start];
  seen.add(start);
  while (todo.length) {
    const k = todo.pop()!;
    let ways = 0;
    for (const d of ["up", "down", "left", "right"] as const) {
      const n = ahead(k, d);
      if (set.has(n)) continue;
      ways++;
      if (!seen.has(n)) {
        seen.add(n);
        todo.push(n);
      }
    }
    if (ways < 2) return false;
  }
  return seen.size === W * H - set.size;
}

export function fresh(pace: Pace, rand = Math.random): Run {
  const mid = Math.floor(H / 2) * W + 4;
  const r: Run = {
    pace,
    body: [mid, mid - 1, mid - 2, mid - 3],
    dir: "right",
    turns: [],
    grow: 0,
    food: -1,
    kind: 0,
    rocks: [],
    soon: null,
    bonus: null,
    star: 0,
    hot: 0,
    eaten: 0,
    score: 0,
    dead: "",
  };
  return { ...r, food: free(r, rand, 4), kind: Math.floor(rand() * 5) };
}
/** Belokan boleh dititip dua di depan, supaya putar balik cepat tidak hilang */
export function steer(r: Run, d: Dir): Run {
  const last = r.turns.at(-1) ?? r.dir;
  return d === last || d === BACK[last] || r.turns.length >= 2
    ? r
    : { ...r, turns: [...r.turns, d] };
}
export const speed = (r: Run) => {
  const p = PACE[r.pace],
    ms = Math.max(p.min, p.ms - r.eaten * 1.6);
  return r.hot ? ms * 0.72 : ms;
};
export const foodWorth = (r: Run) => 10 * PACE[r.pace].x * (r.hot ? 2 : 1);

export function step(
  old: Run,
  rand = Math.random,
): { run: Run; events: Event[] } {
  const r: Run = { ...old, body: [...old.body], turns: [...old.turns] },
    events: Event[] = [];
  if (r.dead) return { run: r, events };
  r.dir = r.turns.shift() ?? r.dir;
  const to = ahead(r.body[0], r.dir),
    tail = r.grow ? r.body : r.body.slice(0, -1);
  if (!r.star && (tail.includes(to) || r.rocks.includes(to)))
    return {
      run: {
        ...old,
        dir: r.dir,
        turns: [],
        dead: r.rocks.includes(to) ? "batu" : "badan",
      },
      events: ["dead"],
    };
  r.body.unshift(to);
  if (r.grow) r.grow--;
  else r.body.pop();
  if (r.star) r.star--;
  if (r.hot) r.hot--;
  // Bintang tidak boleh habis saat kepalanya masih di dalam batu atau badan
  if (
    !r.star &&
    old.star &&
    (r.rocks.includes(to) || r.body.indexOf(to, 1) > 0)
  )
    r.star = 1;

  if (r.bonus) {
    if (r.bonus.at === to) {
      const k = r.bonus.kind,
        x = PACE[r.pace].x;
      if (k === "emas") r.score += Math.max(10, r.bonus.left * 2) * x;
      if (k === "gunting") {
        r.body = r.body.slice(0, Math.max(4, Math.ceil(r.body.length * 0.6)));
        r.grow = 0;
        r.score += 10 * x;
      }
      if (k === "bintang") {
        r.star = STAR;
        r.score += 10 * x;
      }
      if (k === "cabai") {
        r.hot = HOT;
        r.score += 10 * x;
      }
      r.bonus = null;
      events.push("bonus");
    } else if (--(r.bonus = { ...r.bonus }).left <= 0) r.bonus = null;
  }
  if (r.soon) {
    r.soon = { ...r.soon, left: r.soon.left - 1 };
    if (r.soon.left <= 0) {
      // Tidak pernah jatuh menimpa ular atau tepat di depannya
      const near = [1, 2, 3].map((n) => ahead(to, r.dir, n));
      if (r.body.includes(r.soon.at) || near.includes(r.soon.at))
        r.soon.left = 1;
      else {
        r.rocks = [...r.rocks, r.soon.at];
        r.soon = null;
        events.push("rock");
      }
    }
  }
  if (to === r.food) {
    r.score += foodWorth(r);
    r.eaten++;
    r.grow++;
    events.push("eat");
    r.food = -1;
    r.food = free(r, rand, 3);
    r.kind = (r.kind + 1 + Math.floor(rand() * 4)) % 5;
    // Papan penuh: buah diganti begitu ada tempat lagi
    if (!r.bonus && r.eaten % 5 === 0) {
      const can = BONUS.filter((b) =>
          b === "gunting"
            ? r.body.length >= 12
            : b === "bintang"
              ? r.body.length >= 8
              : true,
        ),
        at = free(r, rand, 3),
        kind = can[Math.floor(rand() * can.length)];
      if (at >= 0) {
        r.bonus = { at, kind, left: LAMA[kind] };
        events.push("warn");
      }
    }
    if (
      PACE[r.pace].rocks &&
      !r.soon &&
      r.eaten % 3 === 0 &&
      r.rocks.length < 16
    ) {
      for (let t = 0; t < 8; t++) {
        const at = free(r, rand, 5);
        if (at >= 0 && okRocks([...r.rocks, at])) {
          r.soon = { at, left: 14 };
          break;
        }
      }
    }
  } else if (r.food < 0) r.food = free(r, rand);
  return { run: r, events };
}
const cell = (k: number) => Number.isInteger(k) && k >= 0 && k < W * H;
export const okRun = (r: Run) =>
  r?.pace in PACE &&
  Array.isArray(r.body) &&
  r.body.length > 2 &&
  r.body.every(cell) &&
  Array.isArray(r.turns) &&
  Array.isArray(r.rocks) &&
  r.rocks.every(cell) &&
  r.dir in D &&
  !r.dead &&
  typeof r.score === "number";
