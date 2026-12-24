import { useEffect, useMemo, useState } from "react";
import type { GameEvent, RoomView, UlarView } from "../../server/src/protocol";
import { END } from "../../server/src/ular";
import { Die } from "./Die";
import { act } from "./net";
import { calm, Frame, lastLine, presence, schedule, Timer, TopBar, useQueue, useViewport, wait } from "./parts";
import { play as sound } from "./sound";
import type { UlarStage } from "./ular3d";
import { along, height, mid, type Jump, type XY } from "./ularpath";
import { useStage } from "./useStage";

function Ladder({ j }: { j: Jump }) {
  const [ax, ay] = mid(j.from), [bx, by] = mid(j.to), len = Math.hypot(bx - ax, by - ay);
  const n = Math.max(2, Math.round(len / 0.42));
  return (
    <g className="u-ladder" transform={`translate(${ax} ${ay}) rotate(${(Math.atan2(by - ay, bx - ax) * 180) / Math.PI})`}>
      <path className="shade" d={`M0-.2H${len}M0 .2H${len}`} />
      <path d={`M0-.2H${len}M0 .2H${len}`} />
      <path className="rung" d={Array.from({ length: n }, (_, i) => `M${((i + 0.5) * len) / n}-.2v.4`).join("")} />
    </g>
  );
}
function Snake({ j, tone }: { j: Jump; tone: number }) {
  const pts = Array.from({ length: 41 }, (_, i) => along(j, i / 40));
  const d = `M${pts.map((p) => p.map((v) => v.toFixed(3)).join(" ")).join("L")}`;
  const [hx, hy] = pts[0], [nx, ny] = pts[3];
  return (
    <g className={`u-snake t${tone % 4}`}>
      <path className="edge" d={d} /><path className="skin" d={d} /><path className="belly" d={d} />
      <g transform={`translate(${hx} ${hy}) rotate(${(Math.atan2(hy - ny, hx - nx) * 180) / Math.PI})`}>
        <path className="tongue" d="M.2 0H.42l.1-.08M.42 0l.1.08" />
        <ellipse className="head" rx=".28" ry=".22" />
        <circle className="eye" cx=".08" cy="-.11" r=".07" /><circle className="eye" cx=".08" cy=".11" r=".07" /><circle cx=".11" cy="-.11" r=".035" /><circle cx=".11" cy=".11" r=".035" />
      </g>
    </g>
  );
}

