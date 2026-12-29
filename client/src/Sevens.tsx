import { useEffect, useState } from "react";
import type { PCard, RoomView, SevensView } from "../../server/src/protocol";
import { BAYAR, urutan } from "../../server/src/sevens-rules";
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
  TopBar,
  useViewport,
} from "./parts";
import "./sevens.css";

const SUITS = ["wajik", "keriting", "hati", "sekop"];
const MARK = ["♦", "♣", "♥", "♠"];
const RANK = ["", "A", ..."23456789", "10", "J", "Q", "K"];

export function Sevens({ view, game }: { view: RoomView; game: SevensView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const cardW = portrait
    ? clamp(46, Math.min(w * 0.15, h * 0.085), 90)
    : clamp(44, Math.min(h * 0.135, w * 0.075), 104);
  const { me, others } = around(view);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(null), [game.turn, game.hand.length]);

  const mine = game.turn === view.you && !game.winner,
    stuck = mine && !game.playable.length,
    opening = game.rows.every((r) => !r);
  const play = (c: PCard) => {
    if (!mine) return oops("Belum giliran kamu");
    if (!game.playable.includes(c.id))
      return oops(
        opening
          ? "Kartu pertama harus 7 sekop"
          : urutan(c) !== 7 && !game.rows[c.suit]
            ? `Tunggu 7 ${SUITS[c.suit]} keluar dulu`
            : "Kartu itu belum nyambung",
      );
    act({ t: "play", id: c.id });
  };
  const status = game.winner
    ? "Ronde selesai"
    : stuck
      ? "Tidak ada yang nyambung, lewat"
      : mine
        ? opening
          ? "Kamu pegang 7 sekop, buka meja"
          : "Sambung urutannya"
        : `Giliran ${nameIn(view, game.turn)}`;
  const last = view.events.at(-1)?.e;
  const line =
    last?.t === "toss"
      ? `${nameIn(view, last.p)} main ${name(last.card)}`
      : lastLine(view);
  const info = (id: string) => game.players.find((p) => p.id === id);
  const main = stuck ? (
    <button className="btn danger hot" onClick={() => act({ t: "pass" })}>
      {game.stakes ? `Lewat (bayar ${BAYAR})` : "Lewat"}
    </button>
  ) : (
    <button
      className="btn primary"
      disabled={!mine || !picked || !game.playable.includes(picked)}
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
      spot={portrait ? "" : SPOTS[others.length]?.[i]}
      status={
        info(s.id)?.passed
          ? "lewat"
          : game.stakes
            ? `${info(s.id)?.chips} chip`
            : ""
      }
    />
  ));
  const hand = (
    <Hand
      cards={game.hand}
      cardW={cardW}
      owner={view.you}
      fan={!portrait}
      spread={0.62}
      up={(c) => picked === c.id}
      dim={(c) => mine && !game.playable.includes(c.id)}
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
      <div className="center sv-center">
        <ol className="sv-board" aria-label="Kartu di meja">
          {[3, 2, 1, 0].map((s) => {
            const r = game.rows[s];
            return (
              <li
                key={s}
                className={s === 0 || s === 2 ? "red" : ""}
                aria-label={
                  r
                    ? `${SUITS[s]} ${RANK[r[0]]} sampai ${RANK[r[1]]}`
                    : `${SUITS[s]} belum dibuka`
                }
              >
                {RANK.slice(1).map((label, i) => {
                  const n = i + 1,
                    on = !!r && n >= r[0] && n <= r[1],
                    next = r ? n === r[0] - 1 || n === r[1] + 1 : n === 7;
                  return (
                    <span key={n} className={on ? "on" : next ? "next" : ""}>
                      {on || next ? label : ""}
                      {(on || (next && !r)) && <i>{MARK[s]}</i>}
                    </span>
                  );
                })}
              </li>
            );
          })}
        </ol>
        <div className="say" aria-live="polite">
          {game.stakes && <b className="sv-pot">Di tengah: {game.pot} chip</b>}
          <strong>{status}</strong>
          <span>{line}</span>
        </div>
      </div>
      <div className="bottom">
        <div className="side">
          <Me seat={me} game={game} />
          {game.stakes && (
            <small className="sv-mine">{info(view.you)?.chips} chip</small>
          )}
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
