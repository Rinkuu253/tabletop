import { useState } from "react";
import type { GameEvent, LudoView, RoomView } from "../../server/src/protocol";
import { Die } from "./Die";
import { act } from "./net";
import { Frame, lastLine, Timer, TopBar, useQueue, useViewport, wait } from "./parts";

const HOME = 56, SAFE = [0, 8, 13, 21, 26, 34, 39, 47];
type XY = [number, number];
const line = (n: number, f: (k: number) => XY) => Array.from({ length: n }, (_, k) => f(k));
/** 52 petak jalur umum di papan 15x15; petak 0 = tempat keluar warna 0 */
const TRACK: XY[] = [
  ...line(5, (k) => [1 + k, 6]), ...line(6, (k) => [6, 5 - k]), [7, 0], ...line(6, (k) => [8, k]), ...line(6, (k) => [9 + k, 6]), [14, 7],
  ...line(6, (k) => [14 - k, 8]), ...line(6, (k) => [8, 9 + k]), [7, 14], ...line(6, (k) => [6, 14 - k]), ...line(6, (k) => [5 - k, 8]), [0, 7], [0, 6],
];
const rot = ([x, y]: XY, times: number): XY => (times ? rot([14 - y, x], times - 1) : [x, y]);
/** Letak pion warna 0; warna lain tinggal diputar */
const BASE: XY[] = [[1.500, 1.500], [3.500, 1.500], [1.500, 3.500], [3.500, 3.500]];
function place(color: number, pos: number, pawn: number, turn: number): XY {
  const own = (p: XY) => rot(p, (color + turn) % 4);
  if (pos === -1) return own(BASE[pawn]);
  if (pos === HOME) return own([6.100, 6.400 + pawn * 0.400]);
  if (pos > 50) return own([pos - 50, 7]);
  return rot(TRACK[(color * 13 + pos) % 52], turn);
}

