import { At, INK, Mv, T } from "../../../Art";
import type { SoloInfo } from "../../list";
import { angka } from "../../num";
import { stats } from "../../save";

const Cube = ({
  n,
  c,
  ink = "#fff",
  w = 74,
}: {
  n: number;
  c: string;
  ink?: string;
  w?: number;
}) => (
  <>
    <rect
      x={-w / 2}
      y={-w / 2 + 7}
      width={w}
      height={w}
      rx="13"
      fill="rgb(0 0 0 / .3)"
    />
    <rect x={-w / 2} y={-w / 2} width={w} height={w} rx="13" fill={c} />
    <T size={n > 99 ? 34 : 46} fill={ink}>
      {n}
    </T>
  </>
);
const Draw = () => (
  <>
    <rect x="14" y="14" width="172" height="172" rx="22" fill="#1d3f3c" />
    {[0, 1, 2, 3].map((i) => (
      <rect
        key={i}
        x={24 + (i % 2) * 80}
        y={24 + Math.floor(i / 2) * 80}
        width="72"
        height="72"
        rx="13"
        fill="#295552"
      />
    ))}
    <Mv to="translate(80px, 0)">
      <At x={60} y={60}>
        <Cube n={2} c="#fff1cf" ink={INK} />
      </At>
    </Mv>
    <At x={140} y={60}>
      <Cube n={2} c="#fff1cf" ink={INK} />
    </At>
    <Mv to="rotate(-5deg) scale(1.05)" o="60px 140px" d={60}>
      <At x={60} y={140}>
        <Cube n={128} c="#e2592f" />
      </At>
    </Mv>
    <Mv to="rotate(6deg) scale(1.08)" o="140px 140px" d={90}>
      <At x={140} y={140}>
        <Cube n={64} c="#f2b01e" ink={INK} />
      </At>
    </Mv>
  </>
);

export default {
  id: "2048",
  name: "2048",
  about: "Geser dan gabungkan",
  order: 10,
  kind: "teka",
  g: "#5fb3a6",
  b: "#17383a",
  t: "#fff",
  Draw,
  best: () => {
    const b = stats("2048").best;
    return b ? `Terbaik ${angka(b)}` : null;
  },
} satisfies SoloInfo;
