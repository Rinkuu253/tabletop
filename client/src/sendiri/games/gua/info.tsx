import type { ReactNode } from "react";
import { INK, Mv } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const line = {
  stroke: INK,
  strokeWidth: 4,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const Bat = ({ x, y, s }: { x: number; y: number; s: number }): ReactNode => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M0 0Q-14-20-34-10-24-4-26 6-14 2-10 12 0 6 10 12 14 2 26 6 24-4 34-10 14-20 0 0z"
      fill="#4d3a78"
      {...line}
    />
    <circle cx="-4" cy="2" r="2.500" fill="#ffd75e" />
    <circle cx="4" cy="2" r="2.500" fill="#ffd75e" />
  </g>
);
const Draw = () => (
  <>
    <path d="M0 0H200V200H0z" fill="#2b3350" />
    <circle cx="92" cy="108" r="82" fill="#8a5a2e" opacity=".55" />
    <circle cx="92" cy="108" r="54" fill="#f2a63a" opacity=".5" />
    <path
      d="M0 0H200V52L184 40 172 74 156 34 138 48 124 22 104 40 88 18 70 50 54 28 38 66 24 36 0 58z"
      fill="#171c2e"
    />
    <path
      d="M0 200V150L30 158 44 172H78L92 186H140L156 166 200 150V200z"
      fill="#171c2e"
    />
    <path
      d="M34 158H66V172H34zM66 172H98V186H66zM98 186H134V200H98z"
      fill="#5b6684"
      stroke={INK}
      strokeWidth="3"
    />
    <Mv to="translate(-16px, 10px) rotate(-10deg)" o="150px 70px">
      <Bat x={152} y={74} s={0.95} />
    </Mv>
    <Mv to="translate(12px, -8px) rotate(12deg)" o="40px 80px" d={60}>
      <Bat x={38} y={88} s={0.6} />
    </Mv>
    <Mv to="translate(12px, 9px)" d={40}>
      <path
        d="M62 162L70 110Q88 98 106 110L114 162z"
        fill="#c8321e"
        {...line}
      />
      <path d="M70 110Q88 126 106 110L101 100H75z" fill="#f2b01e" {...line} />
      <circle cx="88" cy="84" r="20" fill="#e8b48a" {...line} />
      <path
        d="M66 82Q64 56 88 58T110 82Q98 72 88 76 76 72 66 82z"
        fill="#3a2417"
        {...line}
      />
      <circle cx="83" cy="87" r="2.800" fill={INK} />
      <circle cx="97" cy="87" r="2.800" fill={INK} />
      <path d="M86 96Q91 99 96 95" fill="none" {...line} strokeWidth="3" />
      <path
        d="M106 122L130 116"
        stroke={INK}
        strokeWidth="14"
        strokeLinecap="round"
      />
      <path
        d="M106 122L130 116"
        stroke="#e8b48a"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M130 142V94"
        stroke={INK}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M130 142V94"
        stroke="#b9793f"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <Mv to="scale(1.25) rotate(6deg)" o="130px 94px" d={90}>
        <path
          d="M130 96C108 96 108 76 118 64 119 73 125 74 125 66 125 54 135 48 135 40 153 56 156 96 130 96z"
          fill="#ef7d21"
          {...line}
        />
        <path
          d="M131 91C121 91 121 80 130 70 142 79 141 91 131 91z"
          fill="#ffe08a"
        />
      </Mv>
    </Mv>
  </>
);

export default {
  id: "gua",
  name: "Turun Gua",
  about: "Jelajah pakai kartu",
  order: 100,
  kind: "santai",
  g: "#2b3350",
  b: "#f2b01e",
  t: INK,
  Draw,
  best: () => {
    const s = stats("gua");
    return s.wins
      ? `Menang ${s.wins} kali`
      : s.best
        ? `Sampai lantai ${s.best}`
        : null;
  },
} satisfies SoloInfo;
