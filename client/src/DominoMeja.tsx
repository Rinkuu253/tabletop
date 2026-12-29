// Kerangka meja domino bertaruh (QiuQiu dan Ceme): batu, kursi, dan susunan di layar.
import type { CSSProperties, ReactNode } from "react";
import type { Domino, GameView, RoomView } from "../../server/src/protocol";
import { Stone } from "./domino";
import {
  around,
  away,
  clamp,
  Frame,
  Timer,
  TopBar,
  useViewport,
} from "./parts";
import "./poker.css";
import "./domino.css";

/** Deretan batu; yang tertutup digambar punggungnya. `gap` memisahkan dua pasang */
export function Tiles({
  tiles,
  count = tiles.length,
  pairs = false,
  label,
}: {
  tiles: Domino[];
  count?: number;
  pairs?: boolean;
  label: string;
}) {
  return (
    <div
      className={`dom-row${pairs && tiles.length === 4 ? " pairs" : ""}`}
      role="img"
      aria-label={
        tiles.length
          ? `${label}: ${tiles.map((d) => `${d.a}-${d.b}`).join(", ")}`
          : count
            ? `${label}: ${count} batu tertutup`
            : label
      }
    >
      {Array.from({ length: count }, (_, i) => {
        const d = tiles[i];
        return (
          <span
            key={d?.id ?? `tutup-${i}`}
            className={`dom${d ? "" : " closed"}`}
            style={{ "--i": i } as CSSProperties}
          >
            {d && <Stone a={d.a} b={d.b} />}
          </span>
        );
      })}
    </div>
  );
}

/** Satu kursi: batu, keterangan, lalu pelat nama dan chip */
export function Spot({
  view,
  game,
  id,
  chips,
  small,
  dealer,
  active,
  className = "",
  children,
}: {
  view: RoomView;
  game: GameView;
  id: string;
  chips: number;
  small: boolean;
  dealer: boolean;
  active: boolean;
  className?: string;
  children: ReactNode;
}) {
  const seat = view.seats.find((s) => s.id === id);
  return (
    <section
      className={`bj-player${small ? " mini-cards" : ""}${active ? " active" : ""} ${className}`}
      data-seat={id}
    >
      {children}
      <div className="plate">
        {dealer && (
          <span className="btn-d" title="Bandar">
            B
          </span>
        )}
        <span className="who">
          {seat?.name}
          {away(seat)}
        </span>
        <b>{chips}</b>
        {active && <Timer game={game} />}
      </div>
    </section>
  );
}

/** Lawan di atas atau di samping, papan di tengah, kamu di bawah, tombol paling bawah */
export function DominoTable({
  view,
  board,
  player,
  actions,
}: {
  view: RoomView;
  board: ReactNode;
  player: (id: string, small: boolean) => ReactNode;
  actions: ReactNode;
}) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(36, Math.min(w * 0.16, h * 0.09, (h - 430) * 0.22), 90)
    : clamp(40, Math.min(h * 0.12, w * 0.075), 100);
  const { me, others } = around(view);
  const half = Math.ceil(others.length / 2);
  const side = (xs: typeof others) => (
    <div className="bj-side">{xs.map((s) => player(s.id, true))}</div>
  );
  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="ronda">
      <div className="bj pk dm">
        <TopBar view={view} />
        {portrait ? (
          <>
            {others.length > 0 && side(others)}
            {board}
            {player(me.id, false)}
          </>
        ) : (
          <>
            {board}
            <div className="bj-seats">
              {side(others.slice(0, half))}
              {player(me.id, false)}
              {side(others.slice(half))}
            </div>
          </>
        )}
        {actions}
      </div>
    </Frame>
  );
}
