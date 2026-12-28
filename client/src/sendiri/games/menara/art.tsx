// Gambar Menara Kartu: lambang, muka kartu, dan ikon kartu sakti, alat, izin, dan badai. Kanvas ikon 48x48, semua digambar sendiri.
import type { CSSProperties, ReactNode } from "react";
import type { AlatId, BadaiId, IzinId, Mat, SaktiId, Suit } from "./data";
import { rankName } from "./data";

const I = "#10141c",
  P = "#fffdf7",
  R = "#d9381e",
  Y = "#f2b01e",
  G = "#2b8449",
  B = "#2b5c9e",
  K = "#c78a4b",
  S = "#aebaca",
  V = "#76428c";
const s = {
  stroke: I,
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const F = ({ d, f = "none", w }: { d: string; f?: string; w?: number }) => (
  <path d={d} fill={f} {...s} strokeWidth={w ?? 2.4} />
);
const C = ({
  x,
  y,
  r,
  f = P,
}: {
  x: number;
  y: number;
  r: number;
  f?: string;
}) => <circle cx={x} cy={y} r={r} fill={f} {...s} />;
const L = ({
  x = 24,
  y = 25,
  z = 14,
  f = I,
  children,
}: {
  x?: number;
  y?: number;
  z?: number;
  f?: string;
  children: ReactNode;
}) => (
  <text
    x={x}
    y={y}
    fontSize={z}
    fontWeight="800"
    textAnchor="middle"
    dominantBaseline="central"
    fill={f}
  >
    {children}
  </text>
);
/** Kartu kecil */
const Mini = ({
  x,
  y,
  c = P,
  t,
  r = 0,
}: {
  x: number;
  y: number;
  c?: string;
  t?: string;
  r?: number;
}) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <rect x="-7" y="-10" width="14" height="20" rx="2.500" fill={c} {...s} />
    {t && (
      <L x={0} y={0.5} z={11}>
        {t}
      </L>
    )}
  </g>
);

const PIP = [
  "M10 1C18 8 19 11 18 14 16.500 17 13 16.500 11.200 14.500L13 19H7L8.800 14.500C7 16.500 3.500 17 2 14 1 11 2 8 10 1z",
  "M10 18C2 12 1 8 2 5.500 3.500 2 8 2 10 5.500 12 2 16.500 2 18 5.500 19 8 18 12 10 18z",
  "M9 14.500A4.600 4.600 0 1 1 6 8.300 4.600 4.600 0 1 1 14 8.300 4.600 4.600 0 1 1 11 14.500L13 19H7z",
  "M10 .8L17.500 10 10 19.200 2.500 10z",
];
export const Pip = ({ k }: { k: Suit }) => (
  <svg className="mk-pip" viewBox="0 0 20 20" aria-hidden="true">
    <path d={PIP[k]} fill="currentColor" />
  </svg>
);

/** Muka kartu main; `off`: tidak dihitung karena badai */
export function Face({
  r,
  s: suit,
  m,
  off = false,
}: {
  r: number;
  s: Suit;
  m?: Mat;
  off?: boolean;
}) {
  return (
    <span
      className={`mk-face s${suit}${m ? ` m-${m}` : ""}${off ? " off" : ""}`}
    >
      <b>{rankName(r)}</b>
      <i>
        <Pip k={suit} />
      </i>
      <em>
        <Pip k={suit} />
      </em>
    </span>
  );
}

