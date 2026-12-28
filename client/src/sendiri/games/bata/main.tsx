import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Box, Tips } from "../../../panduan";
import { useSize } from "../../ukuran";
import {
  angka,
  buzz,
  finish,
  Frame,
  fx,
  load,
  play,
  Result,
  RUN,
  save,
  stats,
} from "../../kit";
import {
  BH,
  BW,
  cleared,
  COLS,
  fresh,
  H,
  launch,
  move,
  okRun,
  paddle,
  PY,
  R,
  step,
  TOP,
  W,
  type Run,
  type Sound,
} from "./rules";
import "./style.css";

const ID = "bata";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Geser lalu lepas",
    body: (
      <>
        <Box title="Kendali" tint="sea">
          <p>
            Geser jari di mana saja untuk menggerakkan papan. Angkat jari untuk
            meluncurkan bola.
          </p>
        </Box>
        <Tips
          items={[
            [
              "move",
              "Membidik",
              "Kena ujung papan, bola memantul miring. Kena tengah, lurus ke atas.",
            ],
            [
              "gift",
              "Bonus",
              "L papan lebar, B bola bertambah, + nyawa tambahan.",
            ],
            [
              "shield",
              "Baja",
              "Bata abu-abu tidak bisa pecah dan tidak perlu.",
            ],
          ]}
        />
      </>
    ),
  },
];
const NOISE: Record<Sound, () => void> = {
  papan: () => fx((tone) => tone(0, 300, 0.07, 0.16, "triangle")),
  bata: () => fx((tone) => tone(0, 640, 0.06, 0.12, "square", 880)),
  baja: () => fx((_, noise) => noise(0, 2600, 0.05, 0.14)),
  bonus: () => play("coin"),
  jatuh: () => {
    play("bad");
    buzz(80);
  },
};
const COLOR = ["", "#35b866", "#f2a01e", "", "", "", "", "", "", "#8c97a8"];

