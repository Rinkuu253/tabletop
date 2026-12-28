// Meja billiard: kontrak yang sama untuk versi 3D (pool3d.ts) dan cadangan datar.
import { cueOf } from "./kosmetikgame";
import { MAGIC } from "../../server/src/pool-modes";
import type { Magic, MagicId } from "../../server/src/protocol";
import {
  BALLS,
  CORNER,
  isOut,
  isSide,
  KITCHEN,
  LONG,
  POCKETS,
  R,
  SIDE,
  WIDE,
  type Balls,
  type Sight,
  type Spin,
} from "../../server/src/table8";

export interface PoolScene {
  balls: Balls;
  /** Bola yang sedang jatuh ke lubang; u 0-1 */
  falling: { ball: number; pocket: number; u: number; x: number; y: number }[];
  /** Bola kacau yang masih berefek, diberi lencana */
  magic: Magic;
  /** Bom sedang meledak; u 0-1 */
  boom: { x: number; y: number; u: number } | null;
  /** Bola hantu sedang menghilang atau muncul; k = besarnya, 0-1 */
  haunt: { ball: number; k: number } | null;
  /** Bola yang boleh disentuh duluan, diberi lingkaran saat giliranmu */
  targets: number[];
  /** Bola putih sedang dipegang: daerah yang boleh dipakai */
  hand: "dapur" | "bebas" | null;
  /** back = jarak ujung stik dari bola putih; look kosong saat lawan menyodok */
  cue: {
    x: number;
    y: number;
    dx: number;
    dy: number;
    back: number;
    spin: Spin;
    look: Sight | null;
    wrong: boolean;
    skin?: string;
  } | null;
}
export interface PoolStage {
  draw(s: PoolScene): void;
  /** Titik meja yang ditunjuk di layar */
  ground(clientX: number, clientY: number): [number, number] | null;
  resize(width: number, height: number, portrait: boolean): void;
  dispose(): void;
}
export const INK = [
  "#f6f1e3",
  "#f2b51d",
  "#1f56b8",
  "#d6281f",
  "#5b2f8c",
  "#e8711a",
  "#17734a",
  "#7c1c25",
  "#15171c",
];
export const inkOf = (i: number) => INK[i > 8 ? i - 8 : i];
/** Lambang bola kacau di kotak 24x24, dipakai di meja 3D, meja datar, dan daftarnya */
export const ICON: Record<MagicId, string> = {
  bom: "M3 15a7 7 0 1 0 14 0a7 7 0 1 0-14 0zM13.500 7.500l3 3 2.200-2.200-3-3zM19 6l.500-4.500 1.700 3.300 2.300-.3-1.700 2.200 1.200 2.300-2.600-.6z",
  berat:
    "M8.500 7a3.500 3.500 0 1 1 7 0H18l3.500 14.500h-19L6 7zM10.500 7h3a1.500 1.500 0 0 0-3 0z",
  licin:
    "M12 .5l3 5.500-3 4.500L9 6zM12 23.500l3-5.500-3-4.500L9 18zM.5 12L6 9l4.500 3L6 15zM23.500 12L18 9l-4.500 3 4.500 3z",
  karet: "M1.500 3h5L12 14.500 17.500 3h5L14.500 21h-5z",
  hantu:
    "M4 22V10.500a8 8 0 0 1 16 0V22l-3-2.500-2.500 2.500L12 19.500 9.500 22 7 19.500zM7.300 10a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0zM13.100 10a1.800 1.800 0 1 0 3.600 0a1.800 1.800 0 1 0-3.600 0z",
  emas: "M12 1.500l3.100 6.600 7.200.9-5.300 5 1.400 7.200L12 17.700l-6.400 3.500L7 14 1.700 9l7.200-.9z",
};
/** Lencana di pojok kanan atas bola menurut layar: jaraknya dari tengah bola dan jari-jarinya */
export const BADGE = { off: R * 0.92, r: R * 0.72 };
/** Bibir bantalan sebagai segi banyak, sudutnya miring ke arah lubang */
export const CUSHIONS: [number, number][][] = (() => {
  const T = 5,
    top = (
      x0: number,
      x1: number,
      a: number,
      b: number,
    ): [number, number][] => [
      [x0, 0],
      [x1, 0],
      [x1 + b, -T],
      [x0 - a, -T],
    ];
  const up = [
    top(CORNER, LONG / 2 - SIDE, 5, 1.6),
    top(LONG / 2 + SIDE, LONG - CORNER, 1.6, 5),
  ];
  const left: [number, number][] = [
    [0, CORNER],
    [0, WIDE - CORNER],
    [-T, WIDE - CORNER + 5],
    [-T, CORNER - 5],
  ];
  return [
    ...up,
    ...up.map((p) => p.map(([x, y]): [number, number] => [x, WIDE - y])),
    left,
    left.map(([x, y]): [number, number] => [LONG - x, y]),
  ];
})();
export const FRAME = 13;
/** Lubang seperti yang terlihat: titik tengahnya sedikit lebih ke luar dari titik jatuhnya */
export const HOLES = POCKETS.map((h) => ({
  x: h.x + Math.sign(h.x - LONG / 2),
  y: h.y + Math.sign(h.y - WIDE / 2) * 1.1,
  r: isSide(h) ? 4.2 : 4.9,
}));

