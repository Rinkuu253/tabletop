import { useEffect, useState } from "react";
import type { CangkulView, PCard, RoomView } from "../../server/src/protocol";
import { Face, name } from "./faces";
import { act, oops } from "./net";
import {
  around,
  clamp,
  Frame,
  Hand,
  lastLine,
  Me,
  nameIn,
  Opponent,
  SPOTS,
  thick,
  tilt,
  TopBar,
  useLanding,
  useViewport,
} from "./parts";
import "./cangkul.css";

const SUITS = ["wajik", "keriting", "hati", "sekop"];

export function Cangkul({ view, game }: { view: RoomView; game: CangkulView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(56, Math.min(w * 0.185, h * 0.105), 100)
    : clamp(52, Math.min(h * 0.155, w * 0.095), 122);
  const { me, others } = around(view);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(null), [game.turn, game.hand.length]);
  const last = view.events.findLast((x) => x.e.t === "toss");
  const land = useLanding(last?.n ?? 0, last?.e.t === "toss" ? last.e.p : null);

  const suit = game.suit === null ? "" : SUITS[game.suit];
  const play = (c: PCard) => {
    if (!game.must) return oops("Belum giliran kamu");
    if (game.must === "draw") return oops(`Tidak punya ${suit}, cangkul dulu`);
    if (game.must === "take")
      return oops("Tumpukan habis, ambil kartu di meja");
    if (!game.playable.includes(c.id)) return oops(`Harus ${suit}`);
    act({ t: "play", id: c.id });
  };
  const status = game.winner
    ? "Ronde selesai"
    : game.top
      ? `${nameIn(view, game.top)} paling tinggi`
      : game.must === "draw"
        ? `Tidak punya ${suit}, cangkul!`
        : game.must === "take"
          ? "Tumpukan habis, angkut kartu meja"
          : game.must
            ? suit
              ? `Mainkan ${suit}`
              : "Bebas, main apa saja"
            : `Giliran ${nameIn(view, game.turn)}`;
  const toss = view.events.at(-1)?.e;
  const line =
    toss?.t === "toss"
      ? `${nameIn(view, toss.p)} main ${name(toss.card)}`
      : lastLine(view);
  const digging = game.must === "draw",
    hauling = game.must === "take";
  const main = digging ? (
    <button className="btn danger hot" onClick={() => act({ t: "draw" })}>
      Cangkul!
    </button>
  ) : hauling ? (
    <button className="btn danger hot" onClick={() => act({ t: "take" })}>
      Angkut {game.trick.length} kartu
    </button>
  ) : (
    <button
      className="btn primary"
      disabled={
        game.must !== "play" || !picked || !game.playable.includes(picked)
      }
      onClick={() => play(game.hand.find((c) => c.id === picked)!)}
    >
      Main
    </button>
  );
  const opps = others.map((s, i) => (
    <Opponent
      key={s.id}
      seat={s}
      game={game}
      spot={portrait ? "" : SPOTS[others.length][i]}
      status={s.cards === 1 ? "sisa 1!" : ""}
    />
  ));
  const hand = (
    <Hand
      cards={game.hand}
      cardW={cardW}
      owner={view.you}
      fan={!portrait}
      up={(c) => picked === c.id}
      fresh={game.fresh}
      dim={(c) => game.must !== null && !game.playable.includes(c.id)}
      label={name}
      face={(c) => <Face card={c} />}
      onFling={play}
      onTap={(c) => {
        if (picked === c.id) play(c);
        else setPicked(c.id);
      }}
    />
  );
  return (
    <Frame portrait={portrait} short={h < 480} cardW={cardW} room="wine">
      <TopBar view={view} />
      {portrait ? <div className="row">{opps}</div> : opps}
      <div className="center">
        <div className="marble plain ck-table">
          <button
            className={`deck back${digging ? " hint" : ""}${game.deck ? "" : " gone"}`}
            style={thick(game.deck * 2)}
            aria-disabled={!digging}
            aria-label={
              game.deck
                ? `Cangkul dari tumpukan, sisa ${game.deck}`
                : "Tumpukan habis"
            }
            onClick={() => digging && act({ t: "draw" })}
          >
            <span>{game.deck}</span>
          </button>
          <ol className="ck-trick" aria-label="Kartu di meja">
            {game.trick.map((x, i) => (
              <li
                key={x.card.id}
                className={
                  game.top && x.p === game.top
                    ? "best"
                    : game.top
                      ? "beaten"
                      : ""
                }
              >
                <div
                  ref={i === game.trick.length - 1 && x.p ? land : undefined}
                  className="card"
                  role="img"
                  aria-label={name(x.card)}
                  style={{
                    rotate: `${tilt(x.card.rank * 4 + x.card.suit) / 4}deg`,
                  }}
                >
                  <Face card={x.card} />
                </div>
                <small>{x.p ? nameIn(view, x.p) : "buka"}</small>
              </li>
            ))}
            {!game.trick.length && (
              <li>
                <div className="card slot" />
                <small>bebas</small>
              </li>
            )}
          </ol>
        </div>
        <div className="say" aria-live="polite">
          <strong>{status}</strong>
          <span>{line}</span>
        </div>
      </div>
      <div className="bottom">
        <div className="side">
          <Me seat={me} game={game} />
        </div>
        {portrait ? (
          <>
            <div className="actions">{main}</div>
            {hand}
          </>
        ) : (
          <>
            {hand}
            <div className="actions">{main}</div>
          </>
        )}
      </div>
    </Frame>
  );
}
