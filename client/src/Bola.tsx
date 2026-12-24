import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { BALL, BALL_AT, DISC, L, MAX_SPEED, MIN_SPEED, simulate, TEAM, W, type Spots } from "../../server/src/pitch";
import type { BolaView, GameEvent, RoomView } from "../../server/src/protocol";
import { act, oops } from "./net";
import { away, calm, Frame, lastLine, Timer, TopBar, useQueue, useViewport } from "./parts";
import { flatStage, type Stage } from "./stage";

/** Tarikan sejauh ini = tenaga penuh */
const PULL = 42;
interface Aim { disc: number; x: number; y: number }

/** Garis lurus sampai benda pertama yang disentuh pion */
function reach(spots: Spots, who: number, dx: number, dy: number): [number, number] {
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
const mix = (a: Spots, b: Spots, t: number) => a.map((v, i) => v + (b[i] - v) * t);

export function Bola({ view, game }: { view: RoomView; game: BolaView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  /** Posisi yang sedang terlihat; berubah tiap frame tanpa render ulang React */
  const live = useRef<Spots>(game.spots);
  /** Tendangan terakhir yang animasinya sudah selesai di layar ini */
  const played = useRef(game.shots);
  const job = useRef(0);
  const [aim, setAim] = useState<Aim | null>(null);
  // Skor baru berubah setelah bolanya benar-benar masuk di layar
  const [score, setScore] = useState(game.score);
  const paint = useRef(() => {});

  /** Memanggil f(ms) tiap frame sampai f mengembalikan true */
  const run = (f: (ms: number) => boolean) => new Promise<void>((done) => {
    cancelAnimationFrame(job.current);
    const t0 = performance.now();
    const tick = () => { if (document.hidden || !stage.current || f(performance.now() - t0)) return done(); job.current = requestAnimationFrame(tick); };
    tick();
  });
  const show = (s: Spots) => { live.current = s; paint.current(); };
  const settle = () => {
    const from = live.current, to = game.spots;
    const far = Math.max(...from.map((v, i) => Math.abs(v - to[i])));
    if (far < 0.5 || calm() || document.hidden) { cancelAnimationFrame(job.current); return show(to); }
    // Kembali ke formasi awal setelah gol
    void run((ms) => { const t = Math.min(1, ms / 550); show(t === 1 ? to : mix(from, to, t * t * (3 - 2 * t))); return t === 1; });
  };

  const busy = useQueue(view, async (e: GameEvent) => {
    if (e.t === "kick") {
      const { frames } = simulate(e.from, e.disc, e.vx, e.vy);
      await run((ms) => {
        const f = (ms * 60) / 1000, i = Math.floor(f);
        if (i >= frames.length - 1) { show(frames[frames.length - 1]); return true; }
        show(mix(frames[i], frames[i + 1], f - i));
        return false;
      });
      played.current = e.no;
    } else if (e.t === "log" && e.text.includes("-")) setScore(game.score);
  }, () => { played.current = game.shots; setScore(game.score); settle(); });
  // Tendangan sudah tiba tapi belum diputar juga dihitung bergerak; tanpa ini layar sempat loncat ke posisi akhir
  const moving = busy || played.current < game.shots;
  useEffect(() => { if (!moving) { settle(); setScore(game.score); } }, [moving, game.spots.join()]);

  const mine = game.turn === view.you && !moving;
  useEffect(() => { if (!mine) setAim(null); }, [mine]);
  const own = game.side * TEAM;
  const seat = (p: number) => view.seats.find((s) => s.id === game.ids[p]);

  const pull = aim ? Math.min(PULL, Math.hypot(aim.x, aim.y)) : 0;
  const speed = (pull / PULL) * MAX_SPEED, ready = speed >= MIN_SPEED;
  paint.current = () => {
    const s = live.current, len = aim ? Math.hypot(aim.x, aim.y) || 1 : 1;
    stage.current?.draw({
      spots: s, can: mine ? game.side : null,
      aim: aim && ready ? { disc: own + aim.disc, dx: aim.x / len, dy: aim.y / len, power: pull / PULL, tip: reach(s, own + aim.disc, aim.x / len, aim.y / len) } : null,
    });
  };
  useEffect(() => paint.current(), [aim, mine]);

  useEffect(() => {
    let gone = false, watch: ResizeObserver | undefined;
    const el = canvas.current!;
    const start = (make: (c: HTMLCanvasElement, side: 0 | 1) => Stage) => {
      const s = make(el, game.side), box = el.parentElement!;
      const fit = () => { if (box.clientWidth && box.clientHeight) s.resize(box.clientWidth, box.clientHeight, innerHeight > innerWidth); };
      stage.current = s;
      watch = new ResizeObserver(() => { fit(); paint.current(); });
      watch.observe(box);
      fit();
      paint.current();
    };
    // Diunduh hanya saat main mini soccer
    import("./stage3d").then((m) => { if (!gone) start(m.stage3d); }).catch((e) => { console.warn("Tampilan 3D tidak tersedia", e); if (!gone && !stage.current) start(flatStage); });
    return () => { gone = true; cancelAnimationFrame(job.current); watch?.disconnect(); stage.current?.dispose(); stage.current = null; };
  }, []);

  const down = (e: PointerEvent) => {
    const p = stage.current?.ground(e.clientX, e.clientY);
    if (!p || moving || game.winner) return;
    // Cukup menyentuh dekat pionnya; yang paling dekat yang dipilih
    const near = Array.from({ length: TEAM }, (_, k) => ({ k, d: Math.hypot(live.current[(own + k) * 2] - p[0], live.current[(own + k) * 2 + 1] - p[1]) })).sort((a, b) => a.d - b.d)[0];
    if (near.d > DISC * 2) return;
    if (!mine) return oops("Belum giliran kamu");
    e.currentTarget.setPointerCapture(e.pointerId);
    setAim({ disc: near.k, x: 0, y: 0 });
  };
  const move = (e: PointerEvent) => {
    if (!aim || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const p = stage.current?.ground(e.clientX, e.clientY);
    if (p) setAim({ ...aim, x: live.current[(own + aim.disc) * 2] - p[0], y: live.current[(own + aim.disc) * 2 + 1] - p[1] });
  };
  const kick = () => {
    if (aim && ready) { const s = Math.hypot(aim.x, aim.y); act({ t: "kick", disc: aim.disc, vx: (aim.x / s) * speed, vy: (aim.y / s) * speed }); }
    setAim(null);
  };
  const keys = (e: KeyboardEvent) => {
    if (!mine) return;
    const n = Number(e.key);
    if (n >= 1 && n <= TEAM) return setAim({ disc: n - 1, x: (game.side ? -1 : 1) * PULL * 0.6, y: 0 });
    if (e.key === "Escape") return setAim(null);
    if (!aim) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); return kick(); }
    const turn = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0, more = { ArrowUp: 1, ArrowDown: -1 }[e.key] ?? 0;
    if (!turn && !more) return;
    e.preventDefault();
    const a = Math.atan2(aim.y, aim.x) + turn * 0.04, d = Math.max(6, Math.min(PULL, Math.hypot(aim.x, aim.y) + more * 2));
    setAim({ ...aim, x: Math.cos(a) * d, y: Math.sin(a) * d });
  };

  const line = lastLine(view), power = Math.round((pull / PULL) * 100);
  const status = game.winner ? "Pertandingan selesai" : moving ? "" : mine ? (aim ? (ready ? `Tenaga ${power}%` : "Tarik lebih jauh") : "Tarik pionmu ke belakang") : game.turn ? `Giliran ${seat(game.ids.indexOf(game.turn))?.name}` : "";
  const hint = aim ? "Lepas untuk menendang" : line === "Ronde dimulai" ? `${game.target === 1 ? "Gol pertama menang" : `Duluan ${game.target} gol menang`}. Serang ke ${portrait ? "atas" : "kanan"}` : game.left <= 20 && !game.winner ? `Sisa ${game.left} tendangan` : line;
  const team = (p: number) => {
    const on = !moving && game.turn === game.ids[p];
    return <div className={`bo-team p${p}${on ? " on" : ""}`}><span className="who">{seat(p)?.name}{away(seat(p))}</span>{on && <Timer game={game} />}</div>;
  };
  const left = game.side ? 1 : 0, right = 1 - left;
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="bola">
        <TopBar view={view} />
        <div className="bo-score" aria-label={`Skor ${seat(left)?.name} ${score[left]}, ${seat(right)?.name} ${score[right]}`}>
          {team(left)}<b>{score[left]}<i>-</i>{score[right]}</b>{team(right)}
        </div>
        <div className={`bo-stage${mine ? " mine" : ""}`}>
          <canvas ref={canvas} tabIndex={0} role="application" aria-label="Lapangan. Tombol 1 sampai 5 memilih pion, panah kiri kanan mengatur arah, panah atas bawah mengatur tenaga, Enter menendang."
            onPointerDown={down} onPointerMove={move} onPointerUp={kick} onPointerCancel={() => setAim(null)} onKeyDown={keys} />
        </div>
        <div className="bo-say" aria-live="polite">{status && <><strong>{status}</strong><span>{hint}</span></>}</div>
      </div>
    </Frame>
  );
}
