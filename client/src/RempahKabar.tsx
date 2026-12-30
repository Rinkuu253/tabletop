// Peristiwa dan misi rahasia Jalur Rempah: gambarnya, bilah di atas papan, lembar penjelasan, dan pengumumannya.
import { newsCards } from "./JagatBabak";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { kata, rasa } from "./rasa";
import { Kata } from "./JagatKata";
import type { RempahView, RoomView } from "../../server/src/protocol";
import {
  CARDS,
  GOODS,
  HAP_EVERY,
  hapWait,
  HAPS,
  seasonLen,
  SEASONS,
  ORDER_LAST,
  RARITY,
  RULES,
  isHap,
  hapAbout,
  hapName,
  QUEST_POINTS,
  questGoal,
  QUESTS,
  type Hap,
  type RuleId,
  type CardId,
  type HapId,
  type QuestId,
} from "../../server/src/rempah-map";
import { KRAKEN_POINTS } from "../../server/src/rempah-laut";
import { GelarCard, gelarOf, holders } from "./RempahGelar";
import { SeasonPic, seasonNews, YEAR_ART } from "./RempahMusim";
import { JAGAT_CARDS } from "../../server/src/jagat-data";
import { Modal } from "./Modal";
import { act } from "./net";
import { FogTile, GoodIcon, Pile, Town } from "./rempahart";
import { nameIn, sayLog, useNewEvents } from "./parts";
import { LAND_ART, LandPic } from "./RempahDarat";
import { FEVER_MIN, HOARD } from "../../server/src/rempah-darat";
import { SEA_ART, SeaPic } from "./RempahLaut";
import { play } from "./sound";
import "./rempah.css";

