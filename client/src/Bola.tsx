import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { BALL, BALL_AT, DISC, GOAL, L, MAX_SPEED, MIN_SPEED, NET, simulate, TEAM, W, type Spots } from "../../server/src/pitch";
import type { BolaView, GameEvent, RoomView } from "../../server/src/protocol";
import { act, oops } from "./net";
import { away, Frame, lastLine, Timer, TopBar, useQueue, useViewport } from "./parts";

/** Tarikan sejauh ini = tenaga penuh */
const PULL = 42;
interface Aim { disc: number; x: number; y: number }

/** Garis lurus sampai benda pertama yang disentuh pion */
function reach(spots: Spots, who: number, dx: number, dy: number) {
  let x = spots[who * 2], y = spots[who * 2 + 1];
  for (let t = 0; t < 220; t++) {
    x += dx; y += dy;
    if (x < DISC || x > L - DISC || y < DISC || y > W - DISC) break;
    let hit = false;
    for (let i = 0; i <= BALL_AT && !hit; i++) hit = i !== who && Math.hypot(spots[i * 2] - x, spots[i * 2 + 1] - y) < DISC + (i === BALL_AT ? BALL : DISC);
    if (hit) break;
  }
  return [x, y];
}

export function Bola({ view, game }: { view: RoomView; game: BolaView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const [spots, setSpots] = useState<Spots>(game.spots);
  const [aim, setAim] = useState<Aim | null>(null);
  const field = useRef<SVGGElement>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const busy = useQueue(view, (e: GameEvent) => {
    if (e.t !== "kick") return;
    const { frames } = simulate(e.from, e.disc, e.vx, e.vy);
    return new Promise<void>((done) => {
      const t0 = performance.now();
      const tick = () => {
        const f = Math.floor(((performance.now() - t0) * 60) / 1000);
        if (!alive.current) return done();
        setSpots(frames[Math.min(f, frames.length - 1)]);
        if (f >= frames.length || document.hidden) done(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, () => setSpots(game.spots));
  // Kembali ke titik tengah setelah gol datang tanpa animasi
  useEffect(() => { if (!busy) setSpots(game.spots); }, [busy, game.spots.join()]);

  const mine = game.turn === view.you && !busy;
  useEffect(() => { if (!mine) setAim(null); }, [mine]);
  const own = game.side * TEAM;
  const seat = (p: number) => view.seats.find((s) => s.id === game.ids[p]);

  const at = (e: PointerEvent): [number, number] => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(field.current!.getScreenCTM()!.inverse());
    return [p.x, p.y];
  };
  const down = (e: PointerEvent) => {
    if (busy || game.winner) return;
    const [x, y] = at(e);
    // Cukup menyentuh dekat pionnya; yang paling dekat yang dipilih
    const near = Array.from({ length: TEAM }, (_, k) => ({ k, d: Math.hypot(spots[(own + k) * 2] - x, spots[(own + k) * 2 + 1] - y) })).sort((a, b) => a.d - b.d)[0];
    if (near.d > DISC * 1.9) return;
    if (!mine) return oops("Belum giliran kamu");
    e.currentTarget.setPointerCapture(e.pointerId);
    setAim({ disc: near.k, x: 0, y: 0 });
  };
  const move = (e: PointerEvent) => {
    if (!aim || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const [x, y] = at(e);
    setAim({ ...aim, x: spots[(own + aim.disc) * 2] - x, y: spots[(own + aim.disc) * 2 + 1] - y });
  };
  const pull = aim ? Math.min(PULL, Math.hypot(aim.x, aim.y)) : 0;
  const speed = (pull / PULL) * MAX_SPEED;
  const ready = speed >= MIN_SPEED;
  const kick = () => {
    if (aim && ready) { const s = Math.hypot(aim.x, aim.y); act({ t: "kick", disc: aim.disc, vx: (aim.x / s) * speed, vy: (aim.y / s) * speed }); }
    setAim(null);
  };
  const keys = (e: KeyboardEvent, k: number) => {
    if (!mine) return;
    if (e.key === "Escape") return setAim(null);
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (aim?.disc === k) kick(); else setAim({ disc: k, x: game.side ? -PULL * 0.6 : PULL * 0.6, y: 0 }); return; }
    const turn = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0, more = { ArrowUp: 1, ArrowDown: -1 }[e.key] ?? 0;
    if (aim?.disc !== k || (!turn && !more)) return;
    e.preventDefault();
    const a = Math.atan2(aim.y, aim.x) + turn * 0.05, d = Math.max(6, Math.min(PULL, Math.hypot(aim.x, aim.y) + more * 3));
    setAim({ disc: k, x: Math.cos(a) * d, y: Math.sin(a) * d });
  };

  // Kamu selalu menyerang ke kanan (laptop) atau ke atas (HP)
  const angle = (portrait ? -90 : 0) + (game.side ? 180 : 0);
  const pad = NET + 3;
  const box = portrait ? `${-W / 2 - 4} ${-L / 2 - pad} ${W + 8} ${L + pad * 2}` : `${-L / 2 - pad} ${-W / 2 - 4} ${L + pad * 2} ${W + 8}`;
  const line = lastLine(view);
  const status = game.winner ? "Pertandingan selesai" : busy ? "Bola bergulir" : mine ? (aim ? (ready ? "Lepas untuk menendang" : "Tarik lebih jauh") : "Tarik pionmu ke belakang") : game.turn ? `Giliran ${seat(game.ids.indexOf(game.turn))?.name}` : "Sebentar";
  const s = aim && own + aim.disc, len = aim ? Math.hypot(aim.x, aim.y) || 1 : 1;
  const tip = aim && ready ? reach(spots, s!, aim.x / len, aim.y / len) : null;
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="xox bola">
        <TopBar view={view} />
        <div className="xo-top">
          {(game.side ? [1, 0] : [0, 1]).map((p) => (
            <div key={p} className={game.turn === game.ids[p] ? "active" : ""}>
              <div className="plate"><i className={`dot p${p}`} /><span className="who">{seat(p)?.name}{away(seat(p))}</span><b>{game.score[p]}</b>{game.turn === game.ids[p] && <Timer game={game} />}</div>
            </div>
          ))}
        </div>
        <svg className={`pitch${mine ? " mine" : ""}`} viewBox={box} role="group" aria-label="Lapangan" onPointerDown={down} onPointerMove={move} onPointerUp={kick} onPointerCancel={() => setAim(null)}>
          <g ref={field} transform={`rotate(${angle}) translate(${-L / 2} ${-W / 2})`}>
            <rect x="0" y="0" width={L} height={W} rx="2" className="grass" />
            {[0, 2, 4, 6, 8].map((k) => <rect key={k} x={(k * L) / 10} y="0" width={L / 10} height={W} className="stripe" />)}
            {[0, 1].map((k) => (
              <g key={k} transform={k ? `rotate(180 ${L / 2} ${W / 2})` : ""}>
                <rect x={-NET} y={GOAL[0]} width={NET} height={GOAL[1] - GOAL[0]} className={`net p${k}`} />
                <path className="mesh" d={`M${-NET / 2} ${GOAL[0]}V${GOAL[1]}M${-NET} 37.500H0M${-NET} 45H0M${-NET} 52.500H0`} />
                <path className="chalk" d={`M0 20H22V70H0M22 36A11 11 0 0 1 22 54`} />
                <circle cx="0" cy={GOAL[0]} r="1.300" className="post" /><circle cx="0" cy={GOAL[1]} r="1.300" className="post" />
              </g>
            ))}
            <path className="chalk" d={`M${L / 2} 0V${W}`} /><circle cx={L / 2} cy={W / 2} r="14" className="chalk" />
            <rect x="0" y="0" width={L} height={W} rx="2" className="chalk" />
            {aim && tip && (
              <g className="aim">
                <path className="ray" d={`M${spots[s! * 2]} ${spots[s! * 2 + 1]}L${tip[0]} ${tip[1]}`} /><circle cx={tip[0]} cy={tip[1]} r={DISC} className="ghost" />
                <path className="band" d={`M${spots[s! * 2]} ${spots[s! * 2 + 1]}l${(-aim.x / len) * pull} ${(-aim.y / len) * pull}`} style={{ stroke: `color-mix(in oklab, #ff5a3c ${Math.round((pull / PULL) * 100)}%, #ffe08a)` }} />
              </g>
            )}
            {Array.from({ length: TEAM * 2 }, (_, i) => {
              const team = i < TEAM ? 0 : 1, k = i - own, can = mine && k >= 0 && k < TEAM;
              return (
                <g key={i} className={`puck p${team}${can ? " can" : ""}${s === i ? " held" : ""}`} transform={`translate(${spots[i * 2]} ${spots[i * 2 + 1]})`}
                  {...(can ? { role: "button", tabIndex: 0, "aria-label": `Pion ${k + 1}. Enter untuk membidik, panah untuk arah dan tenaga`, onKeyDown: (e: KeyboardEvent) => keys(e, k) } : {})}>
                  {can && !aim && <circle r={DISC + 1.4} className="halo" />}
                  <circle r={DISC - 0.35} className="rim" /><circle r={DISC * 0.62} className="face" />
                </g>
              );
            })}
            <g className="ball" transform={`translate(${spots[BALL_AT * 2]} ${spots[BALL_AT * 2 + 1]}) rotate(${(spots[BALL_AT * 2] + spots[BALL_AT * 2 + 1]) * 12})`}>
              <circle r={BALL} /><path d="M0-1.300L1.240-.400.760 1.050-.760 1.050-1.240-.400z" /><path className="seam" d="M0-1.300V-3M1.240-.400L2.850-.930M.760 1.050L1.760 2.430M-.760 1.050L-1.760 2.430M-1.240-.400L-2.850-.930" />
            </g>
          </g>
        </svg>
        <div className="say" aria-live="polite">
          <strong>{status}</strong>
          <span>{busy ? "" : line === "Ronde dimulai" ? `${game.target === 1 ? "Gol pertama menang" : `Duluan ${game.target} gol menang`}. Kamu menyerang ke ${portrait ? "atas" : "kanan"}` : game.left <= 20 && !game.winner ? `Sisa ${game.left} tendangan` : line}</span>
        </div>
      </div>
    </Frame>
  );
}
