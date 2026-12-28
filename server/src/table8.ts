// Fisika meja billiard. Dipakai server (yang menentukan) dan client (yang memutar gerakannya).
// Hanya + - * / dan sqrt: hasilnya dijamin sama persis di semua browser. Jangan pakai sin, cos, atau hypot di simulate().
import type { Magic } from "./protocol.js";

export const LONG = 200,
  WIDE = 100,
  R = 2.7;
export const MAX_POWER = 430,
  MIN_POWER = 14;
/** Bola 0 = putih, 1-7 polos, 8 hitam, 9-15 belang */
export const BALLS = 16;
/** Garis dapur: break dilakukan dari sebelah kiri garis ini */
export const KITCHEN = 50;
/** Jarak mulut lubang pojok dan setengah mulut lubang samping di sepanjang bantalan */
export const CORNER = 6.9,
  SIDE = 5.2;
/** Titik tengah lubang dan jarak bola dianggap masuk */
export const POCKETS: { x: number; y: number; r: number }[] = [
  { x: -0.9, y: -0.9, r: 5.2 },
  { x: LONG / 2, y: -2.3, r: 4.2 },
  { x: LONG + 0.9, y: -0.9, r: 5.2 },
  { x: -0.9, y: WIDE + 0.9, r: 5.2 },
  { x: LONG / 2, y: WIDE + 2.3, r: 4.2 },
  { x: LONG + 0.9, y: WIDE + 0.9, r: 5.2 },
];
export const isSide = (h: { x: number }) => h.x === LONG / 2;
/**
 * Titik sodok di bola putih, dilihat dari belakang stik: x -1 kiri sampai 1 kanan, y -1 bawah sampai 1 atas; [0, 0] = tengah.
 * Atas membuat bola putih terus maju setelah kena, bawah menariknya mundur, samping membelokkannya saat kena bantalan.
 */
export type Spin = [number, number];
/** Titik sodok tidak boleh keluar dari lingkaran bola */
export const clipSpin = (x: number, y: number): Spin => {
  const d = Math.sqrt(x * x + y * y);
  return d > 1 ? [x / d, y / d] : [x, y];
};
/** Putaran maju atau mundur sebagai bagian dari kecepatan sodokan; seberapa cepat kain mengubahnya jadi gerak; sisa putaran yang hilang per gerak yang didapat */
const ROLL = 0.55,
  GRIP = 110,
  SHED = 1.6;
/** Putaran samping sebagai bagian dari kecepatan sodokan, dan bagian yang jadi belokan di bantalan */
const TWIST = 0.6,
  KICK = 0.4;
/** Bola kacau: berat bola besi, gesekan bola es, dan ledakan bom (sekeras apa benturannya, sejauh apa, sekuat apa) */
const HEAVY = 3,
  SLICK = 0.55,
  FUSE = 45,
  BLAST = 42,
  BOOM = 210;
/** Ujung bantalan di mulut lubang */
const POSTS: [number, number][] = [
  [CORNER, 0],
  [0, CORNER],
  [LONG - CORNER, 0],
  [LONG, CORNER],
  [CORNER, WIDE],
  [0, WIDE - CORNER],
  [LONG - CORNER, WIDE],
  [LONG, WIDE - CORNER],
  [LONG / 2 - SIDE, 0],
  [LONG / 2 + SIDE, 0],
  [LONG / 2 - SIDE, WIDE],
  [LONG / 2 + SIDE, WIDE],
];
/** [x0, y0, x1, y1, ...]; bola yang sudah masuk ada di OUT */
export type Balls = number[];
export const OUT = -99;
export const isOut = (b: Balls, i: number) => b[i * 2] === OUT;
export const groupOf = (i: number): 0 | 1 | null =>
  i >= 1 && i <= 7 ? 0 : i >= 9 ? 1 : null;

/** Bola kosong di titik itu? `skip` = bola yang sedang dipindah */
export const free = (b: Balls, x: number, y: number, skip = 0) => {
  if (!(x >= R && x <= LONG - R && y >= R && y <= WIDE - R)) return false;
  for (let i = 0; i < BALLS; i++) {
    if (i === skip || isOut(b, i)) continue;
    const dx = b[i * 2] - x,
      dy = b[i * 2 + 1] - y;
    if (dx * dx + dy * dy < 4 * R * R) return false;
  }
  return true;
};

