// Isi laut di papan Jalur Rempah: kolam ikan, harta hanyut, arus, badai, dan gurita raksasa. Aturannya di server/src/rempah-laut.ts.
// Yang diam digambar di SVG papan; yang bergerak terus adalah elemen HTML yang cuma digeser atau dipudarkan.
import { memo, type CSSProperties, type ReactNode } from "react";
import type { RempahView } from "../../server/src/protocol";
import { gridOf, type RempahMap } from "../../server/src/rempah-map";
import {
  lootAt,
  lootKind,
  shut,
  stormy,
  wet,
  type Ocean,
} from "../../server/src/rempah-laut";
import { fishAt } from "../../server/src/jagat-kapal";
import { onTile, type Box } from "./RempahCamera";
import { hex, Token } from "./rempahart";
import "./rempah.css";

const INK = {
  stroke: "#1b1512",
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const Ikan = ({ c }: { c: string }) => (
  <>
    <path d="M31 24l12-9v18z" fill={c} {...INK} />
    <path d="M4 24c6-13 24-13 30 0-6 13-24 13-30 0z" fill={c} {...INK} />
    <circle cx="12" cy="22" r="2" fill="#1b1512" />
    <path d="M19 17c3 4 3 10 0 14" fill="none" {...INK} strokeWidth="1.400" />
  </>
);
/** Gambar 48 x 48, dipakai juga di lobby dan panduan */
export const SEA_ART = {
  ikan: (
    <>
      <g transform="translate(1 -5) scale(.8)">
        <Ikan c="#ff9d2e" />
      </g>
      <g transform="translate(47 17) scale(-.7 .7)">
        <Ikan c="#5fb7e0" />
      </g>
    </>
  ),
  harta: (
    <>
      <path d="M6 24h36v16H6z" fill="#a4682f" {...INK} />
      <path d="M6 24c0-16 36-16 36 0z" fill="#c4843f" {...INK} />
      <path
        d="M12 14v26M36 14v26"
        {...INK}
        stroke="#f2b92e"
        strokeWidth="3.600"
      />
      <rect
        x="19"
        y="20"
        width="10"
        height="11"
        rx="2"
        fill="#ffd34d"
        {...INK}
      />
      <path d="M24 25v3" {...INK} />
    </>
  ),
  arus: (
    <path
      d="M4 15c7-6 13 6 20 0s13 6 20 0M4 26c7-6 13 6 20 0s13 6 20 0M4 37c7-6 13 6 20 0s13 6 20 0"
      fill="none"
      stroke="#1d9ab0"
      strokeWidth="4.500"
      strokeLinecap="round"
    />
  ),
  badai: (
    <>
      <circle cx="24" cy="24" r="21" fill="#5b6a8c" {...INK} />
      <path
        d="M24 24c0-5 8-4 8 2 0 8-14 9-16-1-2-11 14-17 22-7M24 24c0 4-6 3-6-1"
        fill="none"
        {...INK}
        stroke="#e4ecfb"
        strokeWidth="3.400"
      />
    </>
  ),
  gurita: (
    <>
      <path
        d="M10 27c-9 3-7 14-1 13M15 31c-6 6-3 13 3 11M33 31c6 6 3 13-3 11M38 27c9 3 7 14 1 13M24 32v11"
        fill="none"
        {...INK}
        strokeWidth="7.500"
      />
      <path
        d="M10 27c-9 3-7 14-1 13M15 31c-6 6-3 13 3 11M33 31c6 6 3 13-3 11M38 27c9 3 7 14 1 13M24 32v11"
        fill="none"
        {...INK}
        stroke="#c4476b"
        strokeWidth="4.200"
      />
      <path
        d="M9 27C5 11 13 3 24 3s19 8 15 24c-3 9-27 9-30 0z"
        fill="#d95c80"
        {...INK}
      />
      <circle cx="17" cy="21" r="4.500" fill="#fff" {...INK} />
      <circle cx="31" cy="21" r="4.500" fill="#fff" {...INK} />
      <circle cx="18" cy="22" r="1.800" />
      <circle cx="30" cy="22" r="1.800" />
      <path
        d="M11 14l8 3M37 14l-8 3M20 29c3-2 5-2 8 0"
        fill="none"
        {...INK}
        strokeWidth="2.400"
      />
    </>
  ),
};
export const SeaPic = ({ id }: { id: keyof typeof SEA_ART }) => (
  <svg className="rp-pic" viewBox="0 0 48 48" aria-hidden="true">
    {SEA_ART[id]}
  </svg>
);

/** Ikan sebagai simpanan, seukuran ikon barang */
export const Fish = () => (
  <svg className="rp-good" viewBox="0 0 48 48" aria-hidden="true">
    <Ikan c="#ff9d2e" />
  </svg>
);

/** Kolam tiap jenis ikan di Jagat Rempah, urut seperti FISH_KINDS */
export const FISH_ART: ReactNode[] = [
  SEA_ART.ikan,
  <>
    <path d="M34 24L46 11q-3 13 0 26z" fill="#2f5f9e" {...INK} />
    <path
      d="M20 12q5-9 12-9-3 7-2 11M22 35q3 7 9 9-2-6-1-10"
      fill="#f2c02e"
      {...INK}
    />
    <path d="M2 25C9 8 29 8 38 24 29 40 9 40 2 25z" fill="#3f7fc4" {...INK} />
    <path d="M4 28c8 11 25 9 33-4-9 5-21 8-33 4z" fill="#e6f1fb" />
    <circle cx="11" cy="21" r="2.300" fill="#1b1512" />
    <path d="M18 16c4 5 4 12 0 17" fill="none" {...INK} strokeWidth="1.500" />
  </>,
  <>
    <path d="M33 24l11-10v20z" fill="#e8718a" {...INK} />
    <path d="M12 14Q21 2 31 14z" fill="#c94d6e" {...INK} />
    <path d="M3 25C8 9 28 9 36 24 28 40 9 40 3 25z" fill="#f08ca0" {...INK} />
    <circle cx="20" cy="20" r="2" fill="#a8304f" />
    <circle cx="26" cy="27" r="2.400" fill="#a8304f" />
    <circle cx="19" cy="31" r="1.700" fill="#a8304f" />
    <circle cx="11" cy="21" r="2.300" fill="#1b1512" />
    <circle cx="39" cy="8" r="6" fill="#fff" {...INK} />
    <path d="M36 8q0-3 3-3" fill="none" stroke="#9cc7e8" strokeWidth="2" />
  </>,
  <>
    <path
      d="M33 23q10-13 13-10-4 6-2 11t2 11q-4 3-13-10z"
      fill="#ffb52e"
      {...INK}
    />
    <path d="M16 14q9-10 18 2zM18 33q8 9 14-1z" fill="#ff7a2e" {...INK} />
    <path
      d="M2 24C10 11 28 12 38 24 28 36 10 37 2 24z"
      fill="#ffd34d"
      {...INK}
    />
    <path
      d="M16 19q3 5 0 10M22 18q3 6 0 12M28 19q3 5 0 10"
      fill="none"
      stroke="#d9772a"
      strokeWidth="2"
    />
    <path
      d="M5 27q-3 6-1 9M8 29q-1 6 2 8"
      fill="none"
      {...INK}
      strokeWidth="1.500"
    />
    <circle cx="10" cy="21" r="2.300" fill="#1b1512" />
  </>,
];

/** Petak laut yang istimewa. Petak lain cuma diberi tanda tempat, supaya barang bisa terbang dari sana */
export const SeaMarks = memo(
  ({
    map,
    ocean,
    onPond,
  }: {
    map: RempahMap;
    ocean: Ocean;
    /** Kolam diketuk */ onPond: () => void;
  }) => {
    const { cells } = gridOf(map.size),
      storm = stormy(map, ocean);
    return (
      <g className="rp-laut">
        {cells.map(
          (c, i) =>
            wet(map, i) && (
              <polygon
                key={i}
                data-tile={i}
                className={
                  storm.includes(i)
                    ? "ganas"
                    : ocean.flow.includes(i)
                      ? "arus"
                      : ocean.fish.some((f) => f.c === i)
                        ? "kolam"
                        : ""
                }
                points={hex(c.x, c.y, 0.94)}
                onClick={ocean.fish.some((f) => f.c === i) ? onPond : undefined}
              />
            ),
        )}
        {/* Kolam yang habis menunjuk ke tempat barunya */}
        {ocean.fish.map(
          ({ c, next, kind }) =>
            next !== undefined &&
            next >= 0 &&
            next !== c && (
              <g key={`n${c}`} className="pindah">
                <path
                  d={`M${cells[c].x} ${cells[c].y}L${cells[next].x} ${cells[next].y}`}
                />
                <polygon points={hex(cells[next].x, cells[next].y, 0.86)} />
                <svg
                  x={cells[next].x - 0.36}
                  y={cells[next].y - 0.36}
                  width=".72"
                  height=".72"
                  viewBox="0 0 48 48"
                >
                  {FISH_ART[kind ?? 0]}
                </svg>
              </g>
            ),
        )}
        {ocean.fish
          .map((f) => ({ ...f, fish: fishAt(f) }))
          .map(({ c, n, kind, left, fish }) => (
            <g
              key={c}
              className={shut(map, ocean, c) || left === 0 ? "shut" : ""}
              onClick={onPond}
            >
              <svg
                x={cells[c].x - 0.42}
                y={cells[c].y - 0.7}
                width=".84"
                height=".84"
                viewBox="0 0 48 48"
              >
                {FISH_ART[kind ?? 0]}
              </svg>
              <text
                className="rp-gain"
                x={cells[c].x + 0.42}
                y={cells[c].y - 0.42}
              >
                {left === 0
                  ? "habis"
                  : `+${kind === undefined ? 1 : fish.fish}`}
              </text>
              {n > 0 ? (
                <Token x={cells[c].x} y={cells[c].y + 0.36} n={n} />
              ) : (
                <text
                  className="rp-gain lepas"
                  x={cells[c].x}
                  y={cells[c].y + 0.42}
                >
                  kapal
                </text>
              )}
              {left !== undefined &&
                Array.from({ length: fish.stock }, (_, i) => (
                  <circle
                    key={i}
                    className={`isi${i < left ? " on" : ""}`}
                    cx={cells[c].x + (i - (fish.stock - 1) / 2) * 0.17}
                    cy={cells[c].y + 0.76}
                    r=".06"
                  />
                ))}
            </g>
          ))}
      </g>
    );
  },
  (a, b) =>
    JSON.stringify([a.map, a.ocean]) === JSON.stringify([b.map, b.ocean]),
);

/** Lapisan yang bergerak: arus mengalir, peti terapung, badai berputar, gurita berpindah */
/** Isi harta di Jagat Rempah terlihat dari petinya: mutiara, kartu, atau barang */
export const LOOT_ART: Record<ReturnType<typeof lootKind>, ReactNode> = {
  mutiara: (
    <>
      <circle cx="36" cy="12" r="8" fill="#fff" {...INK} />
      <path
        d="M32 11q1-4 5-4"
        fill="none"
        stroke="#9cc7e8"
        strokeWidth="2.400"
      />
    </>
  ),
  kartu: (
    <>
      <rect
        x="28"
        y="2"
        width="15"
        height="20"
        rx="3"
        fill="#fff4d6"
        {...INK}
        transform="rotate(12 35 12)"
      />
      <path d="M32 9l8 2M31 14l8 2" stroke="#b3261a" strokeWidth="2.200" />
    </>
  ),
  barang: (
    <>
      <rect
        x="27"
        y="5"
        width="16"
        height="14"
        rx="2"
        fill="#7fb24a"
        {...INK}
      />
      <path d="M35 5v14M27 12h16" {...INK} />
    </>
  ),
};
export function SeaLife({
  view,
  game,
  u,
  hit,
}: {
  view: Box;
  game: RempahView;
  u: number;
  hit: { n: number; d: number } | null;
}) {
  const sea = game.ocean;
  if (!sea) return null;
  const { cells } = gridOf(game.map.size),
    at = (c: number) =>
      ({ transform: onTile(cells[c], view), "--u": `${u}px` }) as CSSProperties;
  const spot = (c: number, cls: string, body: ReactNode, key = cls) => (
    <div key={key} className={`rp-at ${cls}`} style={at(c)}>
      {body}
    </div>
  );
  const turn = (i: number) => {
    const a =
        cells[sea.flow[Math.max(0, i - (i === sea.flow.length - 1 ? 1 : 0))]],
      b =
        cells[
          sea.flow[
            Math.min(sea.flow.length - 1, i === sea.flow.length - 1 ? i : i + 1)
          ]
        ];
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  };
  return (
    <>
      {sea.flow.length > 1 &&
        sea.flow.map((c, i) =>
          spot(
            c,
            "rp-arus",
            <span style={{ rotate: `${turn(i)}deg` }}>
              <i style={{ animationDelay: `${i * -0.35}s` }}>
                <svg viewBox="0 0 48 48">
                  <path d="M6 12l12 12L6 36M24 12l12 12-12 12" />
                </svg>
              </i>
            </span>,
            `a${c}`,
          ),
        )}
      {sea.loot.map((c) =>
        spot(
          c,
          "rp-peti",
          <i style={{ animationDelay: `${-(c % 5) * 0.7}s` }}>
            <svg viewBox="0 0 48 48">
              {SEA_ART.harta}
              {game.jagat && LOOT_ART[lootKind(lootAt(c))]}
            </svg>
          </i>,
          `p${c}`,
        ),
      )}
      {sea.storm >= 0 &&
        spot(
          sea.storm,
          "rp-badai",
          <i>
            <svg viewBox="-50 -50 100 100">
              <path d="M0 0c0-14 24-12 24 6 0 24-42 27-48-3C-30-30 12-48 38-22M0 0c0 12-18 9-18-3M-40 8C-36 36-4 48 20 38" />
            </svg>
          </i>,
        )}
      {sea.kraken &&
        spot(
          sea.kraken.at,
          "rp-gurita",
          <>
            <i key={hit?.n ?? 0} className={hit ? "ouch" : ""}>
              <svg viewBox="0 0 48 48">{SEA_ART.gurita}</svg>
            </i>
            <b>
              <u
                style={{ width: `${(100 * sea.kraken.hp) / sea.kraken.max}%` }}
              />
            </b>
            <em>{sea.kraken.hp}</em>
            {hit && <strong key={`h${hit.n}`}>-{hit.d}</strong>}
          </>,
        )}
    </>
  );
}
