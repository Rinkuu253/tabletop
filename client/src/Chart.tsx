// Grafik garis sederhana, satu garis per pemain. Warnanya ikut nomor kursi (--s0 sampai --s5 di style.css).
import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import type { RecapView } from "../../server/src/protocol";

const nice = (span: number) => {
  const raw = span / 4,
    p = 10 ** Math.floor(Math.log10(raw)),
    m = raw / p;
  return Math.max(1, (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p);
};

export function LineChart({
  chart,
  players,
  rounds,
  unit = "",
}: {
  /** Putaran tiap titik, kalau tidak dicatat tiap putaran */ rounds?: number[];
  unit?: string;
  chart: NonNullable<RecapView["chart"]>;
  players: { name: string; seat: number }[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [at, setAt] = useState<number | null>(null);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) =>
      setW(Math.max(240, e.contentRect.width)),
    );
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const { lines } = chart,
    n = lines[0].length,
    all = lines.flat(),
    counted = chart.x === "Putaran";
  const lo0 = Math.min(0, ...all),
    hi0 = Math.max(1, ...all),
    step = nice(hi0 - lo0),
    lo = Math.floor(lo0 / step) * step,
    hi = Math.ceil(hi0 / step) * step;
  const h = 250,
    top = 14,
    bottom = 30,
    left =
      14 +
      Math.max(String(hi).length, String(lo).length) * 8 +
      unit.length * 10;
  const y = (v: number) =>
    top + (1 - (v - lo) / (hi - lo)) * (h - top - bottom);
  // Nama di ujung garis hanya kalau cukup renggang; keterangan warna di atas selalu ada
  const ends = lines.map((l) => y(l[n - 1])),
    apart = ends.every((a, i) =>
      ends.every((b, j) => i === j || Math.abs(a - b) >= 16),
    ),
    named = apart && w > 480 && lines.length <= 4;
  const right = named
    ? 14 + Math.max(...players.map((p) => p.name.length)) * 8.4
    : 14;
  const x = (i: number) =>
    left + (n > 1 ? (i / (n - 1)) * (w - left - right) : 0);
  const move = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    setAt(
      Math.max(
        0,
        Math.min(
          n - 1,
          Math.round(
            ((e.clientX - r.left - left) / (w - left - right)) * (n - 1),
          ),
        ),
      ),
    );
  };
  const key = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) {
      e.preventDefault();
      setAt((k) => Math.max(0, Math.min(n - 1, (k ?? n - 1) + d)));
    }
  };
  const ticks = Array.from(
    { length: Math.round((hi - lo) / step) + 1 },
    (_, i) => lo + i * step,
  );
  const marks = counted
    ? Array.from({ length: n }, (_, i) => i).filter(
        (i) => i % Math.max(1, Math.ceil(n / 8)) === 0,
      )
    : [];
  const name = (i: number) =>
    rounds
      ? `Putaran ${rounds[i]}`
      : !counted
        ? i === 0
          ? "Awal"
          : i === n - 1
            ? "Akhir"
            : `${Math.round((i / (n - 1)) * 100)}% jalan`
        : i === 0
          ? "Awal"
          : `Putaran ${i} selesai`;
  return (
    <figure className="chart">
      <figcaption>
        <b>{chart.label}</b>
        <span className="keys">
          {players.map((p) => (
            <span key={p.seat}>
              <i style={{ background: `var(--s${p.seat})` }} />
              {p.name}
            </span>
          ))}
        </span>
      </figcaption>
      <div
        ref={box}
        className="plot"
        tabIndex={0}
        role="img"
        aria-label={`Grafik ${chart.label}. Di akhir: ${players.map((p, i) => `${p.name} ${lines[i][n - 1]}`).join(", ")}`}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={() => setAt(null)}
        onKeyDown={key}
        onBlur={() => setAt(null)}
      >
        <svg width={w} height={h} aria-hidden="true">
          {ticks.map((t) => (
            <g key={t}>
              <path d={`M${left} ${y(t)}H${w - right}`} className="grid" />
              <text x={left - 7} y={y(t) + 4} textAnchor="end">
                {t}
                {unit}
              </text>
            </g>
          ))}
          {marks.map((i) => (
            <text key={i} x={x(i)} y={h - 9} textAnchor="middle">
              {rounds ? rounds[i] : i}
            </text>
          ))}
          {!counted && (
            <>
              <text x={left} y={h - 9}>
                Awal
              </text>
              <text x={w - right} y={h - 9} textAnchor="end">
                Akhir
              </text>
            </>
          )}
          {at !== null && (
            <path d={`M${x(at)} ${top}V${h - bottom}`} className="cross" />
          )}
          {lines.map((l, k) => (
            <path
              key={k}
              d={l
                .map(
                  (v, i) =>
                    `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`,
                )
                .join("")}
              className="line"
              style={{ stroke: `var(--s${players[k].seat})` }}
            />
          ))}
          {lines.map((l, k) => {
            const i = at ?? n - 1;
            return (
              <circle
                key={k}
                cx={x(i)}
                cy={y(l[i])}
                r="4.500"
                className="end"
                style={{ fill: `var(--s${players[k].seat})` }}
              />
            );
          })}
          {named &&
            players.map((p, k) => (
              <text key={k} x={w - right + 10} y={ends[k] + 5} className="name">
                {p.name}
              </text>
            ))}
        </svg>
        {at !== null && (
          <div
            className="tip-box"
            style={
              x(at) > w / 2 ? { right: w - x(at) + 12 } : { left: x(at) + 12 }
            }
          >
            <b>{name(at)}</b>
            {players
              .map((p, k) => ({ p, v: lines[k][at] }))
              .sort((a, b) => b.v - a.v)
              .map(({ p, v }) => (
                <span key={p.seat}>
                  <i style={{ background: `var(--s${p.seat})` }} />
                  {p.name}
                  <em>
                    {v}
                    {unit}
                  </em>
                </span>
              ))}
          </div>
        )}
      </div>
      {counted && <p className="axis">Putaran</p>}
    </figure>
  );
}
