import { Box, Story, Tips } from "../../../panduan";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useSize } from "../../ukuran";
import {
  buzz,
  calm,
  finish,
  Frame,
  fx,
  load,
  Modal,
  oops,
  play,
  Result,
  RUN,
  save,
} from "../../kit";
import {
  apply,
  CAP,
  COUNT,
  done,
  legal,
  mystery,
  replay,
  solve,
  start,
  stuck,
  whole,
  type Pour,
} from "./rules";
import "./style.css";

const ID = "warna";
interface Run {
  level: number;
  moves: Pour[];
}
const okRun = (r: Run) => {
  if (
    !Number.isInteger(r?.level) ||
    r.level < 1 ||
    r.level > COUNT ||
    !Array.isArray(r.moves)
  )
    return false;
  let s = start(r.level);
  for (const m of r.moves) {
    if (m !== "+") {
      const [a, b] = m.split(">").map(Number);
      if (!s.tubes[a] || !s.tubes[b] || !legal(s, a, b)) return false;
    }
    s = apply(s, m);
  }
  return true;
};
/** Warna dan tandanya; tandanya bisa dinyalakan kalau warnanya susah dibedakan */
const INKS: [string, string][] = [
  ["#e5352b", "M10 3l7.500 13.500h-15z"],
  ["#2370e0", "M4 4h12v12H4z"],
  ["#ffc21a", "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"],
  ["#23a455", "M10 2l8 8-8 8-8-8z"],
  ["#8b3fd1", "M7.500 3h5v4.500H17v5h-4.500V17h-5v-4.500H3v-5h4.500z"],
  [
    "#ff8420",
    "M10 2l2.400 5.500 6 .5-4.500 4 1.400 5.800L10 14.800l-5.300 3L6.100 12l-4.500-4 6-.5z",
  ],
  ["#5fd3f3", "M3 7h14v6H3z"],
  [
    "#ff7fbf",
    "M10 17.500C2 12 2 8 3 6c1.500-3 5.500-3 7 0 1.500-3 5.500-3 7 0 1 2 1 6-7 11.500z",
  ],
  ["#7a4a24", "M7 3h6v14H7z"],
  ["#b8e03c", "M10 3l8 7h-4v7H6v-7H2z"],
  [
    "#8c97a8",
    "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm0 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  ],
  ["#123c6e", "M3 3h5l2 4 2-4h5l-4.500 7L17 17h-5l-2-4-2 4H3l4.500-7z"],
];

const Glass = ({
  t,
  hid = 0,
  mark = false,
  gone = [],
  fresh = 0,
}: {
  t: number[];
  hid?: number;
  mark?: boolean;
  gone?: number[];
  fresh?: number;
}) => (
  <span className="wr-glass">
    {[...t, ...gone].map((c, i) => (
      <i
        key={i}
        className={`${i < hid ? "hid" : ""}${i >= t.length ? " out" : i >= t.length - fresh ? " in" : ""}`}
        style={{ "--c": INKS[c][0], bottom: `${i * 23.4}%` } as CSSProperties}
      >
        {i < hid
          ? "?"
          : mark && (
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d={INKS[c][1]} />
              </svg>
            )}
      </i>
    ))}
  </span>
);
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Satu tabung, satu warna",
    body: (
      <>
        <Box title="Coba tuang" tint="sea">
          <Story
            steps={[
              {
                art: (
                  <div className="wr-demo" aria-hidden="true">
                    <Glass t={[2, 1, 1]} />
                    <b>→</b>
                    <Glass t={[1]} />
                  </div>
                ),
                say: <>Ketuk tabung asal, lalu tujuannya.</>,
                tap: "Tuang",
              },
              {
                art: (
                  <div className="wr-demo" aria-hidden="true">
                    <Glass t={[2]} />
                    <b>→</b>
                    <Glass t={[1, 1, 1]} />
                  </div>
                ),
                say: "Lapisan sewarna di atas ikut tertuang sekaligus.",
                sound: "coin",
              },
            ]}
          />
        </Box>
        <Tips
          items={[
            [
              "yes",
              "Boleh",
              "Ke warna yang sama, atau ke tabung kosong, selama muat.",
            ],
            ["no", "Tidak boleh", "Menimpa warna lain."],
          ]}
        />
      </>
    ),
  },
  {
    id: "bantuan",
    name: "Bantuan",
    line: "Kalau mentok",
    body: (
      <Tips
        items={[
          ["turn", "Urungkan", "Sebanyak yang kamu mau."],
          ["tips", "Petunjuk", "Tuangan berikutnya yang pasti menuju selesai."],
          ["gift", "Tabung", "Tambah satu tabung kosong, sekali tiap level."],
          [
            "hide",
            "Level misteri",
            "Mulai level 15, tiap kelipatan lima. Warna ? terbuka setelah yang di atasnya dituang.",
          ],
          [
            "eye",
            "Susah bedakan warna?",
            "Nyalakan tanda bentuk di daftar level.",
          ],
          [
            "shield",
            "Pasti bisa",
            `Semua ${COUNT} level bisa selesai tanpa tabung tambahan.`,
          ],
        ]}
      />
    ),
  },
];

