// Kelereng dan papan bintang halma. Satu satuan = jarak antar lubang.
import { HOLES } from "../../server/src/halma-board";

const H = Math.sqrt(3) / 2;
/** Letak lubang di layar setelah papan diputar `turn` x 60 derajat, supaya sudutmu selalu di bawah */
export function place(h: number, turn = 0): [number, number] {
  const [x0, , z0] = HOLES[h],
    x = x0 + z0 / 2,
    y = z0 * H,
    a = (turn * Math.PI) / 3,
    c = Math.cos(a),
    s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}
/** Warna tiap kursi: dasar, terang, gelap, dan namanya */
export const MARBLES = [
  ["#d9381e", "#ff8f75", "#8a1b08", "merah"],
  ["#2a6fd0", "#86b9ff", "#123f82", "biru"],
  ["#2b9150", "#83dca0", "#115129", "hijau"],
  ["#f2b01e", "#ffe28a", "#a06a00", "kuning"],
  ["#f4f1ea", "#ffffff", "#a39d90", "putih"],
  ["#343a48", "#8892a8", "#10131b", "hitam"],
] as const;
export const Paints = () => (
  <defs>
    {MARBLES.map(([c, hi, lo], i) => (
      <radialGradient key={i} id={`hl${i}`} cx=".36" cy=".3" r=".8">
        <stop offset="0" stopColor={hi} />
        <stop offset=".42" stopColor={c} />
        <stop offset="1" stopColor={lo} />
      </radialGradient>
    ))}
  </defs>
);
export const Marble = ({ c, r = 0.4 }: { c: number; r?: number }) => (
  <>
    <ellipse cx=".05" cy=".12" rx={r} ry={r * 0.95} fill="rgb(40 16 0 / .38)" />
    <circle r={r} fill={`url(#hl${c})`} />
    <ellipse
      cx={-r * 0.33}
      cy={-r * 0.42}
      rx={r * 0.26}
      ry={r * 0.17}
      fill="#fff"
      opacity=".8"
      transform={`rotate(-30 ${-r * 0.33} ${-r * 0.42})`}
    />
  </>
);

/** Segitiga sudut ke-k (searah jarum jam dari bawah) */
export const cornerPath = (k: number) => {
  const p = (r: number, deg: number) => {
    const a = ((90 + deg) * Math.PI) / 180;
    return `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`;
  };
  return `M${p(8 * H, k * 60)}L${p(4, k * 60 + 30)}L${p(4, k * 60 - 30)}z`;
};
export const STAR =
  Array.from({ length: 6 }, (_, k) => cornerPath(k)).join("") +
  `M${Array.from({ length: 6 }, (_, k) => {
    const a = ((120 + k * 60) * Math.PI) / 180;
    return `${(Math.cos(a) * 4).toFixed(3)} ${(Math.sin(a) * 4).toFixed(3)}`;
  }).join("L")}z`;
