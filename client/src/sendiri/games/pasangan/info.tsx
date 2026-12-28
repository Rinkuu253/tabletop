import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Draw = () => (
  <>
    <g transform="rotate(-9 66 110)">
      <rect
        x="28"
        y="56"
        width="76"
        height="104"
        rx="12"
        fill="#2f7d6b"
        stroke={INK}
        strokeWidth="6"
      />
      <text
        x="66"
        y="128"
        textAnchor="middle"
        fontSize="52"
        fontWeight="800"
        fill="#ffffff90"
      >
        ?
      </text>
    </g>
    <g transform="rotate(8 132 100)">
      <rect
        x="94"
        y="44"
        width="76"
        height="104"
        rx="12"
        fill="#fffdf6"
        stroke={INK}
        strokeWidth="6"
      />
      <text x="132" y="114" textAnchor="middle" fontSize="50">
        🍓
      </text>
    </g>
  </>
);
export default {
  id: "pasangan",
  name: "Cari Pasangan",
  about: "Latih ingatan",
  order: 70,
  kind: "otak",
  g: "#7ccbb0",
  b: "#14463a",
  t: "#fff",
  Draw,
  best: () => {
    const n = [0, 1, 2].reduce(
      (a, s) => a + stats("pasangan", String(s)).wins,
      0,
    );
    return n ? `${n} selesai` : null;
  },
} satisfies SoloInfo;
