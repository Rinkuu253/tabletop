// Layar Garis Depan: peta perang besar di tengah, markas perintah di bawah (atau di samping).
import { useEffect, useMemo, useState } from "react";
import {
  ACT_NAME,
  AIR,
  CELLS,
  CENTER,
  costOf,
  count,
  dist,
  ferries,
  hexCode,
  LAND_NAME,
  NATIONS,
  rangeOf,
  ROCKET,
  targets,
  UNITS,
  VP,
  type FrontMap,
  type Units,
} from "../../server/src/front-map";
import type {
  FrontBattle,
  FrontView,
  RoomView,
} from "../../server/src/protocol";
import { hex, TERRAIN_ART, UnitIcon, UNIT_ART } from "./frontart";
import { FrontGuide } from "./FrontGuide";
import { Confirm, Modal } from "./Modal";
import { act, send } from "./net";
import {
  Frame,
  nameIn,
  presence,
  sayLog,
  Timer,
  TopBar,
  useViewport,
} from "./parts";
import { Camera, type XY } from "./RempahCamera";
import { play as sound } from "./sound";
import "./rempah.css";
import "./front.css";

const VIEW = (() => {
  const xs = CELLS.map((c) => c.x),
    ys = CELLS.map((c) => c.y),
    x = Math.min(...xs) - 1,
    y = Math.min(...ys) - 1.15;
  return { x, y, w: Math.max(...xs) + 1 - x, h: Math.max(...ys) + 1.15 - y };
})();
const ZOOM = { touch: 21, near: 34, max: 70 };
type Pick =
  | { mode: "move"; n: Units }
  | { mode: "strike"; n: number }
  | { mode: "rocket" }
  | null;

