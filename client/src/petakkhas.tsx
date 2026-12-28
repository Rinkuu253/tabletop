// Gambar barang khas tiap peta Jagat Rempah: warna tanah, ikon, dan dua pemandangan. Namanya di rasa.ts.
// Satuan pemandangannya sama dengan petakart.tsx: sisi segi enam = 1, tempat angka dadu dibiarkan kosong.
import type { ReactNode } from "react";
import { GOODS, WARE } from "../../server/src/rempah-map";
import { JADI } from "./jadikhas";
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
  type Quarry,
} from "./petakalat";
import { dasar, KHAS, KHAS_JADI, khas } from "./rasa";

type V = { v: number };
type Draw = (x: number, y: number, s: number) => string;
const flip = (v: number, n: number) => (v ? -n : n);
/** Dua lapis bukit di belakang tanaman */
const Hills = ({ a, b }: { a: string; b: string }) => (
  <>
    <path d={slope("-.24Q-.4-.5 0-.36T.823-.24")} fill={a} stroke="none" />
    <path d={slope(".1Q-.3-.1 .1 .04T.823 .03")} fill={b} stroke="none" />
  </>
);
/** Satu lapis gambar dari banyak benda sejenis */
const Fill = ({
  ps,
  d,
  fill,
  line = true,
}: {
  ps: P[];
  d: Draw;
  fill: string;
  line?: boolean;
}) => <path d={all(ps, d)} fill={fill} {...(line ? {} : { stroke: "none" })} />;
const Line = ({
  ps,
  d,
  stroke,
  w,
}: {
  ps: P[];
  d: Draw;
  stroke: string;
  w: number;
}) => <path d={all(ps, d)} fill="none" stroke={stroke} strokeWidth={w} />;

// ---------- kebun bergaris ----------
/** Bedengan melengkung dengan satu jenis tanaman di atasnya */
const Field = ({
  v,
  tint,
  bank,
  plants,
  hut,
  gap = [0.2, 0.19],
  tall = 0.16,
}: V & {
  tint: string[];
  bank: string;
  plants: (ps: P[]) => ReactNode;
  hut?: string;
  gap?: [number, number];
  tall?: number;
}) => {
  const steps = [-0.62, -0.4, -0.18, 0.05, 0.28, 0.51],
    w = (y: number) => Math.min(0.823, (0.95 - Math.abs(y)) / 0.577),
    hx = flip(v, 0.46);
  return (
    <>
      {steps.map((y, i) => {
        const a = f(w(y) - 0.005),
          dip = flip(v, 0.07),
          top = `M${-a} ${y}Q0 ${f(y - dip)} ${a} ${y}`;
        return (
          <g key={y}>
            <path
              d={`${top}${y < 0.475 ? "L.823 .475" : ""}L0 .95L-.823 .475z`}
              fill={tint[i % tint.length]}
              stroke="none"
            />
            <path d={top} fill="none" stroke={bank} strokeWidth=".03" />
          </g>
        );
      })}
      {rows(
        41 + v * 3,
        -0.44,
        0.86,
        gap[0],
        gap[1],
        0.05,
        tall,
        hut
          ? (x, y) => !(Math.abs(x - hx) < 0.24 && y > -0.36 && y < 0)
          : undefined,
      ).map((ps, i) => (
        <g key={i}>{plants(ps)}</g>
      ))}
      {hut && <Hut x={hx} y={-0.12} s={1.05} roof={hut} />}
    </>
  );
};
const sprout: Draw = (x, y, s) =>
  `M${x} ${y}V${f(y - 0.12 * s)}M${x} ${f(y - 0.02)}L${f(x - 0.05 * s)} ${f(y - 0.09 * s)}M${x} ${f(y - 0.02)}L${f(x + 0.05 * s)} ${f(y - 0.09 * s)}`;
