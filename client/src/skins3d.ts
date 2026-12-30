// Kosmetik di papan 3D: rumah Tuan Tanah, pion, dan dadu. Kuncinya nama item tanpa jenisnya ("rumah-joglo" jadi "joglo").
import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvasTexture, paper } from "./kit3d";
import { PAWNS, uri } from "./kosmetikart";

export type Own = <T extends { dispose(): void }>(x: T) => T;
const TAU = Math.PI * 2;

// ---------- pion: gambarnya berdiri menghadap kamera, di atas alas berwarna pemiliknya ----------
/** `ready` dipanggil setelah gambarnya selesai dimuat, supaya panggungnya digambar ulang */
export function pawnPic(own: Own, key: string, ready: () => void) {
  const [c, g] = paper(256, 256),
    map = own(canvasTexture(c)),
    img = new Image();
  img.onload = () => {
    g.drawImage(img, 0, 0, 256, 256);
    map.needsUpdate = true;
    ready();
  };
  img.src = uri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">${PAWNS[key]}</svg>`,
  );
  const material = own(new SpriteMaterial({ map, alphaTest: 0.05 }));
  return () => {
    const s = new Sprite(material);
    s.center.set(0.5, 0.1);
    s.scale.setScalar(1.5);
    s.position.y = 0.14;
    return s;
  };
}