export interface Pot {
  ball: number;
  pocket: number;
  /** Nomor frame saat masuk */ at: number;
}
/** Benturan untuk bunyi: bola dengan bola atau dengan bantalan, sekeras apa, dan di frame berapa (pecahan) */
export interface Knock {
  rail: boolean;
  speed: number;
  at: number;
}
export interface Roll {
  balls: Balls;
  /** Posisi tiap 1/60 detik */
  frames: Balls[];
  pots: Pot[];
  /** Hanya diisi kalau direkam */
  knocks: Knock[];
  /** Bom yang meledak, dan di frame berapa */
  booms: { ball: number; x: number; y: number; at: number }[];
  /** Bola pertama yang disentuh bola putih */
  first: number | null;
  ms: number;
}
const DT = 1 / 240;

export function simulate(
  from: Balls,
  vx: number,
  vy: number,
  record = true,
  spin: Spin = [0, 0],
  magic: Magic = {},
): Roll {
  const booms: Roll["booms"] = [],
    heavy = (i: number) => (magic[i] === "berat" ? HEAVY : 1);
  const p = [...from],
    v = new Array<number>(BALLS * 2).fill(0),
    pots: Pot[] = [];
  v[0] = vx;
  v[1] = vy;
  const frames: Balls[] = record ? [[...p]] : [];
  let first: number | null = null,
    step = 0;
  const knocks: Knock[] = [];
  const knock = (rail: boolean, speed: number) => {
    if (record) knocks.push({ rail, speed, at: step / 4 });
  };
  const live: number[] = [];
  // Hanya bola putih yang berputar: ux, uy = kelebihan putaran maju atau mundur, twist = putaran samping
  const s0 = Math.sqrt(vx * vx + vy * vy);
  let ux = vx * ROLL * spin[1],
    uy = vy * ROLL * spin[1],
    twist = s0 * TWIST * spin[0];
  /** Bola putih kena bantalan dengan garis tegak lurus (nx, ny) ke arah meja */
  const cushion = (nx: number, ny: number) => {
    v[0] += twist * KICK * ny;
    v[1] -= twist * KICK * nx;
    twist *= 0.5;
    const un = ux * nx + uy * ny;
    if (un < 0) {
      ux -= un * nx * 0.6;
      uy -= un * ny * 0.6;
    }
  };
  for (let i = 0; i < BALLS; i++) if (!isOut(p, i)) live.push(i);

  for (; step < 240 * 14; step++) {
    let moving = false;
    const u = Math.sqrt(ux * ux + uy * uy);
    if (u > 0 && live[0] === 0) {
      const gain = Math.min(u / SHED, GRIP * DT);
      v[0] += (ux / u) * gain;
      v[1] += (uy / u) * gain;
      const rest = u - gain * SHED;
      if (rest < 0.5) ux = uy = 0;
      else {
        ux *= rest / u;
        uy *= rest / u;
        moving = true;
      }
    }
    for (const i of live) {
      const a = i * 2,
        s2 = v[a] * v[a] + v[a + 1] * v[a + 1];
      if (s2 === 0) continue;
      const s = Math.sqrt(s2),
        n = s - (16 + s * 0.42) * DT * (magic[i] === "licin" ? SLICK : 1);
      if (n <= 0.6) {
        if (i === 0 && (ux !== 0 || uy !== 0)) continue;
        v[a] = v[a + 1] = 0;
        continue;
      }
      moving = true;
      v[a] *= n / s;
      v[a + 1] *= n / s;
      p[a] += v[a] * DT;
      p[a + 1] += v[a + 1] * DT;
    }
    for (let m = 0; m < live.length; m++)
      for (let q = m + 1; q < live.length; q++) {
        const i = live[m],
          j = live[q],
          a = i * 2,
          b = j * 2;
        const dx = p[b] - p[a];
        if (dx > 2 * R || dx < -2 * R) continue;
        const dy = p[b + 1] - p[a + 1],
          d2 = dx * dx + dy * dy;
        if (d2 >= 4 * R * R || d2 === 0) continue;
        const d = Math.sqrt(d2),
          nx = dx / d,
          ny = dy / d,
          push = (2 * R - d) / 2;
        p[a] -= nx * push;
        p[a + 1] -= ny * push;
        p[b] += nx * push;
        p[b + 1] += ny * push;
        if (i === 0 && first === null) first = j;
        const vn = (v[b] - v[a]) * nx + (v[b + 1] - v[a + 1]) * ny;
        if (vn >= 0) continue;
        knock(false, -vn);
        const k = -0.965 * vn; // massa sama, pantulan 0,93
        const wi = heavy(i),
          wj = heavy(j),
          ki = wi === wj ? k : (2 * k * wj) / (wi + wj),
          kj = wi === wj ? k : (2 * k * wi) / (wi + wj);
        v[a] -= ki * nx;
        v[a + 1] -= ki * ny;
        v[b] += kj * nx;
        v[b + 1] += kj * ny;
        moving = true;
        for (const c of [i, j]) {
          if (
            magic[c] !== "bom" ||
            -vn < FUSE ||
            booms.some((x) => x.ball === c)
          )
            continue;
          const x = p[c * 2],
            y = p[c * 2 + 1];
          booms.push({ ball: c, x, y, at: step / 4 });
          for (const o of live) {
            const ex = p[o * 2] - x,
              ey = p[o * 2 + 1] - y,
              far = Math.sqrt(ex * ex + ey * ey);
            if (o === c || far >= BLAST || far === 0) continue;
            const push = (BOOM * (1 - far / BLAST)) / heavy(o);
            v[o * 2] += (ex / far) * push;
            v[o * 2 + 1] += (ey / far) * push;
          }
        }
      }
    for (let m = live.length - 1; m >= 0; m--) {
      const i = live[m],
        a = i * 2,
        x = p[a],
        y = p[a + 1];
      if (x > 2 * R && x < LONG - 2 * R && y > 2 * R && y < WIDE - 2 * R)
        continue;
      let hole = POCKETS.findIndex(
        (h) => (x - h.x) * (x - h.x) + (y - h.y) * (y - h.y) < h.r * h.r,
      );
      // Lolos melewati bibir lubang tanpa sempat tercatat
      if (hole < 0 && (x < -1 || x > LONG + 1 || y < -1 || y > WIDE + 1))
        hole =
          (y > WIDE / 2 ? 3 : 0) + (x < LONG / 4 ? 0 : x > LONG * 0.75 ? 2 : 1);
      if (hole >= 0) {
        pots.push({ ball: i, pocket: hole, at: Math.floor(step / 4) });
        p[a] = p[a + 1] = OUT;
        v[a] = v[a + 1] = 0;
        live.splice(m, 1);
        continue;
      }
      const [back, along] = magic[i] === "karet" ? [-1, 1] : [-0.78, 0.94],
        nearX = y > CORNER && y < WIDE - CORNER,
        nearY =
          (x > CORNER && x < LONG / 2 - SIDE) ||
          (x > LONG / 2 + SIDE && x < LONG - CORNER);
      if (nearX && x < R) {
        p[a] = R;
        if (v[a] < 0) {
          knock(true, -v[a]);
          v[a] *= back;
          v[a + 1] *= along;
          if (i === 0) cushion(1, 0);
        }
      } else if (nearX && x > LONG - R) {
        p[a] = LONG - R;
        if (v[a] > 0) {
          knock(true, v[a]);
          v[a] *= back;
          v[a + 1] *= along;
          if (i === 0) cushion(-1, 0);
        }
      }
      if (nearY && y < R) {
        p[a + 1] = R;
        if (v[a + 1] < 0) {
          knock(true, -v[a + 1]);
          v[a + 1] *= back;
          v[a] *= along;
          if (i === 0) cushion(0, 1);
        }
      } else if (nearY && y > WIDE - R) {
        p[a + 1] = WIDE - R;
        if (v[a + 1] > 0) {
          knock(true, v[a + 1]);
          v[a + 1] *= back;
          v[a] *= along;
          if (i === 0) cushion(0, -1);
        }
      }
      for (const [qx, qy] of POSTS) {
        const dx = p[a] - qx,
          dy = p[a + 1] - qy,
          d2 = dx * dx + dy * dy;
        if (d2 >= R * R || d2 === 0) continue;
        const d = Math.sqrt(d2),
          nx = dx / d,
          ny = dy / d,
          vn = v[a] * nx + v[a + 1] * ny;
        p[a] = qx + nx * R;
        p[a + 1] = qy + ny * R;
        if (vn < 0) {
          knock(true, -vn);
          v[a] -= 1.6 * vn * nx;
          v[a + 1] -= 1.6 * vn * ny;
        }
      }
    }
    if (record && step % 4 === 3) frames.push([...p]);
    if (!moving) break;
  }
  if (record) frames.push([...p]);
  return {
    balls: p.map((x) => Math.round(x * 1000) / 1000),
    frames,
    pots,
    knocks,
    booms,
    first,
    ms: (step * 1000) / 240,
  };
}

