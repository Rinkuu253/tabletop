// Fisika meja billiard. Dipakai server (yang menentukan) dan client (yang memutar gerakannya).
// Hanya + - * / dan sqrt: hasilnya dijamin sama persis di semua browser. Jangan pakai sin, cos, atau hypot di simulate().
export const LONG = 200, WIDE = 100, R = 2.7;
export const MAX_POWER = 430, MIN_POWER = 14;
/** Bola 0 = putih, 1-7 polos, 8 hitam, 9-15 belang */
export const BALLS = 16;
/** Garis dapur: break dilakukan dari sebelah kiri garis ini */
export const KITCHEN = 50;
/** Jarak mulut lubang pojok dan setengah mulut lubang samping di sepanjang bantalan */
export const CORNER = 7.8, SIDE = 6.4;
/** Titik tengah lubang dan jarak bola dianggap masuk */
export const POCKETS: { x: number; y: number; r: number }[] = [
  { x: -0.8, y: -0.8, r: 6.4 }, { x: LONG / 2, y: -2.6, r: 4.9 }, { x: LONG + 0.8, y: -0.8, r: 6.4 },
  { x: -0.8, y: WIDE + 0.8, r: 6.4 }, { x: LONG / 2, y: WIDE + 2.6, r: 4.9 }, { x: LONG + 0.8, y: WIDE + 0.8, r: 6.4 },
];
/** Ujung bantalan di mulut lubang */
const POSTS: [number, number][] = [
  [CORNER, 0], [0, CORNER], [LONG - CORNER, 0], [LONG, CORNER], [CORNER, WIDE], [0, WIDE - CORNER], [LONG - CORNER, WIDE], [LONG, WIDE - CORNER],
  [LONG / 2 - SIDE, 0], [LONG / 2 + SIDE, 0], [LONG / 2 - SIDE, WIDE], [LONG / 2 + SIDE, WIDE],
];
/** [x0, y0, x1, y1, ...]; bola yang sudah masuk ada di OUT */
export type Balls = number[];
export const OUT = -99;
export const isOut = (b: Balls, i: number) => b[i * 2] === OUT;
export const groupOf = (i: number): 0 | 1 | null => (i >= 1 && i <= 7 ? 0 : i >= 9 ? 1 : null);

/** Bola kosong di titik itu? `skip` = bola yang sedang dipindah */
export const free = (b: Balls, x: number, y: number, skip = 0) => {
  if (!(x >= R && x <= LONG - R && y >= R && y <= WIDE - R)) return false;
  for (let i = 0; i < BALLS; i++) {
    if (i === skip || isOut(b, i)) continue;
    const dx = b[i * 2] - x, dy = b[i * 2 + 1] - y;
    if (dx * dx + dy * dy < 4 * R * R) return false;
  }
  return true;
};

export interface Pot { ball: number; pocket: number; /** Nomor frame saat masuk */ at: number }
export interface Roll {
  balls: Balls;
  /** Posisi tiap 1/60 detik */
  frames: Balls[];
  pots: Pot[];
  /** Bola pertama yang disentuh bola putih */
  first: number | null;
  ms: number;
}
const DT = 1 / 240;

