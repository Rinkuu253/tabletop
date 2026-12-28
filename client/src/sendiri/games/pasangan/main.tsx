import { useEffect, useState } from "react";
import { Box, Tips } from "../../../panduan";
import { useSize } from "../../ukuran";
import {
  angka,
  buzz,
  finish,
  Frame,
  jam,
  load,
  play,
  Result,
  RUN,
  save,
  stats,
  useClock,
} from "../../kit";
import { done, FACES, flip, fresh, okRun, SIZES, type Run } from "./rules";
import "./style.css";

const ID = "pasangan";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Ingat letaknya",
    body: (
      <>
        <Box title="Tujuannya" tint="leaf">
          <p>
            Buka <b>dua kartu</b>. Kalau gambarnya sama, tetap terbuka. Kalau
            beda, keduanya tertutup lagi.
          </p>
        </Box>
        <Tips
          items={[
            ["eye", "Ingat", "Hafalkan letak kartu yang sudah pernah dibuka."],
            ["trophy", "Rekor", "Makin sedikit tebakan, makin bagus."],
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
      fresh(load<number>(ID, "ukuran", (x) => !!SIZES[x]) ?? 1),
  );
  const [end, setEnd] = useState<{ record: boolean; ms: number } | null>(null);
  const clock = useClock(
    !end && (run.tries > 0 || run.open.length > 0),
    run.ms,
  );
  const [cols, rows] = SIZES[run.size],
    { ref, w, h } = useSize();
  const cw = Math.max(
    0,
    Math.floor(Math.min((w - 16) / cols - 8, ((h - 16) / rows - 8) * 0.8)),
  );

  // Dua kartu yang beda menutup sendiri
  useEffect(() => {
    if (run.open.length !== 2) return;
    const t = setTimeout(() => setRun((r) => ({ ...r, open: [] })), 900);
    return () => clearTimeout(t);
  }, [run.open]);
  const tap = (i: number) => {
    if (end) return;
    const next = { ...flip(run, i), ms: clock.now() };
    if (next.open === run.open && next.found === run.found) return;
    setRun(next);
    if (next.found.length > run.found.length) {
      play("coin");
      buzz(20);
    } else play("flip");
    if (done(next)) {
      setEnd({
        record: finish(ID, {
          mode: String(run.size),
          score: next.tries,
          won: true,
          low: true,
        }).record,
        ms: next.ms,
      });
      play("win");
    } else
      save(ID, RUN, { ...next, open: next.open.length === 2 ? [] : next.open });
  };
  const again = (size = run.size) => {
    save(ID, "ukuran", size);
    save(ID, RUN, null);
    setRun(fresh(size));
    setEnd(null);
    clock.set(0);
  };
  const best = stats(ID, String(run.size)).best;
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => again()}
      ask={run.tries > 0 && !end}
      nums={[
        { label: "Waktu", value: jam(end?.ms ?? clock.now()) },
        { label: "Tebakan", value: angka(run.tries) },
        { label: "Terbaik", value: best === null ? "-" : angka(best) },
      ]}
      tools={SIZES.map(([a, b], i) => (
        <button
          key={i}
          className={`btn${i === run.size ? " primary" : ""}`}
          onClick={() => i !== run.size && again(i)}
        >
          {a * b} kartu
        </button>
      ))}
    >
      <div className="cp-fit" ref={ref}>
        <div
          className="cp-grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, ${cw}px)`,
            gridAutoRows: cw * 1.25,
          }}
        >
          {run.cards.map((c, i) => {
            const up = run.open.includes(i) || run.found.includes(i);
            return (
              <button
                key={`${run.size}-${i}`}
                type="button"
                className={`${up ? "up" : ""}${run.found.includes(i) ? " got" : ""}`}
                aria-label={
                  up ? `Kartu ${FACES[c]}` : `Kartu tertutup ${i + 1}`
                }
                onClick={() => tap(i)}
              >
                <span style={{ fontSize: cw * 0.56 }}>
                  {up ? FACES[c] : "?"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {end && (
        <Result
          title="Semua ketemu!"
          score={angka(run.tries)}
          text="tebakan"
          record={end.record}
          party
          onAgain={() => again()}
          nums={[{ label: "Waktu", value: jam(end.ms) }]}
        />
      )}
    </Frame>
  );
}