const SAKTI: Record<SaktiId, ReactNode> = {
  mandor: (
    <>
      <F d="M10 26Q10 8 24 8T38 26z" f={Y} />
      <F d="M6 27H42" w={5} />
      <F d="M20 9V20M28 9V20" />
      <F d="M14 32Q24 44 34 32" f="#e8b48a" />
    </>
  ),
  batako: (
    <>
      <F d="M5 18L14 11H43V31L34 38H5z" f={S} />
      <F d="M5 18H34V38M34 18L43 11" />
      <F d="M10 23H17V33H10zM22 23H29V33H22z" f="#66748a" />
    </>
  ),
  genteng: (
    <>
      <F d="M4 30L24 10 44 30" w={6} />
      <F d="M7 30Q12 38 17 30 22 38 27 30 32 38 41 30L24 14z" f={R} />
      <F d="M24 14V32M15 23V32M33 23V32" />
    </>
  ),
  aspal: (
    <>
      <F d="M14 8H34L44 42H4z" f="#3a4353" />
      <path d="M24 11v6M24 21v7M24 32v8" stroke={P} strokeWidth="3" />
    </>
  ),
  rumput: (
    <>
      <F
        d="M8 40Q8 24 4 16 16 22 16 40 18 18 24 6 30 18 30 40 32 24 44 16 38 26 40 40z"
        f={G}
      />
      <F d="M4 41H44" w={4} />
    </>
  ),
  ubin: (
    <>
      <F d="M24 5L43 24 24 43 5 24z" f={Y} />
      <F d="M24 14L34 24 24 34 14 24z" f={P} />
    </>
  ),
  kembar: (
    <>
      <g transform="rotate(-10 15 24)">
        <F
          d="M15 6C24 6 22 20 21 26 20 34 23 42 15 42S10 34 9 26C8 20 6 6 15 6z"
          f={B}
        />
        <F d="M9 26L15 16 21 26" />
      </g>
      <g transform="rotate(10 34 24)">
        <F
          d="M34 6C43 6 41 20 40 26 39 34 42 42 34 42S29 34 28 26C27 20 25 6 34 6z"
          f={B}
        />
        <F d="M28 26L34 16 40 26" />
      </g>
    </>
  ),
  sekawan: (
    <>
      {[
        [12, 28],
        [36, 28],
        [24, 18],
      ].map(([x, y]) => (
        <g key={x}>
          <F
            d={`M${x - 9} 43Q${x - 9} ${y + 8} ${x} ${y + 8}T${x + 9} 43z`}
            f={x === 24 ? R : x === 12 ? G : B}
          />
          <C x={x} y={y} r={7} f="#e8b48a" />
        </g>
      ))}
    </>
  ),
  bambu: (
    <>
      <F d="M13 4V44M35 4V44" w={8} />
      <path d="M13 4V44M35 4V44" stroke="#8fb85a" strokeWidth="4" />
      <F d="M13 13H35M13 24H35M13 35H35" w={5} />
    </>
  ),
  seragam: (
    <>
      <F
        d="M16 7L4 15 9 24 13 21V42H35V21L39 24 44 15 32 7Q24 15 16 7z"
        f="#ef7d21"
      />
      <F d="M14 28H34M19 13V42M29 13V42" />
      <path d="M14 31.500H34" stroke={Y} strokeWidth="4" />
    </>
  ),
  waterpas: (
    <>
      <F d="M3 17H45V33H3z" f={Y} />
      <F d="M15 21H33V29H15z" f="#c9f07a" />
      <C x={24} y={25} r={3} f={P} />
    </>
  ),
  akrobat: (
    <>
      <C x={24} y={33} r={10} f={R} />
      <F d="M17 26L31 40" />
      <path d="M24 23V13M24 16L14 8M24 16L34 8" {...s} strokeWidth="4" />
      <C x={24} y={8} r={5} f="#e8b48a" />
    </>
  ),
  fondasi: (
    <>
      <F d="M20 4H28V26H20z" f={S} />
      <F d="M12 26H36V33H12z" f={S} />
      <F d="M14 33L8 44M24 33V44M34 33L40 44" w={4} />
    </>
  ),
  pakuakhir: (
    <>
      <F d="M14 6H34V13H14z" f={S} />
      <F d="M20 13H28V34L24 44 20 34z" f={S} />
    </>
  ),
  celengan: (
    <>
      <F
        d="M8 24Q8 13 23 13H30L36 8V16Q42 20 42 26 42 34 34 37V42H28V38H19V42H13V36Q8 32 8 24z"
        f="#f0a0a8"
      />
      <circle cx="33" cy="22" r="2" fill={I} />
      <F d="M19 18H26" w={3.5} />
    </>
  ),
  bukukas: (
    <>
      <F d="M9 6H37Q40 6 40 9V42H12Q9 42 9 39z" f={G} />
      <F d="M15 6V42" />
      <F d="M21 14H35M21 20H35" />
      <L x={28} y={31} f={Y}>
        Rp
      </L>
    </>
  ),
  pemulung: (
    <>
      <F d="M12 18H36L33 43H15z" f={K} />
      <F d="M15 18Q24 2 33 18" />
      <F d="M14 26H35M15 34H34M21 18V43M28 18V43" w={1.8} />
    </>
  ),
  mungil: (
    <>
      <F d="M12 23V42H36V23" f={P} />
      <F d="M7 25L24 10 41 25z" f={R} />
      <F d="M20 42V31H28V42z" f={B} />
    </>
  ),
  ganjil: (
    <>
      <F d="M17 34Q8 27 10 17T24 6 38 17 31 34z" f={Y} />
      <F d="M18 34H30V42H18z" f={S} />
      <L y={20} z={17}>
        3
      </L>
    </>
  ),
  genap: (
    <>
      <F d="M17 34Q8 27 10 17T24 6 38 17 31 34z" f="#9ad4ff" />
      <F d="M18 34H30V42H18z" f={S} />
      <L y={20} z={17}>
        4
      </L>
    </>
  ),
  arisan: (
    <>
      <Mini x={11} y={25} t="J" r={-14} />
      <Mini x={24} y={22} t="Q" />
      <Mini x={37} y={25} t="K" r={14} />
    </>
  ),
  kos: (
    <>
      <F d="M6 42V22H42V42z" f="#e9cfa6" />
      <F d="M10 20L8 8 18 14 24 5 30 14 40 8 38 20z" f={Y} />
      <F d="M12 28H18V34H12zM30 28H36V34H30zM21 30H27V42H21z" f={B} />
    </>
  ),
  kopi: (
    <>
      <F d="M8 18H34V32Q34 40 26 40H16Q8 40 8 32z" f={P} />
      <F d="M34 21Q43 21 42 27T33 32" />
      <F d="M8 22H34" />
      <path d="M9 23H33V27H9z" fill="#5b3413" />
      <F d="M16 13Q12 9 16 5M25 13Q21 9 25 5" />
    </>
  ),
  lembur: (
    <>
      <C x={24} y={26} r={16} />
      <F d="M24 16V26L31 31" w={3.5} />
      <F d="M8 12L14 6M40 12L34 6" w={4} />
    </>
  ),
  rak: (
    <>
      <F d="M7 6V43M41 6V43M7 16H41M7 28H41M7 40H41" w={4} />
      <F d="M12 8H18V14H12zM22 20H32V26H22zM12 32H24V38H12z" f={K} />
    </>
  ),
  pantang: (
    <>
      <F d="M10 17H31L26 11M38 31H17L22 37" w={4} />
      <circle cx="24" cy="24" r="19" fill="none" stroke={R} strokeWidth="4" />
      <path d="M11 37L37 11" stroke={R} strokeWidth="4" />
    </>
  ),
  sisa: (
    <>
      {[0, 1, 2, 3].map((i) => (
        <F
          key={i}
          d={`M${8 + i} ${36 - i * 6}L24 ${28 - i * 6} ${40 - i} ${36 - i * 6} 24 ${43 - i * 6}z`}
          f={i % 2 ? P : S}
        />
      ))}
    </>
  ),
  tipis: (
    <>
      <F d="M20 6H28V42H20z" f={P} />
      <F d="M4 24H15M10 18L16 24 10 30M44 24H33M38 18L32 24 38 30" w={3} />
    </>
  ),
  lumbung: (
    <>
      <F d="M10 42L6 20 24 6 42 20 38 42z" f={K} />
      <F d="M4 21L24 5 44 21" w={4} />
      <F d="M18 42V28H30V42zM18 28L30 42M30 28L18 42" f="#a56a33" />
    </>
  ),
  toko: (
    <>
      <F d="M7 20V42H41V20" f={P} />
      <F
        d="M4 20L9 7H39L44 20Q39 26 34 20 29 26 24 20 19 26 14 20 9 26 4 20z"
        f={R}
      />
      <F d="M12 29H22V42H12z" f={B} />
      <F d="M27 29H36V36H27z" f={S} />
    </>
  ),
  gema: (
    <>
      <F d="M6 19H14L24 10V38L14 29H6z" f={Y} />
      <F d="M30 18Q34 24 30 30M35 13Q42 24 35 35" w={3.5} />
    </>
  ),
  semut: (
    <>
      <C x={12} y={27} r={8} f="#8b2a16" />
      <C x={25} y={25} r={6} f="#8b2a16" />
      <C x={37} y={22} r={7} f="#8b2a16" />
      <F d="M20 30L16 42M25 31V43M30 30L36 41M38 15L43 7M35 15L33 6" />
    </>
  ),
  rayap: (
    <>
      <F d="M8 8H40V40H8z" f={K} />
      <path
        d="M40 8V22Q30 24 32 14 26 14 28 8zM8 40V28Q18 28 15 40z"
        fill={P}
      />
      <F d="M8 16H26M14 24H30M20 33H40" w={1.8} />
      <C x={27} y={26} r={5} f={P} />
      <F d="M31 23L36 19M31 28L36 31" />
    </>
  ),
  monumen: (
    <>
      <F d="M20 34L22 8 24 4 26 8 28 34z" f={P} />
      <F d="M10 34H38V40H10zM5 40H43V44H5z" f={S} />
      <F d="M20 8Q24 1 28 8" f={Y} />
    </>
  ),
  arsip: (
    <>
      <F d="M8 6H40V43H8z" f={S} />
      <F d="M8 18H40M8 30H40" />
      <F d="M20 12H28M20 24H28M20 36H28" w={4} />
    </>
  ),
  serba: (
    <>
      <F d="M24 24L24 5A19 19 0 0 1 43 24z" f={R} />
      <F d="M24 24L43 24A19 19 0 0 1 24 43z" f={Y} />
      <F d="M24 24L24 43A19 19 0 0 1 5 24z" f={G} />
      <F d="M24 24L5 24A19 19 0 0 1 24 5z" f={B} />
    </>
  ),
  setia: (
    <>
      <F
        d="M24 42C4 28 3 18 8 11 13 5 22 7 24 15 26 7 35 5 40 11 45 18 44 28 24 42z"
        f={R}
      />
      <F d="M15 23H33M15 29H33" w={3} />
    </>
  ),
  bolakaca: (
    <>
      <F d="M8 12L34 6 41 34 15 41z" f="#bfe6f5" />
      <path
        d="M16 17L24 15M17 22L32 18"
        stroke={P}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <F d="M4 36Q14 26 24 34L20 45Q10 46 4 36z" f={Y} />
    </>
  ),
  pelangi: (
    <>
      {(
        [
          [19, R],
          [14.5, Y],
          [10, G],
          [5.5, B],
        ] as const
      ).map(([r, c]) => (
        <path
          key={r}
          d={`M${24 - r} 36A${r} ${r} 0 0 1 ${24 + r} 36`}
          fill="none"
          stroke={c}
          strokeWidth="4.600"
        />
      ))}
      <F d="M4 38H44" />
    </>
  ),
  pintas: (
    <>
      <F d="M6 42H18Q24 42 24 34V22" w={9} />
      <path
        d="M6 42H18Q24 42 24 34V22"
        stroke={S}
        strokeWidth="4"
        fill="none"
      />
      <F d="M12 22L24 6 36 22z" f={G} />
    </>
  ),
  loncat: (
    <>
      <F d="M12 4V44M36 4V44M12 11H36M12 35H36" w={4.5} />
      <path
        d="M14 23H20M28 23H34"
        stroke={R}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  ikut: (
    <>
      <F d="M5 17H43V25H5z" f={K} />
      {[9, 24, 39].map((x) => (
        <g key={x}>
          <C x={x} y={31} r={5} f="#e8b48a" />
          <F d={`M${x - 6} 45Q${x} 34 ${x + 6} 45`} f={B} />
        </g>
      ))}
    </>
  ),
  murid: (
    <>
      <C x={18} y={17} r={9} f="#e8b48a" />
      <F d="M5 43Q5 28 18 28T31 43z" f={P} />
      <F d="M8 13Q18 0 28 13z" f={R} />
      <F d="M35 18L43 24 35 30M43 24H30" w={3.5} />
    </>
  ),
  ratu: (
    <>
      <F d="M7 38L5 14 16 24 24 8 32 24 43 14 41 38z" f={Y} />
      <F d="M7 38H41V43H7z" f={R} />
      <L y={30}>Q</L>
    </>
  ),
  dadu: (
    <g transform="rotate(16 24 24)">
      <F d="M9 9H39V39H9z" f={P} />
      {[
        [17, 17],
        [31, 17],
        [24, 24],
        [17, 31],
        [31, 31],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill={R} />
      ))}
    </g>
  ),
  menara2: (
    <>
      <F d="M7 43V14L14 6 21 14V43zM27 43V14L34 6 41 14V43z" f={V} />
      <F d="M12 20H16M12 27H16M12 34H16M32 20H36M32 27H36M32 34H36" w={3} />
      <F d="M21 24H27" w={4} />
    </>
  ),
  bertuah: (
    <>
      <F d="M24 4L40 16 34 40H14L8 16z" f="#24a08a" />
      <F d="M8 16H40M24 4L16 16 24 40 32 16z" />
    </>
  ),
  naga: (
    <>
      <F
        d="M6 32Q6 18 20 18 24 8 36 10L32 15Q44 18 42 28 36 34 28 31 26 40 14 40 6 40 6 32z"
        f="#2f9e57"
      />
      <F d="M26 23H32" w={3} />
      <F d="M14 18L16 11 20 17M8 22L6 15 13 19" f={Y} />
      <L x={40} y={7} z={10}>
        z
      </L>
    </>
  ),
  sulap: (
    <>
      <F d="M12 26H36L33 43H15z" f={I} />
      <F d="M7 25H41" w={5} />
      <path
        d="M24 20l2-6 6-2-6-2-2-6-2 6-6 2 6 2z"
        fill={Y}
        stroke={I}
        strokeWidth="1.800"
        strokeLinejoin="round"
      />
    </>
  ),
  kontrak: (
    <>
      <F d="M10 5H32L39 12V43H10z" f={P} />
      <F d="M16 15H32M16 22H32" />
      <F d="M17 35Q21 27 24 34T33 32" />
      <C x={34} y={37} r={5} f={R} />
    </>
  ),
  undur: (
    <>
      <F d="M24 5V18" w={4} />
      <F d="M24 18C6 22 10 44 24 44S42 22 24 18z" w={7} />
      <path
        d="M24 18C6 22 10 44 24 44S42 22 24 18z"
        fill="none"
        stroke={Y}
        strokeWidth="3"
      />
    </>
  ),
};
export const matColor: Record<Mat, string> = {
  beton: "#93a0b0",
  baja: "#5f86b8",
  kaca: "#8fd6ee",
  emas: "#f2b01e",
  karet: "#cf6db0",
  akar: "#7da647",
};
const Swatch = ({ m, children }: { m: Mat; children?: ReactNode }) => (
  <>
    <rect
      x="13"
      y="6"
      width="22"
      height="32"
      rx="3.500"
      fill={matColor[m]}
      {...s}
    />
    {children}
  </>
);
const ALAT: Record<AlatId, ReactNode> = {
  palu: (
    <>
      <F d="M22 18L38 42" w={7} />
      <path d="M22 18L38 42" stroke={K} strokeWidth="3" />
      <F d="M6 18L24 6 31 16 13 28z" f={S} />
    </>
  ),
  semen: (
    <Swatch m="beton">
      <F d="M4 36L20 26 28 38 12 44z" f={S} />
      <F d="M24 32L36 24" w={4} />
    </Swatch>
  ),
  las: (
    <Swatch m="baja">
      <path
        d="M24 14l3 6 7-1-5 5 4 6-7-2-4 6-1-7-7-2 6-4-2-7z"
        fill={Y}
        stroke={I}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </Swatch>
  ),
  tungku: (
    <Swatch m="kaca">
      <F
        d="M24 44C12 44 12 32 19 26 19 31 23 31 23 26 23 20 28 18 28 13 37 22 38 44 24 44z"
        f="#ef7d21"
      />
    </Swatch>
  ),
  sepuh: (
    <Swatch m="emas">
      <path
        d="M24 12l2.500 7 7 2.500-7 2.500L24 31l-2.500-7-7-2.500 7-2.500z"
        fill={P}
        stroke={I}
        strokeWidth="1.800"
      />
    </Swatch>
  ),
  getah: (
    <Swatch m="karet">
      <F d="M24 14C32 26 33 34 24 34S16 26 24 14z" f={P} />
    </Swatch>
  ),
  bibit: (
    <Swatch m="akar">
      <F
        d="M24 32V20M24 22Q14 22 14 13 24 13 24 22 24 11 35 11 35 21 24 22"
        f={G}
      />
    </Swatch>
  ),
  kuas: (
    <>
      <F d="M28 20L41 5" w={7} />
      <path d="M28 20L41 5" stroke={K} strokeWidth="3" />
      <F d="M16 18L30 30Q24 44 6 42 14 36 16 18z" f={R} />
    </>
  ),
  dongkrak: (
    <>
      <F d="M24 6L40 22H31V32H17V22H8z" f={G} />
      <F d="M12 41H36" w={5} />
    </>
  ),
  fotokopi: (
    <>
      <Mini x={18} y={20} t="A" />
      <Mini x={31} y={29} t="A" />
    </>
  ),
  cetakan: (
    <>
      <Mini x={11} y={24} c={Y} />
      <Mini x={37} y={24} c={Y} />
      <F d="M20 24H28M25 20L29 24 25 28" />
    </>
  ),
  brankas: (
    <>
      <F d="M7 8H41V40H7z" f={S} />
      <C x={24} y={24} r={9} />
      <F d="M24 15V33M15 24H33" />
      <F d="M12 40V44M36 40V44" w={4} />
    </>
  ),
  undian: (
    <>
      <F d="M4 14H44V21Q39 24 44 27V34H4V27Q9 24 4 21z" f={V} />
      <L f={P} y={24.5} z={18}>
        ?
      </L>
    </>
  ),
  konsultan: (
    <>
      <F d="M6 8H36V32H6z" f={B} />
      <path d="M11 27V18H20V13H31" stroke={P} strokeWidth="2.500" fill="none" />
      <F d="M30 44L40 22 45 25 35 45z" f={Y} />
    </>
  ),
  lakban: (
    <>
      <C x={20} y={24} r={16} f={K} />
      <C x={20} y={24} r={7} />
      <F d="M20 40H44V33H34" f={K} />
    </>
  ),
  kocok: (
    <>
      <F d="M7 16H16L31 34H41M7 34H16L31 16H41" w={4} />
      <F d="M36 10L43 16 36 22M36 28L43 34 36 40" w={3.5} />
    </>
  ),
};
const IZIN: Record<IzinId, ReactNode> = {
  slot: SAKTI.kos,
  tangan: SAKTI.rak,
  tukar: ALAT.kocok,
  susun: SAKTI.lembur,
  bunga: ALAT.brankas,
  denah: ALAT.konsultan,
  diskon: (
    <>
      <F d="M5 10H43V38H5z" f={R} />
      <L f={P}>-25%</L>
    </>
  ),
  tas: (
    <>
      <F d="M4 18Q24 10 44 18V32Q24 44 4 32z" f={K} />
      <F d="M14 21H34V34H14z" f="#e2b67f" />
      <F d="M20 21V27H28V21" />
    </>
  ),
};
const cloud =
  "M12 25Q3 24 5 16 8 10 15 13 18 4 28 7 34 9 34 14 44 13 43 21 41 26 34 25z";
