// Lintasan, gerak bola dan pin, serta hitungan skor Bowling. Dipakai server (yang menentukan) dan client.
// Hanya + - * / dan sqrt di simulate(): hasilnya harus sama persis di semua browser.

export const WIDE = 40,
  TALL = 130,
  GUTTER = 6;
export const BALL = 4.1,
  PIN = 2.3;
/** Garis lempar */
export const FOUL = 114;
/** Posisi awal bola */
export const START = 121;
/** Sepuluh pin: 1 di depan, 4 di belakang */
export const SPOTS: [number, number][] = [0, 1, 2, 3].flatMap((row) =>
  Array.from({ length: row + 1 }, (_, i): [number, number] => [
    20 + (i - row / 2) * 11.5,
    40 - row * 10,
  ]),
);
export const ALL = SPOTS.map((_, i) => i);
/** Batas arah: geser ke samping per satuan maju */
export const MAX_ANGLE = 0.22;

export interface Throw {
  /** Posisi bola di garis */
  x: number;
  /** Arah: geser ke samping per satuan maju */
  a: number;
  /** 0..1 */
  power: number;
  /** -1 = melengkung ke kiri, 1 = ke kanan */
  spin: number;
}
export const speedOf = (power: number) => 75 + power * 95;

export interface Frame {
  ball: [number, number] | null;
  pins: [number, number][];
  /** Pin yang sudah roboh */ down: boolean[];
}
export interface Roll {
  /** Nomor pin yang roboh */
  felled: number[];
  gutter: boolean;
  frames: Frame[];
  knocks: { hit: "ball" | "pin" | "gutter"; speed: number; at: number }[];
  ms: number;
}
const DT = 1 / 240;

/** `standing` = nomor pin yang masih berdiri */
export function simulate(standing: number[], t: Throw, record = true): Roll {
  const speed = speedOf(t.power),
    n = standing.length;
  let bx = t.x,
    by = START,
    vy = -speed / Math.sqrt(1 + t.a * t.a),
    vx = -vy * t.a,
    gutter = false,
    gone = false,
    step = 0;
  const p = standing.map((i) => [...SPOTS[i]] as [number, number]),
    v = p.map(() => [0, 0] as [number, number]),
    down = p.map(() => false);
  const frames: Frame[] = [],
    knocks: Roll["knocks"] = [];
  const snap = () =>
    frames.push({
      ball: gone ? null : [bx, by],
      pins: p.map((q) => [q[0], q[1]]),
      down: [...down],
    });
  if (record) snap();
  /** Tabrakan dua benda bundar. m = massa; mengembalikan kecepatan tumbukannya */
  const collide = (
    ax: number,
    ay: number,
    av: [number, number],
    am: number,
    cx: number,
    cy: number,
    cv: [number, number],
    cm: number,
    min: number,
  ) => {
    const dx = cx - ax,
      dy = cy - ay,
      d2 = dx * dx + dy * dy;
    if (d2 >= min * min || d2 === 0) return null;
    const d = Math.sqrt(d2),
      nx = dx / d,
      ny = dy / d,
      vn = (cv[0] - av[0]) * nx + (cv[1] - av[1]) * ny;
    if (vn < 0) {
      const k = (-1.8 * vn) / (1 / am + 1 / cm);
      av[0] -= (k / am) * nx;
      av[1] -= (k / am) * ny;
      cv[0] += (k / cm) * nx;
      cv[1] += (k / cm) * ny;
    }
    return { push: (min - d) / 2, nx, ny, speed: -vn };
  };
  for (; step < 240 * 7; step++) {
    if (!gone) {
      // Melengkung baru terasa di paruh kedua lintasan
      if (!gutter && by < 82) vx += t.spin * 26 * DT;
      const s = Math.sqrt(vx * vx + vy * vy),
        next = s - (6 + s * 0.08) * DT;
      vx *= next / s;
      vy *= next / s;
      bx += vx * DT;
      by += vy * DT;
      if (!gutter && (bx < 0 || bx > WIDE)) {
        gutter = true;
        bx = bx < 0 ? -GUTTER / 2 : WIDE + GUTTER / 2;
        vx = 0;
        if (record) knocks.push({ hit: "gutter", speed: s, at: step / 4 });
      }
      if (by < -BALL || next < 8) gone = true;
    }
    let moving = !gone;
    for (let i = 0; i < n; i++) {
      const q = v[i],
        s2 = q[0] * q[0] + q[1] * q[1];
      if (s2 === 0) continue;
      const s = Math.sqrt(s2),
        next = s - (30 + s * 1.5) * DT;
      if (next <= 1) {
        q[0] = q[1] = 0;
        continue;
      }
      moving = true;
      q[0] *= next / s;
      q[1] *= next / s;
      p[i][0] += q[0] * DT;
      p[i][1] += q[1] * DT;
      const r = down[i] ? PIN * 1.32 : PIN;
      if (p[i][0] < -2 && q[0] < 0) {
        p[i][0] = -2;
        q[0] *= -0.5;
      } else if (p[i][0] > WIDE + 2 && q[0] > 0) {
        p[i][0] = WIDE + 2;
        q[0] *= -0.5;
      }
      if (p[i][1] < r && q[1] < 0) {
        p[i][1] = r;
        q[1] *= -0.4;
      }
      const sx = p[i][0] - SPOTS[standing[i]][0],
        sy = p[i][1] - SPOTS[standing[i]][1];
      if (sx * sx + sy * sy > 1.3 * 1.3) down[i] = true;
    }
    if (!gone && !gutter)
      for (let i = 0; i < n; i++) {
        const bv: [number, number] = [vx, vy];
        const hit = collide(
          bx,
          by,
          bv,
          4.2,
          p[i][0],
          p[i][1],
          v[i],
          1,
          BALL + PIN,
        );
        if (!hit) continue;
        vx = bv[0];
        vy = bv[1];
        p[i][0] += hit.nx * hit.push * 2;
        p[i][1] += hit.ny * hit.push * 2;
        down[i] = true;
        if (record && hit.speed > 8)
          knocks.push({ hit: "ball", speed: hit.speed, at: step / 4 });
      }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        // Pin yang rebah menyapu lebih lebar daripada yang berdiri
        const min = (down[i] ? PIN * 1.32 : PIN) + (down[j] ? PIN * 1.32 : PIN);
        const hit = collide(
          p[i][0],
          p[i][1],
          v[i],
          1,
          p[j][0],
          p[j][1],
          v[j],
          1,
          min,
        );
        if (!hit) continue;
        p[i][0] -= hit.nx * hit.push;
        p[i][1] -= hit.ny * hit.push;
        p[j][0] += hit.nx * hit.push;
        p[j][1] += hit.ny * hit.push;
        moving = true;
        if (record && hit.speed > 8)
          knocks.push({ hit: "pin", speed: hit.speed, at: step / 4 });
      }
    if (record && step % 4 === 3) snap();
    if (!moving) break;
  }
  if (record) snap();
  return {
    felled: standing.filter((_, i) => down[i]),
    gutter,
    frames,
    knocks,
    ms: (step * 1000) / 240,
  };
}

