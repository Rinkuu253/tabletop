import type { CemeView, RoomView } from "../../server/src/protocol";
import { DominoTable, Spot, Tiles } from "./DominoMeja";
import { act } from "./net";
import { Chips, lastLine, nameIn } from "./parts";

interface Shared {
  view: RoomView;
  game: CemeView;
}

export function Ceme({ view, game }: Shared) {
  const dealer = game.players.find((p) => p.dealer)!.id;
  return (
    <DominoTable
      view={view}
      board={<Board view={view} game={game} dealer={dealer} />}
      player={(id, small) => (
        <Player key={id} id={id} small={small} view={view} game={game} />
      )}
      actions={<Actions view={view} game={game} />}
    />
  );
}

function Board({ view, game, dealer }: Shared & { dealer: string }) {
  const d = game.players.find((p) => p.id === dealer)!;
  const status = game.winner
    ? "Ronde selesai"
    : game.phase === "show"
      ? "Buka batu"
      : game.limit
        ? "Pasang taruhanmu"
        : dealer === view.you
          ? "Kamu bandarnya"
          : "Menunggu yang lain pasang";
  return (
    <section className="dealer" aria-label="Batu bandar">
      <Tiles tiles={d.tiles} count={d.inHand ? 2 : 0} label="Batu bandar" />
      <p className="bj-total">
        <span>Bandar: {nameIn(view, dealer)}</span>
        {d.name && <span className="res">{d.name}</span>}
      </p>
      <div className="say" aria-live="polite">
        <strong>{status}</strong>
        <span>{lastLine(view)}</span>
        <small>
          Tangan {game.handNo} dari {game.hands}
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
  const done = game.phase === "show";
  return (
    <Spot
      view={view}
      game={game}
      id={id}
      chips={p.chips}
      small={small}
      dealer={p.dealer}
      active={game.phase === "bet" && !p.dealer && !p.bet && p.inHand}
      className={done && p.delta > 0 ? "won" : ""}
    >
      {/* Batu bandar digambar di tengah tikar */}
      <Tiles
        tiles={p.tiles}
        count={p.inHand && !p.dealer ? 2 : 0}
        label="Batu"
      />
      <p className="bj-total">
        {done && p.delta !== 0 && (
          <span className={`res ${p.delta > 0 ? "good" : "bad"}`}>
            {p.delta > 0 ? `+${p.delta}` : p.delta}
          </span>
        )}
        {!done && p.bet > 0 && (
          <>
            <Chips n={p.bet} />
            <span className="coin">{p.bet}</span>
          </>
        )}
        {!p.dealer && p.name && <span>{p.name}</span>}
        {!p.inHand && <span className="res">Habis</span>}
      </p>
    </Spot>
  );
}

function Actions({ game }: Shared) {
  const max = game.limit;
  const picks = [...new Set([20, 50, 100, 200].map((n) => Math.min(n, max)))];
  return (
    <div className="bj-actions">
      <div className="coins">
        {max ? (
          <>
            {picks.map((n) => (
              <button
                key={n}
                className="btn"
                onClick={() => act({ t: "bet", amount: n })}
              >
                Pasang {n}
              </button>
            ))}
            {max > picks.at(-1)! && (
              <button
                className="btn primary"
                onClick={() => act({ t: "bet", amount: max })}
              >
                Maksimal {max}
              </button>
            )}
          </>
        ) : (
          <p className="dom-hint">
            Menang kalau angkamu lebih tinggi dari bandar. Seri milik bandar.
          </p>
        )}
      </div>
    </div>
  );
}