const Gandum = ({ v }: V) => (
  <Field
    v={v}
    tint={["#e8c653", "#dcb23f"]}
    bank="#a97c22"
    hut="#7d8a99"
    gap={[0.15, 0.13]}
    plants={(ps) => (
      <>
        <Line
          ps={ps}
          d={(x, y, s) => `M${x} ${y}V${f(y - 0.12 * s)}`}
          stroke="#a97c22"
          w={0.018}
        />
        <Fill
          ps={ps}
          d={(x, y, s) => dot(x, y - 0.14 * s, 0.024, 0.05)}
          fill="#fbe08a"
        />
      </>
    )}
  />
);
const Jagung = ({ v }: V) => (
  <Field
    v={v}
    tint={["#d9c04a", "#c8ab3a"]}
    bank="#8f7a24"
    hut="#a4482f"
    gap={[0.24, 0.2]}
    tall={0.3}
    plants={(ps) => (
      <>
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${x} ${y}V${f(y - 0.28 * s)}M${x} ${f(y - 0.05)}Q${f(x - 0.09 * s)} ${f(y - 0.2 * s)} ${f(x - 0.1 * s)} ${f(y - 0.08 * s)}M${x} ${f(y - 0.1)}Q${f(x + 0.08 * s)} ${f(y - 0.26 * s)} ${f(x + 0.1 * s)} ${f(y - 0.13 * s)}`
          }
          stroke="#3c7a35"
          w={0.03}
        />
        <Fill
          ps={ps}
          d={(x, y, s) =>
            dot(x + 0.035 * s, y - 0.17 * s, 0.032 * s, 0.062 * s)
          }
          fill="#ffd735"
        />
      </>
    )}
  />
);
const Teh = ({ v }: V) => (
  <Field
    v={v}
    tint={["#8fcf68", "#79bd55"]}
    bank="#4c8a38"
    hut="#c96a4a"
    gap={[0.17, 0.2]}
    plants={(ps) => (
      <>
        <Fill
          ps={ps}
          d={(x, y, s) => dot(x, y - 0.05, 0.098 * s, 0.06 * s)}
          fill="#3f8b3b"
        />
        <Fill
          ps={ps}
          d={(x, y, s) => dot(x - 0.02, y - 0.075, 0.062 * s, 0.03 * s)}
          fill="#a4dd6f"
          line={false}
        />
      </>
    )}
  />
);
const Tebu = ({ v }: V) => (
  <Field
    v={v}
    tint={["#c3dc6c", "#aecb55"]}
    bank="#7d9a35"
    hut="#8a5a34"
    gap={[0.23, 0.15]}
    tall={0.34}
    plants={(ps) => (
      <>
        <Line
          ps={ps}
          d={(x, y, s) => `M${x} ${y}V${f(y - 0.26 * s)}`}
          stroke="#6d8f2a"
          w={0.05}
        />
        <Line
          ps={ps}
          d={(x, y, s) => `M${x} ${y}V${f(y - 0.25 * s)}`}
          stroke="#d8e07a"
          w={0.026}
        />
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${f(x - 0.07 * s)} ${f(y - 0.23 * s)}Q${f(x - 0.03)} ${f(y - 0.34 * s)} ${x} ${f(y - 0.24 * s)}Q${f(x + 0.03)} ${f(y - 0.36 * s)} ${f(x + 0.08 * s)} ${f(y - 0.25 * s)}`
          }
          stroke="#4c8a34"
          w={0.026}
        />
      </>
    )}
  />
);
const Safron = ({ v }: V) => (
  <Field
    v={v}
    tint={["#8c5cb4", "#7a4aa3"]}
    bank="#553079"
    hut="#c4603c"
    gap={[0.21, 0.22]}
    plants={(ps) => (
      <>
        <Line
          ps={ps}
          d={(x, y) => `M${x} ${y}V${f(y - 0.07)}`}
          stroke="#3f7a45"
          w={0.024}
        />
        <Fill
          ps={ps}
          d={(x, y, s) =>
            poly(
              x,
              y - 0.05 * s,
              x - 0.085 * s,
              y - 0.13 * s,
              x - 0.065 * s,
              y - 0.19 * s,
              x - 0.03 * s,
              y - 0.15 * s,
              x,
              y - 0.22 * s,
              x + 0.03 * s,
              y - 0.15 * s,
              x + 0.065 * s,
              y - 0.19 * s,
              x + 0.085 * s,
              y - 0.13 * s,
            )
          }
          fill="#ecd2ff"
        />
        <Line
          ps={ps}
          d={(x, y, s) => `M${x} ${f(y - 0.09 * s)}V${f(y - 0.17 * s)}`}
          stroke="#ff6a1f"
          w={0.026}
        />
      </>
    )}
  />
);
const Jahe = ({ v }: V) => (
  <Field
    v={v}
    tint={["#dcae78", "#cb9861"]}
    bank="#96683a"
    hut="#6d8f4a"
    gap={[0.21, 0.22]}
    plants={(ps) => (
      <>
        <Fill
          ps={ps}
          d={(x, y, s) =>
            dot(x - 0.05 * s, y - 0.01, 0.05 * s, 0.032) +
            dot(x + 0.045 * s, y - 0.005, 0.05 * s, 0.032) +
            dot(x, y - 0.035, 0.04 * s)
          }
          fill="#f6d9a2"
        />
        <Line
          ps={ps}
          d={(x, y, s) => sprout(x, f(y - 0.05), s * 1.1)}
          stroke="#4d8a3a"
          w={0.026}
        />
      </>
    )}
  />
);
const Cabai = ({ v }: V) => (
  <Field
    v={v}
    tint={["#d95a41", "#c74a34"]}
    bank="#8c2b1e"
    hut="#d8b26a"
    gap={[0.21, 0.23]}
    plants={(ps) => (
      <>
        <Fill
          ps={ps}
          d={(x, y, s) => dot(x, y - 0.09 * s, 0.09 * s, 0.075 * s)}
          fill="#3c7f3b"
        />
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${f(x - 0.05 * s)} ${f(y - 0.09 * s)}v.06M${f(x + 0.005)} ${f(y - 0.12 * s)}v.06M${f(x + 0.055 * s)} ${f(y - 0.08 * s)}v.06`
          }
          stroke="#ff3b2a"
          w={0.03}
        />
      </>
    )}
  />
);
/** Tanaman rambat di tiang: lada dan vanili */
const Vines = ({
  v,
  tint,
  bank,
  leaf,
  drop,
  hut,
  long = false,
}: V & {
  tint: string[];
  bank: string;
  leaf: string;
  drop: string;
  hut: string;
  long?: boolean;
}) => (
  <Field
    v={v}
    tint={tint}
    bank={bank}
    hut={hut}
    gap={[0.25, 0.23]}
    tall={0.32}
    plants={(ps) => (
      <>
        <Line
          ps={ps}
          d={(x, y, s) => `M${x} ${y}V${f(y - 0.31 * s)}`}
          stroke="#6b4423"
          w={0.03}
        />
        <Fill
          ps={ps}
          d={(x, y, s) =>
            dot(x - 0.03 * s, y - 0.09 * s, 0.05 * s) +
            dot(x + 0.03 * s, y - 0.16 * s, 0.05 * s) +
            dot(x - 0.02 * s, y - 0.24 * s, 0.048 * s)
          }
          fill={leaf}
        />
        {long ? (
          <>
            <Line
              ps={ps}
              d={(x, y, s) =>
                `M${f(x + 0.045 * s)} ${f(y - 0.12 * s)}v.09M${f(x - 0.05 * s)} ${f(y - 0.2 * s)}v.09`
              }
              stroke="#4a2c18"
              w={0.026}
            />
            <Fill
              ps={ps}
              d={(x, y, s) =>
                dot(x + 0.03 * s, y - 0.2 * s, 0.026) +
                dot(x - 0.035 * s, y - 0.1 * s, 0.024)
              }
              fill={drop}
            />
          </>
        ) : (
          <Fill
            ps={ps}
            d={(x, y, s) =>
              dot(x + 0.055 * s, y - 0.1 * s, 0.018) +
              dot(x + 0.06 * s, y - 0.065 * s, 0.018) +
              dot(x - 0.055 * s, y - 0.18 * s, 0.018) +
              dot(x - 0.06 * s, y - 0.145 * s, 0.018)
            }
            fill={drop}
          />
        )}
      </>
    )}
  />
);

// ---------- pohon ----------
const snow = (ps: P[]) => (
  <Fill
    ps={ps}
    d={(x, y, s) =>
      poly(
        x - 0.04 * s,
        y - 0.21 * s,
        x,
        y - 0.31 * s,
        x + 0.04 * s,
        y - 0.21 * s,
        x + 0.01 * s,
        y - 0.235 * s,
      ) +
      poly(
        x - 0.075 * s,
        y - 0.035 * s,
        x - 0.045 * s,
        y - 0.1 * s,
        x + 0.02 * s,
        y - 0.06 * s,
      )
    }
    fill="#fff"
    line={false}
  />
);
const Pinus = ({ v }: V) => (
  <>
    <Hills a="#6f9a94" b="#e6f0f4" />
    <path d={slope(".3Q-.4 .16 0 .28T.823 .2")} fill="#d2e2ea" stroke="none" />
    {rows(
      3 + v * 5,
      -0.5,
      0.86,
      0.18,
      0.23,
      0.11,
      0.3,
      (x, y) => !(Math.abs(x - flip(v, 0.5)) < 0.26 && y > -0.04 && y < 0.24),
    ).map((ps, i) => (
      <g key={i}>
        <Pines ps={ps} dark="#1f5450" lit="#3f8479" />
        {snow(ps)}
      </g>
    ))}
    <Logs x={flip(v, 0.52)} y={0.18} />
  </>
);
const Bambu = ({ v }: V) => (
  <>
    <Hills a="#82bd4c" b="#5f9c38" />
    {rows(
      5 + v * 5,
      -0.36,
      0.88,
      0.2,
      0.13,
      0.05,
      0.42,
      (x, y) => !(Math.abs(x - flip(v, 0.52)) < 0.2 && y > 0 && y < 0.2),
    ).map((ps, i) => (
      <g key={i}>
        <Line
          ps={ps}
          d={(x, y, s) => `M${x} ${y}L${f(x + 0.03 * s)} ${f(y - 0.38 * s)}`}
          stroke="#2c5a22"
          w={0.055}
        />
        <Line
          ps={ps}
          d={(x, y, s) => `M${x} ${y}L${f(x + 0.03 * s)} ${f(y - 0.37 * s)}`}
          stroke={i % 2 ? "#a8d65a" : "#c5e070"}
          w={0.034}
        />
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${f(x - 0.02)} ${f(y - 0.12 * s)}h.05M${f(x - 0.01)} ${f(y - 0.25 * s)}h.05`
          }
          stroke="#3f7a2a"
          w={0.014}
        />
        <Fill
          ps={ps}
          d={(x, y, s) =>
            poly(
              x + 0.03 * s,
              y - 0.36 * s,
              x - 0.08 * s,
              y - 0.33 * s,
              x - 0.02 * s,
              y - 0.39 * s,
            ) +
            poly(
              x + 0.03 * s,
              y - 0.34 * s,
              x + 0.12 * s,
              y - 0.29 * s,
              x + 0.08 * s,
              y - 0.38 * s,
            )
          }
          fill="#4f9a3a"
          line={false}
        />
      </g>
    ))}
    <g transform={`translate(${flip(v, 0.52)} .16)`}>
      <path d="M-.18 0H.16V-.05H-.18zM-.15-.05H.13V-.1H-.15z" fill="#c9d968" />
    </g>
  </>
);
/** Pohon payung di padang rumput kering */
const Akasia = ({ v }: V) => (
  <>
    <Hills a="#c2b456" b="#ab9f45" />
    <Line
      ps={rows(29 + v, -0.4, 0.84, 0.15, 0.2, 0.04, 0.05).flat()}
      d={(x, y, s) => sprout(x, y, s * 0.6)}
      stroke="#e4d583"
      w={0.018}
    />
    {rows(9 + v * 4, -0.3, 0.84, 0.29, 0.42, 0.16, 0.4).map((ps, i) => (
      <g key={i}>
        {shade(ps, 0.15)}
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${x} ${y}L${f(x + 0.01)} ${f(y - 0.14 * s)}L${f(x - 0.09 * s)} ${f(y - 0.27 * s)}M${f(x + 0.01)} ${f(y - 0.14 * s)}L${f(x + 0.09 * s)} ${f(y - 0.27 * s)}`
          }
          stroke="#5d3a1e"
          w={0.034}
        />
        <Fill
          ps={ps}
          d={(x, y, s) =>
            dot(x, y - 0.29 * s, 0.19 * s, 0.06 * s) +
            dot(x + 0.02 * s, y - 0.34 * s, 0.11 * s, 0.045 * s)
          }
          fill="#58802f"
        />
        <Fill
          ps={ps}
          d={(x, y, s) => dot(x - 0.03 * s, y - 0.32 * s, 0.12 * s, 0.03 * s)}
          fill="#94b34c"
          line={false}
        />
      </g>
    ))}
    <Logs x={flip(v, 0.6)} y={0.2} />
  </>
);
/** Hutan daun lebar: jati dan mahoni */
const Rimbun = ({
  v,
  a,
  b,
  dark,
  lit,
}: V & { a: string; b: string; dark: string; lit: string }) => (
  <>
    <Hills a={a} b={b} />
    {rows(
      21 + v * 5,
      -0.44,
      0.86,
      0.2,
      0.23,
      0.11,
      0.38,
      (x, y) => !(Math.abs(x - flip(v, 0.5)) < 0.27 && y > -0.04 && y < 0.24),
    ).map((ps, i) => (
      <Crowns key={i} ps={ps} dark={dark} lit={lit} tall={i % 2 ? 1.4 : 1.15} />
    ))}
    <Logs x={flip(v, 0.52)} y={0.18} />
  </>
);
const Keranjang = ({ x, y, fill }: { x: number; y: number; fill: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path
      d={dot(-0.06, -0.12, 0.05) + dot(0.05, -0.13, 0.05) + dot(0, -0.16, 0.05)}
      fill={fill}
    />
    <path d="M-.13-.11H.13L.09.03H-.09z" fill="#8a5427" />
    <path d="M-.11-.06H.11M-.1-.015H.1" stroke="#c98a4b" strokeWidth=".02" />
  </g>
);
/** Kebun buah dengan keranjang petiknya: kopi dan kakao */
const Kebun = ({
  v,
  a,
  b,
  dark,
  lit,
  fruit,
  pod = false,
}: V & {
  a: string;
  b: string;
  dark: string;
  lit: string;
  fruit: string;
  /** Buahnya menempel di batang */ pod?: boolean;
}) => (
  <>
    <Hills a={a} b={b} />
    {rows(
      13 + v * 7,
      -0.42,
      0.84,
      0.23,
      0.28,
      0.12,
      0.32,
      (x, y) => !(Math.abs(x - flip(v, 0.54)) < 0.22 && y > -0.06 && y < 0.2),
    ).map((ps, i) => (
      <g key={i}>
        <Crowns
          ps={ps}
          dark={dark}
          lit={lit}
          fruit={pod ? undefined : fruit}
          tall={pod ? 1.3 : 1}
        />
        {pod && (
          <Fill
            ps={ps}
            d={(x, y, s) =>
              dot(x - 0.05 * s, y - 0.07 * s, 0.032 * s, 0.055 * s) +
              dot(x + 0.05 * s, y - 0.09 * s, 0.032 * s, 0.055 * s)
            }
            fill={fruit}
          />
        )}
      </g>
    ))}
    <Keranjang x={flip(v, 0.54)} y={0.14} fill={fruit} />
  </>
);
const Kemenyan = ({ v }: V) => (
  <>
    <Hills a="#a9c4b8" b="#7fa294" />
    <Fill
      ps={rows(31 + v, -0.3, 0.8, 0.26, 0.36, 0.05, 0.05).flat()}
      d={(x, y, s) => dot(x, y, 0.05 * s, 0.024 * s)}
      fill="#d8cdb0"
      line={false}
    />
    {rows(
      6 + v * 4,
      -0.36,
      0.84,
      0.27,
      0.34,
      0.12,
      0.34,
      (x, y) => !(Math.abs(x - flip(v, 0.5)) < 0.22 && y > -0.12 && y < 0.24),
    ).map((ps, i) => (
      <g key={i}>
        {shade(ps, 0.12)}
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${x} ${y}Q${f(x - 0.07 * s)} ${f(y - 0.1 * s)} ${x} ${f(y - 0.17 * s)}M${f(x - 0.02 * s)} ${f(y - 0.13 * s)}L${f(x + 0.09 * s)} ${f(y - 0.22 * s)}`
          }
          stroke="#8a5f3c"
          w={0.05}
        />
        <Fill
          ps={ps}
          d={(x, y, s) =>
            dot(x - 0.04 * s, y - 0.23 * s, 0.085 * s, 0.055 * s) +
            dot(x + 0.085 * s, y - 0.25 * s, 0.07 * s, 0.05 * s)
          }
          fill="#4d7f62"
        />
        <Fill
          ps={ps}
          d={(x, y, s) => dot(x - 0.045 * s, y - 0.08 * s, 0.022)}
          fill="#ffe9ac"
        />
      </g>
    ))}
    {/* Pedupaan yang berasap */}
    <g transform={`translate(${flip(v, 0.5)} .16)`}>
      <path
        d="M-.02-.13Q-.1-.22 0-.29T.02-.42"
        fill="none"
        stroke="#fff"
        strokeWidth=".035"
        strokeOpacity=".85"
      />
      <path d="M-.12-.12H.12Q.1 0 0 0T-.12-.12z" fill="#c58a2e" />
      <path d="M-.06 .04H.06L.03 0H-.03z" fill="#8f5f1d" />
    </g>
  </>
);
const Ambar = ({ v }: V) => (
  <>
    <Hills a="#dd9440" b="#c97a28" />
    {rows(15 + v * 6, -0.46, 0.3, 0.2, 0.3, 0.11, 0.3).map((ps, i) => (
      <Pines key={i} ps={ps} dark="#6d5a23" lit="#a58a38" />
    ))}
    {rows(19 + v, 0.2, 0.84, 0.19, 0.24, 0.08, 0.12).map((ps, i) => (
      <g key={i}>
        {shade(ps, 0.1)}
        <Fill
          ps={ps}
          d={(x, y, s) =>
            poly(
              x - 0.09 * s,
              y,
              x - 0.08 * s,
              y - 0.1 * s,
              x,
              y - 0.17 * s,
              x + 0.08 * s,
              y - 0.09 * s,
              x + 0.08 * s,
              y,
            )
          }
          fill="#ffb52e"
        />
        <Fill
          ps={ps}
          d={(x, y, s) =>
            poly(
              x - 0.055 * s,
              y - 0.09 * s,
              x,
              y - 0.145 * s,
              x + 0.01,
              y - 0.05 * s,
            )
          }
          fill="#ffeeb0"
          line={false}
        />
      </g>
    ))}
  </>
);
/** Pohon palem: kurma di tepi air, sagu di rawa, pisang di kebun */
const palmTop: Draw = (x, y, s) =>
  [
    [-0.17, 0.05],
    [-0.13, -0.08],
    [0, -0.12],
    [0.13, -0.08],
    [0.17, 0.05],
  ]
    .map(
      ([dx, dy]) =>
        `M${x} ${f(y)}Q${f(x + dx * 0.55 * s)} ${f(y + (dy - 0.09) * s)} ${f(x + dx * s)} ${f(y + dy * s)}Q${f(x + dx * 0.45 * s)} ${f(y + (dy - 0.01) * s)} ${x} ${f(y)}z`,
    )
    .join("");
