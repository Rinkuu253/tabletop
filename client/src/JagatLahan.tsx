// Lingkungan di Jagat Rempah: gambar petak kosongnya, salju dan pasir di petak barang, laut beku, sungai, dan penjelasannya
import { kata } from "./rasa";
import {
  DESERT_PAY,
  GUNUNG,
  GURUN,
  KUTUB,
  OASE,
  RIMBA,
  STAMINA,
  STEP,
} from "../../server/src/jagat-lingkungan";
import type { RempahView } from "../../server/src/protocol";
import { frozen } from "../../server/src/rempah-laut";
import { gridOf, type RempahMap } from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { hex } from "./rempahart";
import "./rempah.css";

const GROUND: Record<number, string> = {
  [KUTUB]: "#dcedf6",
  [GURUN]: "#ecc987",
  [GUNUNG]: "#8d8794",
  [RIMBA]: "#1f5c45",
  [OASE]: "#ecc987",
};
const Pine = ({
  x,
  y,
  s,
  c,
}: {
  x: number;
  y: number;
  s: number;
  c: string;
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-.04.3V.12H.04V.3z" fill="#3b2a1c" />
    <path
      d="M-.26.16L0-.2.26.16zM-.21-.04L0-.38.21-.04zM-.15-.22L0-.52.15-.22z"
      fill={c}
    />
  </g>
);
const Palm = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M0 .3Q.08 0 .02-.26"
      fill="none"
      stroke="#7a4d26"
      strokeWidth=".07"
    />
    <path
      d="M.02-.26Q-.2-.44-.38-.22-.18-.32.02-.26-.1-.56-.3-.5-.08-.48.02-.26.1-.56.3-.5.12-.46.02-.26.26-.42.4-.2.2-.32.02-.26z"
      fill="#3f9a52"
      stroke="#2c7440"
      strokeWidth=".04"
    />
  </g>
);
const SCENES: Record<number, React.ReactNode> = {
  [KUTUB]: (
    <>
      <path
        d="M-.66.34L-.44-.18-.28.06-.02-.56.2-.02.36-.26.66.34z"
        fill="#a9d3ea"
      />
      <path
        d="M-.02-.56L.2-.02.08.34H-.1zM-.44-.18L-.3.34H-.42zM.36-.26L.46.34H.32z"
        fill="#f7fcff"
      />
      <path
        d="M-.6.52l.24-.06.12.1.2-.12M.12.6l.2-.1.22.06"
        fill="none"
        stroke="#9cc7de"
        strokeWidth=".04"
      />
    </>
  ),
  [GURUN]: (
    <>
      <path
        d="M-.78.28Q-.4-.16 0 .12.36-.22.78.14V.42L0 .84-.78.42z"
        fill="#e0b266"
      />
      <path
        d="M-.78.28Q-.4-.16 0 .12-.24.18-.36.4M0 .12Q.36-.22.78.14.5.12.34.34"
        fill="none"
        stroke="#c7924a"
        strokeWidth=".04"
      />
      <path
        d="M.2-.14V-.5M.2-.26H.06V-.4M.2-.2H.34V-.36"
        fill="none"
        stroke="#5f8f4a"
        strokeWidth=".09"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="-.4" cy="-.4" r=".13" fill="#fff0b8" />
    </>
  ),
  [GUNUNG]: (
    <>
      <path
        d="M-.84.42L-.46-.3-.26-.04.06-.84.36-.16.52-.36.84.42 0 .86z"
        fill="#5f5a68"
      />
      <path
        d="M.06-.84L.36-.16.18.1.1-.14-.04.06zM-.46-.3L-.26-.04-.38.2-.44-.04zM.52-.36L.84.42.6.24z"
        fill="#79737f"
      />
      <path
        d="M.06-.84L.2-.52.08-.58-.02-.44-.08-.5zM-.46-.3L-.38-.18-.48-.14-.54-.16zM.52-.36L.6-.18.5-.2.44-.24z"
        fill="#fbfdff"
      />
    </>
  ),
  [RIMBA]: (
    <>
      <ellipse cy=".3" rx=".7" ry=".36" fill="#174a38" />
      {[
        [-0.44, -0.1, 0.95, "#2b7a55"],
        [0.42, -0.14, 1, "#2f8a58"],
        [-0.02, -0.18, 1.2, "#256b4d"],
        [-0.62, 0.22, 0.8, "#38966a"],
        [0.62, 0.24, 0.8, "#2b7a55"],
        [-0.24, 0.3, 1, "#2f8a58"],
        [0.24, 0.34, 0.95, "#38966a"],
      ].map(([x, y, s, c]) => (
        <Pine
          key={`${x}`}
          x={x as number}
          y={y as number}
          s={s as number}
          c={c as string}
        />
      ))}
      <path
        d="M-.6.5q.3-.12.6 0t.6 0"
        fill="none"
        stroke="#cfeee0"
        strokeOpacity=".4"
        strokeWidth=".07"
        strokeLinecap="round"
      />
    </>
  ),
  [OASE]: (
    <>
      <path
        d="M-.78.28Q-.4-.1 0 .1.36-.14.78.14V.42L0 .84-.78.42z"
        fill="#e0b266"
      />
      <ellipse cy=".26" rx=".48" ry=".24" fill="#7fbf6a" />
      <ellipse cy=".27" rx=".37" ry=".16" fill="#3bb3c9" />
      <path
        d="M-.18.26q.09-.06.18 0t.18 0"
        fill="none"
        stroke="#c8f3f7"
        strokeWidth=".03"
      />
      <Palm x={-0.4} y={-0.08} s={1} />
      <Palm x={0.4} y={-0.02} s={0.85} />
    </>
  ),
};
/** Petak kosong: tidak menghasilkan barang */
export const WildTile = ({
  x,
  y,
  kind,
  id,
}: {
  x: number;
  y: number;
  kind: number;
  id?: number;
}) => (
  <g className="rp-tile" data-tile={id}>
    <polygon points={hex(x, y, 0.97)} fill={GROUND[kind]} />
    <g className="rp-scene" transform={`translate(${x} ${y})`}>
      {SCENES[kind]}
    </g>
  </g>
);
/** Salju atau pasir di pinggir petak barang, supaya kelihatan masuk wilayah mana */
export const Rim = ({ x, y, kind }: { x: number; y: number; kind: number }) => (
  <g className="jg-rim">
    <polygon
      points={hex(x, y, 0.87)}
      fill="none"
      stroke={kind === KUTUB ? "#f2f9fd" : "#efca86"}
      strokeWidth=".2"
    />
    {kind === KUTUB ? (
      <path
        d={`M${x - 0.75} ${y - 0.36}L${x} ${y - 0.8}L${x + 0.75} ${y - 0.36}`}
        fill="none"
        stroke="#fff"
        strokeWidth=".17"
        strokeDasharray=".02 .2"
        strokeLinecap="round"
      />
    ) : (
      <path
        d={`M${x - 0.72} ${y + 0.42}L${x} ${y + 0.8}L${x + 0.72} ${y + 0.42}`}
        fill="none"
        stroke="#c7924a"
        strokeWidth=".05"
        strokeDasharray=".01 .13"
        strokeLinecap="round"
      />
    )}
  </g>
);
/** Laut beku di sekeliling kutub */
export const IceSea = ({ map }: { map: RempahMap }) => (
  <g className="jg-ice">
    {gridOf(map.size).cells.map(
      (c, i) =>
        map.island[i] === -1 &&
        map.terrain?.[i] === KUTUB && (
          <g key={i}>
            <polygon points={hex(c.x, c.y, 1.01)} />
            <path
              d={`M${c.x - 0.5} ${c.y - 0.2}l.3.14.1.3M${c.x - 0.2} ${c.y - 0.06}l.36-.22M${c.x + 0.2} ${c.y + 0.4}l.3-.16.14.1`}
            />
          </g>
        ),
    )}
  </g>
);
/** Sungai dari gunung sampai laut, lewat sisi petak */
export function Rivers({ map }: { map: RempahMap }) {
  const { edges, verts } = gridOf(map.size);
  // Ruasnya berurutan, tapi yang di tengah bisa masih tertutup kabut
  const d = (r: number[]) =>
    r
      .map(
        (e) =>
          `M${verts[edges[e].a].x} ${verts[edges[e].a].y}L${verts[edges[e].b].x} ${verts[edges[e].b].y}`,
      )
      .join("");
  return (
    <g className="jg-river">
      {(map.river ?? []).map(
        (r, i) =>
          r.length > 0 && (
            <g key={i}>
              <path className="bank" d={d(r)} />
              <path d={d(r)} />
              <path className="foam" d={d(r)} />
            </g>
          ),
      )}
    </g>
  );
}
/** Warna wilayah yang samar terlihat di atas kabut */
export const Haze = ({
  map,
  haze,
  streams,
}: {
  map: RempahMap;
  haze: { c: number; kind: number }[];
  /** Sisi sungai yang tertutup */ streams: number[];
}) => {
  const { cells, edges, verts } = gridOf(map.size);
  return (
    <>
      {streams.length > 0 && (
        <path
          className="jg-arus"
          d={streams
            .map(
              (e) =>
                `M${verts[edges[e].a].x} ${verts[edges[e].a].y}L${verts[edges[e].b].x} ${verts[edges[e].b].y}`,
            )
            .join("")}
        />
      )}
      {[KUTUB, GURUN].map((k) => (
        <g key={k} className={`jg-haze ${k === KUTUB ? "kutub" : "gurun"}`}>
          {haze
            .filter((h) => h.kind === k)
            .map(({ c }) => (
              <circle key={c} cx={cells[c].x} cy={cells[c].y} r="1.04" />
            ))}
        </g>
      ))}
    </>
  );
};
/** Jalur di sini digambar sebagai jembatan: di atas laut yang tidak beku */
export const spans = (map: RempahMap, e: number) =>
  gridOf(map.size).edges[e].cells.every((c) => map.island[c] < 0) &&
  !frozen(map, e);
