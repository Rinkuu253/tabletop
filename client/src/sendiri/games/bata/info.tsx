import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { angka } from "../../num";
import { stats } from "../../save";

const Draw = () => (
  <>
    <rect x="14" y="14" width="172" height="172" rx="18" fill="#171b3a" />
    {["#e5533a", "#f2a01e", "#ffd34d", "#35b866"].map((c, y) =>
      [0, 1, 2, 3].map(
        (x) =>
          !(y === 3 && x === 2) && (
            <rect
              key={`${x}${y}`}
              x={24 + x * 39}
              y={28 + y * 20}
              width="35"
              height="16"
              rx="4"
              fill={c}
              stroke={INK}
              strokeWidth="2"
            />
          ),
      ),
    )}
    <path
      d="M112 100L128 132"
      stroke="#fff"
      strokeWidth="4"
      strokeDasharray="2 9"
      strokeLinecap="round"
    />
    <circle cx="130" cy="138" r="12" fill="#fff" stroke={INK} strokeWidth="3" />
    <rect
      x="80"
      y="156"
      width="70"
      height="16"
      rx="8"
      fill="#4ab2f0"
      stroke={INK}
      strokeWidth="3"
    />
  </>
);
export default {
  id: "bata",
  name: "Pecah Bata",
  about: "Pantul bola",
  order: 25,
  kind: "aksi",
  g: "#4a4fa8",
  b: "#14173a",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("bata").best;
    return b ? `Terbaik ${angka(b)}` : null;
  },
} satisfies SoloInfo;
