import { useLayoutEffect, useRef } from "react";
import type { RoomView, XoxView } from "../../server/src/protocol";
import { act, oops } from "./net";
import {
  away,
  calm,
  clamp,
  Frame,
  lastLine,
  Timer,
  TopBar,
  useViewport,
} from "./parts";
import "./xox.css";

const Mark = ({ p }: { p: number }) => (
  <svg viewBox="0 0 40 40" className={`mk p${p}`} aria-hidden="true">
    {p ? (
      <circle cx="20" cy="20" r="11.500" />
    ) : (
      <path d="M9 9l22 22M31 9L9 31" />
    )}
  </svg>
);

export function Xox({ view, game }: { view: RoomView; game: XoxView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const wide = game.mode === "luas";
  const room = portrait
    ? Math.min(w - 24, h - 290)
    : Math.min(h - (h < 480 ? 130 : 200), w * 0.6);
  const b = game.bounds,
    cols = b.x1 - b.x0 + 1,
    rows = b.y1 - b.y0 + 1;
  const cell = wide ? clamp(40, room / 11, 56) : (room - 16) / 3;
  const box = useRef<HTMLDivElement>(null);
  const prev = useRef({ x0: b.x0, y0: b.y0, n: 0 });
  const last = game.moves.at(-1);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !wide) return;
    const p = prev.current;
    // Papan tumbuh ke kiri atau atas: geser gulungan supaya petak yang dilihat tidak loncat
    el.scrollLeft += (p.x0 - b.x0) * cell;
    el.scrollTop += (p.y0 - b.y0) * cell;
    if (!p.n)
      el.scrollTo(
        (-b.x0 + 0.5) * cell - el.clientWidth / 2,
        (-b.y0 + 0.5) * cell - el.clientHeight / 2,
      );
    prev.current = { x0: b.x0, y0: b.y0, n: Math.max(1, game.moves.length) };
    if (!last) return;
    const x = (last.x - b.x0) * cell,
      y = (last.y - b.y0) * cell;
    const out =
      x < el.scrollLeft + cell ||
      y < el.scrollTop + cell ||
      x > el.scrollLeft + el.clientWidth - 2 * cell ||
      y > el.scrollTop + el.clientHeight - 2 * cell;
    if (out)
      el.scrollTo({
        left: x - el.clientWidth / 2,
        top: y - el.clientHeight / 2,
        behavior: calm() ? "auto" : "smooth",
      });
  }, [game.moves.length, last?.x, last?.y, b.x0, b.y0, cell, wide]);

  const mine = game.turn === view.you;
  const seat = (p: number) => view.seats.find((s) => s.id === game.ids[p]);
  const at = new Map(game.moves.map((m) => [`${m.x},${m.y}`, m.p]));
  const won = new Set(game.line.map(([x, y]) => `${x},${y}`));
  const fading = game.fading?.join();
  const status = game.winner
    ? "Permainan selesai"
    : mine
      ? "Giliran kamu"
      : game.turn
        ? `Giliran ${seat(game.ids.indexOf(game.turn))?.name}`
        : "Papan berikutnya sebentar lagi";
  const hint = lastLine(view);
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="xox">
        <TopBar view={view} />
        <div className="xo-top">
          {[0, 1].map((p) => (
            <div key={p} className={game.turn === game.ids[p] ? "active" : ""}>
              <div className="plate" data-seat={seat(p)?.id}>
                <Mark p={p} />
                <span className="who">
                  {seat(p)?.name}
                  {away(seat(p))}
                </span>
                {game.target > 1 && <b>{game.score[p]}</b>}
                {game.turn === game.ids[p] && <Timer game={game} />}
              </div>
            </div>
          ))}
        </div>
        <div
          className={`xo-box${wide ? " wide" : ""}`}
          ref={box}
          style={{
            width: wide
              ? Math.min(portrait ? w - 24 : w - 48, cols * cell)
              : room,
            height: wide ? Math.min(room, rows * cell) : room,
          }}
        >
          <div
            className="xo-grid"
            style={{
              gridTemplate: `repeat(${rows}, ${cell}px) / repeat(${cols}, ${cell}px)`,
            }}
          >
            {Array.from({ length: rows * cols }, (_, i) => {
              const x = b.x0 + (i % cols),
                y = b.y0 + Math.floor(i / cols),
                k = `${x},${y}`,
                p = at.get(k);
              return (
                <button
                  key={k}
                  className={`${won.has(k) ? "won" : ""}${last && k === `${last.x},${last.y}` ? " last" : ""}${k === fading ? " fade" : ""}${mine && p === undefined ? " can" : ""}`}
                  aria-label={`Baris ${y - b.y0 + 1} kolom ${x - b.x0 + 1}${p === undefined ? "" : p ? ", O" : ", X"}`}
                  onClick={() =>
                    mine
                      ? p === undefined && act({ t: "put", x, y })
                      : oops("Belum giliran kamu")
                  }
                >
                  {p !== undefined && <Mark p={p} />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="say" aria-live="polite">
          <strong>{status}</strong>
          <span>
            {fading && mine
              ? "Tanda yang pudar akan hilang"
              : hint === "Ronde dimulai"
                ? wide
                  ? "5 berjajar menang"
                  : `Duluan ${game.target} poin menang`
                : hint}
          </span>
        </div>
      </div>
    </Frame>
  );
}