// ---------- rumah ----------
/** Mengumpulkan potongan jadi dua bentuk: dinding berwarna sendiri, dan atap yang memakai warna pemiliknya */
function builder() {
  const wall: BufferGeometry[] = [],
    roof: BufferGeometry[] = [];
  const put = (
    g: BufferGeometry,
    color: string | null,
    x: number,
    y: number,
    z: number,
  ) => {
    const part = g.index ? g.toNonIndexed() : g;
    part.deleteAttribute("uv");
    part.translate(x, y, z);
    // Atap tetap diberi warna putih (dan sedikit gelap kalau diminta), lalu dikalikan warna pemilik
    const { r, g: gg, b } = new Color(color ?? "#ffffff"),
      n = part.getAttribute("position").count;
    part.setAttribute(
      "color",
      new Float32BufferAttribute(
        Array.from({ length: n }, () => [r, gg, b]).flat(),
        3,
      ),
    );
    (color === null ? roof : wall).push(part);
  };
  return {
    box: (
      color: string | null,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      tilt = 0,
    ) => put(new BoxGeometry(w, h, d).rotateZ(tilt), color, x, y, z),
    /** Atap limas; `top` = lebar puncaknya */
    hip: (
      color: string | null,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z = 0,
      top = 0,
    ) =>
      put(
        new CylinderGeometry(top * Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1)
          .rotateY(Math.PI / 4)
          .scale(w, h, d),
        color,
        x,
        y,
        z,
      ),
    cone: (
      color: string | null,
      r: number,
      h: number,
      x: number,
      y: number,
      z = 0,
    ) => put(new ConeGeometry(r, h, 14), color, x, y, z),
    tube: (
      color: string | null,
      r: number,
      h: number,
      x: number,
      y: number,
      z = 0,
    ) => put(new CylinderGeometry(r, r, h, 14), color, x, y, z),
    ball: (color: string | null, r: number, x: number, y: number, z = 0) =>
      put(new SphereGeometry(r, 12, 9), color, x, y, z),
    done: () => ({ wall: mergeGeometries(wall), roof: mergeGeometries(roof) }),
  };
}
type Build = ReturnType<typeof builder>;
/** Satu rumah: lebar sekitar 0,56, tinggi sekitar 1, sisi depannya menghadap z positif */
const HOMES: Record<string, (b: Build) => void> = {
  bata: (b) => {
    b.box("#c4583a", 0.48, 0.4, 0.42, 0, 0.2, 0);
    for (let i = 0; i < 4; i++)
      b.box("#efc3a4", 0.485, 0.012, 0.425, 0, 0.08 + i * 0.09, 0);
    b.box("#5b2f17", 0.12, 0.22, 0.02, 0.08, 0.11, 0.215);
    b.box("#bfe6f7", 0.13, 0.12, 0.02, -0.12, 0.23, 0.215);
    b.box("#8c3a24", 0.09, 0.34, 0.09, 0.15, 0.66, -0.06);
    b.hip(null, 0.58, 0.42, 0.54, 0, 0.61);
  },
  kayu: (b) => {
    for (let i = 0; i < 5; i++)
      b.box(
        i % 2 ? "#a06a35" : "#bd8347",
        0.48,
        0.08,
        0.42,
        0,
        0.04 + i * 0.08,
        0,
      );
    for (const x of [-0.23, 0.23])
      for (const z of [-0.2, 0.2]) b.tube("#7d4e22", 0.035, 0.42, x, 0.21, z);
    b.box("#53290f", 0.13, 0.24, 0.02, 0, 0.12, 0.22);
    b.box("#ffe7a3", 0.09, 0.09, 0.02, -0.15, 0.24, 0.22);
    b.box("#ffe7a3", 0.09, 0.09, 0.02, 0.15, 0.24, 0.22);
    b.box(null, 0.4, 0.05, 0.58, -0.14, 0.55, 0, 0.75);
    b.box(null, 0.4, 0.05, 0.58, 0.14, 0.55, 0, -0.75);
    b.hip("#bd8347", 0.42, 0.27, 0.38, 0, 0.53);
  },
  tenda: (b) => {
    b.hip(null, 0.6, 0.78, 0.56, 0, 0.39);
    b.hip("#fff1d6", 0.2, 0.7, 0.565, 0, 0.352);
    b.hip("#4a240a", 0.13, 0.42, 0.575, 0, 0.212);
    b.tube("#6b3f1d", 0.015, 0.24, 0, 0.84);
    b.box("#fff1d6", 0.13, 0.08, 0.015, 0.075, 0.92, 0);
  },
  joglo: (b) => {
    b.box("#d8c7a4", 0.58, 0.05, 0.5, 0, 0.025, 0);
    b.box("#a8672e", 0.38, 0.28, 0.32, 0, 0.19, 0);
    b.box("#53290f", 0.13, 0.22, 0.02, 0, 0.16, 0.165);
    for (const x of [-0.25, 0.25])
      for (const z of [-0.2, 0.2]) b.tube("#6f3d17", 0.022, 0.3, x, 0.2, z);
    b.hip(null, 0.64, 0.17, 0.58, 0, 0.42, 0, 0.55);
    b.hip(null, 0.33, 0.28, 0.3, 0, 0.64, 0, 0.45);
    b.box("#f0b429", 0.2, 0.04, 0.05, 0, 0.8, 0);
    b.box("#f0b429", 0.355, 0.03, 0.325, 0, 0.51, 0);
  },
  "kos-kosan": (b) => {
    b.box("#8fd0c4", 0.52, 0.66, 0.36, 0, 0.33, 0);
    b.box("#e8f5f1", 0.56, 0.04, 0.46, 0, 0.35, 0.03);
    b.box(null, 0.58, 0.07, 0.48, 0, 0.695, 0.02);
    ["#d9381e", "#f2b01e", "#2b5c9e", "#8a4bb0"].forEach((c, i) => {
      const x = -0.19 + i * 0.127;
      b.box(c, 0.075, 0.2, 0.02, x, 0.47, 0.185);
      b.box(
        ["#2b8449", "#d9381e", "#f2b01e", "#2b5c9e"][i],
        0.075,
        0.2,
        0.02,
        x,
        0.11,
        0.185,
      );
    });
    b.box("#3c7f78", 0.54, 0.02, 0.02, 0, 0.45, 0.25);
    b.tube("#f28c28", 0.08, 0.15, 0.16, 0.8, -0.05);
  },
  "rumah-gadang": (b) => {
    for (const x of [-0.2, -0.07, 0.07, 0.2])
      for (const z of [-0.12, 0.12])
        b.box("#4b1c0b", 0.03, 0.12, 0.03, x, 0.06, z);
    b.box("#9c3d1c", 0.5, 0.24, 0.34, 0, 0.24, 0);
    b.box("#f0b429", 0.505, 0.03, 0.345, 0, 0.33, 0);
    for (const x of [-0.17, 0, 0.17])
      b.box("#ffe7a3", 0.08, 0.09, 0.02, x, 0.23, 0.175);
    // Gonjong: potongan atap yang makin ke ujung makin naik
    for (let i = -4; i <= 4; i++) {
      const u = i / 4;
      b.box(
        null,
        0.088,
        0.24 + 0.08 * u * u,
        0.4 - Math.abs(u) * 0.2,
        i * 0.075,
        0.46 + 0.24 * u * u,
        0,
        u * 0.75,
      );
    }
    for (const s of [-1, 1]) b.cone("#f0b429", 0.026, 0.2, s * 0.32, 0.94);
  },
  "rumah-permen": (b) => {
    b.box("#d08d58", 0.46, 0.38, 0.4, 0, 0.19, 0);
    b.box("#ffffff", 0.52, 0.05, 0.46, 0, 0.4, 0);
    b.hip(null, 0.54, 0.42, 0.5, 0, 0.62);
    b.box("#7b3f1d", 0.12, 0.22, 0.02, 0, 0.11, 0.205);
    for (const x of [-0.15, 0.15]) b.ball("#ff5d8f", 0.045, x, 0.23, 0.2);
    [
      ["#fff06b", 0, 0.66, 0.15],
      ["#7fe3ff", -0.1, 0.53, 0.2],
      ["#9dff9a", 0.1, 0.53, 0.2],
      ["#ffffff", 0, 0.85, 0],
    ].forEach(([c, x, y, z]) =>
      b.ball(c as string, 0.035, x as number, y as number, z as number),
    );
    for (let i = 0; i < 5; i++)
      b.tube(
        i % 2 ? "#ffffff" : "#e8304f",
        0.028,
        0.08,
        -0.28,
        0.04 + i * 0.08,
        0.2,
      );
    b.tube("#ffffff", 0.014, 0.3, 0.29, 0.15, 0.18);
    b.ball("#7fe3ff", 0.075, 0.29, 0.35, 0.18);
  },
  "istana-awan": (b) => {
    b.box("#eef2ff", 0.32, 0.4, 0.28, 0, 0.34, 0);
    b.tube("#ffffff", 0.1, 0.62, 0, 0.45, 0);
    for (const x of [-0.2, 0.2]) {
      b.tube("#f6f8ff", 0.075, 0.52, x, 0.38, 0.02);
      b.cone(null, 0.105, 0.26, x, 0.77, 0.02);
      b.box("#6c7fd8", 0.035, 0.08, 0.02, x, 0.48, 0.095);
    }
    b.cone(null, 0.135, 0.32, 0, 0.92);
    b.ball("#f0b429", 0.035, 0, 1.09);
    b.box("#6c7fd8", 0.1, 0.17, 0.02, 0, 0.26, 0.145);
    [
      [-0.24, 0.08, 0.13],
      [-0.09, 0.07, 0.17],
      [0.08, 0.08, 0.17],
      [0.24, 0.08, 0.13],
      [-0.2, 0.08, -0.12],
      [0.18, 0.08, -0.12],
      [0, 0.09, 0],
    ].forEach(([x, y, z]) => b.ball("#ffffff", 0.12, x, y, z));
  },
};
export const hasHome = (key: string) => Object.hasOwn(HOMES, key);
export function homeShape(own: Own, key: string) {
  const b = builder();
  HOMES[key](b);
  const { wall, roof } = b.done();
  return { wall: own(wall), roof: own(roof) };
}

