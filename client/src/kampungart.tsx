// Gambar Bangun Kampung: ubin, warga, dan kotaknya di halaman depan. Semua digambar sendiri. Satu ubin = 100 x 100.
import { hatOf } from "./kosmetikgame";
import { memo, type CSSProperties, type ReactNode } from "react";
import { spin, SPOT, TILES, type Placed } from "../../server/src/kampung-tiles";

const INK = "#3a2413",
  GRASS = "#a5c95c";
/** Warna warga menurut kursi: baju, topi, dan namanya */
export const FOLK = [
  ["#d9381e", "#ffb199"],
  ["#2360c4", "#a9cbff"],
  ["#f2b01e", "#fff0b8"],
  ["#7a3596", "#e0b3f2"],
  ["#1c2230", "#b9c2d4"],
] as const;

/* ---------- tanah kampung ---------- */
/** [isi, pagar] untuk bagian kampung menurut tepinya, sebelum diputar */
const YARD: Record<string, [string, string]> = {
  "0": ["M0 0C20 36 80 36 100 0Z", "M0 0C20 36 80 36 100 0"],
  "2": ["M100 100C80 64 20 64 0 100Z", "M100 100C80 64 20 64 0 100"],
  "3": ["M0 100C36 80 36 20 0 0Z", "M0 100C36 80 36 20 0 0"],
  "0,3": ["M100 0C76 32 32 76 0 100V0Z", "M100 0C76 32 32 76 0 100"],
  "1,3": [
    "M0 0C30 24 70 24 100 0V100C70 76 30 76 0 100Z",
    "M0 0C30 24 70 24 100 0M100 100C70 76 30 76 0 100",
  ],
  "0,1,3": ["M0 0H100V100C72 68 28 68 0 100Z", "M100 100C72 68 28 68 0 100"],
  "0,1,2,3": ["M0 0H100V100H0Z", ""],
};
type At = [number, number];
/** Letak rumah menurut tepi kampungnya */
const HOMES: Record<string, At[]> = {
  "0": [
    [27, 13],
    [73, 13],
  ],
  "2": [
    [27, 91],
    [73, 91],
  ],
  "3": [
    [13, 30],
    [13, 76],
  ],
  "0,3": [
    [58, 14],
    [14, 62],
    [52, 39],
  ],
  "1,3": [
    [20, 40],
    [80, 38],
    [30, 66],
    [70, 66],
  ],
  "0,1,3": [
    [18, 22],
    [82, 22],
    [18, 56],
    [82, 56],
    [50, 62],
  ],
  "0,1,2,3": [
    [20, 22],
    [80, 22],
    [20, 60],
    [80, 60],
    [50, 84],
    [50, 20],
  ],
};
/** Jalan tiap macam ubin, dan simpangnya */
const ROAD: Record<number, [string, At?]> = {
  0: ["M0 50Q50 76 100 50"],
  2: ["M50 100V64"],
  3: ["M50 0V100"],
  4: ["M50 100Q50 50 0 50"],
  5: ["M0 50H100M50 50V100", [50, 50]],
  6: ["M0 50H100M50 0V100", [50, 50]],
  8: ["M50 100Q50 56 100 50"],
  9: ["M50 100Q50 56 0 50"],
  10: ["M0 50Q28 62 50 62Q72 62 100 50M50 62V100", [50, 62]],
  15: ["M50 100Q56 56 100 50"],
  16: ["M50 100Q56 56 100 50"],
  21: ["M50 100V74"],
  22: ["M50 100V74"],
  24: ["M50 0V100"],
  25: ["M50 100Q50 50 0 50"],
};
const WELL: Record<number, At> = {
  14: [28, 54],
  16: [28, 54],
  18: [50, 24],
  20: [50, 14],
  22: [50, 14],
  23: [50, 50],
};
/** Pohon kecil di tempat yang kosong */
const BUSH: Record<number, At[]> = {
  1: [
    [86, 14],
    [14, 14],
  ],
  2: [[86, 16]],
  3: [[78, 82]],
  4: [[84, 78]],
  7: [
    [18, 78],
    [84, 58],
  ],
  8: [[24, 88]],
  9: [[84, 86]],
  13: [[88, 60]],
  14: [[60, 88]],
  25: [[84, 78]],
  26: [[84, 82]],
};

