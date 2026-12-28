import { At, Back, Mv, Pip, Play, YELLOW } from "../../../Art";
import type { SoloInfo } from "../../list";
import { stats } from "../../save";

const Draw = () => (
  <>
    <circle cx="100" cy="214" r="136" fill="#1a7a5e" />
    <At x={36} y={64} r={-7}>
      <Back w={54} fill="#b02a14" />
    </At>
    <At x={36} y={90} r={-3}>
      <Back w={54} fill="#b02a14" />
    </At>
    <At x={38} y={120} r={2}>
      <Play rank="9" k="s" w={56} />
    </At>
    <At x={168} y={158} r={7}>
      <Play rank="J" k="c" w={58} />
    </At>
    <Mv to="translate(3px, -5px) rotate(3deg)" o="164px 150px" d={90}>
      <At x={168} y={186} r={7}>
        <Play rank="10" k="h" w={58} />
      </At>
    </Mv>
    <Mv to="translate(0, -13px) rotate(-4deg) scale(1.05)" o="100px 160px">
      <At x={100} y={98} r={-3}>
        <Play rank="A" k="s" w={86}>
          <Pip k="s" s={2.7} />
        </Play>
      </At>
    </Mv>
    <Mv
      to="translate(-4px, 6px) rotate(24deg) scale(1.25)"
      o="158px 44px"
      d={120}
    >
      <path
        d="M158 16L166 36 187 38 171 52 176 73 158 62 140 73 145 52 129 38 150 36z"
        fill={YELLOW}
      />
    </Mv>
  </>
);

export default {
  id: "solitaire",
  name: "Solitaire",
  about: "Klondike klasik",
  order: 50,
  kind: "santai",
  g: "#25997a",
  b: "#0b3b2d",
  t: "#fff",
  Draw,
  best: () => {
    const n = stats("solitaire", "1").wins + stats("solitaire", "3").wins;
    return n ? `${n} kali menang` : null;
  },
} satisfies SoloInfo;
