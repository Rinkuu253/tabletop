// Layar Kartu Receh: kalimat rumpang jadi brosur di tembok, jawabannya potongan kertas yang ditempel di bawahnya.
import { Fragment, useEffect, useState, type ReactNode } from "react";
import type { RecehView, RoomView } from "../../server/src/protocol";
import { RecehGuide } from "./PasarGuides";
import { Confirm } from "./Modal";
import { act } from "./net";
import { Frame, nameIn, presence, Timer, TopBar, useViewport } from "./parts";
import "./receh.css";

const start = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Kalimat dengan tempat kosongnya diisi */
export function Filled({
  prompt,
  texts = [],
}: {
  prompt: string;
  texts?: string[];
}) {
  return (
    <>
      {prompt.split("___").map((part, i) => (
        <Fragment key={i}>
          {i > 0 &&
            (texts[i - 1] ? (
              <mark>
                {prompt.startsWith("___") && i === 1
                  ? start(texts[i - 1])
                  : texts[i - 1]}
              </mark>
            ) : (
              <u aria-label="titik-titik" />
            ))}
          {part}
        </Fragment>
      ))}
    </>
  );
}
const Laugh = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <circle
      cx="24"
      cy="24"
      r="21"
      fill="#ffd62e"
      stroke="#10141c"
      strokeWidth="3"
    />
    <path
      d="M12 20l5-4 5 4M26 20l5-4 5 4"
      fill="none"
      stroke="#10141c"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12 27h24a12 12 0 0 1-24 0z" fill="#10141c" />
  </svg>
);

