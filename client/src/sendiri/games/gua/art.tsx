// Gambar Turun Gua: tokoh, musuh, kartu, jimat, ramuan, dan isi petak. Semua digambar sendiri. Tokoh dan musuh 100x100, ikon 48x48.
import type { ReactNode } from "react";
import type {
  AcaraId,
  CardId,
  FoeId,
  JimatId,
  RamuanId,
  TokohId,
} from "./data";
import type { Isi } from "./rules";

const I = "#10141c",
  P = "#fffdf7",
  R = "#d9381e",
  Y = "#f2b01e",
  G = "#2b8449",
  B = "#2b5c9e",
  K = "#b9793f",
  S = "#aebaca",
  V = "#76428c",
  SK = "#e8b48a",
  O = "#ef7d21";
const s = {
  stroke: I,
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const F = ({ d, f = "none", w = 3 }: { d: string; f?: string; w?: number }) => (
  <path d={d} fill={f} {...s} strokeWidth={w} />
);
const C = ({
  x,
  y,
  r,
  f = P,
  w = 3,
}: {
  x: number;
  y: number;
  r: number;
  f?: string;
  w?: number;
}) => <circle cx={x} cy={y} r={r} fill={f} {...s} strokeWidth={w} />;
/** Garis berwarna dengan tepi hitam */
const Line = ({ d, c, w = 8 }: { d: string; c: string; w?: number }) => (
  <>
    <path
      d={d}
      fill="none"
      stroke={I}
      strokeWidth={w + 5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d={d}
      fill="none"
      stroke={c}
      strokeWidth={w}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </>
);
const Eyes = ({
  x,
  y,
  d,
  r = 5,
  c = P,
  a = false,
}: {
  x: number;
  y: number;
  d: number;
  r?: number;
  c?: string;
  a?: boolean;
}) => (
  <>
    {[x, x + d].map((q, i) => (
      <g key={i}>
        <circle cx={q} cy={y} r={r} fill={c} stroke={I} strokeWidth="2" />
        <circle cx={q - 1.5} cy={y + 0.5} r={r * 0.45} fill={I} />
      </g>
    ))}
    {a && (
      <path
        d={`M${x - r - 1} ${y - r - 3}l${r * 2} 4M${x + d + r + 1} ${y - r - 3}l${-r * 2} 4`}
        {...s}
      />
    )}
  </>
);
const flame = (x: number, y: number, k = 1) => (
  <g className="tg-flame" transform={`translate(${x} ${y}) scale(${k})`}>
    <path
      d="M0 0C-13 0-14-12-7-19-7-14-3-13-3-18-3-25 3-28 3-33 13-24 15 0 0 0z"
      fill={O}
      stroke={I}
      strokeWidth="2.500"
      strokeLinejoin="round"
    />
    <path d="M0-2C-6-2-6-8-1-14 6-9 6-2 0-2z" fill="#ffe08a" />
  </g>
);

const HERO: Record<TokohId, ReactNode> = {
  tambang: (
    <>
      <F d="M30 96V62Q30 50 48 50T66 62V96z" f={B} />
      <F d="M38 52V96M58 52V96" />
      <C x={48} y={36} r={15} f={SK} />
      <F d="M31 32Q31 14 48 14T65 32z" f={Y} />
      <F d="M27 33H70" w={5} />
      <C x={48} y={22} r={5} f={P} />
      <F d="M42 43Q48 47 54 43" />
      <Line d="M64 64L80 58" c={SK} w={6} />
      <Line d="M78 88L82 30" c={K} w={4} />
      <F d="M62 34Q82 18 98 38 82 30 62 34z" f={S} />
    </>
  ),
  racik: (
    <>
      <F d="M26 96L34 56Q48 46 62 56L70 96z" f={V} />
      <C x={48} y={38} r={15} f={SK} />
      <F d="M22 32Q26 6 50 8 74 10 76 32 48 24 22 32z" f={R} />
      <circle cx="38" cy="19" r="4" fill={P} />
      <circle cx="56" cy="16" r="5" fill={P} />
      <circle cx="66" cy="25" r="3" fill={P} />
      <F d="M33 42Q28 66 38 62M63 42Q68 66 58 62" f={S} />
      <F d="M43 46H53" />
      <Line d="M62 66L80 66" c={SK} w={6} />
      <F
        d="M76 52H88V60Q98 68 94 80 90 88 82 88T70 80Q66 68 76 60z"
        f="#8fd6a4"
      />
      <path d="M71 74Q82 68 93 74 92 86 82 86T71 74z" fill={G} />
    </>
  ),
  obor: (
    <>
      <F d="M26 96L34 54Q48 46 62 54L70 96z" f={R} />
      <F d="M34 54Q48 66 62 54L58 46H38z" f={Y} />
      <C x={48} y={34} r={15} f={SK} />
      <F d="M31 32Q30 14 48 15T65 32Q56 24 48 27 38 24 31 32z" f="#3a2417" />
      <F d="M41 41Q48 46 55 41" />
      <Line d="M62 66L80 60" c={SK} w={6} />
      <Line d="M80 84L80 42" c={K} w={5} />
      {flame(80, 42, 1.05)}
    </>
  ),
};
const wing = (c: string) => (
  <>
    <F d="M40 48Q22 18 4 30 14 36 10 46 20 44 22 54 32 50 40 60z" f={c} />
    <F d="M60 48Q78 18 96 30 86 36 90 46 80 44 78 54 68 50 60 60z" f={c} />
  </>
);
const statue = (c: string, extra: ReactNode) => (
  <>
    <F d="M20 96V88H80V96z" f="#6b7686" />
    <F d="M30 88V54Q30 44 50 44T70 54V88z" f={c} />
    <F d="M34 40V22Q34 10 50 10T66 22V40Q50 50 34 40z" f={c} />
    <F d="M30 26H70M50 10V3" w={4} />
    <Eyes x={43} y={32} d={14} r={4} c={Y} a />
    <F d="M44 41H56M40 60H60M42 70H58" />
    {extra}
  </>
);
const FOE: Record<FoeId, ReactNode> = {
  kelelawar: (
    <>
      {wing("#6a4d8f")}
      <C x={50} y={54} r={17} f="#8a63b8" />
      <F d="M38 43L36 28 48 38M62 43L64 28 52 38" f="#8a63b8" />
      <Eyes x={44} y={52} d={12} a />
      <path
        d="M44 62l3 6 3-6 3 6 3-6z"
        fill={P}
        stroke={I}
        strokeWidth="1.500"
      />
    </>
  ),
  tikus: (
    <>
      <Line d="M76 84Q98 84 94 62" c="#e2a0a0" w={3} />
      <F
        d="M12 72Q18 46 46 46 82 46 82 78 82 92 60 92H30Q14 88 12 72z"
        f="#8b7a6b"
      />
      <C x={40} y={44} r={11} f="#e2a0a0" />
      <circle
        cx="12"
        cy="73"
        r="5"
        fill="#e2a0a0"
        stroke={I}
        strokeWidth="2.500"
      />
      <Eyes x={26} y={64} d={12} r={4} a />
      <F d="M20 82H30V90H20z" f={P} w={2} />
      <F d="M36 92V97M62 92V97" w={5} />
    </>
  ),
  laba: (
    <>
      <F
        d="M34 58Q14 40 6 62M34 64Q14 60 8 84M36 70Q24 76 22 94M66 58Q86 40 94 62M66 64Q86 60 92 84M64 70Q76 76 78 94"
        w={5}
      />
      <C x={50} y={44} r={24} f="#3c3f52" />
      <path
        d="M34 34Q50 26 66 34M29 46Q50 38 71 46M34 58Q50 50 66 58"
        stroke={Y}
        strokeWidth="5"
        fill="none"
      />
      <C x={50} y={70} r={14} f="#3c3f52" />
      <Eyes x={44} y={68} d={12} r={5} c="#ff8d78" />
      <circle cx="50" cy="60" r="2" fill="#ff8d78" />
      <path d="M45 80v6M55 80v6" {...s} />
    </>
  ),
  payung: (
    <>
      <F d="M38 54H62L66 94H34z" f="#f1e3c6" />
      <F d="M8 56Q10 16 50 14 90 16 92 56 50 68 8 56z" f="#4d9ec7" />
      <circle cx="30" cy="38" r="7" fill={P} />
      <circle cx="56" cy="28" r="8" fill={P} />
      <circle cx="76" cy="46" r="6" fill={P} />
      <Eyes x={44} y={72} d={12} r={4} />
      <F d="M45 84Q50 80 55 84" />
    </>
  ),
  kadal: (
    <>
      <Line d="M66 82Q94 92 92 60Q92 46 82 50" c="#6aa84f" w={7} />
      <F d="M30 94Q26 56 48 54T72 94z" f="#6aa84f" />
      <F
        d="M10 46Q12 26 40 24 62 24 62 44 62 60 38 60 12 60 10 46z"
        f="#7fc061"
      />
      <F d="M22 34H62V44H22z" f={I} />
      <Eyes x={32} y={39} d={16} r={4} />
      <F d="M14 52Q28 58 40 52" />
      <F d="M68 62Q88 58 88 78T70 92 62 72z" f={K} />
      <path d="M72 76h10M77 71v10" stroke={Y} strokeWidth="3" />
    </>
  ),
  lumut: (
    <>
      <F
        d="M6 94Q2 60 20 50 22 26 44 30 62 14 76 34 96 44 92 68 98 84 92 94z"
        f="#5c8f3a"
      />
      <path
        d="M20 70q6-9 12 0M66 76q6-9 12 0M52 42q5-8 10 0"
        stroke="#3a6322"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <Eyes x={38} y={58} d={20} r={7} />
      <F d="M34 76Q48 88 64 76" f="#2c4a19" />
      <F d="M76 34Q74 20 84 16 86 28 76 34z" f="#9cc765" />
    </>
  ),
  kepiting: (
    <>
      <F d="M24 78L10 92M34 84L26 97M76 78L90 92M66 84L74 97" w={6} />
      <F
        d="M14 66Q16 38 50 36 84 38 86 66 76 88 50 88 24 88 14 66z"
        f="#7d8794"
      />
      <F d="M28 50L38 56 32 66M62 46L70 58" />
      <F
        d="M18 56Q2 40 10 20 18 14 24 24L18 32 32 30Q36 46 26 56z"
        f="#98a3b2"
      />
      <F
        d="M82 56Q98 40 90 20 82 14 76 24L82 32 68 30Q64 46 74 56z"
        f="#98a3b2"
      />
      <F d="M42 38V26M58 38V26" w={4} />
      <Eyes x={42} y={24} d={16} r={6} a />
    </>
  ),
  ratu: (
    <>
      {wing(V)}
      <F d="M32 92Q34 46 50 44T68 92Q60 84 50 94 40 84 32 92z" f="#a26bd0" />
      <C x={50} y={44} r={17} f="#8a63b8" />
      <F d="M34 34L32 14 42 24 50 10 58 24 68 14 66 34z" f={Y} />
      <Eyes x={43} y={44} d={14} c="#ff8d78" a />
      <path
        d="M44 54l3 6 3-6 3 6 3-6z"
        fill={P}
        stroke={I}
        strokeWidth="1.500"
      />
    </>
  ),
  akartua: (
    <>
      <Line d="M26 60Q4 56 8 30" c="#7a5230" w={9} />
      <Line d="M74 60Q96 56 92 30" c="#7a5230" w={9} />
      <F
        d="M22 96L28 84 20 40Q24 16 50 14 76 16 80 40L72 84 80 96 60 90 50 97 40 90z"
        f="#8d6239"
      />
      <F
        d="M30 72Q38 60 50 62 62 60 70 72 66 92 58 78 50 92 42 78 34 92 30 72z"
        f="#6d9b48"
      />
      <F d="M32 16Q26 2 14 8M50 14V0M66 16Q74 2 88 8" w={6} />
      <path
        d="M12 10q-6-8 2-10 8 4 2 10zM88 10q8-6 2-11-8 3-2 11zM50 4q-8-4-2-9 7 3 2 9z"
        fill={G}
        stroke={I}
        strokeWidth="2"
      />
      <Eyes x={38} y={42} d={24} r={7} c={Y} a />
    </>
  ),
  beruang: (
    <>
      <F d="M10 96Q8 48 28 40 50 30 72 40 92 48 90 96z" f="#5d463a" />
      <C x={24} y={26} r={11} f="#5d463a" />
      <C x={76} y={26} r={11} f="#5d463a" />
      <C x={50} y={42} r={29} f="#735849" />
      <F d="M30 38H42M58 38H70" w={4} />
      <F d="M34 54Q50 44 66 54 66 72 50 72T34 54z" f="#c9a98f" />
      <F d="M44 50H56L50 57z" f={I} />
      <path
        d="M40 62l4 7 4-6 4 6 4-6 4 7 2-8"
        fill={P}
        stroke={I}
        strokeWidth="2"
      />
      <F d="M18 78L14 90M26 80L24 92M74 80L76 92M82 78L86 90" w={4} />
    </>
  ),
  lele: (
    <>
      <F d="M78 60L98 42V84z" f="#4a5d74" />
      <F
        d="M6 62Q14 34 50 36 84 38 84 62 82 86 48 86 12 88 6 62z"
        f="#5f7a96"
      />
      <F d="M40 36Q52 18 66 38z" f="#4a5d74" />
      <Eyes x={24} y={52} d={18} r={6} />
      <F d="M8 68Q24 78 42 70" />
      <F d="M14 72Q2 78 4 92M26 76Q20 84 24 96" w={3} />
    </>
  ),
  kodok: (
    <>
      <F d="M10 94Q6 58 50 54 94 58 90 94z" f="#7fae3a" />
      <F d="M12 54Q12 30 50 30T88 54Q80 72 50 72T12 54z" f="#95c74b" />
      <C x={28} y={28} r={11} f="#95c74b" />
      <C x={72} y={28} r={11} f="#95c74b" />
      <Eyes x={28} y={28} d={44} r={7} c={Y} />
      <F d="M46 32L50 8 54 32z" f={P} />
      <F d="M20 56Q50 68 80 56" />
      <path
        d="M50 62Q46 80 34 84"
        stroke="#e2607a"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  ubur: (
    <>
      <path
        d="M26 54Q18 72 28 94M42 58Q36 76 44 97M58 58Q64 76 56 97M74 54Q82 72 72 94"
        fill="none"
        stroke="#c78be0"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <F
        d="M12 54Q12 12 50 12T88 54Q78 64 68 54 60 64 50 56 40 64 32 54 22 64 12 54z"
        f="#e2b6f2"
      />
      <circle cx="50" cy="30" r="10" fill={Y} opacity=".85" />
      <Eyes x={40} y={44} d={20} r={5} />
    </>
  ),
  udang: (
    <>
      <F d="M18 46Q2 20 20 6M26 44Q22 20 40 8" />
      <F
        d="M12 58Q16 36 46 36 88 38 90 74 90 94 66 94 70 84 62 78 36 80 12 58z"
        f="#e2643a"
      />
      <F d="M38 37Q32 60 40 77M54 38Q48 62 56 79M70 44Q62 64 68 84" />
      <Eyes x={22} y={52} d={12} r={4} a />
      <C x={16} y={78} r={11} f={Y} />
      <C x={40} y={90} r={9} f={Y} />
    </>
  ),
  dayung: (
    <>
      <path
        d="M20 80Q50 66 80 80"
        stroke="#8fc6e8"
        strokeWidth="6"
        fill="none"
        opacity=".7"
      />
      <F
        d="M50 96Q36 92 40 78L42 44Q30 40 32 20 34 4 50 4T68 20Q70 40 58 44L60 78Q64 92 50 96z"
        f="#a8744a"
      />
      <Eyes x={43} y={22} d={14} r={5} c="#aef0ff" a />
      <F d="M42 34Q50 28 58 34" />
      <F d="M46 52V76M54 52V76" w={2} />
      <Line d="M36 60L16 50" c="#aef0ff" w={4} />
      <Line d="M64 60L84 50" c="#aef0ff" w={4} />
    </>
  ),
  siput: (
    <>
      <F
        d="M4 92Q10 78 26 78L22 56Q18 44 28 44T38 58L44 78H92Q98 92 88 94H10z"
        f="#d6b98a"
      />
      <C x={62} y={52} r={31} f="#a5604a" />
      <path
        d="M62 52Q62 42 70 46 78 54 68 64 52 70 46 54 44 36 62 32 84 32 84 54"
        fill="none"
        stroke={I}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <F d="M24 46L18 32M34 46L38 32" />
      <C x={18} y={30} r={4} />
      <C x={38} y={30} r={4} />
      <F d="M24 66H32" />
    </>
  ),
  belut: (
    <>
      <Line
        d="M90 88Q60 98 58 76 56 56 78 52 96 46 86 28 74 14 52 24"
        c="#2f7f9e"
        w={17}
      />
      <F
        d="M8 40Q10 16 40 12 62 14 60 34 56 52 32 54 12 54 8 40z"
        f="#3f9fc0"
      />
      <Eyes x={24} y={30} d={16} r={5} c={Y} a />
      <path
        d="M14 44l5 6 4-7 5 7 5-7 5 6"
        fill={P}
        stroke={I}
        strokeWidth="2"
      />
      <path
        d="M30 66l-10 14h9l-6 14 16-18h-9l6-10zM92 60l-7 9h6l-4 10"
        fill={Y}
        stroke={I}
        strokeWidth="2.500"
        strokeLinejoin="round"
      />
    </>
  ),
  buaya: (
    <>
      <F d="M34 94Q36 60 66 56 96 58 94 94z" f="#d9dfd6" />
      <path d="M58 58l5-9 5 8 6-8 5 10 6-6 4 12" fill="#b6c0b2" {...s} />
      <F d="M2 60Q4 48 30 46L44 30Q62 26 68 44 70 62 52 66L6 70z" f="#eef2ea" />
      <F d="M4 72L52 68Q62 78 44 84L8 82z" f="#d9dfd6" />
      <path
        d="M8 68l4 7 5-7 5 7 5-8 5 8 5-8 5 7"
        fill={P}
        stroke={I}
        strokeWidth="2"
      />
      <Eyes x={48} y={40} d={12} r={5} c={R} a />
    </>
  ),
  gurita: (
    <>
      <Line d="M24 62Q2 60 6 84" c="#c2476a" w={9} />
      <Line d="M34 72Q18 80 24 95" c="#c2476a" w={9} />
      <Line d="M50 74V94" c="#c2476a" w={9} />
      <Line d="M66 72Q82 80 76 95" c="#c2476a" w={9} />
      <Line d="M76 62Q98 60 94 84" c="#c2476a" w={9} />
      <F d="M18 58Q8 6 50 4 92 6 82 58 74 80 50 80 26 80 18 58z" f="#dd6284" />
      <Eyes x={34} y={46} d={32} r={10} c={Y} a />
      <F d="M42 64Q50 58 58 64" />
      <circle cx="36" cy="18" r="4" fill="#ffb3c6" />
      <circle cx="52" cy="13" r="5" fill="#ffb3c6" />
    </>
  ),
  bendungan: (
    <>
      <F d="M20 96V74H42V96zM58 96V74H80V96z" f="#6f7c8c" />
      <F d="M12 76V26H88V76z" f="#93a1b2" />
      <F
        d="M12 42H88M12 58H88M34 26V42M62 26V42M24 58V76M50 58V76M76 58V76"
        w={2}
      />
      <F d="M30 26V8H70V26z" f="#a9b6c6" />
      <Eyes x={41} y={17} d={18} r={5} c="#6fd4ff" a />
      <F d="M12 34H2V68H12M88 34H98V68H88" f="#6f7c8c" />
      <path
        d="M42 44H58V74Q50 80 42 74z"
        fill="#5bb8ea"
        stroke={I}
        strokeWidth="3"
      />
    </>
  ),
  arca: statue(
    "#a59a83",
    <>
      <Line d="M12 96V20" c={K} w={4} />
      <F d="M5 24L12 4 19 24z" f={S} />
    </>,
  ),
  pemanah: statue(
    "#9aa77f",
    <>
      <path d="M22 14Q-6 50 22 88" fill="none" stroke={I} strokeWidth="9" />
      <path d="M22 14Q-6 50 22 88" fill="none" stroke={K} strokeWidth="4" />
      <F d="M22 14L30 50 22 88M36 50H4M4 50L12 45M4 50L12 55" w={2.5} />
    </>,
  ),
  kunang: (
    <>
      <F
        d="M50 40Q30 6 10 22 12 44 46 48zM50 40Q70 6 90 22 88 44 54 48z"
        f="#cfeaf5"
      />
      <F d="M38 52Q38 38 50 38T62 52V62H38z" f="#5a3a2a" />
      {flame(50, 96, 1.2)}
      <Eyes x={44} y={48} d={12} r={4} c={Y} a />
    </>
  ),
  topeng: (
    <>
      <F d="M16 20Q50 2 84 20 88 70 50 96 12 70 16 20z" f="#d9452b" />
      <F d="M30 14Q50 28 70 14L64 4 50 10 36 4z" f={Y} />
      <path
        d="M26 40Q36 28 46 42 36 50 26 40zM54 42Q64 28 74 40 64 50 54 42z"
        fill={P}
        stroke={I}
        strokeWidth="3"
      />
      <circle cx="37" cy="41" r="4" fill={I} />
      <circle cx="63" cy="41" r="4" fill={I} />
      <F d="M50 44L44 60H56z" f="#b5341d" />
      <path
        d="M32 68H68Q64 84 50 84T32 68z"
        fill={P}
        stroke={I}
        strokeWidth="3"
      />
      <path d="M41 68v13M50 68v16M59 68v13" stroke={I} strokeWidth="2.500" />
    </>
  ),
  kelabang: (
    <>
      <path
        d="M20 90L8 97M34 92L30 99M52 90L54 99M66 80L78 88M74 64L90 66M74 48L90 42M66 34L78 24"
        {...s}
        strokeWidth="4"
      />
      <Line d="M22 84Q66 96 68 62 72 40 44 32" c={Y} w={17} />
      <path
        d="M36 78v15M52 74l7 14M60 58l16 4M56 40l10-13"
        stroke="#8f5f00"
        strokeWidth="3"
      />
      <C x={32} y={32} r={18} f="#ffcf55" />
      <Eyes x={24} y={28} d={14} r={5} c={R} a />
      <F d="M20 44L10 54M30 48L28 60M26 16L16 4M38 16L46 4" w={4} />
    </>
  ),
  lonceng: (
    <>
      <F d="M30 8H70V16H30z" f={K} />
      <F d="M50 16V22" w={5} />
      <F d="M20 80Q28 74 28 50 28 22 50 22T72 50Q72 74 80 80z" f="#c79a35" />
      <F d="M14 80H86V88H14z" f="#a87c1e" />
      <C x={50} y={92} r={6} f={S} />
      <F d="M62 24L56 38 66 46 58 60" />
      <Eyes x={38} y={52} d={16} r={5} c="#aef0ff" a />
      <F d="M40 68Q47 62 54 68" />
    </>
  ),
  kembar1: statue(
    "#c65a45",
    <>
      <Line d="M14 78L30 60" c={K} w={4} />
      <F d="M4 60L20 14 30 18 20 66z" f={S} />
    </>,
  ),
  kembar2: statue(
    "#4f7fb5",
    <>
      <F d="M2 44Q16 34 32 44 32 76 17 84 2 76 2 44z" f={S} />
      <F d="M17 46V76M8 58H26" />
    </>,
  ),
  naga: (
    <>
      <Line
        d="M88 90Q30 104 34 78 38 60 70 66 96 68 88 44 82 28 60 32"
        c="#2f9e72"
        w={18}
      />
      <F
        d="M10 42Q12 18 42 16 68 18 66 38 62 58 36 60 14 58 10 42z"
        f="#3dbb88"
      />
      <F d="M24 20L20 2 32 10 40 0 48 10 60 2 58 20z" f={Y} />
      <Eyes x={28} y={34} d={20} r={6} c={R} a />
      <F d="M14 48Q36 56 58 46" />
      <path
        d="M20 56Q16 68 6 70M20 56Q20 70 14 76"
        stroke={R}
        strokeWidth="3"
        fill="none"
      />
    </>
  ),
  raja: (
    <>
      <F d="M10 96Q12 52 50 48 88 52 90 96z" f="#5b2f78" />
      <F d="M26 96L38 52H62L74 96z" f="#8a5a2c" />
      <F d="M30 48V24Q30 12 50 12T70 24V48Q62 60 50 60T30 48z" f="#e8dfc8" />
      <F d="M26 20L22-1 36 10 50-3 64 10 78-1 74 20z" f={Y} />
      <path
        d="M35 32Q42 24 47 34 41 40 35 32zM53 34Q58 24 65 32 59 40 53 34z"
        fill={I}
      />
      <circle cx="42" cy="33" r="2.500" fill={R} />
      <circle cx="58" cy="33" r="2.500" fill={R} />
      <F d="M40 48H60M45 45V52M50 45V52M55 45V52" />
      <Line d="M90 92V36" c={Y} w={4} />
      <C x={90} y={30} r={8} f={R} />
    </>
  ),
  jantunggunung: (
    <>
      <F
        d="M2 96L18 50 30 56 38 18 52 28 64 10 74 48 86 42 98 96z"
        f="#4f4a56"
      />
      <path
        d="M50 88C22 68 24 46 38 44 46 43 50 52 50 52S54 43 62 44C76 46 78 68 50 88z"
        fill={O}
        stroke={I}
        strokeWidth="3"
        className="tg-beat"
      />
      <path
        d="M50 78C36 66 36 54 42 54 48 54 50 62 50 62S52 54 58 54C64 54 64 66 50 78z"
        fill="#ffe08a"
        className="tg-beat"
      />
      <path
        d="M38 44L30 30M62 44L70 30M50 88V96M28 66L12 74M72 66L88 74"
        stroke={O}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
};
export const Hero = ({ k }: { k: TokohId }) => (
  <svg className="tg-body" viewBox="0 -6 100 106" aria-hidden="true">
    {HERO[k]}
  </svg>
);
export const Monster = ({ k }: { k: FoeId }) => (
  <svg className="tg-body" viewBox="0 -6 100 106" aria-hidden="true">
    {FOE[k]}
  </svg>
);

/* ---------- ikon 48x48 ---------- */
const w = 2.4;
const f = (d: string, c = "none", q = w) => <F d={d} f={c} w={q} />;
const stick = (d: string, c = K, q = 4) => (
  <>
    <path
      d={d}
      fill="none"
      stroke={I}
      strokeWidth={q + 4}
      strokeLinecap="round"
    />
    <path d={d} fill="none" stroke={c} strokeWidth={q} strokeLinecap="round" />
  </>
);
const shield = (c: string, x = 0, y = 0, k = 1) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    {f("M24 5L40 11V24Q40 37 24 44 8 37 8 24V11z", c)}
    {f("M24 5V44M8 22H40", "none", 2)}
  </g>
);
const drop = (x: number, y: number, c: string, k = 1) => (
  <path
    d={`M${x} ${y - 9 * k}C${x + 8 * k} ${y + 1 * k} ${x + 7 * k} ${y + 8 * k} ${x} ${y + 8 * k}S${x - 8 * k} ${y + 1 * k} ${x} ${y - 9 * k}z`}
    fill={c}
    stroke={I}
    strokeWidth="2.200"
  />
);
const shroom = (x: number, y: number, c: string, k = 1) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    {f("M-4 0H4L5 12H-5z", "#f1e3c6")}
    {f("M-12 1Q-11-12 0-12T12 1Q0 5-12 1z", c)}
    <circle cx="-4" cy="-5" r="2" fill={P} />
    <circle cx="4" cy="-6" r="2.500" fill={P} />
  </g>
);
const fire = (x: number, y: number, k: number) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path
      d="M0 0C-13 0-14-12-7-19-7-14-3-13-3-18-3-25 3-28 3-33 13-24 15 0 0 0z"
      fill={O}
      stroke={I}
      strokeWidth={2.4 / k}
      strokeLinejoin="round"
    />
    <path d="M0-2C-6-2-6-8-1-14 6-9 6-2 0-2z" fill="#ffe08a" />
  </g>
);
const rock = (x: number, y: number, k = 1, c = "#8b93a1") => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    {f("M-12 6L-9-7 1-11 11-5 12 6 2 10z", c)}
    {f("M-9-7L0-2 11-5M0-2L2 10", "none", 1.8)}
  </g>
);
const cards = (n: number) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`rotate(${(i - (n - 1) / 2) * 20} 24 46)`}>
        {f("M15 10H33V36H15z", i % 2 ? P : "#ffe59a")}
      </g>
    ))}
  </>
);
const arrow = (d: string, c = R) => stick(d, c, 3.5);
const burst = (x: number, y: number, k = 1, c = Y) => (
  <path
    transform={`translate(${x} ${y}) scale(${k})`}
    d="M0-13l3 7 8-4-3 8 7 3-7 3 3 8-8-4-3 7-3-7-8 4 3-8-7-3 7-3-3-8 8 4z"
    fill={c}
    stroke={I}
    strokeWidth="2"
    strokeLinejoin="round"
  />
);
const eye = (c: string) => (
  <>
    {f("M4 24Q24 4 44 24 24 44 4 24z", P)}
    <C x={24} y={24} r={8} f={c} w={w} />
    <path d="M24 17V31" stroke={I} strokeWidth="4" strokeLinecap="round" />
  </>
);
const skull = (
  <>
    {f("M10 22Q10 6 24 6T38 22Q38 30 33 33V41H15V33Q10 30 10 22z", P)}
    <circle cx="18" cy="23" r="4" fill={I} />
    <circle cx="30" cy="23" r="4" fill={I} />
    {f("M20 41V36M24 41V36M28 41V36", "none", 2)}
  </>
);
const heart = (c: string) =>
  f(
    "M24 42C4 28 3 18 8 11 13 5 22 7 24 15 26 7 35 5 40 11 45 18 44 28 24 42z",
    c,
  );
