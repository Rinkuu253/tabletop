// Layar Juragan Pasar: lapak lawan di atas, lapakmu di tengah di bawah tenda, tangan dan tombol di bawah.
import { useEffect, useState, type ReactNode } from "react";
import {
  GOODS,
  GOODS_IDS,
  HAND_MAX,
  isFull,
  needOf,
  PASAR,
  rentOf,
  worth,
  type GoodsId,
  type PasarCard,
  type Stall,
} from "../../server/src/pasar-cards";
import type {
  GameEvent,
  PasarAsk,
  PasarView,
  RoomView,
  SeatView,
} from "../../server/src/protocol";
import { PasarGuide } from "./PasarGuides";
import { Modal } from "./Modal";
import { act } from "./net";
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
import { labelOf, PasarFace, Pips, Thing } from "./pasarart";
import "./pasar.css";

/** Isian kartu aksi yang sedang dipilih satu per satu */
interface Plan {
  card: PasarCard;
  g?: GoodsId;
  q?: string;
  take?: string;
  give?: string;
}
const low = (view: RoomView, id: string) =>
  id === view.you ? "kamu" : nameIn(view, id);

export function Pasar({ view, game }: { view: RoomView; game: PasarView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480;
  const { me, others } = around(view);
  const [picked, setPicked] = useState<string | null>(null),
    [drop, setDrop] = useState<string[]>([]);
  const [plan, setPlan] = useState<Plan | null>(null),
    [look, setLook] = useState<string | null>(null),
    [slot, setSlot] = useState<GoodsId | null>(null),
    [guide, setGuide] = useState(false);
  const mine = game.cur === view.you && !game.winner,
    can = mine && game.phase === "turn",
    own = game.players.find((p) => p.id === view.you)!;
  const card = game.hand.find((c) => c.id === picked),
    over = game.hand.length - HAND_MAX;
  useNewEvents(view, effect);
  useEffect(() => {
    setPlan(null);
    setDrop([]);
    setPicked(null);
    setSlot(null);
  }, [game.phase, game.cur]);
  useEffect(() => {
    if (picked && !card) setPicked(null);
  }, [card]);

  const tap = (c: PasarCard) => {
    if (mine && game.phase === "discard")
      setDrop(
        drop.includes(c.id)
          ? drop.filter((x) => x !== c.id)
          : [...drop, c.id].slice(-over),
      );
    else setPicked(picked === c.id ? null : c.id);
  };
  const use = (c: PasarCard) => {
    const a = PASAR[c.kind].act!;
    if (a === "ramai" || a === "iuran" || a === "kulakan")
      act({ t: "use", id: c.id });
    else setPlan({ card: c });
  };
  const cardW = portrait
    ? clamp(74, Math.min(w * 0.215, h * 0.112), 104)
    : clamp(54, Math.min(h * 0.155, w * 0.085), 124);
  const lookAt = look ? game.players.find((p) => p.id === look) : null;
  return (
    <Frame portrait={portrait} short={short} cardW={cardW}>
      <div className="ps">
        <TopBar view={view}>
          <button className="link" onClick={() => setGuide(true)}>
            Panduan
          </button>
        </TopBar>
        <ul className={`ps-foes n${others.length}`} aria-label="Lawan">
          {others.map((s) => (
            <Foe
              key={s.id}
              view={view}
              seat={s}
              game={game}
              open={() => setLook(s.id)}
            />
          ))}
        </ul>
        <Say view={view} game={game} />
        <section className="ps-shop" aria-label="Lapakmu" data-seat={view.you}>
          <div className="ps-awning" aria-hidden="true" />
          <ul>
            {GOODS_IDS.map((g) => (
              <li key={g}>
                <Slot
                  g={g}
                  s={own.stalls.find((s) => s.g === g)}
                  hot={!!card && can && PASAR[card.kind].goods.includes(g)}
                  onClick={() => {
                    const s = own.stalls.find((x) => x.g === g);
                    if (
                      card &&
                      can &&
                      game.plays > 0 &&
                      PASAR[card.kind].goods.includes(g)
                    )
                      act({ t: "put", id: card.id, to: g });
                    else if (s) setSlot(g);
                  }}
                />
              </li>
            ))}
          </ul>
          <Drawer cash={own.cash} />
        </section>
        <div className="ps-dock">
          {game.mine ? (
            <Bill
              key={`${game.mine.p}${game.mine.q}${game.mine.act}${game.mine.refused}${game.mine.chain}`}
              view={view}
              game={game}
              ask={game.mine}
            />
          ) : (
            <>
              <div className="ps-bar">
                <div
                  className={`ps-me${game.turn === view.you && !game.winner ? " active" : ""}`}
                >
                  <i className={`p${view.seats.indexOf(me)}`}>
                    {me.name[0].toUpperCase()}
                  </i>
                  <span>{me.name}</span>
                  <b>{game.hand.length}</b>
                  {game.turn === view.you && !game.winner && (
                    <Timer game={game} />
                  )}
                </div>
                {mine && game.phase === "discard" ? (
                  <button
                    className="btn danger"
                    disabled={drop.length !== over}
                    onClick={() => act({ t: "discard", ids: drop })}
                  >
                    Buang {drop.length} dari {over}
                  </button>
                ) : (
                  <button
                    className={`btn${can && !game.plays ? " primary hot" : ""}`}
                    disabled={!can}
                    onClick={() => act({ t: "end" })}
                  >
                    Selesai
                  </button>
                )}
              </div>
              <Info
                game={game}
                card={card}
                can={can}
                over={mine && game.phase === "discard" ? over : 0}
                own={own.stalls}
                use={use}
              />
              <div className="ps-hand" role="group" aria-label="Kartu kamu">
                <div>
                  {game.hand.map((c) => {
                    const up = c.id === picked || drop.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        aria-pressed={up}
                        aria-label={labelOf(c.kind)}
                        className={up ? "up" : ""}
                        onClick={() => tap(c)}
                      >
                        <PasarFace kind={c.kind} />
                      </button>
                    );
                  })}
                  {!game.hand.length && (
                    <p>
                      Tanganmu kosong. Giliran berikutnya kamu ambil 5 kartu.
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {plan && (
        <Planner
          view={view}
          game={game}
          plan={plan}
          set={setPlan}
          own={own.stalls}
        />
      )}
      {lookAt && (
        <Modal
          label={`Lapak ${nameIn(view, lookAt.id)}`}
          onClose={() => setLook(null)}
          className="info ps-look"
        >
          <h2>Lapak {nameIn(view, lookAt.id)}</h2>
          {lookAt.stalls.length ? (
            <ul>
              {lookAt.stalls.map((s) => (
                <li key={s.g}>
                  <Row s={s} />
                  <div className="ps-row">
                    {s.cards.map((c) => (
                      <PasarFace key={c.id} kind={c.kind} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Belum ada barang yang digelar.</p>
          )}
          <h3>Laci, {worth(lookAt.cash)} ribu</h3>
          {lookAt.cash.length ? (
            <div className="ps-row">
              {lookAt.cash.map((c) => (
                <PasarFace key={c.id} kind={c.kind} />
              ))}
            </div>
          ) : (
            <p className="muted">Kosong.</p>
          )}
          <button className="btn" onClick={() => setLook(null)}>
            Tutup
          </button>
        </Modal>
      )}
      {slot && own.stalls.some((s) => s.g === slot) && (
        <SlotModal
          s={own.stalls.find((s) => s.g === slot)!}
          stalls={own.stalls}
          can={can}
          onClose={() => setSlot(null)}
        />
      )}
      {guide && (
        <PasarGuide
          onClose={() => setGuide(false)}
          alert={
            game.mine ? "Kamu sedang ditagih." : mine ? "Giliran kamu." : ""
          }
        />
      )}
    </Frame>
  );
}

const Row = ({ s }: { s: Stall }) => (
  <h3>
    <i style={{ background: GOODS[s.g].c }}>
      <Thing g={s.g} />
    </i>
    {GOODS[s.g].name}{" "}
    <small>
      {s.cards.length} dari {needOf(s.g)}, tagihan{" "}
      {rentOf(s.g, s.cards.length, s.lock)} ribu{s.lock ? ", digembok" : ""}
    </small>
  </h3>
);

function Foe({
  view,
  seat,
  game,
  open,
}: {
  view: RoomView;
  seat: SeatView;
  game: PasarView;
  open: () => void;
}) {
  const p = game.players.find((x) => x.id === seat.id)!,
    no = view.seats.indexOf(seat),
    cur = game.cur === seat.id && !game.winner,
    wait = game.waiting.includes(seat.id) && !game.winner;
  const full = p.stalls.filter(isFull).length,
    note = presence(seat);
  return (
    <li data-seat={seat.id} className={cur ? "active" : ""}>
      <button onClick={open} aria-label={`Lihat lapak ${seat.name}`}>
        <span className="who">
          <i className={`p${no}`}>{seat.name[0].toUpperCase()}</i>
          <b>{seat.name}</b>
          {note && <em>{note}</em>}
          <span
            className="tally"
            aria-label={`${full} dari ${game.goal} lapak lengkap`}
          >
            {Array.from({ length: game.goal }, (_, i) => (
              <u key={i} className={i < full ? "on" : ""} />
            ))}
          </span>
        </span>
        <span className="goods">
          {[...p.stalls]
            .sort(
              (a, b) =>
                Number(isFull(b)) - Number(isFull(a)) ||
                b.cards.length - a.cards.length,
            )
            .map((s) => (
              <span
                key={s.g}
                className={isFull(s) ? "full" : ""}
                style={{ background: GOODS[s.g].c }}
              >
                <Thing g={s.g} />
                <small>
                  {s.cards.length}/{needOf(s.g)}
                </small>
                {s.lock && <Lock />}
              </span>
            ))}
          {!p.stalls.length && (
            <small className="none">Belum gelar lapak</small>
          )}
        </span>
        <span className="purse">
          <span>{seat.cards} kartu</span>
          <span>Laci {worth(p.cash)} rb</span>
        </span>
      </button>
      {wait && <Timer game={game} />}
    </li>
  );
}
const Lock = () => (
  <svg className="ps-lock" viewBox="0 0 20 20" role="img" aria-label="Digembok">
    <path
      d="M6 9V6a4 4 0 0 1 8 0v3"
      fill="none"
      stroke="#10141c"
      strokeWidth="2.600"
    />
    <rect
      x="3"
      y="8.500"
      width="14"
      height="10"
      rx="2"
      fill="#f2b01e"
      stroke="#10141c"
      strokeWidth="1.600"
    />
  </svg>
);

function Slot({
  g,
  s,
  hot,
  onClick,
}: {
  g: GoodsId;
  s?: Stall;
  hot: boolean;
  onClick: () => void;
}) {
  const n = s?.cards.length ?? 0,
    full = !!s && isFull(s);
  return (
    <button
      className={`ps-slot${n ? "" : " empty"}${full ? " full" : ""}${hot && !full ? " hot" : ""}`}
      style={{ background: n ? GOODS[g].c : undefined }}
      onClick={onClick}
      aria-label={`${GOODS[g].name}, ${n} dari ${needOf(g)}${n ? `, tagihan ${rentOf(g, n, s!.lock)} ribu` : ""}`}
    >
      <Thing g={g} />
      <span className="nm">{GOODS[g].name}</span>
      <Pips g={g} n={n} />
      {n > 0 && <b key={n}>{rentOf(g, n, s!.lock)}</b>}
      {s?.lock && <Lock />}
    </button>
  );
}
function Drawer({ cash }: { cash: PasarCard[] }) {
  const by = [10, 5, 4, 3, 2, 1]
    .map((v) => ({ v, n: cash.filter((c) => PASAR[c.kind].v === v).length }))
    .filter((x) => x.n);
  return (
    <div className="ps-drawer">
      <small>Laci</small>
      <strong>{worth(cash)} ribu</strong>
      <span>
        {by.map((x) => (
          <i key={x.v}>
            {x.v}
            {x.n > 1 && <u>×{x.n}</u>}
          </i>
        ))}
      </span>
    </div>
  );
}

const plain = (view: RoomView, a: PasarAsk) =>
  a.n ? `${a.n} ribu` : a.g ? `lapak ${GOODS[a.g].name}` : "satu barang";
function Say({ view, game }: { view: RoomView; game: PasarView }) {
  const who = (id: string) => nameIn(view, id),
    mine = game.cur === view.you,
    last = lastLine(view);
  const title = game.winner
    ? `${who(game.winner)} jadi juragan!`
    : game.phase === "ask"
      ? game.mine
        ? game.mine.refused
          ? `${who(game.mine.q)} menolak!`
          : "Kamu kena!"
        : `Menunggu ${game.waiting.map((id) => low(view, id)).join(", ")}`
      : game.phase === "discard"
        ? mine
          ? "Kartumu kebanyakan"
          : `${who(game.cur)} membuang kartu`
        : mine
          ? game.plays
            ? `Giliran kamu, bisa main ${game.plays} kartu`
            : "Jatah mainmu habis"
          : `Giliran ${who(game.cur)}`;
  return (
    <div className="ps-say">
      <div
        className="ps-top"
        aria-label={
          game.top ? `Kartu terakhir ${labelOf(game.top)}` : undefined
        }
      >
        {game.top ? (
          <PasarFace
            key={`${game.top}${view.events.at(-1)?.n}`}
            kind={game.top}
          />
        ) : (
          <span className="ps-empty" />
        )}
      </div>
      <div aria-live="polite">
        <strong>{title}</strong>
        <span>{last}</span>
        {game.boost > 1 && <em>Tagihan berikutnya ×{game.boost}</em>}
      </div>
      <small className="ps-deck">
        {game.deck} kartu
        <br />
        di tumpukan
      </small>
    </div>
  );
}

function Info({
  game,
  card,
  can,
  over,
  own,
  use,
}: {
  game: PasarView;
  card?: PasarCard;
  can: boolean;
  over: number;
  own: Stall[];
  use: (c: PasarCard) => void;
}) {
  if (over > 0)
    return (
      <div className="ps-info">
        <p>
          Paling banyak menyimpan {HAND_MAX} kartu. Pilih {over} untuk dibuang.
        </p>
      </div>
    );
  if (!card)
    return (
      <div className="ps-info">
        <p>
          {can && !game.plays
            ? "Tekan Selesai, atau pindahkan titipanmu dulu."
            : `Lengkapi ${game.goal} lapak untuk menang. Ketuk kartu untuk melihat gunanya.`}
        </p>
      </div>
    );
  const k = PASAR[card.kind],
    ready = can && game.plays > 0,
    room = (g: GoodsId) =>
      (own.find((s) => s.g === g)?.cards.length ?? 0) < needOf(g);
  const fit = k.goods.filter(room);
  return (
    <div className="ps-info on">
      <p>
        <b>{k.name}</b>{" "}
        {k.goods.length && !fit.length
          ? "Lapaknya sudah penuh. Kartu ini belum bisa dipakai."
          : k.about}
      </p>
      <span className="ps-do">
        {fit.length > 2 ? (
          <small>Ketuk lapak yang mau diisi</small>
        ) : (
          fit.map((g) => (
            <button
              key={g}
              className="btn"
              disabled={!ready}
              onClick={() => act({ t: "put", id: card.id, to: g })}
            >
              {fit.length > 1 ? GOODS[g].name : "Gelar"}
            </button>
          ))
        )}
        {k.act && k.act !== "ogah" && (
          <button className="btn" disabled={!ready} onClick={() => use(card)}>
            Pakai
          </button>
        )}
        {(k.act || k.type === "uang") && (
          <button
            className={`btn${k.act ? " alt" : ""}`}
            disabled={!ready}
            onClick={() => act({ t: "bank", id: card.id })}
          >
            {k.act ? `Jadi ${k.v} ribu` : "Masuk laci"}
          </button>
        )}
      </span>
    </div>
  );
}

/** Kamu ditagih atau diserang; atau tagihanmu ditolak */
function Bill({
  view,
  game,
  ask,
}: {
  view: RoomView;
  game: PasarView;
  ask: PasarAsk;
}) {
  const own = game.players.find((p) => p.id === view.you)!,
    cards = [...own.cash, ...own.stalls.flatMap((s) => s.cards)].filter(
      (c) => PASAR[c.kind].v > 0,
    );
  const [pay, setPay] = useState(game.auto);
  const no = game.hand.filter((c) => c.kind === "ogah").length,
    due = Math.min(ask.n, worth(cards)),
    sum = worth(cards.filter((c) => pay.includes(c.id)));
  const by = nameIn(view, ask.refused ? ask.q : ask.p),
    find = (id: string | null) =>
      game.players
        .flatMap((p) => p.stalls)
        .flatMap((s) => s.cards)
        .find((c) => c.id === id);
  const take = find(ask.card),
    give = find(ask.give);
  const what = ask.refused
    ? `${by} menolak menyerahkan ${plain(view, ask)}.`
    : ask.n
      ? due < ask.n
        ? `${by} menagih ${ask.n} ribu. Kamu cuma punya ${due} ribu, jadi semuanya terpakai.`
        : `${by} menagih ${ask.n} ribu. Tidak ada kembalian.`
      : ask.g
        ? `${by} mau memborong seluruh lapak ${GOODS[ask.g].name}.`
        : give
          ? `${by} mau menukar ${labelOf(give.kind)} dengan ${labelOf(take!.kind)} milikmu.`
          : `${by} mau mencomot ${take ? labelOf(take.kind) : "barangmu"}.`;
  const rows: [string, PasarCard[]][] = [
    ["Laci", own.cash.filter((c) => cards.includes(c))],
    ...own.stalls.map((s): [string, PasarCard[]] => [
      `${GOODS[s.g].name}${isFull(s) ? ", lengkap" : ""}`,
      s.cards.filter((c) => cards.includes(c)),
    ]),
  ];
  return (
    <div className="ps-bill">
      <header>
        <p>{what}</p>
        <Timer game={game} />
      </header>
      {ask.n > 0 && !ask.refused ? (
        <div className="pays">
          {rows
            .filter(([, c]) => c.length)
            .map(([name, list]) => (
              <div key={name}>
                <small>{name}</small>
                <span>
                  {list.map((c) => (
                    <button
                      key={c.id}
                      aria-pressed={pay.includes(c.id)}
                      aria-label={`${labelOf(c.kind)}, ${PASAR[c.kind].v} ribu`}
                      onClick={() =>
                        setPay(
                          pay.includes(c.id)
                            ? pay.filter((x) => x !== c.id)
                            : [...pay, c.id],
                        )
                      }
                    >
                      <PasarFace kind={c.kind} />
                    </button>
                  ))}
                </span>
              </div>
            ))}
        </div>
      ) : (
        <div className="ps-row swap">
          {give && <PasarFace kind={give.kind} />}
          {give && <span aria-hidden="true">⇄</span>}
          {take ? (
            <PasarFace kind={take.kind} />
          ) : (
            ask.g &&
            !ask.refused &&
            own.stalls
              .find((s) => s.g === ask.g)
              ?.cards.map((c) => <PasarFace key={c.id} kind={c.kind} />)
          )}
        </div>
      )}
      <footer>
        {no > 0 && (
          <button
            className="btn shout"
            onClick={() => act({ t: "ogah", q: ask.q })}
          >
            Ogah!
          </button>
        )}
        {ask.refused ? (
          <button
            className="btn primary"
            onClick={() => act({ t: "ok", q: ask.q })}
          >
            Ya sudah
          </button>
        ) : ask.n ? (
          <button
            className="btn primary"
            disabled={sum < due}
            onClick={() => act({ t: "pay", q: ask.q, ids: pay })}
          >
            {sum < due ? `Kurang ${due - sum} ribu` : `Bayar ${sum} ribu`}
          </button>
        ) : (
          <button
            className="btn primary"
            onClick={() => act({ t: "ok", q: ask.q })}
          >
            Relakan
          </button>
        )}
      </footer>
    </div>
  );
}

/** Memilih sasaran kartu aksi, selangkah demi selangkah */
function Planner({
  view,
  game,
  plan,
  set,
  own,
}: {
  view: RoomView;
  game: PasarView;
  plan: Plan;
  set: (p: Plan | null) => void;
  own: Stall[];
}) {
  const a = PASAR[plan.card.kind].act!,
    foes = game.players.filter((p) => p.id !== view.you),
    name = PASAR[plan.card.kind].name;
  const fire = (p: Plan) => {
    act({
      t: "use",
      id: p.card.id,
      g: p.g,
      q: p.q,
      card: p.take,
      give: p.give,
    });
    set(null);
  };
  const loose = (stalls: Stall[]) => stalls.filter((s) => !isFull(s));
  let title = "",
    body: ReactNode = null;
  const none = (text: string) => <p className="muted">{text}</p>;
  if (a === "tagih" || a === "keliling" || a === "gembok") {
    if (!plan.g) {
      const list =
        a === "gembok" ? own.filter((s) => isFull(s) && !s.lock) : own;
      title = a === "gembok" ? "Gembok lapak mana?" : "Pakai lapak mana?";
      body = list.length
        ? list.map((s) => (
            <button
              key={s.g}
              className="btn"
              onClick={() =>
                a === "tagih" && foes.length > 1
                  ? set({ ...plan, g: s.g })
                  : fire({
                      ...plan,
                      g: s.g,
                      q: a === "tagih" ? foes[0].id : undefined,
                    })
              }
            >
              <i style={{ background: GOODS[s.g].c }}>
                <Thing g={s.g} />
              </i>
              <b>{GOODS[s.g].name}</b>
              <small>
                {a === "gembok"
                  ? "lengkap"
                  : `${rentOf(s.g, s.cards.length, s.lock) * game.boost} ribu`}
              </small>
            </button>
          ))
        : none(
            a === "gembok"
              ? "Belum ada lapakmu yang lengkap dan belum digembok."
              : "Gelar barang dulu, baru bisa menagih.",
          );
    }
  }
  if ((a === "tagih" && plan.g) || a === "utang") {
    title = "Tagih siapa?";
    body = foes.map((p) => (
      <button
        key={p.id}
        className="btn"
        onClick={() => fire({ ...plan, q: p.id })}
      >
        <b>{nameIn(view, p.id)}</b>
        <small>punya {worth(p.cash)} ribu di laci</small>
      </button>
    ));
  }
  if (a === "borong") {
    const list = foes.flatMap((p) =>
      p.stalls.filter((s) => isFull(s) && !s.lock).map((s) => ({ p, s })),
    );
    title = "Borong lapak siapa?";
    body = list.length
      ? list.map(({ p, s }) => (
          <button
            key={p.id + s.g}
            className="btn"
            onClick={() => fire({ ...plan, q: p.id, g: s.g })}
          >
            <i style={{ background: GOODS[s.g].c }}>
              <Thing g={s.g} />
            </i>
            <b>{GOODS[s.g].name}</b>
            <small>{nameIn(view, p.id)}</small>
          </button>
        ))
      : none("Belum ada lapak lawan yang lengkap dan tidak digembok.");
  }
  const cards = (stalls: Stall[], pick: (id: string) => void) => (
    <div className="ps-row">
      {stalls
        .flatMap((s) => s.cards)
        .map((c) => (
          <button
            key={c.id}
            aria-label={labelOf(c.kind)}
            onClick={() => pick(c.id)}
          >
            <PasarFace kind={c.kind} />
          </button>
        ))}
    </div>
  );
  if (a === "comot" || a === "tukar") {
    if (a === "tukar" && !loose(own).length) {
      title = "Belum bisa menukar";
      body = none("Kamu butuh satu barang di lapak yang belum lengkap.");
    } else if (!plan.take) {
      const list = foes.filter((p) => loose(p.stalls).length);
      title = a === "comot" ? "Comot yang mana?" : "Mau barang yang mana?";
      body = list.length
        ? list.map((p) => (
            <div key={p.id} className="ps-from">
              <b>{nameIn(view, p.id)}</b>
              {cards(loose(p.stalls), (id) =>
                a === "comot"
                  ? fire({ ...plan, q: p.id, take: id })
                  : set({ ...plan, q: p.id, take: id }),
              )}
            </div>
          ))
        : none("Belum ada barang lawan yang bisa diambil.");
    } else {
      title = "Ditukar dengan barangmu yang mana?";
      body = cards(loose(own), (id) => fire({ ...plan, give: id }));
    }
  }
  return (
    <Modal label={name} onClose={() => set(null)} className="info ps-plan">
      <small>{name}</small>
      <h2>{title}</h2>
      <div className="opts">{body}</div>
      <button className="link" onClick={() => set(null)}>
        Batal
      </button>
    </Modal>
  );
}

/** Isi satu lapakmu; titipan bisa dipindah dari sini */
function SlotModal({
  s,
  stalls,
  can,
  onClose,
}: {
  s: Stall;
  stalls: Stall[];
  can: boolean;
  onClose: () => void;
}) {
  const room = (g: GoodsId) =>
      (stalls.find((x) => x.g === g)?.cards.length ?? 0) < needOf(g),
    mixed = s.cards.filter((c) => PASAR[c.kind].type === "titip");
  return (
    <Modal label={GOODS[s.g].name} onClose={onClose} className="info ps-look">
      <Row s={s} />
      <div className="ps-row">
        {s.cards.map((c) => (
          <PasarFace key={c.id} kind={c.kind} />
        ))}
      </div>
      <p className="muted">
        Tagihan kalau isinya{" "}
        {GOODS[s.g].rent.map((r, i) => `${i + 1}: ${r}`).join(", ")} ribu.
      </p>
      {mixed.map((c) => (
        <div key={c.id} className="ps-move">
          <b>Pindahkan {labelOf(c.kind)} ke</b>
          <span>
            {PASAR[c.kind].goods
              .filter((g) => g !== s.g)
              .map((g) => (
                <button
                  key={g}
                  className="btn small"
                  disabled={!can || !room(g)}
                  onClick={() => {
                    act({ t: "move", id: c.id, to: g });
                    onClose();
                  }}
                >
                  {GOODS[g].name}
                </button>
              ))}
          </span>
        </div>
      ))}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}

const spot = (q: string) => {
  const r = document.querySelector(q)?.getBoundingClientRect();
  return r && r.width
    ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    : null;
};
/** Kartu yang berpindah tangan terlihat terbang */
function effect(e: GameEvent) {
  if (e.t !== "pasar" || calm() || document.hidden) return;
  const from = spot(`.ps [data-seat="${e.p}"]`),
    to =
      e.do === "pay"
        ? spot(`.ps [data-seat="${e.q}"]`)
        : e.do === "use" || e.do === "ogah"
          ? spot(".ps-top")
          : null;
  if (!from || !to) return;
  e.kinds.slice(0, 5).forEach((kind, i) => {
    const k = PASAR[kind],
      el = document.createElement("span");
    el.className = "ps-fly";
    el.setAttribute("aria-hidden", "true");
    el.style.background = k.goods.length
      ? GOODS[k.goods[0]].c
      : k.type === "uang"
        ? "#8fd19e"
        : "#f2b01e";
    el.textContent = k.v ? String(k.v) : "";
    document.body.append(el);
    const at = (x: number, y: number, more: string) =>
      `translate(${x}px, ${y}px) translate(-50%, -50%) ${more}`;
    el.animate(
      [
        { transform: at(from.x, from.y, "scale(.6)") },
        {
          transform: at(
            (from.x + to.x) / 2,
            (from.y + to.y) / 2 - 40,
            "rotate(-12deg) scale(1.2)",
          ),
          offset: 0.5,
        },
        { transform: at(to.x, to.y, "rotate(6deg) scale(.6)"), opacity: 0.5 },
      ],
      {
        duration: 560,
        delay: i * 90,
        easing: "cubic-bezier(.35,.1,.35,1)",
        fill: "both",
      },
    ).finished.finally(() => el.remove());
  });
}