export function simulate(from: Balls, vx: number, vy: number, record = true): Roll {
  const p = [...from], v = new Array<number>(BALLS * 2).fill(0), pots: Pot[] = [];
  v[0] = vx; v[1] = vy;
  const frames: Balls[] = record ? [[...p]] : [];
  let first: number | null = null, step = 0;
  const live: number[] = [];
  for (let i = 0; i < BALLS; i++) if (!isOut(p, i)) live.push(i);

  for (; step < 240 * 14; step++) {
    let moving = false;
    for (const i of live) {
      const a = i * 2, s2 = v[a] * v[a] + v[a + 1] * v[a + 1];
      if (s2 === 0) continue;
      const s = Math.sqrt(s2), n = s - (16 + s * 0.42) * DT;
      if (n <= 0.6) { v[a] = v[a + 1] = 0; continue; }
      moving = true;
      v[a] *= n / s; v[a + 1] *= n / s;
      p[a] += v[a] * DT; p[a + 1] += v[a + 1] * DT;
    }
    for (let m = 0; m < live.length; m++) for (let q = m + 1; q < live.length; q++) {
      const i = live[m], j = live[q], a = i * 2, b = j * 2;
      const dx = p[b] - p[a];
      if (dx > 2 * R || dx < -2 * R) continue;
      const dy = p[b + 1] - p[a + 1], d2 = dx * dx + dy * dy;
      if (d2 >= 4 * R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (2 * R - d) / 2;
      p[a] -= nx * push; p[a + 1] -= ny * push; p[b] += nx * push; p[b + 1] += ny * push;
      if (i === 0 && first === null) first = j;
      const vn = (v[b] - v[a]) * nx + (v[b + 1] - v[a + 1]) * ny;
      if (vn >= 0) continue;
      const k = -0.965 * vn; // massa sama, pantulan 0,93
      v[a] -= k * nx; v[a + 1] -= k * ny; v[b] += k * nx; v[b + 1] += k * ny;
      moving = true;
    }
    for (let m = live.length - 1; m >= 0; m--) {
      const i = live[m], a = i * 2, x = p[a], y = p[a + 1];
      if (x > 2 * R && x < LONG - 2 * R && y > 2 * R && y < WIDE - 2 * R) continue;
      let hole = POCKETS.findIndex((h) => (x - h.x) * (x - h.x) + (y - h.y) * (y - h.y) < h.r * h.r);
      // Lolos melewati bibir lubang tanpa sempat tercatat
      if (hole < 0 && (x < -1 || x > LONG + 1 || y < -1 || y > WIDE + 1)) hole = (y > WIDE / 2 ? 3 : 0) + (x < LONG / 4 ? 0 : x > LONG * 0.75 ? 2 : 1);
      if (hole >= 0) {
        pots.push({ ball: i, pocket: hole, at: Math.floor(step / 4) });
        p[a] = p[a + 1] = OUT; v[a] = v[a + 1] = 0; live.splice(m, 1);
        continue;
      }
      const nearX = y > CORNER && y < WIDE - CORNER, nearY = (x > CORNER && x < LONG / 2 - SIDE) || (x > LONG / 2 + SIDE && x < LONG - CORNER);
      if (nearX && x < R) { p[a] = R; if (v[a] < 0) { v[a] *= -0.78; v[a + 1] *= 0.94; } }
      else if (nearX && x > LONG - R) { p[a] = LONG - R; if (v[a] > 0) { v[a] *= -0.78; v[a + 1] *= 0.94; } }
      if (nearY && y < R) { p[a + 1] = R; if (v[a + 1] < 0) { v[a + 1] *= -0.78; v[a] *= 0.94; } }
      else if (nearY && y > WIDE - R) { p[a + 1] = WIDE - R; if (v[a + 1] > 0) { v[a + 1] *= -0.78; v[a] *= 0.94; } }
      for (const [qx, qy] of POSTS) {
        const dx = p[a] - qx, dy = p[a + 1] - qy, d2 = dx * dx + dy * dy;
        if (d2 >= R * R || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vn = v[a] * nx + v[a + 1] * ny;
        p[a] = qx + nx * R; p[a + 1] = qy + ny * R;
        if (vn < 0) { v[a] -= 1.6 * vn * nx; v[a + 1] -= 1.6 * vn * ny; }
      }
    }
    if (record && step % 4 === 3) frames.push([...p]);
    if (!moving) break;
  }
  if (record) frames.push([...p]);
  return { balls: p.map((x) => Math.round(x * 1000) / 1000), frames, pots, first, ms: (step * 1000) / 240 };
}

export interface Sight {
  /** Letak bola putih saat menyentuh sesuatu */
  x: number; y: number;
  ball: number | null;
  /** Arah bola sasaran dan bola putih setelah kena */
  ox: number; oy: number; cx: number; cy: number;
}
/** Garis bidik: apa yang pertama disentuh bola putih di arah itu (panjang 1) */
export function sight(b: Balls, dx: number, dy: number): Sight {
  const x = b[0], y = b[1];
  let t = Infinity, ball: number | null = null;
  for (let i = 1; i < BALLS; i++) {
    if (isOut(b, i)) continue;
    const ex = b[i * 2] - x, ey = b[i * 2 + 1] - y, along = ex * dx + ey * dy, off = ex * ex + ey * ey - along * along;
    if (along <= 0 || off >= 4 * R * R) continue;
    const hit = along - Math.sqrt(4 * R * R - off);
    if (hit < t) { t = hit; ball = i; }
  }
  const wall = Math.min(dx > 0 ? (LONG - R - x) / dx : dx < 0 ? (R - x) / dx : Infinity, dy > 0 ? (WIDE - R - y) / dy : dy < 0 ? (R - y) / dy : Infinity);
  if (wall < t) { t = wall; ball = null; }
  t = Math.max(0, t);
  const hx = x + dx * t, hy = y + dy * t;
  if (ball === null) return { x: hx, y: hy, ball, ox: 0, oy: 0, cx: 0, cy: 0 };
  const ox = (b[ball * 2] - hx) / (2 * R), oy = (b[ball * 2 + 1] - hy) / (2 * R), k = dx * ox + dy * oy;
  return { x: hx, y: hy, ball, ox, oy, cx: dx - ox * k, cy: dy - oy * k };
}
