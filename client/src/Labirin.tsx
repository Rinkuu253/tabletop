import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  fenceError,
  goalRow,
  links,
  steps,
} from "../../server/src/labirin-board";
import type { LabirinView, RoomView } from "../../server/src/protocol";
import { KUBU, Pagar, Pion } from "./labirinart";
import { LabirinGuide } from "./DuaGuides";
import { act, oops } from "./net";
import { Papan, usePick } from "./Papan";
import { facing, lastLine, nameIn } from "./parts";
import { play } from "./sound";
import "./labirin.css";

export function Labirin({ view, game }: { view: RoomView; game: LabirinView }) {
  const n = game.n,
    seat = game.players.findIndex((p) => p.id === view.you),
    mine = game.turn === view.you && !game.winner;
  const me = game.players[seat];
  /** Sudutmu selalu di bawah: pemain kedua melihat papannya terbalik */
  const turned = facing(view, seat) === 1;
  const cx = (c: number) => (turned ? n - 1 - (c % n) : c % n) + 0.5,
    cy = (c: number) =>
      (turned ? n - 1 - Math.floor(c / n) : Math.floor(c / n)) + 0.5;
  const junction = (v: number) => (turned ? n - v - 1 : v + 1);
  const step = `${game.turn}/${game.fences.length}/${game.players.map((p) => p.pawn)}`;
  /** Pagar yang sedang dicoba, dalam koordinat papan yang sebenarnya */
  const [draft, setDraft] = usePick<{
    x: number;
    y: number;
    h: boolean;
  } | null>(step, null);
  const plot = {
    n,
    pawns: game.players.map((p) => p.pawn),
    fences: game.fences,
  };
  const targets = mine ? steps(n, links(n, game.fences), plot.pawns, seat) : [];
  const error = draft ? fenceError(plot, draft) : "";

  const heard = useRef(step);
  useEffect(() => {
    if (heard.current !== step) {
      heard.current = step;
      play("step");
    }
  }, [step]);

  const move = (to: number) => act({ t: "move", to });
  const place = () => {
    if (!draft) return;
    if (error) return oops(error);
    act({ t: "fence", ...draft });
    setDraft(null);
  };

  const board = useRef<SVGSVGElement>(null);
  const tap = (e: PointerEvent) => {
    if (!mine) {
      if (!game.winner) oops("Belum giliran kamu");
      return;
    }
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      board.current!.getScreenCTM()!.inverse(),
    );
    const x = Math.min(n - 0.01, Math.max(0, at.x)),
      y = Math.min(n - 0.01, Math.max(0, at.y));
    /** Jarak ketukan ke garis antar petak */
    const dx = Math.abs(x - Math.round(x)),
      dy = Math.abs(y - Math.round(y));
    const cell =
      (turned ? n - 1 - Math.floor(y) : Math.floor(y)) * n +
      (turned ? n - 1 - Math.floor(x) : Math.floor(x));
    // Petak yang menyala menang, kecuali ketukannya tepat di sela
    if (targets.includes(cell) && Math.min(dx, dy) > 0.13) return move(cell);
    if (!me.left)
      return targets.includes(cell) ? move(cell) : oops("Pagarmu sudah habis");
    const flat = dy <= dx,
      near = (v: number) => Math.min(n - 1, Math.max(1, Math.round(v))) - 1;
    const sx = near(x),
      sy = near(y),
      next = {
        x: turned ? n - 2 - sx : sx,
        y: turned ? n - 2 - sy : sy,
        h: flat,
      };
    // Ketuk bayangannya sekali lagi untuk memasang
    if (draft && draft.x === next.x && draft.y === next.y && draft.h === next.h)
      return place();
    setDraft(next);
  };

  const key = (to: number) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": `Melangkah ke baris ${Math.floor(cy(to)) + 1} kolom ${Math.floor(cx(to)) + 1}`,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        move(to);
      }
    },
  });
  const lastFence = game.last?.fence;
  const picture = (
    <svg
      ref={board}
      className={`pl-board${mine ? " can" : ""}`}
      viewBox={`-.3 -.3 ${n + 0.6} ${n + 0.6}`}
      role="group"
      aria-label="Papan Pagar Labirin"
      onPointerUp={tap}
    >
      <rect
        x="-.26"
        y="-.26"
        width={n + 0.52}
        height={n + 0.52}
        rx=".3"
        className="soil"
      />
      {Array.from({ length: n * n }, (_, c) => {
        const home = [0, 1].find((p) => Math.floor(c / n) === goalRow(n, p));
        return (
          <g key={c}>
            <rect
              x={cx(c) - 0.44}
              y={cy(c) - 0.44}
              width=".88"
              height=".88"
              rx=".12"
              className="bed"
            />
            {home !== undefined && (
              <rect
                x={cx(c) - 0.44}
                y={cy(c) - 0.44}
                width=".88"
                height=".88"
                rx=".12"
                fill={KUBU[home][0]}
                opacity=".3"
              />
            )}
          </g>
        );
      })}
      {game.last?.from != null && (
        <circle
          cx={cx(game.last.from)}
          cy={cy(game.last.from)}
          r=".3"
          className="was"
        />
      )}
      {targets.map((c) => (
        <g key={c} {...key(c)} className="aim">
          <circle
            cx={cx(c)}
            cy={cy(c)}
            r=".22"
            style={{ fill: KUBU[seat][0] }}
          />
        </g>
      ))}
      {game.players.map((p, i) => (
        <g
          key={p.id}
          className="pl-man"
          style={{ transform: `translate(${cx(p.pawn)}px, ${cy(p.pawn)}px)` }}
        >
          {game.turn === p.id && <circle r=".43" className="ring" />}
          <Pion c={i} />
        </g>
      ))}
      {game.fences.map((f, i) => (
        <g key={i} transform={`translate(${junction(f.x)} ${junction(f.y)})`}>
          <g className={i === lastFence ? "pl-new" : undefined}>
            <Pagar h={f.h} c={f.p} />
          </g>
        </g>
      ))}
      {draft && (
        <g
          transform={`translate(${junction(draft.x)} ${junction(draft.y)})`}
          className={`pl-draft${error ? " bad" : ""}`}
        >
          <rect
            x={draft.h ? -1 : -0.17}
            y={draft.h ? -0.17 : -1}
            width={draft.h ? 2 : 0.34}
            height={draft.h ? 0.34 : 2}
            rx=".16"
          />
          <Pagar h={draft.h} c={seat} />
        </g>
      )}
    </svg>
  );
  const rows = game.players.map((p, i) => ({
    id: p.id,
    chip: (
      <svg viewBox="-.45 -.45 .9 .9">
        <Pion c={i} />
      </svg>
    ),
    score: (
      <>
        {p.left}
        <span className="pl-unit"> pagar</span>
      </>
    ),
    info: `${p.away} langkah lagi`,
  }));
  const title = game.winner
    ? "Permainan selesai"
    : mine
      ? draft
        ? "Pasang pagar di sini?"
        : "Giliranmu"
      : `Giliran ${nameIn(view, game.turn)}`;
  const hint = game.winner
    ? ""
    : draft
      ? error || "Tekan Pasang, atau ketuk pagarnya sekali lagi"
      : mine
        ? me.left
          ? "Ketuk titik untuk melangkah, atau sela petak untuk memagari"
          : "Pagarmu habis. Ketuk titik untuk melangkah"
        : lastLine(view);
  return (
    <Papan
      view={view}
      game={game}
      room="pl-room"
      rows={rows}
      board={picture}
      title={title}
      hint={hint}
      guide={(close, alert) => (
        <LabirinGuide mode={game.mode} onClose={close} alert={alert} />
      )}
    >
      {draft && (
        <>
          <button className="btn" onClick={() => setDraft(null)}>
            Batal
          </button>
          <button
            className="btn"
            onClick={() => setDraft({ ...draft, h: !draft.h })}
          >
            Putar
          </button>
          <button className="btn primary" disabled={!!error} onClick={place}>
            Pasang
          </button>
        </>
      )}
    </Papan>
  );
}