export interface Sight {
  /** Letak bola putih saat menyentuh sesuatu */
  x: number;
  y: number;
  ball: number | null;
  /** Arah bola sasaran dan bola putih setelah kena; semuanya 0 kalau bidikannya ke mulut lubang */
  ox: number;
  oy: number;
  cx: number;
  cy: number;
}
/** Garis bidik: apa yang pertama disentuh bola putih di arah itu (panjang 1), dan ke mana ia pergi sesudahnya dengan putaran itu */
export function sight(
  b: Balls,
  dx: number,
  dy: number,
  [side, roll]: Spin = [0, 0],
  magic: Magic = {},
): Sight {
  const x = b[0],
    y = b[1];
  let t = Infinity,
    ball: number | null = null;
  for (let i = 1; i < BALLS; i++) {
    if (isOut(b, i)) continue;
    const ex = b[i * 2] - x,
      ey = b[i * 2 + 1] - y,
      along = ex * dx + ey * dy,
      off = ex * ex + ey * ey - along * along;
    if (along <= 0 || off >= 4 * R * R) continue;
    const hit = along - Math.sqrt(4 * R * R - off);
    if (hit < t) {
      t = hit;
      ball = i;
    }
  }
  const wall = Math.min(
    dx > 0 ? (LONG - R - x) / dx : dx < 0 ? (R - x) / dx : Infinity,
    dy > 0 ? (WIDE - R - y) / dy : dy < 0 ? (R - y) / dy : Infinity,
  );
  if (wall < t) {
    t = wall;
    ball = null;
  }
  t = Math.max(0, t);
  const hx = x + dx * t,
    hy = y + dy * t;
  const push = (ROLL / SHED) * roll;
  if (ball === null) {
    const nx = hx <= R + 0.01 ? 1 : hx >= LONG - R - 0.01 ? -1 : 0,
      ny = nx ? 0 : hy <= R + 0.01 ? 1 : -1;
    const mouth = nx
      ? hy < CORNER || hy > WIDE - CORNER
      : hx < CORNER || hx > LONG - CORNER || Math.abs(hx - LONG / 2) < SIDE;
    if (mouth) return { x: hx, y: hy, ball, ox: 0, oy: 0, cx: 0, cy: 0 };
    const turn = TWIST * KICK * side;
    return {
      x: hx,
      y: hy,
      ball,
      ox: 0,
      oy: 0,
      cx: dx * (nx ? -0.78 : 0.94) + turn * ny,
      cy: dy * (nx ? 0.94 : -0.78) - turn * nx,
    };
  }
  const ox = (b[ball * 2] - hx) / (2 * R),
    oy = (b[ball * 2 + 1] - hy) / (2 * R),
    k =
      (dx * ox + dy * oy) *
      (magic[ball] === "berat" ? (2 * HEAVY) / (1 + HEAVY) : 1);
  return {
    x: hx,
    y: hy,
    ball,
    ox,
    oy,
    cx: dx - ox * k + dx * push,
    cy: dy - oy * k + dy * push,
  };
}
