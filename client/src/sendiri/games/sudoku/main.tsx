import { Box, Goal, Ic, Quiz, Tips } from "../../../panduan";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  buzz,
  finish,
  Frame,
  fx,
  jam,
  load,
  oops,
  play,
  Result,
  RUN,
  save,
  stats,
  useClock,
} from "../../kit";
import {
  LEVELS,
  nextStep,
  PEERS,
  puzzle,
  solve,
  type Level,
  type Step,
} from "./rules";
import "./style.css";

const ID = "sudoku";
/** Satu perubahan yang bisa diurungkan: [kotak, angka lama, catatan lama] */
type Was = [number, number, number][];
interface Run {
  level: Level;
  given: number[];
  grid: number[];
  notes: number[];
  past: Was[];
  wrong: number;
  hints: number;
  ms: number;
}
const grid81 = (g: unknown, max: number) =>
  Array.isArray(g) &&
  g.length === 81 &&
  g.every((v) => Number.isInteger(v) && v >= 0 && v <= max);
const okRun = (r: Run) =>
  LEVELS.some((l) => l.id === r?.level) &&
  grid81(r.given, 9) &&
  grid81(r.grid, 9) &&
  grid81(r.notes, 1022) &&
  Array.isArray(r.past) &&
  typeof r.ms === "number" &&
  solve(r.given) !== null;
const nameOf = (l: Level) => LEVELS.find((x) => x.id === l)!.name;
const ABOUT: Record<Level, string> = {
  gampang: "Banyak angka, santai",
  sedang: "Perlu teliti sedikit",
  susah: "Perlu lihat dua arah sekaligus",
  ahli: "Siapkan catatan",
};

const Mini = ({
  rows,
  hot,
  ink = [],
}: {
  rows: string[];
  hot: number[];
  ink?: number[];
}) => (
  <div className="sd-mini" aria-hidden="true">
    {rows.flatMap((r, y) =>
      [...r].map((c, x) => (
        <i
          key={y * 3 + x}
          className={`${hot.includes(y * 3 + x) ? "key" : ""} ${ink.includes(y * 3 + x) ? "ink" : ""}`}
        >
          {c === "." ? "" : c}
        </i>
      )),
    )}
  </div>
);
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "1 sampai 9, tanpa kembar",
    body: (
      <>
        <Goal
          art={<Ic n="grid" />}
          top="Tiap baris, kolom, dan kotak 3x3"
          big="angka 1-9"
          bottom="masing-masing sekali"
        />
        <Box title="Coba isi tengahnya" tint="sun">
          <Quiz
            questions={[
              {
                art: <Mini rows={["534", "6 2", "198"]} hot={[4]} ink={[]} />,
                ask: "Angka berapa yang di tengah?",
                options: [
                  { name: "2", why: "Sudah ada di kotak ini." },
                  {
                    name: "7",
                    ok: true,
                    why: "1, 2, 3, 4, 5, 6, 8, 9 sudah ada.",
                  },
                  { name: "9", why: "Sudah ada di kotak ini." },
                ],
              },
            ]}
          />
        </Box>
        <p>
          Ketuk kotaknya, lalu angkanya di bawah. Angka yang salah langsung
          merah.
        </p>
      </>
    ),
  },
  {
    id: "catatan",
    name: "Catatan",
    line: "Alat bantu",
    art: <Ic n="pencil" />,
    body: (
      <Tips
        items={[
          [
            "pencil",
            "Catat",
            "Tulis angka kecil sebagai kemungkinan. Yang sudah tidak mungkin terhapus sendiri.",
          ],
          ["eye", "Sorot", "Ketuk angka mana saja untuk menyorot yang sama."],
          [
            "tips",
            "Petunjuk",
            "Menunjukkan kotak yang bisa diisi berikut alasannya. Ketuk lagi untuk mengisi.",
          ],
          ["clock", "Rekor waktu", "Dicatat kalau selesai tanpa petunjuk."],
          ["shield", "Satu jawaban", "Selalu bisa dipecahkan tanpa menebak."],
        ]}
      />
    ),
  },
];
const why = (s: Step) =>
  ({
    sisa: `Kotak ini cuma bisa diisi ${s.val}. Angka lain sudah ada di sekitarnya.`,
    baris: `Di baris ini, ${s.val} cuma muat di sini.`,
    kolom: `Di kolom ini, ${s.val} cuma muat di sini.`,
    kotak: `Di kotak 3x3 ini, ${s.val} cuma muat di sini.`,
  })[s.how] +
  (s.tech === 1
    ? ""
    : ` Kuncinya: ${["", "", "angka yang terkunci di satu baris atau kolom", "pasangan angka", "tigaan angka", "pola X-Wing"][s.tech]}.`);