const Palem = ({
  v,
  a,
  b,
  leaf,
  fruit,
  water,
  tall = 0.24,
  fat = 0.036,
}: V & {
  a: string;
  b: string;
  leaf: string;
  fruit?: string;
  water?: string;
  tall?: number;
  fat?: number;
}) => (
  <>
    <Hills a={a} b={b} />
    {water && (
      <path
        d={`M${flip(v, 0.2)}-.3Q${flip(v, 0.75)}-.26 ${flip(v, 0.7)} 0T${flip(v, 0.15)}-.06Q${flip(v, -0.02)}-.2 ${flip(v, 0.2)}-.3zM${flip(v, -0.76)} .3Q${flip(v, -0.6)} .2 ${flip(v, -0.46)} .34T${flip(v, -0.6)} .56z`}
        fill={water}
        stroke="#fff"
        strokeOpacity=".55"
        strokeWidth=".025"
      />
    )}
    {rows(
      8 + v * 6,
      -0.3,
      0.88,
      0.23,
      0.28,
      0.13,
      tall + 0.14,
      water
        ? (x, y) =>
            !(Math.abs(x - flip(v, 0.42)) < 0.28 && y > -0.3 && y < 0.04)
        : undefined,
    ).map((ps, i) => (
      <g key={i}>
        {shade(ps, 0.1)}
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${x} ${y}Q${f(x + 0.03)} ${f(y - tall * 0.5 * s)} ${x} ${f(y - tall * s)}`
          }
          stroke="#7a4d26"
          w={fat}
        />
        <Fill
          ps={ps}
          d={(x, y, s) => palmTop(x, y - tall * s, s)}
          fill={leaf}
        />
        {fruit && (
          <Fill
            ps={ps}
            d={(x, y, s) =>
              dot(x - 0.035 * s, y - (tall - 0.035) * s, 0.026 * s, 0.045 * s) +
              dot(x + 0.035 * s, y - (tall - 0.03) * s, 0.026 * s, 0.045 * s)
            }
            fill={fruit}
          />
        )}
      </g>
    ))}
  </>
);

// ---------- batu, kristal, koral ----------
const GRANIT: Quarry = {
  sky: "#dbe4ea",
  top: "#8b8e99",
  topDark: "#6c6f7b",
  low: "#a3a6b1",
  lowDark: "#7f828e",
  line: "#5c5f6a",
  rock: "#7d808c",
  shine: "#f3f8fb",
  block: "#b6b9c4",
};
const MARMER: Quarry = {
  sky: "#cfd8e6",
  top: "#e9e6ec",
  topDark: "#c6c1cf",
  low: "#f6f4f7",
  lowDark: "#d6d1dc",
  line: "#a79fb5",
  rock: "#e2dee6",
  shine: "#ffffff",
  block: "#fbf6f0",
};
const KAPUR: Quarry = {
  sky: "#b9d9d6",
  top: "#f0ead6",
  topDark: "#d2c8aa",
  low: "#faf6e8",
  lowDark: "#ddd4b8",
  line: "#b3a783",
  rock: "#ece4cc",
  shine: "#ffffff",
  block: "#fffbee",
};
const Kristal = ({ v }: V) => (
  <>
    <Hills a="#9a8ce0" b="#8072cc" />
    <path d={slope(".34Q-.4 .2 0 .32T.823 .24")} fill="#6a5db6" stroke="none" />
    {rows(25 + v * 4, -0.36, 0.86, 0.23, 0.27, 0.1, 0.36).map((ps, i) => (
      <g key={i}>
        {shade(ps, 0.12)}
        <Fill
          ps={ps}
          d={(x, y, s) =>
            poly(
              x - 0.12 * s,
              y,
              x - 0.15 * s,
              y - 0.13 * s,
              x - 0.1 * s,
              y - 0.19 * s,
              x - 0.04 * s,
              y,
            ) +
            poly(
              x + 0.04 * s,
              y,
              x + 0.1 * s,
              y - 0.17 * s,
              x + 0.15 * s,
              y - 0.11 * s,
              x + 0.12 * s,
              y,
            ) +
            poly(
              x - 0.055 * s,
              y,
              x - 0.055 * s,
              y - 0.25 * s,
              x,
              y - 0.34 * s,
              x + 0.055 * s,
              y - 0.25 * s,
              x + 0.055 * s,
              y,
            )
          }
          fill={i % 2 ? "#a9f0ff" : "#d9c9ff"}
        />
        <Fill
          ps={ps}
          d={(x, y, s) =>
            poly(
              x - 0.055 * s,
              y - 0.25 * s,
              x,
              y - 0.34 * s,
              x,
              y - 0.02,
              x - 0.04 * s,
              y - 0.02,
            )
          }
          fill="#fff"
          line={false}
        />
      </g>
    ))}
  </>
);
const Koral = ({ v }: V) => (
  <>
    <path d={slope("-.3Q-.5-.5-.1-.4T.823-.32")} fill="#79cdd0" stroke="none" />
    <path d={slope("0Q-.3-.18 .1-.04T.823-.04")} fill="#5bb9c2" stroke="none" />
    <path d={slope(".4Q-.4 .28 0 .38T.823 .3")} fill="#f3dcb0" stroke="none" />
    <path
      d="M-.6-.3Q-.5-.36-.4-.3T-.2-.3M.2-.48Q.3-.54.4-.48M-.2-.06Q-.1-.12 0-.06"
      fill="none"
      stroke="#fff"
      strokeWidth=".025"
      strokeOpacity=".8"
    />
    {rows(33 + v * 5, -0.34, 0.86, 0.23, 0.27, 0.11, 0.26).map((ps, i) =>
      i % 2 ? (
        <g key={i}>
          {shade(ps, 0.11)}
          <Fill
            ps={ps}
            d={(x, y, s) => dot(x, y - 0.07 * s, 0.12 * s, 0.085 * s)}
            fill="#ffb067"
          />
          <Line
            ps={ps}
            d={(x, y, s) =>
              `M${f(x - 0.07 * s)} ${f(y - 0.07 * s)}q.03-.04.06 0t.06 0`
            }
            stroke="#d2703a"
            w={0.02}
          />
        </g>
      ) : (
        <g key={i}>
          {shade(ps, 0.09)}
          {[
            ["#8f2c40", 0.062],
            ["#ff6f7d", 0.04],
          ].map(([c, w]) => (
            <Line
              key={c}
              ps={ps}
              d={(x, y, s) =>
                `M${x} ${y}V${f(y - 0.24 * s)}M${x} ${f(y - 0.07 * s)}Q${f(x - 0.1 * s)} ${f(y - 0.08 * s)} ${f(x - 0.1 * s)} ${f(y - 0.2 * s)}M${x} ${f(y - 0.1 * s)}Q${f(x + 0.1 * s)} ${f(y - 0.1 * s)} ${f(x + 0.1 * s)} ${f(y - 0.22 * s)}`
              }
              stroke={c as string}
              w={w as number}
            />
          ))}
        </g>
      ),
    )}
  </>
);
/** Pembakaran bata: tungku berasap dan tumpukan bata */
const Bata = ({ v }: V) => (
  <>
    <Hills a="#d27a50" b="#b9593a" />
    <g transform={`translate(${flip(v, -0.22)} -.12)`}>
      <path
        d="M.15-.34Q.24-.46.14-.54T.2-.7"
        fill="none"
        stroke="#f3e5d6"
        strokeWidth=".05"
        strokeOpacity=".75"
      />
      <path d="M-.26 .04V-.12Q-.24-.36 0-.36T.26-.12V.04z" fill="#a34727" />
      <path d="M.1-.3V-.44H.2V-.24z" fill="#8a3a20" />
      <path d="M-.1 .04V-.08Q-.08-.18 0-.18T.1-.08V.04z" fill="#2c1510" />
      <path
        d="M-.06 .04Q-.07-.06 0-.11 .07-.06 .06 .04z"
        fill="#ffb52e"
        stroke="none"
      />
      <path
        d="M-.22-.16H-.1M.1-.2H.21M-.12-.27H.04M-.25-.05H-.13M.13-.07H.25"
        fill="none"
        stroke="#e08a62"
        strokeWidth=".02"
      />
    </g>
    {rows(
      39 + v,
      -0.2,
      0.84,
      0.21,
      0.27,
      0.11,
      0.16,
      (x, y) => !(Math.abs(x - flip(v, -0.22)) < 0.4 && y < 0.06),
    ).map((ps, i) => (
      <g key={i}>
        {shade(ps, 0.13)}
        <Fill
          ps={ps}
          d={(x, y, s) =>
            `M${f(x - 0.11 * s)} ${y}h${f(0.22 * s)}v${f(-0.055 * s)}h${f(-0.22 * s)}zM${f(x - 0.11 * s)} ${f(y - 0.055 * s)}h${f(0.22 * s)}v${f(-0.055 * s)}h${f(-0.22 * s)}zM${f(x - 0.07 * s)} ${f(y - 0.11 * s)}h${f(0.14 * s)}v${f(-0.05 * s)}h${f(-0.14 * s)}z`
          }
          fill="#d9663c"
        />
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${x} ${y}v${f(-0.055 * s)}M${f(x - 0.05 * s)} ${f(y - 0.055 * s)}v${f(-0.055 * s)}M${f(x + 0.05 * s)} ${f(y - 0.055 * s)}v${f(-0.055 * s)}`
          }
          stroke="#7a2c16"
          w={0.014}
        />
      </g>
    ))}
  </>
);

