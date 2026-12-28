import { At, Mv } from "../../../Art";
import type { SoloInfo } from "../../list";
import { load } from "../../save";

const GLASS = "M-19-62V46A19 19 0 0 0 19 46V-62";
const Tube = ({ c, id }: { c: string[]; id: string }) => (
  <>
    <clipPath id={id}>
      <path d={`${GLASS}z`} />
    </clipPath>
    <path d={`${GLASS}z`} fill="rgb(255 255 255 / .16)" />
    <g clipPath={`url(#${id})`}>
      {c.map((x, i) => (
        <rect
          key={i}
          x="-20"
          y={66 - (i + 1) * 28}
          width="40"
          height="29"
          fill={x}
        />
      ))}
    </g>
    <path
      d="M-10-40V40"
      stroke="#fff"
      strokeOpacity=".4"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path d={GLASS} fill="none" stroke="#fff" strokeWidth="5" />
    <path d="M-25-62H25" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
  </>
);
const R = "#e8412a",
  Y = "#ffc53a",
  B = "#2f7fe0",
  G = "#2fae66";
const Draw = () => (
  <>
    <circle cx="164" cy="34" r="52" fill="#8a62d8" />
    <ellipse cx="100" cy="196" rx="120" ry="30" fill="#4a2791" />
    <At x={40} y={118}>
      <Tube id="wr-a" c={[B, B, B, B]} />
    </At>
    <At x={160} y={124}>
      <Tube id="wr-c" c={[G, Y, G]} />
    </At>
    <At x={98} y={128}>
      <Tube id="wr-b" c={[R, R]} />
    </At>
    <path
      className="ln"
      pathLength="1"
      d="M99 72V160"
      stroke={R}
      strokeWidth="9"
      strokeLinecap="round"
      fill="none"
    />
    <Mv to="translate(-4px, 0) rotate(-14deg)" o="104px 64px">
      <At x={148} y={42} r={-72} s={0.86}>
        <Tube id="wr-d" c={[Y, G, R]} />
      </At>
    </Mv>
  </>
);

export default {
  id: "warna",
  name: "Sortir Warna",
  about: "500 level",
  order: 80,
  kind: "teka",
  g: "#6d45bd",
  b: "#2b1658",
  t: "#fff",
  Draw,
  best: () => {
    const n = load<number>("warna", "level", Number.isInteger);
    return n && n > 1 ? `Level ${Math.min(n, 500)}` : null;
  },
} satisfies SoloInfo;
