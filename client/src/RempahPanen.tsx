// Petak yang panen: menyala, tanamannya membesar, dan angka +n naik.
// Tiap bagian jadi lembar kecil sendiri di atas papan. Kalau digambar di dalam papan, seluruh papan ikut digambar ulang tiap langkah,
// dan itu yang membuat patah-patah waktu 20 petak lebih panen sekaligus. Keadaannya juga di luar React papan, supaya papannya tidak dihitung ulang.
import { useSyncExternalStore, type CSSProperties } from "react";
import type { GameEvent, RempahView } from "../../server/src/protocol";
import { gridOf } from "../../server/src/rempah-map";
import { viewOf } from "./RempahCamera";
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

/** Setengah lebar lembar kecilnya, dalam satuan papan */
const R = 1.1;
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
  if (!now.length) return null;
  const view = viewOf(game.map),
    GRID = gridOf(game.map.size),
    at = (x: number, y: number): CSSProperties => ({
      left: (x - view.x - R) * u,
      top: (y - view.y - R) * u,
      width: 2 * R * u,
      height: 2 * R * u,
    }),
    box = `${-R} ${-R} ${2 * R} ${2 * R}`,
    tiles = [...new Set(now.map((g) => g.tile))];
  return (
    <div className="rp-panenan" aria-hidden="true">
      {tiles.map((t) => {
        const c = GRID.cells[t],
          mine = now.filter((g) => g.tile === t),
          good = game.map.good[t];
        return (
          <div key={t} style={at(c.x, c.y)}>
            {good >= 0 && (
              <>
                <svg className="rp-hot" viewBox={box}>
                  <polygon points={hex(0, 0, 0.93)} />
                </svg>
                <svg className="rp-crop" viewBox={box}>
                  <Crop x={0} y={0} good={good} />
                </svg>
              </>
            )}
            <svg className="rp-plus" viewBox={box}>
              {mine.map((g, k) => (
                <text
                  key={k}
                  x={k % 3 ? (k % 3 === 1 ? -0.5 : 0.5) : 0}
                  y={-0.12 - (k > 2 ? 0.42 : 0)}
                  style={{ fill: `var(--s${seatOf(g.p)})` }}
                >
                  +{g.n}
                </text>
              ))}
            </svg>
          </div>
        );
      })}
      {/* Kampung yang ikut panen bersorak */}
      {game.towns
        .filter((t) =>
          now.some(
            (g) => g.p === t.p && GRID.verts[t.v].cells.includes(g.tile),
          ),
        )
        .map((t) => (
          <div key={`h${t.v}`} style={at(GRID.verts[t.v].x, GRID.verts[t.v].y)}>
            <svg className="rp-cheer" viewBox={box}>
              <circle r=".45" style={{ stroke: `var(--s${seatOf(t.p)})` }} />
            </svg>
          </div>
        ))}
    </div>
  );
}
