import { Mv } from "../../../Art";
import type { SoloInfo } from "../../list";
import { angka } from "../../num";
import { stats } from "../../save";

const B = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <g transform={`translate(${x * 28} ${y * 28})`}>
    <rect width="28" height="28" rx="5" fill={c} />
    <path d="M3 3H25L20 9H9V20L3 25z" fill="#fff" opacity=".35" />
    <path d="M25 25H3L9 20H20V9L25 3z" fill="#000" opacity=".2" />
  </g>
);
const Group = ({ cells, c }: { cells: [number, number][]; c: string }) => (
  <>
    {cells.map(([x, y]) => (
      <B key={`${x}-${y}`} x={x} y={y} c={c} />
    ))}
  </>
);
const Draw = () => (
  <>
    <g transform="translate(2 88)">
      <rect x="-20" y="-6" width="240" height="140" fill="#1c2350" />
      {Array.from({ length: 28 }, (_, i) => (
        <rect
          key={i}
          x={(i % 7) * 28 + 1}
          y={Math.floor(i / 7) * 28 + 1}
          width="26"
          height="26"
          rx="5"
          fill="#2a3370"
        />
      ))}
      <Group
        c="#28a5c9"
        cells={[
          [0, 1],
          [0, 2],
          [0, 3],
          [1, 3],
        ]}
      />
      <Group
        c="#e2592f"
        cells={[
          [1, 1],
          [1, 2],
          [2, 2],
          [2, 3],
        ]}
      />
      <Group
        c="#37a35e"
        cells={[
          [3, 3],
          [4, 3],
          [3, 2],
        ]}
      />
      <Group
        c="#9a4fc2"
        cells={[
          [6, 1],
          [6, 2],
          [6, 3],
          [5, 3],
        ]}
      />
    </g>
    <Mv to="translate(0px, 63px)">
      <g transform="translate(58 24)">
        <rect
          x="4"
          y="8"
          width="112"
          height="56"
          rx="6"
          fill="rgb(0 0 0 / 0)"
        />
        <Group
          c="#f2b01e"
          cells={[
            [1, 0],
            [2, 0],
            [3, 0],
            [2, 1],
          ]}
        />
      </g>
    </Mv>
  </>
);
export default {
  id: "balok",
  name: "Susun Balok",
  about: "Penuhi barisnya",
  order: 20,
  kind: "aksi",
  g: "#7c86e8",
  b: "#1c2350",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("balok").best;
    return b ? `Terbaik ${angka(b)}` : null;
  },
} satisfies SoloInfo;