const House = ({
  x,
  y,
  c = "#cf4a2a",
}: {
  x: number;
  y: number;
  c?: string;
}) => (
  <g
    transform={`translate(${x} ${y})`}
    stroke={INK}
    strokeWidth="1.6"
    strokeLinejoin="round"
  >
    <path d="M-9-2H9V9H-9Z" fill="#fff3d6" />
    <path d="M-2.500 9V2H2.500V9" fill="#7a4a22" />
    <path d="M-13 0L-7-9H7L13 0Z" fill={c} />
    <path d="M-7-9L-4-12H4L7-9" fill={c} />
  </g>
);
const Bush = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-1.500 0H1.500V8H-1.500Z" fill="#6b4320" />
    <circle
      cy="-3"
      r="7.500"
      fill="#3f8a45"
      stroke="#24592c"
      strokeWidth="1.500"
    />
    <circle cx="-2.500" cy="-5.500" r="2.200" fill="#76bd63" />
  </g>
);
const Well = ({ x, y }: { x: number; y: number }) => (
  <g
    transform={`translate(${x} ${y})`}
    stroke={INK}
    strokeWidth="1.600"
    strokeLinejoin="round"
  >
    <path d="M-8-8V4M8-8V4" />
    <path d="M-11-7L0-15 11-7Z" fill="#2f86b8" />
    <path d="M-9 2V9Q0 14 9 9V2Z" fill="#c9cdd3" />
    <ellipse cy="2" rx="9" ry="4" fill="#5cc0ea" />
  </g>
);
const Hall = ({ x, y }: { x: number; y: number }) => (
  <g
    transform={`translate(${x} ${y})`}
    stroke={INK}
    strokeWidth="2"
    strokeLinejoin="round"
  >
    <path d="M-28 16H28V22H-28Z" fill="#d8c7a4" />
    <path d="M-22-2H22V16H-22Z" fill="#fff3d6" />
    <path d="M-15 0V16M-6 0V16M6 0V16M15 0V16" strokeWidth="2.600" />
    <path d="M-31 1L-15-10H15L31 1Z" fill="#8c3f1f" />
    <path d="M-14-10L-7-25H7L14-10Z" fill="#b8552b" />
    <path d="M0-25V-40" strokeWidth="1.800" />
    <path d="M0-40H14V-36H0Z" fill="#d9381e" strokeWidth="1" />
    <path d="M0-36H14V-32H0Z" fill="#fff" strokeWidth="1" />
  </g>
);
const Banyan = ({ x, y }: { x: number; y: number }) => (
  <g
    transform={`translate(${x} ${y})`}
    stroke="#1f4a25"
    strokeWidth="2"
    strokeLinejoin="round"
  >
    <ellipse cy="27" rx="25" ry="6" fill="rgb(40 60 10 / .3)" stroke="none" />
    <path d="M-8 0L-14 27H-5L0 14 5 27H14L8 0Z" fill="#7d5128" stroke={INK} />
    <path d="M-19 0V16M-13 2V12M14 2V14M20 0V11" stroke="#7d5128" />
    <path
      d="M-30-4C-36-20-20-26-16-25-12-38 12-38 16-26 32-26 36-10 28-3 20 6-22 6-30-4Z"
      fill="#2f7a3a"
    />
    <path
      d="M-20-12C-16-20-8-20-6-14M2-22C8-27 16-22 15-17M8-7C14-12 21-10 22-6"
      fill="none"
      stroke="#6cb35c"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </g>
);
const Stall = ({ x, y }: { x: number; y: number }) => (
  <g
    transform={`translate(${x} ${y})`}
    stroke={INK}
    strokeWidth="1.600"
    strokeLinejoin="round"
  >
    <path d="M-12-3V11H12V-3" fill="#fff3d6" />
    <path d="M-12 4H12V11H-12Z" fill="#a8652f" />
    <path d="M-15-3L-12-13H12L15-3Z" fill="#fff" />
    <path
      d="M-15-3L-12-13H-7L-9-3ZM-3-3L-2-13H3L3-3ZM9-3L7-13H12L15-3Z"
      fill="#2b8fb8"
      strokeWidth="0"
    />
    <path d="M-15-3L-12-13H12L15-3Z" fill="none" />
  </g>
);

