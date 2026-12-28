// Gambar Kartu Bom: isi tiap kartu, paket di ban berjalan, dan kotaknya di halaman depan. Semua digambar sendiri.
import type { CSSProperties, ReactNode } from "react";
import {
  BOM_CARDS,
  type BomEventId,
  type BomKind,
} from "../../server/src/bom-cards";

const INK = "#10141c",
  PAPER = "#fffdf7",
  RED = "#d9381e",
  YELLOW = "#f2b01e",
  KRAFT = "#cf9a5f",
  KRAFT2 = "#e2b67f",
  KRAFT3 = "#9c6a36",
  STEEL = "#c9d2de";
const line = {
  stroke: INK,
  strokeWidth: 4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Kotak kecil berpusat di 0,0, lebar 40 */
const Box = ({
  x = 0,
  y = 0,
  s = 1,
  r = 0,
}: {
  x?: number;
  y?: number;
  s?: number;
  r?: number;
}) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect
      x="-20"
      y="-16"
      width="40"
      height="32"
      rx="2"
      fill={KRAFT}
      {...line}
    />
    <path d="M-20-6H20" {...line} strokeWidth="3" />
    <path d="M-4-16H4V2H-4z" fill={PAPER} opacity=".85" />
  </g>
);
/** Tiga dinamit diikat, dengan jam. Berpusat di 0,0, lebar kira-kira 70 */
export const Bomb = () => (
  <>
    <path
      d="M0-26C2-44 18-46 26-38"
      fill="none"
      stroke={INK}
      strokeWidth="5"
      strokeLinecap="round"
    />
    <g className="kb-spark">
      <path
        d="M28-52l3 9 9-3-5 8 8 5-10 1 1 10-7-7-7 7 2-10-9-2 9-5-4-8 8 4z"
        fill={YELLOW}
        stroke={RED}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </g>
    {[-22, 0, 22].map((x) => (
      <g key={x}>
        <rect
          x={x - 11}
          y="-26"
          width="22"
          height="56"
          rx="6"
          fill={RED}
          {...line}
        />
        <path
          d={`M${x - 5}-18V20`}
          stroke="#ff8d78"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    ))}
    <path d="M-34 14H34V24H-34z" fill={INK} />
    <circle cy="2" r="17" fill={PAPER} {...line} />
    <path d="M0-8V2L7 7" {...line} fill="none" />
  </>
);
const eyes = (x: number, y: number, d: number) => (
  <>
    <circle cx={x} cy={y} r="3.500" fill={INK} />
    <circle cx={x + d} cy={y} r="3.500" fill={INK} />
  </>
);

