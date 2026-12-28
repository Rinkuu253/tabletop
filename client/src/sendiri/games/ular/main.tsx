import { Goal, Grid, Ic, Pick, Tips } from "../../../panduan";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  angka,
  buzz,
  finish,
  Frame,
  fx,
  load,
  play as sound,
  Result,
  RUN,
  save,
  stats,
  useSwipe,
} from "../../kit";
import { useTheme } from "../../../theme";
import { bonus, fruit, paint, rock } from "./draw";
import {
  BONUS,
  fresh,
  H,
  okRun,
  PACE,
  speed,
  steer,
  step,
  W,
  type Bonus,
  type Pace,
  type Run,
} from "./rules";
import "./style.css";

const ID = "ular";
const PACES = Object.keys(PACE) as Pace[];
const Icon = ({ draw }: { draw: (c: CanvasRenderingContext2D) => void }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.setTransform(84, 0, 0, 84, 48, 52);
    c.clearRect(-1, -1, 2, 2);
    draw(c);
  }, []);
  return <canvas ref={ref} width="96" height="96" aria-hidden="true" />;
};
const ABOUT: Record<Bonus, [string, ReactNode]> = {
  emas: ["Koin", "Poin besar, tapi nilainya menyusut tiap detik."],
  gunting: ["Gunting", "Memotong hampir separuh ekormu."],
  bintang: ["Bintang", "Sebentar tembus badan sendiri dan batu."],
  cabai: ["Cabai", "Poin buah dobel, tapi ularnya ngebut."],
};
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Makan, jangan nabrak",
    body: (
      <>
        <Goal
          art={<Ic n="move" />}
          top="Untuk belok"
          big="geser jari"
          bottom="ke arah mana saja, boleh belok terus"
        />
        <Tips
          items={[
            [
              <Icon draw={(c) => fruit(c, 0)} />,
              "Makan buah",
              "Tambah panjang dan poin. Makin banyak, makin cepat.",
            ],
            [
              <Icon draw={rock} />,
              "Jangan nabrak",
              "Badan sendiri atau batu. Tempat batu jatuh diberi tanda merah dulu.",
            ],
            ["swap", "Tepi tembus", "Keluar di kanan, muncul di kiri."],
          ]}
        />
      </>
    ),
  },
  {
    id: "bonus",
    name: "Bonus",
    line: "Buruan, sebelum hilang",
    body: (
      <>
        <p>Muncul tiap 5 buah, dan hilang kalau lingkaran putihnya habis.</p>
        <Grid
          wide
          items={BONUS.map((b) => ({
            art: <Icon draw={(c) => bonus(c, b)} />,
            name: ABOUT[b][0],
            about: ABOUT[b][1],
          }))}
        />
      </>
    ),
  },
  {
    id: "tempo",
    name: "Tempo",
    line: "Pilih kecepatan",
    body: (
      <>
        <Pick
          label="Tempo"
          items={PACES.map((p) => ({
            name: PACE[p].name,
            art: (
              <div className="rg-facts wide">
                <span>
                  <b>{10 * PACE[p].x}</b>poin tiap buah
                </span>
              </div>
            ),
            say: `${PACE[p].about}.`,
          }))}
        />
        <p>
          Rekor tiap tempo dicatat sendiri. Di laptop pakai tombol panah, spasi
          untuk jeda.
        </p>
      </>
    ),
  },
];

