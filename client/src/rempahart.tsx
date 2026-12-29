// Gambar Jalur Rempah: ikon barang, petak, kampung, dan kapal. Semua digambar sendiri dalam satuan sisi segi enam = 1.
import { villageOf } from "./kosmetikgame";
import { useSkin } from "./petakskin";
import type { CSSProperties, ReactNode } from "react";
import { chance, type Goods } from "../../server/src/rempah-map";
import { deret, goodName, rupa } from "./rasa";
import { Scene } from "./petakart";
import { khasOf } from "./petakkhas";
import "./rempah.css";

/** Warna petak dan tintanya, urutannya sama dengan GOODS */
export const LAND = [
  "#3f7d54",
  "#d9e6ec",
  "#c3cf5a",
  "#c4573f",
  "#eba63c",
  "#b7ab98",
  "#8fcb7e",
  "#7d7a85",
  "#9a7a66",
  "#9fb0c0",
  "#8c6f3a",
];
const ART: ReactNode[] = [
  // Kayu: dua gelondong
  <>
    <rect x="2" y="12" width="17" height="8" rx="4" fill="#8a5427" />
    <circle cx="18" cy="16" r="4" fill="#e6bd83" />
    <circle cx="18" cy="16" r="1.600" fill="none" />
    <rect x="4" y="4" width="15" height="8" rx="4" fill="#a4682f" />
    <circle cx="18" cy="8" r="4" fill="#e6bd83" />
    <circle cx="18" cy="8" r="1.600" fill="none" />
  </>,
  // Garam: gundukan kristal
  <>
    <path d="M2 20L9 8l4 5 3-4 6 11z" fill="#fff" />
    <path d="M9 8l-1 12M16 9l1 11" fill="none" strokeOpacity=".45" />
    <path
      d="M5 5l1.500 1.500L5 8 3.500 6.500zM15 2l1.500 1.500L15 5l-1.500-1.500z"
      fill="#fff"
    />
  </>,
  // Padi: setangkai bulir merunduk
  <>
    <path
      d="M7 22C8 13 11 7 18 4"
      fill="none"
      stroke="#4f6b1c"
      strokeWidth="2"
    />
    {[
      [17, 4.5, 30],
      [13, 5, -20],
      [17.5, 8.5, 60],
      [10, 8.5, -30],
      [14, 11.5, 50],
      [7.5, 12.5, -40],
      [11.5, 15.5, 45],
    ].map(([x, y, r]) => (
      <ellipse
        key={`${x}${y}`}
        cx={x}
        cy={y}
        rx="3.300"
        ry="1.800"
        transform={`rotate(${r} ${x} ${y})`}
        fill="#f4c430"
      />
    ))}
  </>,
  // Cengkih: paku berkepala empat
  <>
    <path d="M10.500 11h3l-.7 11h-1.600z" fill="#8b2f1d" />
    <path
      d="M7 9l-4-3 5-.5L9 1l3 3.500L15 1l1 4.500 5 .5-4 3-2 3.500H9z"
      fill="#b8442b"
    />
    <circle cx="12" cy="6.500" r="2.900" fill="#f0a08a" />
  </>,
  // Pala: buah terbelah dengan fuli merah
  <>
    <path
      d="M12 2c6 0 10 4.500 10 10.500S17.500 22 12 22 2 18.500 2 12.500 6 2 12 2z"
      fill="#f7d584"
    />
    <ellipse cx="12" cy="13" rx="5.500" ry="6.500" fill="#6b3a1e" />
    <path
      d="M8 9c2 2 1 4 2.500 6M12.500 6.800c0 3 1.500 5 .5 8M16 9c-1 2 0 4-1.500 7"
      fill="none"
      stroke="#e2402c"
      strokeWidth="1.900"
    />
  </>,
  // Batu: balok pahatan ditumpuk (cuma di Jagat Rempah)
  <>
    <path d="M2 13h9v8H2zM12 13h10v8H12z" fill="#a9a196" />
    <path d="M6 5h11v8H6z" fill="#c9c2b6" />
    <path
      d="M8 7.500h4M4 16h3M15 16h4"
      fill="none"
      stroke="#fff"
      strokeOpacity=".7"
    />
  </>,
  // Domba: bulu putih, muka gelap (cuma di Jagat Rempah)
  <>
    <path d="M8 17v5M16 17v5" fill="none" strokeWidth="2.400" />
    <path
      d="M6 18a4 4 0 0 1-2.500-7A4 4 0 0 1 7 5.500a5 5 0 0 1 8 0A4.200 4.200 0 0 1 20 11a4 4 0 0 1-2 7z"
      fill="#fff"
    />
    <path
      d="M15 8.500c2.500-2 6.500-1 7 1.500.3 2.500-1.500 5.500-3.500 5.500S15 12 15 8.500z"
      fill="#4a3a34"
    />
    <circle cx="19" cy="10.800" r=".7" fill="#fff" stroke="none" />
    <path
      d="M8 10q1.500 1.500 3 0M8.500 14q1.500 1.500 3 0"
      fill="none"
      strokeOpacity=".45"
    />
  </>,
  // Logam: batang tempa, beda warna (cuma di Jagat Rempah)
  ...[
    ["#8f9aa6", "#c9d3dc", "#a9b4bf"],
    ["#a8602c", "#e0a06a", "#c27c43"],
    ["#b9c7d6", "#ffffff", "#dbe4ee"],
    ["#d99a0b", "#ffe57a", "#f5c22c"],
  ].map(([dark, shine, mid]) => (
    <>
      <path d="M1.500 20.500L5 13h10l3.500 7.500z" fill={dark} />
      <path d="M5 13h10l-1 2.500H6z" fill={shine} />
      <path d="M8 12.500L11.500 5h8l3.500 7.500z" fill={mid} />
      <path d="M11.500 5h8l-1 2.500h-6z" fill={shine} />
    </>
  )),
  // Barang jadi: palu dan pahat, gong, cincin, kalung
  <>
    <path d="M10 9l2.500-2.500L22 17l-3 3z" fill="#a4682f" />
    <path d="M3 9l6-6 5 3-7.500 7.500z" fill="#a9b4bf" />
    <path d="M3 21l1-5 5-5 2 2-5 5z" fill="#c9d3dc" />
  </>,
  <>
    <path
      d="M3 22V4h18v18M3 4l-1-2M21 4l1-2"
      fill="none"
      stroke="#8a4a22"
      strokeWidth="2.400"
    />
    <path d="M9 4v3M15 4v3" fill="none" />
    <circle cx="12" cy="13.500" r="6.500" fill="#d98a3a" />
    <circle cx="12" cy="13.500" r="2.200" fill="#ffd9a0" />
  </>,
  <>
    <circle
      cx="12"
      cy="15"
      r="6"
      fill="none"
      stroke="#2a1c12"
      strokeWidth="4.400"
    />
    <circle
      cx="12"
      cy="15"
      r="6"
      fill="none"
      stroke="#dbe4ee"
      strokeWidth="2.200"
    />
    <path d="M8.500 4.500L10.500 2h3l2 2.500L12 9z" fill="#5fc7e8" />
  </>,
  <>
    <path
      d="M3 3C3 12 7 16 12 16S21 12 21 3"
      fill="none"
      stroke="#2a1c12"
      strokeWidth="4"
    />
    <path
      d="M3 3C3 12 7 16 12 16S21 12 21 3"
      fill="none"
      stroke="#f5c22c"
      strokeWidth="2"
    />
    <path d="M12 14l3.500 4L12 22.500 8.500 18z" fill="#e2402c" />
  </>,
  // Kain batik terlipat, dan arca duduk
  <>
    <path d="M3 5h14l4 4v11H7l-4-4z" fill="#3f6f9e" />
    <path d="M3 5l4 4h14M7 9v11" fill="none" />
    <path
      d="M10 12.500l2 2-2 2-2-2zM17 12.500l2 2-2 2-2-2zM13.500 9.500l1.500 1.500M13.500 19.500l1.500-1.500"
      fill="#f3d9a0"
      stroke="#f3d9a0"
      strokeWidth=".8"
    />
  </>,
  <>
    <path d="M4 18.500h16V22H4z" fill="#8c8478" />
    <path
      d="M5 18.500q-.5-4 3.500-4.500L8 10h8l-.5 4q4 .5 3.500 4.500z"
      fill="#b5ad9f"
    />
    <path
      d="M12 1l2 2.500q2.500 1 2.500 4T12 11.500 7.500 10.500 7.500 7.500t2.500-4z"
      fill="#c9c2b6"
    />
    <path
      d="M9.700 7.500h1.300M13 7.500h1.300M10.800 9.500h2.400M9 15.500h6"
      fill="none"
    />
  </>,
];
export const Ink = ({ g }: { g: number }) => (
  <g
    stroke="#2a1c12"
    strokeWidth="1.300"
    strokeLinejoin="round"
    strokeLinecap="round"
  >
    {khasOf(g)?.icon ?? ART[rupa(g)]}
  </g>
);
export const GoodIcon = ({
  g,
  label = false,
}: {
  g: number;
  label?: boolean;
}) => (
  <svg
    className="rp-good"
    viewBox="0 0 24 24"
    {...(label
      ? { role: "img", "aria-label": goodName(g) }
      : { "aria-hidden": true })}
  >
    <Ink g={g} />
  </svg>
);
/** Sapi: kawanan di papan dan sapi yang sudah jinak di Jagat Rempah */
export const SapiArt = () => (
  <g
    stroke="#2a1c12"
    strokeWidth="1.200"
    strokeLinejoin="round"
    strokeLinecap="round"
  >
    <path
      d="M5.500 15v6M9 16v5M14 16v5M17 15v6"
      fill="none"
      strokeWidth="2.200"
    />
    <path
      d="M3 9.500C3 7.500 5 7 7 7h9c2 0 3 1 3 3v4c0 2-1 3-3 3H6c-2 0-3-1-3-3z"
      fill="#c98a4b"
    />
    <path d="M7 7c0 3 1 5 3 5s3-2 2-5z" fill="#fff4e0" />
    <path d="M3 9.500C1.500 11 2 14 1.500 16" fill="none" />
    <path
      d="M16 5.500l6-.5c1 2 .5 6.500-2 7.500-2.500.5-4-3-4-7z"
      fill="#b57536"
    />
    <path d="M16.500 5.500L15 3M21 5l1.500-2.500" fill="none" />
    <path
      d="M18.500 10.500h3.500c0 2-1 2.500-2 2.500s-1.500-1-1.500-2.500z"
      fill="#fff4e0"
    />
  </g>
);
export const SapiIcon = () => (
  <svg className="rp-good" viewBox="0 0 24 24" aria-hidden="true">
    <SapiArt />
  </svg>
);
export const Koin = () => (
  <svg className="rp-good" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9 9h6v6H9z"
      fill="#c98f2c"
      fillRule="evenodd"
      stroke="#4a2f08"
      strokeWidth="1.400"
    />
  </svg>
);
/** "2 padi, 1 garam" sebagai ikon */
export const Pile = ({
  goods,
  have,
}: {
  goods: Goods;
  /** Kalau diisi, barang yang masih kurang ditandai merah */ have?: Goods;
}) => (
  <span className="rp-pile">
    {deret(goods.length).map(
      (g) =>
        goods[g] > 0 && (
          <i
            key={g}
            className={have && (have[g] ?? 0) < goods[g] ? "lack" : ""}
          >
            <GoodIcon g={g} label />
            <b>x{goods[g]}</b>
          </i>
        ),
    )}
  </span>
);

