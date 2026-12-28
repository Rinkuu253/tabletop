import { At, Mv, Play } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Block = ({
  y,
  w,
  c,
  n,
}: {
  y: number;
  w: number;
  c: string;
  n: number;
}) => (
  <g>
    <rect
      x={100 - w / 2}
      y={y}
      width={w}
      height="27"
      rx="4"
      fill={c}
      stroke="#10141c"
      strokeWidth="4"
    />
    <path
      d={`M${102 - w / 2} ${y + 23}h${w - 4}`}
      stroke="rgb(0 0 0 / .22)"
      strokeWidth="5"
    />
    {Array.from({ length: n }, (_, i) => (
      <rect
        key={i}
        x={100 - w / 2 + ((i + 1) * w) / (n + 1) - 5}
        y={y + 7}
        width="10"
        height="11"
        rx="2"
        fill="#ffe59a"
        stroke="#10141c"
        strokeWidth="2.500"
      />
    ))}
  </g>
);
const Draw = () => (
  <>
    <circle cx="158" cy="40" r="21" fill="#ffe08a" />
    <path
      d="M-6 74q8-15 25-9 8-19 27-9 19-4 20 18zM130 98q6-13 21-8 9-16 26-6 18-2 21 14z"
      fill="#fff"
      opacity=".9"
    />
    <path d="M0 184H200V200H0z" fill="#2f6b52" />
    <Block y={158} w={122} c="#c94f2e" n={5} />
    <Block y={131} w={104} c="#3d72ba" n={4} />
    <Mv to="translate(0, -7px) rotate(-2deg)" o="60px 131px">
      <Block y={104} w={88} c="#2f9e78" n={3} />
    </Mv>
    <Mv to="translate(-3px, -17px) rotate(4deg)" o="140px 104px" d={50}>
      <Block y={77} w={70} c="#f2b01e" n={2} />
    </Mv>
    <Mv to="translate(-5px, -26px) rotate(-7deg)" o="100px 77px" d={90}>
      <At x={100} y={42} r={-9}>
        <Play rank="A" k="h" w={44} />
      </At>
    </Mv>
    <Mv to="translate(12px, -18px) rotate(16deg)" o="150px 150px" d={120}>
      <At x={165} y={142} r={12}>
        <Play rank="K" k="s" w={42} />
      </At>
    </Mv>
    <Mv to="translate(-9px, -14px) rotate(-14deg)" o="40px 150px" d={140}>
      <At x={33} y={146} r={-14}>
        <Play rank="7" k="d" w={42} />
      </At>
    </Mv>
  </>
);

export default {
  id: "menara",
  name: "Menara Kartu",
  about: "Poker, tapi menara",
  order: 90,
  kind: "santai",
  g: "#79c3e6",
  b: "#7a2412",
  t: "#fff",
  Draw,
  best: () => {
    const s = stats("menara");
    return s.wins
      ? `Menang ${s.wins} kali`
      : s.best
        ? `Sampai tingkat ${Math.floor(s.best / 3) + 1}`
        : null;
  },
} satisfies SoloInfo;
