// Gambar Garis Depan: petak medan, lambang negara, ikon pasukan, dan ilustrasi di halaman depan. Semuanya digambar sendiri.
import type { ReactNode } from "react";
import type { Terrain } from "../../server/src/front-map";

const INK = "#1d2118";

/** Sudut segi enam (lancip di atas) berjari-jari r di (x, y) */
export const hex = (x: number, y: number, r = 1) =>
  Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 180) * (60 * k - 90);
    return `${(x + r * Math.cos(a)).toFixed(3)},${(y + r * Math.sin(a)).toFixed(3)}`;
  }).join(" ");

/** Ikon medan, digambar di sekitar titik (0, 0) dengan sisi petak = 1 */
export const TERRAIN_ART: Record<Terrain, ReactNode> = {
  dataran: null,
  laut: (
    <path
      d="M-.5-.1q.13-.14.25 0t.25 0 .25 0 .25 0M-.35.28q.12-.13.23 0t.23 0 .23 0"
      fill="none"
      stroke="#bfe0e6"
      strokeWidth=".07"
      strokeLinecap="round"
      opacity=".7"
    />
  ),
  hutan: (
    <g fill="#2f5d34" stroke={INK} strokeWidth=".04" strokeLinejoin="round">
      {[
        [-0.34, 0.02],
        [0.34, 0.06],
        [0, -0.18],
      ].map(([x, y]) => (
        <path
          key={x}
          d={`M${x} ${y - 0.34}l.22 .34h-.1l.14 .22h-.52l.14-.22h-.1z`}
        />
      ))}
    </g>
  ),
  gunung: (
    <g stroke={INK} strokeWidth=".05" strokeLinejoin="round">
      <path d="M-.66.3L-.2-.46.2.3z" fill="#8c8a7c" />
      <path d="M-.12.34L.3-.3.7.34z" fill="#a3a08f" />
      <path d="M-.34-.22l.14-.24.14.24-.14.08z" fill="#fff" />
    </g>
  ),
  kota: (
    <g fill="#f4ecd4" stroke={INK} strokeWidth=".05" strokeLinejoin="round">
      <path d="M-.55.28V-.12l.18-.16.18.16v.4z" />
      <path d="M-.13.28V-.42H.19v.7z" />
      <path d="M.25.28V-.06H.55v.34z" />
      <path d="M-.02-.26h.1M-.02-.08h.1M-.02.1h.1" fill="none" />
    </g>
  ),
  minyak: (
    <g
      fill="none"
      stroke={INK}
      strokeWidth=".08"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M-.26.3L0-.45.26.3M-.17.06h.34M-.1-.16h.2" />
      <path
        d="M.46.02c.14.18.18.26.18.34a.18.18 0 0 1-.36 0c0-.08.04-.16.18-.34z"
        fill={INK}
        stroke="none"
      />
    </g>
  ),
  ibukota: (
    <path
      d="M0-.62l.17.37.41.05-.3.28.08.41L0 .28l-.36.21.08-.41-.3-.28.41-.05z"
      fill="#ffd34d"
      stroke={INK}
      strokeWidth=".07"
      strokeLinejoin="round"
    />
  ),
  benteng: (
    <g fill="#d9d3bd" stroke={INK} strokeWidth=".06" strokeLinejoin="round">
      <path d="M-.6.34V-.34h.18v.16h.18v-.16h.18v.16h.12v-.16h.18v.16h.18v-.16h.18v.68z" />
      <path d="M-.14.34V.12a.14.14 0 0 1 .28 0v.22z" fill={INK} />
    </g>
  ),
};

/** Ikon pasukan dalam kotak 24 */
export const UNIT_ART = [
  <path
    key="i"
    d="M12 3a3.2 3.2 0 1 1 0 6.400A3.2 3.2 0 0 1 12 3zM7 21l1.500-7-2-.5 1.500-4h7l3 3 3-4 1.500 1-4 6-3-1.500 1.500 7h-3L12 16l-1 5z"
  />,
  <path
    key="a"
    d="M3 9l13-4 1.200 3.500-13 4zM8 12.500l6-1.800 3 6.800h4v2h-6l-2-4.500A4 4 0 1 1 8 12.500zm1 4a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z"
  />,
  <path
    key="t"
    d="M8 6h7v3h7v2h-7v1h3l3 3v1a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-1l3-3h3zm-2 10.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm6 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm6 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z"
  />,
  <path
    key="p"
    d="M11 2h2l1.200 7L22 13v2.500l-8-1.800-.7 5 2.7 1.800V22l-4-1-4 1v-1.500l2.700-1.800-.7-5-8 1.800V13l7.800-4z"
  />,
];
export const UnitIcon = ({ k }: { k: number }) => (
  <svg
    className="fr-unit"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="currentColor"
  >
    {UNIT_ART[k]}
  </svg>
);

/** Gambar di halaman depan */
export const FrontTile = () => (
  <>
    <g transform="translate(100 92)">
      {[
        [0, 0, "#a9b56a"],
        [-56, 0, "#c8321e"],
        [56, 0, "#2b5c9e"],
        [-28, -48, "#c8321e"],
        [28, -48, "#c99a2e"],
        [-28, 48, "#2b8449"],
        [28, 48, "#2b5c9e"],
        [-84, -48, "#c8321e"],
        [84, -48, "#c99a2e"],
        [-84, 48, "#2b8449"],
        [84, 48, "#2b5c9e"],
      ].map(([x, y, c], i) => (
        <polygon
          key={i}
          points={hex(x as number, y as number, 31)}
          fill={c as string}
          stroke="#f2e6c2"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      ))}
      <g transform="translate(0 -2) scale(34)">{TERRAIN_ART.benteng}</g>
      <g transform="translate(-58 -2) scale(30)">{TERRAIN_ART.ibukota}</g>
      <g transform="translate(58 2) scale(32)">{TERRAIN_ART.gunung}</g>
    </g>
    <g
      transform="translate(36 104) scale(3)"
      fill={INK}
      stroke="#f2e6c2"
      strokeWidth=".8"
    >
      {UNIT_ART[2]}
    </g>
    <g
      transform="translate(124 12) rotate(-18 30 30) scale(2.500)"
      fill={INK}
      stroke="#f2e6c2"
      strokeWidth=".9"
    >
      {UNIT_ART[3]}
    </g>
  </>
);
