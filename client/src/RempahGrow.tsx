// Pulau yang tumbuh: kampung makin ramai seiring jalurnya bertambah, rumahnya berasap, dan bandar didatangi kapal. Hiasan saja.
import type { CSSProperties } from "react";
import type { RempahView } from "../../server/src/protocol";
import { gridOf } from "../../server/src/rempah-map";
import type { Box } from "./RempahCamera";

const Palm = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path
      d="M0 .14Q.03.02.02-.1"
      fill="none"
      stroke="#8a5427"
      strokeWidth=".05"
    />
    <path
      d="M.02-.1C-.06-.2-.14-.16-.17-.08-.1-.11-.05-.1.02-.1zM.02-.1C.1-.2.18-.16.21-.08.14-.11.09-.1.02-.1zM.02-.1C-.02-.21.06-.26.12-.24.07-.2.05-.15.02-.1z"
      fill="#3f9a55"
    />
  </g>
);
const Hut = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-.09.11V-.01H.09V.11z" fill="#f3d9a4" />
    <path d="M-.14 0L0-.13.14 0z" fill="#b5562f" />
  </g>
);
const Crates = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} fill="#c98f52">
    <path d="M-.11.09V-.01h.11v.1zM0 .09V-.01h.11v.1zM-.055-.01v-.1h.11v.1z" />
  </g>
);

/** `level` = banyak jalur sendiri yang menempel di kampung itu */
export function Yard({
  x,
  y,
  big,
  level,
}: {
  x: number;
  y: number;
  big: boolean;
  level: number;
}) {
  if (level < 2 && !big) return null;
  return (
    <g className="rp-yard" transform={`translate(${x} ${y})`}>
      {(level >= 2 || big) && <Palm x={-0.36} y={0.04} />}
      {(level >= 3 || big) && <Hut x={0.34} y={0.14} />}
      {big && (
        <>
          <Hut x={-0.3} y={0.25} />
          <Crates x={0.06} y={0.4} />
        </>
      )}
    </g>
  );
}

export function Homes({
  view,
  game,
  u,
  seatOf,
}: {
  view: Box;
  game: RempahView;
  u: number;
  seatOf: (id: string) => number;
}) {
  const { verts, cells } = gridOf(game.map.size),
    { island } = game.map;
  return (
    <>
      {game.towns.map((t) => {
        const v = verts[t.v],
          land = v.cells.filter((c) => island[c] >= 0);
        // Bandar di tepi pulau dapat kapal tambat, di sisi yang menjauhi daratan
        let boat: { x: number; y: number } | null = null;
        if (t.big && land.length && land.length < 3) {
          const dx =
              v.x - land.reduce((a, c) => a + cells[c].x, 0) / land.length,
            dy = v.y - land.reduce((a, c) => a + cells[c].y, 0) / land.length,
            d = Math.hypot(dx, dy) || 1;
          boat = { x: (dx / d) * 0.72, y: (dy / d) * 0.72 };
        }
        return (
          <div
            key={t.v}
            className="rp-home"
            style={
              {
                left: (v.x - view.x) * u,
                top: (v.y - view.y) * u,
                "--u": `${u}px`,
                "--pc": `var(--s${seatOf(t.p)})`,
              } as CSSProperties
            }
          >
            <i />
            <i />
            {boat && (
              <svg
                viewBox="0 0 40 40"
                style={{ left: (boat.x - 0.28) * u, top: (boat.y - 0.3) * u }}
              >
                <path className="hull" d="M3 25h34l-6 10H10z" />
                <path
                  className="sail"
                  d="M19 23V3c10 4 14 12 13 20zM16 23V9C9 12 6 18 7 23z"
                />
              </svg>
            )}
          </div>
        );
      })}
    </>
  );
}
