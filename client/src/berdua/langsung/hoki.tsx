// Hoki Meja: dua pemukul, satu keping, dua jari sekaligus.
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { fx, play } from "../../sound";
import { closeDuo } from "../../sendiri/route";
import { Setup, Winner, useNames } from "../layar";
import type { Duel } from "../list";
import { useStageLoop } from "./panggung";

const W = 100,
  H = 170,
  PAD = 10,
  PUCK = 6,
  MOUTH = 40,
  TOP = 7,
  COLOR = ["#2f7fe0", "#e0482c"];
interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
/** Pemukul 0 di bawah, 1 di atas; (tx, ty) = tujuan jarinya */
interface Bat extends Ball {
  tx: number;
  ty: number;
}
const bat = (p: number): Bat => {
  const y = p ? 26 : H - 26;
  return { x: W / 2, y, vx: 0, vy: 0, tx: W / 2, ty: y };
};
const fit = (p: number, x: number, y: number): [number, number] => [
  Math.max(PAD, Math.min(W - PAD, x)),
  p
    ? Math.max(PAD, Math.min(H / 2 - PAD, y))
    : Math.max(H / 2 + PAD, Math.min(H - PAD, y)),
];
const knock = (v: number) =>
  fx((tone, noise) => {
    noise(0, 2400, 0.04, Math.min(0.3, v / 500));
    tone(0, 520, 0.05, Math.min(0.2, v / 700), "triangle", 260);
  });

