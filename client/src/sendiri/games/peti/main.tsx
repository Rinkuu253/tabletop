import { useCallback, useMemo, useRef, useState } from "react";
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
  useSwipe,
} from "../../kit";
import {
  build,
  fresh,
  move,
  okRun,
  solved,
  undo,
  type Run,
  type Way,
} from "./rules";
import "./style.css";

const ID = "peti";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Dorong ke tanda",
    body: (
      <>
        <Box title="Tujuannya" tint="clove">
          <p>
            Dorong semua peti ke <b>tanda bulat</b>. Peti cuma bisa didorong,
            tidak bisa ditarik, dan tidak bisa dua sekaligus.
          </p>
        </Box>
        <Tips
          items={[
            ["move", "Jalan", "Geser jari di layar, atau pakai tombol panah."],
            ["warn", "Pojok", "Peti yang masuk pojok tidak bisa keluar lagi."],
            ["turn", "Batal", "Tombol Batal mundur satu langkah, sesukamu."],
          ]}
        />
      </>
    ),
  },
];
const WAYS: [Way, string, string][] = [
  ["left", "←", "Kiri"],
  ["up", "↑", "Atas"],
  ["down", "↓", "Bawah"],
  ["right", "→", "Kanan"],
];

export default function Main() {
  const [run, setRun] = useState<Run>(
    () =>
      load(ID, RUN, okRun) ??
      fresh(
        load<number>(ID, "level", (x) => Number.isInteger(x) && x > 0) ?? 1,
      ),
  );
  const [done, setDone] = useState(false);
  const l = useMemo(() => build(run.level), [run.level]);
  const board = useRef<HTMLDivElement>(null);
  const { ref, w, h } = useSize(),
    cell = Math.max(0, Math.floor(Math.min((w - 12) / l.w, (h - 12) / l.h)));

  const fit = useCallback(
    (el: HTMLDivElement | null) => {
      board.current = el;
      ref(el);
    },
    [ref],
  );

  const go = (way: Way) => {
    if (done) return;
    const got = move(l, run, way);
    if (!got) {
      buzz(30);
      return;
    }
    setRun(got.run);
    fx((tone, noise) => {
      if (got.pushed) noise(0, 500, 0.09, 0.3, 2);
      else tone(0, 300, 0.04, 0.08, "triangle");
    });
    if (solved(l, got.run)) {
      finish(ID, { score: run.level, won: true });
      save(ID, "level", run.level + 1);
      setDone(true);
      play("win");
      buzz([20, 50, 60]);
    } else save(ID, RUN, got.run);
  };
  useSwipe(board, go, { chain: true, far: 28 });
  const to = (level: number) => {
    save(ID, RUN, null);
    save(ID, "level", level);
    setRun(fresh(level));
    setDone(false);
  };
  const back = () => {
    const r = undo(run);
    setRun(r);
    save(ID, RUN, r);
  };
  const put = (i: number) => ({
    width: cell,
    height: cell,
    transform: `translate(${(i % l.w) * cell}px, ${Math.floor(i / l.w) * cell}px)`,
  });
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => to(run.level)}
      ask={run.moves > 0 && !done}
      nums={[
        { label: "Level", value: run.level },
        { label: "Langkah", value: angka(run.moves) },
        {
          label: "Di tempat",
          value: `${run.boxes.filter((b) => l.goals.includes(b)).length}/${l.goals.length}`,
        },
      ]}
      tools={
        <>
          {WAYS.map(([way, mark, name]) => (
            <button
              key={way}
              className="btn dp-key"
              aria-label={name}
              onClick={() => go(way)}
            >
              {mark}
            </button>
          ))}
          <button
            className="btn dp-key wide"
            disabled={!run.past.length || done}
            onClick={back}
          >
            Batal
          </button>
        </>
      }
    >
      <div className="dp-fit" ref={fit}>
        <div
          className="dp-map"
          style={{ width: cell * l.w, height: cell * l.h }}
          role="img"
          aria-label={`Gudang level ${run.level}`}
        >
          {l.wall.map((wall, i) => (
            <i
              key={i}
              className={wall ? "wall" : l.goals.includes(i) ? "goal" : "floor"}
              style={put(i)}
            />
          ))}
          {run.boxes.map((b, i) => (
            <b
              key={i}
              className={l.goals.includes(b) ? "box in" : "box"}
              style={put(b)}
            />
          ))}
          <b className="man" style={put(run.at)} />
        </div>
      </div>
      {done && (
        <Result
          title={`Level ${run.level} beres!`}
          score={angka(run.moves)}
          text="langkah"
          party
          again="Level berikutnya"
          onAgain={() => to(run.level + 1)}
        />
      )}
    </Frame>
  );
}
