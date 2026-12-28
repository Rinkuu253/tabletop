// Empat musim di Jalur Rempah: penanda di pojok papan, lembar penjelasannya, warna tanah, dan yang melayang di langitnya.
import { memo, useEffect, useState, type ReactNode } from "react";
import type { RempahView } from "../../server/src/protocol";
import {
  GOODS,
  gridOf,
  hasSea,
  SEASON_IDS,
  seasonLen,
  SEASONS,
  type RempahMap,
  type Season,
  type SeasonId,
  type SizeId,
} from "../../server/src/rempah-map";
import { Modal } from "./Modal";
import { GoodIcon, hex } from "./rempahart";
import { still } from "./still";
import "./rempah.css";

const INK = {
  stroke: "#1b1512",
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const PETALS = [0, 72, 144, 216, 288];
const ART: Record<SeasonId, ReactNode> = {
  semi: (
    <>
      {PETALS.map((a) => (
        <ellipse
          key={a}
          cx="24"
          cy="13"
          rx="7"
          ry="9.500"
          transform={`rotate(${a} 24 24)`}
          fill="#f79ac0"
          {...INK}
        />
      ))}
      <circle cx="24" cy="24" r="5.500" fill="#ffd34d" {...INK} />
    </>
  ),
  panas: (
    <>
      <path
        d="M24 2v7M24 39v7M2 24h7M39 24h7M8.500 8.500l5 5M34.500 34.500l5 5M8.500 39.500l5-5M34.500 13.500l5-5"
        fill="none"
        {...INK}
        strokeWidth="3.600"
      />
      <circle cx="24" cy="24" r="11" fill="#ffb52e" {...INK} />
    </>
  ),
  gugur: (
    <>
      <path d="M24 45V27" fill="none" {...INK} strokeWidth="3.200" />
      <path
        d="M24 3l4.500 8 6-3-1 9 9 0-5 7 4 5-12 3-5.500 4L18.500 32l-12-3 4-5-5-7 9 0-1-9 6 3z"
        fill="#e8742c"
        {...INK}
      />
      <path
        d="M24 34V15M24 25l-8-5M24 25l8-5"
        fill="none"
        {...INK}
        strokeWidth="1.500"
      />
    </>
  ),
  salju: (
    <>
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a} 24 24)`} fill="none">
          <path
            d="M24 4v40M18 7l6 6 6-6M18 41l6-6 6 6"
            stroke="#1b1512"
            strokeWidth="6.400"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      {[0, 60, 120].map((a) => (
        <path
          key={a}
          transform={`rotate(${a} 24 24)`}
          d="M24 4v40M18 7l6 6 6-6M18 41l6-6 6 6"
          fill="none"
          stroke="#a9dcff"
          strokeWidth="3.200"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </>
  ),
};
/** Gambar untuk ubin lobby: keempat musim sekaligus */
export const YEAR_ART = (
  <>
    {SEASON_IDS.map((id, i) => (
      <g
        key={id}
        transform={`translate(${(i % 2) * 24} ${i > 1 ? 24 : 0}) scale(.47)`}
      >
        {ART[i > 1 ? SEASON_IDS[5 - i] : id]}
      </g>
    ))}
  </>
);
export const SeasonPic = ({ id }: { id: SeasonId }) => (
  <svg className="rp-pic" viewBox="0 0 48 48" aria-hidden="true">
    {ART[id]}
  </svg>
);

const names = (list: number[]) =>
  list
    .map((g) => GOODS[g].toLowerCase())
    .join(", ")
    .replace(/, ([^,]+)$/, list.length > 2 ? ", dan $1" : " dan $1");
const until = (s: Season) =>
  s.left === 1 ? "Panen Akbar" : `${s.left - 1} putaran lagi Panen Akbar`;
/** Kalimat singkat untuk pengumuman waktu musim berganti */
export const seasonNews = (id: SeasonId, size: SizeId) =>
  `${cap(names(SEASONS[id].double))} panen dobel${SEASONS[id].dead.length ? `, ${names(SEASONS[id].dead)} tidak panen` : ""}. ${SEASONS[id].perk(hasSea(size))}`;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const Effects = ({ id }: { id: SeasonId }) => (
  <span className="rp-panen">
    {SEASONS[id].double.map((g) => (
      <i key={g} className="x2">
        <GoodIcon g={g} />
        <b>x2</b>
      </i>
    ))}
    {SEASONS[id].dead.map((g) => (
      <i key={g} className="mati">
        <GoodIcon g={g} />
      </i>
    ))}
  </span>
);

/** Penanda di pojok papan. Ditekan untuk membaca setahun penuh */
export const SeasonPill = ({
  season,
  onOpen,
}: {
  season: Season;
  onOpen: () => void;
}) => (
  <button
    key={season.id}
    type="button"
    className={`rp-musim ${season.id}${season.left === 1 ? " akbar" : ""}`}
    onPointerDown={(e) => e.stopPropagation()}
    onClick={onOpen}
    aria-label={`Musim ${SEASONS[season.id].name}, ${until(season)}. Dobel: ${names(SEASONS[season.id].double)}. Tidak panen: ${names(SEASONS[season.id].dead) || "tidak ada"}`}
  >
    <SeasonPic id={season.id} />
    <span>
      <b>{SEASONS[season.id].name}</b>
      <small>
        {season.left === 1 ? "Panen Akbar!" : `${season.left - 1} putaran lagi`}
      </small>
    </span>
    <Effects id={season.id} />
  </button>
);

/** Setahun penuh, mulai dari musim sekarang */
export function Year({
  size,
  season,
}: {
  size: SizeId;
  season?: Season | null;
}) {
  const from = season ? SEASON_IDS.indexOf(season.id) : 0;
  return (
    <ul className="rp-tahun">
      {SEASON_IDS.map((_, i) => SEASON_IDS[(from + i) % 4]).map((id, i) => (
        <li key={id} className={`${id}${season && !i ? " on" : ""}`}>
          <SeasonPic id={id} />
          <div>
            <b>
              {SEASONS[id].name}
              {season && i < 2 && (
                <small>{i ? "berikutnya" : until(season)}</small>
              )}
            </b>
            <Effects id={id} />
            <p>{SEASONS[id].perk(hasSea(size))}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
export const AkbarText = ({ size }: { size: SizeId }) => (
  <p>
    <b>Panen Akbar</b> datang di putaran terakhir tiap musim, atau tiap{" "}
    {seasonLen(size)} putaran. Semua petak barang yang sedang dobel langsung
    panen tanpa dadu: kampung dapat 1, bandar 2. Yang tidak punya petaknya dapat
    2 koin.
  </p>
);

export function SeasonSheet({
  game,
  onClose,
}: {
  game: RempahView;
  onClose: () => void;
}) {
  return (
    <Modal label="Empat musim" onClose={onClose} className="info rp-sheet">
      <h2>
        Musim {SEASONS[game.season!.id].name.toLowerCase()}, lalu{" "}
        {SEASONS[game.season!.next].name.toLowerCase()}
      </h2>
      <Year size={game.map.size} season={game.season} />
      <AkbarText size={game.map.size} />
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

/** Hiasan kecil di tiap petak, dalam ukuran petak */
const DECO: Record<SeasonId, ReactNode> = {
  semi: (
    <>
      {[
        [-0.6, -0.2],
        [0.56, 0.12],
        [-0.46, 0.34],
        [0.5, -0.36],
        [0.16, 0.72],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r=".075" fill={i % 2 ? "#fff" : "#ff9cc4"} />
          <circle r=".03" fill="#ffc93d" />
        </g>
      ))}
    </>
  ),
  panas: (
    <path
      d="M-.72.1l.2.1.06.22M-.52.2l.18-.08M.7-.24l-.2.12-.02.2M.5-.12l-.16-.1M.2.8l-.02-.14.14-.08"
      fill="none"
      stroke="#7a4210"
      strokeOpacity=".5"
      strokeWidth=".04"
      strokeLinecap="round"
    />
  ),
  gugur: (
    <>
      {[
        [-0.62, -0.16, 20],
        [0.58, 0.2, 80],
        [-0.42, 0.42, 140],
        [0.48, -0.4, 200],
        [-0.1, 0.76, 30],
        [0.3, 0.6, 300],
      ].map(([x, y, a], i) => (
        <path
          key={i}
          transform={`translate(${x} ${y}) rotate(${a})`}
          d="M-.09 0Q0-.1.1 0 0 .1-.09 0z"
          fill={["#d9481c", "#f0a01e", "#a8361a"][i % 3]}
        />
      ))}
    </>
  ),
  salju: (
    <>
      <path
        d="M-.79-.43L0-.885.79-.43.79-.2C.62-.34.55-.28.42-.4.28-.52.2-.44 0-.6-.2-.44-.3-.52-.42-.4-.55-.28-.64-.34-.79-.2z"
        fill="#fff"
      />
      <path
        d="M-.79.43L0 .885.79.43V.3C.6.44.5.4.36.54.22.66.14.6 0 .7-.14.6-.24.66-.36.54-.5.4-.6.44-.79.3z"
        fill="#fff"
        fillOpacity=".9"
      />
    </>
  ),
};
/** Pergantian musim memudar selajur demi selajur dari kiri ke kanan. Lajurnya tegak supaya yang digambar ulang cuma sebagian kecil papan tiap saat; tidak ada yang bergeser, jadi tidak bikin pusing */
const LAJUR = 8,
  JEDA = 0.28,
  PUDAR = 0.9;
export const GANTI = (LAJUR - 1) * JEDA + PUDAR;
const lajur = (map: RempahMap) => {
  const { cells } = gridOf(map.size),
    on = cells.flatMap((c, i) => (map.good[i] >= 0 ? [{ ...c, i }] : [])),
    left = Math.min(...on.map((c) => c.x)),
    wide = Math.max(...on.map((c) => c.x)) - left + 0.01;
  return Array.from({ length: LAJUR }, (_, k) =>
    on.filter((c) => Math.floor(((c.x - left) / wide) * LAJUR) === k),
  );
};
const Tanah = ({
  map,
  id,
  move = "",
}: {
  map: RempahMap;
  id: SeasonId;
  move?: "" | "tiba" | "pergi";
}) => (
  <g className={`rp-tanah ${id}`}>
    {lajur(map).map((cs, k) => (
      <g
        key={k}
        className={move}
        style={
          move
            ? { animationDelay: `${k * JEDA}s`, animationDuration: `${PUDAR}s` }
            : undefined
        }
      >
        {cs.map((c) => (
          <g key={c.i}>
            <polygon points={hex(c.x, c.y, 0.95)} />
            <g transform={`translate(${c.x} ${c.y})`}>{DECO[id]}</g>
          </g>
        ))}
      </g>
    ))}
  </g>
);
/** Warna musim di atas tanah, di bawah angka petak. Waktu musimnya berganti, yang lama memudar sambil yang baru muncul. Kalau Gerakan latar diam, langsung berganti */
export const Ground = memo(({ map, id }: { map: RempahMap; id: SeasonId }) => {
  const [{ now, was }, set] = useState<{ now: SeasonId; was: SeasonId | null }>(
    { now: id, was: null },
  );
  // Disetel waktu menggambar, supaya musim barunya tidak sempat terlihat penuh satu kedipan
  if (now !== id) set({ now: id, was: still() ? null : now });
  useEffect(() => {
    if (!was) return;
    const t = setTimeout(
      () => set((x) => ({ ...x, was: null })),
      GANTI * 1000 + 100,
    );
    return () => clearTimeout(t);
  }, [was, now]);
  return (
    <>
      {was && <Tanah key={was} map={map} id={was} move="pergi" />}
      <Tanah key={now} map={map} id={now} move={was ? "tiba" : ""} />
    </>
  );
});

const FALL: Record<SeasonId, number> = {
  semi: 12,
  panas: 0,
  gugur: 14,
  salju: 26,
};
/** Kelopak, daun, atau salju yang melayang. Hiasan saja, dan cuma kalau tidak ada peristiwa yang sedang memakai langitnya */
export const SeasonSky = ({ id }: { id: SeasonId }) => (
  <div className={`rp-langit ${id}`} aria-hidden="true">
    {Array.from({ length: FALL[id] }, (_, i) => (
      <i
        key={i}
        style={{
          left: `${(i * 61) % 104}%`,
          top: `${(i * 43) % 94}%`,
          animationDelay: `${-((i * 37) % 100) / 7}s`,
          animationDuration: `${9 + ((i * 29) % 7)}s`,
          scale: `${0.7 + ((i * 17) % 10) / 14}`,
        }}
      />
    ))}
  </div>
);
