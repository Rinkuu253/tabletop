import { useEffect, useState } from "react";
import type { PCard, RemiView, RoomView } from "../../server/src/protocol";
import { act, oops } from "./net";
import {
  around,
  clamp,
  Frame,
  Hand,
  lastLine,
  Me,
  Opponent,
  SPOTS,
  thick,
  tilt,
  TopBar,
  useViewport,
} from "./parts";
import { Face, name } from "./faces";
import "./remi.css";

export function Remi({ view, game }: { view: RoomView; game: RemiView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(58, Math.min(w * 0.2, h * 0.115), 104)
    : clamp(52, Math.min(h * 0.16, w * 0.1), 126);
  const { me, others } = around(view);
  const [picked, setPicked] = useState<string | null>(null);
  const mine = game.turn === view.you && !game.winner;
  const drawing = mine && game.phase === "draw",
    tossing = mine && game.phase === "discard";
  useEffect(() => setPicked(null), [game.phase, game.turn]);

  const cards = [...game.melds.flat(), ...game.rest];
  const groupOf = (c: PCard) =>
    game.melds.findIndex((m) => m.some((x) => x.id === c.id));
  const toss = (c: PCard) => {
    if (drawing) return oops("Ambil kartu dulu");
    if (!mine) return oops("Belum giliran kamu");
    if (c.id === game.takenId)
      return oops("Baru dipungut, tidak boleh langsung dibuang");
    act({ t: "discard", id: c.id });
  };
  const status = game.winner
    ? "Ronde selesai"
    : drawing
      ? "Ambil satu kartu"
      : tossing
        ? game.closers.length
          ? "Kamu bisa tutup!"
          : "Buang satu kartu"
        : `Giliran ${view.seats.find((s) => s.id === game.turn)?.name}`;
  const last = view.events.findLast(
    (x) => x.e.t === "toss" || x.e.t === "log" || x.e.t === "start",
  )?.e;
  const line =
    last?.t === "toss"
      ? `${last.p === view.you ? "Kamu" : view.seats.find((s) => s.id === last.p)?.name} buang ${name(last.card)}`
      : lastLine(view);
  const tossed = game.top
    ? view.events
        .filter((x) => x.e.t === "toss" && x.e.card.id !== game.top!.id)
        .slice(-3)
    : [];
  const opps = others.map((s, i) => (
    <Opponent
      key={s.id}
      seat={s}
      game={game}
      spot={portrait ? "" : SPOTS[others.length][i]}
    />
  ));
  const buttons = (
    <div className="actions">
      {drawing ? (
        <>
          <button
            className="btn"
            disabled={!game.top}
            onClick={() => act({ t: "take" })}
          >
            Pungut
          </button>
          <button className="btn primary" onClick={() => act({ t: "draw" })}>
            Ambil
          </button>
        </>
      ) : (
        <>
          {game.closers.length > 0 && (
            <button
              className="btn danger hot"
              onClick={() =>
                act({
                  t: "close",
                  id:
                    picked && game.closers.includes(picked)
                      ? picked
                      : game.closers[0],
                })
              }
            >
              TUTUP!
            </button>
          )}
          <button
            className="btn primary"
            disabled={!tossing || !picked}
            onClick={() => toss(cards.find((c) => c.id === picked)!)}
          >
            Buang
          </button>
        </>
      )}
    </div>
  );
  const hand = (
    <Hand
      cards={cards}
      cardW={cardW}
      owner={view.you}
      fan={!portrait}
      up={(c) => picked === c.id}
      fresh={game.freshId}
      dim={() => false}
      label={name}
      face={(c) => (
        <>
          <Face card={c} />
          {groupOf(c) >= 0 && <i className={`bar m${groupOf(c)}`} />}
        </>
      )}
      onFling={toss}
      onTap={(c) => {
        if (picked === c.id && tossing) toss(c);
        else setPicked(picked === c.id ? null : c.id);
      }}
    />
  );
  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="plum">
      <TopBar view={view} />
      {portrait ? <div className="row">{opps}</div> : opps}
      <div className="center">
        <div className="marble plain">
          <button
            className={`deck back${drawing ? " hint" : ""}`}
            style={thick(game.deck * 2)}
            aria-disabled={!drawing}
            aria-label={`Ambil dari tumpukan, sisa ${game.deck}`}
            onClick={() => (drawing ? act({ t: "draw" }) : undefined)}
          >
            <span>{game.deck}</span>
          </button>
          <button
            className={`pile card${drawing ? " can" : ""}`}
            aria-disabled={!drawing || !game.top}
            aria-label={
              game.top ? `Pungut ${name(game.top)}` : "Buangan kosong"
            }
            onClick={() =>
              drawing && game.top ? act({ t: "take" }) : undefined
            }
          >
            {tossed.map(
              (x) =>
                x.e.t === "toss" && (
                  <span
                    key={x.n}
                    className="card under"
                    style={{ rotate: `${tilt(x.n)}deg` }}
                  >
                    <Face card={x.e.card} />
                  </span>
                ),
            )}
            {game.top ? (
              <Face card={game.top} />
            ) : (
              <span className="card slot" />
            )}
          </button>
        </div>
        <div className="say" aria-live="polite">
          <strong>{status}</strong>
          <span>{line}</span>
        </div>
      </div>
      <div className="bottom">
        <div className="side">
          <Me seat={me} game={game} />
          <span className="dead">Belum jadi: {game.dead}</span>
        </div>
        {portrait ? (
          <>
            {buttons}
            {hand}
          </>
        ) : (
          <>
            {hand}
            {buttons}
          </>
        )}
      </div>
    </Frame>
  );
}

/** Kartu pemenang di layar hasil */
export function Reveal({ game }: { game: RemiView }) {
  const r = game.reveal?.find((x) => x.id === game.winner);
  if (!r) return null;
  return (
    <div className="reveal">
      {[...r.melds, ...(r.rest.length ? [r.rest] : [])].map((g, i) => (
        <span key={i} className={i < r.melds.length ? "" : "old"}>
          {g.map((c) => (
            <span key={c.id} className="card" role="img" aria-label={name(c)}>
              <Face card={c} />
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}
