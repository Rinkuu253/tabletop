// Layar Capsa Susun: tiga baris diisi 13 kartu. Ketuk dua kartu untuk menukarnya, lalu kunci.
import { useEffect, useState } from "react";
import {
  compare,
  HAND_NAME,
  naga,
  ordered,
  ROW_NAME,
  SIZES,
  value,
  versus,
} from "../../server/src/susun-rules";
import type { PCard, RoomView, SusunView } from "../../server/src/protocol";
import { Face, name } from "./faces";
import { away, Dot, KartuFrame, useSizes } from "./KartuMeja";
import { SusunGuide } from "./RondaGuides";
import { act } from "./net";
import { around, nameIn } from "./parts";
import { Count, Next, Opener, useFresh, useSteps } from "./Ronda";
import { play } from "./sound";
import "./ronda.css";

const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const cut = (cards: PCard[]) => [
  cards.slice(0, 3),
  cards.slice(3, 8),
  cards.slice(8),
];

export function Susun({ view, game }: { view: RoomView; game: SusunView }) {
  const sizes = useSizes(true),
    { me, others } = around(view),
    of = (id: string) => game.players.find((p) => p.id === id)!,
    mine = of(view.you);
  // Urutan 13 kartu: 3 pertama di depan, 5 di tengah, sisanya di belakang.
  // Layarnya tetap sama antar ronde, jadi urutan dan pilihan dari kartu ronde lalu harus dibuang.
  const [saved, setOrder] = useState<string[]>([]),
    [tapped, setPicked] = useState<string | null>(null),
    held = new Set(game.hand.map((c) => c.id)),
    order =
      saved.length === held.size && saved.every((id) => held.has(id))
        ? saved
        : [...held],
    picked = tapped && held.has(tapped) ? tapped : null;
  const cards = order.map((id) => game.hand.find((c) => c.id === id)!),
    rows = game.mine ?? cut(cards),
    open = game.phase === "set" && !game.mine && !mine.out,
    dragon = !mine.out && naga(game.hand),
    ok = !mine.out && (dragon || ordered(rows));
  const show = game.phase === "show",
    // Ronde baru: kocok dulu, lalu kartunya terbang masuk satu per satu
    opening = useFresh(game.round, 1300),
    dealing = useFresh(game.round, 2400),
    // Adu: langkah 1..3 membuka Depan, Tengah, Belakang; langkah 4 jumlahnya
    { step, skip } = useSteps(show, 4, 1200),
    [swapped, setSwapped] = useState<string[]>([]),
    locked = !show && !!game.mine;
  useEffect(() => {
    if (!opening) play("flip");
  }, [opening]);
  useEffect(() => {
    if (locked) play("build");
  }, [locked]);
  useEffect(() => {
    if (!step) return;
    if (step === 4) return play(mine.net >= 0 ? "coin" : "bad");
    play("flip");
  }, [step]);
  const bad = (i: number) =>
    !mine.out &&
    !dragon &&
    i > 0 &&
    compare(value(rows[i - 1]), value(rows[i])) > 0;

  const tap = (id: string) => {
    if (!open) return;
    if (!picked || picked === id) return setPicked(picked ? null : id);
    setOrder(order.map((x) => (x === id ? picked : x === picked ? id : x)));
    setSwapped([id, picked]);
    setPicked(null);
    play("card");
  };
  const row = (cs: PCard[], tappable = false, from = 0) => (
    <div className="cs-cards">
      {cs.map((c, k) =>
        tappable ? (
          <button
            key={c.id}
            type="button"
            className={`card${picked === c.id ? " up" : ""}${dealing ? " deal" : swapped.includes(c.id) ? " pop" : ""}`}
            style={{ animationDelay: dealing ? `${(from + k) * 70}ms` : "0ms" }}
            aria-label={name(c)}
            aria-pressed={picked === c.id}
            onClick={() => tap(c.id)}
          >
            <Face card={c} />
          </button>
        ) : (
          <div key={c.id} className="card" role="img" aria-label={name(c)}>
            <Face card={c} />
          </div>
        ),
      )}
    </div>
  );

  const mineRows = mine.rows,
    done = step === 4;
  const table = (
    <section className="km-table cs-table" aria-label="Meja">
      {opening && !show && (
        <Opener title={`Ronde ${game.round} dari ${game.rounds}`} />
      )}
      {show ? (
        <div className="cs-show" onClick={skip}>
          <p className="rd-say" key={done ? "net" : step} aria-live="polite">
            {!done ? (
              step ? (
                `${ROW_NAME[step - 1]}...`
              ) : (
                "Adu!"
              )
            ) : mine.net ? (
              <>
                Kamu {mine.net > 0 ? "untung" : "rugi"}{" "}
                <Count to={mine.net} bare /> chip
              </>
            ) : (
              "Ronde ini impas"
            )}
          </p>
          <ul className={`n${game.players.filter((p) => p.rows).length}`}>
            {[mine, ...others.map((s) => of(s.id))].map((p) => {
              if (!p.rows) return null;
              const v =
                p !== mine && mineRows ? versus(mineRows, p.rows) : null;
              return (
                <li
                  key={p.id}
                  data-seat={p.id}
                  className={done && p.net > 0 ? "rd-won" : ""}
                >
                  <header>
                    <b>{nameIn(view, p.id)}</b>
                    {done && (
                      <em
                        className={p.net > 0 ? "up" : p.net < 0 ? "down" : ""}
                      >
                        <Count to={p.net} />
                      </em>
                    )}
                  </header>
                  {p.rows.map((cs, i) =>
                    // Barismu selalu terlihat; punya lawan dibuka giliran demi giliran
                    p !== mine && step <= i ? (
                      <div key={i} className="cs-line">
                        <div className="cs-cards">
                          {cs.map((c) => (
                            <span key={c.id} className="card back" />
                          ))}
                        </div>
                        <small>&nbsp;</small>
                      </div>
                    ) : (
                      <div
                        key={`${i}-open`}
                        className={`cs-line${p !== mine ? " rd-turn" : ""}${step === i + 1 ? " rd-now" : ""}`}
                      >
                        {row(cs)}
                        <small>
                          {HAND_NAME[value(cs)[0]]}
                          {v && v.rows[i] !== 0 && (
                            <b className={v.rows[i] > 0 ? "up" : "down"}>
                              {v.rows[i] > 0 ? "kamu menang" : "kamu kalah"}
                            </b>
                          )}
                        </small>
                      </div>
                    ),
                  )}
                  {v && done && (
                    <footer className={v.sweep ? "sweep" : ""}>
                      {v.sweep ? "SAPU BERSIH, dobel! " : ""}
                      Poinmu {sign(v.total)}
                    </footer>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : mine.out ? (
        <p className="rd-say">Chipmu habis. Tunggu sampai selesai.</p>
      ) : (
        <div className={`cs-board${locked ? " locked" : ""}`}>
          <div className="cs-rows" key={game.round}>
            {rows.map((cs, i) => (
              <div
                key={i}
                className={`cs-slot s${SIZES[i]}${bad(i) ? " bad" : ""}`}
              >
                <small>
                  <b>{ROW_NAME[i]}</b> {HAND_NAME[value(cs)[0]]}
                  {bad(i) && ` · harus lebih kuat dari ${ROW_NAME[i - 1]}`}
                </small>
                {row(cs, open, i ? 3 + (i - 1) * 5 : 0)}
              </div>
            ))}
          </div>
          {locked && <p className="cs-stamp">TERKUNCI</p>}
        </div>
      )}
    </section>
  );
  const buttons = open ? (
    <>
      <button
        className="btn"
        disabled={!game.tip}
        onClick={() => {
          setOrder(game.tip!.flat());
          setPicked(null);
          play("card");
        }}
      >
        Saran
      </button>
      <button
        className="btn primary"
        disabled={!ok}
        onClick={() =>
          act({ t: "set", rows: rows.map((r) => r.map((c) => c.id)) })
        }
      >
        {dragon ? "NAGA! Kunci" : "Kunci susunan"}
      </button>
    </>
  ) : locked ? (
    <span className="rd-wait rd-dots">Menunggu yang lain</span>
  ) : show && done && !game.winner ? (
    <Next
      label={`Lanjut ronde ${game.round + 1}`}
      pressed={game.ready.includes(view.you)}
      pauseMs={game.pauseMs - 4800}
    />
  ) : null;
  return (
    <KartuFrame
      view={view}
      game={game}
      me={me}
      className="rd cs"
      sizes={sizes}
      guide={(close) => <SusunGuide onClose={close} />}
      head={
        <ul className="cs-seats" aria-label="Lawan">
          <li className="cs-round">
            Ronde {game.round}/{game.rounds}
          </li>
          {others.map((s) => {
            const p = of(s.id);
            return (
              <li
                key={s.id}
                data-seat={s.id}
                className={!show && p.ready ? "ready" : ""}
              >
                <Dot view={view} id={s.id} />
                <div>
                  <b>{s.name}</b>
                  <small>
                    {away(s) ||
                      (p.out
                        ? "Chip habis"
                        : show
                          ? `${done ? p.chips : p.chips - p.net} chip`
                          : p.ready
                            ? "✓ Siap"
                            : "Menyusun...")}
                  </small>
                </div>
              </li>
            );
          })}
        </ul>
      }
      table={table}
      buttons={buttons}
      note={<em>{show && !done ? mine.chips - mine.net : mine.chips} chip</em>}
      hand={null}
    />
  );
}
