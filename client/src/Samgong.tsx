// Layar Samgong: kursi lawan di tikar, kartumu di bawah, dan tiga tombol taruhan.
import { useEffect } from "react";
import { BETS, total } from "../../server/src/samgong-rules";
import type { RoomView, SamgongView } from "../../server/src/protocol";
import { Face, name } from "./faces";
import { away, Dot, KartuFrame, useSizes } from "./KartuMeja";
import { SamgongGuide } from "./RondaGuides";
import { act } from "./net";
import { around, lastLine } from "./parts";
import { Count, Next, Opener, useFresh, useSteps } from "./Ronda";
import { play } from "./sound";
import "./ronda.css";

const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export function Samgong({ view, game }: { view: RoomView; game: SamgongView }) {
  const sizes = useSizes(true),
    { me, others } = around(view),
    of = (id: string) => game.players.find((p) => p.id === id)!,
    mine = of(view.you),
    show = game.phase === "show",
    banker = game.banker === view.you;
  // Urutan buka: kartu ketigamu, lalu tiap pemasang, bandar paling akhir, baru hasilnya
  const flips = [
      ...others.filter((s) => s.id !== game.banker),
      ...others.filter((s) => s.id === game.banker),
    ].map((s) => s.id),
    last = flips.length + 2,
    { step, skip } = useSteps(show, last, 650),
    done = step === last,
    opening = useFresh(game.round, 1300),
    bossName = view.seats.find((s) => s.id === game.banker)?.name;
  useEffect(() => {
    if (!opening) play("card");
  }, [opening]);
  useEffect(() => {
    if (!step) return;
    if (step === last) return play(mine.net >= 0 ? "coin" : "bad");
    play("flip");
  }, [step]);
  const status =
    show && !done
      ? "Buka kartu..."
      : show
        ? mine.out
          ? "Kartu dibuka"
          : mine.net > 0
            ? `Kamu untung ${mine.net} chip`
            : mine.net < 0
              ? `Kamu rugi ${-mine.net} chip`
              : "Impas"
        : game.canBet
          ? "Pasang taruhanmu"
          : banker
            ? "Kamu bandar, tunggu yang lain pasang"
            : mine.out
              ? "Chipmu habis"
              : "Tunggu yang lain";

  const table = (
    <section
      className="km-table sg-table"
      aria-label="Meja"
      onClick={show ? skip : undefined}
    >
      {opening && !show && (
        <Opener
          title={`Tangan ${game.round} dari ${game.rounds}`}
          sub={banker ? "Kamu jadi bandar" : `Bandar: ${bossName}`}
        />
      )}
      <p className="rd-round">
        Tangan {game.round}/{game.rounds}
      </p>
      <ul className={`sg-seats n${others.length}`}>
        {others.map((s) => {
          const p = of(s.id),
            boss = game.banker === s.id,
            open = show && step > flips.indexOf(s.id) + 1;
          return (
            <li
              key={s.id}
              data-seat={s.id}
              className={`${boss ? "boss" : ""}${done && p.net > 0 ? " rd-won" : ""}${done && p.net < 0 ? " rd-lost" : ""}`}
            >
              <header>
                <Dot view={view} id={s.id} />
                <b>{s.name}</b>
              </header>
              <small>
                {away(s) || `${show && !done ? p.chips - p.net : p.chips} chip`}
              </small>
              <div className="sg-cards">
                {p.out
                  ? null
                  : p.cards && open
                    ? p.cards.map((c) => (
                        <div
                          key={c.id}
                          className="card rd-turn"
                          role="img"
                          aria-label={name(c)}
                        >
                          <Face card={c} />
                        </div>
                      ))
                    : [0, 1, 2].map((i) => (
                        <span key={i} className="card back" />
                      ))}
              </div>
              <em>
                {p.out
                  ? "Chip habis"
                  : open
                    ? `${total(p.cards!)}${done ? ` · ${sign(p.net)}` : ""}`
                    : boss
                      ? "BANDAR"
                      : p.bet
                        ? `Pasang ${p.bet}`
                        : "Belum pasang"}
              </em>
              {show && boss && <i className="sg-tag">BANDAR</i>}
            </li>
          );
        })}
      </ul>
      <div className="km-say" aria-live="polite">
        <strong
          key={status}
          className={`rd-pop${game.canBet || (done && mine.net > 0) ? " mine" : ""}`}
        >
          {done && mine.net ? (
            <>
              Kamu {mine.net > 0 ? "untung" : "rugi"}{" "}
              <Count to={mine.net} bare /> chip
            </>
          ) : (
            status
          )}
        </strong>
        <span>{show && !done ? "" : lastLine(view)}</span>
      </div>
    </section>
  );
  const buttons = game.canBet ? (
    <>
      {BETS.map((n, i) => (
        <button
          key={n}
          className={`btn${i === 2 ? " primary" : ""}`}
          disabled={i > 0 && mine.chips <= BETS[i - 1]}
          onClick={() => act({ t: "bet", n })}
        >
          Pasang {Math.min(n, mine.chips)}
        </button>
      ))}
    </>
  ) : show && done && !game.winner ? (
    <Next
      label="Lanjut"
      pressed={game.ready.includes(view.you)}
      pauseMs={game.pauseMs - 650 * last}
    />
  ) : null;
  return (
    <KartuFrame
      view={view}
      game={game}
      me={me}
      className="rd sg"
      sizes={sizes}
      guide={(close) => <SamgongGuide onClose={close} />}
      head={<span />}
      table={table}
      buttons={buttons}
      note={
        <em>
          {show && !done ? mine.chips - mine.net : mine.chips} chip
          {banker ? " · BANDAR" : ""}
          {!show && mine.bet ? ` · pasang ${mine.bet}` : ""}
        </em>
      }
      hand={
        <div className="sg-hand">
          <div className="sg-cards mine" key={game.round}>
            {game.hand.map((c, i) => (
              <div
                key={c.id}
                className={`card ${i === 2 ? "rd-turn" : "deal"}`}
                style={{
                  animationDelay: i === 2 ? "0ms" : `${1200 + i * 180}ms`,
                }}
                role="img"
                aria-label={name(c)}
              >
                <Face card={c} />
              </div>
            ))}
            {game.hand.length === 2 && (
              <span
                className="card back deal"
                style={{ animationDelay: "1560ms" }}
                aria-label="Kartu ketiga, tertutup"
              />
            )}
          </div>
          {!!game.hand.length && (
            <strong>
              {total(show && !step ? game.hand.slice(0, 2) : game.hand)}
              <i>/30</i>
              {game.hand.length === 2 && <small> + kartu ketiga</small>}
            </strong>
          )}
        </div>
      }
    />
  );
}
