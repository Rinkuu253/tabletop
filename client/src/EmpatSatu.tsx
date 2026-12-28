// Layar Empat Satu: tumpukan dan buangan di tengah, nilai tangan selalu terlihat.
import { useEffect, useState } from "react";
import { tally } from "../../server/src/empatsatu-rules";
import type { EmpatSatuView, PCard, RoomView } from "../../server/src/protocol";
import { Face, name, SuitMark } from "./faces";
import { away, Dot, KartuFrame, useSizes } from "./KartuMeja";
import { EmpatSatuGuide } from "./KartuGuides";
import { act, oops } from "./net";
import {
  around,
  Hand,
  lastLine,
  nameIn,
  thick,
  Timer,
  useLanding,
} from "./parts";
import "./kampung.css";

const LABEL = ["wajik", "keriting", "hati", "sekop"];

export function EmpatSatu({
  view,
  game,
}: {
  view: RoomView;
  game: EmpatSatuView;
}) {
  const sizes = useSizes(true),
    { me, others } = around(view);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(null), [game.phase, game.turn, game.round]);
  const mine = game.turn === view.you && !game.winner,
    drawing = mine && game.phase === "draw",
    tossing = mine && game.phase === "discard";
  const last = view.events.findLast((x) => x.e.t === "toss"),
    land = useLanding(last?.n ?? 0, last?.e.t === "toss" ? last.e.p : null);
  const pile = (id: string) =>
      game.players.find((p) => p.id === id)?.pile ?? [],
    score = (id: string) => game.players.find((p) => p.id === id)?.score ?? 0;
  const i = view.seats.findIndex((s) => s.id === view.you),
    before = view.seats[(i + view.seats.length - 1) % view.seats.length].id,
    after = view.seats[(i + 1) % view.seats.length].id;
  // Yang ditampilkan di tengah: buangan yang diperebutkan sekarang. Selama giliran membuang, buangan orang sebelum dia
  const from =
    game.from ??
    view.seats[
      (view.seats.findIndex((s) => s.id === game.turn) +
        view.seats.length -
        1) %
        view.seats.length
    ].id;
  const heap = pile(from),
    rest = picked ? game.hand.filter((c) => c.id !== picked) : null,
    next = rest?.length === 4 ? tally(rest) : null;

  const draw = () =>
    drawing
      ? game.empty
        ? oops("Tumpukan habis")
        : act({ t: "draw" })
      : oops(tossing ? "Buang satu kartu dulu" : "Belum giliran kamu");
  const take = () =>
    drawing && game.offer
      ? act({ t: "take" })
      : oops(
          tossing
            ? "Buang satu kartu dulu"
            : mine
              ? "Belum ada buangan"
              : "Belum giliran kamu",
        );
  const toss = (c: PCard) => {
    if (drawing) return oops("Ambil kartu dulu");
    if (!mine) return oops("Belum giliran kamu");
    if (c.id === game.takenId)
      return oops("Baru diambil dari buangan, tidak boleh langsung dibuang");
    act({ t: "discard", id: c.id });
  };
  const status =
    game.phase === "show"
      ? "Semua kartu dibuka"
      : drawing
        ? game.canClose
          ? "Empat kartu selambang. Tutup sekarang?"
          : game.empty
            ? "Tumpukan habis"
            : "Ambil satu kartu"
        : tossing
          ? next
            ? `Kalau ini dibuang, nilaimu ${next.value}`
            : "Buang satu kartu"
          : `Giliran ${nameIn(view, game.turn)}`;
  const e = view.events.findLast(
    (x) => x.e.t === "toss" || x.e.t === "log" || x.e.t === "start",
  )?.e;
  const line =
    drawing && game.canClose
      ? "Yang nilainya paling tinggi menang, bukan yang menutup."
      : tossing
        ? `${nameIn(view, after)} boleh mengambil buanganmu`
        : e?.t === "toss"
          ? `${nameIn(view, e.p)} buang ${name(e.card)}`
          : lastLine(view);
  const value = game.hand.length === 4 ? game : tally(game.hand);

  const table = (
    <section className="km-table es-table" aria-label="Meja">
      <div className="es-heaps">
        <button
          className={`deck back${drawing && !game.empty ? " hint" : ""}${game.empty ? " gone" : ""}`}
          style={thick(game.deck * 2)}
          aria-disabled={!drawing || game.empty}
          aria-label={`Ambil dari tumpukan, sisa ${game.deck}`}
          onClick={draw}
        >
          <span>{game.deck}</span>
        </button>
        <button
          className={`es-pile${drawing && game.offer ? " can" : ""}`}
          aria-disabled={!drawing || !game.offer}
          aria-label={
            heap.length
              ? `Buangan ${nameIn(view, from)}: ${name(heap.at(-1)!)}`
              : "Belum ada buangan"
          }
          onClick={take}
        >
          {heap.length ? (
            <div
              key={heap.at(-1)!.id}
              ref={
                last?.e.t === "toss" && last.e.card.id === heap.at(-1)!.id
                  ? land
                  : undefined
              }
              className="card"
            >
              <Face card={heap.at(-1)!} />
            </div>
          ) : (
            <span className="card slot" />
          )}
          <small>
            {heap.length
              ? from === view.you
                ? "Buanganmu"
                : `Dari ${nameIn(view, from)}`
              : "Buangan"}
          </small>
        </button>
      </div>
      <div className="km-say" aria-live="polite">
        <strong className={mine ? "mine" : ""}>{status}</strong>
        <span>{line}</span>
      </div>
      {game.phase === "show" && game.result && (
        <RoundEnd view={view} game={game} />
      )}
    </section>
  );
  const buttons = drawing ? (
    <>
      {game.canClose && !game.empty && (
        <button className="btn danger hot" onClick={() => act({ t: "close" })}>
          TUTUP, nilai {game.value}
        </button>
      )}
      <button className="btn" disabled={!game.offer} onClick={take}>
        Ambil buangan
      </button>
      {game.empty ? (
        <button className="btn primary" onClick={() => act({ t: "close" })}>
          Buka kartu
        </button>
      ) : (
        <button className="btn primary" onClick={draw}>
          Ambil tumpukan
        </button>
      )}
    </>
  ) : (
    <button
      className="btn primary"
      disabled={!tossing || !picked || picked === game.takenId}
      onClick={() => toss(game.hand.find((c) => c.id === picked)!)}
    >
      Buang
    </button>
  );
  return (
    <KartuFrame
      view={view}
      game={game}
      me={me}
      className="es"
      sizes={sizes}
      guide={(close) => <EmpatSatuGuide onClose={close} />}
      head={
        <ul className={`es-seats n${others.length}`} aria-label="Lawan">
          {others.map((s) => {
            const p = pile(s.id);
            return (
              <li
                key={s.id}
                data-seat={s.id}
                className={game.turn === s.id && !game.winner ? "active" : ""}
              >
                <Dot view={view} id={s.id} />
                <div>
                  <b>{s.name}</b>
                  <small>
                    {away(s) ||
                      (s.id === before
                        ? "Sebelum kamu"
                        : s.id === after
                          ? "Sesudah kamu"
                          : `${game.rounds > 1 ? `${score(s.id)} poin` : "Lawan"}`)}
                  </small>
                  {game.rounds > 1 && (s.id === before || s.id === after) && (
                    <small>{score(s.id)} poin</small>
                  )}
                </div>
                {p.length ? (
                  <div
                    className="card"
                    role="img"
                    aria-label={`Buangan teratas: ${name(p.at(-1)!)}`}
                  >
                    <Face card={p.at(-1)!} />
                  </div>
                ) : (
                  <span className="card slot" />
                )}
                {game.turn === s.id && !game.winner && <Timer game={game} />}
              </li>
            );
          })}
        </ul>
      }
      table={table}
      buttons={buttons}
      note={game.rounds > 1 && <em>{score(view.you)} poin</em>}
      hand={
        <div className="es-hand">
          <div
            className="es-value"
            aria-label={`Nilai tanganmu ${value.value} dari 41`}
          >
            <small>
              Nilaimu, <SuitMark suit={value.suit} /> {LABEL[value.suit]}
            </small>
            <strong>
              {value.value}
              <i>/41</i>
            </strong>
            <span>
              <i style={{ width: `${Math.max(0, value.value) / 0.41}%` }} />
            </span>
          </div>
          <Hand
            cards={game.hand}
            cardW={sizes.cardW}
            owner={view.you}
            fan={false}
            spread={1}
            up={(c) => picked === c.id}
            fresh={game.freshId}
            dim={(c) => c.suit !== value.suit}
            label={name}
            face={(c) => <Face card={c} />}
            onFling={toss}
            onTap={(c) => {
              if (picked === c.id && tossing) toss(c);
              else setPicked(picked === c.id ? null : c.id);
            }}
          />
        </div>
      }
    />
  );
}

