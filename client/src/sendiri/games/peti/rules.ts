// Dorong Peti: dorong semua peti ke tanda. Levelnya dibuat dari posisi selesai lalu "ditarik" mundur, jadi pasti bisa.
import { rng } from "../../save";

export interface Level {
  w: number;
  h: number;
  wall: boolean[];
  goals: number[];
  boxes: number[];
  at: number;
}
export interface Run {
  level: number;
  boxes: number[];
  at: number;
  moves: number;
  past: [number[], number][];
}
export const DIRS = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
} as const;
export type Way = keyof typeof DIRS;

const next = (
  w: number,
  h: number,
  i: number,
  [dx, dy]: readonly [number, number],
) => {
  const x = (i % w) + dx,
    y = Math.floor(i / w) + dy;
  return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
};

/** Petak yang bisa dicapai pemain tanpa mendorong */
function reach(l: Level, boxes: number[], at: number) {
  const seen = new Set([at]),
    todo = [at];
  while (todo.length) {
    const i = todo.pop()!;
    for (const d of Object.values(DIRS)) {
      const j = next(l.w, l.h, i, d);
      if (j >= 0 && !seen.has(j) && !l.wall[j] && !boxes.includes(j)) {
        seen.add(j);
        todo.push(j);
      }
    }
  }
  return seen;
}

/** Satu percobaan: tata dinding, lalu cari posisi yang paling jauh dari selesai dengan menarik peti mundur */
function attempt(
  w: number,
  h: number,
  n: number,
  walls: number,
  rnd: () => number,
): Level & { depth: number } {
  const wall = Array.from(
    { length: w * h },
    (_, i) => i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1),
  );
  const inner = () =>
    (1 + Math.floor(rnd() * (h - 2))) * w + 1 + Math.floor(rnd() * (w - 2));
  for (let k = 0; k < walls; k++) wall[inner()] = true;
  const goals: number[] = [];
  for (let k = 0; goals.length < n && k < 200; k++) {
    const i = inner();
    if (!wall[i] && !goals.includes(i)) goals.push(i);
  }
  const open = wall
    .map((x, i) => (x || goals.includes(i) ? -1 : i))
    .filter((i) => i >= 0);
  const l: Level = {
    w,
    h,
    wall,
    goals,
    boxes: goals.slice(),
    at: open[Math.floor(rnd() * open.length)],
  };
  // Telusuri mundur lebar dulu: kedalaman = jumlah tarikan paling sedikit
  const key = (b: number[], r: Set<number>) =>
    `${[...b].sort((a, c) => a - c)}|${Math.min(...r)}`;
  let front: { boxes: number[]; at: number }[] = [{ boxes: goals, at: l.at }],
    best = front[0],
    depth = 0,
    score = 0;
  const seen = new Set([key(goals, reach(l, goals, l.at))]);
  for (let d = 1; front.length && seen.size < 6000 && goals.length === n; d++) {
    const more: typeof front = [];
    for (const s of front) {
      const can = reach(l, s.boxes, s.at);
      for (let b = 0; b < s.boxes.length; b++)
        for (const dir of Object.values(DIRS)) {
          // Pemain berdiri di sebelah peti, mundur selangkah, peti ikut tertarik
          const stand = next(w, h, s.boxes[b], dir),
            back = stand < 0 ? -1 : next(w, h, stand, dir);
          if (
            back < 0 ||
            !can.has(stand) ||
            wall[back] ||
            s.boxes.includes(back)
          )
            continue;
          const boxes = s.boxes.slice();
          boxes[b] = stand;
          const k = key(boxes, reach(l, boxes, back));
          if (seen.has(k)) continue;
          seen.add(k);
          more.push({ boxes, at: back });
          const off = boxes.filter((x) => !goals.includes(x)).length,
            worth = d + off * 4;
          if (worth > score) {
            score = worth;
            best = { boxes, at: back };
            depth = d;
          }
        }
    }
    front = more;
  }
  return { ...l, boxes: best.boxes, at: best.at, depth };
}

const made = new Map<number, Level>();
export function build(level: number): Level {
  const hit = made.get(level);
  if (hit) return hit;
  const rnd = rng(level * 104_729 + 3);
  const w = level <= 3 ? 7 : level <= 12 ? 8 : 9,
    h = level <= 3 ? 7 : level <= 12 ? 8 : 9;
  const n = level <= 2 ? 2 : level <= 10 ? 3 : 4,
    walls = level <= 2 ? 3 : 4 + Math.min(6, Math.floor(level / 3));
  let best = attempt(w, h, n, walls, rnd);
  for (let k = 0; k < 7; k++) {
    const x = attempt(w, h, n, walls, rnd);
    if (
      x.depth + x.boxes.filter((b) => !x.goals.includes(b)).length * 6 >
      best.depth + best.boxes.filter((b) => !best.goals.includes(b)).length * 6
    )
      best = x;
  }
  made.set(level, best);
  return best;
}

export const fresh = (level: number): Run => {
  const l = build(level);
  return { level, boxes: l.boxes.slice(), at: l.at, moves: 0, past: [] };
};
/** null kalau mentok */
export function move(
  l: Level,
  r: Run,
  way: Way,
): { run: Run; pushed: boolean } | null {
  const d = DIRS[way],
    to = next(l.w, l.h, r.at, d);
  if (to < 0 || l.wall[to]) return null;
  const boxes = r.boxes.slice(),
    b = boxes.indexOf(to);
  if (b >= 0) {
    const past = next(l.w, l.h, to, d);
    if (past < 0 || l.wall[past] || boxes.includes(past)) return null;
    boxes[b] = past;
  }
  return {
    run: {
      ...r,
      boxes,
      at: to,
      moves: r.moves + 1,
      past: [...r.past.slice(-199), [r.boxes, r.at]],
    },
    pushed: b >= 0,
  };
}
export const undo = (r: Run): Run =>
  r.past.length
    ? {
        ...r,
        boxes: r.past[r.past.length - 1][0],
        at: r.past[r.past.length - 1][1],
        moves: r.moves - 1,
        past: r.past.slice(0, -1),
      }
    : r;
export const solved = (l: Level, r: Run) =>
  r.boxes.every((b) => l.goals.includes(b));
export const okRun = (r: Run) =>
  Number.isInteger(r?.level) &&
  r.level > 0 &&
  Array.isArray(r.boxes) &&
  r.boxes.every(Number.isInteger) &&
  Number.isInteger(r.at) &&
  Array.isArray(r.past) &&
  Number.isFinite(r.moves);
