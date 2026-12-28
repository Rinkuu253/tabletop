// Gambar papan ular tangga (satuan petak). Papannya benda cetak, jadi warnanya sama di tema terang dan gelap.
import { PAWNS, uri } from "./kosmetikart";
import { mid, along, type Jump, type XY } from "./ularpath";
import "./ular.css";

const SKINS = [
  ["#4f9f3f", "#d5ec8a", "#24591f"],
  ["#d9482f", "#ffd06b", "#7a1f12"],
  ["#8a55c4", "#e4c8fb", "#47246f"],
  ["#1f8fa6", "#a9ecec", "#0e4b59"],
  ["#e07a1f", "#ffe39a", "#7a3b08"],
  ["#cf3f7f", "#ffc4dc", "#70193f"],
];
/** Ular dari kartu iseng, supaya langsung dikenali */
const PRANK = ["#2f3340", "#ffd34d", "#0c0e13"];
const at = (p: XY) => `${p[0].toFixed(3)} ${p[1].toFixed(3)}`;

function Ladder({ j }: { j: Jump }) {
  const [ax, ay] = mid(j.from),
    [bx, by] = mid(j.to),
    len = Math.hypot(bx - ax, by - ay),
    n = Math.max(3, Math.round(len / 0.38));
  const rails = `M-.12-.2H${len + 0.12}M-.12 .2H${len + 0.12}`,
    rungs = Array.from(
      { length: n },
      (_, i) => `M${(((i + 0.5) * len) / n).toFixed(3)}-.2v.4`,
    ).join("");
  const turn = `rotate(${(Math.atan2(by - ay, bx - ax) * 180) / Math.PI})`;
  return (
    <g className="u-ladder">
      <g transform={`translate(${ax + 0.07} ${ay + 0.1}) ${turn}`}>
        <path className="shade" d={rails + rungs} />
      </g>
      <g transform={`translate(${ax} ${ay}) ${turn}`}>
        <path className="rung-edge" d={rungs} />
        <path className="rung" d={rungs} />
        <path className="rail-edge" d={rails} />
        <path className="rail" d={rails} />
        <path className="rail-hi" d={rails} />
      </g>
    </g>
  );
}

/** Leher ramping, badan penuh, ekor meruncing */
/** Ular kecil dari kartu iseng lebih kurus */
const THIN = 0.66;
const girth = (t: number) =>
  0.185 * Math.min(0.78 + t * 2.5, 1, 0.1 + (1 - t) * 2.2);
function Snake({
  j,
  tone,
  small = false,
}: {
  j: Jump;
  tone: number;
  small?: boolean;
}) {
  const [skin, spot, edge] = small ? PRANK : SKINS[tone % SKINS.length],
    N = 60,
    fat = small ? THIN : 1,
    len = Math.hypot(...mid(j.from).map((v, i) => v - mid(j.to)[i]));
  const pts = Array.from({ length: N + 1 }, (_, i) => along(j, i / N));
  const ways = pts.map((_, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(N, i + 1)],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  });
  const rim = (way: number, k = 1) =>
    pts.map(([x, y], i): XY => [
      x - ways[i][1] * girth(i / N) * way * k * fat,
      y + ways[i][0] * girth(i / N) * way * k * fat,
    ]);
  const body = `M${[...rim(1), ...rim(-1).reverse()].map(at).join("L")}Z`;
  const marks = Math.max(3, Math.round(len * 1.9));
  const [hx, hy] = pts[0],
    tilt = (Math.atan2(-ways[1][1], -ways[1][0]) * 180) / Math.PI;
  return (
    <g>
      <path d={body} transform="translate(.07 .1)" className="u-shade" />
      <path
        d={body}
        fill={skin}
        stroke={edge}
        strokeWidth=".07"
        strokeLinejoin="round"
      />
      {Array.from({ length: marks }, (_, k) => {
        const t = 0.09 + ((k + 0.5) / marks) * 0.84,
          i = Math.round(t * N),
          g = girth(t) * fat;
        return (
          <ellipse
            key={k}
            rx={0.115 * fat}
            ry={g * 0.62}
            fill={spot}
            transform={`translate(${at(pts[i])}) rotate(${(Math.atan2(ways[i][1], ways[i][0]) * 180) / Math.PI})`}
          />
        );
      })}
      <path
        d={`M${rim(-1, 0.6)
          .slice(4, N - 8)
          .map(at)
          .join("L")}`}
        className="u-gloss"
      />
      <ellipse
        cx={hx + 0.07}
        cy={hy + 0.1}
        rx=".31"
        ry=".25"
        className="u-shade"
        transform={`rotate(${tilt} ${hx + 0.07} ${hy + 0.1})`}
      />
      <g
        transform={`translate(${hx} ${hy}) rotate(${tilt}) scale(${small ? 0.8 : 1})`}
      >
        <path className="u-tongue" d="M.28 0H.47l.09-.07M.47 0l.09.07" />
        <path
          d="M-.26 0C-.26-.2-.08-.27 .08-.25C.26-.23 .36-.12 .36 0C.36 .12 .26 .23 .08 .25C-.08 .27-.26 .2-.26 0Z"
          fill={skin}
          stroke={edge}
          strokeWidth=".06"
        />
        {[-1, 1].map((s) => (
          <g key={s}>
            <circle
              cx=".06"
              cy={s * 0.13}
              r=".1"
              fill="#fff"
              stroke={edge}
              strokeWidth=".03"
            />
            <circle cx=".095" cy={s * 0.125} r=".05" fill="#10141c" />
            <circle cx=".11" cy={s * 0.125 - 0.018} r=".017" fill="#fff" />
            <circle cx=".29" cy={s * 0.055} r=".017" fill={edge} />
          </g>
        ))}
      </g>
    </g>
  );
}

