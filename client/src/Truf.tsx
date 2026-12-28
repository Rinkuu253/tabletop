// Layar Truf: teman setim selalu duduk di seberang, tim kamu kuning dan lawan merah.
import { useEffect, useState } from "react";
import { bidOf, EXACT, SUIT_WORD } from "../../server/src/truf-rules";
import type { PCard, RoomView, TrufView } from "../../server/src/protocol";
import { Face, name, SuitMark } from "./faces";
import { away, Dot, KartuFrame, useSizes } from "./KartuMeja";
import { TrufGuide } from "./KartuGuides";
import { act, oops } from "./net";
import { around, Hand, lastLine, nameIn, Timer, useLanding } from "./parts";
import "./kampung.css";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
/** Letak kursi di layar menurut urutan duduk dari kamu */
const PLACE = ["me", "left", "mate", "right"];

export function Truf({ view, game }: { view: RoomView; game: TrufView }) {
  const sizes = useSizes(),
    { me, others } = around(view),
    order = [me, ...others];
  const [picked, setPicked] = useState<string | null>(null),
    [back, setBack] = useState(false);
  useEffect(() => setPicked(null), [game.phase, game.round, game.hand.length]);
  useEffect(() => {
    if (!back) return;
    const t = setTimeout(() => setBack(false), 3500);
    return () => clearTimeout(t);
  }, [back]);
  const last = view.events.findLast((x) => x.e.t === "toss"),
    land = useLanding(last?.n ?? 0, last?.e.t === "toss" ? last.e.p : null);
  const at = (id: string) => PLACE[order.findIndex((s) => s.id === id)];
  const seat = (id: string) => game.players.find((p) => p.id === id)!;
  const us = seat(me.id)?.team ?? 0,
    mine = game.turn === view.you && !game.winner;
  const lead = game.trick[0]?.card.suit,
    card = game.hand.find((c) => c.id === picked);
  const bidding = game.phase === "bid" && !game.mine,
    playing = mine && game.phase === "play";

  const bid = (c: PCard) => act({ t: "bid", id: c.id });
  const play = (c: PCard) => {
    if (bidding) return setPicked(c.id);
    if (!playing)
      return oops(
        game.phase === "bid"
          ? "Tunggu yang lain menebak"
          : "Belum giliran kamu",
      );
    if (!game.playable.includes(c.id))
      return oops(
        lead === undefined
          ? "Truf belum boleh membuka trik"
          : `Harus ${SUIT_WORD[lead]}`,
      );
    act({ t: "play", id: c.id });
  };
  const waiting = game.players
      .filter((p) => !p.ready)
      .map((p) => nameIn(view, p.id)),
    top = game.top && seat(game.top);
  const status =
    game.phase === "bid"
      ? bidding
        ? "Berapa trik yang bisa kamu ambil?"
        : `Menunggu ${waiting.join(", ")}`
      : game.phase === "reveal"
        ? `Truf ${SUIT_WORD[game.trump!]}!`
        : game.phase === "shift"
          ? mine
            ? "Pas 13. Naik atau turun satu?"
            : `${nameIn(view, game.turn)} memilih naik atau turun`
          : top
            ? `${nameIn(view, top.id)} ambil trik ini`
            : playing
              ? lead === undefined
                ? "Kamu membuka trik"
                : game.hand.some((c) => c.suit === lead)
                  ? `Ikuti ${SUIT_WORD[lead]}`
                  : lead === game.trump
                    ? "Trufmu habis, buang bebas"
                    : `${cap(SUIT_WORD[lead])} habis, boleh potong`
              : game.turn
                ? `Giliran ${nameIn(view, game.turn)}`
                : "Ronde selesai";
  const need = game.targets ? game.targets[us] - game.took[us] : 0;
  const line =
    game.phase === "bid"
      ? bidding
        ? "Taruh satu kartu: angkanya jumlah trik, lambangnya usul truf."
        : "Tebakan dibuka bersamaan."
      : game.phase === "reveal" || game.phase === "shift"
        ? sumLine(game)
        : playing
          ? need > 0
            ? `Timmu butuh ${need} trik lagi`
            : need === 0
              ? "Tebakan timmu sudah pas, hindari menang"
              : `Timmu kelebihan ${-need} trik`
          : lastLine(view);

  const shown =
    back && game.prev.length && game.phase === "play" ? game.prev : game.trick;
  const table = (
    <section
      className={`km-table tf-table${game.phase === "bid" ? " bidding" : ""}`}
      aria-label="Meja"
    >
      <div className="km-felt" aria-hidden="true" />
      {others.map((s) => {
        const p = seat(s.id);
        return (
          <div
            key={s.id}
            data-seat={s.id}
            className={`tf-seat ${at(s.id)} ${p.team === us ? "us" : "them"}${game.turn === s.id && !game.winner ? " active" : ""}`}
          >
            <small>{p.team === us ? "Temanmu" : "Lawan"}</small>
            <span>
              <Dot view={view} id={s.id} />
              <b>{s.name}</b>
            </span>
            <em>
              {away(s) ||
                (p.bid === null ? (
                  p.ready ? (
                    "Sudah menebak"
                  ) : (
                    "Menebak…"
                  )
                ) : (
                  <Count took={p.took} bid={p.bid} />
                ))}
            </em>
            {game.turn === s.id && !game.winner && <Timer game={game} />}
          </div>
        );
      })}
      <div
        className={`tf-trick${top ? ` to-${at(top.id)}` : ""}${back ? " old" : ""}`}
      >
        {game.phase === "reveal" || game.phase === "shift"
          ? game.players.map(
              (p) =>
                p.card && (
                  <div
                    key={p.id}
                    className={`tf-card ${at(p.id)}${p.card.suit === game.trump && p.bid === Math.max(...game.players.map((x) => x.bid ?? 0)) ? " best" : ""}`}
                  >
                    <div
                      className="card"
                      role="img"
                      aria-label={`${nameIn(view, p.id)} menebak ${p.bid}`}
                    >
                      <Face card={p.card} />
                    </div>
                    <b className="tf-bid">{p.bid}</b>
                  </div>
                ),
            )
          : shown.map((x, i) => (
              <div
                key={x.card.id}
                className={`tf-card ${at(x.p)}${game.top === x.p ? " best" : ""}`}
              >
                <div
                  ref={!back && i === shown.length - 1 ? land : undefined}
                  className="card"
                  role="img"
                  aria-label={`${nameIn(view, x.p)}: ${name(x.card)}`}
                >
                  <Face card={x.card} />
                </div>
              </div>
            ))}
      </div>
      <div className="km-say" aria-live="polite">
        <strong className={mine || bidding ? "mine" : ""}>{status}</strong>
        <span>{line}</span>
      </div>
      {!!game.prev.length && game.phase === "play" && (
        <button className="km-help tf-back" onClick={() => setBack(!back)}>
          {back ? "Kembali" : "Trik tadi"}
        </button>
      )}
      {game.phase === "score" && <RoundEnd view={view} game={game} us={us} />}
    </section>
  );
  const buttons =
    game.phase === "shift" && mine ? (
      <>
        <button className="btn" onClick={() => act({ t: "shift", by: -1 })}>
          Turun jadi {seat(me.id).bid! - 1}
        </button>
        <button
          className="btn primary"
          onClick={() => act({ t: "shift", by: 1 })}
        >
          Naik jadi {seat(me.id).bid! + 1}
        </button>
      </>
    ) : bidding ? (
      <>
        {game.tip && picked !== game.tip && (
          <button className="btn" onClick={() => setPicked(game.tip)}>
            Saran
          </button>
        )}
        <button
          className="btn primary"
          disabled={!card}
          onClick={() => card && bid(card)}
        >
          {card
            ? `Tebak ${bidOf(card)}, usul ${SUIT_WORD[card.suit]}`
            : "Pilih kartu"}
        </button>
      </>
    ) : game.phase === "bid" ? (
      <span className="tf-mine">
        Tebakanmu {bidOf(game.hand.find((c) => c.id === game.mine)!)}
      </span>
    ) : (
      <button
        className="btn primary"
        disabled={!playing || !card || !game.playable.includes(card.id)}
        onClick={() => card && play(card)}
      >
        Main
      </button>
    );
  const my = seat(me.id);
  return (
    <KartuFrame
      view={view}
      game={game}
      me={me}
      className="tf"
      sizes={sizes}
      guide={(close) => <TrufGuide onClose={close} />}
      head={<Board view={view} game={game} us={us} />}
      table={table}
      buttons={buttons}
      note={
        my.bid !== null && (
          <em>
            <Count took={my.took} bid={my.bid} />
          </em>
        )
      }
      hand={
        <Hand
          cards={game.hand}
          cardW={sizes.cardW}
          owner={view.you}
          fan={!sizes.portrait}
          up={(c) =>
            picked === c.id || (game.phase === "bid" && game.mine === c.id)
          }
          dim={(c) => playing && !game.playable.includes(c.id)}
          label={(c) => (bidding ? `${name(c)}, tebakan ${bidOf(c)}` : name(c))}
          face={(c) => (
            <>
              <Face card={c} />
              {bidding && c.rank > 10 && c.rank < 15 && (
                <i className="tf-worth">{bidOf(c)}</i>
              )}
            </>
          )}
          onFling={play}
          onTap={(c) => {
            if (picked === c.id && playing) play(c);
            else setPicked(picked === c.id ? null : c.id);
          }}
        />
      }
    />
  );
}