const HEX = Array.from({ length: 6 }, (_, k) => {
  const a = (Math.PI / 3) * k - Math.PI / 2;
  return [Math.cos(a), Math.sin(a)];
});
export const hex = (x: number, y: number, r: number) =>
  HEX.map(
    ([dx, dy]) => `${(x + dx * r).toFixed(3)},${(y + dy * r).toFixed(3)}`,
  ).join(" ");

/** Angka dadu di atas petak; batang di bawahnya menunjukkan seberapa sering keluar */
export function Token({ x, y, n }: { x: number; y: number; n: number }) {
  const k = chance(n);
  return (
    <g
      className={`rp-token${k === 5 ? " hot" : ""}`}
      transform={`translate(${x} ${y})`}
    >
      <rect x="-.340" y="-.260" width=".68" height=".56" rx=".16" />
      <text y=".12">{n}</text>
      {Array.from({ length: k }, (_, i) => (
        <rect
          key={i}
          className="pip"
          x={(i - k / 2) * 0.105 + 0.012}
          y=".185"
          width=".08"
          height=".06"
          rx=".02"
        />
      ))}
    </g>
  );
}
export const Mist = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <polygon points={hex(0, 0, 0.95)} fill="#8ea4b3" />
    <path
      d="M-.7.12a.2.2 0 0 1 .04-.4.27.27 0 0 1 .5-.1.23.23 0 0 1 .38.13.19.19 0 0 1 .05.37z"
      fill="#c9d6de"
    />
    <path
      d="M-.32.56a.19.19 0 0 1 .03-.37.28.28 0 0 1 .52-.08.22.22 0 0 1 .36.14.16.16 0 0 1 .04.31z"
      fill="#e2eaef"
    />
    <path
      d="M-.48-.52q.12-.09.24 0t.24 0 .24 0M-.62.36q.08-.06.16 0"
      fill="none"
      stroke="#e2eaef"
      strokeWidth=".05"
      strokeLinecap="round"
    />
  </g>
);
const CLOUD =
  "M-.62.2a.24.24 0 0 1 .03-.47.36.36 0 0 1 .64-.13.28.28 0 0 1 .47.16.23.23 0 0 1 .04.44z";