const Star = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <path
    className="u-star"
    d={`M${Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        k = i % 2 ? r * 0.45 : r;
      return at([x + Math.cos(a) * k, y + Math.sin(a) * k]);
    }).join("L")}Z`}
  />
);

/** Kado di pojok petaknya, supaya nomornya tetap terbaca */
const Gift = ({ n }: { n: number }) => {
  const [x, y] = mid(n);
  return (
    <g transform={`translate(${x + 0.1} ${y + 0.1})`} className="u-gift">
      <rect
        x="-.25"
        y="-.12"
        width=".5"
        height=".38"
        rx=".04"
        className="box"
      />
      <rect x="-.3" y="-.2" width=".6" height=".15" rx=".04" className="lid" />
      <path
        d="M0-.2V.26M0-.2C-.06-.36-.24-.38-.23-.27C-.22-.2-.1-.19 0-.2C.1-.19 .22-.2 .23-.27C.24-.38 .06-.36 0-.2"
        className="bow"
      />
    </g>
  );
};
/** Ular kecil yang dipasang pemain; `down` = sekian petak turunnya */
export const Traps = ({ at, down }: { at: number[]; down: number }) => (
  <>
    {at.map((n) => (
      <g key={n} className="u-trap">
        <Snake j={{ from: n, to: n - down }} tone={0} small />
      </g>
    ))}
  </>
);

export function UlarBoard({
  jumps,
  gifts = [],
}: {
  jumps: Jump[];
  gifts?: number[];
}) {
  const cells = Array.from({ length: 100 }, (_, i) => i + 1);
  return (
    <>
      <rect
        x="-.3"
        y="-.18"
        width="10.6"
        height="11.7"
        rx=".42"
        className="u-under"
      />
      <rect
        x="-.3"
        y="-.3"
        width="10.6"
        height="11.7"
        rx=".42"
        className="u-frame"
      />
      <rect
        x="-.06"
        y="-.06"
        width="10.12"
        height="10.12"
        rx=".14"
        className="u-line"
      />
      {cells.map((n) => {
        const [x, y] = mid(n),
          j = jumps.find((q) => q.from === n);
        return (
          <rect
            key={n}
            x={x - 0.48}
            y={y - 0.48}
            width=".96"
            height=".96"
            rx=".1"
            className={`u-cell${n === 100 ? " end" : j ? (j.to > n ? " up" : " down") : (Math.floor(x) + Math.floor(y)) % 2 ? " alt" : ""}`}
          />
        );
      })}
      {/* Panah kecil di ujung baris: jalannya naik lalu berbalik arah */}
      {cells
        .filter((n) => n % 10 === 0 && n < 100)
        .map((n) => {
          const [cx, y] = mid(n),
            x = cx + 0.27;
          return (
            <path
              key={n}
              className="u-turn"
              d={`M${x - 0.13} ${y - 0.4}L${x} ${y - 0.58}L${x + 0.13} ${y - 0.4}Z`}
            />
          );
        })}
      <Star x={0.5} y={0.62} r={0.27} />
      <rect
        x=".06"
        y="10.28"
        width="9.88"
        height=".9"
        rx=".24"
        className="u-start"
      />
      <text x="9.7" y="10.73" className="u-word">
        Mulai
      </text>
      {gifts.map((n) => (
        <Gift key={n} n={n} />
      ))}
      {jumps
        .filter((j) => j.to > j.from)
        .map((j) => (
          <Ladder key={j.from} j={j} />
        ))}
      {jumps
        .filter((j) => j.to < j.from)
        .map((j, i) => (
          <Snake key={j.from} j={j} tone={i} />
        ))}
      {cells.map((n) => {
        const [x, y] = mid(n);
        return (
          <text key={n} x={x - 0.42} y={y - 0.25}>
            {n}
          </text>
        );
      })}
    </>
  );
}

const PAWN_PIC = Object.fromEntries(
  Object.entries(PAWNS).map(([k, x]) => [
    k,
    uri(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${x}</svg>`,
    ),
  ]),
);
/** Pion berbentuk pin dengan huruf depan nama; titik nolnya di ujung bawah */
export const Pawn = ({
  letter,
  skin,
  lit,
  kebal = false,
  tidur = false,
}: {
  letter: string;
  /** Kosmetik pionnya */ skin?: string;
  lit: boolean;
  kebal?: boolean;
  tidur?: boolean;
}) => (
  <>
    {lit && <ellipse rx=".36" ry=".17" className="u-lit" />}
    <ellipse rx=".2" ry=".085" className="u-shade" />
    <g className={lit ? "u-bob" : ""}>
      {skin && Object.hasOwn(PAWN_PIC, skin) ? (
        <>
          <ellipse cy="-.03" rx=".33" ry=".14" className="u-pin" />
          <image
            href={PAWN_PIC[skin]}
            x="-.45"
            y="-.88"
            width=".9"
            height=".9"
          />
        </>
      ) : (
        <>
          <path
            className="u-pin"
            d="M0 .02C-.1-.16-.31-.3-.31-.53A.31 .31 0 0 1 .31-.53C.31-.3 .1-.16 0 .02Z"
          />
          <circle cy="-.53" r=".215" fill="#fff" />
          <text y="-.52">{letter}</text>
        </>
      )}
      {kebal && <circle cy="-.47" r=".47" className="u-kebal" />}
      {tidur && (
        <text x=".34" y="-.86" className="u-tidur">
          Zz
        </text>
      )}
    </g>
  </>
);