const ART: Record<BomKind, { c: string; draw: ReactNode }> = {
  bom: {
    c: "#2a0f10",
    draw: (
      <g transform="translate(48 60)">
        <Bomb />
      </g>
    ),
  },
  gunting: {
    c: "#2b8449",
    draw: (
      <>
        <path
          d="M4 34C24 20 34 48 46 34M60 30C72 18 82 40 98 26"
          fill="none"
          stroke={RED}
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M46 34l5-5M46 34l6 3M60 30l-6-3M60 30l-5 5"
          stroke={YELLOW}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M40 14L58 58 50 62z" fill={STEEL} {...line} />
        <path d="M66 12L46 58 54 62z" fill="#eef2f7" {...line} />
        <ellipse
          cx="36"
          cy="76"
          rx="13"
          ry="15"
          transform="rotate(24 36 76)"
          fill="none"
          stroke={INK}
          strokeWidth="13"
        />
        <ellipse
          cx="68"
          cy="76"
          rx="13"
          ry="15"
          transform="rotate(-24 68 76)"
          fill="none"
          stroke={INK}
          strokeWidth="13"
        />
        <ellipse
          cx="36"
          cy="76"
          rx="13"
          ry="15"
          transform="rotate(24 36 76)"
          fill="none"
          stroke={YELLOW}
          strokeWidth="6"
        />
        <ellipse
          cx="68"
          cy="76"
          rx="13"
          ry="15"
          transform="rotate(-24 68 76)"
          fill="none"
          stroke={YELLOW}
          strokeWidth="6"
        />
        <circle cx="52" cy="54" r="4" fill={INK} />
      </>
    ),
  },
  retur: {
    c: "#76428c",
    draw: (
      <>
        <Box x={52} y={62} s={1.35} />
        <path
          d="M22 40C22 12 78 8 82 34"
          fill="none"
          stroke={INK}
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M22 40C22 12 78 8 82 34"
          fill="none"
          stroke={YELLOW}
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path d="M8 34L36 36 20 56z" fill={YELLOW} {...line} />
      </>
    ),
  },
  cuti: {
    c: "#0f7c8a",
    draw: (
      <>
        <circle cx="74" cy="24" r="13" fill={YELLOW} />
        <path
          d="M6 84Q50 70 94 84"
          stroke="#0a525c"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M18 22V84M84 40V84"
          stroke="#5b3413"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M18 40Q50 88 84 48"
          fill="none"
          stroke={INK}
          strokeWidth="17"
        />
        <path
          d="M18 40Q50 88 84 48"
          fill="none"
          stroke={RED}
          strokeWidth="10"
        />
        <path
          d="M30 55Q50 76 70 62"
          fill="none"
          stroke={PAPER}
          strokeWidth="3"
        />
        <circle cx="36" cy="46" r="10" fill="#e8b48a" {...line} />
        <path d="M25 43Q36 28 47 42L52 46 25 45z" fill="#2b5c9e" {...line} />
        <path
          d="M46 58Q60 62 72 52"
          stroke="#2b5c9e"
          strokeWidth="11"
          strokeLinecap="round"
        />
        <path
          d="M52 34h8l-8 9h8M64 18h6l-6 7h6"
          fill="none"
          stroke={PAPER}
          strokeWidth="3.500"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  oper: {
    c: "#c2560a",
    draw: (
      <>
        <Box x={66} y={30} s={0.95} r={14} />
        <Box x={78} y={62} s={0.8} r={-10} />
        <path
          d="M34 22l12-6M30 36l14-2M48 66l12 2"
          stroke={PAPER}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="24" cy="38" r="11" fill="#e8b48a" {...line} />
        <path d="M12 36Q22 18 36 34L41 37 12 38z" fill={YELLOW} {...line} />
        <path d="M12 90V66Q12 52 26 52T40 64V90z" fill="#2b5c9e" {...line} />
        <path
          d="M32 60L54 48"
          stroke={INK}
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M32 60L54 48"
          stroke="#e8b48a"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </>
    ),
  },
  sinar: {
    c: "#2b5c9e",
    draw: (
      <>
        <rect
          x="10"
          y="20"
          width="80"
          height="58"
          rx="7"
          fill="#0c1a30"
          {...line}
        />
        <path
          d="M22 34H78V68H22z"
          fill="none"
          stroke="#5fd4ff"
          strokeWidth="3"
        />
        <path
          d="M22 44H78M45 34V44H55V34"
          stroke="#5fd4ff"
          strokeWidth="2.500"
          fill="none"
        />
        <path
          d="M36 62c-3-3-1-7 3-6l14-2c-1-4 4-6 6-3 4-1 6 4 3 6 1 4-4 6-6 3l-14 3c0 4-5 4-6-1z"
          fill="#bdefff"
        />
        <path d="M4 50H96" stroke={RED} strokeWidth="4" strokeLinecap="round" />
        <path d="M34 88H66M50 78V88" {...line} strokeWidth="6" />
      </>
    ),
  },
  oleng: {
    c: "#a3621b",
    draw: (
      <>
        <Box x={76} y={22} s={0.72} r={24} />
        <Box x={84} y={52} s={0.7} r={-18} />
        <g transform="rotate(-13 40 80)">
          <path
            d="M58 18V82H90"
            fill="none"
            stroke={INK}
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 56V28H46L54 56"
            fill="none"
            stroke={INK}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path d="M10 54H56V78H10z" fill={YELLOW} {...line} />
          <circle
            cx="33"
            cy="42"
            r="8"
            fill="#e8b48a"
            {...line}
            strokeWidth="3"
          />
          <circle cx="21" cy="80" r="9" fill={INK} />
          <circle cx="47" cy="80" r="9" fill={INK} />
          <circle cx="21" cy="80" r="3.500" fill={STEEL} />
          <circle cx="47" cy="80" r="3.500" fill={STEEL} />
        </g>
        <path
          d="M4 40l-1 0M10 20l6 7M24 10l3 8"
          stroke={PAPER}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </>
    ),
  },
  jatah: {
    c: "#cf2468",
    draw: (
      <>
        <g transform="rotate(-8 60 34)">
          <rect
            x="42"
            y="8"
            width="34"
            height="46"
            rx="4"
            fill={PAPER}
            {...line}
          />
          <path d="M52 26c0-9 14-9 14 0 0 6-7 5-7 11" fill="none" {...line} />
          <circle cx="59" cy="45" r="2.800" fill={INK} />
        </g>
        <path
          d="M2 74L26 62Q34 58 44 62L62 64Q70 66 66 72L50 74 76 62Q88 58 90 66 90 70 84 74L56 90Q50 93 42 92L2 92z"
          fill="#e8b48a"
          {...line}
        />
        <path d="M2 68L20 62V96H2z" fill="#2b5c9e" {...line} />
      </>
    ),
  },
  belakang: {
    c: "#46536b",
    draw: (
      <>
        <rect
          x="24"
          y="8"
          width="54"
          height="80"
          rx="3"
          fill="#1b2230"
          {...line}
        />
        <path d="M30 14H60L52 22V88H30z" fill="#ffe08a" />
        <path d="M52 22L72 14V88L52 94z" fill="#8a5a2c" {...line} />
        <circle cx="58" cy="56" r="3" fill={YELLOW} />
        <Box x={36} y={76} s={0.75} />
        <path d="M6 88H94" {...line} />
        <rect
          x="34"
          y="-1"
          width="32"
          height="11"
          rx="3"
          fill="#2b8449"
          {...line}
          strokeWidth="3"
        />
      </>
    ),
  },
  hidung: {
    c: "#d9381e",
    draw: (
      <>
        <circle cx="72" cy="42" r="21" fill={PAPER} {...line} />
        <circle
          cx="72"
          cy="42"
          r="12"
          fill="none"
          stroke={RED}
          strokeWidth="6"
        />
        {eyes(66, 40, 12)}
        <path d="M66 52Q72 46 78 52" fill="none" stroke={INK} strokeWidth="3" />
        <path d="M4 56H26V88H4z" fill="#2b5c9e" {...line} />
        <path
          d="M26 58H38Q44 56 44 58L66 60Q74 64 66 70L46 70Q52 76 46 80 48 88 38 88H26z"
          fill="#e8b48a"
          {...line}
        />
        <path d="M38 70H46M36 80H46" {...line} strokeWidth="3" />
      </>
    ),
  },
  balik: {
    c: "#1f6e3b",
    draw: (
      <>
        <path
          d="M22 46C24 20 60 10 78 30"
          fill="none"
          stroke={INK}
          strokeWidth="17"
          strokeLinecap="round"
        />
        <path
          d="M22 46C24 20 60 10 78 30"
          fill="none"
          stroke={PAPER}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path d="M90 14L90 46 60 40z" fill={PAPER} {...line} />
        <path
          d="M78 56C76 82 40 92 22 72"
          fill="none"
          stroke={INK}
          strokeWidth="17"
          strokeLinecap="round"
        />
        <path
          d="M78 56C76 82 40 92 22 72"
          fill="none"
          stroke={YELLOW}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path d="M10 88L10 56 40 62z" fill={YELLOW} {...line} />
      </>
    ),
  },
  rapi: {
    c: "#3d5a80",
    draw: (
      <>
        <path
          d="M14 6V94M86 6V94"
          stroke={INK}
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M14 34H86M14 62H86M14 90H86"
          stroke="#dfe6ee"
          strokeWidth="6"
        />
        <Box x={38} y={20} s={0.7} />
        <Box x={66} y={50} s={0.62} r={-8} />
        <Box x={34} y={77} s={0.75} />
        <path
          d="M62 30V8M54 17l8-9 8 9M38 40V56M32 50l6 7 6-7"
          fill="none"
          stroke={YELLOW}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  tukar: {
    c: "#5f3dc4",
    draw: (
      <>
        <g {...line}>
          <path d="M8 14H42V76H8z" fill="#93a1b5" />
          <path d="M58 14H92V76H58z" fill={YELLOW} />
          <path d="M16 24H34M16 32H34M66 24H84M66 32H84" strokeWidth="3" />
        </g>
        <circle cx="34" cy="50" r="3.500" fill={INK} />
        <circle cx="66" cy="50" r="3.500" fill={INK} />
        <path
          d="M26 86H72M64 79l9 7-9 7M36 79l-9 7 9 7"
          fill="none"
          stroke={PAPER}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
  sandal: {
    c: "#e9cfa6",
    draw: (
      <g transform="rotate(20 50 50)">
        <path
          d="M50 6C70 6 72 28 67 48 64 62 74 94 50 94 26 94 36 62 33 48 28 28 30 6 50 6z"
          fill="#2b5c9e"
          {...line}
        />
        <path
          d="M50 14C62 14 64 30 60 47 57 62 64 86 50 86 36 86 43 62 40 47 36 30 38 14 50 14z"
          fill="#7fb0ea"
        />
        <path
          d="M32 54Q38 34 50 26 62 34 68 54"
          fill="none"
          stroke={INK}
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M32 54Q38 34 50 26 62 34 68 54"
          fill="none"
          stroke={RED}
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>
    ),
  },
  panci: {
    c: "#e9cfa6",
    draw: (
      <>
        <path
          d="M8 48H92"
          stroke={INK}
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M8 48H92"
          stroke={STEEL}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M20 40H80V74Q80 86 68 86H32Q20 86 20 74V66L30 60 20 54z"
          fill="#93a1b5"
          {...line}
        />
        <path
          d="M68 48V74"
          stroke="#dfe6ee"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M16 40Q50 18 84 40z"
          fill={STEEL}
          {...line}
          transform="rotate(-7 50 40)"
        />
        <circle cx="48" cy="21" r="6" fill={RED} {...line} />
      </>
    ),
  },
  bebek: {
    c: "#e9cfa6",
    draw: (
      <>
        <path
          d="M8 84Q18 76 28 84T50 84 72 84 94 84"
          fill="none"
          stroke="#2b8ab0"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M16 48Q24 62 42 54 34 40 42 26 52 10 68 18 82 26 76 42 92 58 80 74 70 82 46 82 14 80 16 48z"
          fill={YELLOW}
          {...line}
        />
        <path d="M76 28L95 32 78 41z" fill="#e2701c" {...line} />
        <circle cx="64" cy="29" r="4.500" fill={INK} />
        <path d="M40 62Q52 74 64 60" fill="none" {...line} />
      </>
    ),
  },
  kipas: {
    c: "#e9cfa6",
    draw: (
      <>
        <path d="M50 60V86M30 90H70" {...line} strokeWidth="9" />
        <circle cx="50" cy="40" r="33" fill="#dfe8f2" {...line} />
        <g fill="#0f7c8a" stroke={INK} strokeWidth="3">
          {[0, 120, 240].map((r) => (
            <path
              key={r}
              d="M50 40C38 30 40 12 54 12 66 14 62 32 50 40z"
              transform={`rotate(${r} 50 40)`}
            />
          ))}
        </g>
        <circle
          cx="50"
          cy="40"
          r="22"
          fill="none"
          stroke={INK}
          strokeWidth="1.500"
        />
        <circle cx="50" cy="40" r="6" fill={RED} {...line} />
      </>
    ),
  },
  kaktus: {
    c: "#e9cfa6",
    draw: (
      <>
        <path d="M38 66V30Q38 14 50 14T62 30V66z" fill="#2b8449" {...line} />
        <path
          d="M38 52H28Q20 52 20 42V34M62 46H72Q80 46 80 36V30"
          fill="none"
          stroke={INK}
          strokeWidth="17"
          strokeLinecap="round"
        />
        <path
          d="M38 52H28Q20 52 20 42V34M62 46H72Q80 46 80 36V30"
          fill="none"
          stroke="#2b8449"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M50 22v6M46 60v4M54 54v4"
          stroke={PAPER}
          strokeWidth="2.500"
          strokeLinecap="round"
        />
        {eyes(45, 38, 11)}
        <path
          d="M47 46Q50 50 54 46"
          fill="none"
          stroke={INK}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M30 64H70L65 92H35z" fill="#c8642c" {...line} />
      </>
    ),
  },
};

export const BomIcon = ({ kind }: { kind: BomKind }) => (
  <svg className="kb-icon" viewBox="0 0 100 100" aria-hidden="true">
    {ART[kind].draw}
  </svg>
);
export const BomFace = ({ kind, n = 1 }: { kind: BomKind; n?: number }) => (
  <span className="kb-face" style={{ "--c": ART[kind].c } as CSSProperties}>
    <BomIcon kind={kind} />
    <b>{BOM_CARDS[kind].name}</b>
    {n > 1 && <em>×{n}</em>}
  </span>
);

const EVENT_ART: Record<BomEventId, ReactNode> = {
  gempa: (
    <>
      <Box x={34} y={34} s={1} r={-22} />
      <Box x={68} y={52} s={0.9} r={18} />
      <Box x={36} y={70} s={0.8} r={10} />
      <path
        d="M2 90l12-8 10 10 14-12 12 12 14-10 12 10 10-8 12 6"
        fill="none"
        stroke={YELLOW}
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </>
  ),
  susulan: (
    <>
      <g transform="translate(50 58) scale(.9)">
        <Bomb />
      </g>
      <path
        d="M8 16H28M4 28H20M10 40H18"
        stroke={PAPER}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  thr: (
    <>
      <g {...line}>
        <path d="M14 24H86V78H14z" fill="#2b8449" />
        <path d="M14 24L50 54 86 24" fill="none" />
      </g>
      <circle cx="50" cy="58" r="14" fill={YELLOW} {...line} />
      <path d="M50 50V66M45 54h8M45 62h8" stroke={INK} strokeWidth="3" />
      <path
        d="M12 10l6 8M50 6v10M88 10l-6 8"
        stroke={YELLOW}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  razia: (
    <>
      <circle cx="42" cy="42" r="27" fill="#bdefff" {...line} strokeWidth="7" />
      <path
        d="M62 62L86 86"
        stroke={INK}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <path d="M30 42H54" stroke={RED} strokeWidth="8" strokeLinecap="round" />
    </>
  ),
  lampu: (
    <>
      <path d="M50 8V22" {...line} stroke={STEEL} />
      <path
        d="M50 22C30 22 24 46 38 58V70H62V58C76 46 70 22 50 22z"
        fill="#46536b"
        {...line}
      />
      <path d="M40 76H60M42 84H58" {...line} stroke={STEEL} />
      <path
        d="M14 82L86 18"
        stroke={RED}
        strokeWidth="8"
        strokeLinecap="round"
      />
    </>
  ),
  kunci: (
    <>
      <path
        d="M30 46V32C30 6 70 6 70 32V46"
        fill="none"
        stroke={STEEL}
        strokeWidth="11"
      />
      <rect
        x="18"
        y="44"
        width="64"
        height="46"
        rx="8"
        fill={YELLOW}
        {...line}
      />
      <circle cx="50" cy="62" r="7" fill={INK} />
      <path d="M50 62V76" {...line} strokeWidth="6" />
    </>
  ),
  arus: (
    <>
      <path d="M6 72H94" {...line} stroke="#64748f" strokeWidth="10" />
      {[18, 40, 62, 84].map((x) => (
        <circle
          key={x}
          cx={x}
          cy="86"
          r="7"
          fill={INK}
          stroke="#64748f"
          strokeWidth="3"
        />
      ))}
      <Box x={60} y={50} s={1} />
      <path
        d="M52 18H12M26 6L10 18 26 30"
        fill="none"
        stroke={YELLOW}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
};
export const EventIcon = ({ id }: { id: BomEventId }) => (
  <svg className="kb-icon" viewBox="0 0 100 100" aria-hidden="true">
    {EVENT_ART[id]}
  </svg>
);

/** Paket di ban berjalan. `seen`: isinya kamu tahu, jadi tampak tembus pandang */
export function Parcel({ look, seen }: { look: number; seen?: BomKind }) {
  const tall = [0, 8, 3, 12, 5][look % 5],
    sticker = look % 3;
  return (
    <svg className="kb-parcel" viewBox="0 0 100 100" aria-hidden="true">
      <g transform={`translate(0 ${12 - tall})`}>
        <path
          d="M6 22L20 6H94L82 22z"
          fill={KRAFT2}
          {...line}
          strokeWidth="3"
        />
        <path
          d="M82 22L94 6V68L82 88z"
          fill={KRAFT3}
          {...line}
          strokeWidth="3"
        />
      </g>
      <path
        d={`M6 ${34 - tall}H82V100H6z`}
        fill={seen ? "#0c1a30" : KRAFT}
        {...line}
        strokeWidth="3"
      />
      {seen ? (
        <svg
          x="10"
          y={36 - tall}
          width="68"
          height={60 + tall}
          viewBox="0 0 100 100"
        >
          {ART[seen].draw}
        </svg>
      ) : (
        <>
          <path
            d={`M37 ${35 - tall}H51V${56 - tall / 2}H37z`}
            fill={PAPER}
            opacity=".8"
          />
          {sticker === 0 && (
            <>
              <rect x="14" y="68" width="30" height="21" rx="2" fill={PAPER} />
              <path d="M18 74H39M18 80H33" stroke={INK} strokeWidth="2.500" />
            </>
          )}
          {sticker === 1 && (
            <path
              d="M60 90V74M54 80l6-7 6 7M72 90V74M66 80l6-7 6 7"
              stroke={INK}
              strokeWidth="3"
              fill="none"
            />
          )}
          {sticker === 2 && (
            <g transform="rotate(-8 30 80)">
              <rect x="12" y="70" width="42" height="17" rx="2" fill={RED} />
              <text
                x="33"
                y="82.500"
                fontSize="11"
                fontWeight="800"
                textAnchor="middle"
                fill={PAPER}
              >
                AWAS
              </text>
            </g>
          )}
        </>
      )}
    </svg>
  );
}

/** Kotak di halaman depan, kanvas 200x200 */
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
export const BomTile = () => (
  <>
    <path d="M70 0H130L196 164H4z" fill="#ffd873" opacity=".2" />
    <path d="M78 0H122L118 14H82z" fill={INK} />
    <ellipse cx="100" cy="14" rx="18" ry="5" fill="#ffe9a8" />
    <path d="M0 162H200V200H0z" fill="#2a3346" />
    <path d="M0 162H200V170H0z" fill="#56657f" />
    {[16, 58, 100, 142, 184].map((x) => (
      <circle
        key={x}
        cx={x}
        cy="186"
        r="10"
        fill="#141b29"
        stroke="#56657f"
        strokeWidth="4"
      />
    ))}
    <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
      <path d="M-20 116H22V162H-20z" fill={KRAFT} />
      <path d="M176 108H222V162H176z" fill={KRAFT} />
      <path d="M176 124H222" />
    </g>
    <path
      d="M48 92L60 78H152L140 92z"
      fill="#4a2c12"
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <Mv to="translate(0, -20px) rotate(5deg)" o="96px 100px">
      <g transform="translate(94 78) scale(1.08)">
        <Bomb />
      </g>
    </Mv>
    <Mv to="rotate(-46deg)" o="48px 92px" d={60}>
      <path
        d="M48 92L26 72 14 86 38 104z"
        fill={KRAFT2}
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </Mv>
    <Mv to="rotate(40deg)" o="140px 92px" d={60}>
      <path
        d="M140 92L166 70 180 82 154 102z"
        fill={KRAFT2}
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </Mv>
    <path
      d="M46 92H142V162H46z"
      fill={KRAFT}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <path
      d="M142 92L156 78V148L142 162z"
      fill={KRAFT3}
      stroke={INK}
      strokeWidth="4"
      strokeLinejoin="round"
    />
    <g transform="rotate(-7 94 128)">
      <rect x="60" y="112" width="68" height="30" rx="4" fill={RED} />
      <text
        x="94"
        y="128"
        fontSize="20"
        fontWeight="800"
        textAnchor="middle"
        dominantBaseline="central"
        fill={PAPER}
        letterSpacing="-.02em"
      >
        AWAS
      </text>
    </g>
  </>
);
