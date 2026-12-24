// Fisika mini soccer. Dipakai server (yang menentukan) dan client (yang memutar gerakannya).
// Hanya + - * / dan sqrt: hasilnya dijamin sama persis di semua browser. Jangan pakai sin, cos, atau hypot di sini.
export const L = 150, W = 90, GOAL: [number, number] = [30, 60];
export const DISC = 5.5, BALL = 3, NET = 8;
export const MAX_SPEED = 150, MIN_SPEED = 20;
/** Pantulan: 0 = mati, 1 = penuh. Bola dan pion sengaja redam supaya tidak saling melempar terlalu jauh. */
const BOUNCE_BALL = 0.45, BOUNCE_DISC = 0.4;
export const TEAM = 5;
const DT = 1 / 120;
/** Indeks 0-4 tim kiri, 5-9 tim kanan, 10 bola */
export const BALL_AT = TEAM * 2;
const START: [number, number][] = [[9, 45], [32, 24], [32, 66], [55, 34], [55, 56]];

/** [x0, y0, x1, y1, ...] */
export type Spots = number[];
export const kickoff = (): Spots => [...START.flat(), ...START.flatMap(([x, y]) => [L - x, W - y]), L / 2, W / 2];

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

export function simulate(from: Spots, who: number, vx: number, vy: number, record = true): Run {
  const n = BALL_AT + 1, p = [...from], v = new Array<number>(n * 2).fill(0);
  v[who * 2] = vx; v[who * 2 + 1] = vy;
  const R = (i: number) => (i === BALL_AT ? BALL : DISC);
  const frames: Spots[] = record ? [[...p]] : [];
  const B = BALL_AT * 2;
  let goal: 0 | 1 | null = null, after = 0, step = 0, touched = false;

  const post = (x: number, y: number) => {
    const dx = p[B] - x, dy = p[B + 1] - y, d2 = dx * dx + dy * dy;
    if (d2 >= BALL * BALL || d2 === 0) return;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, vn = v[B] * nx + v[B + 1] * ny;
    p[B] = x + nx * BALL; p[B + 1] = y + ny * BALL;
    if (vn < 0) { v[B] -= 1.75 * vn * nx; v[B + 1] -= 1.75 * vn * ny; }
  };

  for (; step < 120 * 8; step++) {
    let moving = false;
    for (let i = 0; i < n; i++) {
      const a = i * 2, s = Math.sqrt(v[a] * v[a] + v[a + 1] * v[a + 1]);
      if (!s) continue;
      const ball = i === BALL_AT;
      const drag = ball ? (goal === null ? 15 + s * 0.55 : 60 + s * 5) : 45 + s * 0.8;
      const s2 = s - drag * DT;
      if (s2 <= 0.5) { v[a] = v[a + 1] = 0; continue; }
      moving = true;
      v[a] *= s2 / s; v[a + 1] *= s2 / s;
      p[a] += v[a] * DT; p[a + 1] += v[a + 1] * DT;
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = i * 2, b = j * 2, min = R(i) + R(j);
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      const ma = 3, mb = j === BALL_AT ? 1 : 3, push = min - d;
      p[a] -= (nx * push * mb) / (ma + mb); p[a + 1] -= (ny * push * mb) / (ma + mb);
      p[b] += (nx * push * ma) / (ma + mb); p[b + 1] += (ny * push * ma) / (ma + mb);
      if (j === BALL_AT) touched = true;
      const vn = (v[b] - v[a]) * nx + (v[b + 1] - v[a + 1]) * ny;
      if (vn >= 0) continue;
      const k = (-(1 + (j === BALL_AT ? BOUNCE_BALL : BOUNCE_DISC)) * vn) / (1 / ma + 1 / mb);
      v[a] -= (k / ma) * nx; v[a + 1] -= (k / ma) * ny;
      v[b] += (k / mb) * nx; v[b + 1] += (k / mb) * ny;
      moving = true;
    }
    for (let i = 0; i < n; i++) {
      const a = i * 2, r = R(i);
      if (i === BALL_AT) {
        const mouth = p[a + 1] > GOAL[0] && p[a + 1] < GOAL[1];
        if (goal !== null || p[a] < 0 || p[a] > L) {
          // Di dalam gawang: jaring menahan bola
          p[a] = Math.max(-NET + r, Math.min(L + NET - r, p[a]));
          if (p[a + 1] < GOAL[0] + r) { p[a + 1] = GOAL[0] + r; v[a + 1] = Math.abs(v[a + 1]) * 0.4; }
          if (p[a + 1] > GOAL[1] - r) { p[a + 1] = GOAL[1] - r; v[a + 1] = -Math.abs(v[a + 1]) * 0.4; }
          if (goal === null) goal = p[a] < -r ? 1 : p[a] > L + r ? 0 : null;
          continue;
        }
        if (mouth) { post(0, GOAL[0]); post(0, GOAL[1]); post(L, GOAL[0]); post(L, GOAL[1]); if (p[a] < r || p[a] > L - r) continue; }
      }
      if (p[a] < r) { p[a] = r; v[a] = Math.abs(v[a]) * 0.75; } else if (p[a] > L - r) { p[a] = L - r; v[a] = -Math.abs(v[a]) * 0.75; }
      if (p[a + 1] < r) { p[a + 1] = r; v[a + 1] = Math.abs(v[a + 1]) * 0.75; } else if (p[a + 1] > W - r) { p[a + 1] = W - r; v[a + 1] = -Math.abs(v[a + 1]) * 0.75; }
    }
    if (record && step % 2) frames.push([...p]);
    if (goal !== null && ++after > 70) break;
    if (!moving) break;
  }
  return { spots: p.map((x) => Math.round(x * 100) / 100), frames, goal, ms: (step * 1000) / 120, touched };
}
