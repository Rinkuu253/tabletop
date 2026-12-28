import { INK } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const C = ["#e5533a", "#f2a01e", "#ffd34d", "#35b866", "#3d8fe0", "#8a55c8"];
const Draw = () => (
  <>
    {[
      0, 0, 0, 3, 4, 0, 0, 1, 5, 2, 0, 0, 0, 4, 1, 0, 2, 5, 3, 4, 3, 1, 4, 2, 5,
    ].map((c, i) => (
      <rect
        key={i}
        x={20 + (i % 5) * 32}
        y={20 + Math.floor(i / 5) * 32}
        width="33"
        height="33"
        fill={C[c]}
      />
    ))}
    <rect
      x="20"
      y="20"
      width="160"
      height="160"
      rx="10"
      fill="none"
      stroke={INK}
      strokeWidth="7"
    />
  </>
);
export default {
  id: "banjir",
  name: "Banjir Warna",
  about: "Jadikan sewarna",
  order: 82,
  kind: "teka",
  g: "#f2c14e",
  b: "#54340c",
  t: "#fff",
  Draw,
  best: () => {
    const n = [10, 14, 18].reduce(
      (a, s) => a + stats("banjir", String(s)).wins,
      0,
    );
    return n ? `${n} selesai` : null;
  },
} satisfies SoloInfo;
