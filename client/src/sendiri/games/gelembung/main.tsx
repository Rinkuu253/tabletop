import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Box, Tips } from "../../../panduan";
import { useSize } from "../../ukuran";
import {
  angka,
  buzz,
  calm,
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
  aim,
  centre,
  every,
  fresh,
  GUN,
  H,
  okRun,
  R,
  ROW,
  ROWS,
  shoot,
  W,
  type Run,
  type Shot,
} from "./rules";
import "./style.css";

const ID = "gelembung";
const COLOR = ["", "#e5533a", "#4ab2f0", "#ffd34d", "#35b866", "#a867d9"];
/** Tanda di tengah, supaya warnanya tetap bisa dibedakan */
const MARK = [
  "",
  "M-2.2 0h4.4",
  "M0-2.2v4.4",
  "M-2.2 0h4.4M0-2.2v4.4",
  "M-1.8-1.8l3.6 3.6",
  "M0 0h.1",
];
const Bubble = ({
  c,
  x,
  y,
  cls = "",
}: {
  c: number;
  x: number;
  y: number;
  cls?: string;
}) => (
  <g
    className={cls}
    style={{ "--x": `${x}px`, "--y": `${y}px` } as CSSProperties}
    transform={`translate(${x} ${y})`}
  >
    <g>
      <circle r={R - 0.35} fill={COLOR[c]} stroke="#10141c" strokeWidth=".6" />
      <circle cx="-2" cy="-2.2" r="1.4" fill="#fff" opacity=".75" />
      <path
        d={MARK[c]}
        stroke="#10141c"
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
        opacity=".55"
      />
    </g>
  </g>
);
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Bidik dan lepas",
    body: (
      <>
        <Box title="Kendali" tint="sea">
          <p>
            Tahan lalu geser untuk membidik, angkat jari untuk menembak. Peluru
            bisa memantul di dinding.
          </p>
        </Box>
        <Tips
          items={[
            ["yes", "Tiga sewarna", "Langsung pecah."],
            [
              "gift",
              "Jatuhkan",
              "Gelembung yang kehilangan pegangan ikut jatuh, poinnya dua kali.",
            ],
            [
              "warn",
              "Baris turun",
              "Tiap beberapa tembakan ada baris baru. Jangan sampai menyentuh garis merah.",
            ],
            ["swap", "Tukar", "Pakai gelembung berikutnya kalau lebih cocok."],
          ]}
        />
      </>
    ),
  },
];

