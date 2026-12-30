// Papan Tuan Tanah 3D: petak bergambar, bangunan yang jatuh ke lahannya, pion berhuruf, dan dua dadu.
import {
  BoxGeometry,
  ConeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Material,
  Object3D,
  ShadowMaterial,
  Vector3,
  SphereGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  gateTo,
  LANDMARK,
  SIZE,
  type Theme,
} from "../../server/src/juragan-data";
import { CELLS, SIDE, spot } from "./juraganspot";
import type { TileMarks } from "./Khas";
import { isSpecial, SPECIAL } from "./petak";
import { canvasTexture, FONT, kit, loop, paper } from "./kit3d";
import { COLORS, die3d, textIn, troop } from "./pieces3d";
import { dungeon3d, type Act } from "./dungeon3d";
import { hasHome, homeShape } from "./skins3d";
import { MOST, PILE, piles } from "./uang";
import type { Fits } from "./useStage";

export interface JuraganScene {
  /** Papan saat ini; di papan hidup isinya berubah selama main */
  theme: Theme;
  /** Petak yang akan ditelan lava, dan yang sewanya lagi 2x */
  warn: number[];
  hot: number[];
  /** Lahan yang tertular, dan letak harta karun (-1 = tidak ada) */
  sick: number[];
  treasure: number;
  /** Tanda mekanik khas: mati, banjir, sarang, panas bumi, klinik, pemegang rekor */
  marks: TileMarks;
  own: {
    tile: number;
    level: number;
    /** Kosmetik rumah pemiliknya */ skin?: string;
    /** Tulisan sewanya */ rent: string;
    color: number;
    name: string;
  }[];
  pot: number;
  /** Dungeon: nyawa naga, dan adegan yang sedang diputar */
  boss: { hp: number; max: number } | null;
  act: Act | null;
  pawns: {
    key: string;
    color: number;
    tile: number;
    letter: string;
    lit: boolean;
    skin?: string;
  }[];
  dice: [number, number];
  rolling: boolean;
  /** Kosmetik dadu yang melempar */ dieSkin: string | null;
  /** Uang tiap pemain, mulai dari kamu lalu searah jarum jam */
  money: {
    name: string;
    cash: number;
    color: number;
    lit: boolean;
    out: boolean;
  }[];
  /** Petak yang sedang ditawarkan */
  offer: number | null;
  /** Petak yang diikuti kamera, dan lebar petak yang diinginkan di layar (0 = seluruh papan) */
  look: number;
  want: number;
  /** Kamera sedang digeser pemain: jangan dipindah sampai ia memilih tampilan lagi */
  free: boolean;
}
export interface JuraganStage extends Fits {
  draw(s: JuraganScene): void;
  /** Sentuhan terakhir itu geseran, bukan ketukan */ dragged(): boolean;
  /** Petak di titik itu */ pick(x: number, y: number): number | null;
  /** Titik layar tumpukan uang pemain ke-i di `money`, null = tengah papan; null kalau tidak sedang terlihat */ purse(
    i: number | null,
  ): { x: number; y: number } | null;
}
/** Lebar petak di layar kalau seluruh papan terlihat, dan letak tulisan tengah papan */
export interface JuraganFit {
  cell: number;
  x: number;
  y: number;
}

const FELT: Record<Theme["id"], string> = {
  normal: "#1f6b57",
  wni: "#8c3a2b",
  sawit: "#47661c",
  it: "#1f4272",
  corporate: "#4a4560",
  kos: "#7d5a1c",
  jakarta: "#3b4046",
  arcade: "#3a1d66",
  gunung: "#1d5f6e",
  dungeon: "#2b2b38",
  bajak: "#155e75",
  zombie: "#3f4a24",
  orbit: "#14163a",
};
const GROUPS = [
  "#8a5a34",
  "#2f9fb8",
  "#c2408f",
  "#e07b1a",
  "#d9381e",
  "#d9a514",
  "#2b8449",
  "#2f6fc4",
];
/** Warna tumpukan kartu kedua */
const GRIPE = "#0f6e68";
/** Lebar petak dalam satuan three.js; papannya selalu 14 satuan */
const S = 14 / CELLS;
/** Pion berdiri di pinggir petak supaya nama petak dan pemiliknya tetap terbaca */
const OFF: [number, number][] = [
  [0.84, 0.62],
  [0.16, 0.62],
  [0.84, 0.3],
  [0.16, 0.3],
  [0.5, 0.5],
  [0.5, 0.24],
];

