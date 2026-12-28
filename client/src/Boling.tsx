import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type {
  BolingView,
  GameEvent,
  RoomView,
} from "../../server/src/protocol";
import {
  BALL,
  FOUL,
  framesOf,
  GUTTER,
  MAX_ANGLE,
  PIN,
  scoresOf,
  simulate,
  SPOTS,
  START,
  TALL,
  totalOf,
  WIDE,
  type Frame as Shot,
  type Roll,
} from "../../server/src/boling-rules";
import { act, oops } from "./net";
import {
  away,
  clamp,
  Frame,
  lastLine,
  Timer,
  TopBar,
  useQueue,
  useViewport,
  wait,
} from "./parts";
import { fx } from "./sound";
import { COLORS } from "./Golf";
import "./sasaran.css";

const sounds = ({ hit, speed }: Roll["knocks"][number]) =>
  fx((tone, noise) => {
    const loud = Math.min(1, speed / 110);
    if (hit === "gutter") {
      noise(0, 220, 0.3, 0.8, 1);
      return;
    }
    if (hit === "ball") {
      noise(0, 1500, 0.07, 0.9 * loud, 1.2);
      tone(0, 190, 0.1, 0.3 * loud, "triangle", 120);
      return;
    }
    noise(0, 2600 + Math.random() * 900, 0.035, 0.5 * loud, 2);
  });

/** Lintasan dilihat dari atas, sedikit dilebarkan di layar lebar. Kameranya diam */
function paint(
  g: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  scene: Shot,
  color: string,
  turned: number,
  aim: { x: number; a: number; power: number } | null,
) {
  const W = WIDE + GUTTER * 2;
  const ky = canvas.height / (TALL + 4),
    kx = Math.min(canvas.width / (W + 2), ky * 1.35),
    k = Math.min(ky, kx);
  const sx = Math.min(kx, k * 1.35),
    ox = (canvas.width - WIDE * sx) / 2,
    oy = (canvas.height - TALL * k) / 2;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  const X = (x: number) => ox + x * sx,
    Y = (y: number) => oy + y * k,
    U = (sx + k) / 2;
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
  ) => {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(X(x), Y(y), w * sx, h * k, r * U);
    g.fill();
  };
  const disc = (x: number, y: number, r: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(X(x), Y(y), r * U, 0, 7);
    g.fill();
  };
  box(-GUTTER - 1, 0, WIDE + GUTTER * 2 + 2, TALL, 4, "#2a1d33");
  box(-GUTTER, 2, GUTTER, TALL - 4, 3, "#140d1b");
  box(WIDE, 2, GUTTER, TALL - 4, 3, "#140d1b");
  box(0, 0, WIDE, TALL, 0, "#d9a860");
  for (let i = 0; i < 10; i++)
    box(i * 4, 0, 2, TALL, 0, "rgb(255 255 255 / .07)");
  box(0, 0, WIDE, 4, 0, "#3a2740");
  box(0, FOUL, WIDE, 1, 0, "#7c2b1d");
  g.fillStyle = "#8a4b1d";
  for (let i = -3; i <= 3; i++) {
    const x = 20 + i * 5,
      y = 78 + Math.abs(i) * 3;
    g.beginPath();
    g.moveTo(X(x), Y(y - 4));
    g.lineTo(X(x - 1.1), Y(y));
    g.lineTo(X(x + 1.1), Y(y));
    g.fill();
  }
  for (const x of [8, 14, 20, 26, 32]) disc(x, 104, 0.45, "#8a4b1d");
  // Bayangan tempat pin
  for (const [x, y] of SPOTS) disc(x, y, 0.5, "rgb(90 40 10 / .35)");
  if (aim) {
    const n = Math.sqrt(1 + aim.a * aim.a),
      len = 24 + aim.power * 36;
    g.strokeStyle = "rgb(255 255 255 / .9)";
    g.lineWidth = 0.8 * U;
    g.setLineDash([2.5 * U, 2.5 * U]);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(X(aim.x), Y(START - BALL - 1));
    g.lineTo(X(aim.x + (aim.a * len) / n), Y(START - BALL - 1 - len / n));
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = `hsl(${50 - aim.power * 50} 95% 50%)`;
    g.lineWidth = 2 * U;
    g.beginPath();
    g.moveTo(X(aim.x), Y(START + BALL + 0.5));
    g.lineTo(
      X(aim.x - aim.a * aim.power * 6),
      Y(START + BALL + 1 + aim.power * 4),
    );
    g.stroke();
  }
  const pin = (x: number, y: number, down: boolean, i: number) => {
    disc(x + 0.8, y + 1.1, PIN, "rgb(40 15 0 / .35)");
    if (!down) {
      disc(x, y, PIN, "#fffdf7");
      disc(x, y, PIN * 0.66, "#e23b2e");
      disc(x, y, PIN * 0.46, "#fffdf7");
      disc(x - 0.5, y - 0.6, 0.45, "rgb(255 255 255 / .9)");
      return;
    }
    // Pin rebah: badannya kelihatan dari samping
    g.save();
    g.translate(X(x), Y(y));
    g.rotate(i * 2.4 + (x + y) * 0.16);
    g.fillStyle = "#fffdf7";
    g.beginPath();
    g.ellipse(-0.6 * U, 0, PIN * 1.25 * U, PIN * 0.82 * U, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.arc(PIN * 1.25 * U, 0, PIN * 0.5 * U, 0, 7);
    g.fill();
    g.fillStyle = "#e23b2e";
    g.fillRect(PIN * 0.35 * U, -PIN * 0.5 * U, PIN * 0.3 * U, PIN * U);
    g.restore();
  };
  scene.pins.forEach(([x, y], i) => pin(x, y, scene.down[i], i));
  if (scene.ball) {
    const [x, y] = scene.ball;
    disc(x + 1.4, y + 1.8, BALL, "rgb(40 15 0 / .4)");
    disc(x, y, BALL, color);
    disc(x - 1.4, y - 1.6, 1.1, "rgb(255 255 255 / .55)");
    // Lubang jari ikut berputar waktu menggelinding
    for (const [dx, dy] of [
      [0, -1.7],
      [1.5, 0],
      [-0.3, 0.5],
    ]) {
      const c = Math.cos(turned),
        s = Math.sin(turned);
      disc(
        x + (dx * c - dy * s) * 0.9,
        y + (dx * s + dy * c) * 0.9,
        0.62,
        "rgb(0 0 0 / .55)",
      );
    }
    g.strokeStyle = "rgb(0 0 0 / .45)";
    g.lineWidth = 0.4 * U;
    g.beginPath();
    g.arc(X(x), Y(y), BALL * U, 0, 7);
    g.stroke();
  }
}

