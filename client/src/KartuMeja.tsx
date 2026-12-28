// Kerangka layar yang dipakai Truf dan Empat Satu: bar atas, papan info, meja, dan dok kartu di bawah.
import { useState, type ReactNode } from "react";
import type { GameView, RoomView, SeatView } from "../../server/src/protocol";
import { clamp, Frame, presence, Timer, TopBar, useViewport } from "./parts";
import "./kartumeja.css";

export function useSizes(few = false) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480;
  const cardW = few
    ? portrait
      ? clamp(56, Math.min(w * 0.19, h * 0.115), 104)
      : clamp(50, Math.min(h * 0.155, w * 0.09), 124)
    : portrait
      ? clamp(52, Math.min(w * 0.17, h * 0.095), 92)
      : clamp(48, Math.min(h * 0.145, w * 0.082), 114);
  return { portrait, short, cardW };
}

export function KartuFrame({
  view,
  game,
  me,
  className,
  head,
  table,
  note,
  buttons,
  hand,
  sizes,
  guide,
}: {
  view: RoomView;
  game: GameView;
  me: SeatView;
  className: string;
  head: ReactNode;
  table: ReactNode;
  note?: ReactNode;
  buttons: ReactNode;
  hand: ReactNode;
  sizes: ReturnType<typeof useSizes>;
  guide: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false),
    mine = game.turn === view.you && !game.winner;
  return (
    <Frame portrait={sizes.portrait} short={sizes.short} cardW={sizes.cardW}>
      <div className={`km ${className}`}>
        <TopBar view={view}>
          <button
            className="km-help"
            aria-label="Panduan"
            onClick={() => setOpen(true)}
          >
            {sizes.portrait ? "?" : "Panduan"}
          </button>
        </TopBar>
        {head}
        {table}
        <div className="km-dock">
          <div className="km-bar">
            <div className={`km-me${mine ? " active" : ""}`}>
              <Dot view={view} id={me.id} />
              <span>{me.name}</span>
              {note}
              {mine && <Timer game={game} />}
            </div>
            <div className="actions">{buttons}</div>
          </div>
          {hand}
        </div>
      </div>
      {open && guide(() => setOpen(false))}
    </Frame>
  );
}

/** Inisial berwarna kursi */
export function Dot({ view, id }: { view: RoomView; id: string }) {
  const i = view.seats.findIndex((s) => s.id === id);
  return (
    <i
      className="km-dot"
      style={{ background: `var(--s${Math.max(0, i)})` }}
      aria-hidden="true"
    >
      {view.seats[i]?.name[0]?.toUpperCase() ?? "?"}
    </i>
  );
}
export const away = (s: SeatView) => presence(s);
