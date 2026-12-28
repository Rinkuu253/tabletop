import { At, INK, Mv, T } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const GRID = ["53.7", ".9.2", "8..6", ".1.."];
const Draw = () => (
  <g transform="rotate(5 100 100)">
    <rect
      x="17"
      y="24"
      width="172"
      height="172"
      rx="10"
      fill="rgb(0 0 0 / .25)"
    />
    <rect x="14" y="14" width="172" height="172" rx="10" fill="#fffdf7" />
    <rect x="14" y="57" width="172" height="43" fill="#dfe7f7" />
    <rect x="100" y="14" width="43" height="172" fill="#dfe7f7" />
    <rect x="100" y="57" width="43" height="43" fill="#f2b01e" />
    <path
      d="M57 14V186M143 14V186M14 57H186M14 143H186"
      stroke="#b9c1cf"
      strokeWidth="2"
    />
    <path d="M100 14V186M14 100H186" stroke={INK} strokeWidth="5" />
    {GRID.flatMap((r, y) =>
      [...r].map(
        (c, x) =>
          c !== "." && (
            <T
              key={`${x}${y}`}
              x={35.5 + x * 43}
              y={37 + y * 43}
              size={31}
              fill={INK}
            >
              {c}
            </T>
          ),
      ),
    )}
    <Mv to="scale(1.25)" o="121px 79px">
      <T x={121.5} y={80} size={33} fill="#23478a">
        4
      </T>
    </Mv>
    {[1, 2, 5, 7].map((n, i) => (
      <T
        key={n}
        x={110 + (i % 2) * 22}
        y={155 + Math.floor(i / 2) * 19}
        size={15}
        fill="#6a7385"
      >
        {n}
      </T>
    ))}
    <Mv to="translate(-14px, -12px) rotate(-7deg)" o="190px 190px" d={80}>
      <At x={134} y={98} r={-42}>
        <path d="M0 0L-9 20V108H9V20z" fill="#d9381e" />
        <path d="M-9 20V108H-3V20zM3 20V108H9V20z" fill="#b02a14" />
        <path d="M0 0L-9 20Q0 26 9 20z" fill="#f3d7ad" />
        <path d="M0 0L-3.500 8H3.500z" fill={INK} />
      </At>
    </Mv>
  </g>
);

export default {
  id: "sudoku",
  name: "Sudoku",
  about: "Empat tingkat",
  order: 60,
  kind: "teka",
  g: "#5b86cf",
  b: "#1b2f5c",
  t: "#fff",
  Draw,
  best: () => {
    const n = ["gampang", "sedang", "susah", "ahli"].reduce(
      (a, l) => a + stats("sudoku", l).wins,
      0,
    );
    return n ? `${n} selesai` : null;
  },
} satisfies SoloInfo;
