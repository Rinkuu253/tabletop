import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { GameEvent, GolfView, RoomView } from "../../server/src/protocol";
import {
  BALL,
  CUP,
  HOLES,
  MAX_POWER,
  MIN_POWER,
  sight,
  simulate,
  TALL,
  WIDE,
  type Hole,
  type Knock,
} from "../../server/src/golf-rules";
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
} from "./parts";
import { fx } from "./sound";
import "./sasaran.css";

/** Warna bola menurut urutan kursi */
export const COLORS = [
  "#e23b2e",
  "#2463d6",
  "#f2b01e",
  "#8a46c4",
  "#f4f4f4",
  "#1b1512",
];
/** Kurva tenaga: pelan di awal supaya pukulan halus gampang diatur */
const speedOf = (t: number) => MIN_POWER + (MAX_POWER - MIN_POWER) * t ** 1.4;

const sounds = ({ kind, speed }: Knock) =>
  fx((tone, noise) => {
    const loud = Math.min(1, speed / 150);
    if (kind === "cup") {
      tone(0, 520, 0.09, 0.35, "sine", 300);
      tone(0.09, 380, 0.14, 0.3, "sine", 240);
      return;
    }
    if (kind === "water") {
      noise(0, 900, 0.35, 0.8, 0.7);
      return;
    }
    if (kind === "sand") {
      noise(0, 2400, 0.12, 0.35, 0.8);
      return;
    }
    if (loud < 0.05) return;
    if (kind === "bumper")
      tone(0, 300 + loud * 200, 0.08, 0.35 * loud, "triangle", 520);
    else noise(0, 700, 0.04, 0.6 * loud, 1.4);
  });

interface Dot {
  x: number;
  y: number;
  color: string;
  mine: boolean;
  name: string;
  gone: boolean;
}

