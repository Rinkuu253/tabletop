// Gambar Bohong Dong: isi bekal, kotaknya, dan kotak di halaman depan. Semua digambar sendiri.
import type { CSSProperties, ReactNode } from "react";
import { BEKAL, type Bekal } from "../../server/src/bohong-cards";

const INK = "#10141c",
  PAPER = "#fffdf7",
  RED = "#d9381e",
  YELLOW = "#f2b01e",
  GREEN = "#2b8449";
const line = {
  stroke: INK,
  strokeWidth: 4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const FOOD: Record<Bekal, ReactNode> = {
  tempe: (
    <>
      <path d="M10 38L62 16 92 34 40 58z" fill="#f0dcae" {...line} />
      <path d="M10 38V62L40 84V58z" fill="#c98f45" {...line} />
      <path d="M40 58L92 34V58L40 84z" fill="#dfae62" {...line} />
      {[
        [34, 38],
        [50, 30],
        [66, 34],
        [48, 44],
        [58, 62],
        [74, 54],
        [24, 60],
      ].map(([x, y]) => (
        <ellipse
          key={`${x}${y}`}
          cx={x}
          cy={y}
          rx="5"
          ry="3.500"
          fill="#a86c2a"
        />
      ))}
    </>
  ),
  telur: (
    <>
      <path
        d="M12 54Q4 34 24 26 32 8 52 16 72 8 80 28 98 38 88 58 88 80 64 78 48 92 34 80 12 80 12 54z"
        fill={PAPER}
        {...line}
      />
      <circle cx="50" cy="48" r="18" fill={YELLOW} {...line} />
      <path
        d="M41 44Q44 37 51 37"
        fill="none"
        stroke={PAPER}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  sosis: (
    <>
      <path
        d="M20 74Q14 58 32 48L64 26Q80 16 86 28T74 50L42 74Q28 84 20 74z"
        fill="#d1482c"
        {...line}
      />
      <path
        d="M40 48l12 14M54 38l12 14"
        stroke="#7d1f0c"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M30 60Q46 44 62 36"
        fill="none"
        stroke="#ff9a7d"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M18 76l-9 7M85 25l8-8" {...line} />
    </>
  ),
  lemper: (
    <>
      <path d="M20 34H80L88 70H12z" fill="#4da24a" {...line} />
      <path
        d="M20 34Q50 22 80 34M34 32L30 70M50 30V70M66 32L70 70"
        fill="none"
        stroke="#256b2a"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M20 34L6 28 10 48M80 34L94 28 90 48" fill="#7cc65c" {...line} />
      <path
        d="M18 42L12 34M82 42L88 34"
        stroke="#c98a4a"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  pisang: (
    <>
      <path
        d="M26 12Q12 60 62 88 80 92 90 80 48 70 42 14z"
        fill={YELLOW}
        {...line}
      />
      <path d="M26 12L30 4H40L42 14z" fill="#7a5a1c" {...line} />
      <path
        d="M34 26Q34 62 74 80"
        fill="none"
        stroke="#b57d06"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  cabai: (
    <>
      <path
        d="M34 26Q24 60 50 82 66 94 86 88 62 72 60 28z"
        fill={RED}
        {...line}
      />
      <path
        d="M30 28Q46 14 64 30 54 34 48 30 40 36 30 28z"
        fill={GREEN}
        {...line}
      />
      <path
        d="M47 22Q46 10 56 5"
        fill="none"
        stroke={INK}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M47 22Q46 10 56 5"
        fill="none"
        stroke={GREEN}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M42 42Q42 58 54 70"
        fill="none"
        stroke="#ff9a7d"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  jengkol: (
    <>
      <ellipse
        cx="38"
        cy="42"
        rx="30"
        ry="27"
        fill="#7a4526"
        {...line}
        transform="rotate(-14 38 42)"
      />
      <ellipse
        cx="66"
        cy="64"
        rx="28"
        ry="24"
        fill="#93562f"
        {...line}
        transform="rotate(12 66 64)"
      />
      <path
        d="M20 38Q26 24 40 24M50 58Q56 47 68 48"
        fill="none"
        stroke="#d99a6c"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M78 26q-6-6 0-12M90 34q-6-6 0-12"
        fill="none"
        stroke="#6b4fa0"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </>
  ),
  kerupuk: (
    <>
      <path
        d="M50 8Q60 2 66 14 82 10 82 28 98 34 88 48 98 64 82 70 82 88 64 84 54 98 42 86 26 92 22 74 4 70 12 52 2 36 18 30 18 12 36 16 42 4 50 8z"
        fill="#fff0c9"
        {...line}
      />
      <path
        d="M50 26Q74 28 72 50T50 74 28 52 44 38 60 50 48 60"
        fill="none"
        stroke="#d9a441"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </>
  ),
  semangka: (
    <>
      <path d="M6 34Q50 24 94 34 88 88 50 88T6 34z" fill={GREEN} {...line} />
      <path d="M14 36Q50 28 86 36 80 78 50 78T14 36z" fill={PAPER} />
      <path d="M20 38Q50 31 80 38 74 71 50 71T20 38z" fill="#e8412c" />
      {[
        [36, 48],
        [50, 44],
        [64, 48],
        [43, 59],
        [57, 59],
      ].map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="2.800" ry="4.500" fill={INK} />
      ))}
    </>
  ),
  udang: (
    <>
      <path
        d="M78 26Q38 4 20 36 8 66 40 84 58 92 66 80 40 74 42 56 48 42 74 48 92 44 78 26z"
        fill="#f47c4c"
        {...line}
      />
      <path
        d="M40 20Q42 34 34 40M24 34Q34 42 38 50M16 56Q30 56 40 58M28 76Q36 68 44 66"
        fill="none"
        stroke="#a63c16"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M66 80L84 72 80 86 90 94 66 90z" fill="#f47c4c" {...line} />
      <circle cx="72" cy="33" r="4" fill={INK} />
      <path
        d="M80 28Q90 14 96 20M80 34Q94 28 97 36"
        fill="none"
        {...line}
        strokeWidth="3"
      />
    </>
  ),
  campur: (
    <>
      <ellipse cx="50" cy="66" rx="44" ry="22" fill={PAPER} {...line} />
      <path
        d="M20 62Q22 30 50 30T80 62Q50 74 20 62z"
        fill="#fff6e0"
        {...line}
      />
      <path
        d="M56 40Q76 38 78 58L62 62z"
        fill={YELLOW}
        {...line}
        strokeWidth="3"
      />
      <path
        d="M22 56Q26 44 38 46L40 62 26 62z"
        fill={GREEN}
        {...line}
        strokeWidth="3"
      />
      <circle cx="49" cy="52" r="8" fill={RED} {...line} strokeWidth="3" />
      <path
        d="M50 4l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z"
        fill={YELLOW}
        {...line}
        strokeWidth="3"
      />
    </>
  ),
};
export const FoodIcon = ({ kind }: { kind: Bekal }) => (
  <svg className="bh-icon" viewBox="0 0 100 100" aria-hidden="true">
    {FOOD[kind]}
  </svg>
);
export const BekalFace = ({ kind }: { kind: Bekal }) => (
  <span
    className={`bh-face${kind === "campur" ? " wild" : ""}`}
    style={{ "--c": BEKAL[kind].c } as CSSProperties}
  >
    <FoodIcon kind={kind} />
    <b>{BEKAL[kind].name}</b>
  </span>
);
export const BekalBack = () => (
  <span className="bh-face back" aria-hidden="true">
    <svg viewBox="0 0 100 140">
      <path
        d="M32 52a18 18 0 1 1 26 16Q50 73 50 84"
        fill="none"
        stroke="#ffd23f"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <circle cx="50" cy="102" r="7.500" fill="#ffd23f" />
    </svg>
  </span>
);

/** Kotak bekal dilihat agak dari atas. `open`: tutupnya terangkat */
export const LunchBox = ({ n, open }: { n: number; open: boolean }) => (
  <svg
    className={`bh-box${open ? " open" : ""}`}
    viewBox="0 0 260 170"
    role="img"
    aria-label={`Kotak berisi ${n} kartu`}
  >
    <ellipse cx="130" cy="150" rx="118" ry="14" fill="rgb(0 0 0 / .22)" />
    <path
      d="M22 66H238V126Q238 146 218 146H42Q22 146 22 126z"
      fill="#e23b57"
      {...line}
      strokeWidth="5"
    />
    <path d="M22 66H238V84H22z" fill="#a81f3b" />
    {n > 0 && (
      <g className="stack">
        {Array.from({ length: Math.min(n, 9) }, (_, i) => (
          <rect
            key={i}
            x={54 + ((i * 47) % 100)}
            y={44 - ((i * 13) % 16)}
            width="46"
            height="40"
            rx="5"
            fill="#2b3270"
            stroke={PAPER}
            strokeWidth="3"
            transform={`rotate(${((i * 29) % 34) - 17} ${77 + ((i * 47) % 100)} 64)`}
          />
        ))}
        <path d="M22 66H238V84H22z" fill="#a81f3b" />
      </g>
    )}
    <path
      d="M22 66H238V126Q238 146 218 146H42Q22 146 22 126z"
      fill="none"
      {...line}
      strokeWidth="5"
    />
    <rect
      x="102"
      y="96"
      width="56"
      height="36"
      rx="18"
      fill={PAPER}
      {...line}
    />
    <text
      x="130"
      y="115"
      fontSize="24"
      fontWeight="800"
      textAnchor="middle"
      dominantBaseline="central"
      fill={INK}
    >
      {n}
    </text>
    <g className="lid">
      <path
        d="M12 48Q12 36 24 36H236Q248 36 248 48V66H12z"
        fill="#ff6b81"
        {...line}
        strokeWidth="5"
      />
      <path
        d="M30 48H150"
        stroke="#ffc1cb"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </g>
  </svg>
);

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
/** Kotak di halaman depan: mengaku tempe, padahal jengkol */
export const BohongTile = () => (
  <>
    {Array.from(
      { length: 25 },
      (_, i) =>
        i % 2 === 0 && (
          <rect
            key={i}
            x={(i % 5) * 40}
            y={Math.floor(i / 5) * 40}
            width="40"
            height="40"
            fill="#ffe27a"
          />
        ),
    )}
    <g transform="translate(100 146)">
      <g transform="rotate(-24) translate(-34 0)">
        <rect
          x="-30"
          y="-44"
          width="60"
          height="86"
          rx="7"
          fill="#2b3270"
          stroke={PAPER}
          strokeWidth="4"
        />
      </g>
      <g transform="rotate(22) translate(36 0)">
        <rect
          x="-30"
          y="-44"
          width="60"
          height="86"
          rx="7"
          fill="#2b3270"
          stroke={PAPER}
          strokeWidth="4"
        />
      </g>
    </g>
    <Mv to="rotate(-14deg) translate(0, -10px)" o="100px 190px">
      <rect
        x="66"
        y="92"
        width="68"
        height="98"
        rx="8"
        fill="#e2d4f5"
        stroke={INK}
        strokeWidth="4"
      />
      <g transform="translate(73 104) scale(.54)">{FOOD.jengkol}</g>
      <text
        x="100"
        y="175"
        fontSize="15"
        fontWeight="800"
        textAnchor="middle"
        dominantBaseline="central"
        fill={INK}
      >
        Jengkol
      </text>
    </Mv>
    <Mv to="translate(0, -5px) rotate(4deg)" o="100px 90px" d={70}>
      <path
        d="M30 16H170Q184 16 184 30V60Q184 74 170 74H112L92 92 90 74H30Q16 74 16 60V30Q16 16 30 16z"
        fill={PAPER}
        stroke={INK}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <text
        x="100"
        y="46"
        fontSize="25"
        fontWeight="800"
        textAnchor="middle"
        dominantBaseline="central"
        fill={RED}
        letterSpacing="-.03em"
      >
        1 tempe kok
      </text>
    </Mv>
  </>
);
/** Kartu Receh: brosur ditempel di tembok */
export const RecehTile = () => (
  <>
    <path d="M0 0H200V200H0z" fill="#ff5c93" />
    {[
      [0, 40, 60],
      [84, 40, 70],
      [170, 40, 40],
      [-20, 90, 50],
      [50, 90, 70],
      [140, 90, 70],
      [20, 140, 70],
      [110, 140, 60],
      [-10, 186, 60],
      [70, 186, 60],
      [150, 186, 60],
    ].map(([x, y, w]) => (
      <path
        key={`${x}${y}`}
        d={`M${x} ${y}H${x + w}`}
        stroke="#e03d76"
        strokeWidth="5"
        strokeLinecap="round"
      />
    ))}
    <g transform="rotate(-5 100 66)">
      <rect x="24" y="22" width="152" height="88" rx="3" fill="#ffd62e" />
      <rect x="84" y="13" width="34" height="16" fill={PAPER} opacity=".8" />
      <g fontWeight="800" fontSize="18" fill={INK} letterSpacing="-.03em">
        <text x="38" y="56">
          Telat gara-gara
        </text>
        <path d="M38 90H150" stroke={INK} strokeWidth="6" />
        <text x="153" y="92">
          .
        </text>
      </g>
    </g>
    <Mv to="translate(-2px, -46px) rotate(-7deg)" o="100px 146px" d={40}>
      <g transform="rotate(5 100 146)">
        <rect
          x="34"
          y="124"
          width="138"
          height="46"
          rx="4"
          fill={PAPER}
          stroke={INK}
          strokeWidth="4"
        />
        <text
          x="103"
          y="148"
          fontSize="18"
          fontWeight="800"
          textAnchor="middle"
          dominantBaseline="central"
          fill={INK}
          letterSpacing="-.03em"
        >
          kecoa terbang
        </text>
      </g>
    </Mv>
    <Mv to="rotate(20deg) scale(1.150)" o="164px 178px" d={100}>
      <circle
        cx="164"
        cy="178"
        r="17"
        fill="#ffd62e"
        stroke={INK}
        strokeWidth="4"
      />
      <path
        d="M154 175l4-3 4 3M166 175l4-3 4 3M155 182a9 9 0 0 0 18 0z"
        fill={INK}
        stroke={INK}
        strokeWidth="2.500"
        strokeLinejoin="round"
      />
    </Mv>
  </>
);
