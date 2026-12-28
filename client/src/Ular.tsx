import { useEffect, useMemo, useState } from "react";
import type {
  GameEvent,
  IsengId,
  RoomView,
  UlarView,
} from "../../server/src/protocol";
import { END } from "../../server/src/ular";
import { Die } from "./Die";
import { act } from "./net";
import {
  Frame,
  lastLine,
  presence,
  schedule,
  Timer,
  TopBar,
  useQueue,
  useViewport,
  wait,
} from "./parts";
import { RollButton } from "./RollButton";
import { play as sound } from "./sound";
import { Pawn, Traps, UlarBoard } from "./ularart";
import { wornBy } from "./worn";
import { IsengHand, IsengPic } from "./ularkartu";
import { DROP, ISENG, trapSpots } from "../../server/src/ular-kartu";
import { along, mid, type XY } from "./ularpath";
import "./ular.css";

const BOX = "-.32 -.32 10.64 11.88";

export function Ular({ view, game }: { view: RoomView; game: UlarView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const real = () =>
    Object.fromEntries(
      game.players.map((p) => [p.id, { n: p.pos, xy: mid(p.pos) }]),
    );
  const [pos, setPos] = useState<Record<string, { n: number; xy: XY }>>(real);
  const [rolling, setRolling] = useState(false);
  const [die, setDie] = useState(game.die);
  const iseng = game.iseng;
  const [traps, setTraps] = useState(iseng?.traps ?? []);
  const [placing, setPlacing] = useState(false);
  /** Kartu yang baru dimainkan, tampil sebentar di tengah papan */
  const [shown, setShown] = useState<{
    card: IsengId;
    p: string;
    q: string;
  } | null>(null);
  const put = (p: string, n: number, xy = mid(n)) =>
    setPos((x) => ({ ...x, [p]: { n, xy } }));
  const busy = useQueue(
    view,
    async (e: GameEvent) => {
      if (e.t === "die") {
        setRolling(true);
        await wait(330);
        setDie(e.n);
        setRolling(false);
        await wait(150);
      } else if (e.t === "hop") {
        const beat = schedule();
        for (let k = 1, at = e.from, way = 1; k <= e.die; k++) {
          if (at === END) way = -1;
          at += way;
          put(e.p, at);
          sound("step");
          await beat(160);
        }
      } else if (e.t === "slide") {
        const beat = schedule();
        await beat(150);
        for (let i = 1; i <= 24; i++) {
          put(e.p, -1, along(e, i / 24));
          await beat(28);
        }
        put(e.p, e.to);
        setTraps((x) => x.filter((n) => n !== e.from));
      } else if (e.t === "iseng") {
        setShown({ card: e.card, p: e.p, q: e.q });
        await wait(e.p === view.you ? 900 : 1400);
        setShown(null);
        if (e.card === "pasang") setTraps((x) => [...x, e.n]);
      } else if (e.t === "geser") {
        const beat = schedule(),
          [ax, ay] = mid(e.from),
          [bx, by] = mid(e.to);
        for (let i = 1; i <= 18; i++) {
          const u = i / 18,
            k = u * u * (3 - 2 * u);
          put(e.p, -1, [
            ax + (bx - ax) * k,
            ay + (by - ay) * k - Math.sin(u * Math.PI) * 0.6,
          ]);
          await beat(28);
        }
        put(e.p, e.to);
      }
    },
    () => {
      setPos(real());
      setTraps(iseng?.traps ?? []);
      setDie(game.die);
    },
  );

  const color = (id: string) => game.players.findIndex((p) => p.id === id);
  const mine = game.turn === view.you && !game.winner;
  const nameOf = (id: string) =>
    id === view.you
      ? "Kamu"
      : (view.seats.find((s) => s.id === id)?.name ?? "");
  const canPlay = !!iseng?.canPlay && !busy,
    picking = placing && canPlay && iseng.hand.includes("pasang");
  const status = game.winner
    ? "Permainan selesai"
    : !game.turn
      ? "Sampai!"
      : mine
        ? busy
          ? "Giliran kamu"
          : picking
            ? "Pilih petak"
            : iseng?.dobel
              ? "Lemparan ini dobel"
              : canPlay && iseng.hand.length
                ? "Main kartu atau lempar dadu"
                : "Lempar dadu"
        : `Giliran ${nameOf(game.turn)}`;
  const ups = game.jumps.filter((j) => j.to > j.from),
    downs = game.jumps.filter((j) => j.to < j.from);

  // Papannya tetap selama satu ronde, jadi digambar sekali di lapisan sendiri
  const art = useMemo(
    () => <UlarBoard jumps={game.jumps} gifts={iseng?.gifts} />,
    [JSON.stringify(game.jumps), iseng?.gifts.join()],
  );

  const place = (n: number) => {
    act({ t: "iseng", card: "pasang", n });
    setPlacing(false);
  };
  useEffect(() => {
    if (!mine) setPlacing(false);
  }, [mine]);

  /** Letak tiap pion; yang satu petak digeser supaya semuanya kelihatan */
  const spots = game.players.map((p, i) => {
    const at = pos[p.id] ?? { n: p.pos, xy: mid(p.pos) };
    const same =
      at.n < 0
        ? [p]
        : game.players.filter((q) => (pos[q.id]?.n ?? q.pos) === at.n);
    const k = same.indexOf(p),
      many = same.length > 1,
      start = at.n === 0;
    const dx = start
        ? k * 0.8
        : many
          ? ((k % 3) - (Math.min(same.length, 3) - 1) / 2) * 0.32
          : 0,
      dy = start ? 0.56 : same.length < 4 ? 0.38 : k < 3 ? 0.14 : 0.44;
    return {
      p,
      i,
      at,
      small: many && !start,
      x: at.xy[0] + dx,
      y: at.xy[1] + dy,
    };
  });
  const free = picking
    ? trapSpots(
        game.jumps,
        iseng.traps,
        iseng.gifts,
        game.players.map((p) => p.pos),
      )
    : [];
  const about = `Papan ular tangga. Tangga: ${ups.map((j) => `${j.from} ke ${j.to}`).join(", ")}. Ular: ${downs.map((j) => `${j.from} ke ${j.to}`).join(", ")}.`;

  const board = (
    <div className="u-board" role="img" aria-label={about}>
      <svg viewBox={BOX} aria-hidden="true">
        {art}
      </svg>
      <svg viewBox={BOX} aria-hidden="true">
        {iseng && <Traps at={traps} down={DROP} />}
        {[...spots]
          .sort((a, b) => a.y - b.y)
          .map(({ p, i, at, small, x, y }) => (
            <g
              key={p.id}
              className={`u-pawn p${i}${at.n < 0 ? " sliding" : ""}`}
              style={{
                transform: `translate(${x}px, ${y}px) scale(${small ? 0.8 : 1})`,
              }}
            >
              <g key={at.n} className={at.n > 0 ? "u-hop" : ""}>
                <Pawn
                  skin={wornBy(view, p.id, "pion")}
                  letter={(
                    view.seats.find((q) => q.id === p.id)?.name[0] ?? "?"
                  ).toUpperCase()}
                  lit={p.id === game.turn && !busy}
                  kebal={iseng?.players[i].kebal}
                  tidur={iseng?.players[i].tidur}
                />
              </g>
            </g>
          ))}
      </svg>
      {picking && (
        <svg viewBox={BOX} className="u-pick">
          {free.map((n) => {
            const [x, y] = mid(n);
            return (
              <rect
                key={n}
                x={x - 0.46}
                y={y - 0.46}
                width=".92"
                height=".92"
                rx=".12"
                role="button"
                tabIndex={0}
                aria-label={`Petak ${n}`}
                onClick={() => place(n)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") place(n);
                }}
              />
            );
          })}
        </svg>
      )}
      {shown && (
        <div className="u-shown" aria-hidden="true">
          <IsengPic id={shown.card} />
          <b>{ISENG[shown.card].name}</b>
          <span>
            {nameOf(shown.p)}
            {shown.q &&
              ` ke ${shown.q === view.you ? "kamu" : nameOf(shown.q)}`}
          </span>
        </div>
      )}
    </div>
  );
  const extras = (id: string) => {
    const x = iseng?.players.find((q) => q.id === id);
    return x
      ? [`${x.cards} kartu`, x.kebal && "kebal", x.tidur && "tidur"]
      : [];
  };
  const players = (
    <ul className={`jr-players${game.players.length > 4 ? " many" : ""}`}>
      {game.players.map((p) => {
        const active = game.turn === p.id && !game.winner;
        return (
          <li key={p.id} data-seat={p.id} className={active ? "active" : ""}>
            <i className={`dot p${color(p.id)}`} />
            <span className="who">{nameOf(p.id)}</span>
            <b>{Math.max(0, pos[p.id]?.n ?? p.pos)}</b>
            <small>
              {[
                ...extras(p.id),
                presence(view.seats.find((x) => x.id === p.id)),
              ]
                .filter(Boolean)
                .join(", ")}
            </small>
            {active && <Timer game={game} />}
          </li>
        );
      })}
    </ul>
  );
  const middle = (
    <div className="middle">
      <div className="dice">
        <Die n={die ?? 1} rolling={rolling} />
      </div>
      <div className="say" aria-live="polite">
        <strong>{status}</strong>
        <span>
          {busy
            ? ""
            : lastLine(view) === "Ronde dimulai"
              ? `${ups.length} tangga dan ${downs.length} ular di papan ini`
              : lastLine(view)}
        </span>
      </div>
    </div>
  );
  const button = (
    <div className="jr-actions one">
      <RollButton
        ready={game.canRoll && !busy}
        hold={picking}
        turn={view.events.at(-1)?.n ?? 0}
      >
        {mine || !game.turn || game.winner
          ? "Lempar dadu"
          : `Tunggu ${nameOf(game.turn)}`}
      </RollButton>
    </div>
  );
  const cards = iseng && (
    <IsengHand
      view={view}
      game={game}
      busy={busy}
      placing={picking}
      onPlace={setPlacing}
    />
  );
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80} room="blue">
      <div className={`juragan ludo ular${iseng ? " iseng" : ""}`}>
        {portrait ? (
          <>
            <TopBar view={view} />
            {players}
            <div className="ludo-fit">{board}</div>
            {middle}
            {cards}
            {button}
          </>
        ) : (
          <>
            <div className="ludo-fit">{board}</div>
            <aside className="jr-panel">
              <TopBar view={view} />
              {players}
              {middle}
              {cards}
              {button}
            </aside>
          </>
        )}
      </div>
    </Frame>
  );
}
