import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { angka } from "../../num";
import { stats } from "../../save";

const Draw = () => (
  <>
    <rect
      x="24"
      y="0"
      width="34"
      height="70"
      fill="#5fa83f"
      stroke={INK}
      strokeWidth="4"
    />
    <rect
      x="24"
      y="140"
      width="34"
      height="60"
      fill="#5fa83f"
      stroke={INK}
      strokeWidth="4"
    />
    <ellipse
      cx="116"
      cy="70"
      rx="18"
      ry="26"
      fill="#fff"
      stroke={INK}
      strokeWidth="5"
      transform="rotate(-30 116 70)"
    />
    <ellipse
      cx="122"
      cy="104"
      rx="42"
      ry="34"
      fill="#ffc52e"
      stroke={INK}
      strokeWidth="6"
    />
    <path d="M104 74v60M124 70v68" stroke={INK} strokeWidth="11" />
    <circle cx="148" cy="96" r="7" fill={INK} />
  </>
);
export default {
  id: "kepak",
  name: "Kepak Lebah",
  about: "Ketuk dan terbang",
  order: 12,
  kind: "aksi",
  g: "#8fd0ea",
  b: "#1c4a5e",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("kepak").best;
    return b ? `Terbaik ${angka(b)}` : null;
  },
} satisfies SoloInfo;