const rest = (standing: number[], x: number): Shot => ({
  ball: [x, START],
  pins: standing.map((i) => SPOTS[i]),
  down: standing.map(() => false),
});
const mark = (n: number) => (n === 10 ? "X" : n === 0 ? "–" : String(n));
/** Isi kotak kecil satu frame: X untuk strike, / untuk spare */
function marks(f: number[]) {
  return f.map((n, i) => {
    const prev = f[i - 1];
    // Lemparan kedua di rak yang sama menghabiskan sisanya = spare
    const second =
      i > 0 &&
      prev !== 10 &&
      !(i === 2 && f[0] !== 10 && f[0] + f[1] === 10) &&
      !(i === 2 && f[0] === 10 && f[1] === 10);
    return second && prev + n === 10 ? "/" : mark(n);
  });
}

export function Boling({ view, game }: { view: RoomView; game: BolingView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [aim, setAim] = useState<{ a: number; power: number } | null>(null);
  const [x, setX] = useState(WIDE / 2);
  const [spin, setSpin] = useState(0);
  const [shown, setShown] = useState(game);
  const [banner, setBanner] = useState("");
  const played = useRef(game.throws);
  const live = useRef<{ scene: Shot; p: string; turned: number } | null>(null);
  const redraw = useRef(() => {});
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const busy = useQueue(
    view,
    async (e: GameEvent) => {
      if (e.t === "log") {
        if (/^(STRIKE|SPARE)/.test(e.text)) {
          setBanner(e.text.split("!")[0] + "!");
          fx((tone) => {
            [523, 659, 784, 1047].forEach((f, i) =>
              tone(i * 0.09, f, 0.16, 0.25, "triangle", f),
            );
          });
          await wait(900);
          setBanner("");
        }
        return;
      }
      if (e.t !== "boling") return;
      const { frames, knocks } = simulate(e.from, e);
      live.current = { scene: frames[0], p: e.p, turned: 0 };
      redraw.current();
      // Penonton melihat dulu bolanya ditaruh sebelum dilempar
      const lead = e.p === view.you ? 0 : 450;
      fx((_tone, noise) => {
        noise(lead / 1000, 160, 0.9, 0.5, 0.8);
      });
      let next = 0;
      await new Promise<void>((done) => {
        const t0 = performance.now();
        const tick = () => {
          const f = ((performance.now() - t0 - lead) * 60) / 1000;
          if (document.hidden || !alive.current || f >= frames.length + 30)
            return done();
          if (f >= 0) {
            const i = Math.min(frames.length - 1, Math.floor(f));
            live.current = { scene: frames[i], p: e.p, turned: i * 0.22 };
            for (; next < knocks.length && knocks[next].at <= f; next++)
              sounds(knocks[next]);
            redraw.current();
          }
          requestAnimationFrame(tick);
        };
        tick();
      });
      played.current = e.no;
    },
    () => {
      played.current = game.throws;
    },
  );
  const moving = busy || played.current < game.throws;
  const mine = game.turn === view.you && !moving;
  useEffect(() => {
    if (!moving) {
      live.current = null;
      setShown(game);
      setBanner("");
    }
  }, [moving, game]);
  useEffect(() => {
    setAim(null);
  }, [mine, game.throws]);

  const table = moving ? shown : game;
  const seat = (id: string) => view.seats.find((s) => s.id === id);
  const colorOf = (id: string) =>
    COLORS[Math.max(0, game.ids.indexOf(id)) % COLORS.length];

  redraw.current = () => {
    const el = canvas.current,
      g = el?.getContext("2d");
    if (!el || !g) return;
    const anim = live.current;
    const scene = anim?.scene ?? rest(table.standing, mine ? x : WIDE / 2);
    paint(
      g,
      el,
      scene,
      colorOf(anim?.p ?? table.turn),
      anim?.turned ?? 0,
      mine && aim ? { x, ...aim } : null,
    );
  };
  useEffect(() => {
    redraw.current();
  });
  useEffect(() => {
    const el = canvas.current!,
      box = el.parentElement!;
    const fit = () => {
      const d = Math.min(devicePixelRatio, 2);
      el.width = box.clientWidth * d;
      el.height = box.clientHeight * d;
      redraw.current();
    };
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    fit();
    return () => watch.disconnect();
  }, []);

  const bowl = (a: number, power: number) => {
    act({ t: "bowl", x, a, power, spin });
    setAim(null);
  };
  // Tarik ke belakang (ke bawah) lalu lepas; miringnya tarikan menentukan arah
  const grip = useRef<{ x: number; y: number } | null>(null);
  const pulled = (e: PointerEvent) => {
    const g = grip.current!,
      dx = g.x - e.clientX,
      dy = g.y - e.clientY,
      len = Math.hypot(dx, dy);
    if (len < 18 || dy >= 0) return null;
    return {
      a: clamp(-MAX_ANGLE, (dx / -dy) * 0.3, MAX_ANGLE),
      power: clamp(0, (len - 18) / Math.min(180, innerHeight * 0.25), 1),
    };
  };
  const down = (e: PointerEvent) => {
    if (moving || game.winner) return;
    if (!mine) return oops("Belum giliran kamu");
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { x: e.clientX, y: e.clientY };
  };
  const move = (e: PointerEvent) => {
    if (grip.current && mine) setAim(pulled(e));
  };
  const up = (e: PointerEvent) => {
    if (!grip.current || !mine) return void (grip.current = null);
    const p = pulled(e);
    grip.current = null;
    if (p) bowl(p.a, p.power);
    else setAim(null);
  };
  const keys = (e: KeyboardEvent) => {
    if (!mine) return;
    const now = aim ?? { a: 0, power: 0.6 };
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setAim({
        ...now,
        a: clamp(
          -MAX_ANGLE,
          now.a +
            (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 0.002 : 0.012),
          MAX_ANGLE,
        ),
      });
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      setAim({
        ...now,
        power: clamp(0, now.power + (e.key === "ArrowUp" ? 0.05 : -0.05), 1),
      });
    } else if ((e.key === "Enter" || e.key === " ") && aim) {
      e.preventDefault();
      bowl(aim.a, aim.power);
    } else if (e.key === "Escape") setAim(null);
  };

  const status = game.winner
    ? "Permainan selesai"
    : moving
      ? ""
      : mine
        ? aim
          ? `Tenaga ${Math.round(aim.power * 100)}%`
          : "Tarik ke bawah lalu lepas"
        : game.turn
          ? `Giliran ${seat(game.turn)?.name}`
          : "";
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="bola sasaran boling">
        <TopBar view={view} />
        <div className="bw-score">
          <table aria-label="Papan skor">
            <thead>
              <tr>
                <th scope="col">Frame</th>
                {Array.from({ length: table.frames }, (_, f) => (
                  <th
                    key={f}
                    scope="col"
                    className={f === table.frame && !game.winner ? "cur" : ""}
                  >
                    {f + 1}
                  </th>
                ))}
                <th scope="col">Total</th>
              </tr>
            </thead>
            <tbody>
              {table.ids.map((id, i) => {
                const frames = framesOf(table.rolls[i], table.frames),
                  scores = scoresOf(table.rolls[i], table.frames);
                return (
                  <tr
                    key={id}
                    data-seat={id}
                    className={!moving && game.turn === id ? "on" : ""}
                    style={{ "--c": colorOf(id) } as CSSProperties}
                  >
                    <th scope="row">
                      <i aria-hidden="true" />
                      {seat(id)?.name}
                      {away(seat(id))}
                    </th>
                    {Array.from({ length: table.frames }, (_, f) => (
                      <td key={f}>
                        <small>{marks(frames[f] ?? []).join(" ")}</small>
                        <span>{scores[f] ?? ""}</span>
                      </td>
                    ))}
                    <td>
                      <b>{totalOf(table.rolls[i], table.frames)}</b>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!moving && !game.winner && <Timer game={game} />}
        </div>
        <div className={`bo-stage${mine ? " mine" : ""}`}>
          <canvas
            ref={canvas}
            tabIndex={0}
            role="application"
            aria-label="Lintasan bowling. Geser posisi bola, lalu tarik ke bawah dan lepas. Lewat keyboard: panah kiri dan kanan mengatur arah, atas dan bawah mengatur tenaga, Enter melempar."
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => {
              grip.current = null;
              setAim(null);
            }}
            onKeyDown={keys}
          />
          {banner && (
            <div className="bw-banner" role="status">
              {banner}
            </div>
          )}
        </div>
        <div className="bw-tools">
          <label>
            Posisi
            <input
              type="range"
              min={BALL}
              max={WIDE - BALL}
              step="0.5"
              value={x}
              disabled={!mine}
              onChange={(e) => setX(Number(e.target.value))}
            />
          </label>
          <div role="group" aria-label="Lengkungan bola">
            {(
              [
                [-1, "↰ Kiri"],
                [0, "Lurus"],
                [1, "Kanan ↱"],
              ] as const
            ).map(([v, name]) => (
              <button
                key={v}
                type="button"
                className="btn"
                aria-pressed={spin === v}
                disabled={!mine}
                onClick={() => setSpin(v)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="bo-say" aria-live="polite">
          <strong>{status}</strong>
          <span>
            {!moving &&
              (lastLine(view) === "Ronde dimulai"
                ? `${game.frames} frame, poin paling banyak menang`
                : lastLine(view))}
          </span>
        </div>
      </div>
    </Frame>
  );
}
