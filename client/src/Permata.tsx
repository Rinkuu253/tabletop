// Layar Juragan Permata: lawan dan pesanan di atas, etalase dan nampan di tengah, kotak permatamu di bawah.
import { useEffect, useState } from "react";
import {
  boxOf,
  CARDS,
  fits,
  FIRST,
  freeOf,
  GEMS,
  KINDS,
  LATER,
  needOfCard,
  none,
  orderText,
  ORDERS,
  payGap,
  PERKS,
  quote,
  total,
  TYPES,
  type Pile,
  type Row,
} from "../../server/src/permata-cards";
import type {
  GameEvent,
  PermataView,
  RoomView,
  SeatView,
} from "../../server/src/protocol";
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
import { CardArt, Gem, PerkIcon, TypeIcon } from "./permataart";
import { PermataGuide } from "./PermataGuide";
import "./permata.css";

type Pick =
  { t: "tray"; at: number } | { t: "card"; row: Row; id: number } | null;
type Mine = PermataView["players"][number];
const ROWS = ["Perajin", "Perhiasan"];
const list = (x: Pile) =>
  KINDS.filter((i) => x[i])
    .map((i) => `${x[i]} ${GEMS[i].name.toLowerCase()}`)
    .join(", ") || "gratis";

export function Permata({ view, game }: { view: RoomView; game: PermataView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480;
  const { others } = around(view),
    own = game.players.find((p) => p.id === view.you)!;
  const [pick, setPick] = useState<Pick>(null),
    [look, setLook] = useState<string | null>(null),
    [open, setOpen] = useState<"orders" | "guide" | "pay" | null>(null),
    [drop, setDrop] = useState<Pile>(none());
  const mine = game.turn === view.you && !game.winner,
    can = mine && game.phase === "turn",
    dropping = mine && game.phase === "drop";
  useNewEvents(view, effect);
  useEffect(() => {
    setDrop(none());
    setOpen((x) => (x === "pay" ? null : x));
  }, [game.phase, game.turn]);
  // Kartu yang sedang dilihat bisa keburu dibeli orang
  const gone = pick?.t === "card" && !game.rows[pick.row].includes(pick.id);
  useEffect(() => {
    if (gone) setPick(null);
  }, [gone]);
  const sale = (row: Row, id: number) =>
    game.rows[row].at(-1) === id ? game.sale[row] : 0;
  const chosen =
    pick?.t === "card" && !gone
      ? { c: CARDS[pick.id], sale: sale(pick.row, pick.id), row: pick.row }
      : null;
  const over = total(own.gems) - boxOf(own),
    person = look ? game.players.find((p) => p.id === look) : null;
  const buy = (pay?: Pile) => {
    if (chosen) act({ t: "buy", row: chosen.row, id: chosen.c.id, pay });
    setPick(null);
    setOpen(null);
  };
  return (
    <Frame portrait={portrait} short={short} cardW={clamp(60, w * 0.2, 130)}>
      <div className="pm">
        <TopBar view={view}>
          <button className="link" onClick={() => setOpen("guide")}>
            Panduan
          </button>
        </TopBar>
        <ul className={`pm-foes n${others.length}`} aria-label="Lawan">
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
        <button
          className="pm-orders"
          onClick={() => setOpen("orders")}
          aria-label="Lihat semua pesanan"
        >
          {game.orders.map((o) => (
            <OrderChip
              key={o.k}
              k={o.k}
              done={o.by.includes(view.you)}
              worth={o.by.length ? LATER : FIRST}
            />
          ))}
          {own.secret !== null && (
            <OrderChip k={own.secret} done={own.paid} worth={FIRST} secret />
          )}
        </button>
        <section className="pm-shop" aria-label="Etalase">
          {([1, 0] as Row[]).map((row) => (
            <div key={row} className="pm-row">
              <h2>
                {ROWS[row]}
                <small>
                  {game.decks[row]
                    ? `${game.decks[row]} lagi di tumpukan`
                    : "tumpukan habis"}
                </small>
              </h2>
              <ul>
                {game.rows[row].map((id) => (
                  <li key={id}>
                    <Card
                      id={id}
                      own={own}
                      sale={sale(row, id)}
                      on={pick?.t === "card" && pick.id === id}
                      can={can}
                      onClick={() =>
                        setPick(
                          pick?.t === "card" && pick.id === id
                            ? null
                            : { t: "card", row, id },
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="pm-row trays">
            <h2>Nampan permata</h2>
            <ul>
              {game.trays.map((t, at) => (
                <li key={at}>
                  <button
                    data-tray={at}
                    className={`pm-tray${pick?.t === "tray" && pick.at === at ? " on" : ""}`}
                    aria-pressed={pick?.t === "tray" && pick.at === at}
                    aria-label={`Nampan ${at + 1}: ${list(t)}`}
                    onClick={() =>
                      setPick(
                        pick?.t === "tray" && pick.at === at
                          ? null
                          : { t: "tray", at },
                      )
                    }
                  >
                    {KINDS.flatMap((g) =>
                      Array.from({ length: t[g] }, (_, i) => (
                        <Gem key={`${g}${i}`} g={g} />
                      )),
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <div className={`pm-dock${mine ? " active" : ""}`} data-seat={view.you}>
          <div className="pm-own">
            <button
              className="pm-score"
              onClick={() => setLook(view.you)}
              aria-label="Lihat kartumu"
            >
              <b>{own.points}</b>
              <small>dari {game.goal} poin</small>
            </button>
            <ul
              aria-label={`Kotakmu, ${total(own.gems)} dari ${boxOf(own)} butir`}
            >
              {KINDS.map((g) => {
                const pay = chosen ? quote(chosen.c, own, chosen.sale) : null,
                  minus = dropping ? drop[g] : can && pay?.ok ? pay.pay[g] : 0,
                  plus = can && pick?.t === "tray" ? game.trays[pick.at][g] : 0;
                return (
                  <li key={g}>
                    <button
                      disabled={!dropping || !own.gems[g]}
                      className={own.gems[g] ? "" : "none"}
                      aria-label={`${GEMS[g].name}: punya ${own.gems[g]}, potongan ${own.cut[g]}${dropping ? `, dikembalikan ${drop[g]}` : ""}`}
                      onClick={() =>
                        setDrop(
                          drop.map((n, i) =>
                            i !== g
                              ? n
                              : n < own.gems[g] && total(drop) < over
                                ? n + 1
                                : 0,
                          ),
                        )
                      }
                    >
                      <Gem g={g} n={own.gems[g]} />
                      {own.cut[g] > 0 && <u>−{own.cut[g]}</u>}
                      {minus > 0 && <em className="out">−{minus}</em>}
                      {plus > 0 && <em>+{plus}</em>}
                    </button>
                  </li>
                );
              })}
            </ul>
            <span className="pm-box">
              <b className={total(own.gems) > boxOf(own) ? "full" : ""}>
                {total(own.gems)}/{boxOf(own)}
              </b>
              <small>isi kotak</small>
            </span>
          </div>
          {own.perks.length > 0 && (
            <div className="pm-perks">
              {own.perks.map((k) => (
                <span key={k}>
                  <PerkIcon perk={k} />
                  {PERKS[k].name}
                </span>
              ))}
            </div>
          )}
          <div className="pm-act" aria-live="polite">
            <Say
              view={view}
              game={game}
              own={own}
              pick={gone ? null : pick}
              chosen={chosen}
              can={can}
              dropping={dropping}
              over={over}
            />
            {dropping ? (
              <button
                className="btn go"
                disabled={total(drop) !== over}
                onClick={() => act({ t: "drop", gems: drop })}
              >
                Kembalikan {total(drop)} dari {over}
              </button>
            ) : pick?.t === "tray" ? (
              <button
                className="btn go"
                disabled={!can}
                onClick={() => {
                  act({ t: "take", at: pick.at });
                  setPick(null);
                }}
              >
                Ambil
              </button>
            ) : (
              chosen && (
                <Buy
                  own={own}
                  {...chosen}
                  can={can}
                  onBuy={() => buy()}
                  onEdit={() => setOpen("pay")}
                />
              )
            )}
          </div>
          {mine && <Timer game={game} />}
        </div>
      </div>
      {open === "guide" && (
        <PermataGuide
          onClose={() => setOpen(null)}
          alert={mine ? "Giliran kamu." : ""}
        />
      )}
      {open === "orders" && (
        <Orders
          view={view}
          game={game}
          own={own}
          onClose={() => setOpen(null)}
        />
      )}
      {open === "pay" && chosen && (
        <PayModal
          own={own}
          {...chosen}
          onPay={buy}
          onClose={() => setOpen(null)}
        />
      )}
      {person && (
        <Person
          view={view}
          game={game}
          p={person}
          onClose={() => setLook(null)}
        />
      )}
    </Frame>
  );
}

const Points = ({ n }: { n: number }) => <b className="pts">{n}</b>;
function Card({
  id,
  own,
  sale,
  on,
  can,
  onClick,
}: {
  id: number;
  own: Mine;
  sale: number;
  on: boolean;
  can: boolean;
  onClick: () => void;
}) {
  const c = CARDS[id],
    need = needOfCard(c, own),
    have = !!c.perk && own.perks.includes(c.perk),
    ok = !have && quote(c, own, sale).ok,
    free = freeOf(c, own, sale);
  return (
    <button
      className={`pm-card${on ? " on" : ""}${ok && can ? " ok" : ""}${have ? " have" : ""}`}
      data-card={id}
      aria-pressed={on}
      onClick={onClick}
      aria-label={`${c.name}${c.points ? `, ${c.points} poin` : ""}, harga ${list(need)}${free ? `, potongan ${free} butir` : ""}${ok ? ", bisa dibeli" : ""}`}
    >
      <span
        className="pic"
        style={{
          background: c.perk
            ? "#e8d6b8"
            : c.row
              ? GEMS[c.gem].d
              : GEMS[c.gem].c,
        }}
      >
        <CardArt id={id} />
        {c.points > 0 && <Points n={c.points} />}
        {!c.row && c.gem >= 0 && (
          <span className="cut">
            −1
            <Gem g={c.gem} />
          </span>
        )}
      </span>
      <span className="cost">
        {KINDS.filter((g) => c.cost[g]).map((g) => (
          <i key={g} className={need[g] ? "" : "zero"}>
            <Gem g={g} n={need[g]} />
          </i>
        ))}
      </span>
      {free > 0 && (
        <span className="sale">
          {sale ? "Obral " : ""}−{free}
        </span>
      )}
    </button>
  );
}
function OrderChip({
  k,
  done,
  worth,
  secret = false,
}: {
  k: number;
  done: boolean;
  worth: number;
  secret?: boolean;
}) {
  const o = ORDERS[k];
  return (
    <span
      className={`pm-order${done ? " done" : ""}${secret ? " secret" : ""}`}
    >
      <small>{secret ? "Rahasia" : o.name}</small>
      <span>
        {o.crew ? (
          <b>{o.crew} perajin</b>
        ) : o.mix ? (
          <b>{o.mix} warna</b>
        ) : (
          o.need.flatMap((n, i) =>
            Array.from({ length: n }, (_, j) => (
              <TypeIcon key={`${i}${j}`} type={i} />
            )),
          )
        )}
      </span>
      <em>{done ? "✓" : `+${worth}`}</em>
    </span>
  );
}
function Foe({
  view,
  seat,
  game,
  open,
}: {
  view: RoomView;
  seat: SeatView;
  game: PermataView;
  open: () => void;
}) {
  const p = game.players.find((x) => x.id === seat.id)!,
    active = game.turn === seat.id && !game.winner,
    note = presence(seat);
  return (
    <li data-seat={seat.id} className={active ? "active" : ""}>
      <button
        onClick={open}
        aria-label={`${seat.name}, ${p.points} poin. Lihat kartunya`}
      >
        <span className="who">
          <i className={`p${view.seats.indexOf(seat)}`}>
            {seat.name[0].toUpperCase()}
          </i>
          <b>
            {seat.name}
            {note && <small> {note}</small>}
          </b>
          <strong>{p.points}</strong>
        </span>
        <span className="gems">
          {KINDS.map((g) => (
            <span key={g} className={p.gems[g] ? "" : "none"}>
              <Gem g={g} n={p.gems[g]} />
              <u>{p.cut[g] ? `−${p.cut[g]}` : ""}</u>
            </span>
          ))}
        </span>
      </button>
      {active && <Timer game={game} />}
    </li>
  );
}

function Say({
  view,
  game,
  own,
  pick,
  chosen,
  can,
  dropping,
  over,
}: {
  view: RoomView;
  game: PermataView;
  own: Mine;
  pick: Pick;
  chosen: { c: (typeof CARDS)[number]; sale: number } | null;
  can: boolean;
  dropping: boolean;
  over: number;
}) {
  if (dropping)
    return (
      <p>
        <b>Kotakmu kepenuhan</b>Ketuk permatamu untuk memilih {over} butir yang
        dikembalikan.
      </p>
    );
  if (pick?.t === "tray") {
    const t = game.trays[pick.at],
      n = total(own.gems) + total(t) - boxOf(own);
    return (
      <p>
        <b>{total(t)} butir</b>
        {list(t)}.{n > 0 && ` Kelebihan ${n}, harus dikembalikan.`}
      </p>
    );
  }
  if (chosen) {
    const { c, sale } = chosen,
      have = c.perk && own.perks.includes(c.perk),
      q = quote(c, own, sale);
    return (
      <p>
        <b>
          {c.name}
          {c.points > 0 && `, ${c.points} poin`}
        </b>
        {have
          ? "Kamu sudah punya keahlian ini."
          : c.perk
            ? PERKS[c.perk].about
            : c.row === 0
              ? `${GEMS[c.gem].name} 1 butir lebih murah untuk seterusnya.`
              : ""}{" "}
        {!have &&
          (q.ok
            ? `Bayar ${list(q.pay)}.${q.extra ? ` ${q.extra} di antaranya pengganti.` : ""}`
            : `Kurang ${q.lack} butir yang cocok.`)}
      </p>
    );
  }
  const top = game.winner
    ? `${nameIn(view, game.winner)} menang!`
    : can
      ? "Giliranmu: ambil nampan atau beli kartu"
      : `Giliran ${nameIn(view, game.turn)}`;
  return (
    <p>
      <b>
        {game.last && !game.winner && <mark>Putaran terakhir</mark>}
        {top}
      </b>
      {lastLine(view)}
    </p>
  );
}
function Buy({
  own,
  c,
  sale,
  can,
  onBuy,
  onEdit,
}: {
  own: Mine;
  c: (typeof CARDS)[number];
  sale: number;
  can: boolean;
  onBuy: () => void;
  onEdit: () => void;
}) {
  const q = quote(c, own, sale),
    have = !!c.perk && own.perks.includes(c.perk);
  // Ada pilihan kalau ada butir pengganti, atau potongan bebasnya bisa dipakai untuk permata yang berbeda
  const choice =
    q.ok &&
    !have &&
    (q.extra > 0 ||
      (freeOf(c, own, sale) > 0 &&
        total(q.pay) > 0 &&
        KINDS.filter((g) => needOfCard(c, own)[g]).length > 1));
  return (
    <span className="pm-do">
      <button
        className="btn go"
        disabled={!can || !q.ok || have}
        onClick={onBuy}
      >
        {c.row ? "Buat" : "Pekerjakan"}
      </button>
      {can && choice && (
        <button className="link" onClick={onEdit}>
          Atur bayaran
        </button>
      )}
    </span>
  );
}
function PayModal({
  own,
  c,
  sale,
  onPay,
  onClose,
}: {
  own: Mine;
  c: (typeof CARDS)[number];
  sale: number;
  onPay: (pay: Pile) => void;
  onClose: () => void;
}) {
  const [pay, setPay] = useState(() => quote(c, own, sale).pay),
    need = needOfCard(c, own),
    gap = payGap(c, own, sale, pay),
    free = freeOf(c, own, sale);
  const step = (g: number, d: number) =>
    setPay(pay.map((n, i) => (i === g ? clamp(0, n + d, own.gems[g]) : n)));
  return (
    <Modal label="Atur bayaran" onClose={onClose} className="info pm-pay">
      <h2>{c.name}</h2>
      <p className="muted">
        {free > 0 && `Potongan ${free} butir, bebas untuk permata mana saja. `}
        Tiap butir yang kurang diganti{" "}
        {own.perks.includes("penukar")
          ? "2 butir lain, kecuali yang pertama cukup 1"
          : "2 butir lain"}
        .
      </p>
      <ul>
        {KINDS.filter((g) => own.gems[g] || need[g]).map((g) => (
          <li key={g}>
            <Gem g={g} />
            <span>
              <b>{GEMS[g].name}</b>
              <small>
                harga {need[g]}, punya {own.gems[g]}
              </small>
            </span>
            <button
              className="btn small"
              aria-label={`Kurangi ${GEMS[g].name}`}
              disabled={!pay[g]}
              onClick={() => step(g, -1)}
            >
              −
            </button>
            <output>{pay[g]}</output>
            <button
              className="btn small"
              aria-label={`Tambah ${GEMS[g].name}`}
              disabled={pay[g] >= own.gems[g]}
              onClick={() => step(g, 1)}
            >
              +
            </button>
          </li>
        ))}
      </ul>
      <div className="choices">
        <button className="btn" onClick={onClose}>
          Batal
        </button>
        <button
          className="btn primary"
          disabled={gap !== 0}
          onClick={() => onPay(pay)}
        >
          {gap > 0
            ? `Kurang ${gap} butir`
            : gap < 0
              ? `Lebih ${-gap} butir`
              : `Bayar ${total(pay)} butir`}
        </button>
      </div>
    </Modal>
  );
}

function Orders({
  view,
  game,
  own,
  onClose,
}: {
  view: RoomView;
  game: PermataView;
  own: Mine;
  onClose: () => void;
}) {
  const Line = ({
    k,
    by,
    secret = false,
  }: {
    k: number;
    by: string[];
    secret?: boolean;
  }) => {
    const o = ORDERS[k],
      done = secret ? own.paid : by.includes(view.you),
      open = done || fits(o, own);
    const have = o.crew
      ? `Kamu punya ${own.crew} perajin.`
      : o.mix
        ? `Perajinmu ${own.cut.filter((n) => n).length} permata berbeda.`
        : `Kamu punya ${o.need.flatMap((n, i) => (n ? [`${own.types[i]} ${TYPES[i].toLowerCase()}`] : [])).join(", ")}.`;
    return (
      <li className={secret ? "secret" : ""}>
        <div className="ic">
          {o.crew || o.mix ? (
            <CardArt id={0} />
          ) : (
            o.need.flatMap((n, i) =>
              Array.from({ length: n }, (_, j) => (
                <TypeIcon key={`${i}${j}`} type={i} />
              )),
            )
          )}
        </div>
        <div>
          <b>{o.name}</b>
          <span>{orderText(o)}</span>
          <small>
            {open ? "Sudah kamu penuhi." : have}
            {by.some((x) => x !== view.you) &&
              ` Sudah dipenuhi ${by
                .filter((x) => x !== view.you)
                .map((x) => nameIn(view, x))
                .join(", ")}.`}
          </small>
        </div>
        <em>{done ? "✓" : `+${by.length ? LATER : FIRST}`}</em>
      </li>
    );
  };
  return (
    <Modal label="Pesanan" onClose={onClose} className="info pm-list">
      <h2>Pesanan</h2>
      <p className="muted">
        Yang pertama memenuhi dapat {FIRST} poin, yang menyusul {LATER}.
        Kartunya tidak hilang.
      </p>
      <ul>
        {game.orders.map((o) => (
          <Line key={o.k} {...o} />
        ))}
      </ul>
      {own.secret !== null && (
        <>
          <h3>Pesanan rahasiamu</h3>
          <ul>
            <Line k={own.secret} by={[]} secret />
          </ul>
        </>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
function Person({
  view,
  game,
  p,
  onClose,
}: {
  view: RoomView;
  game: PermataView;
  p: Mine;
  onClose: () => void;
}) {
  const cards = [1, 0].map((row) =>
    p.cards.map((id) => CARDS[id]).filter((c) => c.row === row),
  );
  const paid = game.orders
    .filter((o) => o.by.includes(p.id))
    .map((o) => o.k)
    .concat(p.paid && p.secret !== null ? [p.secret] : []);
  return (
    <Modal
      label={`Kartu ${nameIn(view, p.id)}`}
      onClose={onClose}
      className="info pm-list"
    >
      <h2>
        {nameIn(view, p.id)}, {p.points} poin
      </h2>
      <p>
        {total(p.gems)} dari {boxOf(p)} butir:{" "}
        {list(p.gems).replace("gratis", "kosong")}.
      </p>
      {cards.map((cs, i) => (
        <div key={i}>
          <h3>
            {i ? "Perajin" : "Perhiasan"}, {cs.length}
          </h3>
          {cs.length ? (
            <div className="pm-minis">
              {cs.map((c) => (
                <span key={c.id} title={c.name}>
                  <i style={{ background: c.perk ? "#e8d6b8" : GEMS[c.gem].c }}>
                    <CardArt id={c.id} />
                    {c.points > 0 && <Points n={c.points} />}
                  </i>
                  <small>{c.name}</small>
                </span>
              ))}
            </div>
          ) : (
            <p className="muted">Belum ada.</p>
          )}
        </div>
      ))}
      <h3>Pesanan terpenuhi</h3>
      <p>
        {paid.length ? (
          paid.map((k) => ORDERS[k].name).join(", ")
        ) : (
          <span className="muted">Belum ada.</span>
        )}
      </p>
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
/** Permata yang berpindah terlihat melayang */
function effect(e: GameEvent) {
  if (e.t !== "permata" || e.do === "order" || calm() || document.hidden)
    return;
  const seat = spot(`.pm [data-seat="${e.p}"]`),
    shop =
      e.do === "take" ? spot(`.pm [data-tray="${e.at}"]`) : spot(".pm-shop");
  if (!seat || !shop) return;
  const [from, to] = e.do === "take" ? [shop, seat] : [seat, shop];
  KINDS.flatMap((g) => Array<number>(e.gems[g]).fill(g))
    .slice(0, 9)
    .forEach((g, i) => {
      const el = document.createElement("span");
      el.className = "pm-fly";
      el.setAttribute("aria-hidden", "true");
      el.style.background = GEMS[g].c;
      document.body.append(el);
      const at = (x: number, y: number, more: string) =>
          `translate(${x}px, ${y}px) translate(-50%, -50%) ${more}`,
        dx = ((i % 3) - 1) * 16;
      el.animate(
        [
          { transform: at(from.x + dx, from.y, "rotate(45deg) scale(.7)") },
          {
            transform: at(
              (from.x + to.x) / 2 + dx * 2,
              (from.y + to.y) / 2 - 30,
              "rotate(160deg) scale(1.25)",
            ),
            offset: 0.5,
          },
          {
            transform: at(to.x + dx, to.y, "rotate(315deg) scale(.6)"),
            opacity: 0.4,
          },
        ],
        {
          duration: 520,
          delay: i * 50,
          easing: "cubic-bezier(.35,.1,.35,1)",
          fill: "both",
        },
      ).finished.finally(() => el.remove());
    });
}