export function Ludo({ view, game }: { view: RoomView; game: LudoView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const real = () => Object.fromEntries(game.players.map((p) => [p.id, [...p.pawns]]));
  const [pos, setPos] = useState<Record<string, number[]>>(real);
  const [rolling, setRolling] = useState(false);
  const [die, setDie] = useState(game.die);
  const put = (p: string, k: number, at: number) => setPos((x) => ({ ...x, [p]: x[p].map((v, i) => (i === k ? at : v)) }));
  const busy = useQueue(view, async (e: GameEvent) => {
    if (e.t === "die") { setRolling(true); await wait(330); setDie(e.n); setRolling(false); await wait(120); }
    else if (e.t === "pawn") {
      if (e.to === -1 || e.from === -1) { put(e.p, e.pawn, e.to); await wait(220); }
      else for (let at = e.from + 1; at <= e.to; at++) { put(e.p, e.pawn, at); await wait(105); }
    }
  }, () => { setPos(real()); setDie(game.die); });

  // Warnamu selalu di pojok kiri bawah
  const mineColor = game.players.find((p) => p.id === view.you)?.color ?? 3;
  const turn = (7 - mineColor) % 4;
  const mine = game.turn === view.you && !game.winner;
  const nameOf = (id: string) => (id === view.you ? "Kamu" : view.seats.find((s) => s.id === id)?.name ?? "");
  const movable = busy ? [] : game.movable;
  const status = game.winner ? "Permainan selesai" : mine ? (busy ? "Giliran kamu" : game.canRoll ? "Lempar dadu" : "Pilih pion") : `Giliran ${nameOf(game.turn)}`;

  const pawns = game.players.flatMap((p) => p.pawns.map((_, k) => ({ p, k, xy: place(p.color, pos[p.id]?.[k] ?? -1, k, turn) })));
  const board = (
    <svg className="ludo-board" viewBox="-.150 -.150 15.300 15.300" role="group" aria-label="Papan ludo">
      <rect x="-.150" y="-.150" width="15.300" height="15.300" rx=".6" className="wood" />
      <rect width="15" height="15" rx=".45" className="felt" />
      {[0, 1, 2, 3].map((c) => {
        const [x, y] = rot([2.500, 2.500], (c + turn) % 4);
        const used = game.players.some((p) => p.color === c);
        return (
          <g key={c} className={`p${c}${used ? "" : " idle"}`}>
            <rect x={x - 2.350} y={y - 2.350} width="5.700" height="5.700" rx=".5" className="yard" />
            <rect x={x - 1.600} y={y - 1.600} width="4.200" height="4.200" rx=".4" className="felt" />
            {BASE.map((b, i) => { const [bx, by] = rot(b, (c + turn) % 4); return <circle key={i} cx={bx + 0.5} cy={by + 0.5} r=".62" className="nest" />; })}
          </g>
        );
      })}
      {TRACK.map((t, i) => {
        const [x, y] = rot(t, turn), start = i % 13 === 0;
        return (
          <g key={i} className={start ? `p${i / 13}` : ""}>
            <rect x={x + 0.030} y={y + 0.030} width=".94" height=".94" rx=".1" className={`cell${start ? " tint" : ""}`} />
            {SAFE.includes(i) && !start && <path transform={`translate(${x + 0.5} ${y + 0.5}) scale(.34)`} d="M0-1l.3.68.74.07-.56.49.17.73L0 .58l-.65.39.17-.73-.56-.49.74-.07z" className="star" />}
          </g>
        );
      })}
      {[0, 1, 2, 3].map((c) => line(5, (k) => rot([1 + k, 7], (c + turn) % 4)).map(([x, y], k) => <rect key={`${c}${k}`} x={x + 0.030} y={y + 0.030} width=".94" height=".94" rx=".1" className={`cell tint p${c}`} />))}
      {[0, 1, 2, 3].map((c) => <path key={c} className={`p${c} goal`} transform={`rotate(${(c + turn) * 90} 7.500 7.500)`} d="M6 6L7.500 7.500 6 9z" />)}
      {pawns.map(({ p, k, xy: [x, y] }) => {
        const same = pawns.filter((q) => q.xy[0] === x && q.xy[1] === y);
        const n = same.findIndex((q) => q.p === p && q.k === k), many = same.length > 1;
        const dx = many ? ((n % 2) - 0.5) * 0.420 : 0, dy = many ? (Math.floor(n / 2) - (same.length > 2 ? 0.5 : 0)) * 0.420 : 0;
        const can = p.id === view.you && movable.includes(k);
        const go = () => act({ t: "move", pawn: k });
        return (
          <g key={`${p.id}${k}`} className={`lp p${p.color}${can ? " can" : ""}`} style={{ transform: `translate(${x + 0.5 + dx}px, ${y + 0.5 + dy}px)` }}
            {...(can ? { role: "button", tabIndex: 0, "aria-label": `Pion ${k + 1}`, onClick: go, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") go(); } } : {})}>
            {can && <circle r=".85" className="hit" />}
            <circle r={many ? 0.270 : 0.360} className="body" /><circle r={many ? 0.110 : 0.150} className="dot-in" />
          </g>
        );
      })}
    </svg>
  );
  const players = (
    <ul className="jr-players">
      {game.players.map((p) => {
        const s = view.seats.find((x) => x.id === p.id), active = game.turn === p.id && !game.winner;
        return (
          <li key={p.id} className={active ? "active" : ""}>
            <i className={`dot p${p.color}`} /><span className="who">{nameOf(p.id)}</span><b>{p.pawns.filter((x) => x === HOME).length}/{p.pawns.length}</b>
            <small>{s && !s.online ? "terputus" : ""}</small>{active && <Timer game={game} />}
          </li>
        );
      })}
    </ul>
  );
  const middle = (
    <div className="middle">
      <div className="dice"><Die n={die ?? 1} rolling={rolling} /></div>
      <div className="say" aria-live="polite"><strong>{status}</strong><span>{busy ? "" : lastLine(view)}</span></div>
    </div>
  );
  const button = <div className="jr-actions one"><button className="btn primary" disabled={!game.canRoll || busy} onClick={() => act({ t: "roll" })}>{mine || game.winner ? "Lempar dadu" : `Tunggu ${nameOf(game.turn)}`}</button></div>;
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="juragan ludo">
        {portrait ? <><TopBar view={view} />{players}<div className="ludo-fit">{board}</div>{middle}{button}</>
          : <><div className="ludo-fit">{board}</div><aside className="jr-panel"><TopBar view={view} />{players}{middle}{button}</aside></>}
      </div>
    </Frame>
  );
}
