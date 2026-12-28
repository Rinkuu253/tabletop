// Pecah Bata: pantulkan bola dengan papan sampai semua bata habis. Lapangan W×H, semua hitungan di sini.
export const W = 100,
  H = 140,
  COLS = 8,
  BW = W / COLS,
  BH = 6,
  TOP = 12,
  R = 2.2,
  PY = H - 12,
  LIVES = 3;
/** Jenis bonus yang jatuh dari bata */
export type Drop = "lebar" | "banyak" | "nyawa";
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface Run {
  level: number;
  score: number;
  lives: number;
  /** Sisa pukulan tiap petak, baris demi baris; 9 = baja yang tidak bisa pecah */
  bricks: number[];
  balls: Ball[];
  drops: { x: number; y: number; k: Drop }[];
  /** Papan: tengahnya, dan sisa detik bonus lebar */
  px: number;
  wide: number;
  /** Bola masih menempel di papan */
  ready: boolean;
}
export const paddle = (r: Run) => (r.wide > 0 ? 30 : 20);
export const speed = (level: number) => Math.min(105, 68 + level * 4);

export function wall(level: number): number[] {
  const rows = Math.min(9, 4 + Math.floor(level / 2)),
    shape = (level - 1) % 5;
  return Array.from({ length: rows * COLS }, (_, i) => {
    const x = i % COLS,
      y = Math.floor(i / COLS),
      mid = Math.abs(x - 3.5);
    const on =
      shape === 0
        ? true
        : shape === 1
          ? (x + y) % 2 === 0
          : shape === 2
            ? mid <= y * 0.8 + 0.5
            : shape === 3
              ? x % 3 !== 2
              : mid + Math.abs(y - (rows - 1) / 2) <= 5;
    if (!on) return 0;
    if (level > 3 && y === rows - 1 && (x === 1 || x === 6)) return 9;
    return level > 1 && y < Math.min(2, level - 1) ? 2 : 1;
  });
}
const rest = (r: Pick<Run, "px">): Ball => ({
  x: r.px,
  y: PY - R - 0.1,
  vx: 0,
  vy: 0,
});
export const fresh = (level = 1, score = 0, lives = LIVES): Run => ({
  level,
  score,
  lives,
  bricks: wall(level),
  balls: [rest({ px: W / 2 })],
  drops: [],
  px: W / 2,
  wide: 0,
  ready: true,
});
export const cleared = (r: Run) => r.bricks.every((b) => b === 0 || b === 9);
export const move = (r: Run, x: number) => {
  const half = paddle(r) / 2;
  r.px = Math.max(half, Math.min(W - half, x));
  if (r.ready) r.balls = [rest(r)];
};
export function launch(r: Run, rnd = Math.random) {
  if (!r.ready) return;
  r.ready = false;
  const a = -Math.PI / 2 + (rnd() - 0.5) * 0.7,
    v = speed(r.level);
  r.balls = [
    { x: r.px, y: PY - R - 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v },
  ];
}

export type Sound = "papan" | "bata" | "baja" | "bonus" | "jatuh";
/** Maju dt detik. Mengubah `r` di tempat dan mengembalikan bunyi yang perlu diputar */
export function step(r: Run, dt: number, rnd = Math.random): Sound[] {
  const out: Sound[] = [];
  r.wide = Math.max(0, r.wide - dt);
  if (r.ready) return out;
  const n = Math.ceil((speed(r.level) * dt) / (R * 0.6)) || 1,
    h = dt / n;
  for (let s = 0; s < n; s++)
    for (const b of r.balls) {
      const ox = b.x,
        oy = b.y;
      b.x += b.vx * h;
      b.y += b.vy * h;
      if (b.x < R) {
        b.x = R;
        b.vx = Math.abs(b.vx);
      }
      if (b.x > W - R) {
        b.x = W - R;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < R) {
        b.y = R;
        b.vy = Math.abs(b.vy);
      }
      // Papan: arah pantulnya ditentukan tempat bola mendarat, jadi bisa dibidik
      const half = paddle(r) / 2;
      if (
        b.vy > 0 &&
        oy <= PY - R + 0.2 &&
        b.y >= PY - R &&
        Math.abs(b.x - r.px) <= half + R
      ) {
        const k = Math.max(-1, Math.min(1, (b.x - r.px) / half)),
          a = -Math.PI / 2 + k * 1.05,
          v = speed(r.level);
        b.y = PY - R;
        b.vx = Math.cos(a) * v;
        b.vy = Math.sin(a) * v;
        out.push("papan");
      }
      for (let i = 0; i < r.bricks.length; i++) {
        const left = r.bricks[i];
        if (!left) continue;
        const bx = (i % COLS) * BW,
          by = TOP + Math.floor(i / COLS) * BH;
        if (
          b.x + R <= bx ||
          b.x - R >= bx + BW ||
          b.y + R <= by ||
          b.y - R >= by + BH
        )
          continue;
        // Datang dari samping kalau sebelumnya belum sejajar secara mendatar
        if (ox + R <= bx || ox - R >= bx + BW) b.vx = -b.vx;
        else b.vy = -b.vy;
        b.x = ox;
        b.y = oy;
        if (left === 9) out.push("baja");
        else {
          r.bricks[i] = left - 1;
          r.score += 10;
          out.push("bata");
          if (left === 1 && rnd() < 0.12)
            r.drops.push({
              x: bx + BW / 2,
              y: by + BH / 2,
              k: rnd() < 0.5 ? "lebar" : rnd() < 0.85 ? "banyak" : "nyawa",
            });
        }
        break;
      }
    }
  for (const d of r.drops) d.y += 32 * dt;
  const caught = r.drops.filter(
    (d) =>
      d.y >= PY - 2 &&
      d.y <= PY + 4 &&
      Math.abs(d.x - r.px) <= paddle(r) / 2 + 3,
  );
  for (const d of caught) {
    out.push("bonus");
    if (d.k === "lebar") r.wide = 12;
    else if (d.k === "nyawa") r.lives++;
    else if (r.balls.length < 6)
      r.balls.push(
        ...r.balls
          .slice(0, 2)
          .flatMap((b) => [
            { ...b, vx: b.vx * 0.8 - b.vy * 0.6, vy: b.vx * 0.6 + b.vy * 0.8 },
          ]),
      );
  }
  r.drops = r.drops.filter((d) => d.y < H && !caught.includes(d));
  // Bola yang terlalu mendatar dipaksa agak tegak supaya tidak bolak-balik selamanya
  for (const b of r.balls)
    if (Math.abs(b.vy) < speed(r.level) * 0.22) {
      const v = Math.hypot(b.vx, b.vy);
      b.vy = (b.vy < 0 ? -1 : 1) * v * 0.25;
      b.vx = Math.sign(b.vx || 1) * Math.sqrt(v * v - b.vy * b.vy);
    }
  r.balls = r.balls.filter((b) => b.y < H + R);
  if (!r.balls.length) {
    r.lives--;
    r.ready = true;
    r.drops = [];
    r.wide = 0;
    r.balls = [rest(r)];
    out.push("jatuh");
  }
  return out;
}
export const okRun = (r: Run) =>
  Number.isInteger(r?.level) &&
  r.level > 0 &&
  Number.isFinite(r.score) &&
  r.lives > 0 &&
  Array.isArray(r.bricks) &&
  r.bricks.length % COLS === 0 &&
  Array.isArray(r.balls) &&
  Array.isArray(r.drops) &&
  Number.isFinite(r.px);
