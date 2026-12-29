import { useEffect, useState } from "react";
import type { QiuqiuView, RoomView } from "../../server/src/protocol";
import { DominoTable, Spot, Tiles } from "./DominoMeja";
import { act } from "./net";
import { Chips, clamp, lastLine, nameIn } from "./parts";

interface Shared {
  view: RoomView;
  game: QiuqiuView;
}

export function Qiuqiu({ view, game }: Shared) {
  return (
    <DominoTable
      view={view}
      board={<Board view={view} game={game} />}
      player={(id, small) => (
        <Player key={id} id={id} small={small} view={view} game={game} />
      )}
      actions={<Actions view={view} game={game} />}
    />
  );
}

function Board({ view, game }: Shared) {
  const status = game.winner
    ? "Ronde selesai"
    : game.phase === "show"
      ? "Buka batu"
      : game.phase === "run"
        ? "Bagi batu"
        : game.turn === view.you
          ? "Giliran kamu"
          : `Giliran ${nameIn(view, game.turn)}`;
  return (
    <section className="dealer" aria-label="Tengah tikar">
      <p className="bj-total">
        Pot {game.pot > 0 && <Chips n={game.pot} />}
        <span className="coin">{game.pot}</span>
      </p>
      <div className="say" aria-live="polite">
        <strong>{status}</strong>
        <span>{lastLine(view)}</span>
        <small>
          Tangan {game.handNo} dari {game.hands}, pasang awal {game.ante}
        </small>
      </div>
    </section>
  );
}

function Player({
  id,
  small,
  view,
  game,
}: Shared & { id: string; small: boolean }) {
  const p = game.players.find((x) => x.id === id);
  if (!p) return null;
  const note = p.won
    ? `+${p.won}`
    : p.folded
      ? p.inHand
        ? "Tutup"
        : "Habis"
      : !p.chips && game.phase !== "show"
        ? "All-in"
        : "";
  return (
    <Spot
      view={view}
      game={game}
      id={id}
      chips={p.chips}
      small={small}
      dealer={p.dealer}
      active={game.turn === id}
      className={`${p.folded ? "folded" : ""} ${p.won ? "won" : ""}`}
    >
      <Tiles
        tiles={p.tiles}
        count={p.inHand && !p.folded ? p.count : 0}
        pairs
        label="Batu"
      />
      <p className="bj-total">
        {note && <span className={`res ${p.won ? "good" : ""}`}>{note}</span>}
        {p.bet > 0 && game.phase !== "show" && (
          <>
            <Chips n={p.bet} />
            <span className="coin">{p.bet}</span>
          </>
        )}
        {p.name && !p.folded && <span>{p.name}</span>}
      </p>
    </Spot>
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
    r ? clamp(r.min, Math.round(n / 5) * 5, r.max) : 0;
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
          aria-label="Jumlah taruhan"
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
          Tutup
        </button>
        <button
          className="btn"
          disabled={!mine}
          onClick={() => act({ t: "call" })}
        >
          {mine && game.call ? `Ikut ${game.call}` : "Cek"}
        </button>
        <button
          className="btn primary"
          disabled={!r}
          onClick={() => act({ t: "raise", to: value })}
        >
          {r && value === r.max
            ? `All-in ${value}`
            : `${game.high ? "Naik" : "Pasang"} ${r ? value : ""}`}
        </button>
      </div>
    </div>
  );
}
