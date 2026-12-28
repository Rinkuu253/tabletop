// Alat gambar pemandangan petak: menyebar benda, bentuk dasar, dan benda yang dipakai lebih dari satu petak.
// Satuannya sisi segi enam = 1, titik nol di tengah petak.

export type P = [x: number, y: number, s: number];
export const f = (n: number) => +n.toFixed(3);
/** Masih di dalam petak, `p` = jarak dari tepinya */
const inside = (x: number, y: number, p = 0.05) =>
  Math.abs(x) <= 0.823 - p && Math.abs(y) + Math.abs(x) * 0.577 <= 0.95 - p;
const noise = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Tempat angka dadu, dibiarkan kosong */
const token = (x: number, y: number, w: number) =>
  Math.abs(x) < 0.4 + w && y > 0.06 && y < 0.86;
/** Baris-baris benda dari belakang ke depan. `w` dan `h` = setengah lebar dan tinggi bendanya, `keep` = tempat yang boleh */
export function rows(
  seed: number,
  from: number,
  to: number,
  gapY: number,
  gapX: number,
  w: number,
  h: number,
  keep: (x: number, y: number) => boolean = () => true,
): P[][] {
  const out: P[][] = [];
  for (let y = from, r = 0; y <= to; y += gapY, r++) {
    const row: P[] = [];
    for (let x = -0.8 + (r % 2) * gapX * 0.5, k = 0; x <= 0.8; x += gapX, k++) {
      const n = seed * 91 + r * 17 + k,
        px = x + (noise(n) - 0.5) * gapX * 0.45,
        py = y + (noise(n + 0.5) - 0.5) * gapY * 0.3,
        s = 0.85 + noise(n + 0.25) * 0.35;
      if (
        inside(px - w * s, py) &&
        inside(px + w * s, py) &&
        inside(px, py - h * s) &&
        !token(px, py, w * s) &&
        keep(px, py)
      )
        row.push([f(px), f(py), f(s)]);
    }
    if (row.length) out.push(row);
  }
  return out;
}
export const all = (ps: P[], d: (x: number, y: number, s: number) => string) =>
  ps.map((p) => d(...p)).join("");
export const dot = (x: number, y: number, rx: number, ry = rx) =>
  `M${f(x - rx)} ${f(y)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0z`;
export const poly = (...xs: number[]) =>
  `M${xs.reduce((a, n, i) => a + (i ? (i % 2 ? " " : "L") : "") + f(n), "")}z`;
/** Bidang dari garis bukit `ridge` (kiri ke kanan) sampai tepi bawah petak */
export const slope = (ridge: string) => `M-.823 ${ridge}V.475L0 .95-.823 .475z`;

