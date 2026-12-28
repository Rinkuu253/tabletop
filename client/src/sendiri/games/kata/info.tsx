import { At, INK, Mv, T } from "../../../Art";
import type { SoloInfo } from "../../list";
import { load, today } from "../../save";

const G = "#2b8449",
  Y = "#f2b01e",
  N = "#4a5468";
const Box = ({ c, l, s = 34 }: { c: string; l: string; s?: number }) => (
  <>
    <rect
      x={-s / 2}
      y={-s / 2 + 4}
      width={s}
      height={s}
      rx="6"
      fill="rgb(0 0 0 / .28)"
    />
    <rect x={-s / 2} y={-s / 2} width={s} height={s} rx="6" fill={c} />
    <T size={s * 0.68} y={1} fill={c === Y ? INK : "#fff"}>
      {l}
    </T>
  </>
);
const Draw = () => (
  <>
    <path d="M0 120L200 60V200H0z" fill="#f7cf72" />
    <g transform="rotate(-6 100 100)">
      {[
        ["KASUR", [N, G, N, G, G]],
        ["RAJUT", [Y, G, Y, G, N]],
      ].map(([w, m], y) =>
        [...(w as string)].map((l, x) => (
          <At key={`${y}${x}`} x={24 + x * 38} y={34 + y * 40}>
            <Box c={(m as string[])[x]} l={l} />
          </At>
        )),
      )}
      {[..."JAMUR"].map((l, x) => (
        <Mv
          key={x}
          to="translate(0, -9px) scale(1.06)"
          o={`${24 + x * 38}px 122px`}
          d={x * 70}
        >
          <At x={24 + x * 38} y={122}>
            <Box c={G} l={l} s={37} />
          </At>
        </Mv>
      ))}
    </g>
    <Mv to="translate(-6px, -8px) rotate(-8deg)" o="150px 190px" d={120}>
      <path d="M124 200Q120 176 150 174Q180 176 176 200z" fill="#f6e7cf" />
      <path
        d="M112 178Q112 144 150 144T188 178Q150 190 112 178z"
        fill="#d9381e"
      />
      <circle cx="134" cy="166" r="6" fill="#fff" />
      <circle cx="156" cy="157" r="7" fill="#fff" />
      <circle cx="172" cy="172" r="5" fill="#fff" />
    </Mv>
  </>
);

export default {
  id: "kata",
  name: "Tebak Kata",
  about: "Satu kata tiap hari",
  order: 30,
  kind: "otak",
  g: "#e8a33a",
  b: "#5a2f12",
  t: "#fff",
  Draw,
  best: () => {
    const s = load<{ last: number; streak: number; first: number }>(
      "kata",
      "hasil",
      (x) => typeof x?.last === "number" && typeof x.first === "number",
    );
    if (!s) return null;
    const day = today() - s.first;
    return s.last >= day
      ? "Hari ini selesai"
      : s.last === day - 1 && s.streak > 1
        ? `Rentetan ${s.streak} hari`
        : "Ada kata baru";
  },
} satisfies SoloInfo;
