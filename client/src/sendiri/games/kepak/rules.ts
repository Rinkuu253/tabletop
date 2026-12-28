// Kepak Lebah: ketuk untuk mengepak, lewati celah di antara batang bambu.
export const W = 100,
  H = 150,
  X = 28,
  R = 4,
  PW = 14,
  GAP = 46,
  EVERY = 58,
  FLOOR = H - 8;
const G = 330,
  UP = -105,
  SPEED = 36;
export interface Pipe {
  x: number;
  y: number;
  passed: boolean;
}
export interface Run {
  y: number;
  vy: number;
  pipes: Pipe[];
  score: number;
  on: boolean;
  dead: boolean;
}
export const fresh = (): Run => ({
  y: H / 2,
  vy: 0,
  pipes: [],
  score: 0,
  on: false,
  dead: false,
});
export function flap(r: Run) {
  if (r.dead) return;
  r.on = true;
  r.vy = UP;
}
/** Celah makin sempit sedikit demi sedikit, sampai batas */
export const gapAt = (score: number) => Math.max(36, GAP - score * 0.4);
export function step(
  r: Run,
  dt: number,
  rnd: () => number = Math.random,
): "lewat" | "jatuh" | null {
  if (!r.on || r.dead) return null;
  let got: "lewat" | null = null;
  r.vy += G * dt;
  r.y += r.vy * dt;
  if (r.y < R) {
    r.y = R;
    r.vy = 0;
  }
  for (const p of r.pipes) p.x -= SPEED * dt;
  const last = r.pipes[r.pipes.length - 1];
  if (!last || last.x < W - EVERY)
    r.pipes.push({
      x: W + 4,
      y: 16 + rnd() * (FLOOR - 32 - GAP),
      passed: false,
    });
  if (r.pipes[0] && r.pipes[0].x < -PW) r.pipes.shift();
  for (const p of r.pipes) {
    const gap = gapAt(r.score);
    if (
      X + R > p.x &&
      X - R < p.x + PW &&
      (r.y - R < p.y || r.y + R > p.y + gap)
    )
      r.dead = true;
    if (!p.passed && p.x + PW < X - R) {
      p.passed = true;
      r.score++;
      got = "lewat";
    }
  }
  if (r.y + R >= FLOOR) {
    r.y = FLOOR - R;
    r.dead = true;
  }
  return r.dead ? "jatuh" : got;
}