export function Ular({ view, game }: { view: RoomView; game: UlarView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const real = () => Object.fromEntries(game.players.map((p) => [p.id, { n: p.pos, xy: mid(p.pos) }]));
  const [pos, setPos] = useState<Record<string, { n: number; xy: XY; lift?: number }>>(real);
  const [rolling, setRolling] = useState(false);
  const [die, setDie] = useState(game.die);
  const put = (p: string, n: number, xy = mid(n), lift?: number) => setPos((x) => ({ ...x, [p]: { n, xy, lift } }));
  const busy = useQueue(view, async (e: GameEvent) => {
    if (e.t === "die") { setRolling(true); await wait(330); setDie(e.n); setRolling(false); await wait(150); }
    else if (e.t === "hop") {
      const beat = schedule();
      for (let k = 1, at = e.from, way = 1; k <= e.die; k++) { if (at === END) way = -1; at += way; put(e.p, at); sound("step"); await beat(160); }
    } else if (e.t === "slide") {
      const beat = schedule();
      await beat(150);
      for (let i = 1; i <= 24; i++) { put(e.p, -1, along(e, i / 24), height(e, i / 24)); await beat(28); }
      put(e.p, e.to);
    }
  }, () => { setPos(real()); setDie(game.die); });

  const color = (id: string) => game.players.findIndex((p) => p.id === id);
  const mine = game.turn === view.you && !game.winner;
  const nameOf = (id: string) => (id === view.you ? "Kamu" : view.seats.find((s) => s.id === id)?.name ?? "");
  const status = game.winner ? "Permainan selesai" : !game.turn ? "Sampai!" : mine ? (busy ? "Giliran kamu" : "Lempar dadu") : `Giliran ${nameOf(game.turn)}`;
  const ups = game.jumps.filter((j) => j.to > j.from), downs = game.jumps.filter((j) => j.to < j.from);

  // Papannya tetap selama satu ronde, jadi tidak perlu digambar ulang tiap pion bergerak
  const art = useMemo(() => (
    <>
      <rect x="-.150" y="-.150" width="10.300" height="10.300" rx=".3" className="wood" />
      {Array.from({ length: 100 }, (_, i) => {
        const [x, y] = mid(i + 1), j = game.jumps.find((q) => q.from === i + 1);
        return (
          <g key={i}>
            <rect x={x - 0.5} y={y - 0.5} width="1" height="1" className={`u-cell${j ? (j.to > j.from ? " up" : " down") : (Math.floor(x) + Math.floor(y)) % 2 ? " alt" : ""}${i === 99 ? " end" : ""}`} />
          </g>
        );
      })}
      <rect x="-.150" y="10.250" width="10.300" height=".7" rx=".2" className="u-start" />
      {ups.map((j) => <Ladder key={j.from} j={j} />)}
      {downs.map((j, i) => <Snake key={j.from} j={j} tone={i} />)}
      {Array.from({ length: 100 }, (_, i) => { const [x, y] = mid(i + 1); return <text key={i} x={x - 0.45} y={y - 0.25} className={i === 99 ? "end" : ""}>{i + 1}</text>; })}
    </>
  ), [JSON.stringify(game.jumps)]);

  /** Letak tiap pion; yang satu petak digeser supaya semuanya kelihatan */
  const spots = game.players.map((p, i) => {
    const at = pos[p.id] ?? { n: p.pos, xy: mid(p.pos) };
    const same = at.n < 0 ? [p] : game.players.filter((q) => (pos[q.id]?.n ?? q.pos) === at.n);
    const k = same.indexOf(p), many = same.length > 1, start = at.n === 0;
    const dx = start ? k * 0.75 : many ? ((k % 3) - (Math.min(same.length, 3) - 1) / 2) * 0.3 : 0, dy = start || same.length < 4 ? 0 : (Math.floor(k / 3) - 0.5) * 0.36;
    return { p, i, at, small: many && !start, x: at.xy[0] + dx, y: at.xy[1] + dy };
  });
  const { canvas, stage, on, flat } = useStage<UlarStage>(() => Promise.all([import("./ular3d"), document.fonts?.load("800 20px 'Bricolage Grotesque Variable'")]).then(([m]) => (el, giveUp) => m.ular3d(el, game.jumps, calm(), giveUp)), JSON.stringify(game.jumps));
  const scene = { die: die ?? 1, rolling, pawns: spots.map((s) => ({ key: s.p.id, color: s.i, x: s.x, y: s.at.n === 0 ? 10.85 : s.y + 0.1, small: s.small, lit: s.p.id === game.turn && !busy, letter: (view.seats.find((q) => q.id === s.p.id)?.name[0] ?? "?").toUpperCase(), lift: s.at.lift })) };
  useEffect(() => stage.current?.draw(scene), [JSON.stringify(scene), on]);
  const about = `Papan ular tangga. Tangga: ${ups.map((j) => `${j.from} ke ${j.to}`).join(", ")}. Ular: ${downs.map((j) => `${j.from} ke ${j.to}`).join(", ")}.`;

  const board = !flat ? <canvas ref={canvas} role="img" aria-label={about} /> : (
    <svg className="ludo-board ular-board" viewBox="-.200 -.200 10.400 11.200" role="img" aria-label={about}>
      {art}
      {spots.map(({ p, i, at, small, x, y }) => (
          <g key={p.id} className={`lp ular-pawn p${i}${at.n < 0 ? " sliding" : ""}`} style={{ transform: `translate(${x}px, ${y}px)` }}>
            {p.id === game.turn && !busy && <circle r=".42" className="hit" />}
            <circle r={small ? 0.2 : 0.29} className="body" /><circle r={small ? 0.08 : 0.12} className="dot-in" />
          </g>
      ))}
    </svg>
  );
  const players = (
    <ul className={`jr-players${game.players.length > 4 ? " many" : ""}`}>
      {game.players.map((p) => {
        const active = game.turn === p.id && !game.winner;
        return (
          <li key={p.id} data-seat={p.id} className={active ? "active" : ""}>
            <i className={`dot p${color(p.id)}`} /><span className="who">{nameOf(p.id)}</span><b>{Math.max(0, pos[p.id]?.n ?? p.pos)}</b>
            <small>{presence(view.seats.find((x) => x.id === p.id))}</small>{active && <Timer game={game} />}
          </li>
        );
      })}
    </ul>
  );
  const middle = (
    <div className="middle">
      {flat && <div className="dice"><Die n={die ?? 1} rolling={rolling} /></div>}
      <div className="say" aria-live="polite"><strong>{status}</strong><span>{busy ? "" : lastLine(view) === "Ronde dimulai" ? `${ups.length} tangga dan ${downs.length} ular di papan ini` : lastLine(view)}</span></div>
    </div>
  );
  const button = <div className="jr-actions one"><button className="btn primary" disabled={!game.canRoll || busy} onClick={() => act({ t: "roll" })}>{mine || !game.turn || game.winner ? "Lempar dadu" : `Tunggu ${nameOf(game.turn)}`}</button></div>;
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80} room="blue">
      <div className={`juragan ludo ular${flat ? "" : " solid"}`}>
        {portrait ? <><TopBar view={view} />{players}<div className="ludo-fit">{board}</div>{middle}{button}</>
          : <><div className="ludo-fit">{board}</div><aside className="jr-panel"><TopBar view={view} />{players}{middle}{button}</aside></>}
      </div>
    </Frame>
  );
}