// ---------- genteng (Jalur Rempah) ----------
/** Atap genteng: baris-baris setengah lingkaran */
const ROOF =
  "M-.3-.14L0-.4.3-.14zM-.2-.14a.05.05 0 0 0 .1 0 .05.05 0 0 0 .1 0 .05.05 0 0 0 .1 0 .05.05 0 0 0 .1 0M-.14-.21a.047.047 0 0 0 .093 0 .047.047 0 0 0 .093 0 .047.047 0 0 0 .093 0M-.09-.28a.045.045 0 0 0 .09 0 .045.045 0 0 0 .09 0";
const Genteng = ({ v }: V) => (
  <>
    <Hills a="#c9a35c" b="#b38a48" />
    <g transform={`translate(${flip(v, -0.16)} -.1)`}>
      <path d="M-.24 .12V-.14H.24V.12z" fill="#f0dfc0" />
      <path d="M-.07 .12V-.04H.07V.12z" fill="#6b3a22" />
      <path d={ROOF} fill="#c4492b" />
    </g>
    {/* Deretan genteng yang sedang dijemur */}
    {rows(
      43 + v,
      -0.2,
      0.84,
      0.2,
      0.27,
      0.11,
      0.1,
      (x, y) => !(Math.abs(x - flip(v, -0.16)) < 0.4 && y < 0.16),
    ).map((ps, i) => (
      <g key={i}>
        {shade(ps, 0.12)}
        <Fill
          ps={ps}
          d={(x, y, s) =>
            `M${f(x - 0.11 * s)} ${y}l${f(0.03 * s)} ${f(-0.09 * s)}h${f(0.16 * s)}l${f(0.03 * s)} ${f(0.09 * s)}z`
          }
          fill="#c4492b"
        />
        <Line
          ps={ps}
          d={(x, y, s) =>
            `M${f(x - 0.03 * s)} ${y}v${f(-0.09 * s)}M${f(x + 0.04 * s)} ${y}v${f(-0.09 * s)}`
          }
          stroke="#f2a282"
          w={0.016}
        />
      </g>
    ))}
  </>
);