export default function Main() {
  const [top, setTop] = useState(() =>
    Math.min(
      COUNT + 1,
      load<number>(ID, "level", (x) => Number.isInteger(x) && x > 0) ?? 1,
    ),
  );
  const [run, setRun] = useState<Run>(
    () => load(ID, RUN, okRun) ?? { level: Math.min(top, COUNT), moves: [] },
  );
  const s = useMemo(() => replay(run.level, run.moves), [run]);
  const [held, setHeld] = useState(-1),
    [tip, setTip] = useState<[number, number] | null>(null),
    [list, setList] = useState(false);
  const [mark, setMark] = useState(
      () => load<number>(ID, "tanda", (x) => x === 1) === 1,
    ),
    [end, setEnd] = useState(false),
    [no, setNo] = useState(-1);
  /** Tuangan terakhir, selama animasinya jalan */
  const [pour, setPour] = useState<{
    a: number;
    b: number;
    n: number;
    c: number;
    key: number;
  } | null>(null);
  const { ref, w, h } = useSize(),
    plan = useRef<{ moves: Pour[]; at: number } | null>(null);
  const finished = done(s);
  useEffect(() => {
    if (pour) {
      const t = setTimeout(() => setPour(null), 520);
      return () => clearTimeout(t);
    }
  }, [pour]);
  useEffect(() => {
    if (no >= 0) {
      const t = setTimeout(() => setNo(-1), 320);
      return () => clearTimeout(t);
    }
  }, [no]);
  // Selesai: dicatat sekali, juga kalau aplikasinya ditutup tepat sebelum hasilnya muncul
  useEffect(() => {
    if (!finished || end) return;
    finish(ID, { won: true, score: run.level });
    if (run.level + 1 > top) {
      setTop(run.level + 1);
      save(ID, "level", run.level + 1);
    }
    const t = setTimeout(
      () => {
        setEnd(true);
        play("win");
        buzz([20, 50, 20, 50, 60]);
      },
      calm() ? 0 : 650,
    );
    return () => clearTimeout(t);
  }, [finished]);

  const commit = (moves: Pour[]) => {
    const r = { ...run, moves };
    setRun(r);
    save(ID, RUN, moves.length ? r : null);
    setHeld(-1);
    setTip(null);
  };
  const open = (level: number) => {
    setRun({ level, moves: [] });
    save(ID, RUN, null);
    plan.current = null;
    setHeld(-1);
    setTip(null);
    setEnd(false);
    setPour(null);
    setList(false);
  };
  const tap = (i: number) => {
    if (finished) return;
    const t = s.tubes[i];
    if (held < 0) {
      if (!t.length) return;
      if (whole(t)) {
        setNo(i);
        return;
      }
      setHeld(i);
      if (tip?.[0] !== i) setTip(null);
      buzz(6);
      fx((tone) => tone(0, 520, 0.05, 0.1, "sine", 640));
      return;
    }
    if (held === i) {
      setHeld(-1);
      fx((tone) => tone(0, 600, 0.05, 0.08, "sine", 480));
      return;
    }
    if (!legal(s, held, i)) {
      setNo(i);
      buzz([15, 30, 15]);
      setHeld(t.length && !whole(t) ? i : -1);
      return;
    }
    const m = `${held}>${i}`,
      next = apply(s, m),
      n = next.tubes[i].length - t.length,
      p = plan.current;
    if (p && p.moves[p.at] === m) p.at++;
    else plan.current = null;
    setPour({
      a: held,
      b: i,
      n,
      c: s.tubes[held].at(-1)!,
      key: run.moves.length,
    });
    const f = 300 + next.tubes[i].length * 70,
      full = whole(next.tubes[i]);
    fx((tone, noise) => {
      for (let k = 0; k < n * 2 + 1; k++) {
        tone(0.12 + k * 0.07, f + k * 40, 0.07, 0.1, "sine", f + 120 + k * 40);
      }
      noise(0.12, 1400, 0.12 + n * 0.1, 0.08, 1.5);
      if (full) {
        tone(0.42, 784, 0.12, 0.16, "triangle");
        tone(0.52, 1175, 0.25, 0.16, "triangle");
      }
    });
    buzz(full ? [10, 40, 25] : 10);
    commit([...run.moves, m]);
  };
  const undo = () => {
    if (!run.moves.length || finished) return;
    plan.current = null;
    setPour(null);
    commit(run.moves.slice(0, -1));
  };
  const help = () => {
    if (finished) return;
    let p = plan.current;
    const ok = (m?: Pour) => {
      if (!m) return false;
      const [a, b] = m.split(">").map(Number);
      return legal(s, a, b);
    };
    if (!p || !ok(p.moves[p.at])) {
      const path = solve(s);
      if (!path?.length) {
        oops(
          run.moves.includes("+")
            ? "Dari sini buntu. Urungkan beberapa langkah"
            : "Dari sini buntu. Urungkan, atau tambah tabung",
        );
        return;
      }
      p = plan.current = { moves: path, at: 0 };
    }
    setHeld(-1);
    setTip(p.moves[p.at].split(">").map(Number) as [number, number]);
  };

  // Susunan baris yang membuat tabungnya paling besar
  const count = s.tubes.length;
  let best = { rows: 1, u: 0, per: count };
  for (let rows = 1; rows <= 4; rows++) {
    const per = Math.ceil(count / rows),
      u = Math.min((w - 12) / (per * 1.42), (h - 10) / (rows * 4.9), 62);
    if (u > best.u) best = { rows, u, per };
  }
  const rows = Array.from({ length: best.rows }, (_, r) =>
    s.tubes.map((_, i) => i).slice(r * best.per, (r + 1) * best.per),
  );
  const place = (i: number) => {
    const r = Math.floor(i / best.per),
      n = rows[r]?.length ?? 1;
    return { x: ((i % best.per) - (n - 1) / 2) * 1.42, y: r * 4.9 };
  };
  const dead = !finished && stuck(s);
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => open(run.level)}
      ask={run.moves.length > 0 && !finished}
      nums={[
        { label: mystery(run.level) ? "Misteri" : "Level", value: run.level },
        { label: "Tuangan", value: run.moves.filter((m) => m !== "+").length },
      ]}
      tools={
        !end && (
          <>
            <button className="btn" onClick={() => setList(true)}>
              Level
            </button>
            <button
              className="btn"
              disabled={run.moves.includes("+") || finished}
              onClick={() => {
                plan.current = null;
                commit([...run.moves, "+"]);
              }}
            >
              + Tabung
            </button>
            <button className="btn" disabled={finished} onClick={help}>
              Petunjuk
            </button>
            <button
              className={`btn${dead ? " primary" : ""}`}
              disabled={!run.moves.length || finished}
              onClick={undo}
            >
              Urungkan
            </button>
          </>
        )
      }
    >
      <div
        className="wr"
        ref={ref}
        style={{ "--u": `${best.u}px` } as CSSProperties}
      >
        {w > 0 &&
          rows.map((r, y) => (
            <div key={y} className="wr-row">
              {r.map((i) => {
                const t = s.tubes[i],
                  from = pour?.a === i,
                  to = pour?.b === i,
                  full = whole(t);
                const A = place(i),
                  B = pour ? place(pour.b) : A,
                  side = B.x > A.x || (B.x === A.x && A.x < 0) ? 1 : -1;
                const fly =
                  from && !calm()
                    ? ({
                        "--fx": `${(B.x - A.x - side * 0.9) * best.u}px`,
                        "--fy": `${(B.y - A.y - 2.2) * best.u}px`,
                        "--fr": `${side * 62}deg`,
                      } as CSSProperties)
                    : undefined;
                const names = t
                  .map((c, k) => (k < s.hid[i] ? "tertutup" : `warna ${c + 1}`))
                  .join(", ");
                return (
                  <button
                    key={from ? `${i}-${pour!.key}` : i}
                    type="button"
                    aria-label={`Tabung ${i + 1}: ${names || "kosong"}`}
                    aria-pressed={held === i}
                    style={fly}
                    className={`wr-tube${held === i ? " up" : ""}${from ? " pouring" : ""}${full ? " full" : ""}${no === i ? " no" : ""}${tip?.[0] === i ? " tipa" : tip?.[1] === i ? " tipb" : ""}`}
                    onClick={() => tap(i)}
                  >
                    <Glass
                      t={t}
                      hid={s.hid[i]}
                      mark={mark}
                      gone={from ? Array(pour!.n).fill(pour!.c) : []}
                      fresh={to ? pour!.n : 0}
                    />
                    {to && !calm() && (
                      <span
                        className="wr-jet"
                        key={pour!.key}
                        style={
                          {
                            "--c": INKS[pour!.c][0],
                            "--len": `${(CAP - t.length + pour!.n) * 0.87 + 0.5}`,
                          } as CSSProperties
                        }
                      />
                    )}
                    {full && (
                      <svg
                        className="wr-ok"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path d="M5 12.500l4.500 4.500L19 7.500" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        {dead && !pour && (
          <p className="wr-dead" role="status">
            Tidak ada tuangan yang tersisa
          </p>
        )}
      </div>
      {list && (
        <Modal
          label="Pilih level"
          className="wr-list"
          onClose={() => setList(false)}
        >
          <h2>Level</h2>
          <label className="wr-mark">
            <input
              type="checkbox"
              checked={mark}
              onChange={(e) => {
                setMark(e.target.checked);
                save(ID, "tanda", e.target.checked ? 1 : null);
              }}
            />{" "}
            Tanda bentuk di tiap warna
          </label>
          <div>
            {Array.from(
              { length: Math.min(COUNT, top + 14) },
              (_, i) => i + 1,
            ).map((l) => (
              <button
                key={l}
                autoFocus={l === run.level}
                aria-label={`Level ${l}${l < top ? ", selesai" : l > top ? ", terkunci" : ""}`}
                aria-current={l === run.level || undefined}
                className={`${l < top ? "won" : ""}${mystery(l) ? " mis" : ""}`}
                disabled={l > top}
                onClick={() =>
                  l === run.level && !finished ? setList(false) : open(l)
                }
              >
                {l}
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => setList(false)}>
            Tutup
          </button>
        </Modal>
      )}
      {end && (
        <Result
          title={
            run.level === COUNT
              ? "Tamat semua level!"
              : `Level ${run.level} beres`
          }
          party={run.level % 10 === 0 || run.level === COUNT}
          again={run.level === COUNT ? "Ulang dari awal" : "Level berikutnya"}
          onAgain={() => open(run.level === COUNT ? 1 : run.level + 1)}
          text={
            mystery(run.level + 1) && run.level < COUNT
              ? "Berikutnya level misteri: warna bawahnya tertutup."
              : undefined
          }
          nums={[
            {
              label: "Tuangan",
              value: run.moves.filter((m) => m !== "+").length,
            },
            {
              label: "Level selesai",
              value: `${Math.min(COUNT, top - 1)}/${COUNT}`,
            },
          ]}
        />
      )}
    </Frame>
  );
}
