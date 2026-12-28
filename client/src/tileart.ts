// Gambar ubin mahjong. Letak titiknya dipakai versi SVG (Mahjong.tsx) dan versi kanvas untuk meja 3D.
export const NUM = "一二三四五六七八九";
export const HONOR = ["東", "南", "西", "北", "中", "發"];
/** Letak titik 1-9 pada bidang 30x40 */
export const PIPS: [number, number][][] = [
  [[15, 20]],
  [
    [15, 11],
    [15, 29],
  ],
  [
    [8, 9],
    [15, 20],
    [22, 31],
  ],
  [
    [8, 11],
    [22, 11],
    [8, 29],
    [22, 29],
  ],
  [
    [8, 9],
    [22, 9],
    [15, 20],
    [8, 31],
    [22, 31],
  ],
  [
    [8, 8],
    [22, 8],
    [8, 20],
    [22, 20],
    [8, 32],
    [22, 32],
  ],
  [
    [6, 6],
    [15, 10],
    [24, 14],
    [8, 23],
    [22, 23],
    [8, 33],
    [22, 33],
  ],
  [
    [8, 6],
    [22, 6],
    [8, 15.3],
    [22, 15.3],
    [8, 24.6],
    [22, 24.6],
    [8, 34],
    [22, 34],
  ],
  [
    [6, 8],
    [15, 8],
    [24, 8],
    [6, 20],
    [15, 20],
    [24, 20],
    [6, 32],
    [15, 32],
    [24, 32],
  ],
];
const RED = "#d9381e",
  BLUE = "#2b5c9e",
  GREEN = "#2b8449",
  INK = "#10141c";
const HAN =
  '"Noto Serif CJK TC", "Songti TC", "PMingLiU", "Noto Sans CJK TC", "PingFang TC", "Microsoft JhengHei", serif';

/** Menggambar satu muka ubin di kotak w x h yang sudah digeser ke (0,0) */
export function paintTile(
  g: CanvasRenderingContext2D,
  kind: number,
  w: number,
  h: number,
) {
  g.fillStyle = "#fffdf5";
  g.fillRect(0, 0, w, h);
  g.textAlign = "center";
  g.textBaseline = "middle";
  const n = kind % 9,
    suit = Math.floor(kind / 9);
  if (kind === 33) {
    g.strokeStyle = BLUE;
    g.lineWidth = w * 0.08;
    g.strokeRect(w * 0.2, h * 0.16, w * 0.6, h * 0.68);
    return;
  }
  if (kind >= 27) {
    g.fillStyle = kind === 31 ? RED : kind === 32 ? GREEN : INK;
    g.font = `700 ${w * 0.8}px ${HAN}`;
    g.fillText(HONOR[kind - 27], w / 2, h * 0.53);
    return;
  }
  g.fillStyle = "#3c4450";
  g.font = `800 ${w * 0.3}px system-ui, sans-serif`;
  g.fillText(String(n + 1), w * 0.15, h * 0.13);
  if (suit === 0) {
    g.font = `700 ${w * 0.5}px ${HAN}`;
    g.fillStyle = INK;
    g.fillText(NUM[n], w * 0.55, h * 0.31);
    g.fillStyle = RED;
    g.fillText("萬", w * 0.55, h * 0.71);
    return;
  }
  g.save();
  g.translate(w * 0.14, h * 0.14);
  g.scale((w * 0.76) / 30, (h * 0.78) / 40);
  PIPS[n].forEach(([x, y], i) => {
    if (suit === 1) {
      const r = n ? 4.3 : 9.5;
      g.fillStyle = i % 2 ? RED : BLUE;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
      g.fillStyle = "#fffdf5";
      g.beginPath();
      g.arc(x, y, r * 0.38, 0, 7);
      g.fill();
    } else {
      const bw = n ? 4.2 : 6.5,
        bh = n > 5 ? 8 : n ? 10.5 : 26;
      g.fillStyle = n === 4 && i === 2 ? RED : GREEN;
      g.beginPath();
      g.roundRect(x - bw / 2, y - bh / 2, bw, bh, 1.8);
      g.fill();
    }
  });
  g.restore();
}