/** `far` = papan terlihat kecil: nama petak diganti angka dan gambar besar yang masih terbaca */
function paint(
  g: CanvasRenderingContext2D,
  theme: Theme,
  s: JuraganScene,
  far: boolean,
) {
  g.fillStyle = FELT[theme.id];
  g.fillRect(0, 0, CELLS, CELLS);
  if (s.boss) lair(g, s.boss);
  else felt(g, theme);
  // Jalan pintas digambar sebagai garis putus-putus melintasi tengah papan
  theme.board.forEach((t, i) => {
    if (t.t !== "gate") return;
    const [ar, ac] = spot(i),
      [br, bc] = spot(gateTo(theme.board, i));
    g.save();
    g.strokeStyle = "rgb(120 255 200 / .55)";
    g.lineWidth = 0.09;
    g.setLineDash([0.22, 0.16]);
    g.beginPath();
    g.moveTo(ac + 0.5, ar + 0.5);
    g.quadraticCurveTo(CELLS / 2, CELLS / 2, bc + 0.5, br + 0.5);
    g.stroke();
    g.restore();
  });
  squares(g, theme, s, far);
}
/** Lantai batu sarang naga: retakan membara, dan nyawanya di atas */
function lair(g: CanvasRenderingContext2D, boss: { hp: number; max: number }) {
  // Acak tapi selalu sama, supaya lantainya tidak berubah tiap digambar ulang
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = "#14141c";
  g.fillRect(1, 1, 9, 9);
  for (let r = 0; r < 12; r++)
    for (let c = -1; c < 9; c++) {
      const x = 1 + c + (r % 2) * 0.5,
        y = 1 + r * 0.75,
        l = 24 + rnd() * 9;
      g.fillStyle = `hsl(236 13% ${l}%)`;
      g.beginPath();
      g.roundRect(
        Math.max(1.02, x + 0.03),
        y + 0.03,
        Math.min(0.94, 10 - x - 0.05, x + 0.97 - 1.02),
        0.69,
        0.1,
      );
      g.fill();
      g.fillStyle = "rgb(255 255 255 / .05)";
      g.fillRect(Math.max(1.05, x + 0.1), y + 0.08, 0.5, 0.05);
    }
  g.save();
  g.lineCap = g.lineJoin = "round";
  for (let k = 0; k < 9; k++) {
    const a = k * 0.7 + 0.3;
    let x = CELLS / 2 + Math.cos(a) * 2,
      y = 5 + Math.sin(a) * 1.9;
    const path = new Path2D();
    path.moveTo(x, y);
    for (let j = 0; j < 4; j++) {
      x += Math.cos(a) * 0.5 + (rnd() - 0.5) * 0.55;
      y += Math.sin(a) * 0.45 + (rnd() - 0.5) * 0.55;
      path.lineTo(
        Math.max(1.2, Math.min(9.8, x)),
        Math.max(2.5, Math.min(9.8, y)),
      );
    }
    g.strokeStyle = "rgb(255 90 20 / .28)";
    g.lineWidth = 0.2;
    g.stroke(path);
    g.strokeStyle = "#ff8a2a";
    g.lineWidth = 0.045;
    g.stroke(path);
  }
  g.restore();
  const w = 6.6,
    x = (CELLS - w) / 2,
    y = 1.72,
    u = boss.hp / boss.max;
  g.fillStyle = "#ffe9b0";
  textIn(g, `NAGA ${boss.hp} / ${boss.max}`, CELLS / 2, 1.2, 7, 1, 0.5);
  g.fillStyle = "#0c0c12";
  g.beginPath();
  g.roundRect(x - 0.07, y - 0.07, w + 0.14, 0.54, 0.2);
  g.fill();
  g.fillStyle = "#4a1a1c";
  g.beginPath();
  g.roundRect(x, y, w, 0.4, 0.14);
  g.fill();
  if (u > 0) {
    g.fillStyle = u > 0.5 ? "#e0432a" : "#ff8a1c";
    g.beginPath();
    g.roundRect(x, y, Math.max(0.28, w * u), 0.4, 0.14);
    g.fill();
    g.fillStyle = "rgb(255 255 255 / .22)";
    g.fillRect(x + 0.12, y + 0.06, Math.max(0.05, w * u - 0.24), 0.08);
  }
  g.fillStyle = "#0c0c12";
  for (const k of [0.25, 0.5, 0.75]) g.fillRect(x + w * k - 0.02, y, 0.04, 0.4);
}
function felt(g: CanvasRenderingContext2D, theme: Theme) {
  // Tengah papan: kain warna temanya dengan bingkai emas dan nama temanya
  g.strokeStyle = "#e9bd55";
  g.lineWidth = 0.05;
  g.strokeRect(1.25, 1.25, CELLS - 2.5, CELLS - 2.5);
  g.save();
  g.translate(CELLS / 2, CELLS / 2);
  g.fillStyle = "rgb(255 255 255 / .07)";
  for (let i = 0; i < 12; i++) {
    g.rotate(Math.PI / 6);
    g.beginPath();
    g.ellipse(0, -2.2, 0.62, 1.6, 0, 0, 7);
    g.fill();
  }
  g.restore();
  g.fillStyle = "#ffe9b0";
  textIn(g, "MONOPOLY", CELLS / 2, 2.1, 7, 1, 1.05);
  g.fillStyle = "#d5efe4";
  textIn(g, theme.name, CELLS / 2, 3.25, 7, 1, 0.42, 700);
  const at: [number, number, number][] = [
    [3.1, 4.3, -0.3],
    [7.9, 4.3, 0.24],
    [3.2, 9, 0.2],
    [7.8, 9, -0.26],
  ];
  theme.stamps?.slice(0, 4).forEach((text, i) => {
    g.save();
    g.translate(at[i][0], at[i][1]);
    g.rotate(at[i][2]);
    g.fillStyle = g.strokeStyle = "rgb(255 214 120 / .5)";
    g.lineWidth = 0.05;
    g.strokeRect(-1.2, -0.3, 2.4, 0.6);
    textIn(g, text, 0, -0.16, 2.1, 1, 0.36);
    g.restore();
  });
}
function squares(
  g: CanvasRenderingContext2D,
  theme: Theme,
  s: JuraganScene,
  far: boolean,
) {
  theme.board.forEach((t, i) => {
    const [r, c] = spot(i),
      gripe = t.t === "card" && t.deck > 0,
      mark = theme.mark ?? "?",
      own = s.own.find((o) => o.tile === i),
      x = c + 0.5;
    g.save();
    g.beginPath();
    g.rect(c, r, 1, 1);
    g.clip();
    const bg = {
      start: "#c9efc6",
      jail: "#f7d2c6",
      gotojail: "#f7d2c6",
      card: gripe ? "#cdeae6" : "#e6d8f5",
      tax: "#f3e3c0",
      free: "#cfe4f7",
      station: "#dfe6ee",
      util: "#e3eef0",
      prop: "#fffaf0",
      ...Object.fromEntries(Object.entries(SPECIAL).map(([k, v]) => [k, v.bg])),
    }[t.t as "start"] as string;
    g.fillStyle = "#6d5b41";
    g.fillRect(c, r, 1, 1);
    g.fillStyle = bg;
    g.fillRect(c + 0.012, r + 0.012, 0.976, 0.976);
    if (s.boss) flagstone(g, r, c, i);
    // Di Dungeon petak khusus ditempati bendanya sendiri dalam 3D, jadi cukup namanya
    if (s.boss && isSpecial(t.t)) {
      if (!far) {
        g.fillStyle = SPECIAL[t.t].ink;
        textIn(g, theme.tiles[i], x, r + 0.07, 0.93, 2, 0.18);
      }
      edge(g, s, i, r, c);
      g.restore();
      return;
    }
    if (isSpecial(t.t)) {
      const look = SPECIAL[t.t];
      if (far) symbol(g, look, x, r + 0.5, 0.72);
      else {
        g.fillStyle = look.ink;
        const end = textIn(g, theme.tiles[i], x, r + 0.07, 0.93, 2, 0.18);
        symbol(g, look, x, (end + r + 0.95) / 2, Math.min(0.5, r + 0.95 - end));
      }
      edge(g, s, i, r, c);
      g.restore();
      return;
    }
    if (far) {
      distant(g, t, own, r, c, s.pot, theme.mark);
      edge(g, s, i, r, c);
      g.restore();
      return;
    }
    if (t.t === "prop") {
      g.fillStyle = GROUPS[t.group];
      g.fillRect(c + 0.012, r + 0.012, 0.976, 0.21);
    }
    // Pita pemilik: warna dan namanya, supaya tidak tertukar dengan warna kelompok di atas petak
    if (own) {
      g.fillStyle = COLORS[own.color];
      g.fillRect(c + 0.012, r + 0.63, 0.976, 0.358);
      g.fillStyle = "#fff";
      textIn(g, own.name, x, r + 0.65, 0.92, 1, 0.19);
      textIn(g, own.rent, x, r + 0.845, 0.92, 1, 0.125, 700);
    }
    g.fillStyle = "#172033";
    const end = textIn(
      g,
      theme.tiles[i],
      x,
      r + (t.t === "prop" ? 0.245 : 0.07),
      0.93,
      2,
      0.18,
    );
    const price = "price" in t ? t.price : 0;
    const note = own
      ? ""
      : price
        ? String(price)
        : t.t === "tax"
          ? `bayar ${theme.tax}`
          : t.t === "free" && s.pot > 0
            ? `kas ${s.pot}`
            : "";
    if (note) {
      g.fillStyle = "#5a6478";
      textIn(g, note, x, r + 0.79, 0.9, 1, 0.17, 700);
    }
    const icon = {
        start: "\u2191",
        jail: "",
        gotojail: "!",
        card: "deck" in t && t.deck ? mark : "?",
        tax: "%",
        free: "P",
        station: "",
        util: "",
        prop: "",
      }[t.t as "start"],
      mid = (end + r + (own ? 0.65 : note ? 0.79 : 0.95)) / 2;
    if (icon) {
      g.fillStyle = {
        start: "#2b8449",
        gotojail: "#c8321e",
        card: "deck" in t && t.deck ? GRIPE : "#7a45a8",
        tax: "#a8721a",
        free: "#2359a3",
      }[t.t as "start"];
      g.beginPath();
      g.arc(x, mid, 0.17, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.font = `800 0.24px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(icon, x, mid + 0.012);
    }
    if (t.t === "util") {
      g.fillStyle = "#e0a100";
      g.beginPath();
      for (const [px, py] of [
        [0.03, -0.15],
        [-0.1, 0.03],
        [-0.01, 0.03],
        [-0.04, 0.15],
        [0.1, -0.03],
        [0.01, -0.03],
      ])
        g.lineTo(x + px, mid + py);
      g.fill();
    }
    if (t.t === "station") {
      g.fillStyle = "#33415c";
      g.beginPath();
      g.roundRect(x - 0.2, mid - 0.12, 0.4, 0.2, 0.05);
      g.fill();
      g.fillStyle = "#ffd75e";
      for (const k of [-0.13, 0, 0.13])
        g.fillRect(x + k - 0.04, mid - 0.08, 0.08, 0.08);
      g.fillStyle = "#111";
      for (const k of [-0.11, 0.11]) {
        g.beginPath();
        g.arc(x + k, mid + 0.1, 0.04, 0, 7);
        g.fill();
      }
    }
    edge(g, s, i, r, c);
    if (t.t === "jail") {
      g.strokeStyle = "#7a2b1c";
      g.lineWidth = 0.035;
      g.strokeRect(x - 0.18, mid - 0.15, 0.36, 0.3);
      for (const k of [-0.09, 0, 0.09]) {
        g.beginPath();
        g.moveTo(x + k, mid - 0.15);
        g.lineTo(x + k, mid + 0.15);
        g.stroke();
      }
    }
    g.restore();
  });
}

/** Bercak dan retak halus supaya petaknya terlihat seperti batu pahat */
function flagstone(
  g: CanvasRenderingContext2D,
  r: number,
  c: number,
  i: number,
) {
  g.save();
  g.fillStyle = "rgb(60 45 25 / .1)";
  for (let k = 0; k < 7; k++)
    g.fillRect(
      c + ((i * 37 + k * 53) % 90) / 100,
      r + ((i * 71 + k * 29) % 90) / 100,
      0.05 + (k % 3) * 0.03,
      0.03,
    );
  g.strokeStyle = "rgb(40 30 20 / .28)";
  g.lineWidth = 0.05;
  g.strokeRect(c + 0.035, r + 0.035, 0.93, 0.93);
  g.lineWidth = 0.014;
  const x = c + 0.15 + ((i * 13) % 60) / 100;
  g.beginPath();
  g.moveTo(x, r + 1);
  g.lineTo(x + 0.06, r + 0.9);
  g.lineTo(x + 0.02, r + 0.82);
  g.stroke();
  g.restore();
}
/** Ikon petak khusus dalam lingkaran */
function symbol(
  g: CanvasRenderingContext2D,
  look: { dot: string; path: string },
  x: number,
  y: number,
  size: number,
) {
  g.save();
  g.translate(x, y);
  g.fillStyle = look.dot;
  g.beginPath();
  g.arc(0, 0, size / 2, 0, 7);
  g.fill();
  g.scale(size / 32, size / 32);
  g.translate(-12, -12);
  g.strokeStyle = "#fff";
  g.lineWidth = 2.2;
  g.lineCap = g.lineJoin = "round";
  g.stroke(new Path2D(look.path));
  g.restore();
}
/** Bingkai peringatan lava (oranye putus-putus) atau petak yang lagi ramai (merah muda) */
function edge(
  g: CanvasRenderingContext2D,
  s: JuraganScene,
  i: number,
  r: number,
  c: number,
) {
  if (s.sick.includes(i)) {
    g.save();
    g.fillStyle = "rgb(104 190 40 / .5)";
    g.fillRect(c, r, 1, 1);
    g.strokeStyle = "#3d7a12";
    g.lineWidth = 0.1;
    g.strokeRect(c + 0.05, r + 0.05, 0.9, 0.9);
    g.restore();
  }
  const m = s.marks,
    frame = (color: string, fill = "") => {
      g.save();
      if (fill) {
        g.fillStyle = fill;
        g.fillRect(c, r, 1, 1);
      }
      g.strokeStyle = color;
      g.lineWidth = 0.1;
      g.strokeRect(c + 0.05, r + 0.05, 0.9, 0.9);
      g.restore();
    };
  if (m.nest.includes(i)) frame("#7a2fb0", "rgb(122 47 176 / .35)");
  if (m.warm.includes(i)) frame("#f08a1c", "rgb(255 170 60 / .22)");
  if (m.down.includes(i)) {
    frame(
      m.flood ? "#1668c4" : "#d0211c",
      m.flood ? "rgb(40 130 220 / .5)" : "rgb(208 33 28 / .28)",
    );
    g.save();
    g.fillStyle = m.flood ? "#1668c4" : "#d0211c";
    g.fillRect(c + 0.1, r + 0.36, 0.8, 0.24);
    g.fillStyle = "#fff";
    textIn(g, m.flood ? "BANJIR" : "DOWN", c + 0.5, r + 0.385, 0.74, 1, 0.19);
    g.restore();
  }
  if (m.clinic.includes(i)) {
    g.save();
    g.fillStyle = "#1f8a3b";
    g.fillRect(c + 0.72, r + 0.03, 0.24, 0.24);
    g.fillStyle = "#fff";
    g.fillRect(c + 0.81, r + 0.06, 0.06, 0.18);
    g.fillRect(c + 0.75, r + 0.12, 0.18, 0.06);
    g.restore();
  }
  const crown = m.crown.find((x) => x.tile === i);
  if (crown) {
    g.save();
    g.translate(c + 0.62, r + 0.62);
    g.scale(0.0145, 0.0145);
    g.lineWidth = 3;
    g.fillStyle = "#ffcf33";
    g.strokeStyle = COLORS[crown.color];
    const p = new Path2D("M2 19h20l1.500-15-6.500 6L12 1 7 10 .5 4z");
    g.stroke(p);
    g.fill(p);
    g.fillStyle = COLORS[crown.color];
    g.fillRect(2, 20, 20, 4);
    g.restore();
  }
  if (s.treasure === i) {
    g.save();
    g.strokeStyle = "#e9a400";
    g.lineWidth = 0.1;
    g.strokeRect(c + 0.05, r + 0.05, 0.9, 0.9);
    g.strokeStyle = "#c8321e";
    g.lineWidth = 0.13;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(c + 0.28, r + 0.28);
    g.lineTo(c + 0.72, r + 0.72);
    g.moveTo(c + 0.72, r + 0.28);
    g.lineTo(c + 0.28, r + 0.72);
    g.stroke();
    g.restore();
  }
  const warn = s.warn.includes(i);
  if (!warn && !s.hot.includes(i)) return;
  g.save();
  g.strokeStyle = warn ? "#ff5a00" : "#ff2f92";
  g.lineWidth = 0.11;
  if (warn) g.setLineDash([0.18, 0.1]);
  g.strokeRect(c + 0.055, r + 0.055, 0.89, 0.89);
  g.restore();
}

function distant(
  g: CanvasRenderingContext2D,
  t: Theme["board"][number],
  own: JuraganScene["own"][number] | undefined,
  r: number,
  c: number,
  pot: number,
  mark = "?",
) {
  const x = c + 0.5,
    top = t.t === "prop" ? 0.3 : 0.03;
  if (t.t === "prop") {
    g.fillStyle = GROUPS[t.group];
    g.fillRect(c + 0.012, r + 0.012, 0.976, 0.28);
  }
  if (own) {
    g.fillStyle = COLORS[own.color];
    g.fillRect(c + 0.012, r + 0.6, 0.976, 0.388);
    g.fillStyle = "#fff";
    textIn(
      g,
      own.rent.replace("sewa ", "").replace(" dadu", ""),
      x,
      r + 0.635,
      0.9,
      1,
      0.33,
    );
  }
  const price = "price" in t ? t.price : 0,
    icon = {
      start: "\u2191",
      jail: "",
      gotojail: "!",
      card: "deck" in t && t.deck ? mark : "?",
      tax: "%",
      free: "P",
      station: "",
      util: "",
      prop: "",
    }[t.t as "start"];
  if (price && !own) {
    g.fillStyle = "#3d475c";
    textIn(
      g,
      String(price),
      x,
      r + (t.t === "prop" ? 0.48 : 0.65),
      0.9,
      1,
      0.33,
    );
  }
  const mid = icon ? r + 0.5 : r + top + 0.3;
  if (icon) {
    g.fillStyle = {
      start: "#2b8449",
      gotojail: "#c8321e",
      card: "deck" in t && t.deck ? GRIPE : "#7a45a8",
      tax: "#a8721a",
      free: "#2359a3",
    }[t.t as "start"];
    g.beginPath();
    g.arc(x, mid, 0.34, 0, 7);
    g.fill();
    g.fillStyle = "#fff";
    g.font = `800 0.5px ${FONT}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(icon, x, mid + 0.03);
    if (t.t === "free" && pot > 0) {
      g.fillStyle = "#172033";
      textIn(g, String(pot), x, r + 0.75, 0.9, 1, 0.24);
    }
  }
  if (t.t === "util") {
    g.fillStyle = "#e0a100";
    g.beginPath();
    for (const [px, py] of [
      [0.05, -0.27],
      [-0.18, 0.05],
      [-0.02, 0.05],
      [-0.07, 0.27],
      [0.18, -0.05],
      [0.02, -0.05],
    ])
      g.lineTo(x + px, mid + py);
    g.fill();
  }
  if (t.t === "station") {
    g.fillStyle = "#33415c";
    g.beginPath();
    g.roundRect(x - 0.34, mid - 0.22, 0.68, 0.36, 0.09);
    g.fill();
    g.fillStyle = "#ffd75e";
    for (const k of [-0.22, 0, 0.22])
      g.fillRect(x + k - 0.07, mid - 0.15, 0.14, 0.15);
    g.fillStyle = "#111";
    for (const k of [-0.18, 0.18]) {
      g.beginPath();
      g.arc(x + k, mid + 0.17, 0.08, 0, 7);
      g.fill();
    }
  }
  if (t.t === "jail") {
    g.strokeStyle = "#7a2b1c";
    g.lineWidth = 0.07;
    g.strokeRect(x - 0.32, r + 0.22, 0.64, 0.56);
    for (const k of [-0.16, 0, 0.16]) {
      g.beginPath();
      g.moveTo(x + k, r + 0.22);
      g.lineTo(x + k, r + 0.78);
      g.stroke();
    }
  }
}

export function juragan3d(
  canvas: HTMLCanvasElement,
  theme: Theme,
  calm: boolean,
  onFit: (f: JuraganFit) => void,
  onFree: () => void,
  giveUp: () => void,
): JuraganStage {
  let box: [number, number, boolean] | null = null,
    shelves: "wide" | "tall" | "none" = "wide";
  let last: JuraganScene | null = null,
    painted = "",
    cell = 100;
  const k = kit(
      canvas,
      14,
      () => {
        if (last) {
          painted = counted = "";
          self.draw(last);
        }
      },
      giveUp,
    ),
    { own, world } = k;
  const board = new Group();
  board.position.set(-7, 0, -7);
  world.add(board);
  const slab = new Mesh(
    own(new RoundedBoxGeometry(14.8, 0.9, 14.8, 4, 0.22)),
    own(new MeshStandardMaterial({ color: "#6b3f1d", roughness: 0.45 })),
  );
  slab.position.y = -0.47;
  slab.castShadow = slab.receiveShadow = true;
  world.add(slab);
  const [c, g] = paper(2420, 2420),
    map = own(canvasTexture(c));
  g.scale(220, 220);
  const top = new Mesh(
    own(new PlaneGeometry(14, 14)),
    own(new MeshStandardMaterial({ map, roughness: 0.6 })),
  );
  top.rotation.x = -Math.PI / 2;
  top.receiveShadow = true;
  world.add(top);
  // Tumpukan kartu di tengah papan, satu untuk tiap jenis
  const stacks = new Group(),
    block = own(new RoundedBoxGeometry(1.5, 0.3, 2.05, 3, 0.08));
  theme.decks.forEach((_, i) => {
    const deck = new Mesh(
      block,
      own(
        new MeshStandardMaterial({
          color: i ? GRIPE : "#7a45a8",
          roughness: 0.4,
        }),
      ),
    );
    deck.position.set(i ? 3.2 : -3.2, 0.15, 0);
    deck.rotation.y = i ? -0.4 : 0.4;
    deck.castShadow = true;
    stacks.add(deck);
  });
  world.add(stacks);

  const flat = (color: string, roughness = 0.6) =>
    own(new MeshStandardMaterial({ color, roughness }));
  const wall = flat("#fff3dc"),
    glass = flat("#7fc4e8", 0.2),
    door = flat("#6b3f1d"),
    white = flat("#ffffff");
  const roofs = COLORS.map((x) => flat(x, 0.45));
  const cube = own(new BoxGeometry(1, 1, 1)),
    cone = own(new ConeGeometry(0.72, 0.42, 4).rotateY(Math.PI / 4));
  const goldM = own(
    new MeshStandardMaterial({
      color: "#f0b429",
      roughness: 0.25,
      metalness: 0.35,
    }),
  );
  /** Tingkat 1-3 = sebanyak itu rumah berjajar; tingkat 4 = landmark bermenara emas. Atapnya warna pemilik. */
  const tinted = own(
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    ),
    homes = new Map<string, ReturnType<typeof homeShape>>();
  /** Rumah berkosmetik: 1 sampai 3 berjajar, atau satu yang besar dengan bola emas sebagai landmark. Atapnya tetap warna pemilik */
  const dressed = (level: number, color: number, key: string) => {
    const b = new Group(),
      big = level >= LANDMARK,
      shape = homes.get(key) ?? homeShape(own, key);
    homes.set(key, shape);
    for (let i = 0; i < (big ? 1 : level); i++)
      for (const [geo, m] of [
        [shape.wall, tinted],
        [shape.roof, roofs[color]],
      ] as const) {
        const o = new Mesh(geo, m);
        o.position.x = big ? 0 : (i - (level - 1) / 2) * 0.63;
        o.position.z = big ? -0.12 : 0;
        o.scale.setScalar(big ? 1.5 : 1);
        o.castShadow = o.receiveShadow = true;
        b.add(o);
      }
    if (big)
      for (const x of [-0.66, 0.66]) {
        const o = new Mesh(orb, goldM);
        o.position.set(x, 0.16, 0.12);
        o.castShadow = true;
        b.add(o);
      }
    b.scale.setScalar(S / 2.2);
    return b;
  };
  const orb = own(new SphereGeometry(0.16, 16, 12));
  const building = (level: number, color: number, skin = "") => {
    if (skin && hasHome(skin)) return dressed(level, color, skin);
    const b = new Group(),
      roof = roofs[color];
    const add = (
      m: Material,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
    ) => {
      const o = new Mesh(cube, m);
      o.scale.set(w, h, d);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      b.add(o);
    };
    const peak = (
      m: Material,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
    ) => {
      const o = new Mesh(cone, m);
      o.scale.set(w, h, d);
      o.position.set(x, y, 0);
      o.castShadow = true;
      b.add(o);
    };
    if (level < LANDMARK)
      for (let k = 0; k < level; k++) {
        const x = (k - (level - 1) / 2) * 0.63;
        add(wall, 0.48, 0.34, 0.42, x, 0.17, 0);
        add(door, 0.11, 0.2, 0.02, x + 0.08, 0.1, 0.215);
        add(glass, 0.12, 0.11, 0.02, x - 0.12, 0.2, 0.215);
        peak(roof, 0.56, 0.95, 0.56, x, 0.52);
      }
    else {
      add(roof, 1.7, 0.16, 0.56, 0, 0.08, 0);
      add(white, 0.42, 0.62, 0.4, -0.58, 0.45, 0);
      add(white, 0.42, 0.62, 0.4, 0.58, 0.45, 0);
      add(white, 0.58, 1.05, 0.46, 0, 0.66, 0);
      add(roof, 0.48, 0.07, 0.45, -0.58, 0.79, 0);
      add(roof, 0.48, 0.07, 0.45, 0.58, 0.79, 0);
      peak(goldM, 0.66, 1.7, 0.66, 0, 1.5);
      for (const y of [0.36, 0.62, 0.88])
        for (const x of [-0.14, 0.14])
          add(glass, 0.13, 0.14, 0.02, x, y, 0.235);
      for (const x of [-0.58, 0.58])
        for (const y of [0.32, 0.56]) add(glass, 0.22, 0.12, 0.02, x, y, 0.205);
    }
    b.scale.set(S / 2, S / 2.5, S / 2);
    return b;
  };
  const built = new Map<number, { key: string; g: Group; t0: number }>();
  const DROP = calm ? 0 : 420;

  const gold = own(new MeshBasicMaterial({ color: "#ffd75e" })),
    frameG = new Group();
  for (const [w, d, x, z] of [
    [S, 0.1, 0, -S / 2],
    [S, 0.1, 0, S / 2],
    [0.1, S, -S / 2, 0],
    [0.1, S, S / 2, 0],
  ]) {
    const m = new Mesh(cube, gold);
    m.scale.set(w, 0.06, d);
    m.position.set(x, 0.03, z);
    frameG.add(m);
  }
  frameG.visible = false;
  board.add(frameG);

  // Uang: satu InstancedMesh untuk semua lembar, dan papan nama tiap pemain
  const [nc, ng] = paper(256, 128);
  ng.fillStyle = "#d8f0d2";
  ng.fillRect(0, 0, 256, 128);
  ng.strokeStyle = "#2f7d4a";
  ng.lineWidth = 8;
  ng.strokeRect(9, 9, 238, 110);
  ng.lineWidth = 3;
  ng.strokeRect(20, 20, 216, 88);
  ng.fillStyle = "#2f7d4a";
  ng.beginPath();
  ng.ellipse(128, 64, 40, 34, 0, 0, 7);
  ng.fill();
  ng.fillStyle = "#fff";
  ng.font = `800 40px ${FONT}`;
  ng.textAlign = "center";
  ng.textBaseline = "middle";
  ng.fillText("50", 128, 67);
  const face = own(
      new MeshStandardMaterial({ map: own(canvasTexture(nc)), roughness: 0.8 }),
    ),
    edge = flat("#b9d9b2", 0.9);
  const NW = 0.86,
    NH = 0.05,
    ND = 0.44;
  const notes = own(
    new InstancedMesh(
      own(new BoxGeometry(NW, NH * 0.86, ND)),
      [edge, edge, face, edge, edge, edge],
      4 * MOST * PILE,
    ),
  );
  notes.castShadow = notes.receiveShadow = true;
  notes.frustumCulled = false;
  notes.count = 0;
  world.add(notes);
  const plates = Array.from({ length: 4 }, () => {
    const [pc, pg] = paper(512, 96),
      tex = own(canvasTexture(pc)),
      m = new Mesh(
        own(new PlaneGeometry(3.5, 0.656)),
        own(new MeshBasicMaterial({ map: tex, transparent: true })),
      );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    world.add(m);
    return { m, pg, tex };
  });
  // Lantai tak terlihat yang hanya menangkap bayangan uang di luar papan
  const FLOOR = -0.9,
    ground = new Mesh(
      own(new PlaneGeometry(40, 40)),
      own(new ShadowMaterial({ opacity: 0.28 })),
    );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = FLOOR;
  ground.receiveShadow = true;
  world.add(ground);
  /** Letak di luar papan: kamu di bawah, lalu kiri, atas, kanan. `flat` = tumpukannya di samping nama, bukan di belakangnya */
  interface Side {
    x: number;
    z: number;
    flat: boolean;
  }
  const B: Side = { x: -1.9, z: 8.35, flat: true },
    T: Side = { x: -1.9, z: -8.65, flat: true },
    L: Side = { x: -8.75, z: 1, flat: false },
    R: Side = { x: 8.75, z: 1, flat: false };
  /** HP tegak: dua di bawah dan dua di atas papan, tetap searah jarum jam mulai dari kamu */
  const corner = (x: number, z: number): Side => ({ x, z, flat: true }),
    BL = corner(-5.6, 8.45),
    TL = corner(-5.6, -8.7),
    TR = corner(1.7, -8.7),
    BR = corner(1.7, 8.45);
  const sidesFor = (n: number) =>
    shelves === "tall"
      ? n <= 2
        ? [BL, TR]
        : n === 3
          ? [BL, TL, TR]
          : [BL, TL, TR, BR]
      : n <= 2
        ? [B, T]
        : n === 3
          ? [B, L, R]
          : [B, L, T, R];
  const deep =
    theme.live === "dungeon"
      ? dungeon3d(own, world, board, calm, () => run.wake())
      : null;
  let counted = "";
  const lay = new Object3D();
  const showMoney = (list: JuraganScene["money"]) => {
    const key = JSON.stringify(list);
    if (key === counted) return;
    counted = key;
    const at = sidesFor(list.length);
    let n = 0;
    plates.forEach(({ m, pg, tex }, i) => {
      const q = list[i];
      m.visible = !!q;
      if (!q) return;
      const { x, z, flat: side } = at[i];
      m.position.set(x, FLOOR + 0.03, side ? z : z + 0.62);
      m.scale.set(
        side ? (shelves === "tall" ? 0.86 : 1) : 0.68,
        side ? 1 : 0.86,
        1,
      );
      pg.clearRect(0, 0, 512, 96);
      pg.globalAlpha = q.out ? 0.45 : 1;
      pg.fillStyle = q.lit ? "#ffd75e" : "rgb(6 30 24 / .55)";
      pg.beginPath();
      pg.roundRect(2, 2, 508, 92, 30);
      pg.fill();
      pg.fillStyle = COLORS[q.color];
      pg.beginPath();
      pg.roundRect(9, 9, 494, 78, 24);
      pg.fill();
      pg.fillStyle = "#fff";
      pg.textBaseline = "middle";
      pg.textAlign = "right";
      pg.font = `800 50px ${FONT}`;
      const sum = q.out ? "bangkrut" : String(q.cash),
        room = 460 - pg.measureText(sum).width - 24;
      pg.fillText(sum, 484, 51);
      let size = 44;
      pg.textAlign = "left";
      do {
        pg.font = `700 ${size}px ${FONT}`;
        size -= 2;
      } while (size > 22 && pg.measureText(q.name).width > room);
      pg.fillText(q.name, 28, 51);
      tex.needsUpdate = true;
      if (q.out) return;
      const all = piles(q.cash),
        cols = side ? (shelves === "tall" ? 4 : 8) : 2,
        wide = Math.min(cols, all.length);
      all.forEach((count, k) => {
        const col = k % cols,
          row = Math.floor(k / cols);
        for (let j = 0; j < count; j++) {
          // Tidak rapi sempurna, tapi selalu sama untuk lembar yang sama
          lay.position.set(
            (side
              ? x + (shelves === "tall" ? 2.05 : 2.3) + col * 0.92
              : x + (col - (wide - 1) / 2) * 0.92) +
              (((j * 37 + k * 11) % 7) - 3) * 0.008,
            FLOOR + NH * (j + 0.5),
            z - row * 0.5 + (((j * 23 + k * 5) % 5) - 2) * 0.008,
          );
          lay.rotation.y = (((j * 53 + k * 17) % 9) - 4) * 0.012;
          lay.updateMatrix();
          notes.setMatrixAt(n++, lay.matrix);
        }
      });
    });
    notes.count = n;
    notes.instanceMatrix.needsUpdate = true;
  };

  const pawns = troop(own, board, calm ? 0 : 120, () => run.wake()),
    dice = [die3d(own, 0.95), die3d(own, 0.95, 2)];
  const REST = dice[0].rest.y,
    DIE = dice[0].g.scale.x;
  for (const d of dice) world.add(d.g);
  // Kamera. Berpindah seperti orang menoleh: mulai pelan, lalu mengerem sebelum sampai (pegas teredam kritis).
  const goal = new Vector3(),
    eye = new Vector3(),
    speed = new Vector3(),
    GLIDE = 0.55,
    WALK = 0.28;
  let zoom = 1,
    aim = 1,
    rush = 0,
    prev = 0,
    placed = false,
    distantly = false;
  const spring = (
    x: number,
    to: number,
    v: number,
    dt: number,
    smooth: number,
  ): [number, number] => {
    const w = 2 / smooth,
      q = w * dt,
      e = 1 / (1 + q + 0.48 * q * q + 0.235 * q * q * q),
      d = x - to,
      t = (v + w * d) * dt;
    return [to + (d + t) * e, (v - w * t) * e];
  };
  /** Titik papan yang benar-benar di tengah layar, setelah kamera ditahan di pinggir papan */
  const centre = () => {
    const q = canvas.getBoundingClientRect(),
      p = k.pick(q.left + q.width / 2, q.top + q.height / 2, 0, world);
    if (p) eye.set(p.x, 0, p.z);
  };
  const frame = (now: number) => {
    const walking = pawns.frame(now),
      a = dice[0].frame(now),
      b = dice[1].frame(now);
    let moving = walking || a || b || !!deep?.frame(now);
    for (const x of built.values()) {
      const u = DROP ? Math.min(1, (now - x.t0) / DROP) : 1;
      // Jatuh lalu memantul sedikit
      x.g.position.y =
        u < 0.6
          ? (1 - (u / 0.6) ** 2) * 4
          : Math.sin(((u - 0.6) / 0.4) * Math.PI) * 0.25;
      if (u < 1) moving = true;
    }
    const dt = Math.min(100, now - prev) / 1000;
    if (!last?.free) {
      if (calm || !placed) {
        eye.copy(goal);
        zoom = aim;
        speed.set(0, 0, 0);
        rush = 0;
      } else if (
        eye.distanceTo(goal) > 0.01 ||
        Math.abs(zoom - aim) > 0.004 ||
        speed.length() > 0.02
      ) {
        // Mengikuti pion yang jalan lebih rapat daripada pindah ke pemain lain
        const smooth = eye.distanceTo(goal) > 3.2 ? GLIDE : WALK;
        [eye.x, speed.x] = spring(eye.x, goal.x, speed.x, dt, smooth);
        [eye.z, speed.z] = spring(eye.z, goal.z, speed.z, dt, smooth);
        [zoom, rush] = spring(zoom, aim, rush, dt, GLIDE);
        moving = true;
      }
    }
    k.look(eye, Math.max(1, zoom));
    const far = cell * zoom < (distantly ? 54 : 47);
    if (far !== distantly) {
      distantly = far;
      if (last) {
        painted = "";
        repaint(last);
        dress(last);
      }
    }
    placed = true;
    prev = now;
    k.render();
    return moving;
  };
  const run = loop("juragan", (now) => {
    const more = frame(now);
    if (!more) rest();
    return more;
  });
  // Obor dan napas naga: frame santai 12 kali sedetik selama papannya kelihatan, tanpa membebani HP yang lemah
  let nap = 0,
    gone = false;
  const rest = () => {
    clearTimeout(nap);
    if (!deep || calm || gone || k.weak) return;
    nap = window.setTimeout(() => {
      if (document.hidden) return rest();
      const now = performance.now();
      if (now - prev < 60) return rest();
      if (deep.frame(now)) return run.wake();
      k.render(true);
      rest();
    }, 83);
  };
  const repaint = (s: JuraganScene) => {
    const key = JSON.stringify([
      s.own,
      s.pot,
      s.warn,
      s.hot,
      s.sick,
      s.treasure,
      s.marks,
      s.theme.tiles,
      s.theme.tax,
      s.boss,
      distantly,
    ]);
    if (key !== painted) {
      painted = key;
      paint(g, s.theme, s, distantly);
      map.needsUpdate = true;
    }
  };
  const dress = (s: JuraganScene) => {
    if (deep && s.boss)
      deep.draw({
        board: s.theme.board,
        far: distantly,
        act: s.act,
        ...s.boss,
      });
  };
  const focus = (s: JuraganScene) => {
    const [r, col] = spot(s.look),
      tall = !!box?.[2];
    aim = s.want ? Math.max(1, s.want / cell) : 1;
    if (s.want) goal.set((col - SIDE / 2) * S, 0, (r - SIDE / 2) * S);
    else goal.set(0, 0, 0);
    // Dadu dan tumpukan kartu diam di tengah papan, ke mana pun kameranya. Di HP dadunya diperbesar.
    const big = tall ? 1.6 : 1;
    stacks.position.z = big > 1 && theme.decks.length > 1 ? 2.8 : 0; // dadu besar menutupi tumpukan kedua
    const x = theme.decks.length > 1 ? 0 : tall ? 1 : 0.5,
      z = tall ? 0.6 : -0.3;
    dice[0].rest.x = x - 0.75 * big;
    dice[1].rest.x = x + 0.75 * big;
    dice[0].rest.z = z;
    dice[1].rest.z = z + 0.25;
    if (deep) {
      // Naga menempati tengah papan; dadu dan tumpukan kartu pindah ke depannya
      deep.place(tall ? -0.7 : -1.45, tall ? 1.25 : 1.02);
      for (const d of dice) d.rest.z += tall ? 3.3 : 2.35;
      stacks.position.set(-1.05, 0, tall ? 3.9 : 2.2);
      stacks.scale.setScalar(0.72);
    }
    for (const d of dice) {
      d.g.scale.setScalar(DIE * big);
      d.rest.y = REST * big;
    }
  };
  const self: JuraganStage = {
    resize(width, height, portrait) {
      box = [width, height, portrait];
      // Sisakan tempat untuk uang di sekeliling papan. HP tegak: di atas dan bawahnya. Layar pendek: papannya saja.
      const n = last?.money.length ?? 4;
      shelves =
        height < 420 || (portrait && height < width * 1.22)
          ? "none"
          : portrait
            ? "tall"
            : "wide";
      const wide = shelves === "wide",
        ex = wide && n > 2 ? 9.95 : 7.4,
        back = shelves === "tall" ? 9.3 : wide && n !== 3 ? 9.1 : 7.4,
        front = shelves === "none" ? 7.4 : shelves === "tall" ? 9.1 : 8.8;
      k.fit(
        [-ex, ex].flatMap((x) =>
          [-back, front].flatMap((z) =>
            [-0.9, z < 0 ? 0.9 : 0].map((y) => new Vector3(x, y, z)),
          ),
        ),
        portrait ? 1.12 : 1.05,
        width,
        height,
      );
      const px = (x: number, z: number) => {
        const p = new Vector3(x, 0, z).project(k.camera);
        return [((p.x + 1) / 2) * width, ((1 - p.y) / 2) * height];
      };
      cell = px(S / 2, 0)[0] - px(-S / 2, 0)[0];
      const [x, y] = px(0, deep ? 4.3 : 2.4);
      if (last) {
        focus(last);
        counted = "";
        showMoney(shelves === "none" ? [] : last.money);
      }
      if (!last?.free) placed = false;
      onFit({ cell, x, y });
      frame(performance.now());
      run.wake();
    },
    purse(i) {
      if (!last || (i !== null && shelves === "none")) return null;
      const at =
          i === null
            ? new Vector3(0, 0, 0)
            : (({ x, z, flat: side }: Side) =>
                new Vector3(side ? x + 3 : x, 0, z))(
                sidesFor(last.money.length)[i],
              ),
        p = at.project(k.camera),
        r = canvas.getBoundingClientRect();
      return Math.max(Math.abs(p.x), Math.abs(p.y)) > 1
        ? null
        : {
            x: r.left + ((p.x + 1) / 2) * r.width,
            y: r.top + ((1 - p.y) / 2) * r.height,
          };
    },
    dragged: () => dragged,
    pick(clientX, clientY) {
      const p = k.pick(clientX, clientY, 0, board);
      if (!p) return null;
      // Sentuhan di bingkai papan dihitung ke petak terdekat
      const cellOf = (n: number) => {
          const q = n / S;
          return q < -0.4 || q > CELLS + 0.4
            ? -1
            : Math.max(0, Math.min(SIDE, Math.floor(q)));
        },
        x = cellOf(p.x),
        z = cellOf(p.z);
      const i = Array.from({ length: SIZE }, (_, n) => spot(n)).findIndex(
        ([r, col]) => x === col && z === r,
      );
      return i < 0 ? null : i;
    },
    draw(s) {
      const now = performance.now(),
        wide = last?.money.length !== s.money.length;
      repaint(s);
      for (const [tile, b] of built)
        if (
          !s.own.some(
            (o) =>
              o.tile === tile &&
              o.level &&
              `${o.level}/${o.color}/${o.skin ?? ""}` === b.key,
          )
        ) {
          board.remove(b.g);
          built.delete(tile);
        }
      for (const o of s.own)
        if (o.level && !built.has(o.tile)) {
          const b = building(o.level, o.color, o.skin),
            [r, col] = spot(o.tile);
          b.position.set((col + 0.5) * S, 0, (r + 0.13) * S);
          board.add(b);
          built.set(o.tile, {
            key: `${o.level}/${o.color}/${o.skin ?? ""}`,
            g: b,
            t0: last ? now : 0,
          });
        }
      dress(s);
      frameG.visible = s.offer !== null;
      if (s.offer !== null) {
        const [r, col] = spot(s.offer);
        frameG.position.set((col + 0.5) * S, 0, (r + 0.5) * S);
      }
      // Seluruh papan di layar kecil: pionnya dibesarkan supaya tetap kelihatan
      const size = !s.want && !s.free && cell < 47 ? 0.92 : 0.56;
      pawns.put(
        s.pawns.map((q) => {
          const here = s.pawns.filter((x) => x.tile === q.tile),
            [r, col] = spot(q.tile),
            [ox, oz] = OFF[here.indexOf(q)];
          return {
            key: q.key,
            color: q.color,
            x: (col + ox) * S,
            z: (r + oz) * S,
            size,
            lit: q.lit,
            letter: q.letter,
            skin: q.skin,
          };
        }),
        now,
      );
      focus(s);
      showMoney(shelves === "none" ? [] : s.money);
      dice.forEach((d, i) => {
        d.dress(s.dieSkin);
        d.show(s.dice[i], s.rolling, now);
      });
      last = s;
      if (wide && box) self.resize(...box);
      run.wake();
    },
    dispose() {
      gone = true;
      clearTimeout(nap);
      run.stop();
      off.abort();
      k.dispose();
    },
  };

  // Geser dengan satu jari, cubit untuk memperbesar; di laptop seret dan roda mouse.
  // Titik papan yang dipegang tetap berada di bawah jari.
  const off = new AbortController(),
    on = { signal: off.signal },
    fingers = new Map<number, { x: number; y: number }>();
  let dragged = false,
    held: Vector3 | null = null,
    from = { x: 0, y: 0, gap: 0, zoom: 1 };
  const MAX = 110;
  const mid = () => {
    const [a, b = a] = [...fingers.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      gap: Math.hypot(a.x - b.x, a.y - b.y),
    };
  };
  const grab = () => {
    const m = mid();
    held = k.pick(m.x, m.y, 0, world);
    from = { ...m, zoom };
  };
  const takeOver = () => {
    if (last && !last.free) {
      last = { ...last, free: true };
      onFree();
    }
    speed.set(0, 0, 0);
    rush = 0;
  };
  const follow = (x: number, y: number, z: number) => {
    zoom = Math.max(1, Math.min(MAX / cell, z));
    aim = zoom;
    k.look(eye, zoom);
    centre();
    const p = k.pick(x, y, 0, world);
    if (held && p) {
      eye.x += held.x - p.x;
      eye.z += held.z - p.z;
      k.look(eye, zoom);
      centre();
    }
    run.wake();
  };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button || fingers.size >= 2) return;
      if (!fingers.size) dragged = false;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      grab();
    },
    on,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      f.x = e.clientX;
      f.y = e.clientY;
      const m = mid();
      if (!dragged) {
        if (fingers.size < 2 && Math.hypot(m.x - from.x, m.y - from.y) < 8)
          return;
        // Seluruh papan sudah terlihat: tidak ada yang bisa digeser
        if (fingers.size < 2 && zoom < 1.02) return;
        dragged = true;
        for (const id of fingers.keys())
          try {
            canvas.setPointerCapture(id);
          } catch {
            /* jarinya sudah terangkat */
          }
        takeOver();
        grab();
        return;
      }
      follow(
        m.x,
        m.y,
        fingers.size > 1 && from.gap > 20
          ? from.zoom * (m.gap / from.gap)
          : zoom,
      );
    },
    on,
  );
  const lift = (e: PointerEvent) => {
    if (fingers.delete(e.pointerId) && fingers.size) grab();
  };
  for (const t of ["pointerup", "pointercancel"] as const)
    canvas.addEventListener(t, lift, on);
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      takeOver();
      held = k.pick(e.clientX, e.clientY, 0, world);
      follow(e.clientX, e.clientY, zoom * Math.exp(-e.deltaY * 0.0016));
    },
    { ...on, passive: false },
  );
  return self;
}
