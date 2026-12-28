// Ikon barang jadi khas tiap peta Jagat Rempah, dalam kotak 24 x 24. Namanya di rasa.ts, dan garis luarnya dari `Ink` di rempahart.tsx.
import type { ReactNode } from "react";

const INK = "#2a1c12";
/** Lengkung logam bergaris luar, untuk cincin, kalung, dan semacamnya */
const Band = ({
  d,
  color,
  w = 2.2,
}: {
  d: string;
  color: string;
  w?: number;
}) => (
  <>
    <path d={d} fill="none" stroke={INK} strokeWidth={w + 2.2} />
    <path d={d} fill="none" stroke={color} strokeWidth={w} />
  </>
);
const PERAK = "#dbe4ee",
  EMAS = "#f5c22c",
  KAYU = "#a4682f",
  PERUNGGU = "#d98a3a";
const round = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
const Dot = ({
  x,
  y,
  r,
  fill,
}: {
  x: number;
  y: number;
  r: number;
  fill: string;
}) => <path d={round(x, y, r)} fill={fill} />;
const bell = (body: string) => (
  <>
    <path d="M12 1.500v3" fill="none" strokeWidth="2.200" />
    <Dot x={12} y={20} r={2.2} fill="#8a4a22" />
    <path
      d="M5 18c2-2 2-5 2.500-8 .5-3.500 2-5.500 4.500-5.500s4 2 4.500 5.500c.5 3 .5 6 2.500 8z"
      fill={body}
    />
    <path
      d="M10 7.500c-1 1.500-1 4-1.300 7"
      fill="none"
      stroke="#ffe3bd"
      strokeWidth="1.700"
    />
  </>
);

