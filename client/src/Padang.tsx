// Layar Nasi Padang: lawan di dinding merah, piringmu di meja kuning, baki yang sedang lewat di atas daun pisang.
import { useEffect, useState, type CSSProperties } from "react";
import {
  billOf,
  DISHES,
  HOT_OK,
  PER_RICE,
  type Bill,
  type Dish,
} from "../../server/src/padang-cards";
import type { PadangView, RoomView, SeatView } from "../../server/src/protocol";
import { turnBuzz } from "./awake";
import { Modal } from "./Modal";
import { act } from "./net";
import {
  around,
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
import { wornBy } from "./worn";
import {
  DishFace,
  DishPlate,
  Food,
  Gonjong,
  Hot,
  RicePlate,
} from "./padangart";
import { PadangGuide, tell } from "./PadangGuide";
import { fx, play } from "./sound";
import "./padang.css";

type Person = PadangView["players"][number];
const low = (view: RoomView, id: string) =>
  id === view.you ? "kamu" : nameIn(view, id);
const sign = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
const LINE: Record<Bill["lines"][number]["kind"], string> = {
  ...(Object.fromEntries(
    Object.entries(DISHES).map(([k, d]) => [k, d.name]),
  ) as Record<Dish, string>),
  sayur: "Sayur",
  pedas: "Kepedasan",
};

export function Padang({ view, game }: { view: RoomView; game: PadangView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    short = h < 480;
  const { me, others } = around(view);
  const [sel, setSel] = useState<string[]>([]),
    [duo, setDuo] = useState(false),
    [look, setLook] = useState<string | null>(null),
    [guide, setGuide] = useState(false);
  const own = game.players.find((p) => p.id === view.you)!,
    foes = others.flatMap((s) => {
      const p = game.players.find((x) => x.id === s.id);
      return p ? [{ s, p }] : [];
    });
  const beat = `${game.round}-${game.no}-${game.phase}`,
    picking = game.phase === "pick" && !game.winner,
    can = picking && game.tray.length > 0;
  useEffect(() => {
    setSel([]);
    setDuo(false);
  }, [beat]);
  useNewEvents(view, (e) => {
    if (e.t !== "padang") return;
    if (e.do === "bill") return play("coin");
    // Denting piring ditaruh, satu untuk tiap orang
    fx((tone, noise) =>
      e.got.forEach((_, i) => {
        tone(i * 0.07, 1900 + ((i * 370) % 900), 0.12, 0.07, "triangle");
        noise(i * 0.07, 3400, 0.03, 0.12, 3);
      }),
    );
  });
  // Tinggal kamu yang ditunggu
  const alone =
    picking && game.waiting.length === 1 && game.waiting[0] === view.you;
  useEffect(() => {
    if (alone) {
      play("turn");
      turnBuzz();
    }
  }, [alone, beat]);

  const plate = own.plate.map((c) => c.kind),
    shared = foes.some(({ p }) => p.plate.some((c) => c.kind === "kakap"));
  const kindOf = (id: string) => game.tray.find((c) => c.id === id)!.kind;
  const live = sel.filter((id) => game.tray.some((c) => c.id === id)),
    chosen = live.length ? live : game.pick;
  /** Tambahan poinnya kalau kartu ini diambil, bersama kartu lain yang sudah dipilih */
  const gain = (id: string) => {
    const rest = [
      ...plate,
      ...(duo
        ? chosen
            .filter((x) => x !== id)
            .slice(-1)
            .map(kindOf)
        : []),
    ];
    return (
      billOf([...rest, kindOf(id)], shared).total - billOf(rest, shared).total
    );
  };
  const sent =
      game.pick.length > 0 &&
      (!live.length ||
        (live.length === game.pick.length &&
          live.every((x) => game.pick.includes(x)))),
    ready = live.length === (duo ? 2 : 1);
  const send = (ids: string[]) => {
    act({ t: "pick", ids });
    play("card");
  };
  const tap = (id: string) => {
    if (!duo) return live[0] === id && !sent ? send([id]) : setSel([id]);
    setSel(
      live.includes(id)
        ? live.filter((x) => x !== id)
        : [...live, id].slice(-2),
    );
  };
  const flip = () => {
    setDuo(!duo);
    setSel(duo ? live.slice(-1) : live);
  };
  const cols = portrait
    ? game.tray.length > 8 || w < 350
      ? 5
      : 4
    : Math.max(7, game.tray.length);
  const cardW = portrait
    ? clamp(56, Math.min((w - 20 - (cols - 1) * 7) / cols, h * 0.106), 118)
    : clamp(
        58,
        Math.min((w - 40) / cols - 10, h * (short ? 0.19 : 0.165)),
        132,
      );
  const shown = chosen.at(-1),
    info = shown && can ? kindOf(shown) : null,
    seen = look ? game.players.find((p) => p.id === look) : null;
  const left = game.waiting.filter((id) => id !== view.you).length;
  return (
    <Frame portrait={portrait} short={short} cardW={cardW}>
      <div className={`pd ${game.phase}`}>
        <TopBar view={view}>
          <button className="link" onClick={() => setGuide(true)}>
            Panduan
          </button>
        </TopBar>
        <ul className={`pd-foes n${foes.length}`} aria-label="Lawan">
          {foes.map(({ s, p }) => (
            <Foe
              key={s.id}
              view={view}
              seat={s}
              p={p}
              game={game}
              open={() => setLook(s.id)}
            />
          ))}
        </ul>
        <section
          className="pd-table"
          aria-label="Piringmu"
          data-seat={view.you}
        >
          <Gonjong />
          <header>
            <div>
              <small>
                Babak {game.round} dari {game.rounds}
              </small>
              <strong>
                {own.bill.total}
                <span> poin di piring</span>
              </strong>
            </div>
            <Heat bill={own.bill} />
            <div className="sum">
              <small>Total</small>
              <strong>{own.total}</strong>
            </div>
          </header>
          {game.phase === "bill" ? (
            <Nota view={view} game={game} own={own} />
          ) : (
            <Mine
              p={own}
              fresh={game.last.find((x) => x.p === view.you)?.kinds.length ?? 0}
              skin={wornBy(view, view.you, "piring")}
            />
          )}
        </section>
        <div className="pd-dock">
          {game.phase === "bill" ? (
            <div className="pd-bar">
              <p>
                {game.round < game.rounds
                  ? `Babak ${game.round + 1} mulai sebentar lagi. Bakinya digeser ke arah sebaliknya.`
                  : "Itu babak terakhir."}
              </p>
              <button
                className="btn primary"
                disabled={game.ok || !!game.winner}
                onClick={() => act({ t: "ok" })}
              >
                {game.ok
                  ? "Menunggu yang lain"
                  : game.round < game.rounds
                    ? "Lanjut"
                    : "Lihat hasil"}
              </button>
            </div>
          ) : (
            <>
              <div className="pd-bar">
                <p aria-live="polite">
                  {info ? (
                    <>
                      <b>{DISHES[info].name}.</b> {tell(info)}
                    </>
                  ) : (
                    <>
                      <b>
                        {!can
                          ? "Bakimu sudah habis."
                          : duo
                            ? "Pilih dua hidangan."
                            : "Pilih satu hidangan."}
                      </b>{" "}
                      {game.no
                        ? lastLine(view)
                        : `Sisanya digeser ke ${low(view, game.to)}.`}
                    </>
                  )}
                </p>
                <div className="pd-do">
                  {own.extra && can && (
                    <button className="btn" aria-pressed={duo} onClick={flip}>
                      Tambuah
                    </button>
                  )}
                  <button
                    className="btn primary"
                    disabled={!can || sent || !ready}
                    onClick={() => send(live)}
                  >
                    {!can || sent
                      ? left
                        ? `Menunggu ${left}`
                        : "Tunggu"
                      : game.pick.length
                        ? "Ganti"
                        : duo
                          ? "Ambil 2"
                          : "Ambil"}
                  </button>
                </div>
              </div>
              <ul
                key={beat}
                className={`pd-tray d${game.dir}`}
                style={{ "--cols": cols } as CSSProperties}
                aria-label="Baki di depanmu"
              >
                {game.tray.map((c) => {
                  const on = chosen.includes(c.id),
                    n = gain(c.id);
                  return (
                    <li key={c.id}>
                      <button
                        aria-pressed={on}
                        aria-label={`${DISHES[c.kind].name}, ${sign(n)} poin`}
                        className={
                          game.pick.includes(c.id) && sent ? "sent" : ""
                        }
                        onClick={() => tap(c.id)}
                      >
                        <DishFace kind={c.kind}>
                          <u className={n > 0 ? "" : n < 0 ? "bad" : "nil"}>
                            {sign(n)}
                          </u>
                        </DishFace>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <Timer game={game} />
            </>
          )}
          {game.phase === "bill" && !game.winner && <Timer game={game} />}
        </div>
      </div>
      {seen && (
        <Modal
          label={`Piring ${nameIn(view, seen.id)}`}
          className="pd-look"
          onClose={() => setLook(null)}
        >
          <h2>Piring {nameIn(view, seen.id)}</h2>
          <Mine p={seen} fresh={0} skin={wornBy(view, seen.id, "piring")} />
          <Lines bill={seen.bill} />
          <p className="muted">
            {seen.extra
              ? "Jatah Tambuah masih ada."
              : "Jatah Tambuah sudah dipakai."}
            {seen.scores.length > 0 &&
              ` Nilai babak: ${seen.scores.join(", ")}.`}
          </p>
          <button className="btn" onClick={() => setLook(null)}>
            Tutup
          </button>
        </Modal>
      )}
      {guide && (
        <PadangGuide
          onClose={() => setGuide(false)}
          alert={can && !game.pick.length ? "Kamu belum memilih hidangan." : ""}
        />
      )}
    </Frame>
  );
}

function Foe({
  view,
  seat,
  p,
  game,
  open,
}: {
  view: RoomView;
  seat: SeatView;
  p: Person;
  game: PadangView;
  open: () => void;
}) {
  const wait = game.waiting.includes(p.id),
    fresh =
      game.phase === "pick"
        ? (game.last.find((x) => x.p === p.id)?.kinds.length ?? 0)
        : 0,
    note = presence(seat);
  const next = game.phase === "pick" && game.to === p.id;
  return (
    <li
      data-seat={p.id}
      className={wait || game.phase !== "pick" ? "" : "done"}
    >
      <button
        onClick={open}
        aria-label={`${seat.name}, ${p.total} poin, ${p.plate.length} hidangan. Lihat piringnya`}
      >
        <span className="who">
          <i className={`p${view.seats.indexOf(seat)}`}>
            {game.phase === "pick" && !wait ? (
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path
                  d="M4 10.500l4 4 8-9"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.200"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              seat.name[0].toUpperCase()
            )}
          </i>
          <b>{seat.name}</b>
          <strong>{p.total}</strong>
        </span>
        <span className="eats">
          {p.plate.length ? (
            p.plate.map((c, i) => (
              <span
                key={c.id}
                className={i >= p.plate.length - fresh ? "new" : ""}
              >
                <DishPlate kind={c.kind} skin={wornBy(view, p.id, "piring")} />
              </span>
            ))
          ) : (
            <em>Piringnya kosong</em>
          )}
        </span>
        {(note || next) && (
          <span className="tag">{note || "Bakimu ke sini"}</span>
        )}
      </button>
    </li>
  );
}

/** Pengukur pedas: tiga pertama masih kuat, sisanya mengurangi poin */
function Heat({ bill }: { bill: Bill }) {
  return (
    <div
      className={`pd-heat${bill.burn ? " burn" : ""}`}
      role="img"
      aria-label={`${bill.hot} cabai${bill.burn ? `, kepedasan, minus ${bill.burn} poin` : ""}`}
    >
      <span>
        {Array.from(
          { length: Math.max(HOT_OK, Math.min(bill.hot, 7)) },
          (_, i) => (
            <i key={i} className={i < bill.hot ? "on" : ""}>
              <Hot />
            </i>
          ),
        )}
      </span>
      <small>
        {bill.burn
          ? `Kepedasan −${bill.burn}`
          : bill.hot === HOT_OK
            ? "Pas batasnya"
            : "Masih kuat"}
      </small>
    </div>
  );
}

/** Piring nasi dengan lauk di atasnya, lalu hidangan lainnya di sampingnya */
export function Mine({
  p,
  fresh,
  skin,
}: {
  p: Pick<Person, "plate" | "bill">;
  fresh: number;
  skin?: string;
}) {
  const { seats, seated } = p.bill,
    isNew = (i: number) => i >= p.plate.length - fresh,
    dry = p.plate.flatMap((c, i) =>
      DISHES[c.kind].sort === "lauk" && !seated.includes(i) ? [i] : [],
    );
  const sides = p.plate
    .flatMap((c, i) =>
      ["sayur", "lain"].includes(DISHES[c.kind].sort) ? [i] : [],
    )
    .sort(
      (a, b) =>
        Object.keys(DISHES).indexOf(p.plate[a].kind) -
          Object.keys(DISHES).indexOf(p.plate[b].kind) || a - b,
    );
  const kinds = [...new Set(sides.map((i) => p.plate[i].kind))];
  return (
    <div className="pd-mine">
      <ul className="rice" aria-label="Nasi dan lauk">
        {Array.from({ length: seats / PER_RICE }, (_, r) => (
          <li key={r}>
            <RicePlate skin={skin} />
            <span>
              {Array.from({ length: PER_RICE }, (_, k) => {
                const i = seated[r * PER_RICE + k];
                return i === undefined ? (
                  <i key={k} className="gap" title="Masih muat satu lauk" />
                ) : (
                  <i
                    key={p.plate[i].id}
                    className={isNew(i) ? "new" : ""}
                    title={DISHES[p.plate[i].kind].name}
                  >
                    <Food kind={p.plate[i].kind} />
                  </i>
                );
              })}
            </span>
          </li>
        ))}
        {dry.length > 0 && (
          <li className="dry">
            <span>
              {dry.map((i) => (
                <i key={p.plate[i].id} className={isNew(i) ? "new" : ""}>
                  <DishPlate kind={p.plate[i].kind} skin={skin} />
                </i>
              ))}
            </span>
            <small>Butuh nasi</small>
          </li>
        )}
      </ul>
      {kinds.length > 0 && (
        <ul className="extras" aria-label="Pelengkap">
          {kinds.map((k) => {
            const at = sides.filter((i) => p.plate[i].kind === k);
            return (
              <li key={k} className={at.some(isNew) ? "new" : ""}>
                <span>
                  <DishPlate kind={k} skin={skin} />
                  {at.length > 1 && <b>×{at.length}</b>}
                </span>
                <small>{DISHES[k].short}</small>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
const Lines = ({ bill }: { bill: Bill }) => (
  <ul className="pd-lines">
    {bill.lines.map((l) => (
      <li key={l.kind}>
        <span>
          {LINE[l.kind]}
          {l.kind === "pedas" ? ` (${l.n} cabai)` : l.n > 1 ? ` ×${l.n}` : ""}
        </span>
        <b className={l.v < 0 ? "bad" : ""}>{sign(l.v)}</b>
      </li>
    ))}
  </ul>
);

/** Nota di akhir babak: punyamu dirinci, yang lain diurutkan */
function Nota({
  view,
  game,
  own,
}: {
  view: RoomView;
  game: PadangView;
  own: Person;
}) {
  const rank = [...game.players].sort((a, b) => b.total - a.total);
  return (
    <div className="pd-nota">
      <div className="paper">
        <h2>Nota babak {game.round}</h2>
        <Lines bill={own.bill} />
        <p>
          <span>Jumlah</span>
          <b>{own.scores.at(-1) ?? 0}</b>
        </p>
      </div>
      <ol aria-label="Urutan sementara">
        {rank.map((p) => (
          <li key={p.id} className={p.id === view.you ? "you" : ""}>
            <i className={`p${view.seats.findIndex((s) => s.id === p.id)}`}>
              {rank.findIndex((x) => x.total === p.total) + 1}
            </i>
            <span>{nameIn(view, p.id)}</span>
            <small>+{p.scores.at(-1) ?? 0}</small>
            <b>{p.total}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}
