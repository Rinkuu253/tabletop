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
  stats,
} from "../../kit";
import {
  blob,
  COLORS,
  fresh,
  LIMIT,
  okRun,
  pour,
  SIZES,
  won,
  type Run,
} from "./rules";
import "./style.css";

const ID = "banjir";
const NAMES = ["merah", "jingga", "kuning", "hijau", "biru", "ungu"];
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Jadikan satu warna",
    body: (
      <>
        <Box title="Tujuannya" tint="sea">
          <p>
            Wilayahmu mulai di <b>pojok kiri atas</b>. Pilih warna: wilayahmu
            berubah warna dan menelan petak sewarna di sekitarnya.
          </p>
        </Box>
        <Tips
          items={[
            [
              "warn",
              "Batas langkah",
              "Seluruh papan harus satu warna sebelum langkahnya habis.",
            ],
            [
              "tips",
              "Jangkau jauh",
              "Lebih baik membuka jalan ke tengah daripada memungut satu-satu.",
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
      fresh(load<number>(ID, "ukuran", (x) => SIZES.includes(x as 10)) ?? 10),
  );
  const [end, setEnd] = useState<{ win: boolean; record: boolean } | null>(
    null,
  );
  const { ref, w, h } = useSize(),
    side = Math.max(0, Math.floor((Math.min(w, h) - 16) / run.n) * run.n);
  const owned = blob(run.n, run.cells).length,
    limit = LIMIT[run.n];

  const tap = (color: number) => {
    if (end || color === run.cells[0]) return;
    const next = pour(run, color),
      got = blob(next.n, next.cells).length;
    setRun(next);
    fx((tone) =>
      tone(0, 260 + (got / (run.n * run.n)) * 600, 0.1, 0.14, "triangle"),
    );
    buzz(8);
    if (won(next)) {
      setEnd({
        win: true,
        record: finish(ID, {
          mode: String(run.n),
          score: next.moves,
          won: true,
          low: true,
        }).record,
      });
      play("win");
    } else if (next.moves >= limit) {
      finish(ID, { mode: String(run.n), won: false });
      setEnd({ win: false, record: false });
      play("lose");
    } else save(ID, RUN, next);
  };
  const again = (n = run.n) => {
    save(ID, "ukuran", n);
    save(ID, RUN, null);
    setRun(fresh(n));
    setEnd(null);
  };
  const best = stats(ID, String(run.n)).best;
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => again()}
      ask={run.moves > 0 && !end}
      nums={[
        { label: "Langkah", value: `${run.moves}/${limit}` },
        {
          label: "Dikuasai",
          value: `${Math.floor((owned / (run.n * run.n)) * 100)}%`,
        },
        { label: "Terbaik", value: best === null ? "-" : angka(best) },
      ]}
      tools={
        <div className="bj-tools">
          <div className="bj-colors">
            {COLORS.map((c, i) => (
              <button
                key={c}
                type="button"
                style={{ background: c }}
                disabled={i === run.cells[0]}
                aria-label={NAMES[i]}
                onClick={() => tap(i)}
              />
            ))}
          </div>
          <div className="bj-sizes">
            {SIZES.map((n) => (
              <button
                key={n}
                className={`btn${n === run.n ? " primary" : ""}`}
                onClick={() => n !== run.n && again(n)}
              >
                {n}×{n}
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="bj-fit" ref={ref}>
        <div
          className="bj-grid"
          style={{
            width: side,
            height: side,
            gridTemplateColumns: `repeat(${run.n}, 1fr)`,
          }}
          role="img"
          aria-label={`Papan ${run.n} kali ${run.n}, ${owned} petak dikuasai`}
        >
          {run.cells.map((c, i) => (
            <i key={i} style={{ background: COLORS[c] }} />
          ))}
        </div>
      </div>
      {end && (
        <Result
          title={end.win ? "Banjir total!" : "Langkahnya habis"}
          score={end.win ? angka(run.moves) : undefined}
          text={end.win ? "langkah" : "Coba lagi, buka jalan ke tengah dulu."}
          record={end.record}
          party={end.win}
          onAgain={() => again()}
        />
      )}
    </Frame>
  );
}
