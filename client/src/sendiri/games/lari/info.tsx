import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { angka } from "../../num";
import { stats } from "../../save";

const Draw = () => (
  <>
    <rect
      x="0"
      y="152"
      width="200"
      height="48"
      fill="#c98f4e"
      stroke={INK}
      strokeWidth="4"
    />
    <path
      d="M62 126v28M112 118l14 30"
      stroke="#b4622d"
      strokeWidth="12"
      strokeLinecap="round"
    />
    <rect
      x="48"
      y="88"
      width="84"
      height="46"
      rx="23"
      fill="#b4622d"
      stroke={INK}
      strokeWidth="6"
    />
    <ellipse
      cx="118"
      cy="42"
      rx="9"
      ry="22"
      fill="#b4622d"
      stroke={INK}
      strokeWidth="5"
      transform="rotate(-20 118 42)"
    />
    <circle
      cx="134"
      cy="76"
      r="27"
      fill="#b4622d"
      stroke={INK}
      strokeWidth="6"
    />
    <circle cx="142" cy="70" r="5" fill={INK} />
    <circle cx="160" cy="84" r="5" fill={INK} />
    <path
      d="M160 152a20 22 0 0 1 36 0z"
      fill="#7d7f8a"
      stroke={INK}
      strokeWidth="5"
    />
  </>
);
export default {
  id: "lari",
  name: "Lari Kancil",
  about: "Lompat dan nunduk",
  order: 14,
  kind: "aksi",
  g: "#f7d88f",
  b: "#5a3517",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("lari").best;
    return b ? `Terbaik ${angka(b)}` : null;
  },
} satisfies SoloInfo;
