// Gambar Kereta Nusantara: muatan, gerbong, peta, dan kotaknya di halaman depan. Semua digambar sendiri.
import type { CSSProperties, ReactNode } from "react";
import { carOf } from "./kosmetikgame";
import {
  CITIES,
  LAUT,
  LINES,
  MASINIS,
  MUATAN,
} from "../../server/src/kereta-map";

const INK = "#10141c",
  PAPER = "#fffaf0",
  YELLOW = "#ffc23d";
const line = {
  stroke: INK,
  strokeWidth: 5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Isi tiap gerbong, kanvas 100x100 */
const CARGO: ReactNode[] = [
  <>
    <path
      d="M50 26C24 14 6 32 8 56 10 80 30 92 50 92S90 80 92 56C94 32 76 14 50 26z"
      fill="#e8452e"
      {...line}
    />
    <path
      d="M50 28L30 18 40 32 24 38 44 40 50 54 56 40 76 38 60 32 70 18z"
      fill="#3f9a3c"
      {...line}
      strokeWidth="4"
    />
    <path
      d="M20 56Q20 72 32 80"
      fill="none"
      stroke="#ffb3a4"
      strokeWidth="6"
      strokeLinecap="round"
    />
  </>,
  <>
    <path
      d="M50 6C70 14 74 44 68 74 62 92 38 92 32 74 26 44 30 14 50 6z"
      fill="#ffc62b"
      {...line}
    />
    <path
      d="M50 14V84M40 20V80M60 20V80M34 32H66M31 46H69M32 60H68M36 74H64"
      stroke="#c98500"
      strokeWidth="3.5"
    />
    <path
      d="M50 94C26 94 14 70 18 44 34 56 42 74 50 94zM50 94C74 94 86 70 82 44 66 56 58 74 50 94z"
      fill="#55a63f"
      {...line}
    />
  </>,
  <>
    <path d="M50 94V44" {...line} strokeWidth="7" />
    <path
      d="M50 50C34 38 36 16 50 4 64 16 66 38 50 50z"
      fill="#8bd05f"
      {...line}
    />
    <path
      d="M48 68C30 72 12 60 6 40 28 36 44 46 48 68z"
      fill="#4fae48"
      {...line}
    />
    <path
      d="M52 68C70 72 88 60 94 40 72 36 56 46 52 68z"
      fill="#4fae48"
      {...line}
    />
    <path d="M50 14V40M16 46L40 62M84 46L60 62" stroke={INK} strokeWidth="3" />
  </>,
  <>
    <path
      d="M24 34C10 60 12 92 24 92H76C88 92 90 60 76 34z"
      fill="#f3f7fb"
      {...line}
    />
    <path
      d="M24 34Q50 46 76 34L84 12Q70 20 62 10 50 20 38 10 30 20 16 12z"
      fill="#dbe7f3"
      {...line}
    />
    <path
      d="M26 34H74"
      stroke="#d8341f"
      strokeWidth="7"
      strokeLinecap="round"
    />
    <path
      d="M38 58l8-6 8 6v10l-8 6-8-6zM56 72l6-4 6 4v7l-6 4-6-4z"
      fill="#8fc4ec"
      {...line}
      strokeWidth="3"
    />
  </>,
  <>
    <circle cx="50" cy="58" r="37" fill="#7b2f93" {...line} />
    <path
      d="M50 30C34 34 22 28 20 16 32 10 44 14 50 24 56 14 68 10 80 16 78 28 66 34 50 30z"
      fill="#74b04a"
      {...line}
    />
    <path d="M50 26V8" {...line} strokeWidth="8" />
    <path
      d="M24 58Q24 74 36 82"
      fill="none"
      stroke="#cf9be0"
      strokeWidth="6"
      strokeLinecap="round"
    />
  </>,
  <>
    <g transform="rotate(28 50 50)">
      <ellipse cx="50" cy="50" rx="31" ry="43" fill="#8a5426" {...line} />
      <path
        d="M52 8C34 28 68 58 48 92"
        fill="none"
        stroke={INK}
        strokeWidth="7"
        strokeLinecap="round"
      />
    </g>
    <path
      d="M22 66Q18 50 28 34"
      fill="none"
      stroke="#d9a066"
      strokeWidth="6"
      strokeLinecap="round"
    />
  </>,
  <>
    <path d="M14 96Q16 74 50 74T86 96z" fill="#1f4e79" {...line} />
    <path d="M28 40H72V56Q72 78 50 78T28 56z" fill="#e8b48a" {...line} />
    <path d="M18 40Q16 10 50 10T82 40z" fill="#1f4e79" {...line} />
    <path d="M16 40H84L78 48H22z" fill={INK} {...line} />
    <path d="M42 26H58" stroke={YELLOW} strokeWidth="8" strokeLinecap="round" />
    <path
      d="M38 66Q44 60 50 65 56 60 62 66"
      fill="none"
      stroke={INK}
      strokeWidth="6"
      strokeLinecap="round"
    />
    <circle cx="41" cy="55" r="3.500" fill={INK} />
    <circle cx="59" cy="55" r="3.500" fill={INK} />
  </>,
];
export const Cargo = ({ k }: { k: number }) => (
  <svg className="kt-cargo" viewBox="0 0 100 100" aria-hidden="true">
    {CARGO[k]}
  </svg>
);

const WOOD = "#7a4a26",
  BRASS = "#e0a83c",
  CREAM = "#f6e7c4",
  IRON = "#2b2a2e";
const Roda = ({ x, y = 97, r = 12 }: { x: number; y?: number; r?: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={IRON} stroke={INK} strokeWidth="3" />
    <path
      d={`M${x - r + 3} ${y}H${x + r - 3}M${x} ${y - r + 3}V${y + r - 3}`}
      stroke="#8d8a94"
      strokeWidth="2.500"
    />
    <circle cx={x} cy={y} r="3.500" fill={BRASS} />
  </g>
);
/** Satu gerbong kayu tampak samping; Masinis menempati lokomotif uap */
export function Gerbong({
  k,
  className = "",
}: {
  k: number;
  className?: string;
}) {
  const { c } = MUATAN[k],
    loco = k === MASINIS;
  return (
    <svg
      className={`kt-car ${className}`}
      viewBox="0 0 120 112"
      aria-hidden="true"
    >
      {loco ? (
        <g {...line} strokeWidth="4">
          <path d="M8 24H52V86H8z" fill="#8f2416" />
          <path d="M3 22H58" strokeWidth="9" />
          <path d="M52 44H100Q112 44 112 64T100 84H52z" fill="#1d4a3c" />
          <path d="M68 44V84M86 44V84" stroke={BRASS} strokeWidth="5" />
          <path d="M88 44L84 16H104L100 44z" fill={IRON} />
          <path d="M82 16H106" strokeWidth="7" />
          <circle cx="74" cy="38" r="8" fill={BRASS} />
          <path d="M6 84H104L118 98H96" fill={IRON} />
        </g>
      ) : (
        <g {...line} strokeWidth="4">
          <path d="M6 82H114V92H6z" fill={IRON} />
          <path d="M10 26H110V84H10z" fill={c} />
          <path
            d="M30 28V82M50 28V82M70 28V82M90 28V82"
            stroke="#000"
            strokeOpacity=".22"
            strokeWidth="3"
          />
          <path d="M4 28Q60 6 116 28z" fill={WOOD} />
          <path d="M0 88H8M112 88H120" strokeWidth="6" />
        </g>
      )}
      <circle
        cx={loco ? 31 : 60}
        cy="55"
        r="25"
        fill={CREAM}
        stroke={INK}
        strokeWidth="4"
      />
      <circle
        cx={loco ? 31 : 60}
        cy="55"
        r="20.500"
        fill="none"
        stroke={BRASS}
        strokeWidth="2"
      />
      <g transform={`translate(${loco ? 13 : 42} 37) scale(.36)`}>{CARGO[k]}</g>
      <Roda x={28} />
      <Roda x={90} />
    </svg>
  );
}

// ---------- peta ----------

export interface XY {
  x: number;
  y: number;
}
/** Ukuran kanvas peta: agak lebar, mendekati tempatnya di HP dan laptop */
export const MAP_W = 1300,
  MAP_H = 1000;
export const spot = (c: number): XY => ({
  x: (CITIES[c].x * MAP_W) / 100,
  y: (CITIES[c].y * MAP_H) / 100,
});
const CITY_R = 17;
/** Titik pada jalur; t dari 0 sampai 1 */
function point(l: number, t: number): XY & { deg: number } {
  const a = spot(LINES[l].a),
    b = spot(LINES[l].b),
    d = Math.hypot(b.x - a.x, b.y - a.y),
    bend = LINES[l].bend * 20;
  const c = {
      x: (a.x + b.x) / 2 - ((b.y - a.y) / d) * bend,
      y: (a.y + b.y) / 2 + ((b.x - a.x) / d) * bend,
    },
    u = 1 - t;
  const dx = 2 * u * (c.x - a.x) + 2 * t * (b.x - c.x),
    dy = 2 * u * (c.y - a.y) + 2 * t * (b.y - c.y);
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    deg: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}
/** Tempat rel di tiap jalur, dan titik-titik untuk mengenali ketukan. Dihitung sekali */
export const TRACK = LINES.map((x, l) => {
  const a = spot(x.a),
    b = spot(x.b),
    d = Math.hypot(b.x - a.x, b.y - a.y),
    end = (CITY_R + 7) / d,
    step = (1 - 2 * end) / x.n;
  const slots = Array.from({ length: x.n }, (_, i) => ({
    ...point(l, end + step * (i + 0.5)),
    w: Math.max(14, step * d - 7),
  }));
  return {
    slots,
    dots: Array.from({ length: 13 }, (_, i) =>
      point(l, 0.14 + (0.72 * i) / 12),
    ),
    path: Array.from({ length: 17 }, (_, i) => {
      const p = point(l, i / 16);
      return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }).join(""),
  };
});
/** Jalur terdekat dari satu titik di kanvas; null kalau lebih jauh dari `far` */
export function nearest(p: XY, far: number): number | null {
  let best: number | null = null,
    d = far;
  TRACK.forEach((t, l) => {
    for (const q of t.dots) {
      const v = Math.hypot(q.x - p.x, q.y - p.y);
      if (v < d) {
        d = v;
        best = l;
      }
    }
  });
  return best;
}
const LAND: { d: string; w?: number }[] = [
  {
    d: "M52 52C112 28 160 95 222 165 268 220 292 300 306 400 326 520 300 620 262 676 226 700 182 646 150 576 88 500 46 430 58 360 78 300 56 200 34 130 22 90 32 60 52 52z",
  },
  {
    d: "M150 762C168 722 260 734 330 738 400 706 446 718 482 748 546 730 624 740 634 790 640 850 584 898 540 936 470 972 380 950 300 956 220 940 146 850 150 762z",
  },
  {
    d: "M650 868C676 850 716 866 720 890 712 916 660 918 650 898 644 888 644 876 650 868z",
  },
  { d: "M752 896C772 884 806 888 812 900 804 912 766 914 752 908z" },
  { d: "M842 916C850 890 900 872 922 884 926 906 880 940 852 936z" },
  {
    d: "M342 336C330 256 396 236 420 164 440 74 532 60 546 122 566 204 612 256 602 344 602 430 582 520 542 604 510 642 446 612 428 542 398 480 344 432 342 336z",
  },
  {
    d: "M746 112L676 178 682 340 680 624M682 346L758 306M684 420L752 500",
    w: 74,
  },
  { d: "M786 462C792 436 846 432 860 458 862 492 800 502 786 478z" },
  {
    d: "M806 176C816 150 838 160 836 190 846 214 830 236 818 222 806 210 800 192 806 176z",
  },
  {
    d: "M832 214C872 176 960 196 1010 250V770C950 768 880 732 866 684 898 604 858 520 884 444 880 380 816 300 832 214z",
  },
];
const SEA = "#2f7f86",
  SEA_DEEP = "#24666f",
  FOAM = "#bfe3dc",
  COAST = "#7a5a33";
/** Warna tanah tiap pulau, urut sama dengan LAND */
const TINT = [
  "#dcd59a",
  "#f0d08c",
  "#e9c3a0",
  "#e9c3a0",
  "#e9c3a0",
  "#c9d9a0",
  "#efc6a6",
  "#dcc2d6",
  "#dcc2d6",
  "#bcd6b4",
];
const shape = (
  l: (typeof LAND)[number],
  color: string,
  more: number,
  i: number,
) => (
  <path
    key={i}
    d={l.d}
    stroke={color}
    strokeWidth={(l.w ?? 0) + more}
    strokeLinejoin="round"
    strokeLinecap="round"
    fill={l.w ? "none" : color}
  />
);
const Gunung = ({
  x,
  y,
  s = 1,
  smoke = false,
}: {
  x: number;
  y: number;
  s?: number;
  smoke?: boolean;
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M-34 20L-8-20H8L34 20z"
      fill="#9b7650"
      stroke={COAST}
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path d="M8-20L34 20H10L0-2z" fill="#7d5a3a" />
    <path d="M-8-20H8L13-12 6-7 0-13-6-7-13-12z" fill="#fff7e2" />
    {smoke && (
      <g className="kt-smoke" fill="#f4ecdc">
        {[
          [2, -28, 6],
          [10, -39, 8],
          [22, -48, 10],
        ].map(([cx, cy, r], i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            style={{ animationDelay: `${i * 0.5}s` }}
          />
        ))}
      </g>
    )}
  </g>
);
const Hutan = ({ x, y }: { x: number; y: number }) => (
  <g
    transform={`translate(${x} ${y})`}
    fill="#5e8a4c"
    stroke="#3d6436"
    strokeWidth="2.500"
  >
    {[
      [-15, 4],
      [15, 6],
      [0, -6],
    ].map(([cx, cy]) => (
      <g key={cx}>
        <path d={`M${cx} ${cy + 8}v10`} />
        <circle cx={cx} cy={cy} r="11" />
      </g>
    ))}
  </g>
);
const Nyiur = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g
    transform={`translate(${x} ${y}) scale(${s})`}
    fill="none"
    strokeLinecap="round"
  >
    <path d="M0 24Q6 6 1-12" stroke={COAST} strokeWidth="5" />
    <path
      d="M1-12Q-16-24-24-8M1-12Q-8-32-20-28M1-12Q10-32 24-24M1-12Q20-18 24-3"
      stroke="#3d7a40"
      strokeWidth="5"
    />
  </g>
);
/** Perahu pinisi */
const Pinisi = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g
    transform={`translate(${x} ${y}) scale(${s})`}
    stroke={INK}
    strokeWidth="3"
    strokeLinejoin="round"
  >
    <path d="M-40 8H42L26 28H-24z" fill="#8a4f28" />
    <path d="M-8 6V-44M18 6V-34" />
    <path
      d="M-10-42Q-36-20-34 2H-10zM-5-40Q14-24 12 0H-5zM21-30Q38-16 40 2H21z"
      fill="#fff4da"
    />
    <path d="M-52 34q12-9 24 0t24 0 24 0 24 0" fill="none" stroke={FOAM} />
  </g>
);
/** Laut, pulau, dan hiasannya; tidak pernah berubah */
export const Islands = () => (
  <g transform={`scale(${MAP_W / 1000} 1)`}>
    <path d="M-600-200H1600V1200H-600z" fill={SEA} />
    {/* Garis kedalaman seperti peta lama: cincin terang dan gelap bergantian di sekeliling pantai */}
    {[
      [FOAM, 66],
      [SEA, 58],
      [FOAM, 42],
      [SEA, 36],
      [FOAM, 22],
      [SEA_DEEP, 17],
    ].map(([c, more], k) => (
      <g key={k} opacity={k % 2 ? 1 : 0.6}>
        {LAND.map((l, i) => shape(l, c as string, more as number, i))}
      </g>
    ))}
    <g transform="translate(3 9)" opacity=".35">
      {LAND.map((l, i) => shape(l, INK, 8, i))}
    </g>
    <g>{LAND.map((l, i) => shape(l, COAST, 8, i))}</g>
    <g>{LAND.map((l, i) => shape(l, TINT[i], 0, i))}</g>
    <Gunung x={118} y={300} smoke />
    <Gunung x={190} y={520} s={0.75} />
    <Gunung x={252} y={858} s={0.8} smoke />
    <Gunung x={420} y={862} s={0.7} />
    <Gunung x={505} y={838} s={0.65} />
    <Gunung x={962} y={520} smoke />
    <Hutan x={470} y={285} />
    <Hutan x={462} y={470} />
    <Hutan x={545} y={215} />
    <Hutan x={935} y={330} />
    <Hutan x={950} y={650} />
    <Hutan x={96} y={175} />
    <Hutan x={266} y={610} />
    <Nyiur x={345} y={798} />
    <Nyiur x={828} y={205} s={0.7} />
    <Nyiur x={668} y={885} s={0.6} />
    <Pinisi x={70} y={700} />
    <Pinisi x={830} y={690} s={0.8} />
    <g
      stroke={FOAM}
      strokeWidth="4"
      fill="none"
      strokeLinecap="round"
      opacity=".8"
    >
      {[
        [300, 60],
        [620, 40],
        [320, 650],
        [600, 700],
        [780, 350],
        [90, 610],
        [300, 215],
        [590, 960],
      ].map(([x, y]) => (
        <path key={`${x}${y}`} d={`M${x} ${y}q11-11 22 0t22 0`} />
      ))}
    </g>
    {/* Mata angin */}
    <g transform="translate(922 94)">
      <circle r="46" fill="none" stroke={CREAM} strokeWidth="3" />
      <circle
        r="38"
        fill="none"
        stroke={CREAM}
        strokeWidth="1.500"
        strokeDasharray="3 6"
      />
      <path
        d="M0-62L11-11 0 0zM0 62L-11 11 0 0zM62 0L11 11 0 0zM-62 0L-11-11 0 0z"
        fill={CREAM}
      />
      <path
        d="M0-62L-11-11 0 0zM0 62L11 11 0 0zM62 0L11-11 0 0zM-62 0L-11 11 0 0z"
        fill={BRASS}
      />
      <text
        y="-68"
        textAnchor="middle"
        fill={CREAM}
        fontSize="28"
        fontWeight="800"
      >
        U
      </text>
    </g>
    {/* Papan judul */}
    <g transform="translate(94 928)">
      <path
        d="M-78-40H78Q70-20 84 0 70 20 78 40H-78Q-70 20-84 0-70-20-78-40z"
        fill={CREAM}
        stroke={COAST}
        strokeWidth="5"
      />
      <g className="kt-title" textAnchor="middle" fill="#8f2416">
        <text y="-5">KERETA</text>
        <text y="27">NUSANTARA</text>
      </g>
    </g>
  </g>
);
const LABEL = {
  u: [0, -30, "middle"],
  d: [0, 50, "middle"],
  l: [-29, 9, "end"],
  r: [29, 9, "start"],
} as const;
/** Kota digambar sebagai stasiun kecil; yang jadi tujuan rutemu atapnya kuning */
export function Kota({
  c,
  mark,
  hot,
}: {
  c: number;
  mark: boolean;
  hot: boolean;
}) {
  const { x, y } = spot(c),
    [dx, dy, anchor] = LABEL[CITIES[c].side],
    shift = x > MAP_W - 100 ? MAP_W - 10 - x : 0;
  return (
    <g className={`kt-city${hot ? " hot" : ""}`}>
      {(mark || hot) && (
        <circle className="ring" cx={x} cy={y} r={CITY_R + 12} />
      )}
      <g
        transform={`translate(${x} ${y})`}
        stroke={INK}
        strokeWidth="4.500"
        strokeLinejoin="round"
      >
        <path d="M-15-2H15V17H-15z" fill={CREAM} />
        <path d="M-22 0L0-20 22 0z" fill={mark || hot ? YELLOW : "#b3321f"} />
        <path d="M-4 17V7H4V17" fill={COAST} strokeWidth="3" />
      </g>
      <text
        x={x + dx + (shift && anchor === "middle" ? shift : 0)}
        y={y + dy}
        textAnchor={shift && anchor === "middle" ? "end" : anchor}
      >
        {CITIES[c].name}
      </text>
    </g>
  );
}
/** Satu petak rel: bantalan kayu dan dua batang rel sewarna muatannya, atau kereta pemiliknya */
export function Rel({
  l,
  owners,
  seatOf,
  fresh,
  skinOf,
}: {
  l: number;
  owners: string[];
  seatOf: (id: string) => number;
  fresh: boolean;
  skinOf: (id: string) => string | undefined;
}) {
  const { k } = LINES[l],
    c = k >= 0 ? MUATAN[k].c : "#9a9ba6";
  if (!owners.length)
    return (
      <g>
        {TRACK[l].slots.map((s, i) => (
          <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.deg})`}>
            {k === LAUT ? (
              <>
                <rect
                  x={-s.w / 2}
                  y="-8"
                  width={s.w}
                  height="16"
                  rx="8"
                  fill="#cfeae4"
                  stroke="#124a54"
                  strokeWidth="3.500"
                />
                <path
                  d={`M${-s.w / 2 + 6} 0q${(s.w - 12) / 4}-7 ${(s.w - 12) / 2} 0t${(s.w - 12) / 2} 0`}
                  fill="none"
                  stroke="#2f7f86"
                  strokeWidth="3"
                />
              </>
            ) : (
              <>
                <rect
                  x={-s.w / 2}
                  y="-13"
                  width={s.w}
                  height="26"
                  rx="4"
                  fill="#f6e7c4"
                  stroke="#4a3018"
                  strokeWidth="3"
                />
                <path
                  d={`M${-s.w / 2 + 7} -13V13M0 -13V13M${s.w / 2 - 7} -13V13`}
                  stroke="#8a6238"
                  strokeWidth="5"
                />
                <path
                  d={`M${-s.w / 2} -7H${s.w / 2}M${-s.w / 2} 7H${s.w / 2}`}
                  stroke={c}
                  strokeWidth="7.500"
                />
              </>
            )}
          </g>
        ))}
      </g>
    );
  const two = owners.length > 1;
  return (
    <g>
      {owners.map((id, o) => (
        <g key={id} className={fresh && o === owners.length - 1 ? "fresh" : ""}>
          {TRACK[l].slots.map((s, i) => {
            const h = two ? 18 : 28,
              lead = i === 0,
              w = s.w;
            return (
              <g
                key={i}
                transform={`translate(${s.x} ${s.y}) rotate(${s.deg}) translate(0 ${two ? (o ? 11 : -11) : 0})`}
              >
                <g
                  className={`car p${seatOf(id)}`}
                  style={{ "--i": i } as CSSProperties}
                  stroke={INK}
                  strokeWidth="3.500"
                >
                  <path
                    d={[-1, 1]
                      .map(
                        (v) =>
                          `M${-w / 2 + 6} ${(v * h) / 2 + v}h9M${w / 2 - 15} ${(v * h) / 2 + v}h9`,
                      )
                      .join("")}
                    strokeWidth="6"
                  />
                  {lead ? (
                    <>
                      <rect
                        x={-w / 2}
                        y={-h / 2}
                        width={w}
                        height={h}
                        rx={h / 2}
                        fill="var(--pc)"
                      />
                      <rect
                        x={-w / 2}
                        y={-h / 2}
                        width={w * 0.34}
                        height={h}
                        rx="3"
                        fill="var(--pc)"
                      />
                      <circle cx={w * 0.2} r={two ? 4 : 6} fill={IRON} />
                      <path
                        d={`M${-w / 2 + w * 0.34} ${-h / 2}v${h}`}
                        stroke="#ffe08a"
                      />
                    </>
                  ) : (
                    <>
                      <rect
                        x={-w / 2}
                        y={-h / 2}
                        width={w}
                        height={h}
                        rx="4"
                        fill="var(--pc)"
                      />
                      <path
                        d={`M${-w / 2 + 5} 0H${w / 2 - 5}`}
                        stroke="#fff"
                        strokeOpacity=".75"
                        strokeWidth={two ? 3 : 5}
                      />
                    </>
                  )}
                  {carOf(skinOf(id)) && (
                    <g
                      stroke="none"
                      transform={`scale(${w / 60} ${h / 30})`}
                      dangerouslySetInnerHTML={{ __html: carOf(skinOf(id))! }}
                    />
                  )}
                </g>
              </g>
            );
          })}
        </g>
      ))}
    </g>
  );
}

// ---------- kotak di halaman depan ----------

const Mv = ({
  to,
  o = "100px 100px",
  d = 0,
  children,
}: {
  to: string;
  o?: string;
  d?: number;
  children: ReactNode;
}) => (
  <g
    className="mv"
    style={{ "--to": to, "--o": o, "--d": `${d}ms` } as CSSProperties}
  >
    {children}
  </g>
);
/** Kanvas 200x200 */
export const KeretaTile = () => (
  <>
    <circle cx="144" cy="50" r="30" fill="#ffe08a" />
    <path d="M-6 112L46 34Q52 28 58 34L112 112z" fill="#7a4a86" />
    <path d="M40 43L46 34Q52 28 58 34L64 43 57 49 51 42 46 49z" fill={PAPER} />
    <path d="M84 116L126 66Q132 60 138 66L186 116z" fill="#9a5c93" />
    <path d="M0 108Q50 90 100 106T200 100V200H0z" fill="#3f9a5c" />
    <path d="M0 128Q60 112 120 126T200 122V200H0z" fill="#2c7d4b" />
    <path d="M-10 160H210V170H-10z" fill="#6b4a2c" />
    <path
      d="M-4 164H206"
      stroke={INK}
      strokeWidth="14"
      strokeDasharray="7 11"
    />
    <path d="M-10 160H210" stroke="#d6dbe3" strokeWidth="5" />
    <g>
      <path
        d="M168 118C168 92 170 74 178 60"
        fill="none"
        stroke="#6b3f1c"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <Mv to="rotate(5deg)" o="178px 60px" d={90}>
        <path
          d="M178 60Q160 44 146 58 162 54 178 60zM178 60Q168 36 152 34 168 44 178 60zM178 60Q184 34 200 34 186 44 178 60zM178 60Q196 46 206 62 192 56 178 60z"
          fill="#1f6a3c"
          stroke={INK}
          strokeWidth="2.500"
          strokeLinejoin="round"
        />
      </Mv>
    </g>
    <Mv to="translate(10px, 0)">
      {[
        ["#8a3fa8", 4],
        ["#f0aa00", 1],
      ].map(([c, k], i) => (
        <g key={c} transform={`translate(${-22 + i * 50} 0)`}>
          <path d="M42 146H52" stroke={INK} strokeWidth="6" />
          <rect
            x="0"
            y="112"
            width="44"
            height="40"
            rx="3"
            fill={c as string}
            stroke={INK}
            strokeWidth="4"
          />
          <path
            d="M-2 111H46"
            stroke={INK}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <rect x="8" y="117" width="28" height="28" rx="4" fill={PAPER} />
          <g transform="translate(9.500 118.500) scale(.25)">
            {CARGO[k as number]}
          </g>
          {[11, 33].map((x) => (
            <circle
              key={x}
              cx={x}
              cy="153"
              r="7"
              fill="#59616e"
              stroke={INK}
              strokeWidth="4"
            />
          ))}
        </g>
      ))}
      <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
        <path d="M80 90H114V118H158Q170 118 170 132V152H80z" fill="#d8341f" />
        <path d="M76 88H118" strokeWidth="7" strokeLinecap="round" />
        <rect x="87" y="97" width="19" height="19" rx="3" fill="#bfe6f2" />
        <path d="M136 118V98H130L132 90H154L156 98H150V118z" fill={INK} />
        <path d="M80 138H170" stroke={YELLOW} strokeWidth="6" />
        <path d="M170 140L186 158H160z" fill={YELLOW} />
        <circle cx="168" cy="124" r="5" fill="#ffe08a" />
        {[94, 118, 142].map((x) => (
          <circle
            key={x}
            cx={x}
            cy="153"
            r={x === 142 ? 8 : 9}
            fill="#59616e"
          />
        ))}
      </g>
    </Mv>
    <Mv to="translate(-14px, -8px) scale(1.150)" o="140px 74px" d={60}>
      <g fill={PAPER}>
        <circle cx="140" cy="76" r="9" />
        <circle cx="126" cy="64" r="12" />
        <circle cx="104" cy="56" r="15" />
        <circle cx="80" cy="54" r="10" />
      </g>
    </Mv>
  </>
);
