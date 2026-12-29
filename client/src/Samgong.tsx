// Layar Samgong: kursi lawan di tikar, kartumu di bawah, dan tiga tombol taruhan.
import { BETS, total } from "../../server/src/samgong-rules";
import type { RoomView, SamgongView } from "../../server/src/protocol";
import { Face, name } from "./faces";
import { away, Dot, KartuFrame, useSizes } from "./KartuMeja";
import { SamgongGuide } from "./RondaGuides";
import { act } from "./net";
import { around, lastLine, nameIn } from "./parts";
import "./ronda.css";

const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);

export function Samgong({ view, game }: { view: RoomView; game: SamgongView }) {
  const sizes = useSizes(true),
    { me, others } = around(view),
    of = (id: string) => game.players.find((p) => p.id === id)!,
    mine = of(view.you),
    show = game.phase === "show",
    banker = game.banker === view.you;
  const status = show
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
    <section className="km-table sg-table" aria-label="Meja">
      <p className="rd-round">
        Tangan {game.round}/{game.rounds}
      </p>
      <ul className={`sg-seats n${others.length}`}>
        {others.map((s) => {
          const p = of(s.id),
            boss = game.banker === s.id;
          return (
            <li key={s.id} data-seat={s.id} className={boss ? "boss" : ""}>
              <header>
                <Dot view={view} id={s.id} />
                <b>{s.name}</b>
              </header>
              <small>{away(s) || `${p.chips} chip`}</small>
              <div className="sg-cards">
                {p.out
                  ? null
                  : p.cards
                    ? p.cards.map((c) => (
                        <div
                          key={c.id}
                          className="card"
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
                  : show
                    ? `${total(p.cards!)} · ${sign(p.net)}`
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
        <strong className={game.canBet ? "mine" : ""}>{status}</strong>
        <span>{lastLine(view)}</span>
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
          {mine.chips} chip{banker ? " · BANDAR" : ""}
          {!show && mine.bet ? ` · pasang ${mine.bet}` : ""}
        </em>
      }
      hand={
        <div className="sg-hand">
          <div className="sg-cards mine">
            {game.hand.map((c) => (
              <div key={c.id} className="card" role="img" aria-label={name(c)}>
                <Face card={c} />
              </div>
            ))}
            {game.hand.length === 2 && (
              <span className="card back" aria-label="Kartu ketiga, tertutup" />
            )}
          </div>
          {!!game.hand.length && (
            <strong>
              {total(game.hand)}
              <i>/30</i>
              {game.hand.length === 2 && <small> + kartu ketiga</small>}
            </strong>
          )}
        </div>
      }
    />
  );
}
