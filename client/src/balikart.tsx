// Keping Balik Warna: satu sisi kunyit, satu sisi nila, bermotif bunga kawung. Dan gambar kotaknya.
import { Mv, SHADE } from "./Art";

/** Warna pemain menurut kursi: dasar, gelap, motif, nama */
export const SISI = [
  ["#f6b51e", "#9a6400", "#fff1c4", "Kunyit"],
  ["#2b3f8c", "#141d47", "#b9c6f5", "Nila"],
] as const;

/** Satu satuan = satu petak */
export const Keping = ({ c }: { c: number }) => (
  <>
    <circle r=".39" fill={SISI[c][0]} stroke={SISI[c][1]} strokeWidth=".05" />
    <circle
      r=".29"
      fill="none"
      stroke={SISI[c][2]}
      strokeWidth=".025"
      opacity=".6"
    />
    {[45, 135, 225, 315].map((a) => (
      <ellipse
        key={a}
        cx=".12"
        rx=".11"
        ry=".05"
        transform={`rotate(${a})`}
        fill={SISI[c][2]}
        opacity=".85"
      />
    ))}
    <circle r=".04" fill={SISI[c][1]} />
  </>
);

export const BalikTile = () => {
  const at = (x: number, y: number, c: number) => (
    <g transform={`translate(${37 + x * 42} ${37 + y * 42})`}>
      <circle cx="2" cy="4" r="17" fill={SHADE} />
      <g transform="scale(44)">
        <Keping c={c} />
      </g>
    </g>
  );
  return (
    <g transform="rotate(-7 100 100)">
      <rect x="12" y="12" width="176" height="176" rx="14" fill="#5b2e16" />
      {Array.from({ length: 16 }, (_, i) => (
        <rect
          key={i}
          x={18 + (i % 4) * 42}
          y={18 + Math.floor(i / 4) * 42}
          width="38"
          height="38"
          rx="5"
          fill="#efdcb4"
        />
      ))}
      {at(0, 1, 0)}
      {at(1, 1, 1)}
      {at(2, 1, 1)}
      {at(1, 2, 0)}
      {at(2, 2, 1)}
      <Mv to="scale(1)">{at(3, 1, 0)}</Mv>
      <Mv to="translate(0, 0) scale(-1, 1)" o="79px 79px">
        {at(1, 1, 0)}
      </Mv>
      <Mv to="translate(0, 0) scale(-1, 1)" o="121px 79px" d={90}>
        {at(2, 1, 0)}
      </Mv>
    </g>
  );
};
