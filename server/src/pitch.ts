// Fisika mini soccer. Dipakai server (yang menentukan) dan client (yang memutar gerakannya).
// Hanya + - * / dan sqrt: hasilnya dijamin sama persis di semua browser. Jangan pakai sin, cos, atau hypot di sini.
export const L = 150,
  W = 90,
  GOAL: [number, number] = [30, 60];
export const DISC = 5.5,
  BALL = 3,
  NET = 8;
export const MAX_SPEED = 150,
  MIN_SPEED = 20;
/** Pantulan: 0 = mati, 1 = penuh. Bola dan pion sengaja redam supaya tidak saling melempar terlalu jauh. */
const BOUNCE_BALL = 0.45,
  BOUNCE_DISC = 0.4;
export const TEAM = 5;
/** Mode pertandingan: "bo3-ft2" = terbaik dari 3 babak, tiap babak duluan 2 gol. Yang pertama jadi bawaan. */
export const BEST_OF = [1, 3, 5, 7, 9],
  FIRST_TO = Array.from({ length: 10 }, (_, i) => i + 1);
export const matchMode = (bestOf: number, firstTo: number) =>
  `bo${bestOf}-ft${firstTo}`;
export const MATCH_MODES = [
  matchMode(1, 3),
  ...BEST_OF.flatMap((b) => FIRST_TO.map((f) => matchMode(b, f))).filter(
    (m) => m !== "bo1-ft3",
  ),
];
export const readMode = (mode: string) => {
  const [, b, f] = /^bo(\d+)-ft(\d+)$/.exec(mode) ?? [];
  return { bestOf: Number(b) || 1, firstTo: Number(f) || 3 };
};
const DT = 1 / 120;
/** Indeks 0-4 tim kiri, 5-9 tim kanan, 10 bola */
export const BALL_AT = TEAM * 2;

/** [x0, y0, x1, y1, ...] */
export type Spots = number[];
/** Formasi satu tim [x0, y0, ...] dilihat dari sisi kiri; tim kanan dicerminkan */
export type Form = number[];
export const FORMS: { id: string; name: string; form: Form }[] = [
  {
    id: "seimbang",
    name: "Seimbang",
    form: [9, 45, 32, 24, 32, 66, 55, 34, 55, 56],
  },
  {
    id: "menyerang",
    name: "Menyerang",
    form: [9, 45, 34, 45, 50, 20, 54, 38, 50, 70],
  },
  {
    id: "bertahan",
    name: "Bertahan",
    form: [9, 45, 27, 28, 27, 62, 32, 45, 54, 45],
  },
  { id: "sayap", name: "Sayap", form: [9, 45, 30, 45, 46, 13, 46, 77, 54, 45] },
];
export const mirror = (f: Form): Form => f.map((v, i) => (i % 2 ? W : L) - v);
export const kickoff = (
  a: Form = FORMS[0].form,
  b: Form = FORMS[0].form,
): Spots => [...a, ...mirror(b), L / 2, W / 2];

/** Jarak pion dari titik tengah saat kick-off */
const CIRCLE = 14 + DISC;
const inBox = (x: number, y: number) => x < 22 && y > 20 && y < 70;
/** Alasan formasi ditolak, atau "" kalau sah. Batas kotak penalti mencegah gawang ditembok penuh. */
export function formError(f: unknown): string {
  if (
    !Array.isArray(f) ||
    f.length !== TEAM * 2 ||
    !f.every((v) => typeof v === "number" && Number.isFinite(v))
  )
    return "Formasi tidak dikenal";
  let box = 0;
  for (let i = 0; i < TEAM; i++) {
    const x = f[i * 2],
      y = f[i * 2 + 1];
    if (x < DISC || x > L / 2 - DISC || y < DISC || y > W - DISC)
      return "Pion harus di wilayahmu sendiri";
    if (Math.hypot(x - L / 2, y - W / 2) < CIRCLE - 0.01)
      return "Lingkaran tengah harus kosong";
    if (inBox(x, y) && ++box > 2)
      return "Paling banyak 2 pion di kotak penalti";
    for (let j = 0; j < i; j++)
      if (Math.hypot(x - f[j * 2], y - f[j * 2 + 1]) < DISC * 2 - 0.01)
        return "Pion tidak boleh bertumpuk";
  }
  return "";
}
/** Titik sah terdekat untuk pion yang sedang digeser: di wilayah sendiri dan di luar lingkaran tengah */
export function clampSpot(x: number, y: number): [number, number] {
  x = Math.max(DISC, Math.min(L / 2 - DISC, x));
  y = Math.max(DISC, Math.min(W - DISC, y));
  const dx = x - L / 2,
    dy = y - W / 2,
    d = Math.hypot(dx, dy) || 1;
  if (d < CIRCLE) {
    x = L / 2 + (dx / d) * CIRCLE;
    y = W / 2 + (dy / d) * CIRCLE;
    if (x > L / 2 - DISC) {
      x = L / 2 - DISC;
      y = W / 2 + Math.sign(dy || 1) * Math.sqrt(CIRCLE * CIRCLE - DISC * DISC);
    }
  }
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
}

export interface Run {
  spots: Spots;
  /** Posisi tiap 1/60 detik */
  frames: Spots[];
  /** Tim yang mencetak gol: 0 kiri, 1 kanan */
  goal: 0 | 1 | null;
  ms: number;
  /** Bola tersentuh */
  touched: boolean;
}

