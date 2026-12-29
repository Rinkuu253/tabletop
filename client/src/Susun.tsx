// Layar Capsa Susun: tiga baris diisi 13 kartu. Ketuk dua kartu untuk menukarnya, lalu kunci.
import { useState } from "react";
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
  const bad = (i: number) =>
    !mine.out &&
    !dragon &&
    i > 0 &&
    compare(value(rows[i - 1]), value(rows[i])) > 0;

  const tap = (id: string) => {
    if (!open) return;
    if (!picked || picked === id) return setPicked(picked ? null : id);
    setOrder(order.map((x) => (x === id ? picked : x === picked ? id : x)));
    setPicked(null);
    play("card");
  };
  const row = (cs: PCard[], tappable = false) => (
    <div className="cs-cards">
      {cs.map((c) =>
        tappable ? (
          <button
            key={c.id}
            type="button"
            className={`card${picked === c.id ? " up" : ""}`}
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

  const show = game.phase === "show",
    mineRows = mine.rows;
  const table = (
    <section className="km-table cs-table" aria-label="Meja">
      {show ? (
        <div className="cs-show">
          <p className="rd-say">
            {mine.net > 0
              ? `Kamu untung ${mine.net} chip`
              : mine.net < 0
                ? `Kamu rugi ${-mine.net} chip`
                : "Ronde ini impas"}
          </p>
          <ul className={`n${game.players.filter((p) => p.rows).length}`}>
            {[mine, ...others.map((s) => of(s.id))].map((p) => {
              if (!p.rows) return null;
              const v =
                p !== mine && mineRows ? versus(mineRows, p.rows) : null;
              return (
                <li key={p.id} data-seat={p.id}>
                  <header>
                    <b>{nameIn(view, p.id)}</b>
                    <em className={p.net > 0 ? "up" : p.net < 0 ? "down" : ""}>
                      {sign(p.net)}
                    </em>
                  </header>
                  {p.rows.map((cs, i) => (
                    <div
                      key={i}
                      className="cs-line"
                      style={{ animationDelay: `${i * 0.7}s` }}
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
                  ))}
                  {v && (
                    <footer>
                      {v.sweep ? "Sapu bersih, dobel. " : ""}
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
        <div className="cs-board">
          <div className="cs-rows">
            {rows.map((cs, i) => (
              <div
                key={i}
                className={`cs-slot s${SIZES[i]}${bad(i) ? " bad" : ""}`}
              >
                <small>
                  <b>{ROW_NAME[i]}</b> {HAND_NAME[value(cs)[0]]}
                  {bad(i) && ` · harus lebih kuat dari ${ROW_NAME[i - 1]}`}
                </small>
                {row(cs, open)}
              </div>
            ))}
          </div>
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
  ) : game.phase === "set" && !mine.out ? (
    <span className="rd-wait">Tunggu yang lain</span>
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
              <li key={s.id} data-seat={s.id}>
                <Dot view={view} id={s.id} />
                <div>
                  <b>{s.name}</b>
                  <small>
                    {away(s) ||
                      (p.out
                        ? "Chip habis"
                        : show
                          ? `${p.chips} chip`
                          : p.ready
                            ? "Sudah siap"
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
      note={<em>{mine.chips} chip</em>}
      hand={null}
    />
  );
}
