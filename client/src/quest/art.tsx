// Gambar kotak bab di halaman Belajar. Bab Dasar dan Jagat memakai gambar gamenya sendiri.
import type { FC } from "react";
import { ART, At, INK, PAPER, RED, T, YELLOW, GREEN, BLUE } from "../Art";

const Mod = () => (
  <>
    <path
      d="M100 8l66 38v76l-66 38-66-38V46z"
      fill="#e9c98a"
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
      opacity=".55"
    />
    <At x={76} y={74} r={-14}>
      <rect
        x="-36"
        y="-36"
        width="72"
        height="72"
        rx="14"
        fill={PAPER}
        stroke={INK}
        strokeWidth="6"
      />
      <g fill={INK}>
        <circle cx="-17" cy="-17" r="7" />
        <circle r="7" />
        <circle cx="17" cy="17" r="7" />
      </g>
    </At>
    <At x={132} y={106} r={12}>
      <rect
        x="-30"
        y="-44"
        width="60"
        height="88"
        rx="10"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="6"
      />
      <T size={50}>+</T>
    </At>
  </>
);

const Peta = () => (
  <>
    <path
      d="M16 38l56-18 56 18 56-18v124l-56 18-56-18-56 18z"
      fill={PAPER}
      stroke={INK}
      strokeWidth="6"
      strokeLinejoin="round"
    />
    <path d="M72 20v124M128 38v124" stroke={INK} strokeWidth="3" opacity=".3" />
    <path d="M28 66q22-20 36 4t-12 36q-30 4-24-40z" fill={GREEN} />
    <path d="M140 84q30-18 34 14t-26 40q-26-6-8-54z" fill={GREEN} />
    <path d="M88 118q18-8 28 10l-12 20-22-8z" fill={BLUE} />
    <path
      d="M50 88C80 60 100 110 150 104"
      fill="none"
      stroke={RED}
      strokeWidth="6"
      strokeDasharray="10 10"
      strokeLinecap="round"
    />
    <path d="M142 96l18 18M160 96l-18 18" stroke={RED} strokeWidth="8" />
  </>
);

/** `name`: judul pendek di kotaknya */
export const CHAPTER_ART: Record<
  string,
  { name: string; g: string; b: string; t: string; Draw: FC }
> = {
  dasar: { ...ART.rempah, name: "Dasar Rempah" },
  mod: {
    name: "Mod Rempah",
    g: "#c8553a",
    b: "#6b2012",
    t: "#fff",
    Draw: Mod,
  },
  jagat: { ...ART.jagat, name: "Jagat Rempah" },
  mahjong: { ...ART.mahjong, name: "Mahjong" },
  satu: { ...ART.satu, name: "UNO" },
  truf: { ...ART.truf, name: "Truf" },
  catur: { ...ART.catur, name: "Catur" },
  juragan: { ...ART.juragan, name: "Monopoly" },
  peta: {
    name: "Peta Jagat",
    g: "#3f9a8f",
    b: "#123f3a",
    t: "#fff",
    Draw: Peta,
  },
};
