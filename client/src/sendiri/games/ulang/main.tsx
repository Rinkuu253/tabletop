import { useEffect, useRef, useState } from "react";
import { Box, Tips } from "../../../panduan";
import { angka, buzz, finish, Frame, fx, play, Result, stats } from "../../kit";
import { beat, fresh, grow, press } from "./rules";
import "./style.css";

const ID = "ulang";
const PADS = [
  ["merah", 330],
  ["biru", 440],
  ["kuning", 554],
  ["hijau", 659],
] as const;
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Tiru urutannya",
    body: (
      <>
        <Box title="Tujuannya" tint="sun">
          <p>
            Perhatikan warna yang menyala, lalu{" "}
            <b>ketuk dengan urutan yang sama</b>. Tiap ronde urutannya bertambah
            satu.
          </p>
        </Box>
        <Tips
          items={[
            ["eye", "Lihat dulu", "Tunggu sampai tulisannya Giliranmu."],
            ["bolt", "Makin cepat", "Nyalanya pelan-pelan makin cepat."],
            ["no", "Sekali salah", "Permainan selesai."],
          ]}
        />
      </>
    ),
  },
];

export default function Main() {
  const run = useRef(fresh());
  const [lit, setLit] = useState<number | null>(null),
    [phase, setPhase] = useState<"mulai" | "lihat" | "main">("mulai");
  const [round, setRound] = useState(0),
    [end, setEnd] = useState<{ record: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  const later = (ms: number, f: () => void) => {
    timers.current.push(window.setTimeout(f, ms));
  };
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);

  const glow = (pad: number, ms: number) => {
    setLit(pad);
    fx((tone) => tone(0, PADS[pad][1], ms / 1000, 0.2, "triangle"));
    later(ms, () => setLit(null));
  };
  const show = () => {
    stop();
    setPhase("lihat");
    setLit(null);
    run.current.at = 0;
    const seq = run.current.seq,
      b = beat(seq.length);
    seq.forEach((pad, i) => later(500 + i * (b * 1.35), () => glow(pad, b)));
    later(500 + seq.length * b * 1.35, () => setPhase("main"));
  };
  const next = () => {
    run.current = grow(run.current);
    setRound(run.current.seq.length);
    show();
  };
  const tap = (pad: number) => {
    if (phase !== "main" || end) return;
    const r = press(run.current, pad);
    run.current = r.run;
    buzz(10);
    if (r.got === "salah") {
      stop();
      play("bad");
      buzz(120);
      setEnd(finish(ID, { score: round - 1 }));
      return;
    }
    glow(pad, 220);
    if (r.got === "ronde") {
      setPhase("lihat");
      later(650, next);
    }
  };
  const again = () => {
    stop();
    run.current = fresh();
    setRound(0);
    setLit(null);
    setPhase("mulai");
    setEnd(null);
  };
  // Kalau ditinggal saat urutan diputar, putar ulang dari awal begitu kembali
  const [held, setHeld] = useState(false);
  const hold = () => {
    if (phase !== "mulai" && !end) {
      stop();
      setLit(null);
      setHeld(true);
    }
  };
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={again}
      ask={round > 1 && !end}
      onHold={hold}
      nums={[
        { label: "Ronde", value: angka(round) },
        { label: "Terbaik", value: angka(stats(ID).best ?? 0) },
      ]}
    >
      <div className="iu-wrap">
        <div className="iu-ring">
          {PADS.map(([name], i) => (
            <button
              key={name}
              type="button"
              className={`${name}${lit === i ? " lit" : ""}`}
              aria-label={name}
              disabled={phase !== "main" || held}
              onPointerDown={() => tap(i)}
              onClick={(e) => {
                if (e.detail === 0) tap(i);
              }}
            />
          ))}
          <p role="status">
            {phase === "mulai"
              ? ""
              : held
                ? ""
                : phase === "lihat"
                  ? "Lihat"
                  : "Giliranmu"}
          </p>
          {(phase === "mulai" || held) && (
            <button
              type="button"
              className="btn primary iu-go"
              onClick={() => {
                if (held) {
                  setHeld(false);
                  show();
                } else next();
              }}
            >
              {held ? "Putar ulang" : "Mulai"}
            </button>
          )}
        </div>
      </div>
      {end && (
        <Result
          title="Salah urutan"
          score={angka(Math.max(0, round - 1))}
          text="ronde terlewati"
          record={end.record}
          onAgain={again}
        />
      )}
    </Frame>
  );
}