function Play({
  names,
  onLeave,
  onAgain,
}: {
  names: string[];
  onLeave: () => void;
  onAgain: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState([0, 0]),
    points = useRef([0, 0]);
  const s = useRef({
    bats: [bat(0), bat(1)],
    puck: { x: W / 2, y: H / 2 + 16, vx: 0, vy: 0 } as Ball,
    rest: 0,
    over: false,
    finger: new Map<number, number>(),
    keys: new Set<string>(),
  });
  const winner = score.findIndex((n) => n >= TOP);

  const serve = (to: number) => {
    s.current.puck = { x: W / 2, y: H / 2 + (to ? -16 : 16), vx: 0, vy: 0 };
  };
  const goal = (p: number) => {
    points.current = points.current.map((n, k) => (k === p ? n + 1 : n));
    setScore(points.current);
    s.current.rest = 1;
    serve(1 - p);
    if (points.current[p] >= TOP) {
      s.current.over = true;
      play("win");
    } else play("coin");
  };
  const step = (dt: number) => {
    const c = s.current;
    if (c.over) return;
    // Keyboard: bawah pakai panah, atas pakai WASD
    [
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"],
      ["KeyA", "KeyD", "KeyW", "KeyS"],
    ].forEach(([l, r, u, d], p) => {
      const dx = +c.keys.has(r) - +c.keys.has(l),
        dy = +c.keys.has(d) - +c.keys.has(u),
        m = c.bats[p];
      if (dx || dy) [m.tx, m.ty] = fit(p, m.x + dx * 9, m.y + dy * 9);
    });
    const waiting = c.rest > 0;
    c.rest -= dt;
    const N = 8,
      h = dt / N;
    for (let i = 0; i < N; i++) {
      for (const m of c.bats) {
        // Pemukul mengejar jari, dengan batas kecepatan supaya keping tidak bisa ditembus
        let dx = m.tx - m.x,
          dy = m.ty - m.y;
        const d = Math.hypot(dx, dy),
          most = 320 * h;
        if (d > most) {
          dx *= most / d;
          dy *= most / d;
        }
        m.x += dx;
        m.y += dy;
        m.vx = dx / h;
        m.vy = dy / h;
      }
      if (waiting) continue;
      const q = c.puck;
      q.x += q.vx * h;
      q.y += q.vy * h;
      if (q.x < PUCK) {
        q.x = PUCK;
        q.vx = Math.abs(q.vx) * 0.92;
        knock(Math.abs(q.vx));
      }
      if (q.x > W - PUCK) {
        q.x = W - PUCK;
        q.vx = -Math.abs(q.vx) * 0.92;
        knock(Math.abs(q.vx));
      }
      const open = Math.abs(q.x - W / 2) < MOUTH / 2;
      if (!open && q.y < PUCK) {
        q.y = PUCK;
        q.vy = Math.abs(q.vy) * 0.92;
        knock(Math.abs(q.vy));
      }
      if (!open && q.y > H - PUCK) {
        q.y = H - PUCK;
        q.vy = -Math.abs(q.vy) * 0.92;
        knock(Math.abs(q.vy));
      }
      if (q.y < -PUCK) return goal(0);
      if (q.y > H + PUCK) return goal(1);
      for (const m of c.bats) {
        const dx = q.x - m.x,
          dy = q.y - m.y,
          d = Math.hypot(dx, dy) || 0.01;
        if (d >= PAD + PUCK) continue;
        const nx = dx / d,
          ny = dy / d;
        q.x = m.x + nx * (PAD + PUCK);
        q.y = m.y + ny * (PAD + PUCK);
        const hit = (q.vx - m.vx) * nx + (q.vy - m.vy) * ny;
        if (hit < 0) {
          q.vx -= 1.85 * hit * nx;
          q.vy -= 1.85 * hit * ny;
          knock(-hit);
        }
      }
      // Keping yang terjepit di dinding oleh pemukul tetap di dalam lapangan
      q.x = Math.max(PUCK, Math.min(W - PUCK, q.x));
      const v = Math.hypot(q.vx, q.vy),
        top = 260;
      if (v > top) {
        q.vx *= top / v;
        q.vy *= top / v;
      }
    }
    c.puck.vx *= 1 - 0.35 * dt;
    c.puck.vy *= 1 - 0.35 * dt;
  };
  const draw = (g: CanvasRenderingContext2D) => {
    const c = s.current,
      ring = (
        x: number,
        y: number,
        r: number,
        fill: string,
        line = "#10141c",
        w = 1.4,
      ) => {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fillStyle = fill;
        g.fill();
        g.lineWidth = w;
        g.strokeStyle = line;
        g.stroke();
      };
    g.fillStyle = "#e9f4ff";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "#d9381e";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(0, H / 2);
    g.lineTo(W, H / 2);
    g.stroke();
    g.strokeStyle = "#2b5c9e";
    g.beginPath();
    g.arc(W / 2, H / 2, 17, 0, 7);
    g.stroke();
    for (const y of [0, H]) {
      g.beginPath();
      g.arc(W / 2, y, MOUTH / 2 + 4, 0, 7);
      g.stroke();
    }
    g.strokeStyle = "#10141c";
    g.lineWidth = 2.5;
    g.strokeRect(0, 0, W, H);
    for (const [y, p] of [
      [0, 1],
      [H, 0],
    ] as const) {
      g.strokeStyle = COLOR[p];
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(W / 2 - MOUTH / 2, y);
      g.lineTo(W / 2 + MOUTH / 2, y);
      g.stroke();
    }
    c.bats.forEach((m, p) => {
      ring(m.x, m.y, PAD, COLOR[p]);
      ring(m.x, m.y, PAD * 0.45, "#ffffff66", "#10141c", 0.8);
    });
    ring(c.puck.x, c.puck.y, PUCK, "#10141c", "#ffd34d", 1);
  };
  const at = useStageLoop(canvas, W + 6, H + 6, step, (g) => {
    g.translate(3, 3);
    draw(g);
  });
  const point = (e: PointerEvent): [number, number] => {
    const [x, y] = at(e.clientX, e.clientY);
    return [x - 3, y - 3];
  };
  const move = (e: PointerEvent) => {
    const p = s.current.finger.get(e.pointerId);
    if (p === undefined) return;
    const [x, y] = point(e),
      m = s.current.bats[p];
    // Sedikit di depan jari supaya pemukulnya tidak tertutup
    [m.tx, m.ty] = fit(p, x, e.pointerType === "touch" ? y + (p ? 7 : -7) : y);
  };
  const down = (e: PointerEvent) => {
    const [, y] = point(e);
    s.current.finger.set(e.pointerId, y < H / 2 ? 1 : 0);
    e.currentTarget.setPointerCapture(e.pointerId);
    move(e);
  };
  const up = (e: PointerEvent) => s.current.finger.delete(e.pointerId);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (/^(Arrow|Key[WASD])/.test(e.code)) {
        e.preventDefault();
        s.current.keys.add(e.code);
      }
    };
    const off = (e: KeyboardEvent) => s.current.keys.delete(e.code);
    addEventListener("keydown", on);
    addEventListener("keyup", off);
    return () => {
      removeEventListener("keydown", on);
      removeEventListener("keyup", off);
    };
  }, []);

  return (
    <main className="dd-live">
      <canvas
        ref={canvas}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        role="img"
        aria-label={`Lapangan hoki. ${names[0]} ${score[0]}, ${names[1]} ${score[1]}`}
      />
      <div className="dd-side-score">
        <b className="p1" aria-hidden="true">
          {score[1]}
        </b>
        <button
          className="theme"
          aria-label="Keluar"
          title="Keluar"
          onClick={onLeave}
        >
          ✕
        </button>
        <b className="p0" aria-hidden="true">
          {score[0]}
        </b>
      </div>
      {winner >= 0 && (
        <Winner
          title={`${names[winner]} menang!`}
          text={`${score[0]} - ${score[1]}`}
          onAgain={onAgain}
        />
      )}
    </main>
  );
}

export default function Hoki({ duel }: { duel: Duel }) {
  const [names, setNames] = useNames();
  const [round, setRound] = useState(0);
  if (!round)
    return (
      <Setup
        duel={duel}
        names={names}
        onNames={setNames}
        onStart={() => setRound(1)}
      />
    );
  return (
    <Play
      key={round}
      names={names}
      onLeave={closeDuo}
      onAgain={() => setRound(round + 1)}
    />
  );
}