const muscle = f(
  "M8 38Q6 22 14 10L22 8 24 15 18 18 20 26Q30 18 39 24 46 32 38 40 22 46 8 38z",
  SK,
);
const CARD: Record<CardId, ReactNode> = {
  pukul: (
    <>
      {f(
        "M10 20Q10 12 17 12H34Q41 12 41 20V28Q41 38 30 38H18Q10 36 10 28z",
        SK,
      )}
      {f("M18 12V24M26 12V24M34 12V24M10 27H28")}
    </>
  ),
  tangkis: shield("#8fb0d6"),
  ayunan: (
    <>
      {stick("M10 40L34 14")}
      <path
        d="M6 18Q26-2 44 22"
        stroke={P}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      {burst(38, 32, 0.7)}
    </>
  ),
  lempar: (
    <>
      {rock(31, 18)}
      <path
        d="M6 40Q10 28 18 24M12 44Q18 34 24 31"
        stroke={P}
        strokeWidth="3.500"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  tusuk: (
    <>
      {f("M4 14L36 10 44 14 36 18z", S)}
      {f("M4 34L36 30 44 34 36 38z", S)}
      {f("M4 10H10V18H4zM4 30H10V38H4z", K)}
    </>
  ),
  tendang: (
    <>
      {f("M12 4H26V22L42 28Q46 38 38 38H12z", K)}
      {f("M10 38H42V43H10z", I)}
      {f("M14 12H26M14 19H26")}
    </>
  ),
  tunduk: (
    <>
      {shield("#8fb0d6", 0, 0, 1)}
      {arrow("M24 13V30M17 24L24 31 31 24", P)}
    </>
  ),
  mundur: (
    <>
      {shield("#8fb0d6", 12, 6, 0.8)}
      {arrow("M20 24H5M11 17L4 24 11 31", Y)}
    </>
  ),
  incar: (
    <>
      {f("M18 4H30V20Q34 26 30 32L28 44H16L18 30Q14 24 18 18z", SK)}
      <circle
        cx="24"
        cy="25"
        r="10"
        fill="none"
        stroke={R}
        strokeWidth="3.500"
      />
      {f("M24 11V17M24 33V39M10 25H16M32 25H38")}
    </>
  ),
  pecah: (
    <>
      {shield("#93a1b5")}
      {f("M27 5L20 18 29 24 18 44", "none", 4)}
      {burst(26, 22, 0.6)}
    </>
  ),
  nekat: (
    <>
      {heart(R)}
      {f("M36 4L20 24 12 36 14 38 26 30 44 10z", S)}
    </>
  ),
  napas: (
    <>
      {cards(2)}
      <path
        d="M4 38Q14 32 22 38T42 36"
        stroke="#aef0ff"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  jatuh: (
    <>
      {rock(26, 28, 1.25)}
      <path
        d="M14 4V12M26 2V12M38 4V12"
        stroke={P}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  sorot: (
    <>
      <path d="M20 24L46 6V42z" fill="#ffe59a" opacity=".85" />
      {f("M4 18H16L22 13V35L16 30H4z", S)}
    </>
  ),
  seret: (
    <>
      {f("M8 8Q26 6 28 22 30 38 18 38 8 36 12 27", "none", 6)}
      <path
        d="M8 8Q26 6 28 22 30 38 18 38 8 36 12 27"
        fill="none"
        stroke={S}
        strokeWidth="2.500"
      />
      {arrow("M44 14H34", Y)}
    </>
  ),
  amuk: (
    <>
      {burst(16, 16, 0.95, R)}
      {burst(33, 26, 0.95, O)}
      {burst(17, 35, 0.8)}
    </>
  ),
  kuda: muscle,
  dinding: (
    <>
      {f("M4 8H44V42H4z", "#93a1b5")}
      {f(
        "M4 19H44M4 31H44M18 8V19M32 8V19M11 19V31M25 19V31M38 19V31M18 31V42M32 31V42",
        "none",
        2,
      )}
    </>
  ),
  kopi: (
    <>
      {f("M8 18H34V32Q34 40 26 40H16Q8 40 8 32z", P)}
      {f("M34 21Q43 21 42 27T33 32")}
      <path d="M9 20H33V26H9z" fill="#5b3413" />
      {f("M16 13Q12 9 16 5M25 13Q21 9 25 5")}
    </>
  ),
  rencana: (
    <>
      {f("M6 10L18 6 30 10 42 6V38L30 42 18 38 6 42z", "#f1dfb5")}
      <path
        d="M12 32L20 24 28 28 36 14"
        stroke={R}
        strokeWidth="3"
        strokeDasharray="4 4"
        fill="none"
      />
      {f("M18 6V38M30 10V42", "none", 1.5)}
    </>
  ),
  balas: (
    <>
      {heart("#8a1c0e")}
      {f("M24 13L18 23 27 26 22 38", "none", 3.5)}
    </>
  ),
  jaring: (
    <>
      {f("M6 12Q24 2 42 12L36 38Q24 46 12 38z", P)}
      {f(
        "M14 9L18 41M24 7V43M34 9L30 41M8 20Q24 12 40 20M10 30Q24 24 38 30",
        "none",
        1.8,
      )}
    </>
  ),
  dendam: (
    <>
      {drop(24, 26, R, 1.9)}
      {fire(24, 38, 0.6)}
    </>
  ),
  longsor: (
    <>
      {rock(14, 34, 0.95)}
      {rock(33, 32, 1.1)}
      {rock(24, 14, 1)}
    </>
  ),
  tekad: (
    <>
      {f("M10 16H38V32H10z", "#5f86b8")}
      {f("M4 20H10V28H4zM38 20H44V28H38z", S)}
      {burst(24, 24, 0.75)}
    </>
  ),
  mata: eye(Y),
  linggis: (
    <>
      {stick("M10 42L34 12", "#5f86b8", 5)}
      {f("M30 14Q36 2 45 8L38 12 40 18z", S)}
    </>
  ),
  palang: (
    <>
      {stick("M8 12L40 36", K, 7)}
      {stick("M40 12L8 36", K, 7)}
    </>
  ),
  godam: (
    <>
      {stick("M8 44L26 20", K, 5)}
      {f("M16 12L30 4 42 22 28 31z", "#7d8794")}
    </>
  ),
  bor: (
    <>
      {f("M4 14H26V28H18V40H8V28H4z", R)}
      {f("M26 16L44 21 26 26z", S)}
      {f("M31 17V25M36 19V23", "none", 2)}
    </>
  ),
  helm: (
    <>
      {f("M8 28Q8 10 24 10T40 28z", Y)}
      {f("M4 29H44", "none", 5)}
      <C x={24} y={20} r={5} w={w} />
    </>
  ),
  gali: (
    <>
      {stick("M34 6L22 24")}
      {f("M12 22L28 30Q26 44 10 44 8 32 12 22z", S)}
    </>
  ),
  seruduk: (
    <>
      {shield("#93a1b5", 14, 2, 0.85)}
      {arrow("M4 14H12M2 24H12M4 34H12", Y)}
    </>
  ),
  lori: (
    <>
      {f("M5 12H43L38 32H10z", "#7d8794")}
      <C x={15} y={38} r={5} w={w} />
      <C x={33} y={38} r={5} w={w} />
      {f("M10 12Q16 3 24 9 32 2 38 12", K)}
    </>
  ),
  tiang: (
    <>
      {f("M4 6H44V13H4z", K)}
      {f("M10 13H18V43H10zM30 13H38V43H30z", K)}
      {f("M18 24L30 13M30 24L18 13", "none", 2)}
    </>
  ),
  lorong: (
    <>
      {f("M3 4H15V44H3zM33 4H45V44H33z", "#7d8794")}
      {arrow("M19 24H29M25 19L30 24 25 29", Y)}
    </>
  ),
  paku: (
    <>
      {f("M4 30H44V43H4z", K)}
      {[10, 20, 30, 40].map((x) => (
        <g key={x}>{f(`M${x - 4} 30L${x} 8 ${x + 4} 30z`, S)}</g>
      ))}
    </>
  ),
  benteng: (
    <>
      {f("M6 44V10H13V16H20V10H28V16H35V10H42V44z", "#93a1b5")}
      {f("M19 44V32Q24 25 29 32V44z", I)}
    </>
  ),
  gencet: (
    <>
      {f("M3 6H13V42H3zM35 6H45V42H35z", "#7d8794")}
      <C x={24} y={24} r={6} f={R} w={w} />
    </>
  ),
  karat: (
    <>
      {f("M10 8L19 12H29L38 8 42 20 35 24V42H13V24L6 20z", "#b06a3c")}
      {f("M24 12V42M18 24H30M18 32H30")}
    </>
  ),
  runtuh: (
    <>
      {shield("#b06a3c", 10, 0, 0.6)}
      {rock(12, 36, 0.75)}
      {rock(36, 37, 0.75)}
      {rock(25, 40, 0.6)}
    </>
  ),
  jamur: shroom(24, 26, V, 1.5),
  encer: (
    <>
      {shield("#8fd6a4", 0, 0, 1)}
      {drop(24, 25, V, 1)}
    </>
  ),
  jarum: (
    <>
      {f("M44 4L26 20 18 30 28 22z", S)}
      {drop(13, 35, G, 0.9)}
    </>
  ),
  awan: (
    <>
      {f(
        "M10 32Q2 30 5 22 8 16 15 19 18 8 28 11 36 12 36 20 46 20 44 29 41 34 34 32z",
        "#9fd36a",
      )}
      <circle cx="16" cy="26" r="2.500" fill={I} />
      <circle cx="26" cy="21" r="2.500" fill={I} />
      <circle cx="34" cy="27" r="2.500" fill={I} />
    </>
  ),
  lendir: (
    <>
      {f(
        "M10 8H38V24Q36 34 32 24 28 44 24 26 20 38 16 26 12 32 10 24z",
        "#9fd36a",
      )}
      <circle cx="18" cy="16" r="2.500" fill={P} />
    </>
  ),
  tetes: (
    <>
      {drop(12, 16, G, 0.9)}
      {drop(25, 27, G, 0.9)}
      {drop(37, 37, G, 0.9)}
    </>
  ),
  uap: (
    <>
      {f("M12 24H36L32 44H16z", "#7d8794")}
      <path
        d="M16 18Q10 12 16 6M25 18Q19 10 25 3M34 18Q28 12 34 6"
        stroke="#c78be0"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  peras: (
    <>
      {f("M6 16Q24 8 42 16V24Q24 30 6 24z", SK)}
      {drop(17, 37, G, 0.8)}
      {drop(31, 38, G, 0.8)}
    </>
  ),
  kental: (
    <>
      {drop(24, 26, "#4c1f63", 2)}
      {f("M18 28Q20 36 27 35", "none", 3)}
    </>
  ),
  jamu: (
    <>
      {f("M10 12H38L34 42H14z", "#d9b64a")}
      {f("M8 12H40", "none", 4)}
      {f("M24 20V34M17 27H31", "none", 4)}
    </>
  ),
  kebal: (
    <>
      {shield("#9fd36a")}
      {shroom(24, 24, V, 0.75)}
    </>
  ),
  spora: (
    <>
      {shroom(15, 28, R, 1)}
      {shroom(34, 31, B, 0.85)}
      <circle cx="24" cy="8" r="2.500" fill="#c9f07a" />
      <circle cx="38" cy="12" r="2" fill="#c9f07a" />
      <circle cx="8" cy="10" r="2" fill="#c9f07a" />
    </>
  ),
  wabah: (
    <>
      {skull}
      {drop(38, 37, G, 0.8)}
    </>
  ),
  kuali: (
    <>
      {f("M6 20H42Q42 42 24 42T6 20z", "#3a4353")}
      {f("M4 20H44", "none", 5)}
      <circle cx="16" cy="13" r="4" fill="#9fd36a" stroke={I} strokeWidth="2" />
      <circle cx="28" cy="10" r="5" fill="#9fd36a" stroke={I} strokeWidth="2" />
    </>
  ),
  semburan: (
    <g transform="rotate(68 24 24)">
      {fire(17, 45, 0.95)}
      {fire(31, 45, 1.25)}
    </g>
  ),
  korek: (
    <>
      {stick("M14 44L28 22", "#e2c79a", 3)}
      {fire(30, 25, 0.75)}
    </>
  ),
  sulut: fire(23, 43, 1.25),
  bola: (
    <>
      {fire(24, 27, 0.8)}
      <C x={24} y={30} r={13} f="#3a4353" w={w} />
    </>
  ),
  asap: (
    <>
      {f(
        "M8 40Q0 34 8 28 4 16 16 18 20 6 30 12 42 12 40 24 48 32 38 40z",
        "#b9c2ce",
      )}
      {fire(24, 42, 0.5)}
    </>
  ),
  suluh: (
    <>
      {stick("M12 44L18 26")}
      {stick("M36 44L30 26")}
      {fire(17, 27, 0.7)}
      {fire(31, 27, 0.7)}
    </>
  ),
  sergap: (
    <>
      {f("M4 4H44V44H4z", "#1a2030")}
      <circle cx="16" cy="20" r="3.500" fill={Y} />
      <circle cx="28" cy="20" r="3.500" fill={Y} />
      {f("M20 40L40 26 42 30 24 44z", S)}
    </>
  ),
  arang: (
    <>
      {rock(16, 34, 0.9, "#2a2f3a")}
      {rock(33, 34, 0.9, "#2a2f3a")}
      {rock(25, 20, 0.8, "#2a2f3a")}
      <circle cx="25" cy="20" r="3" fill={O} />
    </>
  ),
  terang: (
    <>
      {shield("#ffe08a")}
      {burst(24, 23, 0.8, O)}
    </>
  ),
  ledak: (
    <>
      {burst(24, 24, 1.75, O)}
      {burst(24, 24, 0.95)}
    </>
  ),
  hemat: (
    <>
      {f("M16 20H32V44H16z", P)}
      {f("M24 20V14")}
      {fire(24, 17, 0.45)}
    </>
  ),
  matagelap: (
    <>
      {f("M2 2H46V46H2z", "#1a2030")}
      {eye(V)}
    </>
  ),
  panas: (
    <>
      <C x={24} y={31} r={13} f={SK} w={w} />
      <Eyes x={19} y={31} d={10} r={2.5} />
      {fire(24, 24, 0.75)}
    </>
  ),
  bakar: (
    <>
      {fire(12, 44, 0.85)}
      {fire(36, 44, 0.85)}
      {fire(24, 44, 1.25)}
    </>
  ),
  matahari: (
    <>
      <path
        d="M24 2V9M24 39V46M2 24H9M39 24H46M8 8L13 13M35 35L40 40M40 8L35 13M13 35L8 40"
        {...s}
      />
      <C x={24} y={24} r={11} f={Y} w={w} />
    </>
  ),
  lumpur: (
    <>
      {f(
        "M4 36Q8 26 18 28 22 16 32 24 44 26 44 36 40 43 24 43T4 36z",
        "#7a5230",
      )}
      <circle cx="20" cy="35" r="3" fill="#a5784a" />
    </>
  ),
  sial: (
    <>
      {f("M8 30Q8 14 24 14T40 30Q40 42 24 42T8 30z", "#1a2030")}
      {f("M12 18L10 4 21 13M36 18L38 4 27 13", "#1a2030")}
      <circle cx="17" cy="27" r="3.500" fill={Y} />
      <circle cx="31" cy="27" r="3.500" fill={Y} />
    </>
  ),
};
const bottle = (c: string, y = 24) => (
  <>
    {f("M19 5H29V15Q40 21 39 32 37 43 24 43T9 32Q8 21 19 15z", "#e6f3f7")}
    <path d={`M10.500 ${y}H37.500Q40 41.500 24 41.500T10.500 ${y}z`} fill={c} />
    {f("M19 5H29V15Q40 21 39 32 37 43 24 43T9 32Q8 21 19 15z")}
    {f("M17 5H31", "none", 4)}
  </>
);
const RAM: Record<RamuanId, ReactNode> = {
  merah: bottle(R),
  minyak: (
    <>
      {f("M8 14H36V43H8z", R)}
      {f("M14 14V6H28V14M36 20L44 12")}
      {drop(22, 29, Y, 0.9)}
    </>
  ),
  api: (
    <>
      {bottle(O, 22)}
      {fire(24, 39, 0.55)}
    </>
  ),
  hijau: bottle("#58a83a"),
  batu: (
    <>
      {bottle("#93a1b5", 28)}
      {rock(24, 33, 0.6)}
    </>
  ),
  petir: (
    <>
      {f("M10 12H38L34 44H14z", "#5b3413")}
      {f("M14 16H22V24H14zM25 20H33V28H25z", "#d9f0ff")}
      {f("M28 12L34 2")}
    </>
  ),
  otot: (
    <>
      {f("M10 26Q10 8 24 8T38 26V30H10z", P)}
      {f("M8 30H40L34 42H14z", B)}
      <circle cx="24" cy="21" r="7" fill={Y} />
    </>
  ),
  kabut: bottle("#c7bedb", 18),
  tidur: (
    <>
      {bottle("#8fd6a4")}
      <text
        x="24"
        y="34"
        textAnchor="middle"
        fontSize="13"
        fontWeight="800"
        fill={I}
      >
        zZ
      </text>
    </>
  ),
};
const JIM: Record<JimatId, ReactNode> = {
  helmtua: CARD.helm,
  kendi: (
    <>
      {f("M14 18Q4 24 8 36 12 44 24 44T40 36Q44 24 34 18z", "#c8642c")}
      {f("M18 18V6H30V18")}
      {f("M10 28H38")}
    </>
  ),
  jerigen: RAM.minyak,
  akik: (
    <>
      {f("M8 30A16 13 0 1 0 40 30A16 13 0 1 0 8 30", Y)}
      {f("M15 30A9 7 0 1 0 33 30A9 7 0 1 0 15 30", P)}
      {f("M14 12L24 5 34 12 24 21z", R)}
    </>
  ),
  batok: (
    <>
      {f("M5 20H43Q43 42 24 42T5 20z", "#7a5230")}
      <ellipse cx="24" cy="20" rx="19" ry="6" fill={P} {...s} strokeWidth={w} />
    </>
  ),
  termos: (
    <>
      {f("M14 14H34V44H14z", R)}
      {f("M16 4H32V14H16z", S)}
      {f("M34 20Q42 20 42 28T34 36")}
    </>
  ),
  sandal: (
    <>
      {f(
        "M24 4C36 4 36 18 33 26 31 34 35 44 24 44S17 34 15 26C12 18 12 4 24 4z",
        K,
      )}
      {f("M13 24L24 14 35 24M14 30H34", "none", 4)}
    </>
  ),
  peta: CARD.rencana,
  lentera: (
    <>
      {f("M14 16H34V38H14z", "#ffe59a")}
      {f("M10 38H38V44H10zM12 10H36V16H12z", S)}
      {f("M16 10Q24 0 32 10")}
      {fire(24, 36, 0.5)}
    </>
  ),
  bawang: (
    <>
      {[8, 20, 32].map((x, i) => (
        <g key={x} transform={`translate(${x + 4} ${i === 1 ? 30 : 24})`}>
          {f("M0-9Q9-2 8 6 6 11 0 11T-8 6Q-9-2 0-9z", P)}
          {f("M0-9V11", "none", 1.5)}
        </g>
      ))}
      {f("M4 14Q24 2 44 14")}
    </>
  ),
  dompet: (
    <>
      {f("M5 12H40V38H5z", K)}
      {f("M28 20H44V31H28z", "#8d5a2c")}
      <circle cx="34" cy="25.500" r="2.500" fill={Y} />
    </>
  ),
  kentongan: (
    <g transform="rotate(20 24 24)">
      {f("M15 4H33V44H15z", K)}
      {f("M22 12H26V36H22z", I)}
    </g>
  ),
  ketapel: (
    <>
      {stick("M24 44V28M24 28L12 12M24 28L36 12")}
      {f("M12 10Q24 24 36 10", "none", 3)}
      {rock(24, 17, 0.4)}
    </>
  ),
  bubuk: (
    <>
      {f("M12 18H36L40 43H8z", "#f1dfb5")}
      {f("M14 18Q24 8 34 18M12 12L18 18M36 12L30 18")}
      <circle cx="20" cy="31" r="2" fill={R} />
      <circle cx="28" cy="35" r="2" fill={R} />
      <circle cx="28" cy="27" r="2" fill={R} />
    </>
  ),
  keris: (
    <>
      {f("M20 4Q28 12 22 18 28 24 24 32H16Q20 24 14 18 20 12 20 4z", "#b06a3c")}
      {f("M10 32H30V37H10z", K)}
      {f("M16 37H24V46H16z", K)}
      {drop(37, 22, G, 0.8)}
    </>
  ),
  bantal: (
    <>
      {f("M12 34V18Q12 6 26 6T40 18V26Q40 34 32 34z", R)}
      {f("M12 34H34V43H12z", P)}
      {f("M12 22Q22 22 22 14")}
    </>
  ),
  gabus: (
    <>
      {f("M12 6L20 10H28L36 6 40 20V43H8V20z", O)}
      {f("M24 10V43M8 24H40M8 34H40")}
    </>
  ),
  jam: (
    <>
      {f("M10 6H38M10 42H38", "none", 5)}
      {f(
        "M13 7H35Q34 18 26 24 34 30 35 41H13Q14 30 22 24 14 18 13 7z",
        "#d9f0ff",
      )}
      <path d="M16 40Q24 30 32 40zM18 13H30L24 21z" fill={Y} />
    </>
  ),
  kucing: (
    <>
      {f("M9 26L8 6 19 14H29L40 6 39 26Q38 41 24 41T9 26z", O)}
      <circle cx="17" cy="25" r="3" fill={I} />
      <circle cx="31" cy="25" r="3" fill={I} />
      {f("M21 32L24 34 27 32M20 14V20M28 14V20")}
    </>
  ),
  saku: (
    <>
      {f("M10 5H38L41 44H28L24 20 20 44H7z", "#7a8f4a")}
      {f("M9 26H17V35H9zM31 26H39V35H31z", "#93a85e")}
    </>
  ),
  asah: (
    <>
      {f("M6 26L34 12 42 20 14 36z", S)}
      {f("M6 26V34L14 44V36M42 20V28L14 44", "#7d8794")}
    </>
  ),
  tulang: (
    <>
      {stick("M12 36L36 12", P, 7)}
      <C x={9} y={33} r={4} w={w} />
      <C x={15} y={39} r={4} w={w} />
      <C x={33} y={9} r={4} w={w} />
      <C x={39} y={15} r={4} w={w} />
    </>
  ),
  buku: (
    <>
      {f("M8 6H38V42H8z", B)}
      {f("M14 6V42M20 16H32M20 24H32")}
    </>
  ),
  sumbu: (
    <>
      {f("M18 44Q8 34 22 28T26 12", "none", 5)}
      {fire(27, 16, 0.5)}
    </>
  ),
  akar: (
    <>
      {f("M14 4H30V24L42 30V40H14z", "#4d7a3a")}
      {f("M12 40H44", "none", 5)}
    </>
  ),
  tasbih: (
    <>
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <C
            key={i}
            x={24 + Math.cos(a) * 15}
            y={24 + Math.sin(a) * 15}
            r={4.2}
            f={K}
            w={2}
          />
        );
      })}
    </>
  ),
  jantung: (
    <>
      {heart("#7d8794")}
      {f("M16 16L22 24 17 31M30 14L28 26", "none", 2)}
    </>
  ),
  topeng: (
    <>
      {f("M8 8Q24 0 40 8 42 32 24 45 6 32 8 8z", "#e9cfa6")}
      <path
        d="M13 19Q18 14 22 20 17 24 13 19zM26 20Q30 14 35 19 31 24 26 20z"
        fill={I}
      />
      {f("M28 4L23 13 30 18M17 33Q24 38 31 33")}
    </>
  ),
  mataketiga: eye(R),
  karung: (
    <>
      {f("M16 16Q2 30 8 40 24 48 40 40 46 30 32 16z", K)}
      {f("M14 6Q24 12 34 6L32 16H16z", K)}
      <C x={24} y={30} r={7} f={Y} w={w} />
    </>
  ),
  kitab: (
    <>
      {f("M4 12Q14 6 24 12 34 6 44 12V40Q34 34 24 40 14 34 4 40z", P)}
      {f("M24 12V40M10 18H18M10 25H18M30 18H38M30 25H38", "none", 2)}
      {drop(37, 38, "#5bb8ea", 0.7)}
    </>
  ),
};
const ISI: Partial<Record<Isi | "rajagua", ReactNode>> = {
  lawan: (
    <>
      {f("M8 8L34 36M40 8L14 36", "none", 7)}
      <path
        d="M8 8L34 36M40 8L14 36"
        stroke={S}
        strokeWidth="3.500"
        strokeLinecap="round"
      />
      {f("M28 40L40 30M20 40L8 30", "none", 5)}
    </>
  ),
  besar: (
    <>
      {skull}
      {f("M8 12L2 2 14 6M40 12L46 2 34 6", R)}
    </>
  ),
  harta: (
    <>
      {f("M6 22Q6 10 24 10T42 22z", K)}
      {f("M5 22H43V42H5z", "#a5632c")}
      {f("M19 19H29V29H19z", Y)}
    </>
  ),
  acara: (
    <text
      x="24"
      y="26"
      fontSize="40"
      fontWeight="800"
      textAnchor="middle"
      dominantBaseline="central"
      fill={Y}
      stroke={I}
      strokeWidth="5"
      paintOrder="stroke"
    >
      ?
    </text>
  ),
  warung: (
    <>
      {f("M7 20V43H41V20", P)}
      {f(
        "M4 20L9 7H39L44 20Q39 26 34 20 29 26 24 20 19 26 14 20 9 26 4 20z",
        G,
      )}
      {f("M7 32H41V43H7z", K)}
    </>
  ),
  unggun: (
    <>
      {stick("M8 42L40 34", K, 5)}
      {stick("M40 42L8 34", K, 5)}
      {fire(24, 37, 1)}
    </>
  ),
  tangga: (
    <>
      {f("M4 10H14V20H24V30H34V40H44V44H4z", "#93a1b5")}
      {arrow("M28 6L42 20M42 9V21H30", Y)}
    </>
  ),
  minyak: RAM.minyak,
  koin: (
    <>
      <C x={17} y={30} r={11} f={Y} w={w} />
      <C x={31} y={20} r={11} f={Y} w={w} />
      {f("M31 15V25")}
    </>
  ),
  rajagua: (
    <>
      {f("M7 38L5 14 16 24 24 8 32 24 43 14 41 38z", Y)}
      {f("M7 38H41V44H7z", R)}
    </>
  ),
};
const ACR: Record<AcaraId, ReactNode> = {
  sumur: (
    <>
      {f("M8 26H40V43H8z", "#93a1b5")}
      {f("M10 26V10M38 26V10M6 10L24 2 42 10z", K)}
      {f("M24 10V22M19 22H29L27 30H21z", S)}
    </>
  ),
  gerobak: (
    <>
      {f("M4 14H40V32H4z", B)}
      {f("M4 14L8 4H36L40 14z", R)}
      <C x={13} y={37} r={6} w={w} />
      <C x={32} y={37} r={6} w={w} />
      {f("M40 20L46 16")}
      <text
        x="22"
        y="26"
        fontSize="10"
        fontWeight="800"
        textAnchor="middle"
        fill={P}
      >
        BAKSO
      </text>
    </>
  ),
  arca: (
    <svg x="0" y="0" width="48" height="48" viewBox="0 -6 100 106">
      {FOE.arca}
    </svg>
  ),
  jamur: CARD.spora,
  tidur: (
    <>
      <C x={24} y={28} r={16} f={SK} w={w} />
      {f("M14 26H20M28 26H34M20 36Q24 33 28 36")}
      <text
        x="40"
        y="12"
        fontSize="14"
        fontWeight="800"
        textAnchor="middle"
        fill={P}
      >
        zZ
      </text>
    </>
  ),
  peti: ISI.harta,
  kakek: (
    <>
      <C x={24} y={18} r={11} f={SK} w={w} />
      {f("M12 22Q12 44 24 46 36 44 36 22 24 30 12 22z", P)}
      {f("M10 14Q24-4 38 14z", K)}
    </>
  ),
  cermin: (
    <>
      <ellipse
        cx="24"
        cy="28"
        rx="20"
        ry="13"
        fill="#5bb8ea"
        {...s}
        strokeWidth={w}
      />
      <ellipse
        cx="24"
        cy="28"
        rx="11"
        ry="6"
        fill="none"
        stroke={P}
        strokeWidth="2.500"
      />
      {f("M20 4H30V20H20z", P)}
    </>
  ),
  lubang: (
    <>
      <ellipse
        cx="24"
        cy="26"
        rx="20"
        ry="16"
        fill={I}
        stroke="#7d8794"
        strokeWidth="4"
      />
      <circle cx="19" cy="25" r="3" fill={Y} />
      <circle cx="29" cy="25" r="3" fill={Y} />
    </>
  ),
  bengkel: (
    <>
      {f(
        "M4 18H36Q38 26 44 26 40 34 30 32V38H36V44H10V38H16V32Q4 30 4 18z",
        "#7d8794",
      )}
      {burst(28, 10, 0.6)}
    </>
  ),
  kucing: JIM.kucing,
  judi: (
    <>
      {skull}
      <g transform="translate(30 28) rotate(12)">
        {f("M0 0H15V15H0z", P)}
        <circle cx="4" cy="4" r="1.800" fill={R} />
        <circle cx="11" cy="11" r="1.800" fill={R} />
      </g>
    </>
  ),
};
export type Pic =
  | { kartu: CardId }
  | { jimat: JimatId }
  | { ramuan: RamuanId }
  | { isi: Isi | "rajagua" }
  | { acara: AcaraId };
export const Icon = (p: Pic) => (
  <svg className="tg-icon" viewBox="0 0 48 48" aria-hidden="true">
    {"kartu" in p
      ? CARD[p.kartu]
      : "jimat" in p
        ? JIM[p.jimat]
        : "ramuan" in p
          ? RAM[p.ramuan]
          : "isi" in p
            ? ISI[p.isi]
            : ACR[p.acara]}
  </svg>
);