export function Receh({ view, game }: { view: RoomView; game: RecehView }) {
  const { w, h } = useViewport(),
    portrait = h > w;
  const [picked, setPicked] = useState<string[]>([]),
    [choice, setChoice] = useState<number | null>(null),
    [guide, setGuide] = useState(false),
    [swap, setSwap] = useState(false);
  const judge = game.judge === view.you,
    late = game.waiting.includes(view.you),
    chosen = picked.flatMap(
      (id) => game.hand.find((c) => c.id === id)?.text ?? [],
    );
  useEffect(() => {
    setPicked([]);
    setChoice(null);
    setSwap(false);
  }, [game.round, game.phase]);
  const tap = (id: string) =>
    setPicked(
      picked.includes(id)
        ? picked.filter((x) => x !== id)
        : [...picked, id].slice(-game.pick),
    );
  const who = nameIn(view, game.judge),
    won = game.won;
  const preview =
    game.phase === "show" && won
      ? game.answers[won.at].texts
      : game.phase === "judge"
        ? choice !== null
          ? game.answers[choice].texts
          : []
        : game.sent.length
          ? game.sent
          : chosen;
  const title = game.winner
    ? `${nameIn(view, game.winner)} paling receh!`
    : game.phase === "show"
      ? `${nameIn(view, won!.p)} dapat 1 poin!`
      : game.phase === "judge"
        ? judge
          ? "Pilih yang paling receh"
          : `${who} sedang memilih`
        : judge
          ? "Kamu jurinya"
          : late
            ? game.pick > 1
              ? `Pilih ${game.pick} kartu, sesuai urutan`
              : "Pilih kartu paling konyol"
            : "Terkirim";
  const sub =
    game.phase === "answer"
      ? late
        ? `Jurinya ${who}`
        : `Menunggu ${game.waiting.length} orang lagi`
      : game.phase === "judge"
        ? judge
          ? "Ketuk untuk membacanya di brosur"
          : "Ketuk muka ketawa di jawaban yang kena"
        : `Dipilih oleh ${low(view, game.judge)}`;
  let body: ReactNode;
  if (game.phase === "answer")
    body =
      late || game.sent.length ? (
        <ul
          className={`rc-strips${late ? "" : " done"}`}
          aria-label="Kartu kamu"
        >
          {game.hand.map((c) => {
            const at = picked.indexOf(c.id);
            return (
              <li key={c.id}>
                <button
                  aria-pressed={at >= 0}
                  disabled={!late}
                  onClick={() => tap(c.id)}
                >
                  <span>{start(c.text)}</span>
                  {at >= 0 && game.pick > 1 && <b>{at + 1}</b>}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rc-wait">
          <p>
            {judge
              ? "Yang lain sedang memilih kartu. Sebentar lagi semua jawaban muncul di sini tanpa nama."
              : "Tunggu ronde berikutnya."}
          </p>
        </div>
      );
  else
    body = (
      <ul className="rc-strips answers" aria-label="Jawaban">
        {game.answers.map((a, i) => (
          <li
            key={i}
            className={won?.at === i ? "won" : won ? "lost" : ""}
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <button
              aria-pressed={choice === i}
              disabled={game.phase !== "judge"}
              onClick={() => setChoice(choice === i ? null : i)}
            >
              <span>
                {a.texts.map((t, k) => (
                  <Fragment key={k}>
                    {k > 0 && <i> + </i>}
                    {start(t)}
                  </Fragment>
                ))}
              </span>
              {a.mine && won?.at !== i && <small>Punyamu</small>}
              {won?.at === i && <small>Punya {low(view, won.p)}</small>}
            </button>
            {judge || a.mine ? (
              a.laughs > 0 && (
                <span className="rc-laugh" aria-label={`${a.laughs} ketawa`}>
                  <Laugh />
                  {a.laughs}
                </span>
              )
            ) : (
              <button
                className="rc-laugh"
                aria-pressed={a.laughed}
                disabled={!!game.winner}
                aria-label={`Ketawa, ${a.laughs} orang`}
                onClick={() => act({ t: "laugh", at: i })}
              >
                <Laugh />
                {a.laughs || ""}
              </button>
            )}
          </li>
        ))}
      </ul>
    );
  return (
    <Frame portrait={portrait} short={h < 480} cardW={90}>
      <div className="rc">
        <TopBar view={view}>
          <button className="link" onClick={() => setGuide(true)}>
            Panduan
          </button>
        </TopBar>
        <ul className="rc-seats" aria-label="Pemain">
          {view.seats
            .filter((s) => game.players.some((p) => p.id === s.id))
            .map((s) => {
              const no = view.seats.indexOf(s),
                j = s.id === game.judge,
                wait = game.waiting.includes(s.id);
              return (
                <li
                  key={s.id}
                  data-seat={s.id}
                  className={`${j ? "judge" : ""}${won?.p === s.id ? " won" : ""}${s.id === view.you ? " you" : ""}`}
                >
                  <i className={`p${no}`}>{s.name[0].toUpperCase()}</i>
                  <span>{nameIn(view, s.id)}</span>
                  <b>{game.players.find((p) => p.id === s.id)!.score}</b>
                  <em>
                    {presence(s) ||
                      (j
                        ? "juri"
                        : game.phase === "answer"
                          ? wait
                            ? "memilih"
                            : "sudah"
                          : "")}
                  </em>
                </li>
              );
            })}
        </ul>
        <section className="rc-flyer" aria-live="polite">
          <p key={`${game.round}${preview.join()}`}>
            <Filled prompt={game.prompt} texts={preview} />
          </p>
          <small>
            Ronde {game.round}, sampai {game.goal} poin
          </small>
        </section>
        <div className="rc-body">{body}</div>
        <footer className="rc-dock">
          <div>
            <strong>{title}</strong>
            <span>{sub}</span>
          </div>
          {late && game.canSwap && (
            <button className="btn" onClick={() => setSwap(true)}>
              Ganti kartu
            </button>
          )}
          {late && (
            <button
              className="btn primary"
              disabled={picked.length !== game.pick}
              onClick={() => act({ t: "send", ids: picked })}
            >
              Kirim
            </button>
          )}
          {judge && game.phase === "judge" && (
            <button
              className="btn primary"
              disabled={choice === null}
              onClick={() => act({ t: "pick", at: choice })}
            >
              Pilih ini
            </button>
          )}
          {game.phase !== "show" && !game.winner && (
            <span className="rc-left">
              <Timer game={game} />
            </span>
          )}
        </footer>
      </div>
      {swap && (
        <Confirm
          title="Ganti semua kartu?"
          text="Tujuh kartumu diganti yang baru. Cuma bisa sekali sepanjang permainan."
          yes="Ganti"
          onYes={() => {
            act({ t: "swap" });
            setSwap(false);
            setPicked([]);
          }}
          onClose={() => setSwap(false)}
        />
      )}
      {guide && (
        <RecehGuide
          onClose={() => setGuide(false)}
          alert={
            late || (judge && game.phase === "judge") ? "Kamu ditunggu." : ""
          }
        />
      )}
    </Frame>
  );
}
const low = (view: RoomView, id: string) =>
  id === view.you ? "kamu" : nameIn(view, id);
