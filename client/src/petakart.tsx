// Pemandangan tiap petak barang: satu lanskap penuh sampai tepi segi enam, bukan logo di tengah.
// Satuannya sisi segi enam = 1, titik nol di tengah petak. Benda yang sebaris digabung jadi satu `path`,
// supaya petak yang ramai tetap ringan waktu ada 200 di layar.
import type { ReactNode } from "react";
import {
  all,
  Batu,
  Crowns,
  dot,
  f,
  Hut,
  Logs,
  Pines,
  poly,
  rows,
  shade,
  slope,
  type P,
} from "./petakalat";
import { khasOf } from "./petakkhas";
import { rupa } from "./rasa";

// ---------- kayu ----------
const Kayu = ({ v }: { v: number }) => {
  const list = rows(
    3 + v * 5,
    -0.52,
    0.86,
    0.17,
    0.215,
    0.1,
    0.3,
    v
      ? (x, y) => !(Math.abs(x - y * 0.5 - 0.12) < 0.13 && y < 0.1)
      : (x, y) => !(x > 0.28 && x < 0.72 && y > -0.02 && y < 0.24),
  );
  return (
    <>
      <path
        d={slope("-.2Q-.4-.46 0-.34T.823-.2")}
        fill="#356f49"
        stroke="none"
      />
      <path
        d={slope(".12Q-.3-.1 .1 .04T.823 .05")}
        fill="#2d6341"
        stroke="none"
      />
      {v ? (
        <path
          d="M.03-.62Q.2-.42.06-.24T.2.08"
          fill="none"
          stroke="#7cc4d6"
          strokeWidth=".07"
        />
      ) : (
        <ellipse
          cx=".5"
          cy=".12"
          rx=".25"
          ry=".12"
          fill="#8a9a53"
          stroke="none"
        />
      )}
      {list.map((ps, i) =>
        i % 3 === 1 ? (
          <Crowns key={i} ps={ps} dark="#2f7a3f" lit="#62a955" />
        ) : (
          <Pines key={i} ps={ps} dark="#1d4f38" lit="#3b8557" />
        ),
      )}
      {!v && <Logs x={0.54} y={0.18} />}
    </>
  );
};
// ---------- garam ----------
const Garam = ({ v }: { v: number }) => {
  const heap = (x: number, y: number, s: number) =>
      poly(
        x - 0.12 * s,
        y,
        x - 0.02 * s,
        y - 0.17 * s,
        x + 0.03 * s,
        y - 0.17 * s,
        x + 0.12 * s,
        y,
      ),
    side = (x: number, y: number, s: number) =>
      poly(x + 0.005, y, x + 0.03 * s, y - 0.17 * s, x + 0.12 * s, y);
  const heaps: P[] = v
    ? [
        [-0.42, -0.36, 0.9],
        [0.1, -0.5, 0.8],
        [0.44, -0.12, 1.1],
        [-0.6, 0.2, 1.15],
        [0.62, 0.36, 1],
      ]
    : [
        [-0.14, -0.52, 0.8],
        [0.38, -0.34, 1],
        [-0.5, -0.1, 1.15],
        [0.62, 0.14, 1.1],
        [-0.6, 0.4, 1],
      ];
  return (
    <>
      {/* Petak air yang makin besar ke depan, dibatasi pematang */}
      <path
        d="M-.35-.68L0-.86.33-.69.27-.6H-.3zM-.72-.47L-.42-.64-.36-.56H-.02V-.36H-.74zM.04-.56H.36L.44-.64.73-.47.75-.36H.04zM-.77-.3H-.34L-.4-.04H-.77zM-.27-.3H.24L.28-.04H-.33zM.31-.3H.77V-.04H.36zM-.77.03H-.42L-.5.36H-.77zM.42.03H.77V.36H.5zM-.75.44H-.45L-.36.7zM.45.44H.75L.36.7z"
        fill="#a5d6e2"
        stroke="#e9dfc6"
        strokeWidth=".035"
      />
      <path
        d="M-.6-.42H-.2M.2-.42H.55M-.16-.13H.14M-.7-.02H-.55M.5-.02H.7M-.12-.72H.1M-.7.29H-.6M.6.52H.5"
        fill="none"
        stroke="#fff"
        strokeWidth=".03"
        strokeOpacity=".9"
      />
      {shade(heaps, 0.14)}
      <path d={all(heaps, heap)} fill="#fff" stroke="#7f9aa6" />
      <path d={all(heaps, side)} fill="#c5dbe4" stroke="none" />
      {v ? (
        <Hut x={-0.12} y={-0.12} s={0.9} roof="#5d86a3" />
      ) : (
        <g>
          <path d="M.02-.06L.02-.3" stroke="#6b4423" strokeWidth=".035" />
          <path
            d="M.02-.32L-.13-.42-.08-.27zM.02-.32L.12-.47.17-.33zM.02-.32L.14-.2-.0-.18z"
            fill="#f7f0dc"
            stroke="#6b4423"
          />
        </g>
      )}
    </>
  );
};
// ---------- padi ----------
const Padi = ({ v }: { v: number }) => {
  // Sawah bertingkat: tiap teras satu pita melengkung, dengan pematang terang dan bayangan di bawahnya
  const steps = [-0.62, -0.42, -0.22, 0, 0.23, 0.47],
    w = (y: number) => Math.min(0.823, (0.95 - Math.abs(y)) / 0.577);
  const tint = [
    "#a9c24a",
    "#d9cf55",
    "#8fb544",
    "#e6d062",
    "#b4c84f",
    "#dcc953",
  ];
  const palms: P[] = v ? [[-0.55, -0.12, 1]] : [[0.56, -0.16, 1]];
  return (
    <>
      {steps.map((y, i) => {
        const a = f(w(y) - 0.005),
          dip = f((i % 2 ? -0.11 : 0.09) * (v ? -1 : 1));
        return (
          <g key={y}>
            <path
              d={`M${-a} ${y}Q${f(-a / 2)} ${f(y - dip)} 0 ${y}T${a} ${y}${y < 0.475 ? "L.823 .475" : ""}L0 .95L-.823 .475z`}
              fill={tint[(i + v * 2) % 6]}
              stroke="none"
            />
            <path
              d={`M${-a} ${y}Q${f(-a / 2)} ${f(y - dip)} 0 ${y}T${a} ${y}`}
              fill="none"
              stroke="#5f7f2c"
              strokeWidth=".045"
            />
            <path
              d={`M${f(-a + 0.02)} ${f(y - 0.028)}Q${f(-a / 2)} ${f(y - dip - 0.028)} 0 ${f(y - 0.028)}T${f(a - 0.02)} ${f(y - 0.028)}`}
              fill="none"
              stroke="#f3efa6"
              strokeWidth=".018"
            />
          </g>
        );
      })}
      <path
        d={rows(11 + v, -0.48, 0.74, 0.108, 0.16, 0.05, 0.08)
          .flat()
          .map(
            ([x, y]) =>
              `M${x} ${y}V${f(y - 0.07)}M${x} ${y}L${f(x - 0.035)} ${f(y - 0.055)}M${x} ${y}L${f(x + 0.035)} ${f(y - 0.055)}`,
          )
          .join("")}
        fill="none"
        stroke="#6d8a2b"
        strokeWidth=".016"
      />
      <path
        d={rows(29 + v, -0.4, 0.74, 0.21, 0.24, 0.05, 0.08)
          .flat()
          .map(([x, y]) => dot(x, y - 0.075, 0.018, 0.03))
          .join("")}
        fill="#f6bf2f"
        stroke="none"
      />
      <Hut x={v ? 0.42 : -0.4} y={-0.24} s={1.05} roof="#a8703a" />
      {palms.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path
            d="M0 0Q.05-.12.01-.27"
            fill="none"
            stroke="#7a4d26"
            strokeWidth=".035"
          />
          <path
            d="M.01-.27Q-.1-.37-.2-.25-.1-.31.01-.27-.05-.42-.16-.4-.04-.38.01-.27.06-.42.17-.38.07-.36.01-.27.13-.35.21-.22.11-.3.01-.27z"
            fill="#3f8a44"
          />
        </g>
      ))}
    </>
  );
};
// ---------- cengkih dan pala ----------
const Cengkih = ({ v }: { v: number }) => (
  <>
    <path
      d={slope("-.24Q-.3-.5 .1-.36T.823-.26")}
      fill="#b24d36"
      stroke="none"
    />
    <path d={slope(".1Q-.4-.08 0 .04T.823 .02")} fill="#a0422e" stroke="none" />
    <path
      d="M-.6-.3Q-.2-.46.3-.32M-.75-.06Q-.3-.22.72-.08M-.77.2Q-.6.14-.45.14M.45.16Q.6.12.77.16M-.6.52L-.45.46M.45.48L.6.5"
      fill="none"
      stroke="#d98363"
      strokeWidth=".03"
    />
    {rows(
      7 + v * 3,
      -0.46,
      0.8,
      0.24,
      0.27,
      0.1,
      0.36,
      v
        ? (x, y) => !(x > 0.22 && y > -0.2 && y < 0.2)
        : (x, y) => !(x < -0.2 && y > -0.2 && y < 0.2),
    ).map((ps, i) => (
      <Crowns
        key={i}
        ps={ps}
        dark="#3d6f38"
        lit="#6f9f4a"
        fruit="#ff5a48"
        tall={1.35}
      />
    ))}
    {/* Tikar jemuran bunga cengkih */}
    <g transform={`translate(${v ? 0.5 : -0.5} .02)`}>
      <path d="M-.2.1L-.13-.09H.19L.13.1z" fill="#ead9a8" />
      <path
        d={rows(5, -0.05, 0.08, 0.05, 0.07, 0, 0)
          .flat()
          .filter(([x]) => Math.abs(x) < 0.12)
          .map(([x, y]) => dot(x, y, 0.018, 0.012))
          .join("")}
        fill="#7d2a1b"
        stroke="none"
      />
    </g>
  </>
);
const Pala = ({ v }: { v: number }) => (
  <>
    <path
      d={slope("-.3Q-.5-.44-.1-.34T.823-.34")}
      fill="#dc9434"
      stroke="none"
    />
    <path
      d={slope(".06Q-.2-.06 .2 .04T.823-.02")}
      fill="#cc8329"
      stroke="none"
    />
    <path
      d={v ? "M-.1-.7Q.2-.45-.05-.2T.05.06" : "M.1-.7Q-.2-.45.05-.2T-.05.06"}
      fill="none"
      stroke="#f4cf8b"
      strokeWidth=".09"
    />
    {rows(
      13 + v * 7,
      -0.42,
      0.84,
      0.21,
      0.3,
      0.12,
      0.3,
      (x, y) =>
        !(Math.abs(x) < 0.17 && y < 0.1) &&
        !(v
          ? x < -0.3 && y > -0.02 && y < 0.2
          : x > 0.3 && y > -0.02 && y < 0.2),
    ).map((ps, i) => (
      <Crowns
        key={i}
        ps={ps.map(([x, y, s]) => [x, y, s * 1.15])}
        dark="#6f7f2b"
        lit="#a4ad45"
        fruit="#ffd95c"
      />
    ))}
    {/* Keranjang pala */}
    <g transform={`translate(${v ? -0.54 : 0.54} .14)`}>
      <path
        d={
          dot(-0.06, -0.12, 0.05) + dot(0.05, -0.13, 0.05) + dot(0, -0.16, 0.05)
        }
        fill="#ffe08a"
      />
      <path d="M-.13-.11H.13L.09.03H-.09z" fill="#8a5427" />
      <path d="M-.11-.06H.11M-.1-.015H.1" stroke="#c98a4b" strokeWidth=".02" />
    </g>
  </>
);
// ---------- domba ----------
const Domba = ({ v }: { v: number }) => {
  const flock: P[] = v
    ? [
        [-0.36, -0.36, 0.85],
        [0.1, -0.44, 0.8],
        [0.46, -0.14, 1.05],
        [-0.05, -0.08, 1.05],
        [-0.6, 0.14, 1.15],
        [0.6, 0.38, 1.15],
      ]
    : [
        [0.2, -0.46, 0.8],
        [-0.2, -0.3, 0.95],
        [0.5, -0.22, 0.95],
        [-0.52, 0.02, 1.1],
        [0.14, -0.06, 1.05],
        [-0.58, 0.42, 1.15],
        [0.6, 0.3, 1.15],
      ];
  return (
    <>
      <path
        d={slope("-.32Q-.5-.6-.1-.42T.823-.38")}
        fill="#7fc06d"
        stroke="none"
      />
      <path
        d={slope("-.02Q-.2-.26 .2-.04T.823-.08")}
        fill="#6fb35f"
        stroke="none"
      />
      <path
        d={slope(".34Q-.4 .16 0 .3T.823 .22")}
        fill="#63a654"
        stroke="none"
      />
      <path
        d={v ? "M-.7-.3L-.42-.52-.1-.62 .2-.6" : "M.7-.3L.42-.52 .1-.62-.2-.6"}
        fill="none"
        stroke="#8a5a30"
        strokeWidth=".022"
      />
      <path
        d={(v
          ? [
              [-0.7, -0.3],
              [-0.56, -0.41],
              [-0.42, -0.52],
              [-0.26, -0.57],
              [-0.1, -0.62],
              [0.05, -0.61],
              [0.2, -0.6],
            ]
          : [
              [0.7, -0.3],
              [0.56, -0.41],
              [0.42, -0.52],
              [0.26, -0.57],
              [0.1, -0.62],
              [-0.05, -0.61],
              [-0.2, -0.6],
            ]
        )
          .map(([x, y]) => `M${x} ${f(y - 0.05)}V${f(y + 0.05)}`)
          .join("")}
        fill="none"
        stroke="#8a5a30"
        strokeWidth=".032"
      />
      <path
        d={rows(23 + v, -0.5, 0.82, 0.2, 0.3, 0.04, 0.07)
          .flat()
          .map(
            ([x, y]) =>
              `M${x} ${y}V${f(y - 0.06)}M${x} ${y}L${f(x - 0.035)} ${f(y - 0.045)}M${x} ${y}L${f(x + 0.035)} ${f(y - 0.045)}`,
          )
          .join("")}
        fill="none"
        stroke="#3f8038"
        strokeWidth=".018"
      />
      <path
        d={rows(37 + v, -0.4, 0.8, 0.27, 0.4, 0.04, 0.04)
          .flat()
          .map(([x, y]) => dot(x, y, 0.017))
          .join("")}
        fill="#ffe07a"
        stroke="none"
      />
      <Crowns
        ps={[[v ? 0.52 : -0.55, -0.32, 1.15]]}
        dark="#3a7d3f"
        lit="#63aa55"
      />
      {shade(flock, 0.15)}
      <path
        d={all(
          flock,
          (x, y, s) =>
            `M${f(x - 0.06 * s)} ${f(y - 0.05)}V${y}M${f(x + 0.06 * s)} ${f(y - 0.05)}V${y}`,
        )}
        fill="none"
        stroke="#3b332c"
        strokeWidth=".026"
      />
      <path
        d={all(
          flock,
          (x, y, s) =>
            dot(x - 0.06 * s, y - 0.09 * s, 0.065 * s) +
            dot(x + 0.055 * s, y - 0.09 * s, 0.065 * s) +
            dot(x, y - 0.12 * s, 0.075 * s),
        )}
        fill="#fff"
      />
      <path
        d={all(flock, (x, y, s) => dot(x, y - 0.09 * s, 0.085 * s, 0.055 * s))}
        fill="#fff"
        stroke="none"
      />
      <path
        d={all(flock, (x, y, s) =>
          dot(
            x + (x > 0 ? -0.125 : 0.125) * s,
            y - 0.095 * s,
            0.04 * s,
            0.05 * s,
          ),
        )}
        fill="#4a3a34"
      />
    </>
  );
};
// ---------- tambang ----------
const Tambang = ({
  v,
  rock,
  dark,
  lump,
  snow,
}: {
  v: number;
  rock: string;
  dark: string;
  lump: string;
  snow: string;
}) => {
  const nuggets: P[] = v
    ? [
        [0.62, 0.42, 1],
        [0.5, 0.54, 0.9],
        [-0.6, 0.5, 1],
        [0.12, -0.36, 0.7],
        [-0.2, -0.1, 0.8],
        [0.32, -0.12, 0.8],
      ]
    : [
        [-0.62, 0.44, 1],
        [-0.5, 0.56, 0.9],
        [0.6, 0.5, 1],
        [-0.1, -0.4, 0.7],
        [0.18, -0.1, 0.8],
        [-0.34, -0.12, 0.8],
      ];
  return (
    <>
      <path
        d="M-.79 .1L-.79-.34-.56-.56-.42-.44-.12-.84 .1-.62 .2-.7 .5-.4 .62-.48 .79-.32V.1z"
        fill={rock}
      />
      <path
        d="M-.12-.84L.1-.62 .02-.3 .16-.06 .1.1H-.16L-.2-.2-.06-.46zM.2-.7L.5-.4 .4-.16 .5 .1H.3L.24-.3zM-.56-.56L-.42-.44-.5-.2-.42 .1H-.6L-.64-.26z"
        fill={dark}
        stroke="none"
      />
      <path
        d="M-.12-.84L.1-.62 .02-.56-.06-.64-.14-.54-.24-.66zM.2-.7L.34-.56 .26-.52 .2-.6 .14-.65zM-.56-.56L-.47-.48-.56-.44-.68-.45z"
        fill={snow}
        stroke="none"
      />
      <path
        d={slope("-.02Q-.4-.14 0 .02T.823-.02")}
        fill={dark}
        stroke="none"
        fillOpacity=".55"
      />
      {/* Mulut terowongan, rel, dan lorinya */}
      <g transform={v ? "translate(-.52 .2)" : "translate(.52 .2)"}>
        <path d="M-.18.04V-.14Q-.17-.32 0-.32T.18-.14V.04z" fill="#17141b" />
        <path
          d="M-.18.05V-.16M.18.05V-.16M-.21-.18L0-.33 .21-.18"
          fill="none"
          stroke="#c08a4c"
          strokeWidth=".055"
        />
        <path
          d="M-.07.05L-.13.28M.07.05L.13.28M-.12.13H.12M-.14.22H.14"
          fill="none"
          stroke="#d8c7a5"
          strokeWidth=".028"
        />
        <path d="M-.1-.05H.1L.07.07H-.07z" fill="#8a4f2a" />
        <path
          d={
            dot(-0.045, -0.065, 0.04) +
            dot(0.045, -0.065, 0.04) +
            dot(0, -0.095, 0.04)
          }
          fill={lump}
        />
      </g>
      {shade(nuggets, 0.08)}
      <path
        d={all(nuggets, (x, y, s) =>
          poly(
            x - 0.075 * s,
            y,
            x - 0.06 * s,
            y - 0.07 * s,
            x,
            y - 0.11 * s,
            x + 0.065 * s,
            y - 0.06 * s,
            x + 0.075 * s,
            y,
          ),
        )}
        fill={lump}
      />
      <path
        d={all(nuggets, (x, y, s) =>
          poly(
            x - 0.05 * s,
            y - 0.06 * s,
            x,
            y - 0.1 * s,
            x + 0.01 * s,
            y - 0.05 * s,
          ),
        )}
        fill="#fff"
        fillOpacity=".7"
        stroke="none"
      />
    </>
  );
};
const METAL = [
  { rock: "#76727f", dark: "#5b5763", lump: "#c9d3dc", snow: "#e9edf2" },
  { rock: "#94694f", dark: "#6f4a38", lump: "#ee9550", snow: "#e8c3a4" },
  { rock: "#8a9bac", dark: "#667787", lump: "#f4faff", snow: "#ffffff" },
  { rock: "#8b7038", dark: "#665026", lump: "#ffd23a", snow: "#f6e6a8" },
];
/** Tiap barang punya dua pemandangan, dan masing-masing bisa dicerminkan */
const SCENES: ReactNode[][] = [Kayu, Garam, Padi, Cengkih, Pala, Batu, Domba]
  .map((S) => [<S key={0} v={0} />, <S key={1} v={1} />])
  .concat(
    METAL.map((m) => [
      <Tambang key={0} v={0} {...m} />,
      <Tambang key={1} v={1} {...m} />,
    ]),
  );
/** `id` = nomor petaknya; petak yang bersebelahan jadi tidak kembar */
export const Scene = ({ good, id = 0 }: { good: number; id?: number }) => {
  const k = (id * 7 + (id >> 2)) % 4;
  return (
    <g className="rp-scene" transform={k > 1 ? "scale(-1 1)" : undefined}>
      {(khasOf(good)?.scene ?? SCENES[rupa(good)])[k % 2]}
    </g>
  );
};