/** Lapangan satu lubang, digambar dalam satuan lapangan. Tidak ada yang bergerak selain bola */
function paint(
  g: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  hole: Hole,
  dots: Dot[],
  aim: {
    x: number;
    y: number;
    dx: number;
    dy: number;
    pull: number;
    ghost: boolean;
  } | null,
) {
  const k = Math.min(canvas.width / (WIDE + 6), canvas.height / (TALL + 6)),
    ox = (canvas.width - WIDE * k) / 2,
    oy = (canvas.height - TALL * k) / 2;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(k, 0, 0, k, ox, oy);
  const disc = (x: number, y: number, r: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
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
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  box(-3, -3, WIDE + 6, TALL + 6, 6, "#8a5524");
  box(0, 0, WIDE, TALL, 3, "#3f9e4d");
  for (let y = 0; y < TALL; y += 20)
    box(0, y, WIDE, 10, 0, "rgb(255 255 255 / .05)");
  for (const [x, y, w, h] of hole.sand ?? []) {
    box(x, y, w, h, 5, "#e8cc85");
    for (let i = 0; i < w * h * 0.06; i++)
      disc(
        x + 2 + ((i * 7.31) % (w - 4)),
        y + 2 + ((i * 3.77) % (h - 4)),
        0.35,
        "#c9a75c",
      );
  }
  for (const [x, y, w, h] of hole.water ?? []) {
    box(x, y, w, h, 5, "#2f86c4");
    g.strokeStyle = "rgb(255 255 255 / .55)";
    g.lineWidth = 0.7;
    g.lineCap = "round";
    for (let j = y + 5; j < y + h - 3; j += 7)
      for (let i = x + 4 + ((j - y) % 5); i < x + w - 8; i += 13) {
        g.beginPath();
        g.moveTo(i, j);
        g.quadraticCurveTo(i + 2, j - 1.8, i + 4, j);
        g.stroke();
      }
  }
  for (const [x, y, w, h, ax, ay] of hole.slopes ?? []) {
    box(x, y, w, h, 0, "rgb(20 60 20 / .25)");
    const d = Math.hypot(ax, ay),
      ux = ax / d,
      uy = ay / d;
    g.strokeStyle = "rgb(255 255 255 / .6)";
    g.lineWidth = 1.2;
    g.lineCap = "round";
    g.lineJoin = "round";
    for (let j = y + 8; j < y + h - 4; j += 14)
      for (let i = x + 9; i < x + w - 6; i += 18) {
        g.beginPath();
        g.moveTo(i - ux * 2 - uy * 3, j - uy * 2 + ux * 3);
        g.lineTo(i + ux * 2, j + uy * 2);
        g.lineTo(i - ux * 2 + uy * 3, j - uy * 2 - ux * 3);
        g.stroke();
      }
  }
  // Tempat mulai dan lubang
  box(hole.tee[0] - 7, hole.tee[1] - 4, 14, 8, 2, "#2c7a3a");
  disc(hole.cup[0], hole.cup[1], CUP + 1, "#d9f0c4");
  disc(hole.cup[0], hole.cup[1], CUP, "#12240f");
  g.lineCap = "round";
  for (const [ax, ay, bx, by] of hole.walls ?? []) {
    const line = (w: number, c: string, dx: number) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(ax + dx, ay + dx);
      g.lineTo(bx + dx, by + dx);
      g.stroke();
    };
    line(3, "rgb(0 30 0 / .35)", 1);
    line(2.6, "#a8692d", 0);
    line(0.8, "#d99a52", -0.3);
  }
  for (const [x, y, r] of hole.bumpers ?? []) {
    disc(x + 1, y + 1.4, r, "rgb(0 30 0 / .35)");
    disc(x, y, r, "#fff6e2");
    disc(x, y, r * 0.78, "#e23b2e");
    disc(x - r * 0.28, y - r * 0.3, r * 0.22, "rgb(255 255 255 / .8)");
  }
  // Bendera di samping lubang supaya tidak menutupi bola
  g.strokeStyle = "#f4f4f4";
  g.lineWidth = 0.8;
  g.beginPath();
  g.moveTo(hole.cup[0], hole.cup[1]);
  g.lineTo(hole.cup[0], hole.cup[1] - 15);
  g.stroke();
  g.fillStyle = "#e23b2e";
  g.beginPath();
  g.moveTo(hole.cup[0], hole.cup[1] - 15);
  g.lineTo(hole.cup[0] + 8, hole.cup[1] - 12);
  g.lineTo(hole.cup[0], hole.cup[1] - 9);
  g.fill();
  if (aim) {
    const { x, y, dx, dy, pull, ghost } = aim,
      end = sight(hole, x, y, dx, dy, 14 + pull * 46);
    g.globalAlpha = ghost ? 0.55 : 1;
    g.strokeStyle = "#fff";
    g.lineWidth = 0.8;
    g.setLineDash([2, 2]);
    g.beginPath();
    g.moveTo(x + dx * (BALL + 2), y + dy * (BALL + 2));
    g.lineTo(end.x, end.y);
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = `hsl(${50 - pull * 50} 95% 55%)`;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x - dx * (BALL + 1.5), y - dy * (BALL + 1.5));
    g.lineTo(x - dx * (BALL + 2 + pull * 18), y - dy * (BALL + 2 + pull * 18));
    g.stroke();
    g.globalAlpha = 1;
  }
  for (const d of [...dots].sort((a, b) => Number(a.mine) - Number(b.mine))) {
    if (d.gone) continue;
    disc(d.x + 0.7, d.y + 1, BALL, "rgb(0 30 0 / .4)");
    g.globalAlpha = d.mine ? 1 : 0.85;
    disc(d.x, d.y, BALL, d.color);
    disc(d.x - 0.6, d.y - 0.7, 0.55, "rgb(255 255 255 / .85)");
    g.strokeStyle = d.mine ? "#fff" : "rgb(0 0 0 / .45)";
    g.lineWidth = d.mine ? 0.8 : 0.4;
    g.beginPath();
    g.arc(d.x, d.y, BALL, 0, 7);
    g.stroke();
    g.fillStyle = "#fff";
    g.strokeStyle = "rgb(0 0 0 / .65)";
    g.lineWidth = 1;
    g.font = "700 4px 'Bricolage Grotesque Variable', sans-serif";
    g.textAlign = "center";
    g.strokeText(d.name, d.x, d.y - 3.6);
    g.fillText(d.name, d.x, d.y - 3.6);
    g.globalAlpha = 1;
  }
}

