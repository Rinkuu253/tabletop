// Susun Gedung: lantai meluncur bolak-balik, ketuk untuk menaruhnya. Yang menggantung terpotong.
export const W = 100,
  H = 150,
  FH = 9,
  BASE = 46;
export interface Floor {
  x: number;
  w: number;
}
export interface Run {
  floors: Floor[];
  x: number;
  dir: number;
  perfect: number;
  dead: boolean;
}
export const fresh = (): Run => ({
  floors: [{ x: (W - BASE) / 2, w: BASE }],
  x: 0,
  dir: 1,
  perfect: 0,
  dead: false,
});
export const top = (r: Run) => r.floors[r.floors.length - 1];
export const score = (r: Run) => r.floors.length - 1;
export function step(r: Run, dt: number) {
  if (r.dead) return;
  const w = top(r).w,
    v = Math.min(95, 42 + score(r) * 1.6);
  r.x += r.dir * v * dt;
  if (r.x > W - w) {
    r.x = W - w;
    r.dir = -1;
  }
  if (r.x < 0) {
    r.x = 0;
    r.dir = 1;
  }
}
/** Selisih sekecil ini dianggap pas; tiga kali pas berturut-turut melebarkan lantainya lagi */
export const SNAP = 1.6;
export function drop(r: Run): "pas" | "potong" | "jatuh" {
  if (r.dead) return "jatuh";
  const under = top(r),
    off = r.x - under.x;
  let next: Floor,
    got: "pas" | "potong" = "potong";
  if (Math.abs(off) <= SNAP) {
    got = "pas";
    r.perfect++;
    const grow = r.perfect >= 3 ? Math.min(3, BASE - under.w) : 0;
    next = { x: under.x - grow / 2, w: under.w + grow };
  } else {
    r.perfect = 0;
    const x = Math.max(r.x, under.x),
      w = Math.min(r.x, under.x) + under.w - x;
    if (w <= 0) {
      r.dead = true;
      return "jatuh";
    }
    next = { x, w };
  }
  r.floors.push(next);
  r.dir = score(r) % 2 ? -1 : 1;
  r.x = r.dir > 0 ? 0 : W - next.w;
  return got;
}