/** Kabut Jagat Rempah: satu hamparan awan, bukan petak berjajar. Lingkarannya saling menutup, jadi tepinya bergelombang; garis petaknya tetap samar supaya jaraknya bisa dihitung */
export const Curtain = ({
  cells,
}: {
  cells: { x: number; y: number; i: number }[];
}) => {
  const off = (i: number, k: number) => ((i * 73 + k * 151) % 97) / 97 - 0.5;
  const row = (k: number, color: string, every: number) => (
    <g fill={color}>
      {cells.map(
        ({ x, y, i }) =>
          (i * 7 + k * 3) % 5 < every && (
            <path
              key={i}
              d={CLOUD}
              transform={`translate(${x + off(i, k) * 0.9} ${y + off(i, k + 3) * 0.7}) scale(${(off(i, k + 5) > 0 ? 1 : -1) * (1.15 + off(i, k + 1) * 0.9)} ${1 + off(i, k + 1) * 0.7})`}
            />
          ),
      )}
    </g>
  );
  return (
    <>
      <g fill="#94a9b7">
        {cells.map(({ x, y, i }) => (
          <circle key={i} cx={x} cy={y} r="1.03" />
        ))}
      </g>
      {row(0, "#a9bbc7", 4)}
      {row(1, "#c2d0d9", 3)}
      {row(2, "#dbe5eb", 1)}
      <g className="rp-samar">
        {cells.map(({ x, y, i }) => (
          <polygon key={i} points={hex(x, y, 1)} />
        ))}
      </g>
    </>
  );
};
/** Petak yang masih tertutup kabut */
export const FogTile = ({
  x,
  y,
  id,
}: {
  x: number;
  y: number;
  id?: number;
}) => (
  <g className="rp-tile rp-fog" data-tile={id}>
    <Mist x={x} y={y} />
    <text x={x} y={y + 0.17}>
      ?
    </text>
  </g>
);
/** Kabut yang sedang menyingkap, sekali jalan */
export const Unfog = ({ x, y }: { x: number; y: number }) => (
  <g className="rp-unfog">
    <Mist x={x} y={y} />
  </g>
);
/** `bare`: tanpa angka, untuk papan yang menggambar angkanya di lapisan atas */
export function Tile({
  x,
  y,
  good,
  num,
  id,
  bare = false,
  mark = true,
}: {
  x: number;
  y: number;
  good: number;
  num: number;
  id?: number;
  bare?: boolean;
  /** Ikon barangnya; papan menggambarnya di lapisan atas bersama angkanya */ mark?: boolean;
}) {
  return (
    <g className="rp-tile" data-tile={id}>
      <polygon
        points={hex(x, y, 0.95)}
        fill={khasOf(good)?.land ?? LAND[rupa(good)]}
      />
      <path
        d={`M${x - 0.823} ${y + 0.3}V${y + 0.475}L${x} ${y + 0.95}L${x + 0.823} ${y + 0.475}V${y + 0.3}L${x} ${y + 0.775}z`}
        fill="#10141c"
        fillOpacity=".13"
      />
      <path
        d={`M${x - 0.79} ${y - 0.43}L${x} ${y - 0.885}L${x + 0.79} ${y - 0.43}`}
        fill="none"
        stroke="#fff"
        strokeOpacity=".4"
        strokeWidth=".05"
        strokeLinecap="round"
      />
      <g transform={`translate(${x} ${y})`}>
        <Scene good={good} id={id} />
      </g>
      {mark && <Badge x={x} y={y} good={good} />}
      {!bare && <Token x={x} y={y + 0.32} n={num} />}
    </g>
  );
}
/** Ikon barang kecil di atas angkanya: pemandangannya sudah bercerita, ini cuma penegas waktu papannya kecil */
export const Badge = ({
  x,
  y,
  good,
}: {
  x: number;
  y: number;
  good: number;
}) => (
  <g className="rp-badge" transform={`translate(${x} ${y - 0.11})`}>
    <circle r=".2" />
    <g transform="translate(-.15 -.15) scale(.0125)">
      <Ink g={good} />
    </g>
  </g>
);
export const Crop = ({
  x,
  y,
  good,
}: {
  x: number;
  y: number;
  good: number;
}) => (
  <g transform={`translate(${x - 0.31} ${y - 0.72}) scale(.0258)`}>
    <Ink g={good} />
  </g>
);
/** Kampung panggung; bandar punya atap bertingkat dan bendera */
export function Town({
  x,
  y,
  seat,
  big = false,
  top = false,
  ghost = false,
  fresh = false,
  job,
  famed = false,
}: {
  x: number;
  y: number;
  seat: number;
  big?: boolean;
  /** Keraton */ top?: boolean;
  /** Jurusan kampung di Jagat Rempah */ job?: "bengkel" | "benteng";
  /** Bengkel ternama */ famed?: boolean;
  ghost?: boolean;
  fresh?: boolean;
}) {
  const skin = villageOf(useSkin(seat)?.kampung);
  return (
    <g
      className={`rp-town${ghost ? " ghost" : ""}${fresh ? " fresh" : ""}`}
      transform={`translate(${x} ${y}) scale(.86)`}
      style={{ fill: `var(--s${seat})` }}
    >
      <g className="body">
        {job === "benteng" ? (
          <>
            <path d="M-.28.3V-.36H-.2V-.26H-.08V-.36H.08V-.26H.2V-.36H.28V.3z" />
            <path
              className="door"
              d="M-.08.3V.08Q0-.04.08.08V.3zM-.04-.17H.04V-.05H-.04z"
            />
            <path className="mast" d="M0-.36V-.66M0-.66L.22-.59 0-.52" />
          </>
        ) : job === "bengkel" ? (
          <>
            <path d="M-.34.28V-.04H.34V.28z" />
            <path d="M-.44 0L-.2-.3H.2L.44 0z" />
            <path d="M.14-.24V-.52H.28V-.1z" />
            <path
              className="door"
              d="M-.22.22H.14L.08.14H.02V.07H.16V.01H-.14Q-.16.07-.24.08L-.1.11V.14H-.16z"
            />
            <circle className="gold" cx=".21" cy="-.62" r=".07" />
            {famed && (
              <path
                className="gold"
                transform="translate(-.14 -.5)"
                d="M0-.22.06-.07.22-.06.1.04.14.19 0 .1-.14.19-.1.04-.22-.06-.06-.07z"
              />
            )}
          </>
        ) : top ? (
          <>
            <path d="M-.56.32V.02H.56V.32z" />
            <path d="M-.68.05C-.46-.05-.38-.14-.34-.26H.34C.38-.14.46-.05.68.05z" />
            <path d="M-.3-.24V-.36H.3V-.24z" />
            <path
              d="M-.42-.34C-.24-.44-.1-.62 0-.84.1-.62.24-.44.42-.34z"
              className="gold"
            />
            <path
              className="door"
              d="M-.1.32V.1H.1V.32zM-.4.24V.12H-.26V.24zM.26.24V.12H.4V.24z"
            />
            <path className="mast" d="M0-.84V-1.04" />
            <circle className="gold" cy="-1.06" r=".07" />
          </>
        ) : skin ? (
          <g
            dangerouslySetInnerHTML={{ __html: big ? skin.big : skin.small }}
          />
        ) : big ? (
          <>
            <path d="M-.36.3V-.02L-.46-.02C-.3-.1-.22-.2-.2-.32H.2C.22-.2.3-.1.46-.02L.36-.02V.3z" />
            <path d="M-.3-.3C-.16-.38-.06-.5 0-.64.06-.5.16-.38.3-.3z" />
            <path className="door" d="M-.08.3V.08H.08V.3z" />
            <path className="mast" d="M0-.64V-.86M0-.86L.2-.79 0-.72" />
          </>
        ) : (
          <>
            <path d="M-.22.26V.02H.22V.26z" />
            <path d="M-.36.06C-.22-.04-.24-.2-.3-.32-.1-.2.1-.2.3-.32.24-.2.22-.04.36.06z" />
            <path className="door" d="M-.06.26V.1H.06V.26z" />
          </>
        )}
      </g>
      {fresh && (
        <g className="rp-debu" aria-hidden="true">
          {[-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((dx) => (
            <circle
              key={dx}
              cx={dx * 0.5}
              cy=".28"
              r=".11"
              style={{ "--dx": `${dx * 1.3}px` } as CSSProperties}
            />
          ))}
        </g>
      )}
    </g>
  );
}
/** Jalur di darat berupa jalan, di laut berupa lintasan perahu */
export function Route({
  a,
  b,
  seat,
  sea,
  ghost = false,
  fresh = false,
  boat = false,
  bridge,
}: {
  /** Jagat Rempah: jalur laut berupa jembatan */ bridge?: "kayu" | "besi";
  a: { x: number; y: number };
  b: { x: number; y: number };
  seat: number;
  sea: boolean;
  ghost?: boolean;
  fresh?: boolean;
  boat?: boolean;
}) {
  const p = (t: number) =>
      `${(a.x + (b.x - a.x) * t).toFixed(3)} ${(a.y + (b.y - a.y) * t).toFixed(3)}`,
    d = `M${p(0.17)}L${p(0.83)}`;
  return (
    <g
      className={`rp-route${sea ? " sea" : ""}${sea && bridge ? ` bridge ${bridge}` : ""}${ghost ? " ghost" : ""}${fresh ? " fresh" : ""}`}
      style={{ stroke: `var(--s${seat})` }}
    >
      <path className="edge" d={d} />
      <path d={d} />
      {sea && bridge && <path className="planks" d={d} />}
      {sea && boat && (
        <g transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`}>
          <path
            className="boat"
            d="M-.24.04H.24L.14.18H-.14zM.02 0V-.3L.2-.02z"
            style={{ fill: `var(--s${seat})` }}
          />
        </g>
      )}
    </g>
  );
}
/** Letaknya lewat style, supaya CSS bisa membuatnya berlayar dari petak lama ke petak baru */
export const Pirate = ({
  x,
  y,
  away = false,
  seat,
}: {
  x: number;
  y: number;
  away?: boolean;
  /** Jagat Rempah: disewa pemain ini */ seat?: number;
}) => (
  <g
    className={`rp-pirate${away ? " away" : ""}`}
    style={{ transform: `translate(${x}px, ${y}px)` }}
  >
    {seat !== undefined && (
      <circle r=".52" style={{ fill: `var(--s${seat})` }} />
    )}
    <circle r=".43" />
    <path className="hull" d="M-.3.1H.3L.19.27H-.19z" />
    <path
      className="sail"
      d="M-.02.06V-.32C.16-.27.24-.12.22.06zM-.06.06V-.2C-.18-.14-.24-.04-.24.06z"
    />
  </g>
);
