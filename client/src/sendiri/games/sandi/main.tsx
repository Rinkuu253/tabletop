import { useEffect, useRef, useState } from "react";
import { Box, Tips } from "../../../panduan";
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
  COLORS,
  fresh,
  judge,
  LENGTHS,
  okRun,
  submit,
  TRIES,
  won,
  type Run,
} from "./rules";
import "./style.css";

const ID = "sandi";
const PEGS = [
  ["#e5533a", "▲"],
  ["#f2a01e", "●"],
  ["#ffd34d", "★"],
  ["#35b866", "■"],
  ["#3d8fe0", "◆"],
  ["#8a55c8", "✚"],
];
const NAMES = ["merah", "jingga", "kuning", "hijau", "biru", "ungu"];
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Tebak warnanya",
    body: (
      <>
        <Box title="Tujuannya" tint="clove">
          <p>
            Ada sandi warna rahasia. Pecahkan dalam <b>{TRIES} tebakan</b>.
            Warnanya boleh kembar.
          </p>
        </Box>
        <Tips
          items={[
            ["yes", "Titik hitam", "Satu warna benar di tempat yang benar."],
            [
              "turn",
              "Titik putih",
              "Satu warna ada di sandi, tapi tempatnya salah.",
            ],
            ["warn", "Urutan titik", "Titik tidak menunjuk kotak tertentu."],
          ]}
        />
      </>
    ),
  },
];
const Peg = ({ c }: { c: number | undefined }) => (
  <i
    className="bs-peg"
    style={c === undefined ? undefined : { background: PEGS[c][0] }}
  >
    {c === undefined ? "" : PEGS[c][1]}
  </i>
);

export default function Main() {
  const [run, setRun] = useState<Run>(
    () =>
      load(ID, RUN, okRun) ??
      fresh(load<number>(ID, "panjang", (x) => LENGTHS.includes(x as 4)) ?? 4),
  );
  const n = run.code.length;
  const [end, setEnd] = useState<{ win: boolean; record: boolean } | null>(
    null,
  );
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [run.rows.length]);
  const keep = (r: Run) => {
    setRun(r);
    save(ID, RUN, r);
  };
  const add = (c: number) => {
    if (end || run.draft.length >= n) return;
    keep({ ...run, draft: [...run.draft, c] });
    fx((tone) => tone(0, 360 + c * 70, 0.07, 0.14, "triangle"));
    buzz(8);
  };
  const drop = (i: number) => {
    if (!end) keep({ ...run, draft: run.draft.filter((_, k) => k !== i) });
  };
  const guess = () => {
    const next = submit(run);
    if (next === run) return;
    keep(next);
    if (won(next)) {
      setEnd({
        win: true,
        record: finish(ID, {
          mode: String(n),
          score: next.rows.length,
          won: true,
          low: true,
        }).record,
      });
      play("win");
      buzz([20, 50, 60]);
    } else if (next.rows.length >= TRIES) {
      finish(ID, { mode: String(n), won: false });
      setEnd({ win: false, record: false });
      play("lose");
    } else play("turn");
  };
  const again = (len = n) => {
    save(ID, "panjang", len);
    save(ID, RUN, null);
    setRun(fresh(len));
    setEnd(null);
  };
  const best = stats(ID, String(n)).best;
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => again()}
      ask={run.rows.length > 0 && !end}
      nums={[
        { label: "Tebakan", value: `${run.rows.length}/${TRIES}` },
        { label: "Terbaik", value: best === null ? "-" : angka(best) },
        { label: "Beruntun", value: stats(ID, String(n)).streak },
      ]}
      tools={
        <div className="bs-tools">
          <div className="bs-colors">
            {Array.from({ length: COLORS }, (_, c) => (
              <button
                key={c}
                type="button"
                style={{ background: PEGS[c][0] }}
                aria-label={NAMES[c]}
                disabled={!!end || run.draft.length >= n}
                onClick={() => add(c)}
              >
                {PEGS[c][1]}
              </button>
            ))}
          </div>
          <div className="bs-row">
            <button
              className="btn"
              disabled={!run.draft.length || !!end}
              onClick={() => drop(run.draft.length - 1)}
            >
              Hapus
            </button>
            <button
              className="btn primary"
              disabled={run.draft.length < n || !!end}
              onClick={guess}
            >
              Tebak
            </button>
          </div>
          <div className="bs-row">
            {LENGTHS.map((len) => (
              <button
                key={len}
                className={`btn small${len === n ? " primary" : ""}`}
                onClick={() => len !== n && again(len)}
              >
                {len} warna
              </button>
            ))}
          </div>
        </div>
      }
    >
      <div className="bs-list" ref={list}>
        <ol>
          {run.rows.map((row, k) => {
            const { hit, near } = judge(run.code, row);
            return (
              <li key={k}>
                <b>{k + 1}</b>
                {row.map((c, i) => (
                  <Peg key={i} c={c} />
                ))}
                <span
                  className="bs-hint"
                  aria-label={`${hit} tepat, ${near} salah tempat`}
                >
                  {Array.from({ length: n }, (_, i) => (
                    <i
                      key={i}
                      className={i < hit ? "hit" : i < hit + near ? "near" : ""}
                    />
                  ))}
                </span>
              </li>
            );
          })}
          {!end && (
            <li className="now">
              <b>{run.rows.length + 1}</b>
              {Array.from({ length: n }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Kotak ${i + 1}`}
                  onClick={() => i < run.draft.length && drop(i)}
                >
                  <Peg c={run.draft[i]} />
                </button>
              ))}
              <span className="bs-hint" />
            </li>
          )}
          {end && (
            <li className="secret">
              <b>🔓</b>
              {run.code.map((c, i) => (
                <Peg key={i} c={c} />
              ))}
              <span className="bs-hint" />
            </li>
          )}
        </ol>
      </div>
      {end && (
        <Result
          title={end.win ? "Sandi terbongkar!" : "Sandinya lolos"}
          score={end.win ? angka(run.rows.length) : undefined}
          text={end.win ? "tebakan" : "Jawabannya ada di baris paling bawah."}
          record={end.record}
          party={end.win}
          onAgain={() => again()}
        />
      )}
    </Frame>
  );
}
