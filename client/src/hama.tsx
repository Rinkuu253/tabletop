// Hama di Jagat Rempah: aturannya sama di semua peta, gambarnya beda. Namanya di rasa.ts.
import type { ReactNode } from "react";
import { hama } from "./rasa";

const INK = {
    stroke: "#1b2a30",
    strokeWidth: 2.4,
    strokeLinejoin: "round",
    strokeLinecap: "round",
  } as const,
  Eye = ({ x, y }: { x: number; y: number }) => (
    <circle cx={x} cy={y} r="1.900" fill="#1b2a30" />
  );
const TIPIS = { ...INK, stroke: "#1b1512", strokeWidth: 1.8 } as const;
/** Juga dipakai Jalur Rempah */
export const TIKUS = (
  <>
    <path
      d="M36 34c9 2 10-8 5-10"
      fill="none"
      {...TIPIS}
      strokeWidth="3.400"
      stroke="#d98a94"
    />
    <path d="M7 36c0-14 8-20 18-20 9 0 14 8 14 20z" fill="#8d8794" {...TIPIS} />
    <circle cx="17" cy="15" r="6" fill="#d98a94" {...TIPIS} />
    <path d="M7 36c-6 0-6-5-2-7l6-9" fill="#8d8794" {...TIPIS} />
    <circle cx="13" cy="26" r="2" />
    <path
      d="M2 32l-1-3M9 33l9-2M9 35l9 1"
      fill="none"
      {...TIPIS}
      strokeWidth="1.300"
    />
  </>
);
const ART: Record<string, ReactNode> = {
  "Rubah Salju": (
    <>
      <path d="M31 40c14 3 18-9 12-17-2 7-6 8-12 9z" fill="#eef6fb" {...INK} />
      <path d="M12 42c0-13 6-19 13-19s11 7 11 19z" fill="#eef6fb" {...INK} />
      <path d="M6 5l8 6h8l8-6 1 14-13 13L5 19z" fill="#fff" {...INK} />
      <path d="M9 10l4 4M27 10l-4 4" {...INK} stroke="#e79aa5" />
      <Eye x={13} y={19} />
      <Eye x={23} y={19} />
      <path d="M16 27h4l-2 3z" fill="#1b2a30" />
    </>
  ),
  "Ketam Kenari": (
    <>
      <path
        d="M11 31l-8 5M12 36l-6 7M37 31l8 5M36 36l6 7M17 39l-3 6M31 39l3 6"
        fill="none"
        {...INK}
        strokeWidth="3.200"
      />
      <path
        d="M13 25C3 22 2 10 9 6c0 5 3 6 7 5 1 6 0 10-3 14zM35 25c10-3 11-15 4-19 0 5-3 6-7 5-1 6 0 10 3 14z"
        fill="#4d6fb3"
        {...INK}
      />
      <ellipse cx="24" cy="31" rx="14" ry="10" fill="#6c8fd6" {...INK} />
      <path d="M20 22v-5M28 22v-5" {...INK} />
      <Eye x={20} y={16} />
      <Eye x={28} y={16} />
      <path d="M19 34c3 3 7 3 10 0" fill="none" {...INK} />
    </>
  ),
  Belalang: (
    <>
      <path d="M22 28L33 9l9 32" fill="none" {...INK} strokeWidth="5.600" />
      <path
        d="M22 28L33 9l9 32"
        fill="none"
        {...INK}
        stroke="#7da832"
        strokeWidth="2.600"
      />
      <path d="M12 24c10-7 24-3 33 7-11 6-25 6-33 1z" fill="#9cc53d" {...INK} />
      <path d="M17 24c9-3 18 0 26 6" fill="none" {...INK} />
      <path
        d="M4 25c0-8 5-11 11-9 4 5 3 13-1 16-6 1-10-2-10-7z"
        fill="#b6da55"
        {...INK}
      />
      <path
        d="M9 16C8 9 5 6 1 5M13 16c1-6 0-10-3-13M15 33l-3 10M22 34l1 9"
        fill="none"
        {...INK}
      />
      <Eye x={9} y={22} />
    </>
  ),
  "Burung Pipit": (
    <>
      <path d="M33 29l13 1-4 7-12-1z" fill="#6d4526" {...INK} />
      <path
        d="M8 23c0-12 13-17 21-9 8 5 9 14 6 20-5 7-17 7-23 1-3-3-4-7-4-12z"
        fill="#b57a42"
        {...INK}
      />
      <path d="M12 31c5 7 14 7 18 2-3-6-12-9-18-2z" fill="#f3e2c4" />
      <path d="M19 22c8-3 15 2 17 10-8 2-15-1-17-10z" fill="#7a4d2a" {...INK} />
      <path d="M9 18l-8 4 8 3z" fill="#f2a83b" {...INK} />
      <path d="M19 39v6M26 39v6M16 45h6M23 45h6" fill="none" {...INK} />
      <Eye x={15} y={18} />
    </>
  ),
  Monyet: (
    <>
      <path d="M35 40c10-1 11-10 6-12" fill="none" {...INK} strokeWidth="4" />
      <path d="M12 44c0-12 5-17 12-17s12 5 12 17z" fill="#8a5a34" {...INK} />
      <circle cx="9" cy="18" r="6" fill="#e8bd91" {...INK} />
      <circle cx="39" cy="18" r="6" fill="#e8bd91" {...INK} />
      <circle cx="24" cy="17" r="14" fill="#8a5a34" {...INK} />
      <path
        d="M24 11c-3-4-11-1-9 6-2 7 4 12 9 12s11-5 9-12c2-7-6-10-9-6z"
        fill="#f1d0a8"
      />
      <Eye x={19.5} y={16} />
      <Eye x={28.5} y={16} />
      <path d="M19 23c3 3 7 3 10 0" fill="none" {...INK} />
    </>
  ),
};
/** Untuk di dalam gambar papan, kotaknya 48 x 48 */
export const HamaMark = () => <>{ART[hama() ?? ""] ?? TIKUS}</>;
export const HamaPic = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <HamaMark />
  </svg>
);
