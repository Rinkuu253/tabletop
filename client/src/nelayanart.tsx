// Gambar Desa Nelayan: barang, tempat, bangunan, warga, dan kotaknya di halaman depan. Semua digambar sendiri.
import type { ReactNode } from "react";
import type { BuildId, PlaceId } from "../../server/src/nelayan-data";

const INK = "#10262b",
  WOOD = "#b5733a",
  WOOD2 = "#7a4a22",
  SEA = "#3aa7c4",
  LEAF = "#3f8f4a",
  SUN = "#ffd23f",
  RED = "#d9482e",
  PAPER = "#fffaf0",
  STONE = "#cdd6dd";
const line = {
  stroke: INK,
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const Svg = ({
  children,
  box = 48,
  className = "ds-art",
}: {
  children: ReactNode;
  box?: number;
  className?: string;
}) => (
  <svg className={className} viewBox={`0 0 ${box} ${box}`} aria-hidden="true">
    {children}
  </svg>
);

const fish = (
  <>
    <path
      d="M5 24Q17 8 33 20L44 11V37L33 28Q17 40 5 24z"
      fill="#8fd0e4"
      {...line}
    />
    <circle cx="14" cy="22" r="2.600" fill={INK} />
    <path d="M22 18q5 6 0 12" fill="none" {...line} strokeWidth="2.400" />
  </>
);
const wood = (
  <>
    <rect x="4" y="26" width="34" height="14" rx="7" fill={WOOD} {...line} />
    <rect x="10" y="10" width="34" height="14" rx="7" fill={WOOD} {...line} />
    <ellipse cx="38" cy="17" rx="5" ry="7" fill="#f0c58a" {...line} />
    <ellipse cx="32" cy="33" rx="5" ry="7" fill="#f0c58a" {...line} />
  </>
);
const rice = (
  <>
    <path d="M9 20Q24 10 39 20L42 40Q24 48 6 40z" fill="#f3e3b8" {...line} />
    <path d="M16 17L13 7 21 11 24 4 28 11 35 7 32 17z" fill={SUN} {...line} />
    <path d="M18 31q6 6 12 0" fill="none" {...line} />
  </>
);
const coin = (
  <>
    <circle cx="24" cy="24" r="18" fill={SUN} {...line} />
    <circle
      cx="24"
      cy="24"
      r="11"
      fill="none"
      stroke="#a86a08"
      strokeWidth="3"
    />
    <path
      d="M24 18v12"
      stroke="#a86a08"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </>
);
const GOOD = [fish, wood, rice, coin];
/** 0 ikan, 1 kayu, 2 padi, 3 koin */
export const Good = ({ i }: { i: number }) => (
  <Svg className="ds-good">{GOOD[i]}</Svg>
);

/** Warga bercaping, warnanya warna pemain */
export const Warga = ({ text = "" }: { text?: string }) => (
  <svg className="ds-warga" viewBox="0 0 40 44" aria-hidden="true">
    <path
      d="M7 42Q7 24 20 24T33 42z"
      fill="var(--pc)"
      stroke="#fff"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <path
      d="M2 18L20 3 38 18Q20 24 2 18z"
      fill="#f0c86a"
      {...line}
      strokeWidth="2.500"
    />
    <circle
      cx="20"
      cy="25"
      r="7"
      fill="#e0a477"
      {...line}
      strokeWidth="2.200"
    />
    {text && (
      <text
        x="20"
        y="40"
        fontSize="11"
        fontWeight="800"
        textAnchor="middle"
        fill="#fff"
      >
        {text}
      </text>
    )}
  </svg>
);

const wave = (y: number, c = SEA) => (
  <path
    d={`M3 ${y}q5 -5 10 0t10 0t10 0t10 0V46H3z`}
    fill={c}
    {...line}
    strokeWidth="2.500"
  />
);
const boat = (
  <>
    <path d="M9 28H39L33 38H15z" fill={WOOD} {...line} />
    <path d="M24 27V6" fill="none" {...line} />
    <path d="M25 7L38 24H25z" fill={PAPER} {...line} />
  </>
);
const tree = (x: number, c = LEAF) => (
  <g transform={`translate(${x} 0)`}>
    <path d="M0 34v10" fill="none" stroke={WOOD2} strokeWidth="5" />
    <path
      d="M0 4L11 22H5L13 36H-13L-5 22H-11z"
      fill={c}
      {...line}
      strokeWidth="2.500"
    />
  </g>
);
const house = (roof: string) => (
  <>
    <path d="M10 22V42H38V22" fill={PAPER} {...line} />
    <path d="M4 25L24 7 44 25z" fill={roof} {...line} />
    <rect x="20" y="29" width="9" height="13" fill={WOOD} {...line} />
  </>
);
const PLACE: Record<PlaceId, ReactNode> = {
  laut: (
    <>
      {boat}
      {wave(38)}
    </>
  ),
  hutan: (
    <>
      {tree(15)}
      {tree(33, "#2f7240")}
    </>
  ),
  sawah: (
    <>
      <rect
        x="3"
        y="30"
        width="42"
        height="14"
        rx="4"
        fill="#8cc24a"
        {...line}
      />
      {[12, 24, 36].map((x) => (
        <g key={x}>
          <path d={`M${x} 36V12`} fill="none" {...line} stroke="#4f7d22" />
          <path
            d={`M${x} 6q7 6 0 14q-7 -8 0 -14z`}
            fill={SUN}
            {...line}
            strokeWidth="2"
          />
        </g>
      ))}
    </>
  ),
  pantai: (
    <>
      <path d="M3 38Q24 28 45 38V45H3z" fill="#f2d58a" {...line} />
      <path
        d="M20 35Q22 20 30 14"
        fill="none"
        {...line}
        stroke={WOOD2}
        strokeWidth="5"
      />
      <path
        d="M30 14q-12 -9 -20 2q11 -3 20 -2q-4 -14 -16 -9M30 14q12 -8 16 6q-9 -8 -16 -6q10 -13 -2 -10"
        fill={LEAF}
        {...line}
        strokeWidth="2.200"
      />
    </>
  ),
  pasar: (
    <>
      <path d="M9 22V42H39V22" fill={WOOD} {...line} />
      <path
        d="M4 22L9 8H39L44 22Q39 28 34 22 29 28 24 22 19 28 14 22 9 28 4 22z"
        fill={RED}
        {...line}
      />
      <circle cx="24" cy="34" r="6" fill={SUN} {...line} strokeWidth="2.500" />
    </>
  ),
  balai: (
    <>
      <path
        d="M9 26V42M20 26V42M28 26V42M39 26V42"
        fill="none"
        {...line}
        stroke={WOOD2}
        strokeWidth="4"
      />
      <path
        d="M3 28L12 14 16 17 24 5 32 17 36 14 45 28z"
        fill={RED}
        {...line}
      />
      <path d="M4 43H44" fill="none" {...line} strokeWidth="4" />
    </>
  ),
  teluk: (
    <>
      <path d="M3 45V20Q14 18 18 30Q24 42 45 30V45z" fill={SEA} {...line} />
      <g transform="translate(17 8) scale(.55)">{fish}</g>
    </>
  ),
  bakau: (
    <>
      <path
        d="M16 26L8 44M16 26L18 44M16 26L27 44M34 22L30 44M34 22L42 44"
        fill="none"
        {...line}
        stroke={WOOD2}
      />
      <circle cx="16" cy="18" r="11" fill={LEAF} {...line} />
      <circle cx="34" cy="14" r="10" fill="#2f7240" {...line} />
      {wave(40)}
    </>
  ),
  tambak: (
    <>
      <rect x="3" y="10" width="42" height="34" rx="6" fill={SEA} {...line} />
      <path
        d="M24 10V44M3 27H45"
        fill="none"
        {...line}
        stroke={WOOD}
        strokeWidth="4"
      />
      <g transform="translate(5 11) scale(.34)">{fish}</g>
      <g transform="translate(27 28) scale(.34)">{fish}</g>
    </>
  ),
  ladang: (
    <>
      <path d="M3 44Q12 24 45 30V44z" fill="#b98a4a" {...line} />
      {[12, 24, 36].map((x) => (
        <path
          key={x}
          d={`M${x} 34q-8 -2 -7 -11q8 1 7 11q0 -12 8 -13q2 9 -8 13`}
          fill="#8cc24a"
          {...line}
          strokeWidth="2.200"
        />
      ))}
    </>
  ),
  tamu: (
    <>
      <circle cx="24" cy="14" r="9" fill="#e0a477" {...line} />
      <path d="M13 12Q24 -4 35 12z" fill={SUN} {...line} />
      <path d="M9 45Q9 24 24 24T39 45z" fill="#3b6fb6" {...line} />
      <rect
        x="30"
        y="32"
        width="14"
        height="11"
        rx="2"
        fill={RED}
        {...line}
        strokeWidth="2.500"
      />
    </>
  ),
  pelabuhan: (
    <>
      <path
        d="M4 30H30V36H4zM8 36V45M19 36V45M27 36V45"
        fill={WOOD}
        {...line}
      />
      <g transform="translate(16 -2) scale(.72)">{boat}</g>
      <path d="M8 30V14H18" fill="none" {...line} strokeWidth="4" />
      <rect
        x="12"
        y="17"
        width="9"
        height="8"
        fill={SUN}
        {...line}
        strokeWidth="2.200"
      />
    </>
  ),
  tukang: (
    <>
      <path d="M6 30Q24 46 42 30L38 27Q24 36 10 27z" fill={WOOD} {...line} />
      <path
        d="M14 31V14M24 35V12M34 31V14"
        fill="none"
        {...line}
        stroke={WOOD2}
      />
      <path d="M26 6L40 20" fill="none" {...line} strokeWidth="5" />
      <path d="M21 5L30 2 33 9 26 13z" fill={STONE} {...line} />
    </>
  ),
  pesta: (
    <>
      <path d="M3 10Q24 22 45 10" fill="none" {...line} />
      {[
        [10, 13, RED],
        [19, 16, SUN],
        [28, 16, SEA],
        [37, 13, LEAF],
      ].map(([x, y, c]) => (
        <path
          key={x}
          d={`M${+x - 4} ${y}h9l-4.500 10z`}
          fill={c as string}
          {...line}
          strokeWidth="2"
        />
      ))}
      <path d="M8 33H40Q38 45 24 45T8 33z" fill={PAPER} {...line} />
      <path d="M13 33Q24 20 35 33z" fill={SUN} {...line} />
    </>
  ),
};
export const PlaceArt = ({ id }: { id: PlaceId }) => <Svg>{PLACE[id]}</Svg>;

const BUILD: Record<BuildId, ReactNode> = {
  rumah: house(RED),
  dermaga: (
    <>
      <path
        d="M5 22H43V29H5zM10 29V44M24 29V44M38 29V44"
        fill={WOOD}
        {...line}
      />
      {wave(39)}
      <path d="M13 22V12M35 22V12" fill="none" {...line} strokeWidth="4" />
    </>
  ),
  lumbung: (
    <>
      <path d="M10 20V36H38V20" fill={WOOD} {...line} />
      <path d="M5 23Q6 6 24 4Q42 6 43 23z" fill={SUN} {...line} />
      <path d="M13 36V45M35 36V45" fill="none" {...line} strokeWidth="4" />
      <rect x="19" y="24" width="10" height="9" fill={WOOD2} {...line} />
    </>
  ),
  bengkel: (
    <>
      <rect x="4" y="34" width="40" height="8" rx="3" fill={WOOD} {...line} />
      <path d="M12 34L30 12 42 24 24 30z" fill={STONE} {...line} />
      <path d="M30 12L36 6Q46 8 46 18L42 24" fill={WOOD} {...line} />
    </>
  ),
  warung: (
    <>
      <path d="M8 20V43H40V20" fill={PAPER} {...line} />
      <path d="M3 21L8 8H40L45 21z" fill={LEAF} {...line} />
      <path d="M8 32H40" fill="none" {...line} />
      <circle cx="18" cy="28" r="4" fill={SUN} {...line} strokeWidth="2" />
      <path d="M27 25h8v7h-8z" fill={RED} {...line} strokeWidth="2" />
    </>
  ),
  perahu: (
    <>
      <path d="M4 27H44L36 41H12z" fill={RED} {...line} />
      <path d="M24 27V3" fill="none" {...line} />
      <path d="M22 5L7 23H22zM27 8L41 23H27z" fill={PAPER} {...line} />
      {wave(41)}
    </>
  ),
  adat: (
    <>
      <path
        d="M10 28V40M38 28V40"
        fill="none"
        {...line}
        stroke={WOOD2}
        strokeWidth="5"
      />
      <rect x="8" y="22" width="32" height="14" fill={WOOD} {...line} />
      <path d="M2 6Q12 22 24 16T46 6L39 24H9z" fill="#2f3a44" {...line} />
      <rect
        x="20"
        y="26"
        width="9"
        height="10"
        fill={SUN}
        {...line}
        strokeWidth="2.500"
      />
      <path d="M4 43H44" fill="none" {...line} strokeWidth="4" />
    </>
  ),
  mercusuar: (
    <>
      <path d="M16 44L19 16H29L32 44z" fill={PAPER} {...line} />
      <path d="M18 26H30L31 34H17z" fill={RED} />
      <rect x="17" y="8" width="14" height="9" fill={SUN} {...line} />
      <path d="M15 8L24 2 33 8z" fill={RED} {...line} />
      <path
        d="M13 11L3 8M13 15L3 19M35 11L45 8M35 15L45 19"
        fill="none"
        {...line}
        stroke="#e0a012"
      />
    </>
  ),
};
export const BuildArt = ({ id }: { id: BuildId }) => <Svg>{BUILD[id]}</Svg>;

/** Kotak di halaman depan: perahu nelayan di depan kampung. Bergerak lewat kelas .mv di style.css */
const mv = (to: string, d = 0) => ({
  className: "mv",
  style: { "--to": to, "--o": "100px 80px", "--d": `${d}ms` } as object,
});
export const NelayanTile = () => (
  <>
    <circle cx="152" cy="42" r="22" fill={SUN} stroke={INK} strokeWidth="4" />
    <path
      d="M0 92Q50 52 105 88Q150 62 200 82V130H0z"
      fill={LEAF}
      stroke={INK}
      strokeWidth="4"
    />
    <g transform="translate(16 52) scale(1.15)">{house(RED)}</g>
    <g transform="translate(72 62) scale(.9)">{house("#3b6fb6")}</g>
    <g transform="translate(160 66) scale(.9)">{tree(14)}</g>
    <path
      d="M0 112q17 -10 34 0t34 0t34 0t34 0t34 0t34 0V200H0z"
      fill={SEA}
      stroke={INK}
      strokeWidth="4"
    />
    <g {...mv("translate(0, -7px) rotate(-3deg)")}>
      <g transform="translate(34 46) scale(2.700)">{boat}</g>
    </g>
    <g {...mv("translate(-12px, -16px) rotate(-24deg)", 60)}>
      <g transform="translate(14 140) scale(.9)">{fish}</g>
    </g>
    <g {...mv("translate(12px, -18px) rotate(24deg)", 110)}>
      <g transform="translate(184 136) scale(-.8 .8)">{fish}</g>
    </g>
  </>
);