const Count = ({ took, bid }: { took: number; bid: number }) => (
  <>
    {took} dari {bid} trik
  </>
);
const sumLine = (g: TrufView) => {
  const sum = g.targets![0] + g.targets![1];
  return sum === 13
    ? "Jumlah tebakan tidak boleh 13, karena kedua tim bisa sama-sama pas."
    : `Jumlah tebakan ${sum}: ${sum > 13 ? "main atas, semua berebut trik" : "main bawah, semua menghindari trik"}`;
};

function Board({
  view,
  game,
  us,
}: {
  view: RoomView;
  game: TrufView;
  us: 0 | 1;
}) {
  return (
    <div className="tf-board">
      {([us, 1 - us] as (0 | 1)[]).map((t, k) => {
        const goal = game.targets?.[t],
          took = game.took[t],
          names = game.players
            .filter((p) => p.team === t)
            .map((p) => (p.id === view.you ? "Kamu" : nameIn(view, p.id)));
        return (
          <div key={t} className={`tf-team ${k ? "them" : "us"}`}>
            <span>
              <b>{k ? "Lawan" : "Timmu"}</b>
              <small>{names.join(" & ")}</small>
            </span>
            <strong>
              {goal === undefined ? (
                "–"
              ) : (
                <>
                  {took}
                  <i>/{goal}</i>
                </>
              )}
            </strong>
            <em>{game.score[t]} poin</em>
            <div className="tf-pips" aria-hidden="true">
              {Array.from({ length: Math.max(goal ?? 0, took) }, (_, i) => (
                <i
                  key={i}
                  className={i < took ? (i < (goal ?? 0) ? "on" : "too") : ""}
                />
              ))}
            </div>
          </div>
        );
      })}
      <div className="tf-trump">
        <small>
          Ronde {game.round}
          {game.round <= game.rounds ? `/${game.rounds}` : ""}
        </small>
        {game.trump === null ? (
          <b>?</b>
        ) : (
          <b className={game.trump % 2 ? "black" : "red"}>
            <SuitMark suit={game.trump} />
          </b>
        )}
        <small>
          {game.trump === null ? "Truf" : `Truf ${SUIT_WORD[game.trump]}`}
        </small>
      </div>
    </div>
  );
}

