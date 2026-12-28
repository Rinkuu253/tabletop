import { useState } from "react";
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
  fresh,
  okRun,
  SIZES,
  solved,
  source,
  turn,
  wet,
  type Run,
} from "./rules";
import "./style.css";

const ID = "pipa";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Ketuk untuk memutar",
    body: (
      <>
        <Box title="Tujuannya" tint="sea">
          <p>
            Alirkan air dari <b>sumber kuning</b> ke semua ubin. Tidak boleh ada
            ujung pipa yang bocor.
          </p>
        </Box>
        <Tips
          items={[
            ["turn", "Ketuk", "Ubin berputar seperempat lingkaran."],
            ["eye", "Biru", "Pipa yang sudah kena air."],
            [
              "tips",
              "Mulai dari pinggir",
              "Ubin di tepi papan cuma punya sedikit arah yang masuk akal.",
            ],
          ]}
        />
      </>
    ),
  },
];

/** Gambar satu ubin: garis dari tengah ke tiap sambungan */
const path = (c: number) =>
  [
    [1, "M20 20V0"],
    [2, "M20 20H40"],
    [4, "M20 20V40"],
    [8, "M20 20H0"],
  ]
    .filter(([b]) => c & (b as number))
    .map(([, d]) => d)
    .join("");

export default function Main() {
  const [run, setRun] = useState<Run>(
    () =>
      load(ID, RUN, okRun) ??
      fresh(load<number>(ID, "ukuran", (x) => SIZES.includes(x as 5)) ?? 5),
  );
  const [spins, setSpins] = useState<number[]>([]);
  const [end, setEnd] = useState<{ record: boolean; ms: number } | null>(null);
  const clock = useClock(!end && run.moves > 0, run.ms);
  const { ref, w, h } = useSize(),
    side = Math.max(0, Math.min(w, h) - 16);
  const water = wet(run.n, run.cells);

  const tap = (i: number) => {
    if (end) return;
    const cells = run.cells.map((c, k) => (k === i ? turn(c) : c)),
      ms = clock.now();
    const next = { ...run, cells, moves: run.moves + 1, ms };
    setRun(next);
    setSpins((s) => {
      const x = [...s];
      x[i] = (x[i] ?? 0) + 1;
      return x;
    });
    fx((tone) =>
      tone(0, 420 + wet(run.n, cells).size * 12, 0.07, 0.12, "triangle"),
    );
    buzz(8);
    if (solved(run.n, cells)) {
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
  const again = (n = run.n) => {
    save(ID, "ukuran", n);
    save(ID, RUN, null);
    setRun(fresh(n));
    setSpins([]);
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
        { label: "Putaran", value: angka(run.moves) },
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
      <div className="pp-fit" ref={ref}>
        <div
          className="pp-grid"
          style={{
            width: side,
            height: side,
            gridTemplateColumns: `repeat(${run.n}, 1fr)`,
          }}
        >
          {run.cells.map((c, i) => (
            <button
              key={`${run.n}-${i}`}
              type="button"
              className={water.has(i) ? "wet" : ""}
              aria-label={`Ubin baris ${Math.floor(i / run.n) + 1} kolom ${(i % run.n) + 1}${water.has(i) ? ", berair" : ""}`}
              onClick={() => tap(i)}
            >
              <svg
                key={spins[i] ?? 0}
                className={spins[i] ? "spun" : ""}
                viewBox="0 0 40 40"
                aria-hidden="true"
              >
                <path className="rim" d={path(c)} />
                <path className="core" d={path(c)} />
                {[1, 2, 4, 8].includes(c) && <circle cx="20" cy="20" r="8" />}
                {i === source(run.n) && (
                  <rect x="12" y="12" width="16" height="16" rx="5" />
                )}
              </svg>
            </button>
          ))}
        </div>
      </div>
      {end && (
        <Result
          title="Semua tersambung!"
          score={jam(end.ms)}
          record={end.record}
          party
          onAgain={() => again()}
          nums={[{ label: "Putaran", value: angka(run.moves) }]}
        />
      )}
    </Frame>
  );
}