const HOW = {
  tutup: "menutup ronde",
  pas: "dapat 41 pas",
  habis: "membuka kartu karena tumpukan habis",
};
function RoundEnd({ view, game }: { view: RoomView; game: EmpatSatuView }) {
  const r = game.result!,
    top = r.hands[0];
  return (
    <div className="km-end">
      <h2>
        {top.id === view.you
          ? "Kamu menang ronde ini!"
          : `${nameIn(view, top.id)} menang ronde ini`}
      </h2>
      <p>
        {nameIn(view, r.by)} {HOW[r.how]}.
      </p>
      <Hands view={view} game={game} />
      {!game.winner && (
        <>
          <p>
            Ronde {game.round + 1} dari {game.rounds} sebentar lagi.
          </p>
          <span className="km-wait">
            <i style={{ animationDuration: `${game.pauseMs}ms` }} />
          </span>
        </>
      )}
    </div>
  );
}
/** Isi tangan semua orang; kartu yang mengurangi nilai dibuat redup */
export function Hands({ view, game }: { view: RoomView; game: EmpatSatuView }) {
  const [names] = useState<Record<string, string>>(() =>
    Object.fromEntries(view.seats.map((s) => [s.id, nameIn(view, s.id)])),
  );
  return (
    <ol className="es-hands">
      {game.result!.hands.map((h) => (
        <li key={h.id}>
          <b>{names[h.id] ?? "Pemain"}</b>
          <span>
            {[...h.hand]
              .sort(
                (a, b) =>
                  Number(b.suit === h.suit) - Number(a.suit === h.suit) ||
                  b.rank - a.rank,
              )
              .map((c) => (
                <span
                  key={c.id}
                  className={`card${c.suit === h.suit ? "" : " minus"}`}
                  role="img"
                  aria-label={name(c)}
                >
                  <Face card={c} />
                </span>
              ))}
          </span>
          <strong>{h.value}</strong>
          {game.rounds > 1 && (
            <small>
              total {game.players.find((p) => p.id === h.id)?.score}
            </small>
          )}
        </li>
      ))}
    </ol>
  );
}
