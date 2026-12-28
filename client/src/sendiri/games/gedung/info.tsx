import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { angka } from "../../num";
import { stats } from "../../save";

const Draw = () => (
  <>
    {[
      ["#5a9ad6", 40, 156, 120],
      ["#6f7fd8", 46, 124, 104],
      ["#8d6fd0", 52, 92, 100],
      ["#b766bd", 72, 40, 96],
    ].map(([c, x, y, w]) => (
      <g key={y}>
        <rect
          x={x}
          y={y}
          width={w}
          height="30"
          rx="3"
          fill={c as string}
          stroke={INK}
          strokeWidth="5"
        />
        {[14, 44, 74].map((d) => (
          <rect
            key={d}
            x={(x as number) + d}
            y={(y as number) + 8}
            width="12"
            height="14"
            fill="#fff6c9"
          />
        ))}
      </g>
    ))}
  </>
);
export default {
  id: "gedung",
  name: "Susun Gedung",
  about: "Tumpuk setinggi-tingginya",
  order: 16,
  kind: "aksi",
  g: "#e98b6b",
  b: "#1d2552",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("gedung").best;
    return b ? `Tertinggi ${angka(b)}` : null;
  },
} satisfies SoloInfo;
