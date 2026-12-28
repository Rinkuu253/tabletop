import { Box, Slide, Story, Tips } from "../../../panduan";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as Touch,
} from "react";
import {
  angka,
  buzz,
  finish,
  Frame,
  fx,
  load,
  play as sound,
  Result,
  RUN,
  save,
  stats,
} from "../../kit";
import {
  fits,
  fresh,
  N,
  okRun,
  play,
  put,
  SHAPES,
  size,
  spots,
  stuck,
  type Piece,
  type Run,
} from "./rules";
import "./style.css";

const ID = "balok";
const Blocks = ({ p }: { p: Piece }) => {
  const [w, h] = size(p.s);
  return (
    <span
      className="bl-piece"
      style={{
        width: `calc(var(--c) * ${w})`,
        height: `calc(var(--c) * ${h})`,
      }}
    >
      {SHAPES[p.s].cells.map(([x, y]) => (
        <i
          key={`${x}-${y}`}
          className={`bl b${p.c}`}
          style={{
            left: `calc(var(--c) * ${x})`,
            top: `calc(var(--c) * ${y})`,
          }}
        />
      ))}
    </span>
  );
};
const Pic = ({ rows }: { rows: string[] }) => (
  <div
    className="bl-pic"
    style={{ gridTemplateColumns: `repeat(${rows[0].length}, 26px)` }}
    aria-hidden="true"
  >
    {[...rows.join("")].map((c, i) => (
      <i key={i} className={c === "." ? "" : `bl b${c}`} />
    ))}
  </div>
);
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Penuhi baris, hilang",
    body: (
      <>
        <Box title="Seret balok ke papan" tint="sea">
          <Story
            steps={[
              {
                art: <Pic rows={["11.33322", "1444.2.2", "5555.666"]} />,
                say: (
                  <>
                    <b>Seret</b> balok dari bawah ke papan. Baris bawah kurang
                    satu petak.
                  </>
                ),
                tap: "Isi lubangnya",
              },
              {
                art: <Pic rows={["11.33322", "1444.2.2", "55556666"]} />,
                say: "Barisnya penuh!",
                tap: "Lihat hasilnya",
                sound: "build",
              },
              {
                art: <Pic rows={["........", "11.33322", "1444.2.2"]} />,
                say: "Baris atau kolom yang penuh langsung hilang.",
                sound: "coin",
              },
            ]}
          />
        </Box>
        <Tips
          items={[
            ["gift", "Tiga balok", "Habis, dapat tiga lagi."],
            [
              "no",
              "Tidak bisa diputar",
              "Selesai kalau tidak ada balok yang muat.",
            ],
          ]}
        />
      </>
    ),
  },
  {
    id: "poin",
    name: "Poin",
    line: "Borong garis sekaligus",
    body: (
      <>
        <Box title="Berapa garis sekaligus?" tint="sun">
          <Slide
            label={(n) => (
              <>
                <b>{n} garis</b> hilang sekali taruh
              </>
            )}
            min={1}
            max={4}
            start={2}
          >
            {(n) => (
              <div className="rg-facts wide">
                <span>
                  <b>{[10, 30, 60, 100][n - 1]}</b>poin
                </span>
              </div>
            )}
          </Slide>
        </Box>
        <Tips
          items={[
            [
              "bolt",
              "Kombo",
              "Tiap balok yang menghilangkan garis menaikkan pengali. Putus setelah tiga balok berturut-turut tanpa garis.",
            ],
            ["star", "Papan bersih total", "Bonus 200 poin."],
            ["coin", "Tiap petak", "Yang kamu taruh bernilai 1 poin."],
          ]}
        />
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Sisakan ruang",
    body: (
      <Tips
        items={[
          [
            "grid",
            "Jaga ruang",
            "Selalu sisakan 3x3 dan satu jalur lurus 5 petak.",
          ],
          [
            "eye",
            "Lihat ketiganya",
            "Sebelum menaruh yang pertama. Hampir selalu ada urutan yang memuat semua.",
          ],
          ["warn", "Jangan bolong", "Lubang satu petak di tengah itu racun."],
          [
            "goal",
            "Tidak mau menyeret?",
            "Ketuk baloknya, lalu ketuk petaknya.",
          ],
        ]}
      />
    ),
  },
];