const INK = {
  stroke: "#1b1512",
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
/** Keping angka, merah atau hitam seperti di papan */
const Num = ({
  x,
  y,
  n,
  red,
}: {
  x: number;
  y: number;
  n: number;
  red?: boolean;
}) => (
  <>
    <rect
      x={x - 9}
      y={y - 8}
      width="18"
      height="16"
      rx="4.500"
      fill="#fffaf0"
      {...INK}
    />
    <text
      x={x}
      y={y + 4.8}
      textAnchor="middle"
      fontSize="13"
      fontWeight="800"
      fill={red ? "#c81e1e" : "#1b1512"}
    >
      {n}
    </text>
  </>
);
const Arrow = ({ x, up }: { x: number; up: boolean }) => (
  <path
    d={
      up ? `M${x} 42V22M${x - 8} 29l8-9 8 9` : `M${x} 20v20M${x - 8} 33l8 9 8-9`
    }
    fill="none"
    {...INK}
    stroke={up ? "#2f9a57" : "#d9412f"}
    strokeWidth="5"
  />
);
const HAP_ART: Record<HapId, ReactNode> = {
  putar: (
    <>
      <path
        d="M15 9a19 19 0 0 1 26 13M33 39A19 19 0 0 1 7 26"
        fill="none"
        {...INK}
        stroke="#2f6fd0"
        strokeWidth="4"
      />
      <path
        d="M36 21l6 3 3-6M12 27l-6-3-3 6"
        fill="none"
        {...INK}
        stroke="#2f6fd0"
        strokeWidth="3.600"
      />
      <Num x={16} y={18} n={6} red />
      <Num x={32} y={31} n={5} />
    </>
  ),
  atas: (
    <>
      <Num x={15} y={13} n={9} />
      <Num x={33} y={13} n={8} red />
      <Arrow x={24} up />
    </>
  ),
  bawah: (
    <>
      <Num x={15} y={13} n={5} />
      <Num x={33} y={13} n={6} red />
      <Arrow x={24} up />
    </>
  ),
  pupuk: (
    <>
      <path d="M9 18h30l3 26H6z" fill="#7fae5b" {...INK} />
      <path d="M11 18c3-4 2-8-1-12h28c-3 4-4 8-1 12z" fill="#a9cc7c" {...INK} />
      <path
        d="M24 41V29M24 33c-6 0-8-3-8-8 5 0 8 3 8 8zM24 31c6 0 8-3 8-8-5 0-8 3-8 8z"
        fill="#e8f5d0"
        {...INK}
      />
    </>
  ),
  sengketa: (
    <>
      <path d="M9 44V12M39 44V12" {...INK} strokeWidth="5" stroke="#8a5427" />
      <path d="M4 15h40v15H4z" fill="#ffd34d" {...INK} />
      <path d="M10 30l8-15M20 30l8-15M30 30l8-15" {...INK} strokeWidth="4" />
      <path
        d="M24 34v10M19 40l5 5 5-5"
        fill="none"
        {...INK}
        stroke="#d9412f"
        strokeWidth="3.600"
      />
    </>
  ),
  musyawarah: (
    <>
      <path d="M4 7h26v17H16l-7 7v-7H4z" fill="#fff" {...INK} />
      <path d="M22 20h22v15h-4v7l-7-7H22z" fill="#ffd34d" {...INK} />
      <path
        d="M10 15l4 4 8-8M28 27l3 3 7-7"
        fill="none"
        {...INK}
        stroke="#2f9a57"
        strokeWidth="3.200"
      />
    </>
  ),
  rotasi: (
    <>
      <Num x={13} y={14} n={4} />
      <Num x={35} y={34} n={6} red />
      <path
        d="M27 10c8 0 11 4 11 11M21 38c-8 0-11-4-11-11"
        fill="none"
        {...INK}
        stroke="#2f9a57"
        strokeWidth="3.800"
      />
      <path
        d="M33 17l5 5 5-5M5 31l5-5 5 5"
        fill="none"
        {...INK}
        stroke="#2f9a57"
        strokeWidth="3.400"
      />
    </>
  ),
  lelang: (
    <>
      <path d="M20 5l14 14-7 7-14-14z" fill="#a4682f" {...INK} />
      <path d="M24 19L6 37" {...INK} strokeWidth="6" />
      <path
        d="M24 19L6 37"
        stroke="#c4843f"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M24 38h20v6H24z" fill="#8a5427" {...INK} />
      <path d="M17 8l-7 7M37 22l-7 7" {...INK} strokeWidth="3.400" />
    </>
  ),
  wereng: (
    <>
      <path
        d="M10 45V18M10 26c-5 0-7-3-7-8M10 30c5 0 7-3 7-8"
        fill="none"
        {...INK}
        stroke="#a08a3c"
        strokeWidth="3.600"
      />
      <ellipse cx="31" cy="26" rx="8" ry="12" fill="#7fae5b" {...INK} />
      <path
        d="M31 15v23M23 21l-6-5M23 28h-6M24 34l-5 5M39 21l6-5M39 28h6M38 34l5 5"
        fill="none"
        {...INK}
      />
      <circle cx="31" cy="12" r="5" fill="#4d7a3a" {...INK} />
    </>
  ),
  lelah: (
    <>
      <path d="M3 32c8-6 34-6 42 0v12H3z" fill="#b98a5a" {...INK} />
      <path d="M12 44l4-7-3-5M32 44l-3-6 5-6" fill="none" {...INK} />
      <Num x={16} y={19} n={8} red />
      <path
        d="M29 6h8l-8 9h8M39 15h5l-5 6h5"
        fill="none"
        {...INK}
        stroke="#2f6fd0"
        strokeWidth="2.800"
      />
    </>
  ),
  musim: (
    <>
      <path
        d="M24 44V20M24 34c-7 0-11-4-11-10 7 0 11 4 11 10zM24 34c7 0 11-4 11-10-7 0-11 4-11 10z"
        fill="#5fa04a"
        {...INK}
      />
      <circle cx="24" cy="12" r="7" fill="#ffd34d" {...INK} />
      <path
        d="M10 7v8M6 11h8M39 5v8M35 9h8"
        fill="none"
        {...INK}
        strokeWidth="2.600"
      />
    </>
  ),
  kemarau: (
    <>
      <circle cx="33" cy="14" r="8" fill="#ff9d2e" {...INK} />
      <path
        d="M33 1.500v2M45.500 14h-2M42 5l-1.500 1.500M24 5l1.500 1.500"
        fill="none"
        {...INK}
        strokeWidth="2.400"
      />
      <path d="M3 34c8-5 34-5 42 0v10H3z" fill="#c98f52" {...INK} />
      <path d="M14 44l3-6-4-5M30 44l-2-6 5-5" fill="none" {...INK} />
      <path
        d="M15 31V17M15 24l-6-4M15 21l5-4"
        fill="none"
        {...INK}
        strokeWidth="2.600"
      />
    </>
  ),
  badai: (
    <>
      <path
        d="M12 28a9 9 0 0 1 1-18 13 13 0 0 1 24-1 9.500 9.500 0 0 1 0 19z"
        fill="#8593ad"
        {...INK}
      />
      <path d="M26 22l-8 12h6l-3 11 11-15h-6l3-8z" fill="#ffd34d" {...INK} />
      <path
        d="M10 34l-3 7M38 34l-3 7"
        fill="none"
        {...INK}
        stroke="#2f6fd0"
        strokeWidth="2.800"
      />
    </>
  ),
  pasar: (
    <>
      <path d="M4 8c10 6 30 6 40 0" fill="none" {...INK} />
      <path d="M24 13v4" {...INK} />
      <path
        d="M16 17h16c5 5 5 14 0 19H16c-5-5-5-14 0-19z"
        fill="#e5533a"
        {...INK}
      />
      <path
        d="M24 17v19M18 17c-3 6-3 13 0 19M30 17c3 6 3 13 0 19"
        fill="none"
        {...INK}
        strokeWidth="1.200"
      />
      <path d="M19 36h10v3H19z" fill="#ffd34d" {...INK} />
      <path d="M24 39v6" {...INK} />
    </>
  ),
  gotong: (
    <>
      <rect
        x="3"
        y="29"
        width="42"
        height="11"
        rx="5.500"
        fill="#a4682f"
        {...INK}
      />
      <circle cx="39.500" cy="34.500" r="4.200" fill="#e6bd83" {...INK} />
      <path
        d="M10 29V17M24 29V15M38 29V17"
        {...INK}
        strokeWidth="6"
        stroke="#f0b98c"
      />
      <circle cx="10" cy="11" r="5" fill="#2f9a57" {...INK} />
      <circle cx="24" cy="9" r="5" fill="#d9412f" {...INK} />
      <circle cx="38" cy="11" r="5" fill="#2f6fd0" {...INK} />
    </>
  ),
  patroli: (
    <>
      <path d="M5 31h38l-6 12H11z" fill="#8a5427" {...INK} />
      <path d="M24 31V4" {...INK} />
      <path
        d="M26 6c10 4 13 12 12 21H26zM22 11c-7 3-10 9-10 16h10z"
        fill="#fff"
        {...INK}
      />
      <path
        d="M31 15v9M27.500 19.500h7"
        {...INK}
        stroke="#2f6fd0"
        strokeWidth="2.800"
      />
    </>
  ),
  saudagar: (
    <>
      <path d="M9 18h30l3 26H6z" fill="#7a5cc9" {...INK} />
      <path
        d="M16 22v-7a8 8 0 0 1 16 0v7"
        fill="none"
        {...INK}
        strokeWidth="2.400"
      />
      <circle cx="24" cy="32" r="8" fill="#f2b92e" {...INK} />
      <path d="M21.500 29.500h5v5h-5z" fill="#7a5cc9" {...INK} />
    </>
  ),
  rezeki: (
    <>
      <path d="M8 22h32v22H8z" fill="#d9412f" {...INK} />
      <path d="M5 15h38v8H5z" fill="#f2b92e" {...INK} />
      <path
        d="M24 15v29M24 15c-10-2-12-12-4-11 4 1 4 7 4 11zM24 15c10-2 12-12 4-11-4 1-4 7-4 11z"
        fill="none"
        {...INK}
        strokeWidth="2.600"
      />
    </>
  ),
  hujan: (
    <>
      <path
        d="M13 27a9 9 0 0 1 1-18 12 12 0 0 1 22 0 9 9 0 0 1 0 18z"
        fill="#bcd6f7"
        {...INK}
      />
      <path
        d="M14 33l-3 9M25 33l-3 9M36 33l-3 9"
        fill="none"
        {...INK}
        stroke="#2f6fd0"
        strokeWidth="3.200"
      />
    </>
  ),
  festival: (
    <>
      <path d="M4 44V26h12V14h12v10h16v20z" fill="#e8d3ac" {...INK} />
      <path
        d="M2 27l9-9 9 9zM14 15l9-9 9 9zM28 25l8-8 8 8z"
        fill="#d9412f"
        {...INK}
      />
      <path
        d="M36 4l2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z"
        fill="#ffd34d"
        {...INK}
        strokeWidth="1.400"
      />
    </>
  ),
  obral: (
    <>
      <path d="M6 6h18l18 18-18 18L6 24z" fill="#7fae5b" {...INK} />
      <circle cx="15" cy="15" r="3.500" fill="#fff" {...INK} />
      <path
        d="M20 28l8-8M21 21h.1M29 29h.1"
        fill="none"
        {...INK}
        stroke="#fff"
        strokeWidth="3.600"
      />
    </>
  ),
};
const QUEST_ART: Record<QuestId, ReactNode> = {
  pelabuhan: (
    <>
      <circle cx="24" cy="9" r="5" fill="none" {...INK} strokeWidth="3" />
      <path
        d="M24 14v28M15 20h18M7 28c1 9 8 14 17 14s16-5 17-14M7 28l-3 5M7 28l5 3M41 28l3 5M41 28l-5 3"
        fill="none"
        {...INK}
        strokeWidth="3.200"
      />
    </>
  ),
  jalur: (
    <>
      <path
        d="M9 42c0-12 28-8 28-20 0-8-16-6-16-14"
        fill="none"
        {...INK}
        strokeWidth="8"
        stroke="#f1dfb0"
      />
      <path
        d="M9 42c0-12 28-8 28-20 0-8-16-6-16-14"
        fill="none"
        {...INK}
        strokeWidth="2.400"
        strokeDasharray="4 4"
      />
      <path d="M21 3v10l9-4z" fill="#d9412f" {...INK} />
    </>
  ),
  bandar: (
    <>
      <path d="M6 44V26h12V12h12v10h12v22z" fill="#e8d3ac" {...INK} />
      <path
        d="M3 27l9-8 9 8zM15 13l9-9 9 9zM27 23l9-8 9 8z"
        fill="#d9412f"
        {...INK}
      />
      <path d="M21 44v-9h6v9" fill="#8a5427" {...INK} />
    </>
  ),
  pasar: (
    <>
      <path
        d="M24 6v36M14 42h20M8 12l16-3 16 3"
        fill="none"
        {...INK}
        strokeWidth="2.800"
      />
      <path d="M8 12L2 27h12zM40 12l-6 15h12z" fill="none" {...INK} />
      <path
        d="M2 27a6 6 0 0 0 12 0zM34 27a6 6 0 0 0 12 0z"
        fill="#f2b92e"
        {...INK}
      />
    </>
  ),
  angka: (
    <>
      <rect
        x="4"
        y="15"
        width="24"
        height="24"
        rx="6"
        fill="#fff"
        {...INK}
        transform="rotate(-10 16 27)"
      />
      <circle cx="11" cy="23" r="2.200" />
      <circle cx="16" cy="27" r="2.200" />
      <circle cx="21" cy="31" r="2.200" />
      <rect
        x="24"
        y="6"
        width="19"
        height="19"
        rx="5"
        fill="#d9412f"
        {...INK}
        transform="rotate(12 33 15)"
      />
      <circle cx="30" cy="12" r="1.900" fill="#fff" />
      <circle cx="37" cy="19" r="1.900" fill="#fff" />
    </>
  ),
  kabar: (
    <>
      <rect
        x="9"
        y="11"
        width="20"
        height="29"
        rx="3"
        fill="#7fae5b"
        {...INK}
        transform="rotate(-10 19 26)"
      />
      <rect
        x="20"
        y="8"
        width="20"
        height="29"
        rx="3"
        fill="#fff3d0"
        {...INK}
        transform="rotate(9 30 23)"
      />
      <path d="M26 17l10 1.500M25 23l10 1.500M24 29l6 1" fill="none" {...INK} />
    </>
  ),
  gudang: (
    <>
      <path d="M4 20L24 6l20 14v24H4z" fill="#c98f52" {...INK} />
      <path d="M12 44V26h24v18" fill="#6b4423" {...INK} />
      <path
        d="M14 35h9v9h-9zM25 35h9v9h-9zM19.500 26h9v9h-9z"
        fill="#f2b92e"
        {...INK}
      />
    </>
  ),
  rampas: (
    <>
      <path
        d="M8 20C8 10 15 5 24 5s16 5 16 15c0 6-3 9-6 11v7H14v-7c-3-2-6-5-6-11z"
        fill="#fff"
        {...INK}
      />
      <circle cx="17" cy="21" r="4.500" />
      <circle cx="31" cy="21" r="4.500" />
      <path
        d="M24 26l-2 4h4zM20 38v-4M24 38v-4M28 38v-4"
        fill="none"
        {...INK}
      />
    </>
  ),
  pulau: (
    <>
      <path d="M3 38c6-9 36-9 42 0z" fill="#f1dfb0" {...INK} />
      <path
        d="M24 32c0-9 0-14 3-20"
        fill="none"
        {...INK}
        strokeWidth="3"
        stroke="#8a5427"
      />
      <path
        d="M27 12c-5-7-13-6-16 0 6-2 11-1 16 0zM27 12c4-7 12-7 15-1-6-1-10-1-15 1zM27 12c-6 1-10 5-9 11 4-3 7-6 9-11zM27 12c5 2 8 6 7 12-4-3-6-7-7-12z"
        fill="#3f9a55"
        {...INK}
      />
      <path
        d="M2 43q5-3 10 0t10 0 10 0 10 0"
        fill="none"
        {...INK}
        stroke="#2f6fd0"
        strokeWidth="2.600"
      />
    </>
  ),
};
export const Pic = ({ hap, quest }: { hap?: HapId; quest?: QuestId }) => (
  <svg className="rp-pic" viewBox="0 0 48 48" aria-hidden="true">
    {hap ? HAP_ART[hap] : quest && QUEST_ART[quest]}
  </svg>
);

/** Lambang di tengah kartu kabar, dalam kotak 48 */
const CARD_ART: Record<CardId, ReactNode> = {
  jaga: HAP_ART.patroli,
  muson: (
    <path
      d="M4 17h25a6.500 6.500 0 1 0-6-9M4 26h34a6 6 0 1 1-5 9M4 35h17a5 5 0 1 1-4 8"
      fill="none"
      {...INK}
      strokeWidth="4"
    />
  ),
  panen: (
    <>
      <path
        d="M12 25C10 12 14 6 18 3c3 6 3 12 1 20M24 24V4c6 4 7 11 4 20M31 25c0-9 4-15 9-17 1 8-2 13-5 18"
        fill="#f4c430"
        {...INK}
      />
      <path d="M5 23h38l-5 21H10z" fill="#c98f52" {...INK} />
      <path d="M7 31h34M9 38h30" fill="none" {...INK} />
    </>
  ),
  teropong: (
    <>
      <path d="M5 33l5 9 12-7-5-9z" fill="#8a5427" {...INK} />
      <path d="M16 25l6 11 12-7-6-11z" fill="#c98f52" {...INK} />
      <path d="M27 16l8 14 9-5-8-14z" fill="#f2b92e" {...INK} />
      <path d="M10 5l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff" {...INK} />
    </>
  ),
  upeti: (
    <>
      <ellipse cx="17" cy="38" rx="12" ry="5" fill="#f2b92e" {...INK} />
      <ellipse cx="17" cy="31" rx="12" ry="5" fill="#f2b92e" {...INK} />
      <ellipse cx="17" cy="24" rx="12" ry="5" fill="#ffd34d" {...INK} />
      <path d="M37 42V10M29 18l8-9 8 9" fill="none" {...INK} strokeWidth="4" />
    </>
  ),
  harta: (
    <>
      <path
        d="M5 22c0-10 5-15 12-15h14c7 0 12 5 12 15z"
        fill="#a4682f"
        {...INK}
      />
      <path d="M5 22h38v20H5z" fill="#8a5427" {...INK} />
      <path
        d="M14 8v34M34 8v34"
        fill="none"
        {...INK}
        stroke="#f2b92e"
        strokeWidth="4"
      />
      <rect
        x="19"
        y="18"
        width="10"
        height="11"
        rx="2"
        fill="#ffd34d"
        {...INK}
      />
    </>
  ),
  mandor: QUEST_ART.jalur,
  ekspedisi: QUEST_ART.pulau,
  lumbung: QUEST_ART.gudang,
  guling: (
    <>
      <path
        d="M8 21C10 10 24 4 35 12M40 27c-2 11-16 17-27 9"
        fill="none"
        {...INK}
        strokeWidth="5"
      />
      <path d="M39 3v14H25zM9 45V31h14z" fill="#e5533a" {...INK} />
    </>
  ),
  gembok: (
    <>
      <path
        d="M14 22v-7a10 10 0 0 1 20 0v7"
        fill="none"
        {...INK}
        strokeWidth="5"
      />
      <rect
        x="7"
        y="21"
        width="34"
        height="24"
        rx="5"
        fill="#f2b92e"
        {...INK}
      />
      <circle cx="24" cy="31" r="3.500" />
      <path d="M24 32v6" {...INK} strokeWidth="3.500" />
    </>
  ),
  bantuan: HAP_ART.rezeki,
  telik: (
    <>
      <path
        d="M2 24C10 11 38 11 46 24 38 37 10 37 2 24z"
        fill="#fff"
        {...INK}
      />
      <circle cx="24" cy="24" r="9" fill="#2f9a57" {...INK} />
      <circle cx="24" cy="24" r="4" />
      <path d="M8 11l4 4M24 5v5M40 11l-4 4" {...INK} strokeWidth="3" />
    </>
  ),
  pusaka: (
    <>
      <path d="M6 40L3 13l12 9 9-16 9 16 12-9-3 27z" fill="#fff3d0" {...INK} />
      <path d="M7 34h34" {...INK} />
      <circle cx="24" cy="27" r="4" fill="#d9412f" {...INK} />
    </>
  ),
};
export const CardPic = ({ id }: { id: CardId }) => (
  <svg className="rp-pic" viewBox="0 0 48 48" aria-hidden="true">
    <rect
      x="7"
      y="2"
      width="34"
      height="44"
      rx="5"
      fill={
        CARDS[id].rarity === "langka"
          ? "#ffd34d"
          : CARDS[id].rarity === "jarang"
            ? "#c3b3f2"
            : "#bfe0ff"
      }
      {...INK}
    />
    <g transform="translate(11.500 11.500) scale(.52)">{CARD_ART[id]}</g>
  </svg>
);
const Flag = () => (
  <svg className="rp-pic" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M12 45V5" fill="none" {...INK} strokeWidth="3.400" />
    <path d="M13 7c9-5 15 5 27 0v20c-12 5-18-5-27 0z" fill="#e5533a" {...INK} />
    <path
      d="M26 11l2 4.200 4.600.600-3.400 3.100.900 4.600-4.100-2.300-4.100 2.300.900-4.600-3.400-3.100 4.600-.6z"
      fill="#ffd34d"
      {...INK}
      strokeWidth="1.300"
    />
  </svg>
);
/** Gulungan bermahkota: pesanan raja */
const ROYAL = (
  <>
    <path
      d="M9 16h30v24c0 3-2 4-4 4H13c-2 0-4-1-4-4z"
      fill="#fff3d0"
      {...INK}
    />
    <path d="M15 30h18M15 36h12" fill="none" {...INK} />
    <path d="M12 22L9 5l8 6 7-8 7 8 8-6-3 17z" fill="#ffd34d" {...INK} />
    <circle
      cx="24"
      cy="15"
      r="2.400"
      fill="#d9412f"
      {...INK}
      strokeWidth="1.200"
    />
  </>
);
export const Royal = () => (
  <svg className="rp-pic" viewBox="0 0 48 48" aria-hidden="true">
    {ROYAL}
  </svg>
);
/** Ubin aturan di lobby */
const Head = ({ x, c }: { x: number; c: string }) => (
  <>
    <path d={`M${x - 8} 40c0-9 3-13 8-13s8 4 8 13z`} fill={c} {...INK} />
    <circle cx={x} cy="20" r="6" fill="#f0b98c" {...INK} />
  </>
);
const RULE_ART: Record<keyof typeof RULES, { tint: string; art: ReactNode }> = {
  tim: {
    tint: "#d5efdc",
    art: (
      <>
        <Head x={13} c="#2f6fd0" />
        <Head x={35} c="#2f6fd0" />
        <path d="M18 33h12" fill="none" {...INK} strokeWidth="6.500" />
        <path
          d="M18 33h12"
          fill="none"
          stroke="#f0b98c"
          strokeWidth="3.600"
          strokeLinecap="round"
        />
        <path
          d="M24 4l1.800 3.800 4.200.500-3.100 2.800.900 4.100-3.800-2.100-3.800 2.100.900-4.100L18 8.300l4.200-.5z"
          fill="#ffd34d"
          {...INK}
          strokeWidth="1.400"
        />
      </>
    ),
  },
  misi: {
    tint: "#fbe6bd",
    art: (
      <>
        <path d="M12 8h26v28c0 4-2 6-5 6H12z" fill="#fff3d0" {...INK} />
        <path
          d="M12 42c-4 0-6-2-6-6h22c0 4 2 6 5 6zM12 8c-3 0-5 2-5 5h5"
          fill="#e6cf97"
          {...INK}
        />
        <path d="M18 16h13M18 22h13" fill="none" {...INK} />
        <circle cx="36" cy="33" r="7" fill="#d9412f" {...INK} />
        <path
          d="M33 33l2.200 2.200L39 31"
          fill="none"
          {...INK}
          stroke="#fff"
          strokeWidth="2.400"
        />
      </>
    ),
  },
  pesanan: { tint: "#f6dfe0", art: ROYAL },
  iklim: { tint: "#fff1c9", art: YEAR_ART },
  keraton: {
    tint: "#fbe6bd",
    art: (
      <g transform="translate(24 30) scale(31)" fill="#d9412f">
        <Town x={0} y={0} seat={0} top />
      </g>
    ),
  },
  kabut: {
    tint: "#cfe0e8",
    art: (
      <g transform="translate(24 24) scale(21)" strokeWidth=".08">
        <FogTile x={0} y={0} />
      </g>
    ),
  },
  capek: { tint: "#f6dcc4", art: LAND_ART.capek },
  gunung: { tint: "#f6dcc4", art: LAND_ART.gunung },
  tikus: { tint: "#f6dcc4", art: LAND_ART.tikus },
  harga: { tint: "#e6def8", art: LAND_ART.harga },
  demam: { tint: "#e6def8", art: LAND_ART.demam },
  ikan: { tint: "#c9eef2", art: SEA_ART.ikan },
  hanyut: { tint: "#c9eef2", art: SEA_ART.harta },
  arus: { tint: "#c9eef2", art: SEA_ART.arus },
  topan: { tint: "#c9eef2", art: SEA_ART.badai },
  gurita: { tint: "#c9eef2", art: SEA_ART.gurita },
  gratis: {
    tint: "#e9dffb",
    art: (
      <>
        <g transform="rotate(-14 17 28)">
          <rect
            x="6"
            y="11"
            width="21"
            height="31"
            rx="4"
            fill="#bfe0ff"
            {...INK}
          />
        </g>
        <g transform="rotate(9 31 24)">
          <rect
            x="19"
            y="7"
            width="23"
            height="34"
            rx="4"
            fill="#ffd34d"
            {...INK}
          />
          <path
            d="M30.500 16v16M22.500 24h16"
            fill="none"
            {...INK}
            strokeWidth="4.500"
          />
        </g>
      </>
    ),
  },
};
/** Gambar satu aturan untuk ubin di lobby dan panduan */
export const ruleArt = (id: RuleId): { tint: string; art: ReactNode } =>
  id in RULE_ART
    ? RULE_ART[id as keyof typeof RULES]
    : isHap(id)
      ? { tint: "#d9e4f7", art: HAP_ART[id] }
      : { tint: "#e9dffb", art: CARD_ART[id as CardId] };

/** Gambar satu tema: dua atau tiga gambar aturannya ditumpuk jadi satu adegan */
const art = (id: RuleId) => ruleArt(id).art;

/** Keterangan demam rempah: siapa yang memimpin */
export function Fever({ view, game }: { view: RoomView; game: RempahView }) {
  const { hot, left, sold } = game.fair!,
    me = game.players.findIndex((p) => p.id === view.you),
    top = Math.max(...sold),
    lead = game.players.filter((_, i) => sold[i] === top);
  return (
    <p className="rp-fever">
      <GoodIcon g={hot} />
      <span>
        <b>
          Demam {GOODS[hot].toLowerCase()}, {left} putaran lagi.
        </b>{" "}
        Jual ke pasar paling banyak (minimal {FEVER_MIN}) dapat 1 poin. Kamu
        sudah {sold[me] ?? 0}
        {top > 0 &&
          `, terbanyak ${lead.length > 1 ? "seri" : lead[0].id === view.you ? "kamu" : nameIn(view, lead[0].id)} dengan ${top}`}
        .
      </span>
    </p>
  );
}
/** Bilah tipis: peristiwa di kiri, misi di kanan. Ditekan untuk membaca penjelasannya */
export function KabarBar({
  game,
  onOpen,
}: {
  game: RempahView;
  onOpen: () => void;
}) {
  const { now, next, quest } = game,
    hap = now ?? next;
  const { order } = game;
  const haps = game.extra.some(isHap),
    orders = !game.jagat && game.extra.includes("pesanan");
  const count =
    Number(haps) + Number(orders) + Number(!!quest) + Number(!!game.fair);
  if (!count) return null;
  return (
    <button
      type="button"
      className={`rp-kabar ${count > 3 ? "tri rp-four" : count > 2 ? "tri" : ""}`}
      onClick={onOpen}
      aria-label="Peristiwa, pesanan, dan misi"
    >
      {haps && (
        <span className={now ? "hap-now" : next ? "next" : ""}>
          {hap && <Pic hap={hap.id} />}
          <span>
            {hap ? (
              <>
                <small>{now ? "Putaran ini" : "Putaran depan"}</small>
                <b>{hapName(hap)}</b>
              </>
            ) : (
              <>
                <small>Peristiwa</small>
                <b>
                  {game.round
                    ? `${hapWait(game.round, game.season, game.map.size)} putaran lagi`
                    : "Belum mulai"}
                </b>
              </>
            )}
          </span>
        </span>
      )}
      {orders && (
        <span className={order?.can ? "ready" : ""}>
          <Royal />
          <span>
            <small>{order ? `Pesanan (${order.left})` : "Pesanan raja"}</small>
            {order ? (
              <b className="want">
                {order.want.map(
                  (n, g) =>
                    n > 0 && (
                      <i key={g}>
                        {n}
                        <GoodIcon g={g} />
                      </i>
                    ),
                )}
              </b>
            ) : (
              <b>Putaran depan</b>
            )}
          </span>
        </span>
      )}
      {game.fair && (
        <span>
          <LandPic id="demam" />
          <span>
            <small>Demam ({game.fair.left})</small>
            <b className="want">
              <i>
                <GoodIcon g={game.fair.hot} />
                {GOODS[game.fair.hot]}
              </i>
            </b>
          </span>
        </span>
      )}
      {quest && (
        <span className={quest.done ? "done" : ""}>
          <Pic quest={quest.id} />
          <span>
            <small>
              Misimu{" "}
              {quest.done
                ? "tuntas"
                : `${Math.min(quest.have, quest.n)}/${quest.n}`}
            </small>
            <b>{QUESTS[quest.id].name}</b>
          </span>
        </span>
      )}
    </button>
  );
}

const Row = ({
  pic,
  title,
  tag,
  children,
}: {
  pic: ReactNode;
  title: string;
  tag: string;
  children: ReactNode;
}) => (
  <li>
    {pic}
    <div>
      <small>{tag}</small>
      <b>{title}</b>
      <p>{rasa(children)}</p>
    </div>
  </li>
);
export function KabarSheet({
  view,
  game,
  onClose,
}: {
  view: RoomView;
  game: RempahView;
  onClose: () => void;
}) {
  const { quest, extra } = game,
    events = extra.some(isHap),
    orders = !game.jagat && extra.includes("pesanan"),
    haps: [string, Hap | null][] = [
      ["Berlaku putaran ini", game.now],
      ["Mulai putaran depan", game.next],
    ];
  const done = game.players.filter(
    (p) =>
      p.id !== view.you &&
      p.quest?.done &&
      !game.mates.some((m) => m.id === p.id),
  );
  return (
    <Modal
      label="Peristiwa dan misi"
      onClose={onClose}
      className="info rp-sheet"
    >
      <h2>
        {[
          events && "Peristiwa",
          orders && "Pesanan raja",
          game.fair && "Demam rempah",
          quest && "Misi rahasia",
        ]
          .filter(Boolean)
          .join(", ")
          .replace(/, (.)/g, (_, c) => `, ${c.toLowerCase()}`)}
      </h2>
      <ul className="rp-kabar-list">
        {haps.map(
          ([tag, h]) =>
            h && (
              <Row
                key={tag}
                pic={<Pic hap={h.id} />}
                title={hapName(h)}
                tag={tag}
              >
                {hapAbout(h)}
              </Row>
            ),
        )}
        {game.order && (
          <Row
            pic={<Royal />}
            title="Pesanan raja"
            tag={`Diganti ${game.order.left} putaran lagi`}
          >
            <Pile goods={game.order.want} have={game.hand} /> Yang duluan
            menyetor dapat 1 poin.
          </Row>
        )}
        {game.fair && (
          <li>
            <LandPic id="demam" />
            <div>
              <small>Pasar</small>
              <Fever view={view} game={game} />
            </div>
          </li>
        )}
        {quest && (
          <Row
            pic={<Pic quest={quest.id} />}
            title={QUESTS[quest.id].name}
            tag={
              quest.done
                ? "Misimu, sudah tuntas"
                : `Misimu, baru ${quest.have} dari ${quest.n}`
            }
          >
            {QUESTS[quest.id].about(quest.n)} Nilainya {QUEST_POINTS} poin.{" "}
            {quest.done
              ? "Poinnya tidak bisa hilang lagi."
              : "Lawan baru tahu setelah tuntas."}
          </Row>
        )}
        {game.mates.map(
          (m) =>
            m.quest && (
              <Row
                key={m.id}
                pic={<Pic quest={m.quest.id} />}
                title={QUESTS[m.quest.id].name}
                tag={`Misi ${nameIn(view, m.id)}, ${m.quest.done ? "sudah tuntas" : `baru ${m.quest.have} dari ${m.quest.n}`}`}
              >
                {QUESTS[m.quest.id].about(m.quest.n)}
              </Row>
            ),
        )}
        {done.map((p) => (
          <Row
            key={p.id}
            pic={<Pic quest={p.quest!.id} />}
            title={QUESTS[p.quest!.id].name}
            tag={`Dituntaskan ${nameIn(view, p.id)}`}
          >
            {QUESTS[p.quest!.id].about(questGoal(p.quest!.id, game.map.size))}
          </Row>
        ))}
      </ul>
      {game.order?.can && (
        <button
          className="btn primary"
          onClick={() => {
            act({ t: "order" });
            onClose();
          }}
        >
          Setor sekarang, dapat 1 poin
        </button>
      )}
      {orders && (
        <p className="muted">
          Setor pesanan di giliranmu, setelah lempar dadu. Pesanan baru datang
          di awal putaran, paling lama bertahan {ORDER_LAST} putaran.
        </p>
      )}
      {events && (
        <p className="muted">
          Peristiwa baru berlaku tiap{" "}
          {game.season ? seasonLen(game.map.size) : HAP_EVERY} putaran, selama
          satu putaran penuh, dan diumumkan satu putaran sebelumnya.
        </p>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

/** Kejadian di catatan ronde yang diumumkan sebagai kartu. `others` = cukup untuk yang tidak terlibat */
const momen = (re: RegExp, title: string, pic: ReactNode, others = false) => ({
  re,
  title,
  pic,
  others,
});
const MOMENTS = [
  momen(/, perompak datang/, "Perompak datang!", <CardPic id="jaga" />),
  momen(/ sepakat barter/, "Barter jadi", <Royal />, true),
  momen(/ menyingkap kabut/, "Kabut tersingkap", <CardPic id="harta" />),
  momen(/ harta hanyut/, "Harta hanyut!", <CardPic id="harta" />),
  momen(
    / dapat kartu kabar dari /,
    "Kartu gratis",
    <CardPic id="harta" />,
    true,
  ),
  momen(/ menang lelang /, "Terjual!", <Royal />),
  momen(/ raja demam /, "Raja demam!", <Royal />),
  momen(/ memenuhi pesanan raja/, "Pesanan raja terpenuhi", <Royal />),
  momen(/ menumbangkan gurita/, "Gurita tumbang!", <SeaPic id="gurita" />),
];

/** Pengumuman singkat di tengah papan: peristiwa baru, atau misi yang tuntas. Tidak menahan permainan */
export function KabarSplash({
  view,
  game,
  busy,
  close,
}: {
  view: RoomView;
  game: RempahView;
  busy: boolean;
  close: { p: string; left: number; seat: number }[];
}) {
  const [list, setList] = useState<
    {
      key: string;
      pic: ReactNode;
      tag: string;
      title: string;
      about: string;
      seat?: number;
      rare?: string;
      /** Bentuk sendiri, menggantikan pita biasa */ node?: ReactNode;
    }[]
  >([]);
  const all: typeof list = [
    ...newsCards(game),
    ...(game.full && !game.winner
      ? [
          {
            key: `penuh${game.full}`,
            pic: <Flag />,
            tag: "Peta sudah penuh",
            title:
              game.full > 1
                ? `${game.full} putaran lagi selesai`
                : "Putaran terakhir!",
            about:
              "Tidak ada lagi yang bisa dibangun. Poin terbanyak yang menang.",
          },
        ]
      : []),
    ...(game.idle && !game.full && !game.winner
      ? [
          {
            key: `mentok${game.idle}`,
            pic: <Flag />,
            tag: "Poin tidak naik",
            title:
              game.idle > 1
                ? `${game.idle} putaran lagi selesai`
                : "Putaran terakhir!",
            about:
              "Sudah lama tidak ada poin yang naik. Begitu ada yang naik, hitungannya diulang. Kalau tidak, poin terbanyak yang menang.",
          },
        ]
      : []),
    ...(game.season && game.round
      ? [
          {
            key: `musim${game.round + game.season.left}`,
            pic: <SeasonPic id={game.season.id} />,
            tag: "Musim berganti",
            title: `Musim ${SEASONS[game.season.id].name.toLowerCase()}`,
            about: seasonNews(game.season.id, game.map.size),
          },
          ...(game.season.left === 1
            ? [
                {
                  key: `akbar${game.round}`,
                  pic: <SeasonPic id={game.season.id} />,
                  tag: `Penutup musim ${SEASONS[game.season.id].name.toLowerCase()}`,
                  title: "Panen Akbar!",
                  about: `Semua petak ${SEASONS[game.season.id].double.map((g) => GOODS[g].toLowerCase()).join(" dan ")} panen tanpa dadu. Putaran depan musim ${SEASONS[game.season.next].name.toLowerCase()}.`,
                },
              ]
            : []),
        ]
      : []),
    ...(game.next
      ? [
          {
            key: `next${game.round}`,
            pic: <Pic hap={game.next.id} />,
            tag: `Putaran depan, ${RARITY[HAPS[game.next.id].rarity].name.toLowerCase()}`,
            title: hapName(game.next),
            about: hapAbout(game.next),
          },
        ]
      : []),
    ...(game.now
      ? [
          {
            key: `now${game.round}`,
            pic: <Pic hap={game.now.id} />,
            tag: "Mulai sekarang",
            title: hapName(game.now),
            about: hapAbout(game.now),
          },
        ]
      : []),
    ...(game.order
      ? [
          {
            key: `order${game.round - ORDER_LAST + game.order.left}`,
            pic: <Royal />,
            tag: "Pesanan raja",
            title: "Rebutan 1 poin",
            about: `${game.order.want.flatMap((n, g) => (n ? [`${n} ${GOODS[g].toLowerCase()}`] : [])).join(" dan ")}. Yang duluan menyetor yang dapat.`,
          },
        ]
      : []),
    ...(game.land?.volcano
      ? [
          {
            key: `gunung${game.land.volcano.at}${game.land.volcano.ash}`,
            pic: <LandPic id="gunung" />,
            tag: "Tanah",
            title: game.land.volcano.ash ? "Gunung meletus!" : "Gunung berasap",
            about: game.land.volcano.ash
              ? "Petak di sekitarnya gagal panen putaran ini, lalu angkanya naik."
              : "Meletus putaran depan. Petak di sekitarnya gagal panen dulu, lalu angkanya naik.",
          },
        ]
      : []),
    ...(!game.jagat && game.land && game.land.rat >= 0
      ? [
          {
            key: "tikus",
            pic: <LandPic id="tikus" />,
            tag: "Tanah",
            title: "Tikus datang",
            about: `Petak yang didatangi tidak panen. Kalau kampungmu menempel dan kamu memegang lebih dari ${HOARD} barang, tiap awal putaran hilang 1. Usir ke petak sebelah, ongkosnya 1 padi.`,
          },
        ]
      : []),
    ...(game.fair
      ? [
          {
            key: `demam${game.fair.hot}`,
            pic: <LandPic id="demam" />,
            tag: "Pasar",
            title: `Demam ${GOODS[game.fair.hot].toLowerCase()}`,
            about:
              "Yang paling banyak menjualnya ke pasar dalam 3 putaran dapat 1 poin.",
          },
        ]
      : []),
    ...(game.ocean?.kraken
      ? [
          {
            key: "gurita",
            pic: <SeaPic id="gurita" />,
            tag: "Laut",
            title: "Gurita raksasa!",
            about: `Nyawanya ${game.ocean.kraken.max}. Tombak ramai-ramai, yang menumbangkan dapat ${KRAKEN_POINTS} poin.`,
          },
        ]
      : []),
    ...game.players.flatMap((p, seat) =>
      p.quest?.done
        ? [
            {
              key: `quest${p.id}`,
              pic: <Pic quest={p.quest.id} />,
              tag:
                p.id === view.you
                  ? "Misimu tuntas"
                  : `Misi ${nameIn(view, p.id)} tuntas`,
              title: QUESTS[p.quest.id].name,
              about: `Dapat ${QUEST_POINTS} poin.`,
              seat,
            },
          ]
        : [],
    ),
    ...close.map((c) => {
      const who = c.p === view.you ? "Kamu" : nameIn(view, c.p);
      return {
        key: `near${c.p}`,
        pic: <Flag />,
        tag: "Hampir menang",
        title: game.extra.includes("tim")
          ? `${c.seat % 2 === game.players.findIndex((p) => p.id === view.you) % 2 ? "Timmu" : "Tim lawan"} tinggal ${c.left} poin`
          : `${who} tinggal ${c.left} poin`,
        about:
          c.p === view.you
            ? "Sedikit lagi. Cari poin terakhirmu!"
            : "Cegat sebelum terlambat: tahan barangnya atau kirim perompak.",
        seat: c.seat,
      };
    }),
  ];
  const aboutCard = (id: CardId) =>
    (game.jagat && (id !== "upeti" || game.jagat.pasar) && JAGAT_CARDS[id]) ||
    CARDS[id].about;
  const known = useRef<Set<string> | null>(null),
    keys = all.map((x) => x.key).join();
  // Kartu yang baru masuk tangan ikut diumumkan, dengan warna sesuai langkanya
  const held = useRef<CardId[] | null>(null),
    seq = useRef(0),
    hand = game.cards.map((c) => c.id).join();
  useEffect(() => {
    if (busy) return;
    const before = held.current && [...held.current];
    held.current = game.cards.map((c) => c.id);
    if (!before) return;
    const fresh = held.current.filter((id) => {
      const i = before.indexOf(id);
      if (i < 0) return true;
      before.splice(i, 1);
      return false;
    });
    if (fresh.length)
      setList((x) => [
        ...x,
        ...fresh.map((id) => ({
          key: `card${++seq.current}`,
          pic: <CardPic id={id} />,
          tag: `Kartu ${RARITY[CARDS[id].rarity].name.toLowerCase()}`,
          title: CARDS[id].name,
          about: aboutCard(id),
          rare: CARDS[id].rarity,
        })),
      ]);
  }, [hand, busy]);
  useEffect(() => {
    if (busy || game.winner) return;
    const old = known.current;
    known.current = new Set([...(old ?? []), ...all.map((x) => x.key)]);
    // Yang sudah ada saat layar dibuka tidak diumumkan lagi
    if (old) setList((x) => [...x, ...all.filter((y) => !old.has(y.key))]);
  }, [keys, busy]);
  // Gelar dan pencapaian: kartunya sendiri, dengan gambar dan poinnya
  const titles = useRef(holders(game));
  useNewEvents(view, (e) => {
    const x = gelarOf(view, game, e, titles.current);
    if (x)
      setList((l) => [
        ...l,
        {
          key: `gelar${++seq.current}`,
          pic: null,
          tag: x.who,
          title: x.title,
          about: x.about,
          node: <GelarCard x={x} />,
        },
      ]);
  });
  useEffect(() => {
    titles.current = holders(game);
  }, [view.events]);
  // Kejadian lain yang pantas diumumkan. Kartu yang dimainkan dan gelar sudah punya kartunya sendiri
  useNewEvents(view, (e) => {
    if (e.t !== "log" || gelarOf(view, game, e, titles.current)) return;
    const hit = MOMENTS.find((m) => m.re.test(e.text));
    if (!hit || (hit.others && (e.p === view.you || e.q === view.you))) return;
    if (game.jagat && hit.title === "Kabut tersingkap") return;
    setList((x) => [
      ...x,
      {
        key: `momen${++seq.current}`,
        pic: hit.pic,
        tag: e.p ? nameIn(view, e.p) : "Kabar",
        title: hit.title,
        about: sayLog(e, view),
      },
    ]);
  });
  // Kartu yang dimainkan orang lain dijelaskan satu kalimat, supaya tidak perlu buka Panduan
  useNewEvents(view, (e) => {
    if (e.t !== "log" || e.p === view.you) return;
    const name = /^\{p\} pakai kartu (.+)$/.exec(e.text)?.[1],
      id =
        name &&
        (Object.keys(CARDS) as CardId[]).find((k) => CARDS[k].name === name);
    if (id)
      setList((x) => [
        ...x,
        {
          key: `used${++seq.current}`,
          pic: <CardPic id={id} />,
          tag: `${nameIn(view, e.p)} memakai`,
          title: CARDS[id].name,
          about: aboutCard(id),
          rare: CARDS[id].rarity,
        },
      ]);
  });
  const top = list[0];
  useEffect(() => {
    if (!top) return;
    if (top.key.startsWith("near")) play("turn");
    if (top.key.startsWith("gelar")) play("build");
    const t = setTimeout(() => setList((x) => x.slice(1)), 5000);
    return () => clearTimeout(t);
  }, [top]);
  if (!top) return null;
  const title = top.key.startsWith("gelar"),
    // Bentuk kartunya menurut jenis kabar: surat, peta, atau maklumat
    shape = top.key.startsWith("used")
      ? "bazaar"
      : top.key.startsWith("card")
        ? "pulau"
        : "alam",
    card = top.node ? (
      <div key={top.key} className={`jg-kabar-at${title ? " gelar" : ""}`}>
        {top.node}
      </div>
    ) : (
      <div key={top.key} className="jg-kabar-at">
        <div className={`jg-kabar ${shape}`} role="status">
          {top.pic}
          <div>
            <small>{kata(top.tag)}</small>
            <b>{kata(top.title)}</b>
            <p>
              <Kata text={top.about} />
            </p>
          </div>
        </div>
      </div>
    );
  // Di layar lebar kabarnya muncul di atas daftar pemain, supaya petanya tetap terlihat. Gelar dan poin tetap di tengah papan
  const side = title ? null : document.querySelector(".landscape .rp-panel");
  return side ? createPortal(card, side) : card;
}