function RoundEnd({
  view,
  game,
  us,
}: {
  view: RoomView;
  game: TrufView;
  us: 0 | 1;
}) {
  const r = game.history.at(-1)!,
    tie = game.round >= game.rounds && game.score[0] === game.score[1];
  return (
    <div className="km-end">
      <h2>
        {r.gains[us] > 0
          ? "Tebakan timmu pas!"
          : r.gains[1 - us] > 0
            ? "Tebakan lawan pas"
            : "Dua-duanya meleset"}
      </h2>
      <table>
        <thead>
          <tr>
            <th />
            <th>Tebak</th>
            <th>Dapat</th>
            <th>Poin</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {([us, 1 - us] as (0 | 1)[]).map((t, k) => (
            <tr key={t} className={k ? "them" : "us"}>
              <th>{k ? "Lawan" : "Timmu"}</th>
              <td>{r.targets[t]}</td>
              <td>{r.took[t]}</td>
              <td>{signed(r.gains[t])}</td>
              <td>
                <b>{game.score[t]}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {r.gains[us] > 0
          ? `${EXACT} + ${r.targets[us]} karena pas.`
          : `Meleset ${Math.abs(r.targets[us] - r.took[us])}, jadi dikurangi segitu.`}
        {!game.winner &&
          (tie
            ? " Skornya seri, tambah satu ronde."
            : ` Ronde ${game.round + 1} sebentar lagi.`)}
      </p>
      {!game.winner && (
        <span className="km-wait">
          <i style={{ animationDuration: `${game.pauseMs}ms` }} />
        </span>
      )}
    </div>
  );
}

/** Ringkasan semua ronde di halaman hasil */
export function TrufStory({ view, game }: { view: RoomView; game: TrufView }) {
  const [names] = useState(() =>
    [0, 1].map((t) =>
      game.players
        .filter((p) => p.team === t)
        .map(
          (p) =>
            view.recap?.players.find((x) => x.id === p.id)?.name ??
            nameIn(view, p.id),
        )
        .join(" & "),
    ),
  );
  return (
    <div className="km-story">
      <h2>Ronde demi ronde</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Ronde</th>
              <th>{names[0]}</th>
              <th>{names[1]}</th>
            </tr>
          </thead>
          <tbody>
            {game.history.map((r, i) => (
              <tr key={i}>
                <th>
                  {i + 1}{" "}
                  <span className={r.trump % 2 ? "" : "red"}>
                    <SuitMark suit={r.trump} />
                  </span>
                </th>
                {[0, 1].map((t) => (
                  <td key={t} className={r.gains[t] > 0 ? "hit" : ""}>
                    <b>{signed(r.gains[t])}</b>{" "}
                    <small>
                      tebak {r.targets[t]}, dapat {r.took[t]}
                    </small>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