export function Golf({ view, game }: { view: RoomView; game: GolfView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [aim, setAim] = useState<{ angle: number; pull: number } | null>(null);
  const [shown, setShown] = useState(game);
  const played = useRef(game.volleys);
  /** Selama pukulan diputar: lubang dan posisi bola yang sedang digambar */
  const live = useRef<{
    hole: number;
    at: Map<string, { x: number; y: number; gone: boolean }>;
  } | null>(null);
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
      if (e.t !== "golf") return;
      const hole = HOLES[e.hole];
      const runs = e.shots.map((s) => ({
        s,
        ...simulate(hole, s.x, s.y, s.vx, s.vy),
        next: 0,
      }));
      const at = new Map(
        shown.hole === e.hole
          ? shown.players.map((p) => [p.id, { x: p.x, y: p.y, gone: p.holed }])
          : [],
      );
      for (const { s } of runs) at.set(s.p, { x: s.x, y: s.y, gone: false });
      live.current = { hole: e.hole, at };
      redraw.current();
      if (runs.length)
        fx((tone, noise) => {
          noise(0, 1600, 0.03, 0.55, 1.5);
          tone(0, 600, 0.05, 0.2, "triangle", 300);
        });
      const longest = Math.max(0, ...runs.map((r) => r.path.length));
      await new Promise<void>((done) => {
        const t0 = performance.now();
        const tick = () => {
          const f = ((performance.now() - t0) * 60) / 1000;
          if (document.hidden || !alive.current) return done();
          for (const r of runs) {
            const i = Math.min(r.path.length - 1, Math.floor(f)),
              j = Math.min(r.path.length - 1, i + 1),
              t = f - Math.floor(f),
              [ax, ay] = r.path[i],
              [bx, by] = r.path[j];
            at.set(r.s.p, {
              x: ax + (bx - ax) * t,
              y: ay + (by - ay) * t,
              gone: r.holed && i === r.path.length - 1,
            });
            for (
              ;
              r.next < r.knocks.length && r.knocks[r.next].at <= f;
              r.next++
            )
              sounds(r.knocks[r.next]);
          }
          redraw.current();
          // Sebentar menunggu di akhir supaya hasilnya sempat terlihat
          if (f >= longest + 40) return done();
          requestAnimationFrame(tick);
        };
        tick();
      });
      played.current = e.no;
      // Bola yang kecebur muncul lagi di tempat semula
      for (const r of runs)
        if (r.water) at.set(r.s.p, { x: r.s.x, y: r.s.y, gone: false });
    },
    () => {
      played.current = game.volleys;
    },
  );
  const moving = busy || played.current < game.volleys;
  const me = game.players.find((p) => p.id === view.you);
  const mine = !moving && !game.winner && game.waiting.includes(view.you);
  const canAim =
    !moving && !game.winner && !!me && !me.holed && (mine || !!game.shot);

  useEffect(() => {
    if (!moving) {
      live.current = null;
      setShown(game);
    }
  }, [moving, game]);
  useEffect(() => {
    setAim(null);
  }, [game.volleys]);

  const seat = (id: string) => view.seats.find((s) => s.id === id);
  const colorOf = (id: string) =>
    COLORS[game.players.findIndex((p) => p.id === id) % COLORS.length];
  const table = moving ? shown : game;

  redraw.current = () => {
    const el = canvas.current,
      g = el?.getContext("2d");
    if (!el || !g) return;
    const anim = live.current;
    const hole = HOLES[anim ? anim.hole : table.hole];
    const dots = table.players.map((p) => {
      const at = anim?.at.get(p.id) ?? { x: p.x, y: p.y, gone: p.holed };
      // Di tempat mulai semua bola menumpuk, jadi namanya belum ditulis
      const crowded =
        Math.abs(at.x - hole.tee[0]) < 4 && Math.abs(at.y - hole.tee[1]) < 4;
      return {
        ...at,
        color: colorOf(p.id),
        mine: p.id === view.you,
        name:
          p.id === view.you || crowded
            ? ""
            : (seat(p.id)?.name ?? "").slice(0, 7),
      };
    });
    let line = null;
    if (canAim && me) {
      if (aim)
        line = {
          x: me.x,
          y: me.y,
          dx: Math.cos(aim.angle),
          dy: Math.sin(aim.angle),
          pull: aim.pull,
          ghost: false,
        };
      else if (game.shot) {
        const [vx, vy] = game.shot,
          s = Math.hypot(vx, vy);
        line = {
          x: me.x,
          y: me.y,
          dx: vx / s,
          dy: vy / s,
          pull:
            clamp(0, (s - MIN_POWER) / (MAX_POWER - MIN_POWER), 1) ** (1 / 1.4),
          ghost: true,
        };
      }
    }
    paint(g, el, hole, dots, line);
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

  const putt = (angle: number, pull: number) => {
    const s = speedOf(pull);
    act({ t: "putt", vx: Math.cos(angle) * s, vy: Math.sin(angle) * s });
    setAim(null);
  };
  // Tarik ke arah berlawanan lalu lepas, mulai dari mana saja
  const grip = useRef<{ x: number; y: number } | null>(null);
  const pulled = (e: PointerEvent) => {
    const g = grip.current!,
      dx = g.x - e.clientX,
      dy = g.y - e.clientY,
      len = Math.hypot(dx, dy);
    return len < 18
      ? null
      : {
          angle: Math.atan2(dy, dx),
          pull: clamp(0, (len - 18) / Math.min(180, innerWidth * 0.45), 1),
        };
  };
  const down = (e: PointerEvent) => {
    if (moving || game.winner) return;
    if (!canAim)
      return oops(
        me?.holed
          ? "Bolamu sudah masuk. Tunggu yang lain"
          : "Tunggu yang lain selesai",
      );
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { x: e.clientX, y: e.clientY };
  };
  const move = (e: PointerEvent) => {
    if (grip.current && canAim) setAim(pulled(e));
  };
  const up = (e: PointerEvent) => {
    if (!grip.current || !canAim) return void (grip.current = null);
    const p = pulled(e);
    grip.current = null;
    // Jari kembali ke titik awal = batal
    if (p) putt(p.angle, p.pull);
    else setAim(null);
  };
  const keys = (e: KeyboardEvent) => {
    if (!canAim) return;
    const now = aim ?? { angle: -Math.PI / 2, pull: 0.5 };
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setAim({
        ...now,
        angle:
          now.angle +
          (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 0.004 : 0.03),
      });
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      setAim({
        ...now,
        pull: clamp(0, now.pull + (e.key === "ArrowUp" ? 0.05 : -0.05), 1),
      });
    } else if ((e.key === "Enter" || e.key === " ") && aim) {
      e.preventDefault();
      putt(aim.angle, aim.pull);
    } else if (e.key === "Escape") setAim(null);
  };

  const waiting = game.waiting
    .filter((id) => id !== view.you)
    .map((id) => seat(id)?.name);
  const status = game.winner
    ? "Permainan selesai"
    : moving
      ? ""
      : aim
        ? `Tenaga ${Math.round(aim.pull * 100)}%`
        : mine
          ? "Tarik lalu lepas untuk memukul"
          : me?.holed
            ? "Bolamu masuk!"
            : waiting.length
              ? `Menunggu ${waiting.join(", ")}`
              : "";
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="bola sasaran golf">
        <TopBar view={view} />
        <div className="ss-head">
          <strong>
            Lubang {table.no}/{table.holes} · {HOLES[table.hole].name}
          </strong>
          {!moving && !game.winner && <Timer game={game} />}
        </div>
        <ul className="gf-players">
          {table.players.map((p) => (
            <li
              key={p.id}
              data-seat={p.id}
              className={p.id === view.you ? "you" : ""}
              style={{ "--c": colorOf(p.id) } as CSSProperties}
            >
              <i aria-hidden="true" />
              <span>
                {seat(p.id)?.name}
                {away(seat(p.id))}
              </span>
              <b>{p.total}</b>
              <small>
                {p.holed
                  ? "masuk"
                  : !moving && !game.waiting.includes(p.id) && !game.winner
                    ? "siap"
                    : `pukulan ${p.strokes}`}
              </small>
            </li>
          ))}
        </ul>
        <div className={`bo-stage${canAim ? " mine" : ""}`}>
          <canvas
            ref={canvas}
            tabIndex={0}
            role="application"
            aria-label="Lapangan mini golf. Tarik lalu lepas untuk memukul. Lewat keyboard: panah kiri dan kanan memutar bidikan, atas dan bawah mengatur tenaga, Enter memukul."
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => {
              grip.current = null;
              setAim(null);
            }}
            onKeyDown={keys}
          />
        </div>
        <div className="bo-say" aria-live="polite">
          <strong>{status}</strong>
          <span>
            {!moving &&
              (game.shot && !aim && game.waiting.length
                ? "Masih bisa diganti sebelum semua siap"
                : lastLine(view) === "Ronde dimulai"
                  ? "Semua memukul bersamaan"
                  : lastLine(view))}
          </span>
        </div>
      </div>
    </Frame>
  );
}
