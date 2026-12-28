// Kebun Pagar Labirin: pion bercaping, pagar bambu, dan gambar kotaknya.
import { Mv, SHADE } from "./Art";

/** Warna pemain menurut kursi: dasar, gelap, nama */
export const KUBU = [
  ["#d9381e", "#7d1a08", "merah"],
  ["#2a6fd0", "#123b76", "biru"],
] as const;

/** Orang-orangan bercaping dilihat dari atas. Satu satuan = satu petak */
export const Pion = ({ c }: { c: number }) => (
  <>
    <ellipse cx=".05" cy=".1" rx=".34" ry=".32" fill={SHADE} />
    <circle r=".33" fill={KUBU[c][0]} stroke={KUBU[c][1]} strokeWidth=".05" />
    <circle r=".21" fill="#e8c376" stroke="#8a6224" strokeWidth=".025" />
    <path
      d="M0-.21V.21M-.21 0H.21M-.15-.15L.15.15M-.15.15L.15-.15"
      stroke="#a87d38"
      strokeWidth=".018"
    />
    <circle r=".055" fill="#8a6224" />
  </>
);

/** Pagar bambu sepanjang dua petak, melintang, pusatnya di (0,0). Ikatannya sewarna pemasangnya */
export const Pagar = ({ h, c }: { h: boolean; c: number }) => (
  <g transform={h ? undefined : "rotate(90)"}>
    <rect x="-.93" y="-.07" width="1.86" height=".2" rx=".09" fill={SHADE} />
    <rect
      x="-.93"
      y="-.11"
      width="1.86"
      height=".2"
      rx=".09"
      fill="#d9a441"
      stroke="#5f3d10"
      strokeWidth=".035"
    />
    <path
      d="M-.88-.055H.88"
      stroke="#f6d689"
      strokeWidth=".04"
      strokeLinecap="round"
    />
    {[-0.62, 0, 0.62].map((x) => (
      <rect
        key={x}
        x={x - 0.055}
        y="-.13"
        width=".11"
        height=".24"
        rx=".04"
        fill={KUBU[c][0]}
        stroke={KUBU[c][1]}
        strokeWidth=".025"
      />
    ))}
  </g>
);

export const LabirinTile = () => (
  <>
    {Array.from({ length: 16 }, (_, i) => (
      <rect
        key={i}
        x={24 + (i % 4) * 39}
        y={24 + Math.floor(i / 4) * 39}
        width="34"
        height="34"
        rx="6"
        fill="#8fbe57"
      />
    ))}
    <Mv to="translate(0px, -39px)" d={80}>
      <g transform="translate(80 158) scale(46)">
        <Pion c={0} />
      </g>
    </Mv>
    <g transform="translate(119 41) scale(46)">
      <Pion c={1} />
    </g>
    <g transform="translate(99 99) scale(42)">
      <Pagar h c={1} />
    </g>
    <Mv to="translate(-39px, 0)">
      <g transform="translate(138 138) scale(42)">
        <Pagar h={false} c={0} />
      </g>
    </Mv>
    <g transform="translate(60 60) scale(42)">
      <Pagar h={false} c={0} />
    </g>
  </>
);