const BADAI: Record<BadaiId, ReactNode> = {
  ribut: (
    <F
      d="M4 16H30Q38 16 37 10T29 8M4 25H38Q45 25 44 32T35 34M4 34H22Q29 34 28 40T21 42"
      w={4}
    />
  ),
  hujan: (
    <>
      <F d={cloud} f="#8fa3c0" />
      <path
        d="M13 31l-3 9M24 31l-3 9M35 31l-3 9"
        stroke="#4aa5e0"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  kabut: (
    <>
      <F d={cloud} f={P} />
      <F d="M6 32H40M10 39H44" w={4} />
    </>
  ),
  mati: (
    <>
      <F d="M17 34Q8 27 10 17T24 6 38 17 31 34z" f="#4b566a" />
      <F d="M18 34H30V42H18z" f={S} />
      <path
        d="M6 42L42 6"
        stroke={R}
        strokeWidth="4.500"
        strokeLinecap="round"
      />
    </>
  ),
  gempa: (
    <>
      <F d="M4 28L14 24 20 32 26 14 32 34 37 26 44 28" w={4} />
      <F d="M4 42H20L24 37 28 42H44" />
    </>
  ),
  petir: (
    <>
      <F d={cloud} f="#5b6b86" />
      <F d="M26 22L15 35H23L19 46 33 31H25L30 22z" f={Y} />
    </>
  ),
  inspeksi: (
    <>
      <C x={20} y={20} r={13} f="#d9f0ff" />
      <F d="M30 30L43 43" w={6} />
      <L x={20} y={20.5} z={17}>
        5
      </L>
    </>
  ),
  mogok: (
    <>
      <F d="M12 26Q12 10 24 10T36 26z" f={Y} />
      <F d="M8 27H40" w={5} />
      <path
        d="M10 34L38 44M38 34L10 44"
        stroke={R}
        strokeWidth="4.500"
        strokeLinecap="round"
      />
    </>
  ),
  macet: (
    <>
      <F d="M3 14H28V34H3z" f={B} />
      <F d="M28 20H38L45 28V34H28z" f={Y} />
      <C x={12} y={36} r={5} />
      <C x={36} y={36} r={5} />
    </>
  ),
  sempit: (
    <>
      <F d="M4 5H16V43H4zM32 5H44V43H32z" f={K} />
      <C x={24} y={18} r={4} f="#e8b48a" />
      <F d="M24 22V34L20 43M24 34L28 43" w={3.5} />
    </>
  ),
  razia: (
    <>
      <F d="M8 26Q8 12 24 12T40 26z" f={B} />
      <F d="M5 27H43L38 33H10z" f={I} />
      <path
        d="M24 16l1.500 3.500 4 .3-3 2.500 1 3.700-3.500-2-3.500 2 1-3.700-3-2.500 4-.3z"
        fill={Y}
      />
    </>
  ),
  bawel: (
    <>
      <F d="M5 7H43V32H26L16 42V32H5z" f={P} />
      <F d="M13 16H35M13 23H28" w={3} />
    </>
  ),
  tinggi: (
    <>
      <F d="M24 44V8M13 18L24 6 35 18" w={5} />
      <F d="M6 44H42" w={4} />
    </>
  ),
  revisi: (
    <>
      <F d="M8 6H40V42H8z" f={B} />
      <path d="M14 34V22H24V14H34" stroke={P} strokeWidth="2.500" fill="none" />
      <path
        d="M10 40L38 8"
        stroke={R}
        strokeWidth="4.500"
        strokeLinecap="round"
      />
    </>
  ),
};
const Denah = ({ k }: { k: number }) => (
  <>
    <F d="M5 8H43V40H5z" f={B} />
    <path
      d="M5 18H43M5 29H43M17 8V40M30 8V40"
      stroke="#fff"
      strokeWidth="1"
      opacity=".35"
    />
    {k === 10 ? (
      <path
        d="M12 34H36V28H12zM16 28V22H32V28M20 22V16H28V22"
        stroke={P}
        strokeWidth="2.500"
        fill="none"
      />
    ) : (
      <L f={P} z={19}>
        +1
      </L>
    )}
  </>
);
export type Pic =
  | { sakti: SaktiId }
  | { alat: AlatId }
  | { izin: IzinId }
  | { badai: BadaiId }
  | { denah: number };
export function Icon(p: Pic) {
  return (
    <svg className="mk-icon" viewBox="0 0 48 48" aria-hidden="true">
      {"sakti" in p ? (
        SAKTI[p.sakti]
      ) : "alat" in p ? (
        ALAT[p.alat]
      ) : "izin" in p ? (
        IZIN[p.izin]
      ) : "badai" in p ? (
        BADAI[p.badai]
      ) : (
        <Denah k={p.denah} />
      )}
    </svg>
  );
}

/** Satu lantai menara. Warnanya dari kombinasi, jendelanya sebanyak kartu */
export const FLOOR = [
  "#a9b6c6",
  "#e0a458",
  "#d9822b",
  "#c94f2e",
  "#2f9e78",
  "#3d72ba",
  "#8a4fa8",
  "#b8325e",
  "#f2b01e",
  "#10141c",
];
export const floorStyle = (combo: number) =>
  ({ "--f": FLOOR[combo] }) as CSSProperties;
