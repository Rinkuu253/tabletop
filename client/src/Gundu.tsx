import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { GameEvent, GunduView, RoomView } from "../../server/src/protocol";
import {
  EDGE,
  GACO_R,
  isOut,
  LINE,
  MAX_POWER,
  MIN_POWER,
  radius,
  RING,
  sight,
  simulate,
  TALL,
  WIDE,
  type Balls,
  type Knock,
} from "../../server/src/gundu-rules";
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
import "./gundu.css";

/** Warna gaco: kamu merah atau biru menurut kursi */
const GACO = ["#e23b2e", "#2463d6"];
const GLASS = [
  "#1f9e8a",
  "#e8a91c",
  "#8a46c4",
  "#3d9b35",
  "#d65a8c",
  "#d96a17",
  "#2e8fc9",
];
/** Kurva tenaga: pelan di awal supaya sentilan halus gampang diatur */
const speedOf = (t: number) => MIN_POWER + (MAX_POWER - MIN_POWER) * t ** 1.5;

const click = ({ wall, speed }: Knock) =>
  fx((tone, noise) => {
    const loud = Math.min(1, speed / 150);
    if (loud < 0.04) return;
    if (wall) {
      noise(0, 420, 0.05, 0.6 * loud, 1.2);
      return;
    }
    noise(0, 4200 + loud * 1500, 0.015, 0.7 * loud, 1.8);
    tone(
      0,
      2600 + loud * 600 + Math.random() * 200,
      0.05,
      0.28 * loud,
      "sine",
      2100,
    );
  });

interface Scene {
  balls: Balls;
  aim: { dx: number; dy: number; pull: number } | null;
  mine: boolean;
  atLine: boolean;
  turn: number;
}

/** Tanah, kapur, dan gundunya, digambar dalam satuan halaman */
function paint(
  g: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  s: Scene,
) {
  const k = Math.min(canvas.width / WIDE, canvas.height / TALL),
    ox = (canvas.width - WIDE * k) / 2,
    oy = (canvas.height - TALL * k) / 2;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.setTransform(k, 0, 0, k, ox, oy);
  const disc = (
    x: number,
    y: number,
    r: number,
    fill: string | CanvasGradient,
  ) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  g.fillStyle = "#c58f55";
  g.beginPath();
  g.roundRect(0, 0, WIDE, TALL, 5);
  g.fill();
  // Kerikil, letaknya tetap supaya tidak berkedip
  for (let i = 0; i < 150; i++)
    disc(
      3 + ((i * 61.8) % (WIDE - 6)),
      3 + ((i * 37.3) % (TALL - 6)),
      0.25 + (i % 4) * 0.16,
      i % 3 ? "#a8743f" : "#dcb078",
    );
  g.strokeStyle = "#fff6e2";
  g.lineWidth = 0.9;
  g.lineCap = "round";
  g.setLineDash([9, 1.2, 4, 0.8]);
  g.beginPath();
  g.arc(RING.x, RING.y, RING.r, 0, 7);
  g.stroke();
  g.setLineDash([12, 1.5, 5, 1]);
  g.beginPath();
  g.moveTo(EDGE - 3, LINE);
  g.lineTo(WIDE - EDGE + 3, LINE);
  g.stroke();
  g.setLineDash([]);
  if (s.mine && s.atLine && !s.aim) {
    g.fillStyle = "rgb(255 246 226 / .2)";
    g.beginPath();
    g.roundRect(EDGE - 4, LINE - 6, WIDE - EDGE * 2 + 8, 12, 6);
    g.fill();
    g.fillStyle = "#4a2a10";
    g.font = "600 4px 'Bricolage Grotesque Variable', sans-serif";
    g.textAlign = "center";
    g.fillText("ketuk garis untuk pindah tempat", WIDE / 2, LINE + 11);
  }
  const marble = (i: number) => {
    const x = s.balls[i * 2],
      y = s.balls[i * 2 + 1],
      r = radius(i),
      c = i < 2 ? GACO[i] : GLASS[i % GLASS.length];
    disc(x + r * 0.35, y + r * 0.45, r, "rgb(60 30 5 / .35)");
    const shade = g.createRadialGradient(
      x - r * 0.35,
      y - r * 0.4,
      r * 0.1,
      x,
      y,
      r,
    );
    shade.addColorStop(0, "#fff");
    shade.addColorStop(0.28, c);
    shade.addColorStop(1, c);
    disc(x, y, r, shade);
    // Urat di dalam kaca; ikut berputar waktu menggelinding
    const turn = i + (x + y) / r;
    g.strokeStyle = "rgb(255 255 255 / .7)";
    g.lineWidth = r * 0.24;
    g.beginPath();
    g.ellipse(x, y, r * 0.66, r * 0.24, turn, 0.3, 2.6);
    g.stroke();
    g.strokeStyle = i < 2 ? "#fff" : "rgb(0 0 0 / .35)";
    g.lineWidth = i < 2 ? 0.6 : 0.3;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.stroke();
    disc(x - r * 0.38, y - r * 0.42, r * 0.2, "#fff");
  };
  for (let i = s.balls.length / 2 - 1; i >= 0; i--)
    if (!isOut(s.balls, i)) marble(i);
  if (s.mine && !isOut(s.balls, s.turn)) {
    const x = s.balls[s.turn * 2],
      y = s.balls[s.turn * 2 + 1];
    g.strokeStyle = "#fff";
    g.lineWidth = 0.6;
    g.setLineDash([1.6, 1.6]);
    g.beginPath();
    g.arc(x, y, GACO_R + 2.2, 0, 7);
    g.stroke();
    g.setLineDash([]);
    if (s.aim) {
      const { dx, dy, pull } = s.aim,
        look = sight(s.balls, s.turn, dx, dy);
      g.strokeStyle = "rgb(255 255 255 / .85)";
      g.lineWidth = 0.7;
      g.setLineDash([2, 2]);
      g.beginPath();
      g.moveTo(x + dx * (GACO_R + 2.5), y + dy * (GACO_R + 2.5));
      g.lineTo(look.x, look.y);
      g.stroke();
      g.setLineDash([]);
      g.beginPath();
      g.arc(look.x, look.y, GACO_R, 0, 7);
      g.stroke();
      if (look.ball !== null) {
        const bx = s.balls[look.ball * 2],
          by = s.balls[look.ball * 2 + 1],
          d = Math.hypot(bx - look.x, by - look.y) || 1;
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(bx + ((bx - look.x) / d) * 10, by + ((by - look.y) / d) * 10);
        g.stroke();
      }
      // Jari yang menyentil: di belakang gaco, makin kuat makin jauh
      const back = GACO_R + 3 + pull * 20;
      g.strokeStyle = `hsl(${50 - pull * 50} 95% 55%)`;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(x - dx * (GACO_R + 2), y - dy * (GACO_R + 2));
      g.lineTo(x - dx * back, y - dy * back);
      g.stroke();
    }
  }
}