// ---------- hewan ----------
const HERDS: [P[], P[]] = [
  [
    [0.2, -0.44, 0.8],
    [-0.24, -0.28, 0.95],
    [0.48, -0.18, 0.95],
    [-0.54, 0.02, 1.05],
    [0.1, -0.04, 1],
    [-0.58, 0.42, 1.1],
    [0.6, 0.32, 1.1],
  ],
  [
    [-0.34, -0.36, 0.85],
    [0.1, -0.42, 0.8],
    [0.44, -0.14, 1],
    [-0.08, -0.06, 1],
    [-0.58, 0.14, 1.1],
    [0.6, 0.38, 1.1],
  ],
];
/** Padang dengan sekawanan hewan yang menghadap ke tengah; `body` digambar menghadap kanan, kakinya di 0 */
const Herd = ({
  v,
  a,
  b,
  c,
  tuft,
  body,
  size = 1,
  w = 0.14,
  extra,
}: V & {
  a: string;
  b: string;
  c: string;
  tuft: string;
  body: ReactNode;
  size?: number;
  w?: number;
  extra?: ReactNode;
}) => (
  <>
    <path d={slope("-.32Q-.5-.6-.1-.42T.823-.38")} fill={a} stroke="none" />
    <path d={slope("-.02Q-.2-.26 .2-.04T.823-.08")} fill={b} stroke="none" />
    <path d={slope(".34Q-.4 .16 0 .3T.823 .22")} fill={c} stroke="none" />
    <Line
      ps={rows(23 + v, -0.5, 0.82, 0.2, 0.3, 0.04, 0.07).flat()}
      d={(x, y, s) => sprout(x, y, s * 0.55)}
      stroke={tuft}
      w={0.018}
    />
    {extra}
    {shade(HERDS[v], w)}
    {HERDS[v].map(([x, y, s]) => (
      <g
        key={`${x}${y}`}
        transform={`translate(${x} ${y}) scale(${f((x > 0 ? -1 : 1) * s * size)} ${f(s * size)})`}
      >
        {body}
      </g>
    ))}
  </>
);
const legs = (color: string, h = 0.1) => (
  <path
    d={`M-.09-${h}V0M-.045-${h}V0M.05-${h}V0M.095-${h}V0`}
    fill="none"
    stroke={color}
    strokeWidth=".026"
  />
);
const RUSA = (
  <>
    {legs("#5a3a22", 0.12)}
    <path
      d="M-.14-.17Q-.13-.23-.04-.22L.08-.23 .13-.33 .2-.34 .23-.29 .16-.26 .13-.12Q0-.08-.12-.11z"
      fill="#b57b48"
    />
    <path d="M-.13-.12Q0-.09.1-.12L.08-.15H-.1z" fill="#f0dcc0" stroke="none" />
    <path
      d="M.14-.34L.1-.45M.12-.4L.05-.44M.17-.34L.2-.46M.185-.4L.26-.44"
      fill="none"
      stroke="#5a3a22"
      strokeWidth=".022"
    />
  </>
);
const UNTA = (
  <>
    {legs("#8a5a2c", 0.13)}
    <path
      d="M-.15-.13Q-.16-.22-.08-.23-.05-.34.02-.33 .08-.32 .08-.23 .15-.2 .16-.33L.17-.4 .26-.41 .28-.36 .22-.34Q.23-.14 .1-.11H-.12z"
      fill="#d79a4e"
    />
    <path d="M-.06-.24Q.01-.2 .07-.24L.06-.14H-.04z" fill="#c4442f" />
  </>
);
const AYAM = (
  <>
    <path
      d="M-.02-.05V0M.04-.05V0"
      fill="none"
      stroke="#e08a1f"
      strokeWidth=".02"
    />
    <path
      d="M-.15-.2Q-.2-.1-.08-.05 .06-.01 .09-.12L.1-.21Q.02-.24 0-.14-.08-.1-.15-.2z"
      fill="#fff7ea"
    />
    <path d="M-.15-.2Q-.2-.1-.08-.05L-.06-.1Q-.12-.12-.15-.2z" fill="#a4482f" />
    <path
      d="M.02-.24Q.04-.28.06-.245 .09-.28 .1-.22zM.06-.17v.035"
      fill="#e2402c"
      stroke="#e2402c"
      strokeWidth=".015"
    />
    <path d="M.1-.2L.15-.18 .1-.165z" fill="#f4a62a" />
  </>
);
const KERBAU = (
  <>
    {legs("#3a3b45", 0.09)}
    <path
      d="M-.17-.12Q-.17-.24-.05-.24L.1-.25Q.17-.24.16-.14L.12-.07H-.14z"
      fill="#5f6270"
    />
    <path d="M.12-.24L.24-.23 .25-.13 .19-.09 .12-.13z" fill="#70737f" />
    <path
      d="M.13-.23Q.05-.3.1-.36M.21-.23Q.31-.27.29-.35"
      fill="none"
      stroke="#e8dcc0"
      strokeWidth=".035"
    />
    <path
      d="M-.17-.18Q-.21-.12-.2-.05"
      fill="none"
      stroke="#3a3b45"
      strokeWidth=".02"
    />
  </>
);
const KAMBING = (
  <>
    {legs("#4a3a2c")}
    <path
      d="M-.15-.1Q-.16-.2-.06-.2L.07-.21Q.1-.29.17-.29L.24-.24 .22-.2 .16-.19 .12-.08H-.13z"
      fill="#f4ead8"
    />
    <path d="M-.15-.1Q-.16-.2-.06-.2L-.02-.2-.05-.08H-.13z" fill="#8a5a34" />
    <path
      d="M.14-.29Q.08-.36.03-.32M.18-.18V-.12M-.15-.17L-.2-.22"
      fill="none"
      stroke="#4a3a2c"
      strokeWidth=".025"
    />
  </>
);
const RUBAH = (
  <>
    <path d="M-.1-.04Q-.24-.02-.24-.14-.16-.15-.1-.09z" fill="#f3f7ff" />
    <path d="M-.12 0Q-.13-.14 0-.13 .1-.13 .1 0z" fill="#aeb9d6" />
    <path d="M.02-.12L.03-.24 .09-.19 .15-.24 .17-.12 .1-.05z" fill="#c3cce4" />
    <path d="M.06-.09L.1-.05 .15-.1z" fill="#fff" stroke="none" />
    <path d={dot(0.1, -0.055, 0.014)} fill="#2a1c12" />
  </>
);
const RACK = (x: number) => (
  <g transform={`translate(${x} .16)`}>
    <path
      d="M-.17 0V-.3M.17 0V-.3M-.2-.27H.2"
      fill="none"
      stroke="#6b4423"
      strokeWidth=".035"
    />
    <path d="M-.13-.26H-.02L-.03-.1-.075-.06-.12-.1z" fill="#eef2fb" />
    <path d="M.02-.26H.13L.12-.1 .075-.06 .03-.1z" fill="#8f9bbd" />
  </g>
);
const Kandang = (
  <g transform="translate(-.5 -.2)">
    <path d="M-.15 0V-.12L0-.22 .15-.12V0z" fill="#b5713a" />
    <path d="M-.04 0V-.09H.05V0z" fill="#3a2414" stroke="none" />
  </g>
);

