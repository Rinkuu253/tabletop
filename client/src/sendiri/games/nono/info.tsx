import { INK, T } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const PIC = ["01010", "11111", "11111", "01110", "00100"];
const Draw = () => (
  <>
    <rect x="14" y="14" width="172" height="172" rx="16" fill="#fffdf7" />
    {["2", "5", "5", "3", "1"].map((n, i) => (
      <T key={i} x={38} y={70 + i * 26} size={20} fill="#6a7385">
        {n}
      </T>
    ))}
    {["2", "4", "4", "4", "2"].map((n, i) => (
      <T key={i} x={70 + i * 26} y={38} size={20} fill="#6a7385">
        {n}
      </T>
    ))}
    {PIC.flatMap((r, y) =>
      [...r].map((c, x) => (
        <rect
          key={`${x}${y}`}
          x={58 + x * 26}
          y={58 + y * 26}
          width="23"
          height="23"
          rx="4"
          fill={c === "1" ? "#d9381e" : "#e6e9f0"}
          stroke={INK}
          strokeWidth="2"
        />
      )),
    )}
  </>
);
export default {
  id: "nono",
  name: "Nonogram",
  about: "Gambar dari angka",
  order: 65,
  kind: "teka",
  g: "#e98aa4",
  b: "#5c1d33",
  t: "#fff",
  Draw,
  best: () => {
    const n = [5, 10, 12].reduce(
      (a, s) => a + stats("nono", String(s)).wins,
      0,
    );
    return n ? `${n} selesai` : null;
  },
} satisfies SoloInfo;
