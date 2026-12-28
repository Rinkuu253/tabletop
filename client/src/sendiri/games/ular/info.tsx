import { At, Mv } from "../../../Art";
import type { SoloInfo } from "../../list";
import { angka } from "../../num";
import { stats } from "../../save";

const Draw = () => (
  <>
    {Array.from(
      { length: 25 },
      (_, i) =>
        i % 2 === 0 && (
          <rect
            key={i}
            x={(i % 5) * 40}
            y={Math.floor(i / 5) * 40}
            width="40"
            height="40"
            fill="#fff"
            opacity=".22"
          />
        ),
    )}
    <path
      d="M-10 60H100C130 60 130 100 100 100H70C36 100 36 150 70 150H120"
      fill="none"
      stroke="rgb(0 0 0 / .2)"
      strokeWidth="34"
      strokeLinecap="round"
      transform="translate(4 8)"
    />
    <path
      d="M-10 60H100C130 60 130 100 100 100H70C36 100 36 150 70 150H120"
      fill="none"
      stroke="#1f7a52"
      strokeWidth="34"
      strokeLinecap="round"
    />
    <path
      d="M-10 60H100C130 60 130 100 100 100H70C36 100 36 150 70 150H112"
      fill="none"
      stroke="#8fd16a"
      strokeWidth="10"
      strokeLinecap="round"
      strokeDasharray="2 22"
    />
    <Mv to="translate(9px, 0)">
      <g>
        <path
          d="M150 150h16l7-6M166 150l7 6"
          stroke="#d9381e"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M108 128h20c18 0 26 10 26 22s-8 22-26 22h-20z"
          fill="#1f7a52"
        />
        <circle cx="132" cy="140" r="8" fill="#fff" />
        <circle cx="135" cy="140" r="4.500" fill="#10141c" />
        <circle cx="132" cy="161" r="8" fill="#fff" />
        <circle cx="135" cy="161" r="4.500" fill="#10141c" />
      </g>
    </Mv>
    <Mv to="translate(-4px, -8px) rotate(-12deg)" o="164px 84px" d={80}>
      <At x={164} y={82}>
        <circle cx="2" cy="6" r="25" fill="rgb(0 0 0 / .2)" />
        <circle r="25" fill="#e8452c" />
        <path
          d="M-12-12a14 14 0 0 1 9-5"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
          opacity=".7"
        />
        <path
          d="M0-22V-34M1-29C9-42 22-38 24-32 15-25 7-25 1-29z"
          fill="#1f7a52"
          stroke="#1f7a52"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </At>
    </Mv>
  </>
);
export default {
  id: "ular",
  name: "Ular",
  about: "Makan, jangan nabrak",
  order: 40,
  kind: "aksi",
  g: "#f3c14b",
  b: "#14513a",
  t: "#fff",
  Draw,
  best: () => {
    const b = Math.max(
      ...["santai", "normal", "ngebut"].map((m) => stats("ular", m).best ?? 0),
    );
    return b ? `Terbaik ${angka(b)}` : null;
  },
} satisfies SoloInfo;
