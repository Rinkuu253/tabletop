import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Draw = () => (
  <>
    <rect
      x="22"
      y="48"
      width="156"
      height="48"
      rx="24"
      fill="#fff"
      stroke={INK}
      strokeWidth="5"
    />
    {["#e5533a", "#3d8fe0", "#ffd34d", "#35b866"].map((c, i) => (
      <circle
        key={c}
        cx={46 + i * 36}
        cy="72"
        r="14"
        fill={c}
        stroke={INK}
        strokeWidth="3"
      />
    ))}
    <rect
      x="22"
      y="112"
      width="156"
      height="48"
      rx="24"
      fill="#3a2750"
      stroke={INK}
      strokeWidth="5"
    />
    {[0, 1, 2, 3].map((i) => (
      <text
        key={i}
        x={46 + i * 36}
        y="147"
        textAnchor="middle"
        fontSize="30"
        fontWeight="800"
        fill="#fff"
      >
        ?
      </text>
    ))}
  </>
);
export default {
  id: "sandi",
  name: "Bongkar Sandi",
  about: "Tebak warna rahasia",
  order: 88,
  kind: "otak",
  g: "#a77bc8",
  b: "#3a2750",
  t: "#fff",
  Draw,
  best: () => {
    const n = [3, 4, 5].reduce((a, s) => a + stats("sandi", String(s)).wins, 0);
    return n ? `${n} terbongkar` : null;
  },
} satisfies SoloInfo;