export function simulate(
  from: Spots,
  who: number,
  vx: number,
  vy: number,
  record = true,
): Run {
  const n = BALL_AT + 1,
    p = [...from],
    v = new Array<number>(n * 2).fill(0);
  v[who * 2] = vx;
  v[who * 2 + 1] = vy;
  const R = (i: number) => (i === BALL_AT ? BALL : DISC);
  const frames: Spots[] = record ? [[...p]] : [];
  const B = BALL_AT * 2;
  let goal: 0 | 1 | null = null,
    after = 0,
    step = 0,
    touched = false;

  const post = (x: number, y: number) => {
    const dx = p[B] - x,
      dy = p[B + 1] - y,
      d2 = dx * dx + dy * dy;
    if (d2 >= BALL * BALL || d2 === 0) return;
    const d = Math.sqrt(d2),
      nx = dx / d,
      ny = dy / d,
      vn = v[B] * nx + v[B + 1] * ny;
    p[B] = x + nx * BALL;
    p[B + 1] = y + ny * BALL;
    if (vn < 0) {
      v[B] -= 1.75 * vn * nx;
      v[B + 1] -= 1.75 * vn * ny;
    }
  };

  for (; step < 120 * 8; step++) {
    let moving = false;
    for (let i = 0; i < n; i++) {
      const a = i * 2,
        s = Math.sqrt(v[a] * v[a] + v[a + 1] * v[a + 1]);
      if (!s) continue;
      const ball = i === BALL_AT;
      const drag = ball
        ? goal === null
          ? 15 + s * 0.55
          : 60 + s * 5
        : 45 + s * 0.8;
      const s2 = s - drag * DT;
      if (s2 <= 0.5) {
        v[a] = v[a + 1] = 0;
        continue;
      }
      moving = true;
      v[a] *= s2 / s;
      v[a + 1] *= s2 / s;
      p[a] += v[a] * DT;
      p[a + 1] += v[a + 1] * DT;
    }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const a = i * 2,
          b = j * 2,
          min = R(i) + R(j);
        const dx = p[b] - p[a],
          dy = p[b + 1] - p[a + 1],
          d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2),
          nx = dx / d,
          ny = dy / d;
        const ma = 3,
          mb = j === BALL_AT ? 1 : 3,
          push = min - d;
        p[a] -= (nx * push * mb) / (ma + mb);
        p[a + 1] -= (ny * push * mb) / (ma + mb);
        p[b] += (nx * push * ma) / (ma + mb);
        p[b + 1] += (ny * push * ma) / (ma + mb);
        if (j === BALL_AT) touched = true;
        const vn = (v[b] - v[a]) * nx + (v[b + 1] - v[a + 1]) * ny;
        if (vn >= 0) continue;
        const k =
          (-(1 + (j === BALL_AT ? BOUNCE_BALL : BOUNCE_DISC)) * vn) /
          (1 / ma + 1 / mb);
        v[a] -= (k / ma) * nx;
        v[a + 1] -= (k / ma) * ny;
        v[b] += (k / mb) * nx;
        v[b + 1] += (k / mb) * ny;
        moving = true;
      }
    for (let i = 0; i < n; i++) {
      const a = i * 2,
        r = R(i);
      if (i === BALL_AT) {
        const mouth = p[a + 1] > GOAL[0] && p[a + 1] < GOAL[1];
        if (goal !== null || p[a] < 0 || p[a] > L) {
          // Di dalam gawang: jaring menahan bola
          p[a] = Math.max(-NET + r, Math.min(L + NET - r, p[a]));
          if (p[a + 1] < GOAL[0] + r) {
            p[a + 1] = GOAL[0] + r;
            v[a + 1] = Math.abs(v[a + 1]) * 0.4;
          }
          if (p[a + 1] > GOAL[1] - r) {
            p[a + 1] = GOAL[1] - r;
            v[a + 1] = -Math.abs(v[a + 1]) * 0.4;
          }
          if (goal === null) goal = p[a] < -r ? 1 : p[a] > L + r ? 0 : null;
          continue;
        }
        if (mouth) {
          post(0, GOAL[0]);
          post(0, GOAL[1]);
          post(L, GOAL[0]);
          post(L, GOAL[1]);
          if (p[a] < r || p[a] > L - r) continue;
        }
      }
      if (p[a] < r) {
        p[a] = r;
        v[a] = Math.abs(v[a]) * 0.75;
      } else if (p[a] > L - r) {
        p[a] = L - r;
        v[a] = -Math.abs(v[a]) * 0.75;
      }
      if (p[a + 1] < r) {
        p[a + 1] = r;
        v[a + 1] = Math.abs(v[a + 1]) * 0.75;
      } else if (p[a + 1] > W - r) {
        p[a + 1] = W - r;
        v[a + 1] = -Math.abs(v[a + 1]) * 0.75;
      }
    }
    if (record && step % 2) frames.push([...p]);
    if (goal !== null && ++after > 70) break;
    if (!moving) break;
  }
  return {
    spots: p.map((x) => Math.round(x * 100) / 100),
    frames,
    goal,
    ms: (step * 1000) / 120,
    touched,
  };
}