export const shade = (ps: P[], w: number) => (
  <path
    d={all(ps, (x, y, s) => dot(x + 0.03, y, w * s, w * s * 0.32))}
    fill="#10141c"
    fillOpacity=".22"
    stroke="none"
  />
);
/** Cemara bertingkat dua, sisi kirinya kena matahari */
export const Pines = ({
  ps,
  dark,
  lit,
}: {
  ps: P[];
  dark: string;
  lit: string;
}) => (
  <>
    {shade(ps, 0.11)}
    <path
      d={all(ps, (x, y, s) =>
        poly(
          x - 0.11 * s,
          y,
          x - 0.05 * s,
          y - 0.12 * s,
          x - 0.085 * s,
          y - 0.12 * s,
          x,
          y - 0.31 * s,
          x + 0.085 * s,
          y - 0.12 * s,
          x + 0.05 * s,
          y - 0.12 * s,
          x + 0.11 * s,
          y,
        ),
      )}
      fill={dark}
    />
    <path
      d={all(ps, (x, y, s) =>
        poly(
          x - 0.09 * s,
          y - 0.015 * s,
          x - 0.03 * s,
          y - 0.12 * s,
          x - 0.065 * s,
          y - 0.13 * s,
          x,
          y - 0.29 * s,
          x - 0.005 * s,
          y - 0.015 * s,
        ),
      )}
      fill={lit}
      stroke="none"
    />
  </>
);
/** Pohon bundar; `fruit` = warna buahnya */
export const Crowns = ({
  ps,
  dark,
  lit,
  fruit,
  tall = 1,
}: {
  ps: P[];
  dark: string;
  lit: string;
  fruit?: string;
  tall?: number;
}) => (
  <>
    {shade(ps, 0.12)}
    <path
      d={all(ps, (x, y, s) => `M${x} ${y}V${f(y - 0.1 * s)}`)}
      stroke="#5d3a1e"
      strokeWidth=".04"
    />
    <path
      d={all(ps, (x, y, s) =>
        dot(x, y - 0.17 * s * tall, 0.115 * s, 0.115 * s * tall),
      )}
      fill={dark}
    />
    <path
      d={all(ps, (x, y, s) =>
        dot(x - 0.03 * s, y - 0.2 * s * tall, 0.07 * s, 0.07 * s * tall),
      )}
      fill={lit}
      stroke="none"
    />
    {fruit && (
      <path
        d={all(
          ps,
          (x, y, s) =>
            dot(x + 0.05 * s, y - 0.13 * s * tall, 0.022 * s) +
            dot(x - 0.055 * s, y - 0.14 * s * tall, 0.022 * s) +
            dot(x + 0.01 * s, y - 0.23 * s * tall, 0.022 * s) +
            dot(x + 0.07 * s, y - 0.21 * s * tall, 0.02 * s),
        )}
        fill={fruit}
        strokeWidth=".008"
      />
    )}
  </>
);
export const Hut = ({
  x,
  y,
  s = 1,
  roof = "#b5552e",
}: {
  x: number;
  y: number;
  s?: number;
  roof?: string;
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-.12 0V-.1H.12V0z" fill="#e8cf9c" />
    <path d="M-.03 0V-.07H.04V0z" fill="#4a2f1b" stroke="none" />
    <path d="M-.17-.09L-.09-.22H.09L.17-.09z" fill={roof} />
  </g>
);

export const Logs = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-.18 0H.1V-.08H-.18zM-.14-.08H.06V-.16H-.14z" fill="#a4682f" />
    <path d={dot(0.1, -0.04, 0.042) + dot(0.06, -0.12, 0.042)} fill="#eac48c" />
  </g>
);
// ---------- batu ----------
export interface Quarry {
  sky: string;
  top: string;
  topDark: string;
  low: string;
  lowDark: string;
  line: string;
  rock: string;
  shine: string;
  block: string;
}
const STONE: Quarry = {
  sky: "#cfc4b2",
  top: "#a69a88",
  topDark: "#8c8172",
  low: "#bfb3a0",
  lowDark: "#9b8f7e",
  line: "#7b7062",
  rock: "#9a8f80",
  shine: "#e4dccd",
  block: "#d9cfbe",
};
export const Batu = ({ v, c = STONE }: { v: number; c?: Quarry }) => {
  const rocks = rows(17 + v, 0.18, 0.84, 0.2, 0.24, 0.09, 0.12).flat();
  return (
    <>
      <path
        d="M-.79-.42L-.52-.62-.4-.55-.16-.8 .1-.76 .3-.6 .5-.63 .79-.44V-.1H-.79z"
        fill={c.sky}
        stroke="none"
      />
      {/* Undakan galian */}
      <path d="M-.7-.2L-.5-.5-.18-.62 .16-.58 .5-.46 .7-.2z" fill={c.top} />
      <path
        d="M-.7-.2L-.5-.5-.18-.62-.1-.4-.3-.2z"
        fill={c.topDark}
        stroke="none"
      />
      <path d="M-.79 .06L-.7-.2H.7L.79 .06z" fill={c.low} />
      <path d="M-.79 .06L-.7-.2H-.3L-.4 .06z" fill={c.lowDark} stroke="none" />
      <path
        d="M-.38-.46L-.1-.5M.05-.42L.4-.38M-.5-.32H-.1M.1-.28H.52M-.6-.1H-.35M-.1-.1H.2M.35-.06H.62"
        fill="none"
        stroke={c.line}
        strokeWidth=".024"
      />
      {v ? (
        <g>
          <path
            d="M.34-.2V-.62M.34-.62L.02-.5M.34-.62L.5-.2M.04-.5V-.34"
            fill="none"
            stroke="#6b4423"
            strokeWidth=".04"
          />
          <path d="M-.05-.34H.13V-.22H-.05z" fill="#e3dac9" />
        </g>
      ) : (
        <path
          d="M-.28-.2L-.2-.52M-.17-.2L-.09-.52M-.26-.27H-.15M-.24-.35H-.13M-.22-.43H-.11"
          fill="none"
          stroke="#6b4423"
          strokeWidth=".03"
        />
      )}
      {shade(rocks, 0.11)}
      <path
        d={all(rocks, (x, y, s) =>
          poly(
            x - 0.1 * s,
            y,
            x - 0.09 * s,
            y - 0.09 * s,
            x - 0.02 * s,
            y - 0.14 * s,
            x + 0.08 * s,
            y - 0.1 * s,
            x + 0.1 * s,
            y,
          ),
        )}
        fill={c.rock}
      />
      <path
        d={all(rocks, (x, y, s) =>
          poly(
            x - 0.09 * s,
            y - 0.09 * s,
            x - 0.02 * s,
            y - 0.14 * s,
            x + 0.08 * s,
            y - 0.1 * s,
            x,
            y - 0.06 * s,
          ),
        )}
        fill={c.shine}
        stroke="none"
      />
      {/* Balok yang sudah dipahat */}
      <g transform={`translate(${v ? -0.56 : 0.56} .16)`}>
        <path
          d="M-.16 0V-.1H0V0zM.01 0V-.1H.17V0zM-.08-.1V-.2H.08V-.1z"
          fill={c.block}
        />
        <path d="M-.16-.1H.17M-.08-.2H.08" stroke="#fff" strokeWidth=".018" />
      </g>
    </>
  );
};
