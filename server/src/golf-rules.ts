// Lubang-lubang Mini Golf dan gerak bolanya. Dipakai server (yang menentukan) dan client (yang memutar gerakannya).
// Hanya + - * / dan sqrt di simulate(): hasilnya harus sama persis di semua browser. Jangan pakai sin, cos, atau hypot di situ.

export const WIDE = 100,
  TALL = 150;
export const BALL = 2,
  CUP = 3.6;
export const MIN_POWER = 14,
  MAX_POWER = 260;
/** Pukulan paling banyak di satu lubang; yang belum masuk dicatat MISSED */
export const MAX_STROKES = 8,
  MISSED = 10;
/** Bola yang lebih kencang dari ini melompati lubang */
const SINK = 95;

type Rect = [x: number, y: number, w: number, h: number];
export interface Hole {
  name: string;
  tee: [number, number];
  cup: [number, number];
  /** Pagar kayu: x1, y1, x2, y2. Pinggir lapangan sudah jadi pagar */
  walls?: [number, number, number, number][];
  /** Tiang karet bulat yang memantulkan lebih kencang: x, y, jari-jari */
  bumpers?: [number, number, number][];
  sand?: Rect[];
  water?: Rect[];
  /** Turunan: daerah, lalu arah dan kuat tarikannya */
  slopes?: [...Rect, ax: number, ay: number][];
}

/** Urut dari yang paling gampang */
export const HOLES: Hole[] = [
  {
    name: "Pemanasan",
    tee: [50, 132],
    cup: [50, 30],
    bumpers: [
      [30, 80, 4],
      [70, 80, 4],
    ],
  },
  {
    name: "Tembok Tengah",
    tee: [50, 132],
    cup: [50, 26],
    walls: [[28, 76, 72, 76]],
  },
  {
    name: "Bak Pasir",
    tee: [50, 132],
    cup: [50, 30],
    sand: [[30, 58, 40, 30]],
    bumpers: [
      [18, 46, 4],
      [82, 46, 4],
    ],
  },
  {
    name: "Belok Siku",
    tee: [20, 130],
    cup: [80, 24],
    walls: [
      [0, 56, 66, 56],
      [34, 100, 100, 100],
    ],
  },
  {
    name: "Jamur",
    tee: [50, 134],
    cup: [50, 24],
    bumpers: [
      [50, 100, 6],
      [30, 76, 5],
      [70, 76, 5],
      [50, 52, 6],
      [24, 36, 4],
      [76, 36, 4],
    ],
  },
  {
    name: "Danau Kecil",
    tee: [50, 132],
    cup: [50, 26],
    water: [[26, 62, 48, 28]],
  },
  {
    name: "Turunan",
    tee: [20, 132],
    cup: [50, 34],
    slopes: [[0, 56, 100, 46, 34, 0]],
    walls: [[62, 118, 100, 80]],
    sand: [[82, 20, 14, 36]],
  },
  {
    name: "Corong",
    tee: [50, 134],
    cup: [50, 22],
    walls: [
      [0, 92, 43, 70],
      [100, 92, 57, 70],
      [30, 40, 70, 40],
    ],
  },
  {
    name: "Jembatan",
    tee: [50, 134],
    cup: [50, 22],
    water: [
      [0, 60, 42, 30],
      [58, 60, 42, 30],
    ],
    bumpers: [[50, 40, 4]],
  },
  {
    name: "Zigzag",
    tee: [14, 136],
    cup: [86, 18],
    walls: [
      [30, 150, 30, 60],
      [52, 0, 52, 90],
      [74, 150, 74, 50],
    ],
  },
];

export type Path = [x: number, y: number][];
export interface Knock {
  kind: "wall" | "bumper" | "sand" | "water" | "cup";
  speed: number;
  at: number;
}
export interface Roll {
  x: number;
  y: number;
  holed: boolean;
  water: boolean;
  /** Posisi tiap 1/60 detik; hanya kalau direkam */
  path: Path;
  knocks: Knock[];
  ms: number;
}
const DT = 1 / 240;
const within = (x: number, y: number, [rx, ry, w, h]: readonly number[]) =>
  x >= rx && x <= rx + w && y >= ry && y <= ry + h;

