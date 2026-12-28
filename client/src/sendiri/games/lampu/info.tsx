import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Draw = () => (
  <>
    <rect x="14" y="14" width="172" height="172" rx="20" fill="#141a33" />
    {[0, 1, 0, 1, 1, 1, 0, 1, 0].map((on, i) => (
      <rect
        key={i}
        x={26 + (i % 3) * 52}
        y={26 + Math.floor(i / 3) * 52}
        width="44"
        height="44"
        rx="10"
        fill={on ? "#ffd34d" : "#2c3560"}
        stroke={INK}
        strokeWidth="3"
      />
    ))}
  </>
);
export default {
  id: "lampu",
  name: "Matikan Lampu",
  about: "Padamkan semua",
  order: 48,
  kind: "teka",
  g: "#4c5aa8",
  b: "#141a33",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("lampu").best;
    return b ? `Sampai level ${b}` : null;
  },
} satisfies SoloInfo;