/** Jatuhan satu pemain dipecah per frame. Frame terakhir boleh sampai tiga lemparan */
export function framesOf(rolls: number[], frames: number) {
  const out: number[][] = [];
  let i = 0;
  while (out.length < frames - 1 && i < rolls.length) {
    const n = rolls[i] === 10 ? 1 : 2;
    out.push(rolls.slice(i, i + n));
    i += n;
  }
  if (i < rolls.length) out.push(rolls.slice(i));
  return out;
}
/** Frame terakhir sudah habis lemparannya? */
export const lastDone = (f: number[]) =>
  f.length === 3 || (f.length === 2 && f[0] + f[1] < 10);
/** Skor berjalan tiap frame; null = masih menunggu lemparan bonus */
export function scoresOf(rolls: number[], frames: number): (number | null)[] {
  const out: (number | null)[] = [];
  let i = 0,
    total = 0;
  for (let f = 0; f < frames && i < rolls.length; f++) {
    const strike = rolls[i] === 10,
      spare = !strike && rolls[i] + (rolls[i + 1] ?? 0) === 10;
    const need = strike || spare ? 3 : 2;
    if (f === frames - 1) {
      const rest = rolls.slice(i);
      out.push(lastDone(rest) ? total + rest.reduce((a, b) => a + b, 0) : null);
      break;
    }
    if (rolls.length < i + need) {
      out.push(null);
      break;
    }
    total += rolls.slice(i, i + need).reduce((a, b) => a + b, 0);
    out.push(total);
    i += strike ? 1 : 2;
  }
  return out;
}
/** Poin yang sudah pasti, ditambah pin lemparan yang bonusnya belum lengkap */
export function totalOf(rolls: number[], frames: number) {
  let i = 0,
    total = 0;
  for (let f = 0; f < frames && i < rolls.length; f++) {
    if (f === frames - 1)
      return total + rolls.slice(i).reduce((a, b) => a + b, 0);
    const strike = rolls[i] === 10,
      spare = !strike && rolls[i] + (rolls[i + 1] ?? 0) === 10;
    total += rolls
      .slice(i, i + (strike || spare ? 3 : 2))
      .reduce((a, b) => a + b, 0);
    i += strike ? 1 : 2;
  }
  return total;
}