/** Cadangan tanpa WebGL */
export function flatPool(canvas: HTMLCanvasElement): PoolStage {
  const g = canvas.getContext("2d")!;
  let m = new DOMMatrix(),
    last: PoolScene | null = null,
    turned = false;
  const self: PoolStage = {
    resize(width, height, portrait) {
      const d = Math.min(devicePixelRatio, 2),
        a = LONG + FRAME * 2 + 2,
        b = WIDE + FRAME * 2 + 2;
      turned = portrait;
      canvas.width = width * d;
      canvas.height = height * d;
      const s = Math.min(
        canvas.width / (portrait ? b : a),
        canvas.height / (portrait ? a : b),
      );
      m = new DOMMatrix()
        .translate(canvas.width / 2, canvas.height / 2)
        .scale(s)
        .rotate(portrait ? -90 : 0)
        .translate(-LONG / 2, -WIDE / 2);
      if (last) self.draw(last);
    },
    ground(x, y) {
      const r = canvas.getBoundingClientRect(),
        p = new DOMPoint(
          ((x - r.left) * canvas.width) / r.width,
          ((y - r.top) * canvas.height) / r.height,
        ).matrixTransform(m.inverse());
      return [p.x, p.y];
    },
    draw(s) {
      last = s;
      g.setTransform();
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(m);
      const disc = (x: number, y: number, r: number, fill: string) => {
        g.fillStyle = fill;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      };
      g.fillStyle = "#6b3f1d";
      g.beginPath();
      g.roundRect(-FRAME, -FRAME, LONG + FRAME * 2, WIDE + FRAME * 2, 8);
      g.fill();
      g.fillStyle = "#1b7a5a";
      g.fillRect(-5, -5, LONG + 10, WIDE + 10);
      if (s.hand === "dapur") {
        g.fillStyle = "rgb(255 255 255 / .12)";
        g.fillRect(0, 0, KITCHEN, WIDE);
      }
      g.fillStyle = "#14604a";
      for (const c of CUSHIONS) {
        g.beginPath();
        c.forEach(([x, y]) => g.lineTo(x, y));
        g.fill();
      }
      for (const h of HOLES) {
        disc(h.x, h.y, h.r + 0.9, "#c99a3f");
        disc(h.x, h.y, h.r, "#0b0d10");
      }
      const line = (
        x0: number,
        y0: number,
        x1: number,
        y1: number,
        w: number,
        color: string,
      ) => {
        g.strokeStyle = color;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
      };
      if (s.cue?.look) {
        const { x, y, look: l, wrong } = s.cue,
          c = wrong ? "#ff6b52" : "#fff";
        line(x, y, l.x, l.y, 0.6, c);
        g.strokeStyle = c;
        g.beginPath();
        g.arc(l.x, l.y, R, 0, 7);
        g.stroke();
        line(l.x, l.y, l.x + l.cx * 12, l.y + l.cy * 12, 0.5, c);
        if (l.ball !== null) {
          const b = l.ball * 2;
          line(
            s.balls[b],
            s.balls[b + 1],
            s.balls[b] + l.ox * 20,
            s.balls[b + 1] + l.oy * 20,
            0.8,
            "#ffd75e",
          );
        }
      }
      for (let i = 0; i < BALLS; i++) {
        if (isOut(s.balls, i)) continue;
        const x = s.balls[i * 2],
          y = s.balls[i * 2 + 1],
          kind = s.magic[i],
          size = s.haunt?.ball === i ? s.haunt.k : 1;
        g.save();
        g.translate(x, y);
        g.scale(size, size);
        g.translate(-x, -y);
        if (kind) disc(x, y, R + 0.7, MAGIC[kind].color);
        if (s.targets.includes(i))
          disc(x, y, R + 0.9, "rgb(255 255 255 / .75)");
        disc(x, y, R, i > 8 ? "#f6f1e3" : inkOf(i));
        if (i > 8) {
          g.save();
          g.beginPath();
          g.arc(x, y, R, 0, 7);
          g.clip();
          g.fillStyle = inkOf(i);
          g.fillRect(x - R, y - R * 0.6, R * 2, R * 1.2);
          g.restore();
        }
        if (i) {
          disc(x, y, R * 0.52, "#fff");
          g.save();
          g.translate(x, y);
          if (turned) g.rotate(Math.PI / 2);
          g.fillStyle = "#111";
          g.font = "800 2.2px system-ui";
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(String(i), 0, 0.1);
          g.restore();
        }
        if (kind) {
          g.save();
          g.translate(x, y);
          if (turned) g.rotate(Math.PI / 2);
          g.translate(BADGE.off, -BADGE.off);
          disc(0, 0, BADGE.r + 0.25, "#fff");
          disc(0, 0, BADGE.r, MAGIC[kind].color);
          g.scale(BADGE.r / 16, BADGE.r / 16);
          g.translate(-12, -12);
          g.fillStyle = "#15171c";
          g.fill(new Path2D(ICON[kind]), "evenodd");
          g.restore();
        }
        g.restore();
      }
      if (s.boom) {
        const { x, y, u } = s.boom;
        g.globalAlpha = 1 - u;
        disc(x, y, 6 + u * 34, "#ff8a3c");
        disc(x, y, 4 + u * 20, "#ffe08a");
        g.globalAlpha = 1;
      }
      if (s.cue) {
        const { dx, dy, back, spin } = s.cue,
          x = s.cue.x - dy * spin[0] * R * 0.6,
          y = s.cue.y + dx * spin[0] * R * 0.6;
        line(
          x - dx * back,
          y - dy * back,
          x - dx * (back + 90),
          y - dy * (back + 90),
          1.8,
          cueOf(s.cue.skin).colors[2],
        );
      }
    },
    dispose() {},
  };
  return self;
}
