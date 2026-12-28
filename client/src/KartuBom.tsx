// Layar Kartu Bom: gudang paket di malam hari. Lawan di atas, kartu yang dimainkan di tengah, paket berjejer di ban berjalan.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AIMED,
  BOM_CARDS,
  BOM_EVENTS,
  BOM_KINDS,
  isItem,
  type BomEventId,
  type BomKind,
} from "../../server/src/bom-cards";
import type {
  BomCard,
  BomView,
  GameEvent,
  RoomView,
  SeatView,
} from "../../server/src/protocol";
import { BomFace, Bomb, EventIcon, Parcel } from "./bomart";
import { BomGuide } from "./BomGuide";
import { Modal } from "./Modal";
import { act, oops } from "./net";
import {
  around,
  calm,
  clamp,
  Frame,
  lastLine,
  nameIn,
  presence,
  tilt,
  Timer,
  TopBar,
  useNewEvents,
  useViewport,
} from "./parts";
import "./bom.css";

/** Kartu yang sudah dipilih tapi masih butuh sasaran */
interface Ask {
  kind: BomKind;
  ids: string[];
  trio: boolean;
  target: string | null;
}
const nameOf = (k: BomKind) => BOM_CARDS[k].name;

export function KartuBom({ view, game }: { view: RoomView; game: BomView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480;
  const { me, others } = around(view);
  const [picked, setPicked] = useState<BomKind | null>(null);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [guide, setGuide] = useState(false);
  const mine = game.turn === view.you && !game.winner,
    out = game.out.includes(view.you),
    you = game.cur === view.you;
  const groups = BOM_KINDS.flatMap((kind) => {
    const cards = game.hand.filter((c) => c.kind === kind);
    return cards.length ? [{ kind, cards }] : [];
  });
  const held = groups.find((g) => g.kind === picked);
  const alive = others.filter((s) => !game.out.includes(s.id)),
    foes = alive.filter((s) => s.cards > 0);
  /** Hidung dan loker boleh ke yang tangannya kosong; yang mengambil kartu tidak */
  const aims = (k: BomKind) => (k === "hidung" || k === "tukar" ? alive : foes);
  useNewEvents(view, effect);
  useEffect(() => {
    if (picked && !held) setPicked(null);
  }, [held]);
  useEffect(() => {
    setAsk(null);
    if (game.phase !== "turn") setPicked(null);
  }, [game.phase, game.cur]);

  const send = (a: Ask) => {
    act(
      AIMED.includes(a.kind)
        ? { t: "play", id: a.ids[0], target: a.target }
        : { t: "combo", ids: a.ids, target: a.target },
    );
    setAsk(null);
    setPicked(null);
  };
  const start = (kind: BomKind, ids: string[]) => {
    const who = aims(kind);
    if (!who.length) return oops("Tidak ada lawan yang punya kartu");
    const a = {
      kind,
      ids,
      trio: ids.length === 3,
      target: who.length === 1 ? who[0].id : null,
    };
    if (a.target && !a.trio) send(a);
    else setAsk(a);
  };
  const play = (kind: BomKind, cards: BomCard[], n: number) => {
    if (isItem(kind) || AIMED.includes(kind))
      return start(
        kind,
        cards.slice(0, n).map((c) => c.id),
      );
    act({ t: "play", id: cards[0].id });
    setPicked(null);
  };
  const open = () => {
    if (mine && game.phase === "turn") act({ t: "draw" });
    else
      oops(
        game.phase === "window" && you
          ? "Tunggu kartunya jalan dulu"
          : "Belum giliran kamu",
      );
  };

  const cardW = portrait
    ? clamp(76, Math.min(w * 0.225, h * 0.115), 104)
    : clamp(56, Math.min(h * 0.145, w * 0.09), 118);
  const alarm =
    game.phase === "bom" || game.phase === "boom" || game.phase === "hide";
  return (
    <Frame portrait={portrait} short={short} cardW={cardW}>
      <div className={`kb${alarm ? " alarm" : ""}${game.dark ? " dark" : ""}`}>
        <TopBar view={view} />
        <ul className={`kb-seats n${others.length}`} aria-label="Lawan">
          {others.map((s) => (
            <Seat key={s.id} seat={s} no={view.seats.indexOf(s)} game={game} />
          ))}
        </ul>
        <Stage view={view} game={game} out={out} guide={() => setGuide(true)} />
        <Belt
          view={view}
          game={game}
          out={out}
          can={mine && game.phase === "turn"}
          open={open}
        />
        <div className="kb-dock">
          <div className="kb-bar">
            <div
              className={`kb-me${mine ? " active" : ""}${out ? " out" : ""}`}
            >
              <i className={`p${view.seats.indexOf(me)}`}>
                {me.name[0].toUpperCase()}
              </i>
              <span>{me.name}</span>
              <b>{me.cards}</b>
              {mine && <Timer game={game} />}
            </div>
            {mine && game.phase === "bom" ? (
              <button
                className="btn danger hot"
                onClick={() => act({ t: "cut" })}
              >
                Gunting kabelnya!
              </button>
            ) : mine && game.phase === "give" ? (
              <button
                className="btn primary"
                disabled={!held}
                onClick={() => act({ t: "give", id: held!.cards[0].id })}
              >
                Kasih kartu ini
              </button>
            ) : (
              !out &&
              game.phase !== "hide" &&
              !(mine && game.phase === "sort") && (
                <button
                  className="btn primary"
                  disabled={!mine || game.phase !== "turn"}
                  onClick={open}
                >
                  Buka paket
                </button>
              )
            )}
          </div>
          {mine && game.phase === "hide" ? (
            <Hide view={view} game={game} />
          ) : mine && game.phase === "sort" ? (
            <Sort game={game} />
          ) : (
            <>
              <Info
                view={view}
                game={game}
                held={held}
                mine={mine}
                out={out}
                play={play}
              />
              <div
                className="kb-hand"
                data-seat={view.you}
                role="group"
                aria-label="Kartu kamu"
              >
                <div>
                  {groups.map(({ kind, cards }) => (
                    <button
                      key={kind}
                      aria-pressed={picked === kind}
                      aria-label={`${nameOf(kind)}, ${cards.length} lembar`}
                      className={`${picked === kind ? "up" : ""}${cards.some((c) => c.id === game.news?.id) ? " fresh" : ""}${kind === "gunting" && mine && game.phase === "bom" ? " ready" : ""}`}
                      onClick={() =>
                        kind === "gunting" && mine && game.phase === "bom"
                          ? act({ t: "cut" })
                          : setPicked(picked === kind ? null : kind)
                      }
                    >
                      {cards.slice(1, 3).map((c) => (
                        <u key={c.id} />
                      ))}
                      <BomFace kind={kind} n={cards.length} />
                    </button>
                  ))}
                  {!groups.length && !out && <p>Tanganmu kosong</p>}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <Happening game={game} />
      {ask && (
        <Target
          view={view}
          ask={ask}
          foes={aims(ask.kind)}
          pick={(target) =>
            ask.trio ? setAsk({ ...ask, target }) : send({ ...ask, target })
          }
          want={(want) => {
            act({ t: "combo", ids: ask.ids, target: ask.target, want });
            setAsk(null);
            setPicked(null);
          }}
          onClose={() => setAsk(null)}
        />
      )}
      {guide && (
        <BomGuide
          onClose={() => setGuide(false)}
          alert={
            mine
              ? "Giliran kamu."
              : game.canRetur
                ? "Ada kartu yang bisa diretur."
                : ""
          }
        />
      )}
    </Frame>
  );
}

function Seat({
  seat,
  no,
  game,
}: {
  seat: SeatView;
  no: number;
  game: BomView;
}) {
  const out = game.out.includes(seat.id),
    active = game.turn === seat.id && !game.winner,
    owner = game.cur === seat.id && !game.winner;
  const note = out
    ? "Meledak"
    : presence(seat) ||
      (owner && game.left > 1
        ? `${game.left} giliran`
        : !owner && game.next === seat.id && !game.winner
          ? "Berikutnya"
          : "");
  return (
    <li
      className={`${active ? "active" : ""}${out ? " out" : ""}`}
      data-seat={seat.id}
    >
      <i className={`p${no}`}>
        {out ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l4 4M10 6l-4 4M14 6l4 4M18 6l-4 4M7 17q5-4 10 0" />
          </svg>
        ) : (
          seat.name[0].toUpperCase()
        )}
      </i>
      <span>{seat.name}</span>
      {!out && <b aria-label={`${seat.cards} kartu`}>{seat.cards}</b>}
      {note && <em>{note}</em>}
      {active && <Timer game={game} />}
    </li>
  );
}

/** Kartu yang baru dimainkan, atau bom yang baru terbuka */
function Stage({
  view,
  game,
  out,
  guide,
}: {
  view: RoomView;
  game: BomView;
  out: boolean;
  guide: () => void;
}) {
  const who = (id: string) => nameIn(view, id),
    low = (id: string) => (id === view.you ? "kamu" : who(id));
  const x = game.pending,
    top = game.pile.length,
    you = game.cur === view.you,
    wait = game.turn === view.you;
  const bomb =
    game.phase === "bom" || game.phase === "boom" || game.phase === "hide";
  const status = game.winner
    ? `${who(game.winner)} selamat!`
    : game.phase === "boom"
      ? `${who(game.cur)} tidak punya gunting…`
      : game.phase === "bom"
        ? you
          ? "Paket ini berdetak!"
          : `${who(game.cur)} membuka bom!`
        : game.phase === "hide"
          ? you
            ? "Jinak. Sekarang selipkan lagi"
            : `${who(game.cur)} menyelipkan bomnya`
          : game.phase === "sort"
            ? you
              ? "Susun tiga paket teratas"
              : `${who(game.cur)} merapikan rak`
            : game.phase === "give"
              ? wait
                ? `Kasih satu kartu ke ${low(x!.p)}`
                : `${who(game.turn)} memilih kartu`
              : x
                ? x.off
                  ? "Diretur!"
                  : x.what === "card"
                    ? nameOf(x.kind)
                    : `${x.what === "pair" ? 2 : 3} kembar`
                : you
                  ? game.left > 1
                    ? `Giliran kamu, ${game.left} kali`
                    : "Giliran kamu"
                  : `Giliran ${who(game.cur)}${game.left > 1 ? `, ${game.left} kali` : ""}`;
  return (
    <div className="kb-stage">
      <button className="kb-help" onClick={guide}>
        Panduan
      </button>
      <div className="kb-tags">
        {game.soon !== null && !game.winner && (
          <span>Kejadian {game.soon} paket lagi</span>
        )}
        {game.dark && <b>Lampu mati</b>}
        {game.locked && <b>Retur ditutup</b>}
        {game.dir === -1 && <b>Giliran mundur</b>}
      </div>
      <div className="kb-spot">
        {bomb ? (
          <svg
            key="bom"
            className={`kb-bomb ${game.phase}`}
            viewBox="-60 -62 120 104"
            role="img"
            aria-label="Bom"
          >
            <Bomb />
          </svg>
        ) : (
          <div
            className="kb-pile"
            aria-label={
              top
                ? `Kartu terakhir ${nameOf(game.pile[top - 1].kind)}`
                : "Belum ada kartu yang dimainkan"
            }
          >
            {!top && <span className="kb-empty" />}
            {game.pile.map((c, i) => (
              <div
                key={`${i}${c.kind}${c.p}`}
                className="kb-card"
                style={{
                  rotate: `${tilt((i + 1) * 7 + BOM_KINDS.indexOf(c.kind)) / (i === top - 1 ? 3 : 1)}deg`,
                }}
              >
                <BomFace
                  kind={c.kind}
                  n={
                    i === top - 1 &&
                    x &&
                    !x.off &&
                    x.last === x.p &&
                    x.what !== "card"
                      ? x.what === "pair"
                        ? 2
                        : 3
                      : 1
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="kb-say" aria-live="polite">
        <strong className={wait && game.phase !== "window" ? "mine" : ""}>
          {status}
        </strong>
        <span>{lastLine(view)}</span>
        {game.phase === "window" && (
          <span className="kb-window">
            <Timer game={game} />
          </span>
        )}
        {game.canRetur ? (
          <button className="btn shout hot" onClick={() => act({ t: "retur" })}>
            {game.pending?.off ? "Balas Retur!" : "Retur!"}
          </button>
        ) : out && !game.winner ? (
          <em>Kamu meledak. Tonton sampai selesai.</em>
        ) : null}
      </div>
    </div>
  );
}

function Belt({
  view,
  game,
  out,
  can,
  open,
}: {
  view: RoomView;
  game: BomView;
  out: boolean;
  can: boolean;
  open: () => void;
}) {
  const at = new Map(game.known.map((k) => [k.at, k.kind])),
    pct = game.risk === null ? "??" : `${Math.round(game.risk * 100)}%`,
    sure = at.has(0);
  const far = game.known.filter((k) => k.kind === "bom" && k.at > 0)[0];
  const level =
    game.risk === null || (game.risk >= 0.15 && game.risk < 0.3)
      ? "mid"
      : game.risk >= 0.3
        ? "high"
        : "low";
  return (
    <div className="kb-belt">
      <ol aria-hidden="true">
        {Array.from({ length: Math.min(game.deck, 18) }, (_, i) => i)
          .filter((i) => i > 0)
          .map((i) => (
            <li key={game.deck - i} style={{ "--i": i } as CSSProperties}>
              <Parcel look={game.deck - i} seen={at.get(i)} />
            </li>
          ))}
      </ol>
      {game.deck > 0 && (
        <button
          key={game.deck}
          className={`kb-front${can ? " can" : ""}`}
          aria-disabled={!can}
          aria-label={`Buka paket teratas, sisa ${game.deck} paket`}
          onClick={open}
        >
          <Parcel look={game.deck} seen={at.get(0)} />
        </button>
      )}
      <div className={`kb-risk ${out ? "low" : level}`}>
        {out ? (
          <>
            <small>Sisa paket</small>
            <strong>{game.deck}</strong>
          </>
        ) : (
          <>
            <small>{sure ? "Paket teratas" : "Peluang bom"}</small>
            <strong>
              {sure ? (at.get(0) === "bom" ? "BOM!" : "Aman") : pct}
            </strong>
          </>
        )}
        <span>
          {game.bombs} bom di {game.deck} paket
        </span>
        {far && <span>Bom di urutan ke-{far.at + 1}</span>}
      </div>
    </div>
  );
}

/** Penjelasan kartu yang dipilih, atau kabar terakhir untukmu */
function Info({
  view,
  game,
  held,
  mine,
  out,
  play,
}: {
  view: RoomView;
  game: BomView;
  held?: { kind: BomKind; cards: BomCard[] };
  mine: boolean;
  out: boolean;
  play: (k: BomKind, cards: BomCard[], n: number) => void;
}) {
  if (out) return null;
  if (!held) {
    const x = game.news,
      who = x?.who ? nameIn(view, x.who) : "";
    const text =
      game.phase === "give" && mine
        ? "Ketuk kartu yang paling tidak kamu butuhkan."
        : !x
          ? "Ketuk kartu untuk melihat gunanya."
          : x.how === "swap"
            ? `Lokermu ditukar dengan ${who}.`
            : x.how === "open"
              ? `Isi paketmu: ${nameOf(x.kind!)}.`
              : x.how === "bonus"
                ? `THR cair: ${nameOf(x.kind!)}.`
                : x.how === "seized"
                  ? `Disita mandor: ${nameOf(x.kind!)}.`
                  : x.how === "got"
                    ? `Kamu dapat ${nameOf(x.kind!)} dari ${who}.`
                    : `${nameOf(x.kind!)} pindah ke ${who}.`;
    return (
      <div className="kb-info">
        <p>{text}</p>
      </div>
    );
  }
  const { kind, cards } = held,
    item = isItem(kind),
    can = mine && game.phase === "turn",
    n = cards.length;
  return (
    <div className="kb-info on">
      <p>
        <b>{nameOf(kind)}</b>{" "}
        {!item
          ? BOM_CARDS[kind].about
          : n < 2
            ? "Butuh minimal 2 yang sama."
            : n < 3
              ? "2 kembar: curi satu kartu acak."
              : "Curi satu kartu acak, atau pakai 3 untuk minta kartu tertentu."}
      </p>
      {game.phase !== "give" &&
        (item ? (
          <span className="kb-do">
            {n >= 2 && (
              <button
                className="btn"
                disabled={!can}
                onClick={() => play(kind, cards, 2)}
              >
                Curi (2)
              </button>
            )}
            {n >= 3 && (
              <button
                className="btn"
                disabled={!can}
                onClick={() => play(kind, cards, 3)}
              >
                Minta (3)
              </button>
            )}
          </span>
        ) : (
          kind !== "gunting" &&
          kind !== "retur" && (
            <span className="kb-do">
              <button
                className="btn"
                disabled={!can}
                onClick={() => play(kind, cards, 1)}
              >
                Mainkan
              </button>
            </span>
          )
        ))}
    </div>
  );
}

/** Menyelipkan bom: 0 = paling atas */
function Hide({ view, game }: { view: RoomView; game: BomView }) {
  const [at, setAt] = useState(Math.min(1, game.deck)),
    own = game.left - 1,
    max = game.deck;
  const hint =
    at < own
      ? "Awas, kamu sendiri yang akan membukanya."
      : at === own
        ? `${nameIn(view, game.next)} yang akan membukanya, kalau tidak menghindar.`
        : at === max
          ? "Paling bawah. Hati-hati Pintu Belakang."
          : `Ada ${at} paket di atasnya.`;
  return (
    <div className="kb-hide">
      <label htmlFor="kb-at">
        Urutan ke-<b>{at + 1}</b> dari {max + 1}
      </label>
      <input
        id="kb-at"
        type="range"
        min={0}
        max={max}
        value={at}
        onChange={(e) => setAt(Number(e.target.value))}
        aria-valuetext={`Urutan ke-${at + 1} dari atas`}
      />
      <div className="kb-quick">
        <button className="btn small" onClick={() => setAt(0)}>
          Paling atas
        </button>
        <button
          className="btn small"
          onClick={() => setAt(Math.floor(Math.random() * (max + 1)))}
        >
          Acak
        </button>
        <button className="btn small" onClick={() => setAt(max)}>
          Paling bawah
        </button>
      </div>
      <p className={at < own ? "bad" : ""}>{hint}</p>
      <button className="btn primary" onClick={() => act({ t: "hide", at })}>
        Selipkan di sini
      </button>
    </div>
  );
}

/** Rapikan Rak: urutan baru tiga paket teratas, yang paling kiri dibuka duluan */
function Sort({ game }: { game: BomView }) {
  const k = Math.min(3, game.deck);
  const [order, setOrder] = useState(() => [...Array(k).keys()]);
  const kind = (i: number) => game.known.find((x) => x.at === i)?.kind ?? "bom";
  const up = (i: number) =>
    setOrder(
      order.map((x, j) =>
        j === i - 1 ? order[i] : j === i ? order[i - 1] : x,
      ),
    );
  return (
    <div className="kb-sort">
      <ol>
        {order.map((from, i) => (
          <li key={from}>
            <small>{i === 0 ? "Paling atas" : `Ke-${i + 1}`}</small>
            <BomFace kind={kind(from)} />
            {i > 0 && (
              <button
                className="btn small"
                aria-label={`Majukan ${nameOf(kind(from))}`}
                onClick={() => up(i)}
              >
                ◀ Majukan
              </button>
            )}
          </li>
        ))}
      </ol>
      <button className="btn primary" onClick={() => act({ t: "sort", order })}>
        Simpan urutan
      </button>
    </div>
  );
}

/** Pengumuman kejadian, lewat sendiri */
function Happening({ game }: { game: BomView }) {
  // Yang baru masuk atau refresh tidak diputarkan kejadian lama
  const seen = useRef(game.happened?.n ?? 0);
  const [show, setShow] = useState<BomEventId | null>(null);
  useEffect(() => {
    const h = game.happened;
    if (!h || h.n === seen.current) return;
    seen.current = h.n;
    setShow(h.id);
  }, [game.happened?.n]);
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => setShow(null), 2800);
    return () => clearTimeout(t);
  }, [show]);
  return (
    show && (
      <div className="kb-event" role="status" onClick={() => setShow(null)}>
        <div>
          <small>Kejadian!</small>
          <EventIcon id={show} />
          <strong>{BOM_EVENTS[show].name}</strong>
          <p>{BOM_EVENTS[show].about}</p>
        </div>
      </div>
    )
  );
}

function Target({
  view,
  ask,
  foes,
  pick,
  want,
  onClose,
}: {
  view: RoomView;
  ask: Ask;
  foes: SeatView[];
  pick: (id: string) => void;
  want: (k: BomKind) => void;
  onClose: () => void;
}) {
  if (ask.target)
    return (
      <Modal
        label="Minta kartu apa?"
        onClose={onClose}
        className="info kb-want"
      >
        <h2>Minta apa dari {nameIn(view, ask.target)}?</h2>
        <p className="muted">
          Kalau dia tidak punya, kamu tidak dapat apa-apa.
        </p>
        <div className="kb-row">
          {BOM_KINDS.filter((k) => k !== "bom").map((k) => (
            <button key={k} aria-label={nameOf(k)} onClick={() => want(k)}>
              <BomFace kind={k} />
            </button>
          ))}
        </div>
        <button className="btn" onClick={onClose}>
          Batal
        </button>
      </Modal>
    );
  return (
    <Modal label="Pilih lawan" onClose={onClose}>
      <h2>
        {ask.kind === "jatah"
          ? "Minta jatah ke siapa?"
          : ask.kind === "hidung"
            ? "Tunjuk siapa?"
            : ask.kind === "tukar"
              ? "Tukar loker dengan siapa?"
              : ask.trio
                ? "Minta ke siapa?"
                : "Curi dari siapa?"}
      </h2>
      <div className="uno-targets">
        {foes.map((s) => (
          <button key={s.id} className="btn" onClick={() => pick(s.id)}>
            <b>{s.name}</b>
            <small>{s.cards} kartu</small>
          </button>
        ))}
        <button className="link" onClick={onClose}>
          Batal
        </button>
      </div>
    </Modal>
  );
}

// ---------- animasi ----------

const spot = (q: string) => {
  const r = document.querySelector(q)?.getBoundingClientRect();
  return r && r.width
    ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    : null;
};
const seat = (id: string) => spot(`.kb [data-seat="${id}"]`);
function fly(
  a: ReturnType<typeof spot>,
  b: ReturnType<typeof spot>,
  cls: string,
) {
  if (!a || !b) return;
  const el = document.createElement("span");
  el.className = `kb-fly ${cls}`;
  el.setAttribute("aria-hidden", "true");
  document.body.append(el);
  const at = (x: number, y: number, more: string) =>
    `translate(${x}px, ${y}px) translate(-50%, -50%) ${more}`;
  el.animate(
    [
      { transform: at(a.x, a.y, "scale(1)") },
      {
        transform: at(
          (a.x + b.x) / 2,
          (a.y + b.y) / 2 - 50,
          "rotate(-14deg) scale(1.15)",
        ),
        offset: 0.5,
      },
      { transform: at(b.x, b.y, "rotate(8deg) scale(.4)"), opacity: 0.6 },
    ],
    { duration: 520, easing: "cubic-bezier(.35,.1,.35,1)", fill: "both" },
  ).finished.finally(() => el.remove());
}
function effect(e: GameEvent) {
  if (e.t !== "bom" || calm() || document.hidden) return;
  if (e.do === "open") fly(spot(".kb-front"), seat(e.p), "box");
  else if (e.do === "hide") fly(seat(e.p), spot(".kb-front"), "box");
  else if (e.do === "take") fly(seat(e.q), seat(e.p), "back");
  else if (e.do === "mix")
    document
      .querySelector(".kb-belt")
      ?.animate(
        [
          { transform: "none" },
          { transform: "translate(-12px, -5px) rotate(-1.5deg)" },
          { transform: "translate(10px, 3px) rotate(1.2deg)" },
          { transform: "translate(-7px, 0)" },
          { transform: "none" },
        ],
        { duration: 620 },
      );
  else if (e.do === "boom") {
    const c = spot(".kb-spot") ?? { x: innerWidth / 2, y: innerHeight / 2 },
      el = document.createElement("div");
    el.className = "kb-blast";
    el.setAttribute("aria-hidden", "true");
    el.style.left = `${c.x}px`;
    el.style.top = `${c.y}px`;
    for (let i = 0; i < 16; i++) {
      const b = document.createElement("i");
      b.style.setProperty("--r", `${i * 22.5 + (i % 3) * 5}deg`);
      b.style.setProperty("--d", `${130 + ((i * 53) % 130)}px`);
      el.append(b);
    }
    document.body.append(el);
    setTimeout(() => el.remove(), 1100);
    document
      .querySelector(".kb")
      ?.animate(
        [
          { transform: "none" },
          { transform: "translate(-12px, 7px)" },
          { transform: "translate(10px, -8px)" },
          { transform: "translate(-7px, 5px)" },
          { transform: "translate(4px, -2px)" },
          { transform: "none" },
        ],
        { duration: 520 },
      );
  }
}
