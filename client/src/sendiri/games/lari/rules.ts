// Lari Kancil: lompati batu, menunduk di bawah burung. Makin jauh makin cepat.
export const W = 160,
  H = 110,
  GROUND = 92,
  X = 22,
  BW = 12,
  TALL = 18,
  LOW = 9;
const G = 520,
  UP = -175;
export interface Thing {
  x: number;
  w: number;
  h: number;
  /** jarak bawahnya dari tanah */ up: number;
}
export interface Run {
  y: number;
  vy: number;
  duck: boolean;
  things: Thing[];
  far: number;
  next: number;
  on: boolean;
  dead: boolean;
}
/** y: tinggi kaki dari tanah */
export const fresh = (): Run => ({
  y: 0,
  vy: 0,
  duck: false,
  things: [],
  far: 0,
  next: 60,
  on: false,
  dead: false,
});
export const speed = (far: number) => Math.min(150, 70 + far * 0.08);
export const score = (r: Run) => Math.floor(r.far / 6);
export function jump(r: Run) {
  if (r.dead) return false;
  r.on = true;
  if (r.y > 0) return false;
  r.vy = -UP;
  return true;
}
export function step(
  r: Run,
  dt: number,
  rnd: () => number = Math.random,
): "jatuh" | null {
  if (!r.on || r.dead) return null;
  const v = speed(r.far);
  r.far += v * dt;
  r.next -= v * dt;
  if (r.y > 0 || r.vy > 0) {
    r.vy -= (r.duck ? G * 2.5 : G) * dt;
    r.y += r.vy * dt;
    if (r.y <= 0) {
      r.y = 0;
      r.vy = 0;
    }
  }
  if (r.next <= 0) {
    const bird = score(r) > 40 && rnd() < 0.3;
    r.things.push(
      bird
        ? { x: W, w: 12, h: 8, up: 12 }
        : rnd() < 0.5
          ? { x: W, w: 8, h: 10, up: 0 }
          : { x: W, w: 13, h: 14, up: 0 },
    );
    // Jaraknya selalu cukup untuk mendarat lalu melompat lagi
    r.next = v * (0.85 + rnd() * 0.7);
  }
  for (const t of r.things) t.x -= v * dt;
  if (r.things[0] && r.things[0].x < -20) r.things.shift();
  const tall = r.duck && r.y === 0 ? LOW : TALL;
  // Kotak tabrakan sedikit lebih kecil dari gambarnya, supaya nyerempet tidak dihitung
  if (
    r.things.some(
      (t) =>
        t.x + 1.5 < X + BW &&
        t.x + t.w - 1.5 > X &&
        r.y + 1 < t.up + t.h - 1 &&
        r.y + tall - 2 > t.up,
    )
  )
    r.dead = true;
  return r.dead ? "jatuh" : null;
}
