// Adu Tank: tiap pemain cuma punya satu tombol. Tank berputar sendiri; ditahan maju, ditekan menembak.
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { play } from "../../sound";
import { closeDuo } from "../../sendiri/route";
import { Setup, Winner, useNames } from "../layar";
import type { Duel } from "../list";
import { useStageLoop } from "./panggung";

const W = 100,
  H = 130,
  R = 5,
  TOP = 5,
  COLOR = ["#2f7fe0", "#e0482c"];
/** [x, y, lebar, tinggi] */
type Box = [number, number, number, number];
const MAPS: Box[][] = [
  [
    [20, 40, 22, 6],
    [58, 84, 22, 6],
    [47, 57, 6, 16],
  ],
  [
    [0, 62, 24, 6],
    [76, 62, 24, 6],
    [36, 30, 28, 6],
    [36, 94, 28, 6],
  ],
  [
    [28, 36, 6, 24],
    [66, 70, 6, 24],
    [58, 36, 18, 6],
    [24, 88, 18, 6],
  ],
  [
    [14, 30, 12, 12],
    [74, 30, 12, 12],
    [44, 59, 12, 12],
    [14, 88, 12, 12],
    [74, 88, 12, 12],
  ],
];
interface Tank {
  x: number;
  y: number;
  a: number;
  spin: number;
  held: boolean;
  load: number;
}
interface Shell {
  x: number;
  y: number;
  vx: number;
  vy: number;
  by: number;
  bounced: number;
  age: number;
}
const tank = (p: number): Tank => ({
  x: p ? 80 : 20,
  y: p ? 16 : H - 16,
  a: p ? Math.PI / 2 : -Math.PI / 2,
  spin: 1,
  held: false,
  load: 0,
});
const inBox = (x: number, y: number, r: number, [bx, by, w, h]: Box) =>
  x + r > bx && x - r < bx + w && y + r > by && y - r < by + h;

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
  const fresh = () => ({
    tanks: [tank(0), tank(1)],
    shells: [] as Shell[],
    map: MAPS[Math.floor(Math.random() * MAPS.length)],
    wait: 0.8,
    boom: null as null | { x: number; y: number; t: number },
    over: false,
  });
  const s = useRef(fresh());
  const winner = score.findIndex((n) => n >= TOP);
  const blocked = (x: number, y: number, r: number) =>
    x < r ||
    x > W - r ||
    y < r ||
    y > H - r ||
    s.current.map.some((b) => inBox(x, y, r, b));

  const press = (p: number) => {
    const c = s.current,
      t = c.tanks[p];
    if (t.held || c.over) return;
    t.held = true;
    if (t.load > 0 || c.wait > 0 || c.boom) return;
    t.load = 0.9;
    const dx = Math.cos(t.a),
      dy = Math.sin(t.a);
    c.shells.push({
      x: t.x + dx * (R + 2),
      y: t.y + dy * (R + 2),
      vx: dx * 75,
      vy: dy * 75,
      by: p,
      bounced: 0,
      age: 0,
    });
    play("hit");
  };
  // Berhenti maju: arah putarnya dibalik, supaya bidikan bisa dikoreksi
  const release = (p: number) => {
    const t = s.current.tanks[p];
    if (t.held) {
      t.held = false;
      t.spin = -t.spin;
    }
  };

  const step = (dt: number) => {
    const c = s.current;
    if (c.over) return;
    if (c.boom) {
      c.boom.t += dt;
      if (c.boom.t > 1.1) {
        const held = c.tanks.map((t) => t.held);
        s.current = fresh();
        s.current.tanks.forEach((t, p) => (t.held = held[p]));
      }
      return;
    }
    if ((c.wait -= dt) > 0) return;
    for (const t of c.tanks) {
      t.load -= dt;
      if (!t.held) {
        t.a += t.spin * 2.6 * dt;
        continue;
      }
      const x = t.x + Math.cos(t.a) * 28 * dt,
        y = t.y + Math.sin(t.a) * 28 * dt;
      // Menempel tembok: tetap bisa meluncur ke samping
      if (!blocked(x, t.y, R)) t.x = x;
      if (!blocked(t.x, y, R)) t.y = y;
    }
    for (const q of c.shells) {
      q.age += dt;
      const x = q.x + q.vx * dt,
        y = q.y + q.vy * dt;
      if (blocked(x, q.y, 1.2)) {
        q.vx = -q.vx;
        q.bounced++;
      } else q.x = x;
      if (blocked(q.x, y, 1.2)) {
        q.vy = -q.vy;
        q.bounced++;
      } else q.y = y;
      const hit = c.tanks.findIndex(
        (t, p) =>
          Math.hypot(t.x - q.x, t.y - q.y) < R + 1 &&
          (p !== q.by || q.bounced > 0),
      );
      if (hit >= 0) {
        const gain = 1 - hit;
        points.current = points.current.map((n, k) => (k === gain ? n + 1 : n));
        setScore(points.current);
        c.boom = { x: c.tanks[hit].x, y: c.tanks[hit].y, t: 0 };
        c.shells = [];
        if (points.current[gain] >= TOP) {
          c.over = true;
          play("win");
        } else play("bad");
        return;
      }
    }
    c.shells = c.shells.filter((q) => q.bounced < 3 && q.age < 3);
  };
  const draw = (g: CanvasRenderingContext2D) => {
    const c = s.current;
    g.fillStyle = "#cfe3b4";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#8a6a45";
    g.strokeStyle = "#10141c";
    g.lineWidth = 0.8;
    for (const [x, y, w, h] of c.map) {
      g.fillRect(x, y, w, h);
      g.strokeRect(x, y, w, h);
    }
    g.strokeRect(0, 0, W, H);
    c.tanks.forEach((t, p) => {
      if (c.boom && Math.hypot(t.x - c.boom.x, t.y - c.boom.y) < 0.1) return;
      g.save();
      g.translate(t.x, t.y);
      g.rotate(t.a);
      g.fillStyle = "#10141c";
      g.fillRect(-R, -R, R * 2, 2.6);
      g.fillRect(-R, R - 2.6, R * 2, 2.6);
      g.fillStyle = COLOR[p];
      g.fillRect(-4, -3.2, 8, 6.4);
      g.strokeRect(-4, -3.2, 8, 6.4);
      g.fillRect(0, -1.2, R + 3, 2.4);
      g.strokeRect(0, -1.2, R + 3, 2.4);
      g.beginPath();
      g.arc(0, 0, 2.4, 0, 7);
      g.fill();
      g.stroke();
      g.restore();
    });
    g.fillStyle = "#10141c";
    for (const q of c.shells) {
      g.beginPath();
      g.arc(q.x, q.y, 1.4, 0, 7);
      g.fill();
    }
    if (c.boom) {
      const u = Math.min(1, c.boom.t * 2);
      g.globalAlpha = 1 - u * 0.8;
      for (const [r, col] of [
        [12, "#e0482c"],
        [8, "#f2b01e"],
        [4, "#fff6d5"],
      ] as const) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(c.boom.x, c.boom.y, r * (0.4 + u), 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  };
  useStageLoop(canvas, W, H, step, draw);
  useEffect(() => {
    const keys: Record<string, number> = { KeyA: 1, KeyL: 0 };
    const on = (e: KeyboardEvent) => {
      if (e.code in keys && !e.repeat) press(keys[e.code]);
    };
    const off = (e: KeyboardEvent) => {
      if (e.code in keys) release(keys[e.code]);
    };
    addEventListener("keydown", on);
    addEventListener("keyup", off);
    return () => {
      removeEventListener("keydown", on);
      removeEventListener("keyup", off);
    };
  }, []);

  const button = (p: number) => (
    <button
      type="button"
      className={`dd-hold p${p}`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e: PointerEvent) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        press(p);
      }}
      onPointerUp={() => release(p)}
      onPointerCancel={() => release(p)}
    >
      <span>{names[p]}</span>
      <b>{score[p]}</b>
      <small>Tahan: maju, tembak</small>
    </button>
  );
  return (
    <main className="dd-live split">
      {button(1)}
      <div className="dd-field">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Arena tank. ${names[0]} ${score[0]}, ${names[1]} ${score[1]}`}
        />
        <button
          className="theme dd-exit"
          aria-label="Keluar"
          title="Keluar"
          onClick={onLeave}
        >
          ✕
        </button>
      </div>
      {button(0)}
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

export default function AduTank({ duel }: { duel: Duel }) {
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
