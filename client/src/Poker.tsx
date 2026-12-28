import { useEffect, useState } from "react";
import type { PokerView, RoomView } from "../../server/src/protocol";
import { act } from "./net";
import {
  around,
  away,
  Chips,
  clamp,
  Frame,
  lastLine,
  Timer,
  TopBar,
  useViewport,
} from "./parts";
import { Face, name } from "./faces";
import "./poker.css";

type P = PokerView["players"][number];
interface Shared {
  view: RoomView;
  game: PokerView;
}

export function Poker({ view, game }: { view: RoomView; game: PokerView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(50, Math.min(w * 0.17, h * 0.095), 96)
    : clamp(46, Math.min(h * 0.145, w * 0.085), 116);
  const find = (id: string) => game.players.find((p) => p.id === id);
  const others = around(view).others.flatMap((s) => find(s.id) ?? []);
  const me = find(view.you);
  const p = { view, game };
  const half = Math.ceil(others.length / 2);
  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="wine">
      <div className="bj pk">
        <TopBar view={view} />
        {portrait ? (
          <>
            {others.length > 0 && (
              <div className="bj-side">
                {others.map((x) => (
                  <Player key={x.id} p={x} {...p} small />
                ))}
              </div>
            )}
            <Board {...p} />
            {me && <Player p={me} {...p} />}
          </>
        ) : (
          <>
            <Board {...p} />
            <div className="bj-seats">
              <div className="bj-side">
                {others.slice(0, half).map((x) => (
                  <Player key={x.id} p={x} {...p} small />
                ))}
              </div>
              {me && <Player p={me} {...p} />}
              <div className="bj-side">
                {others.slice(half).map((x) => (
                  <Player key={x.id} p={x} {...p} small />
                ))}
              </div>
            </div>
          </>
        )}
        <Actions {...p} />
      </div>
    </Frame>
  );
}

function Board({ view, game }: Shared) {
  const status = game.winner
    ? "Ronde selesai"
    : game.phase === "show"
      ? "Hasil"
      : game.phase === "run"
        ? "Buka kartu"
        : game.turn === view.you
          ? "Giliran kamu"
          : `Giliran ${view.seats.find((s) => s.id === game.turn)?.name}`;
  return (
    <section className="dealer" aria-label="Kartu meja">
      <div className="pk-board">
        {[0, 1, 2, 3, 4].map((i) => {
          const c = game.board[i];
          return c ? (
            <div key={c.id} className="card" role="img" aria-label={name(c)}>
              <Face card={c} />
            </div>
          ) : (
            <div key={i} className="card slot" />
          );
        })}
      </div>
      <p className="bj-total">
        Pot {game.pot > 0 && <Chips n={game.pot} />}
        <span className="coin">{game.pot}</span>
      </p>
      <div className="say" aria-live="polite">
        <strong>{status}</strong>
        <span>{lastLine(view)}</span>
        <small>
          Tangan {game.handNo} dari {game.hands}, blind {game.blinds.join("/")}
        </small>
      </div>
    </section>
  );
}

function Player({
  p,
  view,
  game,
  small = false,
}: Shared & { p: P; small?: boolean }) {
  const seat = view.seats.find((s) => s.id === p.id);
  const mine = p.id === view.you;
  const note = p.won
    ? `+${p.won}`
    : p.folded
      ? p.inHand
        ? "Fold"
        : "Habis"
      : !p.chips && game.phase !== "show"
        ? "All-in"
        : "";
  const label = p.name ?? (mine ? game.mine : null);
  return (
    <section
      className={`bj-player${small ? " mini-cards" : ""}${game.turn === p.id ? " active" : ""}${p.folded ? " folded" : ""}${p.won ? " won" : ""}`}
      data-seat={p.id}
    >
      <div className="bj-cards">
        {p.cards.length
          ? p.cards.map((c) => (
              <div key={c.id} className="card" role="img" aria-label={name(c)}>
                <Face card={c} />
              </div>
            ))
          : p.inHand && !p.folded
            ? [0, 1].map((i) => <div key={i} className="card back" />)
            : null}
      </div>
      <p className="bj-total">
        {note && <span className={`res ${p.won ? "good" : ""}`}>{note}</span>}
        {p.bet > 0 && game.phase !== "show" && (
          <>
            <Chips n={p.bet} />
            <span className="coin">{p.bet}</span>
          </>
        )}
        {label && <span>{label}</span>}
      </p>
      <div className="plate">
        {p.dealer && (
          <span className="btn-d" title="Dealer">
            D
          </span>
        )}
        <span className="who">
          {seat?.name}
          {away(seat)}
        </span>
        <b>{p.chips}</b>
        {game.turn === p.id && <Timer game={game} />}
      </div>
    </section>
  );
}

function Actions({ view, game }: Shared) {
  const r = game.raise;
  const [to, setTo] = useState(0);
  useEffect(() => {
    if (r) setTo(r.min);
  }, [r?.min, r?.max, game.turn]);
  const mine = game.turn === view.you;
  const snap = (n: number) =>
    r ? clamp(r.min, Math.round(n / 10) * 10, r.max) : 0;
  const value = r ? clamp(r.min, to, r.max) : 0;
  return (
    <div className="bj-actions">
      <div className="coins raise">
        <button
          className="btn small"
          disabled={!r}
          onClick={() => setTo(snap(game.high + game.pot / 2))}
        >
          ½ pot
        </button>
        <button
          className="btn small"
          disabled={!r}
          onClick={() => setTo(snap(game.high + game.pot))}
        >
          Pot
        </button>
        <input
          type="range"
          aria-label="Jumlah raise"
          disabled={!r}
          min={r?.min ?? 0}
          max={r?.max ?? 1}
          step={1}
          value={value}
          onChange={(e) => {
            const n = Number(e.target.value);
            setTo(n >= r!.max - 5 ? r!.max : snap(n));
          }}
        />
      </div>
      <div className="coins">
        <button
          className="btn"
          disabled={!mine}
          onClick={() => act({ t: "fold" })}
        >
          Fold
        </button>
        <button
          className="btn"
          disabled={!mine}
          onClick={() => act({ t: "call" })}
        >
          {mine && game.call ? `Call ${game.call}` : "Check"}
        </button>
        <button
          className="btn primary"
          disabled={!r}
          onClick={() => act({ t: "raise", to: value })}
        >
          {r && value === r.max
            ? `All-in ${value}`
            : `${game.high ? "Raise" : "Bet"} ${r ? value : ""}`}
        </button>
      </div>
    </div>
  );
}
