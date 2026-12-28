import { useState } from "react";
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
} from "../../kit";
import { dark, okRun, press, puzzle, sizeOf, type Run } from "./rules";
import "./style.css";

const ID = "lampu";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Padamkan semua",
    body: (
      <>
        <Box title="Tujuannya" tint="sea">
          <p>
            Matikan <b>semua lampu</b>. Mengetuk satu lampu juga membalik
            tetangga atas, bawah, kiri, dan kanannya.
          </p>
        </Box>
        <Tips
          items={[
            [
              "turn",
              "Dua kali sama",
              "Mengetuk lampu yang sama dua kali sama saja dengan tidak mengetuk.",
            ],
            [
              "tips",
              "Kejar ke bawah",
              "Padamkan baris atas dengan mengetuk baris di bawahnya, terus sampai dasar.",
            ],
            ["trophy", "Level", "Papannya membesar dan makin rumit."],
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
      puzzle(
        load<number>(ID, "level", (x) => Number.isInteger(x) && x > 0) ?? 1,
      ),
  );
  const [done, setDone] = useState(false);
  const n = sizeOf(run.level),
    { ref, w, h } = useSize(),
    side = Math.max(0, Math.min(w, h) - 16);
  const tap = (i: number) => {
    if (done) return;
    const next = {
      ...run,
      cells: press(n, run.cells, i),
      moves: run.moves + 1,
    };
    setRun(next);
    fx((tone) => tone(0, next.cells[i] ? 620 : 390, 0.07, 0.14, "triangle"));
    buzz(8);
    if (dark(next.cells)) {
      finish(ID, { score: run.level, won: true });
      save(ID, "level", run.level + 1);
      setDone(true);
      play("win");
      buzz([20, 50, 60]);
    } else save(ID, RUN, next);
  };
  const load_ = (level: number) => {
    save(ID, RUN, null);
    setRun(puzzle(level));
    setDone(false);
  };
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => load_(run.level)}
      ask={run.moves > 0 && !done}
      nums={[
        { label: "Level", value: run.level },
        { label: "Ketukan", value: angka(run.moves) },
        { label: "Menyala", value: run.cells.filter(Boolean).length },
      ]}
    >
      <div className="lm-fit" ref={ref}>
        <div
          className="lm-grid"
          style={{
            width: side,
            height: side,
            gridTemplateColumns: `repeat(${n}, 1fr)`,
          }}
        >
          {run.cells.map((c, i) => (
            <button
              key={`${n}-${i}`}
              type="button"
              aria-pressed={!!c}
              aria-label={`Lampu baris ${Math.floor(i / n) + 1} kolom ${(i % n) + 1}, ${c ? "menyala" : "padam"}`}
              onClick={() => tap(i)}
            />
          ))}
        </div>
      </div>
      {done && (
        <Result
          title={`Level ${run.level} gelap!`}
          score={angka(run.moves)}
          text="ketukan"
          party
          again="Level berikutnya"
          onAgain={() => load_(run.level + 1)}
        />
      )}
    </Frame>
  );
}