export default function Main() {
  const [run, setRun] = useState<Run | null>(() => load(ID, RUN, okRun));
  const [at, setAt] = useState(40),
    [pen, setPen] = useState(false),
    [tip, setTip] = useState<Step | null>(null);
  const [end, setEnd] = useState<{ record: boolean; run: Run } | null>(null);
  const clock = useClock(!!run && !end, run?.ms);
  const answer = useMemo(() => (run ? solve(run.given)! : []), [run?.given]);
  const now = useRef(run);
  now.current = run;
  // Waktunya ikut tersimpan walau tidak ada kotak yang diisi
  useEffect(() => {
    const keep = () => {
      if (now.current && !end)
        save(ID, RUN, { ...now.current, ms: Math.round(clock.now()) });
    };
    const hide = () => {
      if (document.hidden) keep();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      keep();
    };
  }, [end]);

  const start = (level: Level) => {
    const given = puzzle(level),
      r: Run = {
        level,
        given,
        grid: [...given],
        notes: Array(81).fill(0),
        past: [],
        wrong: 0,
        hints: 0,
        ms: 0,
      };
    clock.set(0);
    setRun(r);
    save(ID, RUN, r);
    setAt(given.indexOf(0));
    setPen(false);
    setTip(null);
    setEnd(null);
  };
  const commit = (next: Run) => {
    const r = {
      ...next,
      ms: Math.round(clock.now()),
      past: next.past.slice(-200),
    };
    setRun(r);
    if (r.grid.every((v, i) => v === answer[i])) {
      const { record } = finish(ID, {
        mode: r.level,
        won: true,
        low: true,
        score: r.hints ? undefined : r.ms,
      });
      now.current = null;
      setEnd({ record, run: r });
      play("win");
      buzz([20, 50, 20, 50, 60]);
    } else save(ID, RUN, r);
  };
  const put = (i: number, v: number, by: "pemain" | "petunjuk" = "pemain") => {
    if (!run || end) return;
    setTip(null);
    if (run.given[i]) {
      if (by === "pemain") oops("Angka soal tidak bisa diganti");
      return;
    }
    const cells = [...run.grid],
      notes = [...run.notes],
      was: Was = [[i, cells[i], notes[i]]];
    if (pen && v && by === "pemain") {
      if (cells[i]) return oops("Hapus dulu angkanya");
      notes[i] ^= 1 << v;
      fx((tone) => tone(0, 520, 0.03, 0.07, "triangle"));
      return commit({ ...run, notes, past: [...run.past, was] });
    }
    if (!v && !cells[i] && !notes[i]) return;
    cells[i] = cells[i] === v ? 0 : v;
    notes[i] = 0;
    const bad = cells[i] > 0 && cells[i] !== answer[i];
    if (cells[i] && !bad)
      for (const p of PEERS[i])
        if (notes[p] & (1 << v)) {
          was.push([p, cells[p], notes[p]]);
          notes[p] &= ~(1 << v);
        }
    if (bad) {
      buzz([25, 40, 25]);
      fx((tone) => tone(0, 180, 0.16, 0.14, "square", 140));
    } else if (cells[i]) {
      buzz(10);
      const f = 392 * 2 ** (v / 12);
      fx((tone) => tone(0, f, 0.1, 0.16, "triangle", f * 1.2));
    }
    commit({
      ...run,
      grid: cells,
      notes,
      past: [...run.past, was],
      wrong: run.wrong + +bad,
      hints: run.hints + +(by === "petunjuk"),
    });
  };
  const undo = () => {
    if (!run?.past.length || end) return;
    const cells = [...run.grid],
      notes = [...run.notes],
      was = run.past.at(-1)!;
    for (const [i, v, n] of was) {
      cells[i] = v;
      notes[i] = n;
    }
    setAt(was[0][0]);
    setTip(null);
    commit({ ...run, grid: cells, notes, past: run.past.slice(0, -1) });
  };
  const help = () => {
    if (!run || end) return;
    if (tip) return put(tip.cell, tip.val, "petunjuk");
    // Angka yang salah dianggap kosong, supaya petunjuknya tetap benar
    const s = nextStep(run.grid.map((v, i) => (v === answer[i] ? v : 0)));
    if (s) {
      setTip(s);
      setAt(s.cell);
    }
  };
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (
      !run ||
      end ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      document.querySelector("dialog[open]")
    )
      return;
    const to = (
      {
        ArrowUp: at - 9,
        ArrowDown: at + 9,
        ArrowLeft: at % 9 ? at - 1 : -1,
        ArrowRight: at % 9 < 8 ? at + 1 : -1,
      } as Record<string, number>
    )[e.key];
    if (to !== undefined) {
      e.preventDefault();
      if (to >= 0 && to < 81) {
        setAt(to);
        setTip(null);
      }
    } else if (/^[1-9]$/.test(e.key)) put(at, +e.key);
    else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0")
      put(at, 0);
    else if (e.key === "c") setPen((x) => !x);
    else if (e.key === "z") undo();
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => keys.current(e);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  if (!run)
    return (
      <Frame id={ID} guide={GUIDE}>
        <div className="sd-pick">
          <h2>Pilih tingkat</h2>
          {LEVELS.map(({ id, name }, i) => {
            const s = stats(ID, id);
            return (
              <button key={id} className="btn" onClick={() => start(id)}>
                <span className="sd-dots" aria-hidden="true">
                  {[0, 1, 2, 3].map((k) => (
                    <i key={k} className={k <= i ? "on" : ""} />
                  ))}
                </span>
                <span>
                  <b>{name}</b>
                  <small>
                    {s.wins
                      ? `${s.wins} selesai${s.best ? `, tercepat ${jam(s.best)}` : ""}`
                      : ABOUT[id]}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      </Frame>
    );
  const same = run.grid[at],
    left = (v: number) =>
      9 - run.grid.filter((x, i) => x === v && answer[i] === v).length;
  const near = tip ? new Set([...tip.unit, tip.cell]) : new Set(PEERS[at]);
  const pick = () => {
    save(ID, RUN, null);
    now.current = null;
    setRun(null);
    setEnd(null);
    setTip(null);
  };
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={pick}
      ask={!end && run.past.length > 0}
      nums={[
        { label: "Tingkat", value: nameOf(run.level) },
        { label: "Salah", value: run.wrong },
        { label: "Waktu", value: jam(end ? end.run.ms : clock.now()) },
      ]}
      tools={
        <div className="sd-pad">
          <div className="sd-acts">
            <button disabled={!run.past.length} onClick={undo}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5L3.500 9.500 8 14M4 9.500h10a5.500 5.500 0 0 1 0 11h-3" />
              </svg>
              Urungkan
            </button>
            <button
              disabled={!!run.given[at] || (!run.grid[at] && !run.notes[at])}
              onClick={() => put(at, 0)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 6h11v12H9l-6-6zM12 9.500l5 5M17 9.500l-5 5" />
              </svg>
              Hapus
            </button>
            <button aria-pressed={pen} onClick={() => setPen(!pen)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z" />
              </svg>
              Catat{pen ? ": nyala" : ""}
            </button>
            <button className={tip ? "go" : ""} onClick={help}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 17.500h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0L15 17.500H9z" />
              </svg>
              {tip ? "Isikan" : "Petunjuk"}
            </button>
          </div>
          <div className="sd-nums">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => {
              const n = left(v);
              return (
                <button
                  key={v}
                  className={pen ? "pen" : ""}
                  disabled={n <= 0}
                  aria-label={`${v}, sisa ${n}`}
                  onClick={() => put(at, v)}
                >
                  <b>{v}</b>
                  <small>{n > 0 ? n : ""}</small>
                </button>
              );
            })}
          </div>
        </div>
      }
    >
      <div className="sd">
        <p className="sd-tip" aria-live="polite">
          {tip && !end ? why(tip) : ""}
        </p>
        <div
          className={`sd-grid${end ? " done" : ""}`}
          role="grid"
          aria-label="Papan Sudoku"
        >
          {run.grid.map((v, i) => {
            const bad = v > 0 && v !== answer[i],
              x = i % 9,
              y = Math.floor(i / 9);
            const cls = [
              run.given[i] ? "given" : "",
              bad ? "bad" : "",
              end ? "" : i === at ? "at" : near.has(i) ? "near" : "",
              !end && same && v === same && i !== at ? "same" : "",
              tip?.cell === i ? "tip" : "",
              x % 3 === 2 && x < 8 ? "r" : "",
              y % 3 === 2 && y < 8 ? "b" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                key={i}
                type="button"
                role="gridcell"
                tabIndex={i === at ? 0 : -1}
                className={cls}
                style={
                  end ? { animationDelay: `${(x + y) * 45}ms` } : undefined
                }
                aria-label={`Baris ${y + 1} kolom ${x + 1}, ${v ? `${v}${bad ? ", salah" : ""}` : "kosong"}`}
                onClick={() => {
                  setAt(i);
                  setTip(null);
                }}
              >
                {v ||
                  (run.notes[i] ? (
                    <span>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <i key={n} className={same === n ? "on" : ""}>
                          {run.notes[i] & (1 << n) ? n : ""}
                        </i>
                      ))}
                    </span>
                  ) : (
                    ""
                  ))}
              </button>
            );
          })}
        </div>
      </div>
      {end && (
        <Result
          title="Beres semua!"
          party
          record={end.record}
          score={jam(end.run.ms)}
          again="Soal baru"
          onAgain={() => start(run.level)}
          text={
            end.run.hints
              ? "Pakai petunjuk, jadi waktunya tidak masuk rekor."
              : end.run.wrong
                ? undefined
                : "Tanpa salah dan tanpa petunjuk. Rapi!"
          }
          nums={[
            { label: "Tingkat", value: nameOf(run.level) },
            { label: "Salah", value: end.run.wrong },
            { label: "Petunjuk", value: end.run.hints },
          ]}
        >
          <button className="btn" onClick={pick}>
            Ganti tingkat
          </button>
        </Result>
      )}
    </Frame>
  );
}
