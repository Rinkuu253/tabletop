import { At, INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Draw = () => (
  <g strokeLinecap="round" fill="none">
    <rect x="14" y="14" width="172" height="172" rx="20" fill="#123b52" />
    <path
      d="M57 57H100V143H143V100H186M57 57V100H14M100 100H57V143"
      stroke={INK}
      strokeWidth="30"
    />
    <path d="M57 57H100V143H143V100H186" stroke="#38c8f0" strokeWidth="18" />
    <path d="M57 57V100H14M100 100H57V143" stroke="#9aa9b8" strokeWidth="18" />
    <At x={100} y={100}>
      <circle r="24" fill="#ffd34d" stroke={INK} strokeWidth="6" />
    </At>
  </g>
);
export default {
  id: "pipa",
  name: "Sambung Pipa",
  about: "Putar dan alirkan",
  order: 75,
  kind: "teka",
  g: "#3fa7c9",
  b: "#0d3347",
  t: "#fff",
  Draw,
  best: () => {
    const n = [5, 7, 9].reduce((a, s) => a + stats("pipa", String(s)).wins, 0);
    return n ? `${n} selesai` : null;
  },
} satisfies SoloInfo;