/** Satu pukulan. Bola yang kecebur kembali ke tempat ia dipukul. */
export function simulate(
  hole: Hole,
  x0: number,
  y0: number,
  vx: number,
  vy: number,
  record = true,
): Roll {
  const h = HOLES.indexOf(hole) >= 0 ? hole : HOLES[0];
  let x = x0,
    y = y0,
    step = 0,
    sandy = false;
  const path: Path = record ? [[x, y]] : [],
    knocks: Knock[] = [];
  const knock = (kind: Knock["kind"], speed: number) => {
    if (record) knocks.push({ kind, speed, at: step / 4 });
  };
  /** Pantulan dari permukaan bernormal (nx, ny) */
  const bounce = (
    nx: number,
    ny: number,
    e: number,
    kind: "wall" | "bumper",
  ) => {
    const vn = vx * nx + vy * ny;
    if (vn >= 0) return;
    knock(kind, -vn);
    vx -= (1 + e) * vn * nx;
    vy -= (1 + e) * vn * ny;
  };
  const end = (holed: boolean, water: boolean): Roll => {
    if (record) path.push([x, y]);
    return {
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      holed,
      water,
      path,
      knocks,
      ms: (step * 1000) / 240,
    };
  };
  for (; step < 240 * 10; step++) {
    let pulled = false;
    for (const s of h.slopes ?? [])
      if (within(x, y, s)) {
        vx += s[4] * DT;
        vy += s[5] * DT;
        pulled = true;
      }
    const speed = Math.sqrt(vx * vx + vy * vy),
      soft = !!h.sand?.some((r) => within(x, y, r));
    if (soft && !sandy && speed > 10) knock("sand", speed);
    sandy = soft;
    const next = speed - (soft ? 190 + speed * 3 : 38 + speed * 0.85) * DT;
    if (next <= (pulled ? 0 : 1.2)) {
      if (!pulled) break;
      vx = 0;
      vy = 0;
    } else {
      vx *= next / speed;
      vy *= next / speed;
    }
    x += vx * DT;
    y += vy * DT;
    for (const [ax, ay, bx, by] of h.walls ?? []) {
      const ex = bx - ax,
        ey = by - ay,
        t = Math.max(
          0,
          Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)),
        );
      const dx = x - ax - ex * t,
        dy = y - ay - ey * t,
        d2 = dx * dx + dy * dy,
        min = BALL + 1;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2),
        nx = dx / d,
        ny = dy / d;
      x += nx * (min - d);
      y += ny * (min - d);
      bounce(nx, ny, 0.72, "wall");
    }
    for (const [bx, by, r] of h.bumpers ?? []) {
      const dx = x - bx,
        dy = y - by,
        d2 = dx * dx + dy * dy,
        min = BALL + r;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2),
        nx = dx / d,
        ny = dy / d;
      x += nx * (min - d);
      y += ny * (min - d);
      bounce(nx, ny, 1, "bumper");
    }
    if (x < BALL) {
      x = BALL;
      bounce(1, 0, 0.72, "wall");
    } else if (x > WIDE - BALL) {
      x = WIDE - BALL;
      bounce(-1, 0, 0.72, "wall");
    }
    if (y < BALL) {
      y = BALL;
      bounce(0, 1, 0.72, "wall");
    } else if (y > TALL - BALL) {
      y = TALL - BALL;
      bounce(0, -1, 0.72, "wall");
    }
    if (h.water?.some((r) => within(x, y, r))) {
      knock("water", speed);
      if (record) path.push([x, y]);
      x = x0;
      y = y0;
      return {
        x,
        y,
        holed: false,
        water: true,
        path,
        knocks,
        ms: (step * 1000) / 240 + 500,
      };
    }
    const cx = h.cup[0] - x,
      cy = h.cup[1] - y,
      c2 = cx * cx + cy * cy;
    if (c2 < CUP * CUP) {
      if (vx * vx + vy * vy < SINK * SINK) {
        knock("cup", speed);
        x = h.cup[0];
        y = h.cup[1];
        return end(true, false);
      }
      // Lewat terlalu kencang: bibir lubang sedikit membelokkan
      vx += cx * 260 * DT;
      vy += cy * 260 * DT;
    }
    if (record && step % 4 === 3) path.push([x, y]);
    // Di turunan bola bisa tertahan di pagar; berhenti saja
    if (pulled && vx * vx + vy * vy < 9 && step > 480) break;
  }
  return end(false, false);
}

