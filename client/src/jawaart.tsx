// Bidak Macanan dan Surakarta, dan gambar papannya. Satu satuan = jarak antar titik.
import { LINES, POINTS } from "../../server/src/macanan-board";
import { TRACKS } from "../../server/src/surakarta-board";

/** Wajah macan loreng dilihat dari atas, jari-jari r */
export const Macan = ({ r = 0.36 }: { r?: number }) => (
  <g transform={`scale(${r / 50})`}>
    <ellipse cx="5" cy="12" rx="50" ry="47" fill="rgb(40 16 0 / .35)" />
    <circle
      cx="-30"
      cy="-32"
      r="17"
      fill="#e8761c"
      stroke="#3a1c05"
      strokeWidth="6"
    />
    <circle
      cx="30"
      cy="-32"
      r="17"
      fill="#e8761c"
      stroke="#3a1c05"
      strokeWidth="6"
    />
    <circle cx="-30" cy="-32" r="7" fill="#f6c9a0" />
    <circle cx="30" cy="-32" r="7" fill="#f6c9a0" />
    <circle r="45" cy="3" fill="#f28b22" stroke="#3a1c05" strokeWidth="6" />
    <path
      d="M0-40V-20M-18-37L-11-20M18-37L11-20M-43-6L-27-2M-43 14L-28 11M43-6L27-2M43 14L28 11"
      stroke="#3a1c05"
      strokeWidth="7"
      strokeLinecap="round"
      fill="none"
    />
    <ellipse cy="22" rx="24" ry="18" fill="#fdf0da" />
    <ellipse cx="-16" cy="-4" rx="8" ry="9" fill="#ffe14d" />
    <ellipse cx="16" cy="-4" rx="8" ry="9" fill="#ffe14d" />
    <ellipse cx="-15" cy="-3" rx="3" ry="7" fill="#201204" />
    <ellipse cx="15" cy="-3" rx="3" ry="7" fill="#201204" />
    <path d="M-8 13H8L0 22z" fill="#3a1c05" />
    <path
      d="M0 21V28M-10 32Q0 26 10 32"
      stroke="#3a1c05"
      strokeWidth="4"
      fill="none"
      strokeLinecap="round"
    />
  </g>
);
/** Orang bercaping dilihat dari atas */
export const Orang = ({ r = 0.27 }: { r?: number }) => (
  <g transform={`scale(${r / 50})`}>
    <ellipse cx="6" cy="13" rx="50" ry="47" fill="rgb(40 16 0 / .35)" />
    <circle r="49" fill="#1f6f78" stroke="#0b3035" strokeWidth="7" />
    <circle cy="-3" r="34" fill="#f2cf7a" stroke="#8a5a10" strokeWidth="5" />
    <path
      d="M0-37L0 31M-34-3H34M-24-27L24 21M24-27L-24 21"
      stroke="#b98526"
      strokeWidth="3.500"
    />
    <circle cy="-3" r="7" fill="#8a5a10" />
  </g>
);
export const MacananLines = () => (
  <g className="mc-lines">
    {LINES.map((l, i) => {
      const [a, b] = [POINTS[l[0]], POINTS[l[l.length - 1]]];
      return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
    })}
    {POINTS.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r=".085" />
    ))}
  </g>
);

/** Batu bundar Surakarta: 1 = putih gading, 2 = hijau lumut */
const STONE = [
  ["#fbf3e0", "#ffffff", "#b9a47c"],
  ["#2f7d5b", "#6fc49a", "#0f3d2a"],
] as const;
export const Batu = ({ side, r = 0.34 }: { side: number; r?: number }) => {
  const [c, hi, lo] = STONE[side - 1];
  return (
    <g>
      <ellipse
        cx=".05"
        cy=".11"
        rx={r}
        ry={r * 0.95}
        fill="rgb(20 10 0 / .4)"
      />
      <circle r={r} fill={c} stroke={lo} strokeWidth={r * 0.14} />
      <circle
        r={r * 0.55}
        fill="none"
        stroke={hi}
        strokeWidth={r * 0.12}
        opacity=".8"
      />
      <circle
        cx={-r * 0.34}
        cy={-r * 0.38}
        r={r * 0.17}
        fill="#fff"
        opacity=".75"
      />
    </g>
  );
};

type XY = [number, number];
/** Titik-titik halus sepanjang lintasan makan, termasuk putaran di sudut; dalam koordinat papan */
export function trace(
  route: { p: number; loop?: { cx: number; cy: number; r: number } }[],
): XY[] {
  const at = (p: number): XY => [p % 6, Math.floor(p / 6)],
    out: XY[] = [at(route[0].p)];
  for (let i = 1; i < route.length; i++) {
    const { p, loop } = route[i];
    if (loop) {
      const from = out[out.length - 1],
        to = at(p),
        a = Math.atan2(from[1] - loop.cy, from[0] - loop.cx),
        b = Math.atan2(to[1] - loop.cy, to[0] - loop.cx);
      // Selalu lewat jalan yang panjang: tiga perempat lingkaran di luar papan
      let turn = b - a;
      turn += turn > 0 ? -2 * Math.PI : 2 * Math.PI;
      if (Math.abs(turn) < Math.PI)
        turn += turn > 0 ? -2 * Math.PI : 2 * Math.PI;
      for (let k = 1; k < 24; k++)
        out.push([
          loop.cx + loop.r * Math.cos(a + (turn * k) / 24),
          loop.cy + loop.r * Math.sin(a + (turn * k) / 24),
        ]);
    }
    out.push(at(p));
  }
  return out;
}
/** Garis-garis papan Surakarta: kotak 6x6 dan lingkaran sudutnya, tiap lintasan warnanya sendiri */
export const SurakartaLines = () => (
  <g className="sk-lines">
    <path d={[0, 5].map((i) => `M0 ${i}H5M${i} 0V5`).join("")} />
    {TRACKS.map((t, i) => (
      <path
        key={i}
        className={`t${i}`}
        d={`M${trace([...t, t[0]])
          .map((p) => `${+p[0].toFixed(3)} ${+p[1].toFixed(3)}`)
          .join("L")}`}
      />
    ))}
    {Array.from({ length: 36 }, (_, p) => (
      <circle key={p} cx={p % 6} cy={Math.floor(p / 6)} r=".09" />
    ))}
  </g>
);
