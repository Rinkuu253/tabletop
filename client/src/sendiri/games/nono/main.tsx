import { useRef, useState, type PointerEvent } from "react";
import { Box, Tips } from "../../../panduan";
import { useSize } from "../../ukuran";
import {
  angka,
  buzz,
  finish,
  Frame,
  fx,
  jam,
  load,
  play,
  Result,
  RUN,
  save,
  stats,
  useClock,
} from "../../kit";
import {
  clue,
  colOf,
  done,
  fresh,
  okRun,
  rowOf,
  same,
  SIZES,
  type Run,
} from "./rules";
import "./style.css";

const ID = "nono";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Angka jadi gambar",
    body: (
      <>
        <Box title="Membaca angka" tint="sun">
          <p>
            <b>3 1</b> artinya di baris itu ada 3 kotak berderet, lalu jeda,
            lalu 1 kotak. Kolom dibaca dari atas.
          </p>
        </Box>
        <Tips
          items={[
            [
              "yes",
              "Isi",
              "Untuk kotak yang yakin terisi. Bisa digeser melewati beberapa kotak.",
            ],
            ["no", "Silang", "Catatan untuk kotak yang pasti kosong."],
            [
              "tips",
              "Tidak perlu menebak",
              "Tiap soal bisa diselesaikan dengan logika.",
            ],
          ]}
        />
      </>
    ),
  },
];

export default function Main() {
  const [run, setRun] = useState<Run>(
    () =>
      load(ID, RUN, okRun) ??
      fresh(load<number>(ID, "ukuran", (x) => SIZES.includes(x as 5)) ?? 5),
  );
  const [cross, setCross] = useState(false);
  const [end, setEnd] = useState<{ record: boolean; ms: number } | null>(null);
  const now = useRef(run);
  now.current = run;
  const clock = useClock(!end && run.marks.some(Boolean), run.ms);
  const { ref, w, h } = useSize(),
    n = run.n;
  const ix = [...Array(n).keys()];
  const rows = ix.map((y) => clue(rowOf(n, run.answer, y))),
    cols = ix.map((x) => clue(colOf(n, run.answer, x)));
  const longest = (xs: number[][]) => Math.max(1, ...xs.map((c) => c.length));
  // Lebar angka di kiri dan atas dihitung dalam satuan petak
  const left = longest(rows) * 0.55 + 0.4,
    above = longest(cols) * 0.68 + 0.3;
  const cell = Math.max(
    0,
    Math.floor(Math.min((w - 12) / (n + left), (h - 8) / (n + above), 56)),
  );
  /** Sekali geser memberi tanda yang sama ke semua petak yang dilewati */
  const paint = useRef<{ from: number; to: number } | null>(null);

  const put = (i: number) => {
    const p = paint.current,
      r = now.current;
    if (!p || end || r.marks[i] !== p.from) return;
    const marks = r.marks.map((m, k) => (k === i ? p.to : m)),
      next = { ...r, marks, ms: clock.now() };
    now.current = next;
    setRun(next);
    fx((tone) =>
      tone(0, p.to === 1 ? 520 : p.to === 2 ? 300 : 380, 0.05, 0.1, "triangle"),
    );
    buzz(6);
    if (done(next)) {
      paint.current = null;
      setEnd({
        record: finish(ID, {
          mode: String(n),
          score: next.ms,
          won: true,
          low: true,
        }).record,
        ms: next.ms,
      });
      play("win");
      buzz([20, 50, 60]);
    } else save(ID, RUN, next);
  };
  const down = (e: PointerEvent, i: number) => {
    const at = now.current.marks[i],
      want = cross || e.button === 2 ? 2 : 1;
    paint.current = { from: at, to: at === want ? 0 : want };
    (e.target as Element).releasePointerCapture?.(e.pointerId);
    put(i);
  };
  const move = (e: PointerEvent) => {
    if (!paint.current) return;
    const i = (
      document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    )?.dataset.i;
    if (i !== undefined) put(Number(i));
  };
  const again = (size = n) => {
    save(ID, "ukuran", size);
    save(ID, RUN, null);
    setRun(fresh(size));
    setEnd(null);
    clock.set(0);
  };
  const best = stats(ID, String(n)).best;
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => again()}
      ask={run.marks.some(Boolean) && !end}
      nums={[
        { label: "Waktu", value: jam(end?.ms ?? clock.now()) },
        {
          label: "Terisi",
          value: `${angka(run.marks.filter((m) => m === 1).length)}/${[...run.answer].filter((c) => c === "1").length}`,
        },
        { label: "Tercepat", value: best === null ? "-" : jam(best) },
      ]}
      tools={
        !end && (
          <>
            <button
              className={`btn${cross ? "" : " primary"}`}
              aria-pressed={!cross}
              onClick={() => setCross(false)}
            >
              ■ Isi
            </button>
            <button
              className={`btn${cross ? " primary" : ""}`}
              aria-pressed={cross}
              onClick={() => setCross(true)}
            >
              ✕ Silang
            </button>
            {SIZES.map((s) => (
              <button
                key={s}
                className="btn ng-size"
                aria-pressed={s === n}
                onClick={() => s !== n && again(s)}
              >
                {s}
              </button>
            ))}
          </>
        )
      }
    >
      <div
        className="ng-fit"
        ref={ref}
        onPointerMove={move}
        onPointerUp={() => (paint.current = null)}
        onPointerCancel={() => (paint.current = null)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          className="ng"
          style={{
            gridTemplate: `${cell * above}px repeat(${n}, ${cell}px) / ${cell * left}px repeat(${n}, ${cell}px)`,
            fontSize: Math.max(10, cell * 0.5),
          }}
        >
          <span />
          {cols.map((c, x) => (
            <span
              key={x}
              className={`ng-col${same(clue(colOf(n, run.marks, x)), c) ? " ok" : ""}`}
            >
              {(c.length ? c : [0]).map((v, k) => (
                <b key={k}>{v}</b>
              ))}
            </span>
          ))}
          {ix.map((y) => [
            <span
              key={`r${y}`}
              className={`ng-row${same(clue(rowOf(n, run.marks, y)), rows[y]) ? " ok" : ""}`}
            >
              {(rows[y].length ? rows[y] : [0]).map((v, k) => (
                <b key={k}>{v}</b>
              ))}
            </span>,
            ...ix.map((x) => {
              const i = y * n + x,
                m = run.marks[i];
              return (
                <button
                  key={i}
                  data-i={i}
                  type="button"
                  className={`${m === 1 ? "on" : m === 2 ? "x" : ""}${x % 5 === 4 && x < n - 1 ? " vr" : ""}${y % 5 === 4 && y < n - 1 ? " hr" : ""}`}
                  aria-label={`Baris ${y + 1} kolom ${x + 1}, ${m === 1 ? "diisi" : m === 2 ? "disilang" : "kosong"}`}
                  onPointerDown={(e) => down(e, i)}
                  onClick={(e) => {
                    if (e.detail === 0) {
                      paint.current = {
                        from: m,
                        to: (m + 1) % (cross ? 3 : 2),
                      };
                      put(i);
                      paint.current = null;
                    }
                  }}
                />
              );
            }),
          ])}
        </div>
      </div>
      {end && (
        <Result
          title="Gambarnya jadi!"
          score={jam(end.ms)}
          record={end.record}
          party
          onAgain={() => again()}
        />
      )}
    </Frame>
  );
}
