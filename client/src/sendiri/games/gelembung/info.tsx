import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { angka } from "../../num";
import { stats } from "../../save";

const C = ["#e5533a", "#4ab2f0", "#ffd34d", "#35b866", "#a867d9"];
const Ball = ({ x, y, c }: { x: number; y: number; c: number }) => (
  <>
    <circle cx={x} cy={y} r="17" fill={C[c]} stroke={INK} strokeWidth="3" />
    <circle cx={x - 6} cy={y - 6} r="4" fill="#fff" opacity=".8" />
  </>
);
const Draw = () => (
  <>
    {[0, 0, 1, 1, 2].map((c, i) => (
      <Ball key={i} x={32 + i * 34} y={28} c={c} />
    ))}
    {[0, 3, 1, 2].map((c, i) => (
      <Ball key={i} x={49 + i * 34} y={58} c={c} />
    ))}
    {[4, 3].map((c, i) => (
      <Ball key={i} x={66 + i * 68} y={88} c={c} />
    ))}
    <path
      d="M100 160L68 100"
      stroke="#fff"
      strokeWidth="5"
      strokeDasharray="1 12"
      strokeLinecap="round"
    />
    <Ball x={100} y={166} c={0} />
  </>
);
export default {
  id: "gelembung",
  name: "Tembak Gelembung",
  about: "Tiga sewarna pecah",
  order: 45,
  kind: "aksi",
  g: "#2f6f9f",
  b: "#0f2c45",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("gelembung").best;
    return b ? `Terbaik ${angka(b)}` : null;
  },
} satisfies SoloInfo;
