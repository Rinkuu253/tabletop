// Layar Bohong Dong: kotak bekal di tengah taplak, pengakuan di balon kata, dan tombol Bohong! yang besar.
import { useEffect, useState } from "react";
import {
  BEKAL,
  honest,
  MAX_PLAY,
  type Bekal,
} from "../../server/src/bohong-cards";
import type {
  BohongView,
  GameEvent,
  RoomView,
  SeatView,
} from "../../server/src/protocol";
import { BekalBack, BekalFace, FoodIcon, LunchBox } from "./bohongart";
import { BohongGuide } from "./PasarGuides";
import { act, oops } from "./net";
import {
  around,
  calm,
  clamp,
  Frame,
  lastLine,
  nameIn,
  presence,
  Timer,
  TopBar,
  useNewEvents,
  useViewport,
} from "./parts";
import "./bohong.css";

export function Bohong({ view, game }: { view: RoomView; game: BohongView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480;
  const { me, others } = around(view);
  const [picked, setPicked] = useState<string[]>([]),
    [claim, setClaim] = useState<Bekal | null>(null),
    [guide, setGuide] = useState(false);
  const mine = game.phase === "turn" && game.cur === view.you && !game.winner,
    say = game.claim ?? claim;
  const cards = game.hand.filter((c) => picked.includes(c.id)),
    fib = say ? cards.filter((c) => !honest(c.kind, say)).length : 0;
  useNewEvents(view, effect);
  useEffect(() => {
    setPicked((x) => x.filter((id) => game.hand.some((c) => c.id === id)));
  }, [game.hand.length]);
  useEffect(() => {
    if (!mine) setClaim(null);
  }, [mine]);

  const tap = (id: string, kind: Bekal) => {
    if (picked.includes(id)) return setPicked(picked.filter((x) => x !== id));
    if (picked.length >= MAX_PLAY)
      return oops(`Paling banyak ${MAX_PLAY} kartu`);
    setPicked([...picked, id]);
    // Pengakuan pertama ikut kartu pertama; tetap bisa diganti
    if (mine && !game.claim && !claim && kind !== "campur") setClaim(kind);
  };
  const send = () => {
    act({ t: "play", ids: picked, claim: say });
    setPicked([]);
  };
  const cardW = portrait
    ? clamp(66, Math.min(w * 0.2, h * 0.105), 100)
    : clamp(52, Math.min(h * 0.16, w * 0.085), 122);
  return (
    <Frame portrait={portrait} short={short} cardW={cardW}>
      <div className="bh">
        <TopBar view={view}>
          <button className="link" onClick={() => setGuide(true)}>
            Panduan
          </button>
        </TopBar>
        <ul className={`bh-seats n${others.length}`} aria-label="Lawan">
          {others.map((s) => (
            <Seat key={s.id} view={view} seat={s} game={game} />
          ))}
        </ul>
        <Middle view={view} game={game} />
        <div className="bh-dock">
          {game.canAccuse ? (
            <div className="bh-judge">
              <p>
                {nameIn(view, game.last!.p)} mengaku{" "}
                <b>
                  {game.last!.n} {BEKAL[game.claim!].name}
                </b>
                . Kamu pegang{" "}
                {game.hand.filter((c) => honest(c.kind, game.claim!)).length}{" "}
                dari {game.copies + 2} yang bisa cocok.
              </p>
              <div>
                <button
                  className="btn danger hot"
                  onClick={() => act({ t: "lie" })}
                >
                  Bohong!
                </button>
                <button className="btn" onClick={() => act({ t: "trust" })}>
                  Percaya
                </button>
              </div>
              <span className="bh-left">
                <Timer game={game} />
              </span>
            </div>
          ) : (
            <div className="bh-bar">
              <div className={`bh-me${mine ? " active" : ""}`}>
                <i className={`p${view.seats.indexOf(me)}`}>
                  {me.name[0].toUpperCase()}
                </i>
                <span>{me.name}</span>
                <b>{game.hand.length}</b>
                {mine && <Timer game={game} />}
              </div>
              {mine && (
                <span className="bh-do">
                  {game.claim && (
                    <button className="btn" onClick={() => act({ t: "pass" })}>
                      Lewat
                    </button>
                  )}
                  <button
                    className="btn primary"
                    disabled={!picked.length || !say}
                    onClick={send}
                  >
                    {picked.length && say
                      ? `"${picked.length} ${BEKAL[say].name}"`
                      : "Pilih kartu"}
                  </button>
                </span>
              )}
            </div>
          )}
          {mine && !game.claim ? (
            <div
              className="bh-claims"
              role="group"
              aria-label="Mau mengaku apa?"
            >
              <span>Mengaku isinya</span>
              <div>
                {game.kinds.map((k) => (
                  <button
                    key={k}
                    aria-pressed={claim === k}
                    style={{ background: BEKAL[k].c }}
                    onClick={() => setClaim(k)}
                  >
                    <FoodIcon kind={k} />
                    {BEKAL[k].name}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            !game.canAccuse && (
              <p className={`bh-hint${fib ? " fib" : ""}`}>
                {hint(view, game, mine, cards.length, fib)}
              </p>
            )
          )}
          {mine && !game.claim && picked.length > 0 && say && (
            <p className={`bh-hint${fib ? " fib" : ""}`}>
              {hint(view, game, mine, cards.length, fib)}
            </p>
          )}
          <div
            className="bh-hand"
            data-seat={view.you}
            role="group"
            aria-label="Kartu kamu"
          >
            <div>
              {game.hand.map((c, i) => (
                <button
                  key={c.id}
                  aria-pressed={picked.includes(c.id)}
                  aria-label={BEKAL[c.kind].name}
                  className={`${picked.includes(c.id) ? "up" : ""}${game.fresh.includes(c.id) ? " fresh" : ""}${i && game.hand[i - 1].kind === c.kind ? " same" : ""}${say && honest(c.kind, say) && (mine || game.claim) ? " fit" : ""}`}
                  onClick={() => tap(c.id, c.kind)}
                >
                  <BekalFace kind={c.kind} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      {guide && (
        <BohongGuide
          onClose={() => setGuide(false)}
          alert={
            mine ? "Giliran kamu." : game.canAccuse ? "Ada kiriman baru." : ""
          }
        />
      )}
    </Frame>
  );
}
function hint(
  view: RoomView,
  game: BohongView,
  mine: boolean,
  n: number,
  fib: number,
) {
  if (game.winner) return "";
  if (mine && n)
    return fib
      ? `${fib} dari ${n} kartu ini bohong. Muka datar, ya.`
      : "Semuanya jujur. Aman kalau dituduh.";
  if (mine)
    return `Masukkan 1 sampai ${MAX_PLAY} kartu dan mengaku itu ${BEKAL[game.claim!].name}, atau lewat.`;
  if (game.phase === "window")
    return game.last!.p === view.you
      ? "Kirimanmu sedang dipikirkan yang lain."
      : "Kamu percaya. Menunggu yang lain.";
  return "Kartu boleh dipilih dulu sebelum giliranmu.";
}

function Seat({
  view,
  seat,
  game,
}: {
  view: RoomView;
  seat: SeatView;
  game: BohongView;
}) {
  const last = game.last?.p === seat.id,
    cur = game.phase === "turn" && game.cur === seat.id && !game.winner;
  const note =
    presence(seat) ||
    (game.proof?.by === seat.id
      ? "menuduh"
      : game.phase === "window" && !last
        ? game.trust.includes(seat.id)
          ? "percaya"
          : "mikir…"
        : game.passed.includes(seat.id)
          ? "lewat"
          : "");
  return (
    <li
      data-seat={seat.id}
      className={`${cur ? "active" : ""}${last && !cur ? " last" : ""}${game.proof?.by === seat.id ? " by" : ""}`}
    >
      <i className={`p${view.seats.indexOf(seat)}`}>
        {seat.name[0].toUpperCase()}
      </i>
      <span>{seat.name}</span>
      <b aria-label={`${seat.cards} kartu`}>{seat.cards}</b>
      <em>{note}</em>
      {cur && <Timer game={game} />}
    </li>
  );
}

function Middle({ view, game }: { view: RoomView; game: BohongView }) {
  const who = (id: string) => nameIn(view, id),
    x = game.proof,
    open = game.phase === "open";
  const status = game.winner
    ? `${who(game.winner)} menang!`
    : x
      ? open
        ? x.lie
          ? `${who(x.p)} ketahuan bohong!`
          : `${who(x.p)} jujur!`
        : `${who(x.by)} menuduh ${x.p === view.you ? "kamu" : who(x.p)}!`
      : game.cur === view.you && game.phase === "turn"
        ? "Giliran kamu"
        : game.phase === "turn"
          ? `Giliran ${who(game.cur)}`
          : "Percaya tidak?";
  const sub =
    open && x ? `${who(x.loser)} mengangkut ${x.n} kartu` : lastLine(view);
  return (
    <div className="bh-mid">
      <div className="bh-spot">
        {game.last && game.claim ? (
          <div key={`${game.last.p}${game.pile}`} className="bh-bubble">
            <small>{who(game.last.p)}</small>
            <span>
              <FoodIcon kind={game.claim} />
              <strong>
                {game.last.n} {BEKAL[game.claim].name}
                {x ? "?" : "!"}
              </strong>
            </span>
          </div>
        ) : (
          <div className="bh-bubble none">
            <strong>{game.winner ? "" : "Kotaknya kosong"}</strong>
          </div>
        )}
        <LunchBox n={game.pile} open={!!x} />
        {x && (
          <div className={`bh-proof${open ? " open" : ""}`}>
            {Array.from({ length: game.last!.n }, (_, i) => (
              <span
                key={i}
                style={{ animationDelay: `${i * 140}ms` }}
                className={
                  open ? (honest(x.cards[i], game.claim!) ? "ok" : "no") : ""
                }
              >
                {open ? <BekalFace kind={x.cards[i]} /> : <BekalBack />}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="bh-status" aria-live="polite">
        <strong>{status}</strong>
        <span>{sub}</span>
      </div>
    </div>
  );
}

const spot = (q: string) => {
  const r = document.querySelector(q)?.getBoundingClientRect();
  return r && r.width
    ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    : null;
};
function effect(e: GameEvent) {
  if (
    e.t !== "bohong" ||
    calm() ||
    document.hidden ||
    e.do === "open" ||
    e.do === "clear"
  )
    return;
  const seat = spot(`.bh [data-seat="${e.p}"]`),
    box = spot(".bh-box"),
    [a, b] = e.do === "play" ? [seat, box] : [box, seat];
  if (!a || !b) return;
  for (let i = 0; i < Math.min(e.n, 8); i++) {
    const el = document.createElement("span");
    el.className = "bh-fly";
    el.setAttribute("aria-hidden", "true");
    document.body.append(el);
    const at = (x: number, y: number, more: string) =>
      `translate(${x}px, ${y}px) translate(-50%, -50%) ${more}`;
    el.animate(
      [
        { transform: at(a.x, a.y, "scale(.8)") },
        {
          transform: at(
            (a.x + b.x) / 2,
            (a.y + b.y) / 2 - 60,
            `rotate(${i * 25 - 40}deg) scale(1.15)`,
          ),
          offset: 0.55,
        },
        { transform: at(b.x, b.y, "rotate(10deg) scale(.6)"), opacity: 0.7 },
      ],
      {
        duration: 480,
        delay: i * 70,
        easing: "cubic-bezier(.35,.1,.35,1)",
        fill: "both",
      },
    ).finished.finally(() => el.remove());
  }
}
