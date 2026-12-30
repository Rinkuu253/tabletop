// Petak yang panen: menyala, tanamannya membesar, dan angka +n naik.
// Digambar di lembar sendiri di atas papan, supaya papannya tidak digambar ulang tiap langkah. Keadaannya juga di luar React papan.
// Semua nyala digabung jadi satu lembar dan semua angka satu lembar lagi: satu lembar tiap petak membuat GPU menumpuk ratusan lembar di akhir ronde.
import { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import type { GameEvent, RempahView } from "../../server/src/protocol";
import { gridOf } from "../../server/src/rempah-map";
import { viewOf, type Box } from "./RempahCamera";
import { Crop, hex } from "./rempahart";

export type Harvested = Extract<GameEvent, { t: "yield" }>["got"];
const KOSONG: Harvested = [];
let got = KOSONG;
const subs = new Set<() => void>();
const watch = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
/** Mulai menyalakan hasil panen; tanpa isi berarti padam */
export const panen = (x: Harvested = KOSONG) => {
  if (x === got) return;
  got = x;
  subs.forEach((f) => f());
};

/** Sampai sebanyak ini tanaman dan kampungnya bergerak sendiri-sendiri; lebih dari itu cukup nyala dan angkanya */
const RAMAI = 6,
  /** Ruang di sekitar petak untuk angka dan cincinnya, dalam satuan papan */ R = 1.3;

/** Bagian papan yang sedang terlihat, dalam satuan papan */
const terlihat = (u: number, view: Box): Box => {
  const s = document.querySelector(".rp-stage")?.getBoundingClientRect(),
    c = document.querySelector(".rp-cam")?.getBoundingClientRect();
  return s && c
    ? {
        x: view.x + (s.left - c.left) / u,
        y: view.y + (s.top - c.top) / u,
        w: s.width / u,
        h: s.height / u,
      }
    : view;
};

export function Panen({
  game,
  u,
  seatOf,
}: {
  game: RempahView;
  /** Piksel tiap satuan papan */ u: number;
  seatOf: (id: string) => number;
}) {
  const now = useSyncExternalStore(watch, () => got);
  // Sekali dihitung per panen: papannya boleh berubah selagi angkanya naik
  return useMemo(() => {
    const view = viewOf(game.map),
      GRID = gridOf(game.map.size),
      lihat = now.length ? terlihat(u, view) : view,
      tampak = ({ x, y }: { x: number; y: number }) =>
        x > lihat.x - 1 &&
        x < lihat.x + lihat.w + 1 &&
        y > lihat.y - 1 &&
        y < lihat.y + lihat.h + 1,
      list = now.filter((g) => tampak(GRID.cells[g.tile])),
      tiles = [...new Set(list.map((g) => g.tile))];
    if (!tiles.length) return null;
    const towns = game.towns.filter(
      (t) =>
        tampak(GRID.verts[t.v]) &&
        now.some((g) => g.p === t.p && GRID.verts[t.v].cells.includes(g.tile)),
    );
    const sheet = (x: number, y: number, w: number, h: number) => ({
      viewBox: `${x} ${y} ${w} ${h}`,
      style: {
        left: (x - view.x) * u,
        top: (y - view.y) * u,
        width: w * u,
        height: h * u,
      } as CSSProperties,
    });
    const xs = tiles.map((t) => GRID.cells[t].x),
      ys = tiles.map((t) => GRID.cells[t].y),
      x = Math.min(...xs) - R,
      y = Math.min(...ys) - R,
      all = sheet(x, y, Math.max(...xs) + R - x, Math.max(...ys) + R - y),
      sepi = tiles.length <= RAMAI;
    return (
      <div
        className="rp-panenan"
        aria-hidden="true"
        style={{ "--u": `${u}px` } as CSSProperties}
      >
        <svg className="rp-hot" {...all}>
          {tiles
            .filter((t) => game.map.good[t] >= 0)
            .map((t) => (
              <polygon
                key={t}
                points={hex(GRID.cells[t].x, GRID.cells[t].y, 0.93)}
              />
            ))}
        </svg>
        {sepi &&
          tiles
            .filter((t) => game.map.good[t] >= 0)
            .map((t) => {
              const c = GRID.cells[t];
              return (
                <svg
                  key={t}
                  className="rp-crop"
                  {...sheet(c.x - 1.1, c.y - 1.1, 2.2, 2.2)}
                >
                  <Crop x={c.x} y={c.y} good={game.map.good[t]} />
                </svg>
              );
            })}
        {/* Kampung yang ikut panen bersorak */}
        {sepi &&
          towns.map((t) => {
            const v = GRID.verts[t.v];
            return (
              <svg
                key={`h${t.v}`}
                className="rp-cheer"
                {...sheet(v.x - 0.7, v.y - 0.7, 1.4, 1.4)}
              >
                <circle
                  cx={v.x}
                  cy={v.y}
                  r=".45"
                  style={{ stroke: `var(--s${seatOf(t.p)})` }}
                />
              </svg>
            );
          })}
        <svg className="rp-plus" {...all}>
          {tiles.flatMap((t) =>
            list
              .filter((g) => g.tile === t)
              .map((g, k) => (
                <text
                  key={`${t}-${k}`}
                  x={GRID.cells[t].x + (k % 3 ? (k % 3 === 1 ? -0.5 : 0.5) : 0)}
                  y={GRID.cells[t].y - 0.12 - (k > 2 ? 0.42 : 0)}
                  style={{ fill: `var(--s${seatOf(g.p)})` }}
                >
                  +{g.n}
                </text>
              )),
          )}
        </svg>
      </div>
    );
  }, [now, u]);
}