/** Satu ubin di kotak 0..100. Tanahnya diputar, rumah dan pohonnya selalu tegak */
export const Tile = memo(function Tile({ k, r }: { k: number; r: number }) {
  const { feats, prop } = TILES[k],
    yards = feats.filter((f) => f.t === "k").map((f) => f.e.join()),
    road = ROAD[k];
  const put = (p: At) => {
    const [x, y] = spin(p, r);
    return { x, y };
  };
  const stand: { y: number; el: ReactNode }[] = [];
  const add = (p: At, el: (at: { x: number; y: number }) => ReactNode) => {
    const at = put(p);
    stand.push({ y: at.y, el: el(at) });
  };
  yards.forEach((e) =>
    HOMES[e].forEach((p, i) =>
      add(p, (at) => (
        <House
          key={`${e}${i}`}
          {...at}
          c={i % 3 === 1 ? "#b5602b" : undefined}
        />
      )),
    ),
  );
  if (WELL[k]) add(WELL[k], (at) => <Well key="w" {...at} />);
  if (feats.some((f) => f.t === "b"))
    stand.push({ y: 50, el: <Hall key="b" x={50} y={48} /> });
  if (prop === "beringin")
    stand.push({ y: 50, el: <Banyan key="t" x={50} y={50} /> });
  if (prop === "warung")
    add(k === 24 ? [28, 28] : [68, 34], (at) => <Stall key="s" {...at} />);
  BUSH[k]?.forEach((p, i) => add(p, (at) => <Bush key={`p${i}`} {...at} />));
  return (
    <g>
      <rect width="100" height="100" fill={GRASS} />
      <g transform={`rotate(${90 * r} 50 50)`}>
        <path
          d="M6 20Q24 14 42 20M58 30Q76 24 94 30M6 42Q24 36 42 42M58 78Q76 72 94 78M8 70Q24 64 40 70M10 90Q26 84 42 90M60 94Q76 88 92 94"
          fill="none"
          stroke="#7fae3c"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
        {road && (
          <>
            <path d={road[0]} fill="none" stroke="#a87b43" strokeWidth="17" />
            <path d={road[0]} fill="none" stroke="#f7e6bd" strokeWidth="12" />
            {road[1] && (
              <circle
                cx={road[1][0]}
                cy={road[1][1]}
                r="11"
                fill="#f7e6bd"
                stroke="#a87b43"
                strokeWidth="2.500"
              />
            )}
          </>
        )}
        {yards.map((e) => (
          <g key={e}>
            <path d={YARD[e][0]} fill="#e3a867" />
            <path
              d={YARD[e][1]}
              fill="none"
              stroke="#6b3f1a"
              strokeWidth="4.500"
            />
            <path
              d={YARD[e][1]}
              fill="none"
              stroke="#f0cd8e"
              strokeWidth="2"
              strokeDasharray="3 3"
            />
          </g>
        ))}
      </g>
      {stand.sort((a, b) => a.y - b.y).map((x) => x.el)}
      <rect
        x=".6"
        y=".6"
        width="98.800"
        height="98.800"
        fill="none"
        stroke="#4d6b1f"
        strokeOpacity=".55"
        strokeWidth="1.200"
      />
    </g>
  );
});

