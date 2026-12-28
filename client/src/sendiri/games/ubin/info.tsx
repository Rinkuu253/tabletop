import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Draw = () => (
  <>
    <rect x="14" y="14" width="172" height="172" rx="20" fill="#4a3320" />
    {[1, 2, 3, 4, 5, 6, 7, 8].map((n, i) => (
      <g
        key={n}
        transform={`translate(${24 + (i % 3) * 52} ${24 + Math.floor(i / 3) * 52})`}
      >
        <rect
          width="48"
          height="48"
          rx="9"
          fill={n === 8 ? "#9fdc8a" : "#f6d79a"}
          stroke={INK}
          strokeWidth="3"
        />
        <text
          x="24"
          y="34"
          textAnchor="middle"
          fontSize="28"
          fontWeight="800"
          fill="#3a2410"
        >
          {n}
        </text>
      </g>
    ))}
  </>
);
export default {
  id: "ubin",
  name: "Geser Ubin",
  about: "Urutkan angka",
  order: 35,
  kind: "teka",
  g: "#d9a15c",
  b: "#3a2410",
  t: "#fff",
  Draw,
  best: () => {
    const n = [3, 4, 5].reduce((a, s) => a + stats("ubin", String(s)).wins, 0);
    return n ? `${n} selesai` : null;
  },
} satisfies SoloInfo;