export function Gundu({ view, game }: { view: RoomView; game: GunduView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [help, setHelp] = useState(false);
  const [aim, setAim] = useState<{ angle: number; pull: number } | null>(null);
  const [x, setX] = useState<number>(RING.x);
  const [shown, setShown] = useState(game);
  const played = useRef(game.shots);
  const live = useRef<Balls>(game.balls);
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
      if (e.t !== "flick") return;
      const who = game.ids.indexOf(e.p),
        { frames, knocks } = simulate(e.from, who, e.vx, e.vy);
      // Penonton melihat dulu gaconya ditaruh sebelum disentil
      const lead = e.p === view.you ? 0 : 450;
      let next = 0;
      live.current = e.from;
      redraw.current();
      fx((tone, noise) => {
        noise(lead / 1000, 1800, 0.03, 0.5, 1.5);
        tone(lead / 1000, 700, 0.05, 0.2, "triangle", 320);
      });
      await new Promise<void>((done) => {
        const t0 = performance.now();
        const tick = () => {
          const f = ((performance.now() - t0 - lead) * 60) / 1000;
          if (document.hidden || !alive.current || f >= frames.length - 1)
            return done();
          if (f >= 0) {
            const i = Math.floor(f),
              a = frames[i],
              b = frames[i + 1],
              t = f - i;
            live.current = a.map((v, k) => v + (b[k] - v) * t);
            for (; next < knocks.length && knocks[next].at <= f; next++)
              click(knocks[next]);
            redraw.current();
          }
          requestAnimationFrame(tick);
        };
        tick();
      });
      played.current = e.no;
    },
    () => {
      played.current = game.shots;
    },
  );
  const moving = busy || played.current < game.shots;
  const mine = game.turn === view.you && !moving;
  const me = game.side,
    turn = game.ids.indexOf(game.turn);

  useEffect(() => {
    if (!moving) {
      setShown(game);
      live.current = game.balls;
      redraw.current();
    }
  }, [moving, game.shots, game.balls.join()]);
  useEffect(() => {
    setAim(null);
  }, [mine, game.shots]);

  /** Halaman seperti yang terlihat sekarang: gaco yang di garis mengikuti pilihan tempatmu */
  const scene = (): Balls => {
    if (!mine || !game.atLine) return live.current;
    const b = [...game.balls];
    b[turn * 2] = x;
    b[turn * 2 + 1] = LINE;
    return b;
  };
  redraw.current = () => {
    const el = canvas.current,
      g = el?.getContext("2d");
    if (!el || !g) return;
    paint(g, el, {
      balls: scene(),
      aim:
        mine && aim
          ? { dx: Math.cos(aim.angle), dy: Math.sin(aim.angle), pull: aim.pull }
          : null,
      mine,
      atLine: game.atLine,
      turn,
    });
  };
  useEffect(() => {
    redraw.current();
  }, [aim, x, mine, game.shots]);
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

  const flick = (angle: number, pull: number) => {
    const s = speedOf(pull);
    act({
      t: "flick",
      vx: Math.cos(angle) * s,
      vy: Math.sin(angle) * s,
      ...(game.atLine && { x }),
    });
    setAim(null);
  };
  /** Titik halaman yang ditunjuk di layar */
  const ground = (cx: number, cy: number): [number, number] => {
    const r = canvas.current!.getBoundingClientRect(),
      k = Math.min(r.width / WIDE, r.height / TALL);
    return [
      (cx - r.left - (r.width - WIDE * k) / 2) / k,
      (cy - r.top - (r.height - TALL * k) / 2) / k,
    ];
  };
  // Tarik ke arah berlawanan lalu lepas, mulai dari mana saja. Ketukan di garis memindah gaco.
  const grip = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const down = (e: PointerEvent) => {
    if (moving || !game.turn) return;
    if (!mine) return oops("Belum giliran kamu");
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = { x: e.clientX, y: e.clientY, moved: false };
  };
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
  const move = (e: PointerEvent) => {
    if (!grip.current || !mine) return;
    const p = pulled(e);
    if (p) grip.current.moved = true;
    setAim(p);
  };
  const up = (e: PointerEvent) => {
    const g = grip.current;
    if (!g || !mine) return void (grip.current = null);
    const p = pulled(e);
    grip.current = null;
    // Jari kembali ke titik awal = batal
    if (p) return flick(p.angle, p.pull);
    setAim(null);
    const [px, py] = ground(e.clientX, e.clientY);
    if (!g.moved && game.atLine && py > LINE - 14)
      setX(Math.round(clamp(EDGE, px, WIDE - EDGE)));
  };
  const keys = (e: KeyboardEvent) => {
    if (!mine) return;
    const now = aim ?? { angle: -Math.PI / 2, pull: 0.5 };
    if (
      e.altKey &&
      (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
      game.atLine
    ) {
      e.preventDefault();
      return setX((v) =>
        clamp(EDGE, v + (e.key === "ArrowLeft" ? -3 : 3), WIDE - EDGE),
      );
    }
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
      flick(aim.angle, aim.pull);
    } else if (e.key === "Escape") setAim(null);
  };

  const seat = (p: number) => view.seats.find((s) => s.id === game.ids[p]);
  const need = Math.floor(game.total / 2) + 1;
  const team = (p: number) => {
    const active = !moving && game.turn === game.ids[p];
    return (
      <div
        className={`gu-team${active ? " on" : ""}`}
        data-seat={seat(p)?.id}
        style={{ "--g": GACO[p] } as CSSProperties}
      >
        <i className="gu-gaco" aria-hidden="true" />
        <span className="who">
          {seat(p)?.name}
          {away(seat(p))}
        </span>
        <b aria-label={`${shown.got[p]} gundu`}>{shown.got[p]}</b>
        {active && <Timer game={game} />}
      </div>
    );
  };
  const line = lastLine(view),
    power = Math.round((aim?.pull ?? 0) * 100);
  const status = game.winner
    ? "Permainan selesai"
    : moving
      ? ""
      : mine
        ? aim
          ? `Tenaga ${power}%`
          : "Tarik lalu lepas untuk menyentil"
        : game.turn
          ? `Giliran ${seat(turn)?.name}`
          : "";
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="bola gundu">
        <TopBar view={view} />
        <div className="gu-score">
          {team(me)}
          <button
            type="button"
            className="gu-goal"
            aria-expanded={help}
            onClick={() => setHelp(!help)}
          >
            <small>Butuh</small>
            <b>{need}</b>
            <small>Aturan</small>
          </button>
          {team(1 - me)}
        </div>
        <div className={`bo-stage${mine ? " mine" : ""}`}>
          <canvas
            ref={canvas}
            tabIndex={0}
            role="application"
            aria-label="Halaman gundu. Tarik lalu lepas untuk menyentil. Lewat keyboard: panah kiri dan kanan memutar bidikan, atas dan bawah mengatur tenaga, Enter menyentil, Alt dan panah memindah gaco di garis."
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => {
              grip.current = null;
              setAim(null);
            }}
            onKeyDown={keys}
          />
          {help && (
            <div className="gu-help" onClick={() => setHelp(false)}>
              <ul>
                <li>Gundu yang terpental keluar lingkaran jadi milikmu.</li>
                <li>Kena gaco lawan: rampas 1 gundu darinya.</li>
                <li>
                  Berhasil: dapat satu sentilan lagi, paling banyak 2 per
                  giliran.
                </li>
                <li>
                  Meleset dan gacomu berhenti di dalam lingkaran: kembali ke
                  garis, 1 gundumu balik.
                </li>
                <li>
                  Duluan dapat {need} dari {game.total} gundu menang.
                </li>
              </ul>
              <span>Ketuk untuk menutup</span>
            </div>
          )}
        </div>
        <div className="bo-say" aria-live="polite">
          {status && (
            <>
              <strong>{status}</strong>
              <span>
                {line === "Ronde dimulai"
                  ? `Duluan dapat ${need} gundu menang`
                  : line}
              </span>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}
