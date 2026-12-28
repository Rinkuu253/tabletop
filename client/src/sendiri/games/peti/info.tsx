import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Draw = () => (
  <>
    <rect
      x="14"
      y="14"
      width="172"
      height="172"
      rx="12"
      fill="#e9d9b8"
      stroke="#8a4f3d"
      strokeWidth="14"
    />
    <circle
      cx="146"
      cy="120"
      r="16"
      fill="none"
      stroke="#c0392b"
      strokeWidth="8"
    />
    <g>
      <rect
        x="78"
        y="90"
        width="58"
        height="58"
        rx="8"
        fill="#d99a3d"
        stroke={INK}
        strokeWidth="6"
      />
      <path d="M84 96l46 46" stroke="#7a4a12" strokeWidth="9" />
    </g>
    <circle
      cx="52"
      cy="119"
      r="23"
      fill="#4a9be0"
      stroke={INK}
      strokeWidth="6"
    />
    <circle cx="46" cy="114" r="4" fill={INK} />
    <circle cx="62" cy="114" r="4" fill={INK} />
  </>
);
export default {
  id: "peti",
  name: "Dorong Peti",
  about: "Teka-teki gudang",
  order: 55,
  kind: "teka",
  g: "#b9745c",
  b: "#3b1f17",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("peti").best;
    return b ? `Sampai level ${b}` : null;
  },
} satisfies SoloInfo;
