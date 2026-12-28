import { useEffect, useState } from "react";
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
import { fresh, okRun, SIZES, slide, solved, type Run } from "./rules";
import "./style.css";

const ID = "ubin";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Urutkan angkanya",
    body: (
      <>
        <Box title="Tujuannya" tint="sun">
          <p>
            Susun angka berurutan dari kiri atas, dengan petak kosong di{" "}
            <b>pojok kanan bawah</b>.
          </p>
        </Box>
        <Tips
          items={[
            [
              "move",
              "Ketuk",
              "Ubin yang sebaris atau sekolom dengan petak kosong akan bergeser.",
            ],
            [
              "tips",
              "Urutan aman",
              "Selesaikan baris atas dulu, lalu kolom kiri.",
            ],
            ["star", "Hijau", "Ubin yang sudah di tempatnya."],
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
      fresh(load<number>(ID, "ukuran", (x) => SIZES.includes(x as 3)) ?? 4),
  );
  const [end, setEnd] = useState<{ record: boolean; ms: number } | null>(null);
  const clock = useClock(!end && run.moves > 0, run.ms);
  const { ref, w, h } = useSize(),
    side = Math.max(0, Math.min(w, h) - 20),
    cell = side / run.n;

  const tap = (i: number) => {
    if (end) return;
    const cells = slide(run.n, run.cells, i);
    if (!cells) return;
    const ms = clock.now(),
      next = { ...run, cells, moves: run.moves + 1, ms };
    setRun(next);
    fx((tone) => tone(0, 500, 0.05, 0.12, "triangle", 360));
    buzz(8);
    if (solved(cells)) {
      setEnd({
        record: finish(ID, {
          mode: String(run.n),
          score: ms,
          won: true,
          low: true,
        }).record,
        ms,
      });
      play("win");
      buzz([20, 50, 60]);
    } else save(ID, RUN, next);
  };
  useEffect(() => {
    // Tombol panah menggeser ubin ke arah itu
    const key = (e: KeyboardEvent) => {
      const hole = run.cells.indexOf(0),
        n = run.n;
      const at = {
        ArrowUp: hole + n,
        ArrowDown: hole - n,
        ArrowLeft: hole % n < n - 1 ? hole + 1 : -1,
        ArrowRight: hole % n ? hole - 1 : -1,
      }[e.key];
      if (at === undefined) return;
      e.preventDefault();
      if (at >= 0 && at < n * n) tap(at);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  const again = (n = run.n) => {
    save(ID, "ukuran", n);
    save(ID, RUN, null);
    setRun(fresh(n));
    setEnd(null);
    clock.set(0);
  };
  const best = stats(ID, String(run.n)).best;
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => again()}
      ask={run.moves > 0 && !end}
      nums={[
        { label: "Waktu", value: jam(end?.ms ?? clock.now()) },
        { label: "Langkah", value: angka(run.moves) },
        { label: "Tercepat", value: best === null ? "-" : jam(best) },
      ]}
      tools={SIZES.map((n) => (
        <button
          key={n}
          className={`btn${n === run.n ? " primary" : ""}`}
          onClick={() => n !== run.n && again(n)}
        >
          {n}×{n}
        </button>
      ))}
    >
      <div className="ub-fit" ref={ref}>
        <div className="ub-grid" style={{ width: side, height: side }}>
          {/* Urutan elemennya tetap, hanya posisinya yang berubah, supaya gesernya teranimasi */}
          {Array.from({ length: run.n * run.n - 1 }, (_, k) => {
            const c = k + 1,
              i = run.cells.indexOf(c);
            return (
              <button
                key={`${run.n}-${c}`}
                type="button"
                className={c === i + 1 ? "home" : ""}
                aria-label={`Ubin ${c}`}
                onClick={() => tap(i)}
                style={{
                  width: cell - 6,
                  height: cell - 6,
                  fontSize: cell * 0.4,
                  transform: `translate(${(i % run.n) * cell + 3}px, ${Math.floor(i / run.n) * cell + 3}px)`,
                }}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>
      {end && (
        <Result
          title="Urut semua!"
          score={jam(end.ms)}
          record={end.record}
          party
          onAgain={() => again()}
          nums={[{ label: "Langkah", value: angka(run.moves) }]}
        />
      )}
    </Frame>
  );
}
