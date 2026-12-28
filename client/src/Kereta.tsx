// Layar Kereta Nusantara: peta di tengah, rute dan pesanan di bawahnya, lalu peron dan rangkaian gerbongmu.
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import {
  CITIES,
  KEEP,
  KERETA,
  keretaMode,
  LAUT,
  LINE_POINTS,
  LINES,
  MASINIS,
  MUATAN,
  ownersMax,
  payments,
  PESANAN,
  priceOf,
  reach,
  route,
  RUTE,
  total,
  wrongPay,
  type Rute,
} from "../../server/src/kereta-map";
import type {
  GameEvent,
  KeretaResult,
  KeretaView,
  RoomView,
} from "../../server/src/protocol";
import { KeretaGuide } from "./KeretaGuide";
import { wornBy } from "./worn";
import {
  Cargo,
  Gerbong,
  Islands,
  Kota,
  MAP_H,
  MAP_W,
  nearest,
  Rel,
  TRACK,
} from "./keretaart";
import { Modal } from "./Modal";
import { act } from "./net";
import {
  calm,
  Frame,
  lastLine,
  nameIn,
  presence,
  sayLog,
  Timer,
  TopBar,
  useNewEvents,
  useViewport,
} from "./parts";
import "./kereta.css";

const none = () => Array<number>(7).fill(0);
const cities = (r: { a: number; b: number }) =>
  `${CITIES[r.a].name} – ${CITIES[r.b].name}`;

/** Yang bisa dihitung dari sudut pandang satu pemain */
function plans(game: KeretaView, you: string) {
  const max = ownersMax(game.players.length),
    rel = game.players.find((p) => p.id === you)?.rel ?? 0;
  const mine = (l: number) => game.owners[l].includes(you),
    free = (l: number) =>
      !mine(l) && game.owners[l].length < max && LINES[l].n <= rel;
  const done = (r: Rute) => reach(r.a, mine).has(r.b);
  const way = (r: Rute) =>
    route(r.a, r.b, (l) =>
      mine(l)
        ? 0
        : free(l)
          ? priceOf(l, game.owners[l].length > 0) + 0.01
          : Infinity,
    );
  return { mine, free, done, way };
}

