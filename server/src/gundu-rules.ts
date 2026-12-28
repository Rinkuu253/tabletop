// Ukuran halaman dan gerak gundu. Dipakai server (yang menentukan) dan client (yang memutar gerakannya).
// Hanya + - * / dan sqrt di simulate(): hasilnya harus sama persis di semua browser. Jangan pakai sin, cos, atau hypot di situ.

export const WIDE = 100,
  TALL = 150;
/** Lingkaran kapur tempat gundu taruhan */
export const RING = { x: 50, y: 56, r: 30 };
/** Garis lempar, dan batas kiri-kanan tempat berdiri di garis itu */
export const LINE = 134,
  EDGE = 8;
/** Jari-jari gundu taruhan dan gaco (gundu andalan, lebih besar dan lebih berat) */
export const R = 2.5,
  GACO_R = 3.1,
  HEAVY = 1.7;
export const MIN_POWER = 18,
  MAX_POWER = 240;
/** Gundu 0 dan 1 = gaco pemain pertama dan kedua, sisanya taruhan */
export const radius = (i: number) => (i < 2 ? GACO_R : R);
/** [x0, y0, x1, y1, ...]; yang tidak ada di halaman ada di OUT */
export type Balls = number[];
export const OUT = -99;
export const isOut = (b: Balls, i: number) => b[i * 2] === OUT;
export const inRing = (x: number, y: number) =>
  (x - RING.x) * (x - RING.x) + (y - RING.y) * (y - RING.y) <= RING.r * RING.r;

/** Tempat di titik itu masih kosong? */
export const free = (b: Balls, x: number, y: number, r: number, skip = -1) => {
  for (let i = 0; i * 2 < b.length; i++) {
    if (i === skip || isOut(b, i)) continue;
    const dx = b[i * 2] - x,
      dy = b[i * 2 + 1] - y,
      min = r + radius(i);
    if (dx * dx + dy * dy < min * min) return false;
  }
  return true;
};

export interface Knock {
  wall: boolean;
  speed: number;
  /** Nomor frame, boleh pecahan */ at: number;
}
export interface Roll {
  balls: Balls;
  /** Posisi tiap 1/60 detik; hanya kalau direkam */
  frames: Balls[];
  knocks: Knock[];
  /** Pasangan yang disentuh gundu `who`, urut waktu */
  touched: number[];
  ms: number;
}
const DT = 1 / 240;

/** `who` = gaco yang disentil; yang lain diam dulu */
export function simulate(
  from: Balls,
  who: number,
  vx: number,
  vy: number,
  record = true,
): Roll {
  const n = from.length / 2,
    p = [...from],
    v = new Array<number>(n * 2).fill(0),
    touched: number[] = [],
    knocks: Knock[] = [];
  const frames: Balls[] = record ? [[...p]] : [];
  v[who * 2] = vx;
  v[who * 2 + 1] = vy;
  const live: number[] = [];
  for (let i = 0; i < n; i++) if (!isOut(p, i)) live.push(i);
  let step = 0;
  for (; step < 240 * 10; step++) {
    let moving = false;
    for (const i of live) {
      const a = i * 2,
        s2 = v[a] * v[a] + v[a + 1] * v[a + 1];
      if (s2 === 0) continue;
      const s = Math.sqrt(s2),
        next = s - (i < 2 ? 22 + s * 0.9 : 55 + s * 2.3) * DT;
      if (next <= 0.8) {
        v[a] = v[a + 1] = 0;
        continue;
      }
      moving = true;
      v[a] *= next / s;
      v[a + 1] *= next / s;
      p[a] += v[a] * DT;
      p[a + 1] += v[a + 1] * DT;
      const r = radius(i);
      // Pinggir halaman: mantul lemah
      if (p[a] < r && v[a] < 0) {
        if (record) knocks.push({ wall: true, speed: -v[a], at: step / 4 });
        p[a] = r;
        v[a] *= -0.45;
      } else if (p[a] > WIDE - r && v[a] > 0) {
        if (record) knocks.push({ wall: true, speed: v[a], at: step / 4 });
        p[a] = WIDE - r;
        v[a] *= -0.45;
      }
      if (p[a + 1] < r && v[a + 1] < 0) {
        if (record) knocks.push({ wall: true, speed: -v[a + 1], at: step / 4 });
        p[a + 1] = r;
        v[a + 1] *= -0.45;
      } else if (p[a + 1] > TALL - r && v[a + 1] > 0) {
        if (record) knocks.push({ wall: true, speed: v[a + 1], at: step / 4 });
        p[a + 1] = TALL - r;
        v[a + 1] *= -0.45;
      }
    }
    for (let m = 0; m < live.length; m++)
      for (let q = m + 1; q < live.length; q++) {
        const i = live[m],
          j = live[q],
          a = i * 2,
          b = j * 2,
          min = radius(i) + radius(j);
        const dx = p[b] - p[a];
        if (dx > min || dx < -min) continue;
        const dy = p[b + 1] - p[a + 1],
          d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2),
          nx = dx / d,
          ny = dy / d,
          push = (min - d) / 2;
        p[a] -= nx * push;
        p[a + 1] -= ny * push;
        p[b] += nx * push;
        p[b + 1] += ny * push;
        if (i === who) {
          if (!touched.includes(j)) touched.push(j);
        } else if (j === who && !touched.includes(i)) touched.push(i);
        const vn = (v[b] - v[a]) * nx + (v[b + 1] - v[a + 1]) * ny;
        if (vn >= 0) continue;
        if (record) knocks.push({ wall: false, speed: -vn, at: step / 4 });
        const wi = i < 2 ? HEAVY : 1,
          wj = j < 2 ? HEAVY : 1,
          k = (-1.92 * vn) / (wi + wj);
        v[a] -= k * wj * nx;
        v[a + 1] -= k * wj * ny;
        v[b] += k * wi * nx;
        v[b + 1] += k * wi * ny;
        moving = true;
      }
    if (record && step % 4 === 3) frames.push([...p]);
    if (!moving) break;
  }
  if (record) frames.push([...p]);
  return {
    balls: p.map((x) => Math.round(x * 1000) / 1000),
    frames,
    knocks,
    touched,
    ms: (step * 1000) / 240,
  };
}

/** Garis bidik: apa yang pertama disentuh di arah itu (panjang 1) dan di mana gaconya saat itu */
export function sight(b: Balls, who: number, dx: number, dy: number) {
  const x = b[who * 2],
    y = b[who * 2 + 1],
    r = radius(who);
  let t = Infinity,
    ball: number | null = null;
  for (let i = 0; i * 2 < b.length; i++) {
    if (i === who || isOut(b, i)) continue;
    const ex = b[i * 2] - x,
      ey = b[i * 2 + 1] - y,
      along = ex * dx + ey * dy,
      reach = r + radius(i),
      off = ex * ex + ey * ey - along * along;
    if (along <= 0 || off >= reach * reach) continue;
    const hit = along - Math.sqrt(reach * reach - off);
    if (hit < t) {
      t = hit;
      ball = i;
    }
  }
  const wall = Math.min(
    dx > 0 ? (WIDE - r - x) / dx : dx < 0 ? (r - x) / dx : Infinity,
    dy > 0 ? (TALL - r - y) / dy : dy < 0 ? (r - y) / dy : Infinity,
  );
  if (wall < t) {
    t = wall;
    ball = null;
  }
  t = Math.max(0, t);
  return { x: x + dx * t, y: y + dy * t, ball };
}
