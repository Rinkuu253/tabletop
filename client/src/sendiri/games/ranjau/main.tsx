import { Box, Quiz, Story, Tips } from "../../../panduan";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as Click,
  type PointerEvent as Touch,
} from "react";
import {
  buzz,
  finish,
  Frame,
  fx,
  jam,
  load,
  oops,
  play as sound,
  Result,
  RUN,
  save,
  stats,
  useClock,
} from "../../kit";
import { Icon } from "./art";
import {
  dig,
  fresh,
  hint,
  LEVEL,
  mark,
  near,
  okRun,
  won,
  type Level,
  type Run,
} from "./rules";
import "./style.css";

const ID = "ranjau";
const LEVELS = Object.keys(LEVEL) as Level[];
const Pic = ({ rows }: { rows: string[] }) => (
  <div
    className="rj-pic"
    style={{ gridTemplateColumns: `repeat(${rows[0].length}, 36px)` }}
    aria-hidden="true"
  >
    {[...rows.join("")].map((c, i) => (
      <i
        key={i}
        className={
          c === "#" || c === "F" ? "lid" : c === "!" ? "lid tip" : `n${c}`
        }
      >
        {c === "F" ? <Icon of="flag" /> : /[1-8]/.test(c) ? c : ""}
      </i>
    ))}
  </div>
);
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Angka itu petunjuk",
    body: (
      <>
        <Box title="Di mana ranjaunya?" tint="sea">
          <Quiz
            questions={[
              {
                art: <Pic rows={["#21", "2F1", "111"]} />,
                ask: "Angka 2 di atas cuma menempel ke satu bendera dan satu petak tertutup. Petak tertutup itu?",
                options: [
                  {
                    name: "Ranjau",
                    ok: true,
                    why: "Angka 2 berarti ada 2 ranjau di sekelilingnya, dan cuma dua petak itu calonnya.",
                  },
                  {
                    name: "Aman",
                    why: "Angka 2 butuh dua ranjau di sekelilingnya.",
                  },
                ],
              },
            ]}
          />
        </Box>
        <Tips
          items={[
            ["goal", "Ketuk", "Membuka petak."],
            [
              "flag",
              "Tekan tahan",
              "Pasang atau cabut bendera. Bisa lewat tombol Bendera.",
            ],
            [
              "bolt",
              "Ketuk angkanya",
              "Kalau benderanya sudah pas, sisa petak di sekelilingnya terbuka sekaligus.",
            ],
            [
              "shield",
              "Selalu adil",
              "Petak pertama aman, dan papannya selalu bisa selesai tanpa menebak.",
            ],
          ]}
        />
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Pola yang sering muncul",
    body: (
      <>
        <Box title="Pola 1-2-1 di tepi" tint="sun">
          <Story
            steps={[
              {
                art: <Pic rows={["000", "121", "###"]} />,
                say: "Tiga petak tertutup di bawah 1-2-1. Mana yang ranjau?",
                tap: "Buka jawabannya",
              },
              {
                art: <Pic rows={["000", "121", "F!F"]} />,
                say: "Di bawah kedua angka 1 ranjau, yang di bawah angka 2 aman.",
                sound: "coin",
              },
            ]}
          />
        </Box>
        <Tips
          items={[
            [
              "eye",
              "Angka 1 sendirian",
              "Cuma menempel ke satu petak tertutup? Pasti ranjau.",
            ],
            [
              "tips",
              "Mentok?",
              "Petunjuk membuka petak aman, atau mencabut bendera yang salah. Tidak masuk rekor waktu.",
            ],
            ["grid", "Di laptop", "Klik kanan untuk bendera."],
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
      fresh(load<Level>(ID, "tingkat", (x) => x in LEVEL) ?? "mudah"),
  );
  const [flagging, setFlagging] = useState(false),
    [end, setEnd] = useState<{ record: boolean; won: boolean } | null>(null),
    [lit, setLit] = useState(-1);
  const { w, h, mines } = LEVEL[run.level],
    num = useMemo(() => near(run), [run.mines, run.level]),
    bombs = useMemo(() => new Set(run.mines), [run.mines]);
  const started = run.mines.length > 0,
    clock = useClock(started && !end, run.ms);
  const now = useRef({ run, clock });
  now.current = { run, clock };
  const press = useRef<{
    k: number;
    id: number;
    x: number;
    y: number;
    t: ReturnType<typeof setTimeout>;
    done: boolean;
  } | null>(null);
  // Waktu ikut tersimpan saat ditinggal, bukan cuma saat ada petak dibuka
  useEffect(() => {
    const keep = () => {
      const { run: r, clock: c } = now.current;
      if (r.mines.length && r.boom < 0 && !won(r))
        save(ID, RUN, { ...r, ms: Math.round(c.now()) });
    };
    document.addEventListener("visibilitychange", keep);
    addEventListener("pagehide", keep);
    return () => {
      keep();
      document.removeEventListener("visibilitychange", keep);
      removeEventListener("pagehide", keep);
      clearTimeout(press.current?.t);
    };
  }, []);

  const put = (r: Run) => {
    const next = { ...r, ms: Math.round(clock.now()) };
    setRun(next);
    setLit(-1);
    if (r.boom >= 0 || won(r)) {
      const ok = r.boom < 0;
      now.current.run = next;
      const res = finish(ID, {
        mode: r.level,
        won: ok,
        low: true,
        score: ok && !r.hints ? next.ms : undefined,
      });
      if (ok) {
        sound("win");
        buzz([20, 40, 20, 40, 60]);
      } else {
        sound("boom");
        buzz([60, 40, 160]);
      }
      setTimeout(
        () => setEnd({ record: res.record, won: ok }),
        ok ? 500 : 1100,
      );
    } else save(ID, RUN, next);
  };
  const over = run.boom >= 0 || won(run);
  const flag = (k: number) => {
    if (over || run.open[k]) return;
    if (!started) {
      oops("Buka satu petak dulu");
      return;
    }
    fx((tone, noise) => {
      noise(0, 900, 0.05, 0.3, 2);
      tone(0.02, run.flag[k] ? 420 : 620, 0.07, 0.14, "triangle");
    });
    buzz(run.flag[k] ? 10 : 25);
    put(mark(run, k));
  };
  const open = (k: number) => {
    const r = dig(run, k);
    if (r === run) return;
    const n = r.open.filter(Boolean).length - run.open.filter(Boolean).length;
    if (r.boom < 0) {
      fx((tone, noise) => {
        for (let i = 0; i < Math.min(5, Math.ceil(n / 3)); i++)
          noise(i * 0.035, 1500 + i * 260, 0.05, 0.22, 2);
        tone(0, 300, 0.05, 0.12, "triangle", 220);
      });
      buzz(8);
    }
    put(r);
  };
  const act = (k: number) =>
    flagging && started && !run.open[k] ? flag(k) : open(k);

  const cellOf = (e: Touch | Click) => {
    const v = (e.target as Element).closest<HTMLElement>("[data-k]")?.dataset.k;
    return v === undefined ? -1 : Number(v);
  };
  const down = (e: Touch) => {
    const k = cellOf(e);
    if (k < 0 || e.button || over || press.current) return;
    const p = {
      k,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      done: false,
      t: setTimeout(() => {
        p.done = true;
        flag(k);
      }, 320),
    };
    press.current = p;
  };
  const move = (e: Touch) => {
    const p = press.current;
    if (
      p &&
      p.id === e.pointerId &&
      !p.done &&
      Math.hypot(e.clientX - p.x, e.clientY - p.y) > 14
    ) {
      clearTimeout(p.t);
      p.done = true;
    }
  };
  const up = (e: Touch, ok: boolean) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    clearTimeout(p.t);
    press.current = null;
    if (ok && !p.done) act(p.k);
  };

  const again = (level = run.level) => {
    save(ID, "tingkat", level);
    save(ID, RUN, null);
    clock.set(0);
    setRun(fresh(level));
    setEnd(null);
    setLit(-1);
    setFlagging(false);
  };
  const help = () => {
    const x = hint(run);
    if (!x) return;
    const r = { ...run, hints: run.hints + 1 };
    if (x.wrong) {
      oops("Bendera itu salah tempat, sudah dicabut");
      put(mark(r, x.at));
    } else put(dig({ ...r, flag: r.flag.with(x.at, false) }, x.at));
    setLit(x.at);
    buzz(15);
  };
  const best = stats(ID, run.level).best;
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={() => again()}
      ask={started && !over}
      nums={[
        {
          label: "Ranjau",
          value: mines - run.flag.filter((f, k) => f && !run.open[k]).length,
        },
        { label: "Waktu", value: jam(over ? run.ms : clock.now()) },
        { label: "Tercepat", value: best === null ? "-" : jam(best) },
      ]}
      tools={
        !started ? (
          <div className="rj-levels" role="group" aria-label="Tingkat">
            {LEVELS.map((l) => (
              <button
                key={l}
                aria-pressed={l === run.level}
                onClick={() => again(l)}
              >
                <b>{LEVEL[l].name}</b>
                <small>{LEVEL[l].mines} ranjau</small>
              </button>
            ))}
          </div>
        ) : (
          !end && (
            <>
              <button
                className="btn rj-mode"
                aria-pressed={flagging}
                disabled={over}
                onClick={() => setFlagging(!flagging)}
              >
                <Icon of="flag" />
                {flagging ? "Bendera nyala" : "Bendera"}
              </button>
              <button className="btn" disabled={over} onClick={help}>
                Petunjuk
              </button>
            </>
          )
        )
      }
    >
      <div
        className={`rj-board${flagging ? " flagging" : ""}`}
        style={{ "--w": w, "--h": h } as CSSProperties}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e, true)}
        onPointerCancel={(e) => up(e, false)}
        onPointerLeave={(e) => up(e, false)}
        onContextMenu={(e) => {
          e.preventDefault();
          const k = cellOf(e);
          if (
            k >= 0 &&
            (e.nativeEvent as unknown as PointerEvent).pointerType !==
              "touch" &&
            !press.current
          )
            flag(k);
        }}
      >
        {run.open.map((o, k) => {
          const bomb = bombs.has(k),
            show = run.boom >= 0 && bomb,
            wrong = run.boom >= 0 && run.flag[k] && !bomb,
            x = k % w,
            y = Math.floor(k / w);
          const cls = o
            ? `dug n${num[k]}${(x + y) % 2 ? " alt" : ""}`
            : show && !run.flag[k]
              ? `dug mine${k === run.boom ? " boom" : ""}`
              : `lid${(x + y) % 2 ? " alt" : ""}`;
          return (
            <button
              key={k}
              data-k={k}
              className={`${cls}${lit === k ? " lit" : ""}`}
              style={
                show
                  ? ({
                      "--d": `${run.boom >= 0 ? Math.hypot(x - (run.boom % w), y - Math.floor(run.boom / w)) * 70 : 0}ms`,
                    } as CSSProperties)
                  : undefined
              }
              aria-label={`Baris ${y + 1} kolom ${x + 1}, ${o ? num[k] || "kosong" : run.flag[k] ? "bendera" : "tertutup"}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  act(k);
                } else if (e.key === "f") flag(k);
                else {
                  const to = {
                    ArrowUp: k - w,
                    ArrowDown: k + w,
                    ArrowLeft: x ? k - 1 : -1,
                    ArrowRight: x < w - 1 ? k + 1 : -1,
                  }[e.key];
                  if (to !== undefined && to >= 0) {
                    e.preventDefault();
                    (
                      e.currentTarget.parentElement!.children[to] as
                        HTMLElement | undefined
                    )?.focus();
                  }
                }
              }}
              tabIndex={k ? -1 : 0}
            >
              {o ? (
                num[k] || ""
              ) : wrong ? (
                <>
                  <Icon of="flag" />
                  <s />
                </>
              ) : run.flag[k] ? (
                <Icon of="flag" />
              ) : show ? (
                <Icon of="mine" />
              ) : null}
            </button>
          );
        })}
      </div>
      {end && (
        <Result
          title={end.won ? "Bersih!" : "Duar!"}
          party={end.won}
          score={end.won ? jam(run.ms) : undefined}
          record={end.record}
          onAgain={() => again()}
          text={
            end.won
              ? run.hints
                ? `Dibantu ${run.hints} petunjuk, jadi tidak masuk rekor.`
                : undefined
              : `Sisa ${run.open.length - run.mines.length - run.open.filter(Boolean).length} petak aman lagi.`
          }
          nums={(() => {
            const s = stats(ID, run.level);
            return [
              {
                label: `Menang ${LEVEL[run.level].name}`,
                value: `${s.wins}/${s.plays}`,
              },
              { label: "Beruntun", value: s.streak },
              { label: "Tercepat", value: s.best === null ? "-" : jam(s.best) },
            ];
          })()}
        >
          <div className="rj-levels" role="group" aria-label="Tingkat">
            {LEVELS.map((l) => (
              <button
                key={l}
                aria-pressed={l === run.level}
                onClick={() => again(l)}
              >
                <b>{LEVEL[l].name}</b>
                <small>{LEVEL[l].mines} ranjau</small>
              </button>
            ))}
          </div>
        </Result>
      )}
    </Frame>
  );
}