// ---------- ikon, dalam kotak 24 x 24 ----------
const log = (wood: string, ring: string, bark = "#8a5427") => (
  <>
    <rect x="2" y="12" width="17" height="8" rx="4" fill={bark} />
    <circle cx="18" cy="16" r="4" fill={ring} />
    <circle cx="18" cy="16" r="1.600" fill="none" />
    <rect x="4" y="4" width="15" height="8" rx="4" fill={wood} />
    <circle cx="18" cy="8" r="4" fill={ring} />
    <circle cx="18" cy="8" r="1.600" fill="none" />
  </>
);
/** Hewan di papan dipakai lagi sebagai ikon: `k` pembesarnya */
const beast = (body: ReactNode, k: number, x = 11, y = 21.5) => (
  <g transform={`translate(${x} ${y}) scale(${k})`} strokeWidth=".02">
    {body}
  </g>
);
const leafy = <path d="M12 6Q15 1 21 3 19 8 12 6z" fill="#5fa04a" />;
const ICON: Record<string, ReactNode> = {
  Genteng: (
    <>
      <path d="M1.500 12.500L12 3l10.500 9.500z" fill="#c4492b" />
      <path d="M3 12.500h18l1 8.500H2z" fill="#d9663c" />
      <path
        d="M2.500 16.500a2.400 2 0 0 0 4.800 0 2.400 2 0 0 0 4.700 0 2.400 2 0 0 0 4.700 0 2.400 2 0 0 0 4.800 0M7.300 12.500v4M12 12.500v4M16.700 12.500v4M7.300 18.500V21M12 18.500V21M16.700 18.500V21M9 8.500h6"
        fill="none"
        stroke="#ffb491"
      />
    </>
  ),
  Pinus: (
    <>
      <path d="M10.500 18h3v4h-3z" fill="#8a5427" />
      <path
        d="M12 1.500L17 8h-2.500L19 13.500h-3L21 19H3l5-5.500H5L9.500 8H7z"
        fill="#2f7a6c"
      />
      <path
        d="M12 1.500L15 5.500 12.500 7 9 5.500zM8 13.500l4 1.500 4-1.500"
        fill="#fff"
      />
    </>
  ),
  Bulu: (
    <>
      <path
        d="M4 3l4 2 4-2.500L16 5l4-2-1 6 2.500 3L19 15l1 6-5-2-3 3.500L9 19l-5 2 1-6-2.500-3L5 9z"
        fill="#dfe6f5"
      />
      <path
        d="M9 9l1 2M14 9l1 2M12 13v2M8.500 14.500l1 1.500M15.500 14l-.5 2"
        fill="none"
        stroke="#7c88ab"
      />
    </>
  ),
  Gandum: (
    <>
      <path d="M12 22V6" fill="none" stroke="#a97c22" strokeWidth="2" />
      {[7, 11, 15].map((y) => (
        <g key={y}>
          <ellipse
            cx="8.800"
            cy={y}
            rx="3.400"
            ry="1.900"
            transform={`rotate(40 8.800 ${y})`}
            fill="#f6cf57"
          />
          <ellipse
            cx="15.200"
            cy={y}
            rx="3.400"
            ry="1.900"
            transform={`rotate(-40 15.200 ${y})`}
            fill="#f6cf57"
          />
        </g>
      ))}
      <ellipse cx="12" cy="4" rx="1.900" ry="3" fill="#f6cf57" />
    </>
  ),
  Kristal: (
    <>
      <path
        d="M5 21L2.500 13 6 9l3.500 4V21zM14.500 21v-7l4-4 3 4.500L19 21z"
        fill="#a9f0ff"
      />
      <path d="M7.500 21V8L12 2l4.500 6v13z" fill="#cdb8ff" />
      <path d="M12 2v19M7.500 8L12 10l4.500-2" fill="none" stroke="#fff" />
    </>
  ),
  Ambar: (
    <>
      <path
        d="M12 1.500C16 7.500 20 11 20 15.500a8 7 0 0 1-16 0C4 11 8 7.500 12 1.500z"
        fill="#ffab24"
      />
      <path
        d="M8 13q-1.500 3 1 5"
        fill="none"
        stroke="#fff3c4"
        strokeWidth="1.800"
      />
      <path
        d="M12.500 13.500l3 1.500M12.500 16.500l3-3M14 12.500v4.500"
        fill="none"
        stroke="#7a3f10"
        strokeWidth="1.100"
      />
    </>
  ),
  Granit: (
    <>
      <path d="M2 20l2-9 6-5 7 1 5 7-1 6z" fill="#8b8e99" />
      <path d="M4 11l6-5 7 1-5 5z" fill="#c4c8d2" />
      <path
        d="M7 15h.1M11 17h.1M15 14h.1M17.500 17h.1M9 13h.1M13 19h.1"
        stroke="#fff"
        strokeWidth="1.800"
      />
    </>
  ),
  Rusa: (
    <>
      <path
        d="M9 9C5 9 3 6 3.500 2M5 6L1.500 5.500M15 9c4 0 6-3 5.500-7M19 6l3.500-.5"
        fill="none"
        stroke="#7a4d26"
        strokeWidth="2"
      />
      <path d="M8 11l-5-1 3 4zM16 11l5-1-3 4z" fill="#b57b48" />
      <path
        d="M12 7.500c4 0 5 3 4.500 6L14.500 20q-2.500 3-5 0l-2-6.500c-.500-3 .5-6 4.500-6z"
        fill="#c98a52"
      />
      <path d="M10 18.500h4l-2 2.500z" fill="#2a1c12" />
      <path d="M9.500 13h.1M14.500 13h.1" strokeWidth="2" />
    </>
  ),
  Bambu: (
    <>
      <path d="M4 22V6l5-1.500V22z" fill="#8cc24a" />
      <path d="M11 22V3l5-1.500V22z" fill="#b4dc66" />
      <path d="M4 12h5M4 17h5M11 9h5M11 15.500h5" fill="none" />
      <path
        d="M16 9q3-4 6.500-3-1 4-6.500 3zM16 15q3-2 6 .5-3 2.500-6-.5z"
        fill="#5fa04a"
      />
    </>
  ),
  Sagu: (
    <>
      <path d="M3 12h18l-2.500 9.500h-13z" fill="#a4682f" />
      <path d="M3 12c1-5 5-8 9-8s8 3 9 8z" fill="#fbf3e2" />
      <path
        d="M8 8.500h.1M12 7h.1M15.500 9h.1M10.500 10h.1"
        strokeWidth="1.800"
        stroke="#cdb990"
      />
      <path d="M5 15.500h14" fill="none" stroke="#e0a868" />
    </>
  ),
  Vanili: (
    <>
      <path
        d="M9 11Q4 15 5 22M11 12q-2 5 0 10M13 11.500q2 5 2 10.500"
        fill="none"
        stroke="#2a1c12"
        strokeWidth="3.400"
      />
      <path
        d="M9 11Q4 15 5 22M11 12q-2 5 0 10M13 11.500q2 5 2 10.500"
        fill="none"
        stroke="#7a4a2a"
        strokeWidth="1.600"
      />
      <path
        d="M12 8L5 9.500 8 5 7 1l5 2.500L17 1l-1 4 4 4.500z"
        fill="#fff3c9"
      />
      <ellipse cx="12" cy="7" rx="2" ry="2" fill="#f4b62a" />
    </>
  ),
  Kakao: (
    <>
      <path d="M5 19C1 12 7 3 18 3c3 9-3 18-13 16z" fill="#c7622c" />
      <path
        d="M6 17Q8 8 17 4M8.500 18.500Q14 13 17.500 5"
        fill="none"
        stroke="#7a3416"
      />
      <ellipse
        cx="18.500"
        cy="18.500"
        rx="3"
        ry="4"
        fill="#6b3a1e"
        transform="rotate(30 18.500 18.500)"
      />
    </>
  ),
  Koral: (
    <>
      <path
        d="M12 22V6M12 17Q5 16 5 8M12 14q7-1 7-8M5 12L2.500 9M19 11l2.500-2M12 9L9 4M12 8l3-4"
        fill="none"
        stroke="#7a2234"
        strokeWidth="4.200"
      />
      <path
        d="M12 22V6M12 17Q5 16 5 8M12 14q7-1 7-8M5 12L2.500 9M19 11l2.500-2M12 9L9 4M12 8l3-4"
        fill="none"
        stroke="#ff7a84"
        strokeWidth="2.200"
      />
    </>
  ),
  Ayam: beast(AYAM, 78, 12.5, 22),
  Akasia: log("#c98f3c", "#f4d79a", "#a3682c"),
  Kurma: (
    <>
      <path
        d="M12 1.500V8M12 5L6 9M12 5l6 4"
        fill="none"
        stroke="#a97c22"
        strokeWidth="1.800"
      />
      <ellipse cx="6" cy="13" rx="3.200" ry="4.600" fill="#8a3f1c" />
      <ellipse cx="18" cy="13" rx="3.200" ry="4.600" fill="#8a3f1c" />
      <ellipse cx="12" cy="15.500" rx="3.600" ry="5.500" fill="#b5602a" />
      <path
        d="M11 13q-.8 2 0 4M5.200 11.500q-.6 1.500 0 3"
        fill="none"
        stroke="#f0b27a"
      />
    </>
  ),
  Kemenyan: (
    <>
      <path
        d="M11 9Q7 6 11 4T12 .8M15 9q-2.500-2 0-4"
        fill="none"
        stroke="#8fa39c"
        strokeWidth="1.800"
      />
      <path d="M7.500 11l2-2.500 2.500 1 2.500-1.500 2 3z" fill="#ffe3a0" />
      <path d="M3 11h18q-1 7-9 7t-9-7z" fill="#c58a2e" />
      <path d="M8 22h8l-2-4h-4z" fill="#8f5f1d" />
    </>
  ),
  Safron: (
    <>
      <path d="M12 22v-8" fill="none" stroke="#4d8a3a" strokeWidth="2.200" />
      <path
        d="M12 15C5 14 3 9 4 4l4.500 3L12 1.500 15.500 7 20 4c1 5-1 10-8 11z"
        fill="#b07ae0"
      />
      <path
        d="M12 14Q9 10 9.500 7M12 14V5.500M12 14q3-4 2.500-7"
        fill="none"
        stroke="#ff6a1f"
        strokeWidth="1.900"
      />
    </>
  ),
  Bata: (
    <>
      <path
        d="M2 14h9.500v7H2zM12.500 14H22v7h-9.500zM7 6h10v7H7z"
        fill="#cf5c35"
      />
      <path
        d="M9 8.500h4M4 16.500h3.500M14.500 16.500H18"
        fill="none"
        stroke="#ffb491"
      />
    </>
  ),
  Unta: beast(UNTA, 48, 10, 22),
  Jati: log("#b5803f", "#e8bd74", "#8f5a26"),
  Teh: (
    <>
      <path d="M12 22v-8" fill="none" stroke="#3f7a2c" strokeWidth="2.200" />
      <path
        d="M12 15C4 15 2 10 2.500 6 8 6 12 9 12 15zM12 15c8 0 10-5 9.500-9C16 6 12 9 12 15z"
        fill="#6fbf4a"
      />
      <path d="M12 12c-3-4-2-8 0-10.500C14 4 15 8 12 12z" fill="#a4dd6f" />
    </>
  ),
  Jagung: (
    <>
      <path
        d="M12 1.500c4 0 5 5 4.500 10L15 20H9L7.500 11.500C7 6.500 8 1.500 12 1.500z"
        fill="#ffd735"
      />
      <path
        d="M10 4v11M14 4v11M8 7h8M8 10.500h8M8 14h8"
        fill="none"
        stroke="#c98f12"
        strokeWidth=".9"
      />
      <path
        d="M12 22.500C5 21 4 15 4.500 9 9 12 12 16 12 22.500zM12 22.500c7-1.500 8-7.500 7.500-13.500C15 12 12 16 12 22.500z"
        fill="#5fa04a"
      />
    </>
  ),
  Kopi: (
    <>
      <ellipse
        cx="8.500"
        cy="10"
        rx="5.500"
        ry="7.500"
        transform="rotate(-20 8.500 10)"
        fill="#7a4526"
      />
      <path
        d="M6 3.500q4 3 2 6.500t3 7"
        fill="none"
        stroke="#2f170b"
        strokeWidth="1.700"
      />
      <ellipse
        cx="16.500"
        cy="15.500"
        rx="4.600"
        ry="6.400"
        transform="rotate(20 16.500 15.500)"
        fill="#9a5c34"
      />
      <path
        d="M18.500 10q-3.500 2.500-2 5.500t-2.500 5.500"
        fill="none"
        stroke="#2f170b"
        strokeWidth="1.700"
      />
    </>
  ),
  Lada: (
    <>
      {[
        [7, 9, "#4a4550"],
        [15.5, 8, "#35313b"],
        [11, 15, "#5a5462"],
        [18.5, 15.5, "#4a4550"],
        [5, 17.5, "#35313b"],
      ].map(([x, y, c]) => (
        <g key={`${x}${y}`}>
          <ellipse cx={x} cy={y} rx="4" ry="4" fill={c as string} />
          <path
            d={`M${+x - 1.5} ${+y - 1.5}q1.500 1 3 0`}
            fill="none"
            stroke="#a59db0"
          />
        </g>
      ))}
      {leafy}
    </>
  ),
  Marmer: (
    <>
      <path d="M3 8l5-4h13v12l-5 5H3z" fill="#f4f1f5" />
      <path d="M3 8h13v13M16 8l5-4" fill="none" />
      <path
        d="M5 18q3-1 3.500-4T13 10M10 21q0-3 4-4.500M17.500 14l2-5"
        fill="none"
        stroke="#a79fb5"
      />
    </>
  ),
  Kerbau: (
    <>
      <path
        d="M9 9C3 10 .5 6 2 2c1.500 3 4 4 8 4zM15 9c6 1 8.500-3 7-7-1.500 3-4 4-8 4z"
        fill="#e8dcc0"
      />
      <path d="M7 7h10l1 7-2.500 7h-7L6 14z" fill="#666a78" />
      <path d="M8 17h8l-1 4.500H9z" fill="#9a9eac" />
      <path
        d="M9.500 12h.1M14.500 12h.1M10.500 19h.1M13.500 19h.1"
        strokeWidth="2"
      />
    </>
  ),
  Mahoni: log("#9a3f2c", "#e59a78", "#6f2a1e"),
  Tebu: (
    <>
      <path d="M3 20L15 3l3.500 2.500L7 22z" fill="#c5dc62" />
      <path d="M9 21.500L19 8l3 2.500L13.500 22z" fill="#9cbf45" />
      <path
        d="M7 14.500l3.500 2.500M11 9l3.500 2.500M14 15l3 2.500"
        fill="none"
      />
      <path d="M15 3q-3-2-6-1 2 4 6 1z" fill="#4c8a34" />
    </>
  ),
  Pisang: (
    <>
      <path
        d="M4 4c-1 9 4 16 15 16 2 0 3-1 2.500-2C13 17.500 9 12 7.500 3.500z"
        fill="#ffd93b"
      />
      <path
        d="M7.500 3.500C10 9 15 13 21.500 14c0 1.500-1 3-1 4C13 17 9 12 7.500 3.500z"
        fill="#ffe979"
      />
      <path d="M4 4l.5-2.500h2.500l.5 2z" fill="#6b4423" />
    </>
  ),
  Cabai: (
    <>
      <path d="M8 7c5-2 9 1 8 6-1 5-5 8-12 9 5-3 5-6 4-9z" fill="#e8301f" />
      <path
        d="M11.500 8.500c2 .5 2.500 2.500 2 4.500"
        fill="none"
        stroke="#ffb0a0"
        strokeWidth="1.700"
      />
      <path d="M7 8c0-3 6-4 8-1l-3 1.500-2 1.500z" fill="#4d9a3a" />
      <path
        d="M12 5q1-3 5-3"
        fill="none"
        stroke="#3a7a2c"
        strokeWidth="2.200"
      />
    </>
  ),
  Jahe: (
    <>
      <path
        d="M3 15c-1-3 2-5 4-3.500L8 6.500C8.500 3 13 3 12.500 7L12 10l4-1c0-4 5-4 5-1 0 2-1.500 3-3 4 2 1 2.500 5-.500 5.500-2 0-3-1-3.500-2-1 1-2.500 1.500-4 1.500 0 3-1 5-3.500 4.500C4 21 5 18 5.500 17 4 17 3.500 16.500 3 15z"
        fill="#e3b06c"
      />
      <path
        d="M9 8h2M8 19h-1.500M17 16l1.500-1M6 13.500l-1.500.5"
        fill="none"
        stroke="#96683a"
      />
    </>
  ),
  Kapur: (
    <>
      <path d="M4 21l1.500-11L9 8l2 13zM12 21l1-16 4-2 3 18z" fill="#fbf7ea" />
      <path
        d="M5.500 10L9 8l1.500 2-3 1.500zM13 5l4-2 1.500 2.500L15 7z"
        fill="#fff"
      />
      <path d="M7 14l.500 3M15.500 10l.5 5" fill="none" stroke="#b3a783" />
    </>
  ),
  Kambing: beast(KAMBING, 64, 9.5, 21.5),
};
type Look = { land?: string; icon: ReactNode; scene?: ReactNode[] };
const two = (S: (p: V) => ReactNode) => [
  <S key={0} v={0} />,
  <S key={1} v={1} />,
];
/** Warna dasar petak dan pemandangannya. Tujuh warna di satu peta dibuat berjauhan */
const VIEW: Record<string, [land: string, scene: (p: V) => ReactNode]> = {
  Genteng: ["#e3bd77", Genteng],
  Pinus: ["#a9c8cc", Pinus],
  Bulu: [
    "#d9e0f0",
    ({ v }) => (
      <Herd
        v={v}
        a="#cdd6ea"
        b="#dfe6f4"
        c="#eef3fb"
        tuft="#a3afcc"
        body={RUBAH}
        size={1.05}
        extra={RACK(flip(v, 0.42) * 1.2)}
      />
    ),
  ],
  Gandum: ["#dff0f4", Gandum],
  Kristal: ["#c9c2f2", Kristal],
  Ambar: ["#f1c98a", Ambar],
  Granit: ["#8d909b", ({ v }) => <Batu v={v} c={GRANIT} />],
  Rusa: [
    "#cfe3e4",
    ({ v }) => (
      <Herd
        v={v}
        a="#a9cba0"
        b="#93bb8b"
        c="#80ab7b"
        tuft="#f4fafc"
        body={RUSA}
        size={0.95}
        extra={
          <path
            d="M-.7-.2Q-.4-.34-.1-.24T-.4-.1zM.1.0Q.5-.12.76.04T.4 .06z"
            fill="#eef6fa"
            stroke="none"
          />
        }
      />
    ),
  ],
  Bambu: ["#cfe9a8", Bambu],
  Sagu: [
    "#7ab8a0",
    ({ v }) => (
      <Palem
        v={v}
        a="#3f8f74"
        b="#33796a"
        leaf="#1f6b45"
        water="#77c7bd"
        tall={0.17}
        fat={0.075}
      />
    ),
  ],
  Vanili: [
    "#f5edcf",
    ({ v }) => (
      <Vines
        v={v}
        tint={["#f3e6b4", "#e8d798"]}
        bank="#bfa75c"
        leaf="#7fae4e"
        drop="#fffbe6"
        hut="#c98a4b"
        long
      />
    ),
  ],
  Kakao: [
    "#b5764c",
    ({ v }) => (
      <Kebun
        v={v}
        a="#a0623e"
        b="#874c2f"
        dark="#4d6b2c"
        lit="#7f9a45"
        fruit="#ff9a2e"
        pod
      />
    ),
  ],
  Koral: ["#a6e0de", Koral],
  Ayam: [
    "#ecd58c",
    ({ v }) => (
      <Herd
        v={v}
        a="#e5c66c"
        b="#d9b355"
        c="#cfa548"
        tuft="#8f9a3a"
        body={AYAM}
        size={1.25}
        w={0.1}
        extra={v ? undefined : Kandang}
      />
    ),
  ],
  Akasia: ["#d9cc7c", Akasia],
  Kurma: [
    "#bfe0b0",
    ({ v }) => (
      <Palem
        v={v}
        a="#78b56a"
        b="#5a9d57"
        leaf="#2f7a45"
        fruit="#ff9a3a"
        water="#5cc0d8"
      />
    ),
  ],
  Kemenyan: ["#c4d9cf", Kemenyan],
  Safron: ["#c9a6e4", Safron],
  Bata: ["#e0a07c", Bata],
  Unta: [
    "#f7e0ae",
    ({ v }) => (
      <Herd
        v={v}
        a="#efcb85"
        b="#e7bd70"
        c="#dcae5e"
        tuft="#a98f45"
        body={UNTA}
        size={0.92}
        w={0.15}
      />
    ),
  ],
  Jati: [
    "#8aa860",
    ({ v }) => (
      <Rimbun v={v} a="#6f8f45" b="#58773a" dark="#47682c" lit="#8caa4c" />
    ),
  ],
  Teh: ["#a9dd84", Teh],
  Jagung: ["#e9d572", Jagung],
  Kopi: [
    "#9a6c4c",
    ({ v }) => (
      <Kebun
        v={v}
        a="#855a3e"
        b="#6d452e"
        dark="#2f5f35"
        lit="#4f8a48"
        fruit="#ff4a38"
      />
    ),
  ],
  Lada: [
    "#7dc0b0",
    ({ v }) => (
      <Vines
        v={v}
        tint={["#5aa897", "#4a9686"]}
        bank="#2c6a5e"
        leaf="#2c7a4c"
        drop="#2a2030"
        hut="#d8b26a"
      />
    ),
  ],
  Marmer: ["#dfe5ee", ({ v }) => <Batu v={v} c={MARMER} />],
  Kerbau: [
    "#c9b285",
    ({ v }) => (
      <Herd
        v={v}
        a="#b59b6a"
        b="#a5895a"
        c="#957a4e"
        tuft="#6d8a3c"
        body={KERBAU}
        size={0.95}
        w={0.17}
        extra={
          <path
            d="M-.3 .0Q0-.1.3 .0T0 .1zM.3-.3Q.5-.36.66-.28T.4-.24z"
            fill="#8fbccb"
            stroke="#7a6238"
            strokeWidth=".02"
          />
        }
      />
    ),
  ],
  Mahoni: [
    "#a87062",
    ({ v }) => (
      <Rimbun v={v} a="#8f5346" b="#774036" dark="#6b2c25" lit="#b25a43" />
    ),
  ],
  Tebu: ["#d6e89a", Tebu],
  Pisang: [
    "#f7e88f",
    ({ v }) => (
      <Palem
        v={v}
        a="#f2d65a"
        b="#e6c443"
        leaf="#5f9e3a"
        fruit="#ffe22e"
        tall={0.2}
        fat={0.055}
      />
    ),
  ],
  Cabai: ["#e88a74", Cabai],
  Jahe: ["#ecc99a", Jahe],
  Kapur: ["#d5e6df", ({ v }) => <Batu v={v} c={KAPUR} />],
  Kambing: [
    "#a5dba0",
    ({ v }) => (
      <Herd
        v={v}
        a="#86c57c"
        b="#74b56b"
        c="#66a65f"
        tuft="#3f8038"
        body={KAMBING}
        size={0.95}
      />
    ),
  ],
};
/** Dibuat sekali, waktu pertama kali dipakai */
const made: Record<string, Look> = {};
/** Gambar barang di peta yang sedang ditampilkan. Kosong kalau barangnya memakai gambar biasa; barang jadi cuma punya ikon */
export function khasOf(g: number): Look | undefined {
  const size = khas(),
    name = !size
      ? dasar() && g === 4
        ? "Genteng"
        : ""
      : g < GOODS.length
        ? KHAS[size]![g]
        : (KHAS_JADI[size]?.[g - WARE] ?? ""),
    view = VIEW[name];
  if (view)
    return (made[name] ??= {
      land: view[0],
      icon: ICON[name],
      scene: two(view[1]),
    });
  return JADI[name] ? (made[name] ??= { icon: JADI[name] }) : undefined;
}