export function Kereta({ view, game }: { view: RoomView; game: KeretaView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    you = view.you;
  const my = useMemo(() => plans(game, you), [game]);
  const [line, setLine] = useState<number | null>(null),
    [pay, setPay] = useState<number[]>(none),
    [focus, setFocus] = useState<string | null>(null);
  const [keep, setKeep] = useState<number[]>([]),
    [guide, setGuide] = useState(false),
    [list, setList] = useState(false);
  const turn = game.turn === you && game.phase === "turn" && !game.winner,
    choosing = game.offer.length > 0 && !game.winner;
  useNewEvents(view, effect);

  // Muatan yang masih dibutuhkan rute sendiri disimpan dulu saat membayar jalur laut
  const love = useMemo(() => {
    const v = none();
    for (const r of game.routes)
      if (!my.done(RUTE[r]))
        for (const l of my.way(RUTE[r])?.lines ?? [])
          if (!my.mine(l) && LINES[l].k >= 0) v[LINES[l].k] += 2;
    return v;
  }, [game]);
  const ways = (l: number) =>
    payments(game.hand, l, game.owners[l].length > 0, love);
  const can = LINES.flatMap((_, l) =>
    my.free(l) && ways(l).length ? [l] : [],
  );
  const choose = (l: number | null) => {
    setLine(l);
    if (l !== null) {
      setFocus(null);
      setPay(my.free(l) ? (ways(l)[0] ?? none()) : none());
    }
  };
  useEffect(() => {
    setLine(null);
    setKeep([]);
    setFocus(null);
  }, [game.phase, game.cur]);
  // Jalurnya direbut lawan, atau kartunya berubah
  useEffect(() => {
    if (line === null) return;
    if (my.mine(line)) setLine(null);
    else choose(line);
  }, [game.owners[line ?? 0].length, total(game.hand)]);

  const shown: Rute | null =
    focus === null
      ? null
      : focus[0] === "o"
        ? PESANAN[Number(focus.slice(1))]
        : RUTE[Number(focus.slice(1))];
  const path = shown ? (my.way(shown)?.lines ?? []) : [],
    open = game.routes.filter((r) => !my.done(RUTE[r]));
  const marks = new Set(
    (choosing ? keep : open).flatMap((r) => [RUTE[r].a, RUTE[r].b]),
  );
  const flip = (r: number) => {
    setFocus(`r${r}`);
    setKeep(keep.includes(r) ? keep.filter((x) => x !== r) : [...keep, r]);
  };
  const who = (id: string) => nameIn(view, id),
    least = game.phase === "pick" ? KEEP : 1;
  const title = game.winner
    ? `${who(game.winner)} menang!`
    : choosing
      ? `Simpan paling sedikit ${least} rute`
      : game.phase === "pick"
        ? `Menunggu ${game.waiting.map(who).join(", ")}`
        : turn
          ? "Giliran kamu"
          : `Giliran ${who(game.cur)}`;
  const say = choosing
    ? "Ketuk rute untuk melihat letaknya. Yang gagal mengurangi poin."
    : turn && game.last === null && game.round === 1
      ? "Ambil satu peron, atau bangun satu jalur di peta."
      : lastLine(view);

  const map = (
    <Peta
      view={view}
      game={game}
      line={line}
      path={path}
      can={turn ? can : []}
      marks={marks}
      hot={shown}
      onPick={(l) => {
        if (!choosing) choose(l === line ? null : l);
        else setFocus(null);
      }}
    />
  );
  const goals = (
    <div className="kt-goals">
      <ul aria-label="Pesanan kilat">
        {game.orders.map((o) => (
          <li key={o}>
            <Goal
              r={PESANAN[o]}
              kind="kilat"
              on={focus === `o${o}`}
              onClick={() => {
                setLine(null);
                setFocus(focus === `o${o}` ? null : `o${o}`);
              }}
            />
          </li>
        ))}
        {!game.orders.length && (
          <li className="muted">Pesanan kilat sudah habis</li>
        )}
      </ul>
      {!choosing && (
        <ul aria-label="Rute rahasiamu">
          {[...open, ...game.routes.filter((r) => !open.includes(r))].map(
            (r) => (
              <li key={r}>
                <Goal
                  r={RUTE[r]}
                  kind={open.includes(r) ? "rute" : "jadi"}
                  on={focus === `r${r}`}
                  onClick={() => {
                    setLine(null);
                    setFocus(focus === `r${r}` ? null : `r${r}`);
                  }}
                />
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  );
  const dock = (
    <div className="kt-dock">
      <div className="kt-say" role="status">
        <div>
          <Papan text={title} />
          <span>{say}</span>
        </div>
        {game.last !== null && !game.winner && (
          <em>Peluit terakhir, sisa {game.last} giliran</em>
        )}
        {turn && line === null && (
          <button
            className="btn"
            onClick={() => setList(true)}
            disabled={!can.length}
          >
            Bisa dibangun: {can.length}
          </button>
        )}
      </div>
      {choosing ? (
        <Offer game={game} keep={keep} least={least} flip={flip} />
      ) : line !== null ? (
        <Build
          game={game}
          l={line}
          pay={pay}
          setPay={setPay}
          ways={my.free(line) ? ways(line) : []}
          turn={turn}
          view={view}
          close={() => setLine(null)}
        />
      ) : (
        <Station game={game} turn={turn} />
      )}
      <Train
        hand={game.hand}
        pay={line !== null ? pay : null}
        onTap={
          line !== null && turn && my.free(line)
            ? (k) => {
                const l = LINES[line].k;
                if (
                  pay[k] < game.hand[k] &&
                  (l === LAUT || k === MASINIS || l < 0 || l === k)
                )
                  setPay(
                    swapIn(
                      pay,
                      k,
                      priceOf(line, game.owners[line].length > 0),
                      l === LAUT,
                    ),
                  );
              }
            : null
        }
      />
    </div>
  );
  const top = (
    <TopBar view={view}>
      <button className="link" onClick={() => setGuide(true)}>
        Panduan
      </button>
    </TopBar>
  );
  const players = <Players view={view} game={game} />;
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      {portrait ? (
        <div className="kt">
          {top}
          {players}
          {map}
          {goals}
          {dock}
        </div>
      ) : (
        <div className="kt">
          {map}
          <aside>
            {top}
            {players}
            {goals}
            <ul className="kt-log" aria-hidden="true">
              {view.events
                .map((x) => sayLog(x.e, view))
                .filter(Boolean)
                .slice(-9)
                .map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
            </ul>
            {dock}
          </aside>
        </div>
      )}
      {list && (
        <Modal
          label="Jalur yang bisa dibangun"
          onClose={() => setList(false)}
          className="info kt-list"
        >
          <h2>Bisa dibangun</h2>
          <ul>
            {[...can]
              .sort((a, b) => LINES[b].n - LINES[a].n)
              .map((l) => (
                <li key={l}>
                  <button
                    className="btn"
                    onClick={() => {
                      setList(false);
                      choose(l);
                    }}
                  >
                    <b>{cities(LINES[l])}</b>
                    <Price l={l} second={game.owners[l].length > 0} />
                    <small>{LINE_POINTS[LINES[l].n]} poin</small>
                  </button>
                </li>
              ))}
          </ul>
          <button className="btn" onClick={() => setList(false)}>
            Tutup
          </button>
        </Modal>
      )}
      {guide && (
        <KeretaGuide
          onClose={() => setGuide(false)}
          alert={turn || choosing ? "Giliran kamu." : ""}
        />
      )}
    </Frame>
  );
}

/** Menambah satu kartu k ke bayaran. Kalau sudah penuh, menggantikan yang lain; jalur darat cuma satu jenis muatan */
export function swapIn(
  pay: number[],
  k: number,
  price: number,
  mixed: boolean,
): number[] {
  const next = [...pay];
  if (!mixed && k !== MASINIS)
    for (let i = 0; i < MASINIS; i++) if (i !== k) next[i] = 0;
  while (total(next) >= price) {
    const i = next.reduce(
      (a, n, j) => (j !== k && n > (a < 0 ? 0 : next[a]) ? j : a),
      -1,
    );
    if (i < 0) return next;
    next[i]--;
  }
  next[k]++;
  return next;
}

/** Judul bergaya papan jadwal stasiun: hurufnya membalik tiap kali berganti */
function Papan({ text }: { text: string }) {
  return (
    <strong className="kt-flap" key={text} aria-label={text}>
      {text.split(" ").map((word, w, all) => {
        const from = all.slice(0, w).join("").length;
        return (
          <span key={w} aria-hidden="true">
            {[...word].map((ch, i) => (
              <i key={i} style={{ animationDelay: `${(from + i) * 18}ms` }}>
                {ch}
              </i>
            ))}
          </span>
        );
      })}
    </strong>
  );
}

function Players({ view, game }: { view: RoomView; game: KeretaView }) {
  return (
    <ul className={`kt-players n${game.players.length}`} aria-label="Pemain">
      {game.players.map((p) => {
        const no = view.seats.findIndex((s) => s.id === p.id),
          seat = view.seats[no],
          on = game.waiting.includes(p.id) && !game.winner,
          note = presence(seat);
        return (
          <li
            key={p.id}
            data-seat={p.id}
            className={`p${no}${on ? " active" : ""}`}
          >
            <span className="who">{nameIn(view, p.id)}</span>
            <b>
              {game.result?.find((x) => x.id === p.id)?.total ?? p.points}
              <small> poin</small>
            </b>
            <span className="track" aria-hidden="true">
              <i
                style={{
                  width: `${(100 * p.rel) / KERETA[keretaMode(view.mode)].rel[game.players.length]}%`,
                }}
              />
            </span>
            <span className="has">
              {note || (
                <>
                  <u>{p.rel} rel</u>
                  <u>{seat?.cards ?? 0} kartu</u>
                  <u>{p.routes} rute</u>
                </>
              )}
            </span>
            {on && <Timer game={game} />}
          </li>
        );
      })}
    </ul>
  );
}

function Peta({
  view,
  game,
  line,
  path,
  can,
  marks,
  hot,
  onPick,
}: {
  view: RoomView;
  game: KeretaView;
  line: number | null;
  path: number[];
  can: number[];
  marks: Set<number>;
  hot: Rute | null;
  onPick: (l: number | null) => void;
}) {
  const seatOf = (id: string) => view.seats.findIndex((s) => s.id === id);
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    onPick(nearest(p, Math.max(34, 26 / m.a)));
  };
  return (
    <div className="kt-map">
      <svg
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        onClick={tap}
        role="img"
        aria-label="Peta jalur kereta. Jalur yang bisa dibangun juga ada di daftar Bisa dibangun."
      >
        <Islands />
        <g className="kt-can" fill="none">
          {can.map((l) => (
            <path key={l} d={TRACK[l].path} />
          ))}
        </g>
        <g className="kt-path" fill="none">
          {path.map((l) => (
            <path key={l} d={TRACK[l].path} />
          ))}
          {line !== null && <path className="pick" d={TRACK[line].path} />}
        </g>
        {LINES.map((_, l) => (
          <Rel
            key={l}
            l={l}
            owners={game.owners[l]}
            seatOf={seatOf}
            skinOf={(id) => wornBy(view, id, "gerbong")}
            fresh={game.recent?.line === l}
          />
        ))}
        {CITIES.map((_, c) => (
          <Kota
            key={c}
            c={c}
            mark={marks.has(c)}
            hot={!!hot && (hot.a === c || hot.b === c)}
          />
        ))}
      </svg>
    </div>
  );
}

function Goal({
  r,
  kind,
  on,
  onClick,
}: {
  r: Rute;
  kind: "kilat" | "rute" | "jadi";
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`kt-goal ${kind}`}
      aria-pressed={on}
      onClick={onClick}
      aria-label={`${kind === "kilat" ? "Pesanan kilat" : kind === "jadi" ? "Rute rahasia, sudah tersambung" : "Rute rahasia"} ${cities(r)}, ${r.v} poin`}
    >
      {kind === "kilat" ? (
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M12 1L3 12h5l-1 7 9-11h-5z" fill="currentColor" />
        </svg>
      ) : kind === "jadi" ? (
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M3 11l5 5 9-12"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.500"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
      <span>
        {CITIES[r.a].name}
        <br />
        {CITIES[r.b].name}
      </span>
      <b>{r.v}</b>
    </button>
  );
}
function Offer({
  game,
  keep,
  least,
  flip,
}: {
  game: KeretaView;
  keep: number[];
  least: number;
  flip: (r: number) => void;
}) {
  return (
    <div className="kt-offer">
      <div>
        {game.offer.map((r) => (
          <button
            key={r}
            className="kt-ticket"
            aria-pressed={keep.includes(r)}
            onClick={() => flip(r)}
          >
            <span>
              {CITIES[RUTE[r].a].name}
              <br />
              {CITIES[RUTE[r].b].name}
            </span>
            <b>{RUTE[r].v}</b>
          </button>
        ))}
      </div>
      <button
        className="btn primary"
        disabled={keep.length < Math.min(least, game.offer.length)}
        onClick={() => act({ t: "keep", ids: keep })}
      >
        {keep.length ? `Simpan ${keep.length} rute` : "Pilih rutemu"}
      </button>
    </div>
  );
}

function Station({ game, turn }: { game: KeretaView; turn: boolean }) {
  const text = (x: number[]) => x.map((k) => MUATAN[k].name).join(", ");
  return (
    <div className="kt-station">
      {game.perons.map((x, i) => (
        <button
          key={i}
          className="kt-peron"
          data-peron={i}
          disabled={!turn || !x.length}
          aria-label={`Ambil peron ${i + 1}: ${text(x) || "kosong"}`}
          onClick={() => act({ t: "peron", i })}
        >
          <span className="roof" aria-hidden="true" />
          <small>Peron {i + 1}</small>
          <span className="load">
            {x.map((k, j) => (
              <i key={`${j}${k}`} style={{ background: MUATAN[k].c }}>
                <Cargo k={k} />
              </i>
            ))}
          </span>
        </button>
      ))}
      <div className="kt-more">
        <button
          className="btn"
          disabled={!turn || !game.deck}
          onClick={() => act({ t: "deck" })}
        >
          2 tertutup
        </button>
        {game.canPass ? (
          <button className="btn" onClick={() => act({ t: "pass" })}>
            Lewat
          </button>
        ) : (
          <button
            className="btn"
            disabled={!turn || !game.routeDeck}
            onClick={() => act({ t: "rute" })}
          >
            Rute baru
          </button>
        )}
      </div>
    </div>
  );
}

/** "3 [garam]" */
function Price({ l, second }: { l: number; second: boolean }) {
  const { k } = LINES[l],
    n = priceOf(l, second);
  return (
    <span className="kt-price">
      {n}
      {k >= 0 ? (
        <>
          <Cargo k={k} />
          {MUATAN[k].name}
        </>
      ) : k === LAUT ? (
        " campur"
      ) : (
        " sejenis"
      )}
    </span>
  );
}
function Build({
  game,
  l,
  pay,
  setPay,
  ways,
  turn,
  view,
  close,
}: {
  game: KeretaView;
  l: number;
  pay: number[];
  setPay: (p: number[]) => void;
  ways: number[][];
  turn: boolean;
  view: RoomView;
  close: () => void;
}) {
  const x = LINES[l],
    own = game.owners[l],
    second = own.length > 0,
    mine = own.includes(view.you),
    full = own.length >= ownersMax(game.players.length),
    rel = game.players.find((p) => p.id === view.you)?.rel ?? 0;
  const bad = wrongPay(l, pay, second),
    n = priceOf(l, second);
  const why = mine
    ? "Jalur ini sudah punyamu."
    : full
      ? `Dipakai ${own.map((id) => nameIn(view, id)).join(" dan ")}.`
      : x.n > rel
        ? `Butuh ${x.n} rel, sisa relmu ${rel}.`
        : !ways.length
          ? "Kartumu belum cukup."
          : "";
  return (
    <div className="kt-build">
      <header>
        <strong>{cities(x)}</strong>
        <button className="link" onClick={close}>
          Batal
        </button>
      </header>
      <p>
        <Price l={l} second={second} />
        <span>
          {x.n} rel, {LINE_POINTS[x.n]} poin
          {second && !full && !mine
            ? ". Pemain kedua, tambah 1 kartu"
            : x.k === LAUT
              ? ". Laut, sudah tambah 1 kartu"
              : ""}
        </span>
      </p>
      {why ? (
        <p className="why">{why}</p>
      ) : (
        <footer>
          {ways.length > 1 && (
            <span className="ways">
              {ways.slice(0, 4).map((p) => (
                <button
                  key={p.join()}
                  aria-pressed={p.join() === pay.join()}
                  aria-label={`Bayar ${p.flatMap((c, k) => (c ? [`${c} ${MUATAN[k].name}`] : [])).join(", ")}`}
                  onClick={() => setPay(p)}
                >
                  {p.flatMap((c, k) =>
                    c
                      ? [
                          <i key={k}>
                            {c}
                            <Cargo k={k} />
                          </i>,
                        ]
                      : [],
                  )}
                </button>
              ))}
            </span>
          )}
          <button
            className="btn primary"
            disabled={!turn || !!bad}
            onClick={() => act({ t: "build", line: l, pay })}
          >
            {!turn
              ? "Tunggu giliranmu"
              : bad
                ? `Pilih ${n} kartu`
                : `Bangun, bayar ${n}`}
          </button>
        </footer>
      )}
    </div>
  );
}

/** Tanganmu sebagai rangkaian kereta: satu gerbong tiap muatan, angkanya banyak kartunya */
function Train({
  hand,
  pay,
  onTap,
}: {
  hand: number[];
  pay: number[] | null;
  onTap: ((k: number) => void) | null;
}) {
  return (
    <div className="kt-train" role="group" aria-label="Kartu kamu">
      {[0, 1, 2, 3, 4, 5, MASINIS].map((k) => (
        <button
          key={k}
          className={hand[k] ? "" : "empty"}
          data-k={k}
          disabled={!hand[k] || !onTap}
          onClick={() => onTap?.(k)}
          aria-label={`${MUATAN[k].name}, ${hand[k]} kartu${pay?.[k] ? `, dipakai ${pay[k]}` : ""}`}
        >
          <Gerbong k={k} />
          <b key={hand[k]}>{hand[k]}</b>
          {!!pay?.[k] && <em>−{pay[k]}</em>}
          <small>{MUATAN[k].name}</small>
        </button>
      ))}
    </div>
  );
}

/** Rute rahasia semua orang, dibuka di halaman hasil */
export function RuteStory({
  view,
  game,
}: {
  view: RoomView;
  game: KeretaView;
}) {
  const rows = [...(game.result ?? [])].sort(
    (a, b) =>
      Number(b.id === game.winner) - Number(a.id === game.winner) ||
      b.total - a.total,
  );
  const name = (x: KeretaResult) =>
    view.recap?.players.find((p) => p.id === x.id)?.name ?? nameIn(view, x.id);
  return (
    <section className="kt-story" aria-label="Rute rahasia">
      <h2>Rute rahasia</h2>
      <ul>
        {rows.map((x) => (
          <li key={x.id}>
            <h3>{x.id === view.you ? "Kamu" : name(x)}</h3>
            <ul>
              {x.routes.map((r) => (
                <li key={r.r} className={r.ok ? "ok" : "no"}>
                  <span>
                    {cities(RUTE[r.r])}
                    {r.via !== null && (
                      <small>numpang {cities(LINES[r.via])}</small>
                    )}
                  </span>
                  <b>{r.v > 0 ? `+${r.v}` : `−${-r.v}`}</b>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

const mid = (q: string) => {
  const r = document.querySelector(q)?.getBoundingClientRect();
  return r && r.width
    ? { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    : null;
};
/** Kartu dari peron terbang ke pemain yang mengambilnya */
function effect(e: GameEvent) {
  if (
    e.t !== "kereta" ||
    (e.do !== "take" && e.do !== "deck") ||
    calm() ||
    document.hidden
  )
    return;
  const from = mid(".kt-station") ?? mid(".kt-dock"),
    to = mid(`.kt [data-seat="${e.p}"]`);
  if (!from || !to) return;
  const kinds =
    e.do === "deck"
      ? [-1, -1]
      : e.cards.flatMap((n, k) => Array<number>(n).fill(k));
  kinds.forEach((k, i) => {
    const el = document.createElement("span");
    el.className = "kt-fly";
    el.setAttribute("aria-hidden", "true");
    el.style.background = k < 0 ? "#4a1d2f" : MUATAN[k].c;
    document.body.append(el);
    const at = (x: number, y: number, s: number) =>
      `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
    el.animate(
      [
        { transform: at(from.x + (i - 1) * 40, from.y, 1) },
        { transform: at(to.x, to.y, 0.5), opacity: 0.6 },
      ],
      {
        duration: 520,
        delay: i * 80,
        easing: "cubic-bezier(.35,.1,.35,1)",
        fill: "both",
      },
    ).finished.finally(() => el.remove());
  });
}