/** Garis bidik pendek: berhenti di pagar atau tiang pertama */
export function sight(
  h: Hole,
  x: number,
  y: number,
  dx: number,
  dy: number,
  far: number,
) {
  let t = 0;
  const hits = (px: number, py: number) =>
    px < BALL ||
    px > WIDE - BALL ||
    py < BALL ||
    py > TALL - BALL ||
    !!h.bumpers?.some(
      ([bx, by, r]) => (px - bx) ** 2 + (py - by) ** 2 < (r + BALL) ** 2,
    ) ||
    !!h.walls?.some(([ax, ay, bx, by]) => {
      const ex = bx - ax,
        ey = by - ay,
        k = Math.max(
          0,
          Math.min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey)),
        );
      return (
        (px - ax - ex * k) ** 2 + (py - ay - ey * k) ** 2 < (BALL + 1) ** 2
      );
    });
  while (t < far && !hits(x + dx * (t + 1), y + dy * (t + 1))) t++;
  return { x: x + dx * t, y: y + dy * t };
}

// ---------- jarak ke lubang (dipakai bot) ----------

const CELL = 2.5,
  COLS = WIDE / CELL,
  ROWS = TALL / CELL;
const maps = new Map<Hole, Float64Array>();
/** Jarak jalan dari tiap petak ke lubang, memutari pagar, tiang, dan air */
function reach(h: Hole) {
  let d = maps.get(h);
  if (d) return d;
  d = new Float64Array(COLS * ROWS).fill(1e9);
  const open = Array.from({ length: COLS * ROWS }, (_, i) => {
    const x = ((i % COLS) + 0.5) * CELL,
      y = (Math.floor(i / COLS) + 0.5) * CELL;
    if (h.water?.some((r) => within(x, y, r))) return false;
    if (h.bumpers?.some(([bx, by, r]) => (x - bx) ** 2 + (y - by) ** 2 < r * r))
      return false;
    return !h.walls?.some(([ax, ay, bx, by]) => {
      const ex = bx - ax,
        ey = by - ay,
        t = Math.max(
          0,
          Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)),
        );
      return (x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2 < 4;
    });
  });
  const start = cell(h.cup[0], h.cup[1]),
    queue = [start];
  d[start] = 0;
  while (queue.length) {
    const i = queue.shift()!,
      c = i % COLS,
      r = Math.floor(i / COLS);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const x = c + a,
          y = r + b,
          j = y * COLS + x;
        if (x < 0 || x >= COLS || y < 0 || y >= ROWS || !open[j]) continue;
        const n = d[i] + (a && b ? 1.414 : 1) * CELL;
        if (n < d[j] - 0.01) {
          d[j] = n;
          queue.push(j);
        }
      }
  }
  maps.set(h, d);
  return d;
}
const cell = (x: number, y: number) =>
  Math.min(ROWS - 1, Math.max(0, Math.floor(y / CELL))) * COLS +
  Math.min(COLS - 1, Math.max(0, Math.floor(x / CELL)));
export const distance = (h: Hole, x: number, y: number) => reach(h)[cell(x, y)];