/** Warga bercaping di titik (0, 0) */
export const Folk = ({
  c,
  s = 1,
  hat,
}: {
  c: number;
  s?: number;
  hat?: string;
}) => (
  <g transform={`scale(${s})`} strokeLinejoin="round">
    <g stroke="#fff" strokeWidth="7" fill="#fff">
      <path d="M-10 15C-10 3-5-1 0-1S10 3 10 15Z" />
      {!hatOf(hat) && <path d="M-15-6L0-18 15-6Z" />}
      {hatOf(hat) && <circle cy="-4" r="6" />}
    </g>
    <path
      d="M-10 15C-10 3-5-1 0-1S10 3 10 15Z"
      fill={FOLK[c][0]}
      stroke={INK}
      strokeWidth="1.800"
    />
    <circle cy="-4" r="5.500" fill="#f0c090" stroke={INK} strokeWidth="1.500" />
    {hatOf(hat) ? (
      <g dangerouslySetInnerHTML={{ __html: hatOf(hat)! }} />
    ) : (
      <path
        d="M-15-6L0-18 15-6Q0-2-15-6Z"
        fill={FOLK[c][1]}
        stroke={INK}
        strokeWidth="1.800"
      />
    )}
  </g>
);
/** Letak warga bagian f di dalam ubinnya */
export const folkAt = (t: Placed, f: number): At => spin(SPOT[t.k][f], t.r);

/** Potongan peta untuk panduan. [macam, x, y, putaran, bagian yang dijaga, warna] */
export function Scrap({
  tiles,
  label,
  w,
}: {
  tiles: [number, number, number, number, number?, number?][];
  label: string;
  w?: number;
}) {
  const xs = tiles.map((t) => t[1]),
    ys = tiles.map((t) => t[2]),
    x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    cols = Math.max(...xs) - x0 + 1,
    rows = Math.max(...ys) - y0 + 1;
  return (
    <svg
      className="km-scrap"
      viewBox={`${x0 * 100 - 2} ${y0 * 100 - 2} ${cols * 100 + 4} ${rows * 100 + 4}`}
      style={{ width: w ?? cols * 78 }}
      role="img"
      aria-label={label}
    >
      {tiles.map(([k, x, y, r], i) => (
        <g key={i} transform={`translate(${x * 100} ${y * 100})`}>
          <Tile k={k} r={r} />
        </g>
      ))}
      {tiles.map(([k, x, y, r, f, c = 0], i) => {
        if (f === undefined) return null;
        const [a, b] = folkAt({ k, x, y, r }, f);
        return (
          <g key={i} transform={`translate(${x * 100 + a} ${y * 100 + b})`}>
            <Folk c={c} />
          </g>
        );
      })}
    </svg>
  );
}

/** Kotak di halaman depan */
export const KampungTile = () => (
  <g transform="rotate(-10 100 100) translate(4 2)">
    <g stroke="#2f4a16" strokeWidth="3">
      <rect
        x="-54"
        y="-62"
        width="300"
        height="100"
        fill="#bcd97a"
        stroke="none"
      />
      <g transform="translate(-50 36)">
        <Tile k={3} r={1} />
      </g>
      <g transform="translate(-50 -64)">
        <Tile k={7} r={1} />
      </g>
      <g transform="translate(50 -64)">
        <Tile k={19} r={2} />
      </g>
      <g transform="translate(150 -64)">
        <Tile k={13} r={3} />
      </g>
      <g transform="translate(50 36)">
        <Tile k={0} r={0} />
      </g>
      <g transform="translate(-50 136)">
        <Tile k={7} r={2} />
      </g>
      <g transform="translate(150 136)">
        <Tile k={1} r={0} />
      </g>
      <g transform="translate(50 136)">
        <Tile k={26} r={0} />
      </g>
    </g>
    <g transform="translate(100 66)">
      <Folk c={0} s={1.5} />
    </g>
    <g
      className="mv"
      style={
        {
          "--to": "translate(-14px, 12px) rotate(-7deg)",
          "--o": "205px 90px",
        } as CSSProperties
      }
    >
      <g transform="translate(158 30) rotate(8 50 50)">
        <rect x="3" y="6" width="100" height="100" fill="rgb(30 40 10 / .35)" />
        <Tile k={4} r={0} />
        <rect
          width="100"
          height="100"
          fill="none"
          stroke="#fff"
          strokeWidth="4"
        />
      </g>
    </g>
  </g>
);