export function Front({ view, game }: { view: RoomView; game: FrontView }) {
  const { w, h } = useViewport(),
    portrait = h > w,
    you = view.you;
  const me = game.me,
    my = game.players.findIndex((p) => p.id === you),
    nation = game.players[my]?.nation ?? 0;
  const map: FrontMap = useMemo(
    () => ({ land: game.land }),
    [game.land.join()],
  );
  const [sel, setSel] = useState<number | null>(null),
    [pick, setPick] = useState<Pick>(null),
    [n, setN] = useState<Units>([0, 0, 0, 0]);
  const [betray, setBetray] = useState<object | null>(null),
    [talk, setTalk] = useState<string | boolean>(false),
    [guide, setGuide] = useState(false),
    [list, setList] = useState(false);
  const ready = !game.waiting.includes(you),
    orders = game.phase === "orders" && !game.winner && !!me && !ready;
  const seatOf = (p: number) =>
    view.seats.findIndex((s) => s.id === game.players[p]?.id);
  const friend = (p: number) =>
    p >= 0 &&
    p !== my &&
    game.pacts.some((x) => x.includes(you) && x.includes(game.players[p].id));
  const draft = me?.draft;

  /** Pasukan yang belum dapat perintah */
  const idle = (i: number): Units => {
    const u = [...game.units[i]] as Units;
    for (const m of draft?.moves ?? [])
      if (m.from === i)
        m.n.forEach((x, k) => {
          u[k] -= x;
        });
    for (const s of draft?.strikes ?? []) if (s.from === i) u[AIR] -= s.n;
    return u;
  };
  useEffect(() => {
    setSel(null);
    setPick(null);
    setList(false);
    sound("turn");
  }, [game.round, game.phase]);
  useEffect(() => setPick(null), [sel, ready]);

  // Petak tujuan yang boleh ditekan selagi memilih
  const spots = useMemo(() => {
    if (!pick) return null;
    const enemy = (i: number) =>
      game.owner[i] !== my && count(game.units[i]) > 0;
    if (pick.mode === "rocket")
      return CELLS.flatMap((_, i) =>
        enemy(i) &&
        CELLS.some(
          (_, c) =>
            game.owner[c] === my &&
            ["ibukota", "kota", "benteng"].includes(game.land[c]) &&
            dist(c, i) <= ROCKET.range,
        )
          ? [i]
          : [],
      );
    if (sel === null) return null;
    if (pick.mode === "strike")
      return CELLS.flatMap((_, i) =>
        enemy(i) && dist(sel, i) <= rangeOf(nation) ? [i] : [],
      );
    let all: number[] | null = null;
    pick.n.forEach((x, k) => {
      if (!x) return;
      const t = targets(map, game.owner, my, sel, k);
      all = all ? all.filter((i) => t.has(i)) : [...t.keys()];
    });
    return all as number[] | null;
  }, [pick, sel, game]);

  const issue = (order: { t: string; to?: number; [k: string]: unknown }) => {
    if (order.to !== undefined && friend(game.owner[order.to]))
      return setBetray(order);
    act(order);
    setPick(null);
  };
  const tap = (i: number) => {
    if (game.land[i] === "laut") {
      setSel(null);
      setPick(null);
      return;
    }
    if (pick && spots?.includes(i)) {
      if (pick.mode === "move")
        issue({ t: "move", from: sel, to: i, n: pick.n });
      else if (pick.mode === "strike")
        issue({ t: "strike", from: sel, to: i, n: pick.n });
      else issue({ t: "rocket", to: i });
      return;
    }
    setPick(null);
    setList(false);
    setSel(i === sel ? null : i);
    if (i !== sel) setN(idle(i));
  };
  // Setelah perintah tersimpan, sisa pasukannya yang jadi pilihan
  useEffect(() => {
    if (sel !== null) setN(idle(sel));
  }, [
    draft?.moves.length,
    draft?.strikes.length,
    sel !== null && game.units[sel].join(),
  ]);

  const focus: XY[] | null =
    pick && spots?.length
      ? [...spots, ...(sel === null ? [] : [sel])].map((i) => CELLS[i])
      : null;
  const who = (id: string) => nameIn(view, id);
  /** Tawaran pakta dan pesan baru giliran ini */
  const offered =
    game.offers.filter(([, to]) => to === you).length +
    game.whispers.filter((w) => w.to === you && w.round === game.round).length;

  const board = (
    <div className="fr-map">
      <Camera view={VIEW} spots={focus} stay={sel !== null} zoom={ZOOM}>
        {(u) => (
          <Board
            game={game}
            view={view}
            u={u}
            sel={sel}
            spots={spots}
            seatOf={seatOf}
            my={my}
            tap={tap}
          />
        )}
      </Camera>
      {pick && (
        <p className="fr-hint">
          {spots?.length
            ? pick.mode === "move"
              ? "Ketuk petak tujuan"
              : "Ketuk sasaran"
            : "Tidak ada petak yang bisa dicapai"}
          <button onClick={() => setPick(null)}>Batal</button>
        </p>
      )}
    </div>
  );

  const bar = (
    <div className="fr-bar">
      <div>
        <b>
          Giliran {game.round}
          <small>/{game.turns}</small>
        </b>
        <span>
          Babak {ACT_NAME[game.act]}
          {game.event === "badai"
            ? " · badai"
            : game.event === "embargo"
              ? " · embargo"
              : ""}
        </span>
      </div>
      {me && (
        <>
          <div className="res">
            <b>{me.industry - me.spent.industry}</b>
            <span>
              industri <em>+{me.income.industry}</em>
            </span>
          </div>
          <div className="res oil">
            <b>{me.oil - me.spent.oil}</b>
            <span>
              minyak <em>+{me.income.oil}</em>
            </span>
          </div>
        </>
      )}
      <Countdown game={game} />
    </div>
  );
  const players = (
    <ul className="fr-players" aria-label="Negara">
      {game.players.map((p, i) => {
        const s = view.seats[seatOf(i)],
          note = presence(s);
        return (
          <li
            key={p.id}
            data-seat={p.id}
            className={`p${seatOf(i)}${p.id === you ? " mine" : ""}`}
          >
            <button
              onClick={() => setTalk(p.id === you ? true : p.id)}
              aria-label={`${who(p.id)}, ${NATIONS[p.nation].name}, ${p.points} poin`}
            >
              <span className="who">{who(p.id)}</span>
              <b>{p.points}</b>
              <small>
                {note || `${NATIONS[p.nation].short} · ${p.regions}`}
                {friend(i) && " · sekutu"}
                {p.traitor && " · khianat"}
              </small>
              {!game.winner && !game.waiting.includes(p.id) && (
                <i className="done" aria-label="siap">
                  ✓
                </i>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );

  const orderList = draft && [
    ...draft.moves.map((m, i) => ({
      what: "move",
      i,
      text: `${m.n.flatMap((x, k) => (x ? [`${x} ${UNITS[k].short}`] : [])).join(", ")} : ${hexCode(m.from)} → ${hexCode(m.to)}`,
      at: m.to,
    })),
    ...draft.strikes.map((s, i) => ({
      what: "strike",
      i,
      text: `Bom ${hexCode(s.to)} dengan ${s.n} pesawat`,
      at: s.to,
    })),
    ...UNITS.flatMap((_, k) => {
      const at = draft.builds
        .map((b, i) => ({ ...b, i }))
        .filter((b) => b.kind === k);
      return at.length
        ? [
            {
              what: "build",
              i: at.at(-1)!.i,
              text: `Buat ${at.length} ${UNITS[k].name}`,
              at: at.at(-1)!.at,
            },
          ]
        : [];
    }),
    ...(draft.rocket === null
      ? []
      : [
          {
            what: "rocket",
            i: 0,
            text: `Roket ke ${hexCode(draft.rocket)}`,
            at: draft.rocket,
          },
        ]),
    ...(draft.rise === null
      ? []
      : [
          {
            what: "rise",
            i: 0,
            text: `Memberontak di ${hexCode(draft.rise)}`,
            at: draft.rise,
          },
        ]),
  ];

  let panel;
  if (!me) panel = <p className="muted">Menonton perang.</p>;
  else if (game.phase === "report")
    panel = <Report game={game} view={view} my={my} onShow={setSel} />;
  else if (sel !== null)
    panel = (
      <Region
        game={game}
        view={view}
        i={sel}
        my={my}
        orders={orders}
        idle={idle(sel)}
        n={n}
        setN={setN}
        setPick={setPick}
        issue={issue}
        close={() => setSel(null)}
      />
    );
  else
    panel = (
      <div className="fr-orders">
        <p className="lead">
          {ready
            ? `Perintahmu terkirim. Menunggu ${game.waiting.map(who).join(", ") || "yang lain"}.`
            : !game.players[my].regions
              ? "Negaramu jatuh. Ketuk wilayah tanpa penjaga untuk memberontak dari sana."
              : orderList!.length
                ? `${orderList!.length} perintah, belum dikirim.`
                : "Ketuk wilayahmu di peta untuk memberi perintah."}
        </p>
        {orderList!.length > 0 && (
          <ul>
            {(list ? orderList! : orderList!.slice(-3)).map((o) => (
              <li key={o.what + o.i}>
                <button onClick={() => setSel(o.at)}>{o.text}</button>
                {!ready && (
                  <button
                    className="x"
                    aria-label="Batalkan"
                    onClick={() => act({ t: "cancel", what: o.what, i: o.i })}
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {orderList!.length > 3 && (
          <button className="link" onClick={() => setList(!list)}>
            {list ? "Ringkas" : `Lihat semua ${orderList!.length}`}
          </button>
        )}
      </div>
    );

  const actions = (
    <div className="fr-actions">
      {!game.winner && (
        <button className="btn small" onClick={() => send("pause", true)}>
          Jeda
        </button>
      )}
      <button className="btn" onClick={() => setTalk(true)}>
        Diplomasi{offered > 0 && <em>{offered}</em>}
      </button>
      {orders && game.act === 3 && (
        <button
          className="btn"
          disabled={
            me!.industry - me!.spent.industry < ROCKET.cost ||
            draft!.rocket !== null
          }
          onClick={() => {
            setSel(null);
            setPick({ mode: "rocket" });
          }}
        >
          Roket ({ROCKET.cost})
        </button>
      )}
      {!game.winner &&
        me &&
        (game.phase === "report" ? (
          <button
            className="btn primary"
            disabled={ready}
            onClick={() => act({ t: "next" })}
          >
            {ready ? "Menunggu yang lain" : "Lanjut"}
          </button>
        ) : (
          <button
            className={`btn ${ready ? "" : "primary"}`}
            onClick={() => act({ t: ready ? "unready" : "ready" })}
          >
            {ready ? "Ubah perintah" : "Kirim perintah"}
          </button>
        ))}
    </div>
  );
  const top = (
    <TopBar view={view}>
      <button className="link" onClick={() => setGuide(true)}>
        Panduan
      </button>
    </TopBar>
  );
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      {portrait ? (
        <div className="fr">
          {top}
          {bar}
          {players}
          {board}
          <div className="fr-dock">
            <div className={`fr-panel${sel !== null ? " tall" : ""}`}>
              {panel}
            </div>
            {actions}
          </div>
        </div>
      ) : (
        <div className="fr">
          {board}
          <aside>
            {top}
            {bar}
            {players}
            <div className="fr-panel">{panel}</div>
            <ul className="fr-log" aria-hidden="true">
              {view.events
                .map((x) => sayLog(x.e, view))
                .filter(Boolean)
                .slice(-6)
                .map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
            </ul>
            {actions}
          </aside>
        </div>
      )}
      {betray && (
        <Confirm
          title="Khianati sekutumu?"
          text="Pakta langsung batal, dan beberapa giliran kamu dicap pengkhianat: industri berkurang dan tidak bisa membuat pakta."
          yes="Khianati"
          onClose={() => setBetray(null)}
          onYes={() => {
            act({ ...(betray as { t: string }), betray: true });
            setBetray(null);
            setPick(null);
          }}
        />
      )}
      {talk && (
        <Diplomacy
          view={view}
          game={game}
          my={my}
          start={typeof talk === "string" ? talk : null}
          onClose={() => setTalk(false)}
        />
      )}
      {guide && <FrontGuide onClose={() => setGuide(false)} />}
    </Frame>
  );
}

function Countdown({ game }: { game: FrontView }) {
  const [left, setLeft] = useState(game.remainingMs);
  useEffect(() => {
    const end = Date.now() + game.remainingMs;
    setLeft(game.remainingMs);
    const t = setInterval(() => setLeft(Math.max(0, end - Date.now())), 500);
    return () => clearInterval(t);
  }, [game.remainingMs]);
  if (game.winner) return null;
  const s = Math.ceil(left / 1000);
  return (
    <div className={`clock${s <= 30 ? " low" : ""}`}>
      <b>
        {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
      </b>
      <Timer game={game} />
    </div>
  );
}

function Board({
  game,
  view,
  u,
  sel,
  spots,
  seatOf,
  my,
  tap,
}: {
  game: FrontView;
  view: RoomView;
  u: number;
  sel: number | null;
  spots: number[] | null;
  seatOf: (p: number) => number;
  my: number;
  tap: (i: number) => void;
}) {
  const cut = new Set(game.cut),
    aim = new Set(spots ?? []),
    draft = game.me?.draft,
    small = u < 19;
  const arrows =
    game.phase === "orders" && draft
      ? [
          ...draft.moves.map((m) => ({ a: m.from, b: m.to, kind: "move" })),
          ...draft.strikes.map((s) => ({ a: s.from, b: s.to, kind: "strike" })),
        ]
      : [];
  const marks: FrontBattle[] = game.phase === "report" ? game.battles : [];
  return (
    <svg
      className="rp-board"
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      role="group"
      aria-label="Peta perang"
    >
      {CELLS.map((c, i) => {
        const t = game.land[i],
          o = game.owner[i],
          n = count(game.units[i]);
        return (
          <g
            key={i}
            className={`fr-cell ${t}${o >= 0 ? ` own p${seatOf(o)}` : ""}${o === my ? " mine" : ""}${cut.has(i) ? " cut" : ""}`}
            onClick={() => tap(i)}
            role="button"
            aria-label={`${hexCode(i)}, ${LAND_NAME[t]}${o >= 0 ? `, milik ${nameIn(view, game.players[o].id)}` : ""}${n ? `, ${n} pasukan` : ""}`}
          >
            <polygon className="ground" points={hex(c.x, c.y, 1.01)} />
            {t !== "dataran" && (
              <g
                transform={`translate(${c.x} ${c.y - (n ? 0.22 : 0)}) scale(${n ? 0.82 : 1})`}
              >
                {TERRAIN_ART[t]}
              </g>
            )}
          </g>
        );
      })}
      <g className="fr-front" pointerEvents="none">
        {CELLS.map((c, i) =>
          game.owner[i] < 0 ? null : (
            <polygon
              key={i}
              className={`p${seatOf(game.owner[i])}`}
              points={hex(c.x, c.y, 0.88)}
            />
          ),
        )}
      </g>
      {sel !== null && (
        <polygon
          className="fr-sel"
          points={hex(CELLS[sel].x, CELLS[sel].y, 0.94)}
          pointerEvents="none"
        />
      )}
      <g className="fr-aim" pointerEvents="none">
        {[...aim].map((i) => (
          <polygon key={i} points={hex(CELLS[i].x, CELLS[i].y, 0.82)} />
        ))}
      </g>
      <g pointerEvents="none">
        {CELLS.map((c, i) => {
          const units = game.units[i],
            n = count(units);
          if (!n) return null;
          const o = game.owner[i],
            y = c.y + (game.land[i] === "dataran" ? 0.05 : 0.46),
            kinds = [1, 2, 3].filter((k) => units[k]);
          return (
            <g
              key={i}
              className={`fr-army${o >= 0 ? ` p${seatOf(o)}` : ""}`}
              transform={`translate(${c.x} ${y})`}
            >
              <rect x={-0.5} y={-0.32} width={1} height={0.64} rx={0.16} />
              <text y={0.2} fontSize={0.56}>
                {n}
              </text>
              {!small &&
                kinds.map((k, j) => (
                  <g
                    key={k}
                    className="kind"
                    transform={`translate(${(j - kinds.length / 2) * 0.4} -0.74) scale(${0.4 / 24})`}
                  >
                    {UNIT_ART[k]}
                  </g>
                ))}
            </g>
          );
        })}
      </g>
      <g pointerEvents="none">
        {arrows.map(({ a, b, kind }, i) => {
          const p = CELLS[a],
            q = CELLS[b],
            d = Math.hypot(q.x - p.x, q.y - p.y),
            ux = (q.x - p.x) / d,
            uy = (q.y - p.y) / d,
            ex = q.x - ux * 0.55,
            ey = q.y - uy * 0.55;
          return (
            <g key={i} className={`fr-arrow ${kind}`}>
              <path d={`M${p.x + ux * 0.4} ${p.y + uy * 0.4}L${ex} ${ey}`} />
              <polygon
                points={`${ex + ux * 0.3},${ey + uy * 0.3} ${ex - uy * 0.22},${ey + ux * 0.22} ${ex + uy * 0.22},${ey - ux * 0.22}`}
              />
            </g>
          );
        })}
      </g>
      <g pointerEvents="none">
        {marks.map((m, i) => (
          <g
            key={i}
            className={`fr-boom ${m.kind}${m.took ? " took" : ""}`}
            transform={`translate(${CELLS[m.at].x + 0.48} ${CELLS[m.at].y - 0.5})`}
          >
            <path d="M0-.42l.12.22.25-.12-.04.27.3.05-.23.18.17.22-.28.02.02.3-.22-.17-.16.24-.07-.27-.28.08.12-.25-.27-.12.27-.1-.14-.25.28.04z" />
          </g>
        ))}
      </g>
      <g pointerEvents="none">
        {!game.land.includes("benteng") ? null : (
          <text
            className="fr-name"
            x={CELLS[CENTER].x}
            y={CELLS[CENTER].y - 0.72}
            fontSize={0.42}
          >
            Benteng Pusat
          </text>
        )}
      </g>
    </svg>
  );
}

function Region({
  game,
  view,
  i,
  my,
  orders,
  idle,
  n,
  setN,
  setPick,
  issue,
  close,
}: {
  game: FrontView;
  view: RoomView;
  i: number;
  my: number;
  orders: boolean;
  idle: Units;
  n: Units;
  setN: (n: Units) => void;
  setPick: (p: Pick) => void;
  issue: (o: { t: string; [k: string]: unknown }) => void;
  close: () => void;
}) {
  const t = game.land[i],
    o = game.owner[i],
    me = game.me!,
    mine = o === my,
    nation = game.players[my].nation;
  const factory = t === "ibukota" || t === "kota" || t === "benteng",
    cut = game.cut.includes(i),
    units = game.units[i];
  const landN = n.map((x, k) => (k === AIR ? 0 : x)) as Units;
  const give =
    t === "ibukota"
      ? "6 industri, 1 minyak"
      : factory
        ? "3 industri"
        : t === "minyak"
          ? "minyak"
          : "½ industri";
  const sea = ferries({ land: game.land }, i).length > 0;
  return (
    <div className="fr-region">
      <header>
        <div>
          <b>
            {LAND_NAME[t]} {t !== "benteng" && hexCode(i)}
          </b>
          <span>
            {o < 0 ? "Netral" : nameIn(view, game.players[o].id)} · {VP[t]} poin
            · {give}
            {t !== "dataran" && t !== "minyak" && " · mudah dipertahankan"}
            {sea && " · pantai"}
            {cut && " · terputus!"}
          </span>
        </div>
        <button className="x" aria-label="Tutup" onClick={close}>
          ✕
        </button>
      </header>
      <p className="army">
        {count(units) ? (
          units.map((x, k) =>
            x ? (
              <span key={k}>
                <UnitIcon k={k} />
                {x} {UNITS[k].name}
              </span>
            ) : null,
          )
        ) : (
          <span className="muted">Tidak ada pasukan</span>
        )}
      </p>
      {mine && orders && count(idle) > 0 && (
        <>
          <div className="fr-steps">
            {idle.map((max, k) =>
              max ? (
                <div key={k}>
                  <UnitIcon k={k} />
                  <button
                    aria-label={`Kurangi ${UNITS[k].name}`}
                    disabled={!n[k]}
                    onClick={() =>
                      setN(n.map((x, j) => (j === k ? x - 1 : x)) as Units)
                    }
                  >
                    −
                  </button>
                  <b>
                    {Math.min(n[k], max)}
                    <small>/{max}</small>
                  </b>
                  <button
                    aria-label={`Tambah ${UNITS[k].name}`}
                    disabled={n[k] >= max}
                    onClick={() =>
                      setN(n.map((x, j) => (j === k ? x + 1 : x)) as Units)
                    }
                  >
                    +
                  </button>
                </div>
              ) : null,
            )}
          </div>
          <div className="fr-go">
            <button
              className="btn primary"
              disabled={!count(landN)}
              onClick={() => setPick({ mode: "move", n: landN })}
            >
              Gerakkan {count(landN) || ""}
            </button>
            {n[AIR] > 0 && (
              <button
                className="btn"
                disabled={game.event === "badai" || me.oil - me.spent.oil < 1}
                onClick={() =>
                  setPick({
                    mode: "strike",
                    n: Math.min(n[AIR], me.oil - me.spent.oil),
                  })
                }
              >
                Bom
              </button>
            )}
            {n[AIR] > 0 && (
              <button
                className="btn"
                onClick={() => setPick({ mode: "move", n: [0, 0, 0, n[AIR]] })}
              >
                Pindah pesawat
              </button>
            )}
          </div>
        </>
      )}
      {mine &&
        orders &&
        factory &&
        (cut ? (
          <p className="muted">
            Terputus dari ibu kota, jadi tidak bisa membuat pasukan.
          </p>
        ) : (
          <div className="fr-build">
            {UNITS.map((u, k) => {
              const price = costOf(k, nation),
                made = me.draft.builds.filter(
                  (b) => b.at === i && b.kind === k,
                ).length;
              return (
                <button
                  key={k}
                  disabled={
                    game.act < u.act ||
                    price > me.industry - me.spent.industry ||
                    u.oil > me.oil - me.spent.oil
                  }
                  onClick={() => act({ t: "build", at: i, kind: k })}
                  aria-label={`Buat ${u.name}, ${price} industri`}
                >
                  <UnitIcon k={k} />
                  <b>
                    {u.short}
                    {made > 0 && ` +${made}`}
                  </b>
                  <small>
                    {game.act < u.act
                      ? `babak ${u.act}`
                      : `${price}${u.oil ? ` + ${u.oil} myk` : ""}`}
                  </small>
                </button>
              );
            })}
          </div>
        ))}
      {orders &&
        !game.players[my].regions &&
        t !== "ibukota" &&
        !count(units) && (
          <button
            className="btn primary"
            onClick={() => issue({ t: "rise", to: i })}
          >
            Memberontak di sini
          </button>
        )}
    </div>
  );
}

function Report({
  game,
  view,
  my,
  onShow,
}: {
  game: FrontView;
  view: RoomView;
  my: number;
  onShow: (i: number) => void;
}) {
  const side = (p: number) =>
    p < 0 ? "netral" : nameIn(view, game.players[p].id);
  const all = [...game.battles].sort(
    (a, b) =>
      Number(b.by === my || b.def === my) - Number(a.by === my || a.def === my),
  );
  const news = view.events
    .slice(-12)
    .map((x) => sayLog(x.e, view))
    .filter((s) =>
      /khianat|bersekutu|ibu kota|Benteng|roket|pakta|berontak/i.test(s),
    )
    .slice(-3);
  return (
    <div className="fr-report">
      <p className="lead">
        Hasil giliran {game.round}:{" "}
        {all.length ? `${all.length} pertempuran` : "tidak ada pertempuran"}
      </p>
      <ul>
        {news.map((s, i) => (
          <li key={`n${i}`} className="news">
            {s}
          </li>
        ))}
        {all.map((b, i) => (
          <li key={i} className={b.by === my || b.def === my ? "mine" : ""}>
            <button onClick={() => onShow(b.at)}>
              <b>{hexCode(b.at)}</b> {side(b.by)}{" "}
              {b.kind === "udara"
                ? "mengebom"
                : b.kind === "roket"
                  ? "menembak"
                  : "menyerang"}{" "}
              {side(b.def)}
              {b.kind === "darat" && (b.took ? ": direbut" : ": bertahan")}
              <small>
                korban {b.lost} : {b.killed}
              </small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Diplomacy({
  view,
  game,
  my,
  start,
  onClose,
}: {
  view: RoomView;
  game: FrontView;
  my: number;
  start: string | null;
  onClose: () => void;
}) {
  const [to, setTo] = useState(start),
    [text, setText] = useState("");
  const you = view.you,
    p = game.players.find((x) => x.id === to);
  const has = (xs: string[][], a: string, b: string) =>
    xs.some(([x, y]) => x === a && y === b);
  const allied = (a: string, b: string) =>
    game.pacts.some((x) => x.includes(a) && x.includes(b));
  return (
    <Modal label="Diplomasi" onClose={onClose} className="info fr-talk">
      <h2>Diplomasi</h2>
      <p className="muted">
        Poin untuk menang langsung: {game.goal}. Sekutu paling banyak 2.
      </p>
      <ul>
        {game.players.map((x, i) =>
          i === my ? (
            <li key={x.id} className="self">
              Kamu: <b>{NATIONS[x.nation].name}</b>. {NATIONS[x.nation].perk}
            </li>
          ) : (
            <li key={x.id}>
              <button
                className={`who p${view.seats.findIndex((s) => s.id === x.id)}`}
                aria-expanded={to === x.id}
                onClick={() => setTo(to === x.id ? null : x.id)}
              >
                <i />
                <span>
                  <b>{nameIn(view, x.id)}</b>
                  <small>
                    {NATIONS[x.nation].name} · {x.points} poin · {x.army}{" "}
                    pasukan
                  </small>
                </span>
                <em>
                  {allied(you, x.id)
                    ? "Sekutu"
                    : has(game.offers, x.id, you)
                      ? "Menawarkan pakta"
                      : has(game.offers, you, x.id)
                        ? "Ditawari"
                        : ""}
                </em>
              </button>
            </li>
          ),
        )}
      </ul>
      {p && (
        <section>
          <p className="muted">{NATIONS[p.nation].perk}</p>
          <div className="choices">
            {allied(you, p.id) ? (
              <button
                className="btn danger"
                disabled={has(game.leaving, you, p.id)}
                onClick={() => act({ t: "unpact", with: p.id })}
              >
                {has(game.leaving, you, p.id)
                  ? "Berakhir giliran depan"
                  : "Akhiri pakta"}
              </button>
            ) : has(game.offers, p.id, you) ? (
              <>
                <button
                  className="btn"
                  onClick={() => act({ t: "unpact", with: p.id })}
                >
                  Tolak
                </button>
                <button
                  className="btn primary"
                  onClick={() => act({ t: "pact", with: p.id })}
                >
                  Terima pakta
                </button>
              </>
            ) : (
              <button
                className="btn"
                disabled={has(game.offers, you, p.id)}
                onClick={() => act({ t: "pact", with: p.id })}
              >
                {has(game.offers, you, p.id)
                  ? "Menunggu jawaban"
                  : "Tawarkan pakta"}
              </button>
            )}
          </div>
          <ul className="msgs" aria-live="polite">
            {game.whispers
              .filter((w) => w.from === p.id || w.to === p.id)
              .slice(-8)
              .map((w, i) => (
                <li key={i} className={w.from === you ? "out" : ""}>
                  {w.text}
                </li>
              ))}
          </ul>
          {view.seats.find((s) => s.id === p.id)?.bot ? (
            <p className="muted">Bot tidak membalas pesan.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (text.trim()) {
                  act({ t: "say", with: p.id, text });
                  setText("");
                }
              }}
            >
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={160}
                placeholder="Pesan rahasia"
                aria-label="Pesan rahasia"
              />
              <button className="btn" disabled={!text.trim()}>
                Kirim
              </button>
            </form>
          )}
        </section>
      )}
      <button className="btn" onClick={onClose}>
        Tutup
      </button>
    </Modal>
  );
}