// ---------- dadu ----------
export interface DieLook {
  face: string;
  pip: string;
  one?: string;
  rough: number;
  metal?: number;
  glow?: boolean;
  art?: (g: CanvasRenderingContext2D, n: number) => void;
}
const strokes =
  (
    color: string,
    width: number,
    draw: (g: CanvasRenderingContext2D, n: number) => void,
  ) =>
  (g: CanvasRenderingContext2D, n: number) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    draw(g, n);
    g.stroke();
  };
export const DIE_LOOK: Record<string, DieLook> = {
  kayu: {
    face: "#cf9853",
    pip: "#4a2a0f",
    rough: 0.7,
    art: strokes("rgb(125 78 34 / .5)", 3, (g, n) => {
      for (let i = 0; i < 7; i++) {
        const y = 8 + i * 19 + (n % 3) * 4;
        g.moveTo(0, y);
        g.bezierCurveTo(40, y - 7, 85, y + 8, 128, y - 2);
      }
    }),
  },
  marmer: {
    face: "#f4f5f8",
    pip: "#27304a",
    rough: 0.12,
    art: strokes("rgb(120 134 160 / .6)", 2.5, (g, n) => {
      for (let i = 0; i < 3; i++) {
        const y = 20 + i * 42 + n * 3;
        g.moveTo(0, y);
        g.bezierCurveTo(30, y + 30, 60, y - 34, 128, y + 14);
      }
    }),
  },
  semangka: {
    face: "#e8425a",
    pip: "#241016",
    rough: 0.4,
    art: (g) => {
      g.lineWidth = 14;
      g.strokeStyle = "#2f8a35";
      g.strokeRect(3, 3, 122, 122);
      g.lineWidth = 6;
      g.strokeStyle = "#f3f7dc";
      g.strokeRect(13, 13, 102, 102);
    },
  },
  "es-batu": {
    face: "#b5e8f8",
    pip: "#145d82",
    rough: 0.05,
    metal: 0.1,
    art: (g, n) => {
      g.fillStyle = "rgb(255 255 255 / .55)";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(60 + n * 6, 0);
      g.lineTo(0, 70 + n * 5);
      g.fill();
      g.strokeStyle = "#fff";
      g.lineWidth = 5;
      g.strokeRect(5, 5, 118, 118);
    },
  },
  neon: {
    face: "#160c38",
    pip: "#3ff0ff",
    rough: 0.4,
    glow: true,
    art: (g) => {
      g.strokeStyle = "rgb(255 63 180 / .4)";
      g.lineWidth = 16;
      g.strokeRect(8, 8, 112, 112);
      g.strokeStyle = "#ff7fd0";
      g.lineWidth = 5;
      g.strokeRect(8, 8, 112, 112);
    },
  },
  "kristal-petir": {
    face: "#7c4fe0",
    pip: "#ffffff",
    one: "#fff36b",
    rough: 0.08,
    metal: 0.2,
    art: (g, n) => {
      g.fillStyle = "rgb(255 255 255 / .28)";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(128, 0);
      g.lineTo(30 + n * 9, 74);
      g.fill();
      g.strokeStyle = "rgb(255 243 107 / .9)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(96, 0);
      g.lineTo(74, 34);
      g.lineTo(92, 42);
      g.lineTo(62, 82);
      g.lineTo(78, 90);
      g.lineTo(50, 128);
      g.stroke();
    },
  },
};
const pips = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
export function dieFace(own: Own, n: number, look: DieLook | null) {
  const [c, d] = paper(128, 128);
  d.fillStyle = look?.face ?? "#fffdf7";
  d.fillRect(0, 0, 128, 128);
  look?.art?.(d, n);
  for (const i of pips[n]) {
    const x = 32 + (i % 3) * 32,
      y = 32 + Math.floor(i / 3) * 32,
      r = n === 1 ? 17 : 11.5;
    // Lingkaran polos di bawah titiknya, supaya angkanya tetap terbaca di atas corak
    if (look) {
      d.fillStyle = look.face;
      d.beginPath();
      d.arc(x, y, r + 4, 0, TAU);
      d.fill();
    }
    d.fillStyle = look
      ? (n === 1 && look.one) || look.pip
      : n === 1
        ? "#d9381e"
        : "#10141c";
    d.beginPath();
    d.arc(x, y, r, 0, TAU);
    d.fill();
  }
  return own(canvasTexture(c));
}