export const JADI: Record<string, ReactNode> = {
  // Jagat Beku
  "Kereta Luncur": (
    <>
      <path d="M6 15v4M16 15v4" fill="none" strokeWidth="2" />
      <path d="M4 9h15l2 3-1.500 3.500H4z" fill={KAYU} />
      <path d="M4 12h16M9 9v6.500M14 9v6.500" fill="none" />
      <Band d="M2 19.500h16q4 0 4-4.500" color="#a9b4bf" w={1.8} />
      <path d="M4 9V4.500l3 1V9z" fill="#c4442f" />
    </>
  ),
  Lonceng: bell(PERUNGGU),
  "Cincin Kristal": (
    <>
      <Band d={round(12, 15.5, 5.8)} color={PERAK} />
      <path d="M7.500 5L10 1.500h4L16.500 5 12 10.500z" fill="#cdb8ff" />
      <path d="M7.500 5h9M12 5v5" fill="none" stroke="#fff" />
    </>
  ),
  "Kalung Ambar": (
    <>
      <Band d="M3 3C3 11 7 14 12 14S21 11 21 3" color={EMAS} w={1.9} />
      <path
        d="M12 11.500c2.500 3.500 4 5 4 7a4 3.800 0 0 1-8 0c0-2 1.500-3.500 4-7z"
        fill="#ffab24"
      />
      <path d="M10.500 17q-.5 2 1 3" fill="none" stroke="#fff3c4" />
    </>
  ),
  Mantel: (
    <>
      <path
        d="M8 3L2.500 8 5 13l2-1.500V22h10V11.500l2 1.500 2.500-5L16 3z"
        fill="#b57b48"
      />
      <path
        d="M7.500 2.500Q12 7 16.500 2.500l2 2.500Q12 11 5.500 5z"
        fill="#eef2fb"
      />
      <path d="M12 9.500V22" fill="none" stroke="#eef2fb" strokeWidth="2.600" />
      <path d="M7 20h10v2.500H7z" fill="#eef2fb" />
    </>
  ),
  Tungku: (
    <>
      <path d="M15.500 7V1.500h4V9z" fill="#6c6f7b" />
      <path d="M2 21.500V13Q3 6 12 6t10 7v8.500z" fill="#a3a6b1" />
      <path d="M7 21.500V17q1-4 5-4t5 4v4.500z" fill="#2c1510" />
      <path
        d="M9.500 21.500Q8.500 18.500 12 15q3.500 3.500 2.500 6.500z"
        fill="#ffb52e"
      />
      <path
        d="M4 12.500h3M10 9h4M17 12h3M3 17h2.500M18.500 17H21"
        fill="none"
        stroke="#f3f8fb"
      />
    </>
  ),
  // Seribu Pulau
  Pancing: (
    <>
      <path
        d="M2.500 21.500L18 3"
        fill="none"
        stroke={INK}
        strokeWidth="3.800"
      />
      <path
        d="M2.500 21.500L18 3"
        fill="none"
        stroke="#a8d65a"
        strokeWidth="1.900"
      />
      <path d="M18 3q3.500 5 2.500 12" fill="none" />
      <path
        d="M20.500 15v3.500a2.600 2.600 0 0 1-5.200 0l1.500 1"
        fill="none"
        stroke="#7d8894"
        strokeWidth="1.900"
      />
      <Dot x={8} y={17.5} r={2.6} fill="#a9b4bf" />
    </>
  ),
  Angklung: (
    <>
      <path
        d="M2 20.500h20M3.500 3.500h17M4 3v17.500M20 3v17.500"
        fill="none"
        stroke={KAYU}
        strokeWidth="2.200"
      />
      <path d="M6.500 6.500h4V20h-4z" fill="#b4dc66" />
      <path d="M13 9.500h4V20h-4z" fill="#8cc24a" />
      <path
        d="M6.500 15h4M13 16h4"
        fill="none"
        stroke={PERUNGGU}
        strokeWidth="1.900"
      />
    </>
  ),
  "Tusuk Konde": (
    <>
      <Band d="M3 21.500L13 10" color={PERAK} w={1.8} />
      <path
        d="M15 8l-5.500 1 2.500-4L10.500 1.500l4.500 2L18.500 1 19 5l4 2.500-4 2 .5 4.500-4-2.500-3.500 2z"
        fill="#fff3c9"
      />
      <Dot x={16} y={7.2} r={2} fill="#f4b62a" />
    </>
  ),
  "Liontin Kakao": (
    <>
      <Band d="M4 2Q5 9 12 10 19 9 20 2" color={EMAS} w={1.7} />
      <path d="M12 9.500c4 2 5 9 0 13-5-4-4-11 0-13z" fill={EMAS} />
      <path
        d="M12 10v12M9.500 13q-1 3.500.8 7M14.500 13q1 3.500-.8 7"
        fill="none"
        stroke="#a8740a"
        strokeWidth="1.100"
      />
    </>
  ),
  "Telur Asin": (
    <>
      <path
        d="M8.500 3.500c4 0 6 6 6 10a6 6.500 0 0 1-12 0c0-4 2-10 6-10z"
        fill="#a9d8dc"
      />
      <path
        d="M6 8q-1.500 2.500-1 5"
        fill="none"
        stroke="#fff"
        strokeWidth="1.700"
      />
      <path
        d="M16 9.500c3 .5 5.500 4 5.500 7.500a5.300 5 0 0 1-10.600 0c0-3.500 2-8 5.100-7.500z"
        fill="#fff"
      />
      <Dot x={16.2} y={17} r={2.6} fill="#ff9a2e" />
    </>
  ),
  Mozaik: (
    <>
      <path d="M2.500 2.500h19v19h-19z" fill="#5bb9c2" />
      <path
        d="M12 5l2.200 4.500 5 .7-3.600 3.500.8 5L12 16.400l-4.400 2.300.8-5-3.600-3.500 5-.7z"
        fill="#ff7a84"
      />
      <path
        d="M12 5v11.400M4.800 10.200l10.800 3.500M19.200 10.200L8.400 13.700M2.500 7h5M16.500 7h5M2.500 17h4M17.500 17h4"
        fill="none"
        stroke="#fff"
        strokeWidth="1.100"
      />
    </>
  ),
  // Jagat Gersang
  Roda: (
    <>
      <Band d={round(12, 12, 8.6)} color="#a9b4bf" w={1.7} />
      <Band d={round(12, 12, 6.6)} color="#c98f3c" w={1.5} />
      <path
        d="M12 6v12M6 12h12M7.800 7.800l8.400 8.400M16.200 7.800l-8.400 8.400"
        fill="none"
        stroke="#a3682c"
        strokeWidth="2"
      />
      <Dot x={12} y={12} r={2.5} fill="#c98f3c" />
    </>
  ),
  Rebana: (
    <>
      <Dot x={12} y={12} r={10} fill="#c98f3c" />
      <Dot x={12} y={12} r={7} fill="#fbf0d8" />
      {[
        [12, 3.5],
        [20, 9.5],
        [17, 18.9],
        [7, 18.9],
        [4, 9.5],
      ].map(([x, y]) => (
        <Dot key={x + y} x={x} y={y} r={1.8} fill={PERUNGGU} />
      ))}
      <path d="M8.500 11q1-2.500 3.500-3" fill="none" stroke="#c9b58c" />
    </>
  ),
  "Gelang Perak": (
    <>
      <Band d="M7 5.500C1 9 2 20 12 20S23 9 17 5.500" color={PERAK} w={3.2} />
      <Dot x={6.8} y={5.2} r={2.5} fill="#7fc0a6" />
      <Dot x={17.2} y={5.2} r={2.5} fill="#7fc0a6" />
      <path
        d="M8 17.500l1.500-1M12 18.500v-1.500M16 17.500l-1.500-1"
        fill="none"
        stroke="#7c8aa0"
        strokeWidth="1.100"
      />
    </>
  ),
  "Selendang Emas": (
    <>
      <path
        d="M3 5Q12 1 21 5q1 4-3 5l1 11.500h-5.500L12 11 6 10Q2 9 3 5z"
        fill="#b07ae0"
      />
      <path
        d="M3.200 7.500Q12 4 20.800 7.500M14 18.500h4.700"
        fill="none"
        stroke={EMAS}
        strokeWidth="1.900"
      />
      <path
        d="M14 21.500v1.500M16.300 21.500v1.500M18.700 21.500v1.500"
        fill="none"
        stroke={EMAS}
        strokeWidth="1.500"
      />
    </>
  ),
  Pelana: (
    <>
      <path
        d="M4 3c1 5 4 6 8 6s7-1 8-6l2 1c0 6-1 9-4 10v5h-5v-4h-2v4H6v-5C3 13 2 10 2 4z"
        fill="#b5602a"
      />
      <path d="M5 8.500q3 3.500 7 3.500t7-3.500" fill="none" stroke="#f0b27a" />
      <path
        d="M7 19v3h3M17 19v3h-3"
        fill="none"
        stroke="#7d8894"
        strokeWidth="1.900"
      />
    </>
  ),
  Kendi: (
    <>
      <Band
        d="M7 10Q1.500 9.500 3 14.500q1 2 3.500 2"
        color="#cf5c35"
        w={1.5}
      />
      <path
        d="M9 2.500h6v2l-1 3.500q6 2 6 7.500 0 6-5 6.500H9q-5-.5-5-6.500Q4 10 10 8L9 4.500z"
        fill="#cf5c35"
      />
      <path
        d="M5 13.500l2.300 2 2.400-2 2.300 2 2.300-2 2.400 2 2.300-2"
        fill="none"
        stroke="#ffd9a0"
        strokeWidth="1.500"
      />
      <path d="M8 5h8" fill="none" />
    </>
  ),
  // Benua Tunggal
  Cangkul: (
    <>
      <path
        d="M7 5.500L20.500 22"
        fill="none"
        stroke={INK}
        strokeWidth="4.400"
      />
      <path
        d="M7 5.500L20.500 22"
        fill="none"
        stroke="#b5803f"
        strokeWidth="2.300"
      />
      <path
        d="M10.500 3.500L3 9.500l-.5 8 5-1 1-4.500 5-4.500z"
        fill="#a9b4bf"
      />
      <path d="M4 11v4.500" fill="none" stroke="#fff" />
    </>
  ),
  Gamelan: (
    <>
      <path d="M2 14h20l-2 7.500H4z" fill="#a03a2a" />
      <path d="M5 18h14" fill="none" stroke={EMAS} strokeWidth="1.500" />
      <path
        d="M3 8.500h4.500V14H3zM9.700 7.500h4.600V14H9.700zM16.500 6.500H21V14h-4.500z"
        fill={PERUNGGU}
      />
      <path
        d="M4 10h2.500M10.700 9h2.600M17.500 8H20"
        fill="none"
        stroke="#ffe3bd"
      />
      <path d="M6 5.500L13 2" fill="none" strokeWidth="1.900" />
      <Dot x={5.5} y={5.5} r={1.7} fill="#c98a4b" />
    </>
  ),
  "Bros Perak": (
    <>
      <path
        d="M12 1.500l2.500 4 4.500-1-1 4.500 4 3-4 2.500 1 4.500-4.500-1-2.500 4-2.500-4-4.500 1 1-4.500-4-2.500 4-3-1-4.500 4.500 1z"
        fill={PERAK}
      />
      <path
        d="M12 7.500c4 0 5 3 5 4.500S15.500 16.500 12 16.500 7 13.500 7 12s1-4.500 5-4.500z"
        fill="#7a4526"
      />
      <path
        d="M9 14q2-.5 3-2t3-2"
        fill="none"
        stroke="#e8c39a"
        strokeWidth="1.500"
      />
    </>
  ),
  "Mahkota Emas": (
    <>
      <path
        d="M2.500 7l5 4.500L12 3l4.500 8.500 5-4.500-2 13.500h-15z"
        fill={EMAS}
      />
      <path d="M4.500 17h15" fill="none" stroke="#a8740a" />
      <Dot x={12} y={13.5} r={1.9} fill="#35313b" />
      <Dot x={7.5} y={14.3} r={1.3} fill="#35313b" />
      <Dot x={16.5} y={14.3} r={1.3} fill="#35313b" />
    </>
  ),
  "Sepatu Kulit": (
    <>
      <path d="M4 2.500h8v9.500q1.500 2.500 6 3 4 .5 4 5H4z" fill="#8a5a34" />
      <path d="M3.500 19.500H22V22H3.500z" fill="#3a2414" />
      <path
        d="M8.500 7H12M8.500 10H12M10 13l3-1.500"
        fill="none"
        stroke="#f0dcc0"
        strokeWidth="1.500"
      />
      <path d="M4 5h8" fill="none" />
    </>
  ),
  Lesung: (
    <>
      <path d="M11 12L17.500 1.500l3.500 2L14.500 14z" fill="#b5803f" />
      <path
        d="M2.500 10.500h19Q21 17 16.500 19v2.500h-9V19Q3 17 2.500 10.500z"
        fill="#f4f1f5"
      />
      <path
        d="M6 13.500q1 3 3 4"
        fill="none"
        stroke="#a79fb5"
        strokeWidth="1.500"
      />
      <path
        d="M5 10.500q3-2.500 7-1.500"
        fill="none"
        stroke="#ffd735"
        strokeWidth="2"
      />
    </>
  ),
  // Zaman Perompak
  Kemudi: (
    <>
      <path
        d="M12 1.500v21M1.500 12h21M4.600 4.600l14.800 14.800M19.400 4.600L4.600 19.400"
        fill="none"
        stroke={INK}
        strokeWidth="3.600"
      />
      <path
        d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"
        fill="none"
        stroke="#b05a40"
        strokeWidth="1.700"
      />
      <Band d={round(12, 12, 6)} color="#9a3f2c" w={2.2} />
      <Dot x={12} y={12} r={2.3} fill="#c9d3dc" />
    </>
  ),
  "Lonceng Kapal": (
    <>
      <g transform="translate(2.400 3.600) scale(.8)">{bell("#e0a45a")}</g>
      <path d="M2 3.500h20" fill="none" stroke="#9a3f2c" strokeWidth="3" />
      <path
        d="M12 20.500q3 2.500 5 1"
        fill="none"
        stroke="#c98a4b"
        strokeWidth="1.700"
      />
    </>
  ),
  "Anting Perak": (
    <>
      {[6.5, 17.5].map((x) => (
        <g key={x}>
          <Band d={`M${x - 2.5} 6a2.500 3 0 1 1 5 0`} color={PERAK} w={1.4} />
          <Dot x={x} y={9.5} r={2.3} fill={PERAK} />
          <path d={`M${x} 12q4 5 0 10.500-4-5.500 0-10.500z`} fill="#e8301f" />
        </g>
      ))}
    </>
  ),
  "Kompas Emas": (
    <>
      <path d="M10 1.500h4V5h-4z" fill={EMAS} />
      <Dot x={12} y={13.5} r={9} fill={EMAS} />
      <Dot x={12} y={13.5} r={6.3} fill="#fffbee" />
      <path d="M16 9.500l-2.600 5.400L8 17.500l2.600-5.400z" fill="#e2402c" />
      <path d="M13.400 14.900L8 17.500l2.600-5.400z" fill="#5f7f9a" />
    </>
  ),
  Gendang: (
    <>
      <path d="M4 6v12q8 5 16 0V6z" fill="#9a3f2c" />
      <ellipse cx="12" cy="6" rx="8" ry="3.600" fill="#f4ead8" />
      <path
        d="M4 9l4 10.500L12 9.500l4 10L20 9M4 18q8 5 16 0"
        fill="none"
        stroke="#f0d9a8"
        strokeWidth="1.500"
      />
    </>
  ),
  Topeng: (
    <>
      <path d="M3 4q9-4 18 0c1 9-3 18-9 18S2 13 3 4z" fill="#fbf7ea" />
      <path
        d="M6 10q2.500-2.500 4.500 0-2 2-4.500 0zM13.500 10q2-2.500 4.500 0-2.500 2-4.500 0z"
        fill={INK}
      />
      <path d="M8.500 16q3.500 3.500 7 0-3.500 1-7 0z" fill="#e2402c" />
      <path d="M12 10.500l-1 3.500h2" fill="none" />
      <path
        d="M4 5.500q8-3.500 16 0"
        fill="none"
        stroke={EMAS}
        strokeWidth="2"
      />
    </>
  ),
};