export default function Main() {
  const [run, setRun] = useState<Run>(() => load(ID, RUN, okRun) ?? fresh());
  const [angle, setAngle] = useState<number | null>(null);
  const [fly, setFly] = useState<{ x: number; y: number; c: number } | null>(
    null,
  );
  const [fx2, setFx] = useState<
    Pick<Shot, "popped" | "fell"> & { odd: number; key: number }
  >({ popped: [], fell: [], odd: 0, key: 0 });
  const [end, setEnd] = useState<{ record: boolean } | null>(null);
  const { ref, w, h } = useSize(),
    s = Math.max(0, Math.min((w - 12) / W, (h - 8) / H));
  const svg = useRef<SVGSVGElement>(null),
    raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const to = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * W,
      y = ((e.clientY - r.top) / r.height) * H;
    return Math.max(
      -Math.PI + 0.17,
      Math.min(-0.17, Math.atan2(Math.min(y, GUN.y - 3) - GUN.y, x - GUN.x)),
    );
  };
  const land = (cell: [number, number]) => {
    const r = shoot(run, cell);
    setFly(null);
    setRun(r.run);
    setFx((f) => ({
      popped: r.popped,
      fell: r.fell,
      odd: run.odd,
      key: f.key + 1,
    }));
    if (r.popped.length) {
      play(r.fell.length ? "win" : "coin");
      buzz(r.fell.length ? [20, 30, 40] : 20);
    } else fx((tone) => tone(0, 220, 0.08, 0.14, "triangle"));
    if (r.over) {
      setEnd(finish(ID, { score: r.run.score }));
      play("lose");
    } else save(ID, RUN, r.run);
  };
  const fire = (a: number) => {
    setAngle(null);
    if (fly || end) return;
    const { path, cell } = aim(run, a),
      target = centre(run.odd, ...cell),
      pts = [...path.slice(0, -1), target];
    const lens = pts
        .slice(1)
        .map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])),
      total = lens.reduce((x, y) => x + y, 0);
    play("hit");
    if (calm()) return land(cell);
    const from = performance.now();
    const tick = (now: number) => {
      let d = ((now - from) / 1000) * 330;
      if (d >= total) return land(cell);
      let i = 0;
      while (d > lens[i]) d -= lens[i++];
      setFly({
        x: pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * d) / lens[i],
        y: pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * d) / lens[i],
        c: run.now,
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const swap = () => {
    if (fly || end) return;
    const next = { ...run, now: run.next, next: run.now };
    setRun(next);
    save(ID, RUN, next);
    play("card");
  };
  const key = (e: KeyboardEvent) => {
    const d = e.key === "ArrowLeft" ? -0.04 : e.key === "ArrowRight" ? 0.04 : 0,
      a = angle ?? -Math.PI / 2;
    if (d) {
      e.preventDefault();
      setAngle(Math.max(-Math.PI + 0.17, Math.min(-0.17, a + d)));
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      fire(a);
    }
  };
  const again = () => {
    cancelAnimationFrame(raf.current);
    setFly(null);
    setEnd(null);
    setRun(fresh());
    setFx({ popped: [], fell: [], odd: 0, key: 0 });
    save(ID, RUN, null);
  };
  const guide = angle !== null && !fly && !end ? aim(run, angle) : null;
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={again}
      ask={run.shots > 0 && !end}
      onHold={() => setAngle(null)}
      nums={[
        { label: "Skor", value: angka(run.score) },
        {
          label: "Baris turun",
          value: `${every(run.shots + 1) - (run.shots % every(run.shots + 1))} lagi`,
        },
        {
          label: "Terbaik",
          value: angka(Math.max(run.score, stats(ID).best ?? 0)),
        },
      ]}
      tools={
        !end && (
          <button className="btn" onClick={swap}>
            Tukar gelembung
          </button>
        )
      }
    >
      <div className="gl-fit" ref={ref}>
        <svg
          ref={svg}
          className="gl"
          viewBox={`0 0 ${W} ${H}`}
          width={W * s}
          height={H * s}
          tabIndex={0}
          role="application"
          aria-label="Papan gelembung. Panah kiri kanan membidik, spasi menembak."
          onPointerDown={(e) => {
            if (fly || end) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setAngle(to(e));
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) setAngle(to(e));
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) fire(to(e));
          }}
          onPointerCancel={() => setAngle(null)}
          onKeyDown={key}
        >
          <path
            d={`M0 ${(ROWS - 1) * ROW + R - ROW / 2}H${W}`}
            className="gl-limit"
          />
          {run.grid.flatMap((row, y) =>
            row.map(
              (c, x) =>
                c > 0 && (
                  <Bubble
                    key={`${x},${y}`}
                    c={c}
                    x={centre(run.odd, x, y)[0]}
                    y={centre(run.odd, x, y)[1]}
                  />
                ),
            ),
          )}
          <g key={fx2.key}>
            {fx2.popped.map(([x, y, c]) => (
              <Bubble
                key={`p${x},${y}`}
                cls="gl-pop"
                c={c}
                x={centre(fx2.odd, x, y)[0]}
                y={centre(fx2.odd, x, y)[1]}
              />
            ))}
            {fx2.fell.map(([x, y, c]) => (
              <Bubble
                key={`f${x},${y}`}
                cls="gl-fall"
                c={c}
                x={centre(fx2.odd, x, y)[0]}
                y={centre(fx2.odd, x, y)[1]}
              />
            ))}
          </g>
          {guide && (
            <polyline
              className="gl-aim"
              points={guide.path.map((p) => p.join()).join(" ")}
            />
          )}
          {guide && (
            <circle
              className="gl-ghost"
              cx={centre(run.odd, ...guide.cell)[0]}
              cy={centre(run.odd, ...guide.cell)[1]}
              r={R - 1}
            />
          )}
          {fly ? (
            <Bubble c={fly.c} x={fly.x} y={fly.y} />
          ) : (
            <Bubble c={run.now} x={GUN.x} y={GUN.y} />
          )}
          <g transform={`translate(${GUN.x + R * 4} ${GUN.y + 1}) scale(.7)`}>
            <Bubble c={run.next} x={0} y={0} />
          </g>
        </svg>
      </div>
      {end && (
        <Result
          title="Gelembungnya sampai bawah"
          score={angka(run.score)}
          record={end.record}
          onAgain={again}
        />
      )}
    </Frame>
  );
}