export default function Main() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef<Run>(null as unknown as Run);
  run.current ??= load(ID, RUN, okRun) ?? fresh();
  const [hud, setHud] = useState(() => ({
    score: run.current.score,
    lives: run.current.lives,
    level: run.current.level,
    ready: true,
  }));
  const [end, setEnd] = useState<{ record: boolean } | null>(null),
    [clear, setClear] = useState(false);
  const paused = useRef(false);
  const { ref, w, h } = useSize(),
    s = Math.max(0, Math.min((w - 12) / W, (h - 8) / H));

  const keep = () => {
    if (run.current.lives > 0) save(ID, RUN, run.current);
  };
  useEffect(() => {
    let raf = 0,
      last = performance.now();
    const draw = () => {
      const el = canvas.current,
        r = run.current;
      if (!el || !el.width) return;
      const g = el.getContext("2d")!,
        k = el.width / W;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.fillStyle = "#171b3a";
      g.fillRect(0, 0, W, H);
      r.bricks.forEach((b, i) => {
        if (!b) return;
        const x = (i % COLS) * BW,
          y = TOP + Math.floor(i / COLS) * BH;
        g.fillStyle =
          b === 1
            ? ["#e5533a", "#f2a01e", "#ffd34d", "#35b866", "#4ab2f0"][
                Math.floor(i / COLS) % 5
              ]
            : COLOR[b];
        g.beginPath();
        g.roundRect(x + 0.4, y + 0.4, BW - 0.8, BH - 0.8, 1.2);
        g.fill();
        if (b === 2) {
          g.strokeStyle = "#fff";
          g.lineWidth = 0.7;
          g.stroke();
        }
      });
      for (const d of r.drops) {
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(d.x, d.y, 3.2, 0, 7);
        g.fill();
        g.fillStyle = "#171b3a";
        g.font = "800 4.5px sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(
          d.k === "lebar" ? "L" : d.k === "banyak" ? "B" : "+",
          d.x,
          d.y + 0.2,
        );
      }
      g.fillStyle = "#4ab2f0";
      g.beginPath();
      g.roundRect(r.px - paddle(r) / 2, PY, paddle(r), 4, 2);
      g.fill();
      g.fillStyle = "#fff";
      for (const b of r.balls) {
        g.beginPath();
        g.arc(b.x, b.y, R, 0, 7);
        g.fill();
      }
    };
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const r = run.current;
      if (!paused.current && !document.hidden) {
        const sounds = step(r, dt);
        [...new Set(sounds)].forEach((x) => NOISE[x]());
        if (
          sounds.some((x) => x === "bata" || x === "jatuh" || x === "bonus")
        ) {
          setHud({
            score: r.score,
            lives: r.lives,
            level: r.level,
            ready: r.ready,
          });
          if (r.lives <= 0) {
            paused.current = true;
            setEnd(finish(ID, { score: r.score }));
          } else if (cleared(r)) {
            paused.current = true;
            play("win");
            setClear(true);
            run.current = fresh(r.level + 1, r.score + r.lives * 100, r.lives);
            keep();
          } else if (sounds.includes("jatuh")) keep();
        }
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const hide = () => {
      if (document.hidden) keep();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", hide);
      if (run.current.lives > 0 && !run.current.ready) keep();
    };
  }, []);

  /** Papan mengikuti geseran jari, bukan melompat ke jari */
  const drag = useRef<{ x: number; px: number } | null>(null);
  const down = (e: PointerEvent) => {
    if (paused.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, px: run.current.px };
  };
  const at = (e: PointerEvent) => {
    if (paused.current) return;
    if (drag.current)
      move(
        run.current,
        drag.current.px + ((e.clientX - drag.current.x) / s) * 1.3,
      );
    else if (e.pointerType === "mouse")
      move(
        run.current,
        (e.clientX - canvas.current!.getBoundingClientRect().left) / s,
      );
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    launch(run.current);
    setHud((x) => ({ ...x, ready: false }));
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (paused.current) return;
      if (e.key === " ") {
        e.preventDefault();
        launch(run.current);
        setHud((x) => ({ ...x, ready: false }));
      }
      const d = e.key === "ArrowLeft" ? -8 : e.key === "ArrowRight" ? 8 : 0;
      if (d) {
        e.preventDefault();
        move(run.current, run.current.px + d);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const again = () => {
    run.current = fresh();
    save(ID, RUN, null);
    setHud({ score: 0, lives: run.current.lives, level: 1, ready: true });
    setEnd(null);
    setClear(false);
    paused.current = false;
  };
  const next = () => {
    const r = run.current;
    setHud({ score: r.score, lives: r.lives, level: r.level, ready: true });
    setClear(false);
    paused.current = false;
  };
  const dpr = Math.min(2, devicePixelRatio);
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={again}
      ask={hud.score > 0 && !end}
      onHold={() => {
        drag.current = null;
      }}
      nums={[
        { label: "Skor", value: angka(hud.score) },
        { label: "Level", value: hud.level },
        { label: "Nyawa", value: hud.lives },
        {
          label: "Terbaik",
          value: angka(Math.max(hud.score, stats(ID).best ?? 0)),
        },
      ]}
    >
      <div
        className="bt-fit"
        ref={ref}
        onPointerDown={down}
        onPointerMove={at}
        onPointerUp={up}
        onPointerCancel={() => (drag.current = null)}
      >
        <canvas
          ref={canvas}
          width={Math.round(W * s * dpr)}
          height={Math.round(H * s * dpr)}
          style={{ width: W * s, height: H * s }}
          role="img"
          aria-label={`Lapangan Pecah Bata, level ${hud.level}`}
        />
        {hud.ready && !end && !clear && <p>Geser, lalu angkat jari</p>}
      </div>
      {clear && (
        <Result
          title={`Level ${hud.level} bersih!`}
          score={angka(run.current.score)}
          party
          again="Level berikutnya"
          onAgain={next}
        />
      )}
      {end && (
        <Result
          title="Bolanya habis"
          score={angka(hud.score)}
          record={end.record}
          onAgain={again}
          nums={[{ label: "Sampai level", value: hud.level }]}
        />
      )}
    </Frame>
  );
}