export default function Main() {
  const dark = useTheme() === "dark";
  const [first] = useState(() => load(ID, RUN, okRun));
  const [pace, setPace] = useState<Pace>(
    () => first?.pace ?? load<Pace>(ID, "tempo", (x) => x in PACE) ?? "santai",
  );
  /** Isi permainan berubah tiap langkah tanpa menggambar ulang React; yang di layar cuma skornya */
  const game = useRef<{ run: Run; before: number[]; at: number; owed: number }>(
    null!,
  );
  if (!game.current) {
    const run = first ?? fresh(pace);
    game.current = { run, before: run.body, at: 0, owed: 1 };
  }
  const [state, setState] = useState<"ready" | "on" | "held" | "over">(
      first ? "held" : "ready",
    ),
    on = useRef(state);
  on.current = state;
  const [score, setScore] = useState(game.current.run.score),
    [len, setLen] = useState(game.current.run.body.length);
  const [end, setEnd] = useState<{ record: boolean } | null>(null),
    [best, setBest] = useState(() => stats(ID, pace).best ?? 0);
  const [pop, setPop] = useState<{ n: number; text: string } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null),
    touch = useRef<HTMLDivElement>(null);

  const hold = () => {
    if (on.current !== "on") return;
    on.current = "held";
    setState("held");
    save(ID, RUN, game.current.run);
  };
  const go = () => {
    game.current.at = performance.now();
    on.current = "on";
    setState("on");
  };
  useEffect(
    () => () => {
      if (on.current === "on") save(ID, RUN, game.current.run);
    },
    [],
  );

  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d")!;
    let raf = 0;
    const fit = () => {
      const w = el.clientWidth * Math.min(devicePixelRatio, 2.5);
      if (w) {
        el.width = Math.round(w);
        el.height = Math.round((w * H) / W);
      }
    };
    const see = new ResizeObserver(fit);
    see.observe(el);
    fit();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const g = game.current;
      if (on.current === "on") {
        // Setelah layar tersendat, jangan mengejar banyak langkah sekaligus
        g.owed += Math.min(now - g.at, 120) / speed(g.run);
        g.at = now;
        while (g.owed >= 1 && on.current === "on") {
          g.owed -= 1;
          const { run, events } = step(g.run);
          if (!run.dead) g.before = g.run.body;
          const was = g.run;
          g.run = run;
          for (const e of events) {
            if (e === "eat") {
              const f = 420 + Math.min(run.eaten, 30) * 12;
              fx((tone, noise) => {
                tone(0, f, 0.08, 0.22, "triangle", f * 1.6);
                noise(0, 1900, 0.04, 0.15, 2);
              });
              buzz(10);
            }
            if (e === "bonus") {
              sound("flip");
              buzz([12, 30, 12]);
              const k = was.bonus!.kind;
              setPop((p) => ({
                n: (p?.n ?? 0) + 1,
                text:
                  k === "emas"
                    ? `+${run.score - was.score}`
                    : {
                        gunting: "Ekor dipotong!",
                        bintang: "Tembus!",
                        cabai: "Pedas! Poin dobel",
                      }[k],
              }));
            }
            if (e === "rock") {
              fx((tone, noise) => {
                noise(0, 300, 0.1, 0.5, 1);
                tone(0, 120, 0.1, 0.25, "sine", 60);
              });
            }
            if (e === "dead") {
              g.owed = 1;
              on.current = "over";
              setState("over");
              sound("hit");
              buzz([40, 40, 80]);
              setTimeout(
                () => setEnd(finish(ID, { mode: run.pace, score: run.score })),
                700,
              );
            }
          }
          setScore(run.score);
          setLen(run.body.length);
        }
      }
      paint(
        c,
        el.width / W,
        g.run,
        g.before,
        Math.min(1, g.owed),
        now / 1000,
        dark,
      );
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      see.disconnect();
    };
  }, [dark]);

  useSwipe(
    touch,
    (d) => {
      if (on.current === "over") return;
      const g = game.current;
      if (on.current === "ready" && d === "left") return; // kepalanya menghadap kanan
      g.run = steer(g.run, d);
      if (on.current !== "on") go();
    },
    { chain: true, far: 18 },
  );
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.key !== " " ||
        document.querySelector("dialog[open]") ||
        (e.target as Element).closest?.("button")
      )
        return;
      e.preventDefault();
      if (on.current === "on") hold();
      else if (on.current !== "over") go();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const again = (p = pace) => {
    const run = fresh(p);
    game.current = { run, before: run.body, at: 0, owed: 1 };
    setPace(p);
    save(ID, "tempo", p);
    save(ID, RUN, null);
    setBest(stats(ID, p).best ?? 0);
    setScore(0);
    setLen(run.body.length);
    setEnd(null);
    setPop(null);
    on.current = "ready";
    setState("ready");
  };
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onHold={hold}
      onNew={() => again()}
      ask={state === "held"}
      nums={[
        { label: "Skor", value: angka(score) },
        { label: "Panjang", value: len },
        { label: "Terbaik", value: angka(Math.max(best, score)) },
      ]}
      tools={
        state === "ready" ? (
          <div className="ul-pace" role="group" aria-label="Tempo">
            {PACES.map((p) => (
              <button
                key={p}
                aria-pressed={p === pace}
                onClick={() => again(p)}
              >
                <b>{PACE[p].name}</b>
                <small>{PACE[p].about}</small>
              </button>
            ))}
          </div>
        ) : (
          !end && (
            <button
              className={`btn${state === "held" ? " primary" : ""}`}
              disabled={state === "over"}
              onClick={() => (state === "held" ? go() : hold())}
            >
              {state === "held" ? "Lanjut" : "Jeda"}
            </button>
          )
        )
      }
    >
      <div className="ul-touch" ref={touch}>
        <div className="ul-board">
          <canvas ref={canvas} role="img" aria-label="Papan ular" />
          {(state === "ready" || state === "held") && (
            <p className="ul-say">
              <b>{state === "held" ? "Dijeda" : "Geser untuk mulai"}</b>
              {state === "held" && <span>Geser ke mana saja untuk lanjut</span>}
            </p>
          )}
          {pop && state === "on" && (
            <p className="ul-pop" key={pop.n}>
              {pop.text}
            </p>
          )}
        </div>
      </div>
      {end && (
        <Result
          title={
            game.current.run.dead === "batu"
              ? "Kejedot batu"
              : "Kegigit sendiri"
          }
          score={angka(score)}
          record={end.record}
          onAgain={() => again()}
          nums={[
            { label: "Panjang", value: len },
            { label: "Buah", value: game.current.run.eaten },
            {
              label: `Terbaik ${PACE[pace].name}`,
              value: angka(stats(ID, pace).best ?? 0),
            },
          ]}
        />
      )}
    </Frame>
  );
}