export default function Main() {
  const [run, setRun] = useState<Run>(() => load(ID, RUN, okRun) ?? fresh());
  const [best, setBest] = useState(() => stats(ID).best ?? 0);
  const [end, setEnd] = useState<{ record: boolean } | null>(null);
  const [held, setHeld] = useState<number | null>(null),
    [picked, setPicked] = useState<number | null>(null);
  const [aim, setAim] = useState<[number, number] | null>(null);
  const [boom, setBoom] = useState<{
    n: number;
    cells: [number, number][];
    text: string;
    at: [number, number];
  } | null>(null);
  const board = useRef<HTMLDivElement>(null),
    float = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    i: number;
    id: number;
    x: number;
    y: number;
    ox: number;
    oy: number;
    cell: number;
    touch: boolean;
    moved: boolean;
  } | null>(null);
  const over = stuck(run);
  useEffect(() => {
    if (!over || end) return;
    setEnd(finish(ID, { score: run.score }));
    sound("lose");
    buzz([20, 60, 40]);
  }, [over]);

  const drop = (i: number, x: number, y: number) => {
    const p = run.tray[i];
    if (!p || !fits(run.grid, p.s, x, y)) return false;
    const r = play(run, i, x, y);
    setRun(r.run);
    save(ID, RUN, r.run);
    setBest((b) => Math.max(b, r.run.score));
    setPicked(null);
    if (r.lines) {
      const mid = (k: number) =>
        r.gone.reduce((a, c) => a + (k ? Math.floor(c / N) : c % N), 0) /
        r.gone.length;
      setBoom((b) => ({
        n: (b?.n ?? 0) + 1,
        cells: r.gone.map((k) => [k, r.full[k]]),
        text: r.clean
          ? "Bersih! +200"
          : r.run.combo > 1
            ? `Kombo ${r.run.combo}`
            : r.lines > 1
              ? `${r.lines} garis!`
              : `+${r.gain}`,
        at: [mid(0), mid(1)],
      }));
      const f = 330 * 2 ** (Math.min(r.run.combo, 10) / 12);
      fx((tone, noise) => {
        for (let k = 0; k <= Math.min(r.lines + 1, 4); k++)
          tone(k * 0.07, f * [1, 1.26, 1.5, 2, 2.52][k], 0.2, 0.18, "triangle");
        noise(0, 2600, 0.2, 0.14, 0.6);
      });
      buzz(r.lines > 1 ? [15, 30, 30] : 20);
    } else {
      fx((tone, noise) => {
        tone(0, 230, 0.07, 0.22, "triangle", 150);
        noise(0, 800, 0.04, 0.2, 2);
      });
      buzz(8);
    }
    return true;
  };
  const seat = (
    i: number,
    left: number,
    top: number,
    cell: number,
  ): [number, number] | null => {
    const p = run.tray[i]!,
      b = board.current!.getBoundingClientRect(),
      x = (left - b.left) / cell,
      y = (top - b.top) / cell;
    // Petak kosong terdekat yang muat, jadi tidak perlu pas betul
    let hit: [number, number] | null = null,
      near = 0.95;
    for (const [a, c] of spots(run.grid, p.s)) {
      const d = Math.hypot(a - x, c - y);
      if (d < near) {
        near = d;
        hit = [a, c];
      }
    }
    return hit;
  };
  const place = (e: Touch) => {
    const d = drag.current!,
      k = d.touch ? 1.18 : 1;
    // Di layar sentuh baloknya melayang di atas jari dan bergerak sedikit lebih jauh, supaya ujung papan terjangkau satu tangan
    const left = d.ox + (e.clientX - d.x) * k,
      top = d.oy + (e.clientY - d.y) * k;
    float.current!.style.transform = `translate(${left}px, ${top}px)`;
    return seat(d.i, left, top, d.cell);
  };
  const down = (e: Touch, i: number) => {
    const p = run.tray[i];
    if (!p || end || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const cell = board.current!.getBoundingClientRect().width / N,
      [w, h] = size(p.s),
      touch = e.pointerType !== "mouse";
    drag.current = {
      i,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      ox: e.clientX - (w * cell) / 2,
      oy: e.clientY - (touch ? h * cell + 46 : (h * cell) / 2),
      cell,
      touch,
      moved: false,
    };
  };
  const move = (e: Touch) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.moved = true;
      setHeld(d.i);
      setPicked(null);
    }
    const at = place(e);
    setAim((o) => (o?.[0] === at?.[0] && o?.[1] === at?.[1] ? o : at));
  };
  const up = (e: Touch, ok: boolean) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const at = ok && d.moved ? place(e) : null;
    drag.current = null;
    setHeld(null);
    setAim(null);
    if (!d.moved) {
      if (ok) setPicked((x) => (x === d.i ? null : d.i));
      return;
    }
    if (at) drop(d.i, ...at);
    else fx((tone) => tone(0, 200, 0.08, 0.1, "sine", 150));
  };
  const tap = (k: number) => {
    if (picked === null || !run.tray[picked]) return;
    const [w, h] = size(run.tray[picked].s),
      x = k % N,
      y = Math.floor(k / N);
    const near = spots(run.grid, run.tray[picked].s)
      .map(
        (s) =>
          [
            s,
            Math.hypot(s[0] + (w - 1) / 2 - x, s[1] + (h - 1) / 2 - y),
          ] as const,
      )
      .sort((a, b) => a[1] - b[1])[0];
    if (near && near[1] < 1.6) drop(picked, ...near[0]);
  };

  const piece = held !== null ? run.tray[held] : null;
  const ghost = useMemo(
    () =>
      piece && aim
        ? {
            cells: new Set(
              SHAPES[piece.s].cells.map(
                ([a, b]) => (aim[1] + b) * N + aim[0] + a,
              ),
            ),
            lit: new Set(put(run.grid, piece, ...aim).gone),
          }
        : null,
    [piece, aim, run.grid],
  );
  const again = () => {
    setRun(fresh());
    setEnd(null);
    setBoom(null);
    setPicked(null);
    setBest(stats(ID).best ?? 0);
    save(ID, RUN, null);
  };
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={again}
      ask={run.score > 0 && !end}
      nums={[
        { label: "Skor", value: angka(run.score) },
        { label: "Kombo", value: run.combo > 1 ? `${run.combo}x` : "-" },
        { label: "Terbaik", value: angka(best) },
      ]}
    >
      <div className="bl-all">
        <div className="bl-board">
          <div className="bl-grid" ref={board}>
            {run.grid.map((v, k) => (
              <i
                key={k}
                className={`${v ? `bl b${v}` : ""}${!v && ghost?.cells.has(k) ? ` shade b${piece!.c}` : ""}${ghost?.lit.has(k) ? ` lit b${piece!.c}` : ""}`}
                onClick={() => tap(k)}
              />
            ))}
          </div>
          {boom && (
            <div className="bl-boom" key={boom.n} aria-hidden="true">
              {boom.cells.map(([k, c]) => (
                <i
                  key={k}
                  className={`bl b${c}`}
                  style={{
                    left: `${(k % N) * 12.5}%`,
                    top: `${Math.floor(k / N) * 12.5}%`,
                    animationDelay: `${((k % N) + Math.floor(k / N)) * 14}ms`,
                  }}
                />
              ))}
              <b
                style={{
                  left: `${Math.min(75, Math.max(25, (boom.at[0] + 0.5) * 12.5))}%`,
                  top: `${Math.min(88, Math.max(12, (boom.at[1] + 0.5) * 12.5))}%`,
                }}
              >
                {boom.text}
              </b>
            </div>
          )}
        </div>
        <div className="bl-tray">
          {run.tray.map((p, i) => (
            <button
              key={i}
              disabled={!p}
              className={`${held === i ? "lifted" : ""}${picked === i ? " chosen" : ""}${p && !spots(run.grid, p.s).length ? " no" : ""}`}
              aria-label={
                p
                  ? `Balok ${i + 1}, ${SHAPES[p.s].cells.length} petak`
                  : "Sudah dipakai"
              }
              aria-pressed={picked === i}
              onPointerDown={(e) => down(e, i)}
              onPointerMove={move}
              onPointerUp={(e) => up(e, true)}
              onPointerCancel={(e) => up(e, false)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPicked((x) => (x === i ? null : i));
                }
              }}
            >
              {p && <Blocks p={p} />}
            </button>
          ))}
        </div>
      </div>
      <div
        className="bl-float"
        ref={float}
        style={
          {
            visibility: piece ? "visible" : "hidden",
            "--c": `${drag.current?.cell ?? 0}px`,
          } as CSSProperties
        }
      >
        {piece && <Blocks p={piece} />}
      </div>
      {end && (
        <Result
          title="Tidak ada yang muat"
          score={angka(run.score)}
          record={end.record}
          onAgain={again}
          nums={[
            { label: "Terbaik", value: angka(best) },
            { label: "Main", value: angka(stats(ID).plays) },
          ]}
        />
      )}
    </Frame>
  );
}
