import { At, Mv, T } from "../../../Art";
import type { SoloInfo } from "../../list";
import { jam } from "../../num";
import { stats } from "../../save";
import { Flag, Mine } from "./art";

const Lid = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="62" height="62" rx="9" fill="#2c7a8c" />
    <rect width="62" height="55" rx="9" fill="#5fb8c9" />
  </g>
);
const Pit = ({
  x,
  y,
  n = "",
  c = "#2359a3",
}: {
  x: number;
  y: number;
  n?: string;
  c?: string;
}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="62" height="62" rx="9" fill="#f6e7c4" />
    <T x={31} y={33} size={44} fill={c}>
      {n}
    </T>
  </g>
);
const Draw = () => (
  <>
    {[
      [-30, -30],
      [36, -30],
      [102, -30],
      [168, -30],
      [168, 36],
      [168, 102],
      [-30, 168],
      [36, 168],
      [102, 168],
      [168, 168],
      [-30, 36],
      [-30, 102],
    ].map(([x, y]) => (
      <Lid key={`${x}${y}`} x={x} y={y} />
    ))}
    <Pit x={36} y={36} n="2" c="#1c6535" />
    <Lid x={102} y={36} />
    <Pit x={36} y={102} n="3" c="#b02a14" />
    <g transform="translate(102 102)">
      <rect width="62" height="62" rx="9" fill="#d9381e" />
    </g>
    <Mv to="scale(1.14) rotate(20deg)" o="133px 133px">
      <g transform="translate(103 103) scale(2.500)">
        <Mine />
      </g>
    </Mv>
    <Mv to="translate(0, -12px) rotate(8deg)" o="128px 90px" d={70}>
      <At x={98} y={20} s={2.9}>
        <Flag />
      </At>
    </Mv>
  </>
);
export default {
  id: "ranjau",
  name: "Penyapu Ranjau",
  about: "Tanpa menebak",
  order: 70,
  kind: "teka",
  g: "#b9dfe4",
  b: "#1b4c5a",
  t: "#fff",
  Draw,
  best: () => {
    for (const [m, n] of [
      ["sulit", "Sulit"],
      ["sedang", "Sedang"],
      ["mudah", "Mudah"],
    ]) {
      const b = stats("ranjau", m).best;
      if (b !== null) return `${n} ${jam(b)}`;
    }
    return null;
  },
} satisfies SoloInfo;