export const hides = (map: RempahMap, c: number) =>
  !!map.terrain?.length &&
  gridOf(map.size).cells[c].near.some((d) => map.terrain![d] === RIMBA);

const hops = (step: number) => STAMINA / step;
export const LANDS: {
  kind: number;
  name: string;
  good: string;
  bad: string;
}[] = [
  {
    kind: GUNUNG,
    name: "Gunung",
    good: "Kampung di kakinya menyingkap kabut lebih jauh: semua petak di sekeliling petak yang menempel ikut terbuka.",
    bad: "Barisannya tidak bisa ditembus. Jalurmu harus memutar lewat ujungnya.",
  },
  {
    kind: RIMBA,
    name: "Rimba",
    good: "Perompak tidak bisa masuk ke rimba dan semua petak di sebelahnya, jadi kampung di situ lebih aman.",
    bad: "Jalur di tepi rimba butuh 1 kayu lagi.",
  },
  {
    kind: GURUN,
    name: "Gurun",
    good: `Kota di gurun membayar lebih mahal: +${DESERT_PAY.good} koin tiap barang, +${DESERT_PAY.ware} koin tiap barang jadi.`,
    bad: `Tidak ada padi, dan karavan cuma maju ${hops(STEP.gurun)} ruas tiap putaran di pasir.`,
  },
  {
    kind: OASE,
    name: "Oasis",
    good: `Di tepi oasis karavan maju ${hops(STEP.biasa)} ruas tiap putaran seperti biasa. Lewatkan jalurmu di sini.`,
    bad: "Tidak menghasilkan barang.",
  },
  {
    kind: KUTUB,
    name: "Kutub",
    good: "Tambangnya banyak. Jalur di atas laut beku cuma 1 kayu dan tidak bisa hancur kena badai.",
    bad: "Bandar dan keraton di petak kutub cuma panen 1, sama seperti kampung.",
  },
];
export const RIVER = {
  name: "Sungai",
  good: `Di jalur sepanjang sungai karavan maju ${hops(STEP.sungai)} ruas tiap putaran, dua kali lebih cepat. Padi di tepinya tahan musim panas.`,
  bad: "Jalur di atas sungai butuh jembatan: 1 kayu lagi.",
};

export function LandSheet({
  game,
  tile,
  onClose,
}: {
  game: RempahView;
  tile: number;
  onClose: () => void;
}) {
  const x = LANDS.find((l) => l.kind === game.map.terrain?.[tile]);
  if (!x) return null;
  return (
    <Modal label={x.name} onClose={onClose} className="info rp-sheet jg-sheet">
      <div className="jg-lahan">
        <svg viewBox="-1 -1 2 2" aria-hidden="true">
          <WildTile x={0} y={0} kind={x.kind} />
        </svg>
        <h2>
          {x.name} <small>tidak menghasilkan barang</small>
        </h2>
      </div>
      <ul className="jg-list">
        <li>
          <span>
            <b>Untungnya</b>
            <small>{kata(x.good)}</small>
          </span>
        </li>
        <li>
          <span>
            <b>Ruginya</b>
            <small>{kata(x.bad)}</small>
          </span>
        </li>
      </ul>
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
