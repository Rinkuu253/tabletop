import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Draw = () => (
  <g stroke={INK} strokeWidth="6">
    <path d="M94 20v74H20A80 80 0 0 1 94 20z" fill="#e5533a" />
    <path d="M106 20v74h74a80 80 0 0 0-74-74z" fill="#3d8fe0" />
    <path d="M94 180v-74H20a80 80 0 0 0 74 74z" fill="#ffcf33" />
    <path d="M106 180v-74h74a80 80 0 0 1-74 74z" fill="#35b866" />
  </g>
);
export default {
  id: "ulang",
  name: "Ingat Urutan",
  about: "Tiru nyalanya",
  order: 86,
  kind: "otak",
  g: "#6b6f9a",
  b: "#1b1d2e",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("ulang").best;
    return b ? `Terbaik ${b} ronde` : null;
  },
} satisfies SoloInfo;
