import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  BALL,
  BALL_AT,
  clampSpot,
  DISC,
  formError,
  FORMS,
  kickoff,
  L,
  MAX_SPEED,
  MIN_SPEED,
  mirror,
  simulate,
  TEAM,
  W,
  type Form,
  type Spots,
} from "../../server/src/pitch";
import type { BolaView, GameEvent, RoomView } from "../../server/src/protocol";
import { act, oops } from "./net";
import {
  away,
  calm,
  facing,
  Frame,
  lastLine,
  Timer,
  TopBar,
  useQueue,
  useViewport,
} from "./parts";
import { fpsOf } from "./pace";
import { useReel } from "./useStage";
import { flatStage, type Stage } from "./stage";
import "./bola.css";

/** Tarikan sejauh ini = tenaga penuh; di dekat garis lebih pendek supaya tarikannya tidak keluar lapangan */
const PULL = 34,
  SHORTEST = 9;
/** Kurva tenaga: pelan sekali di awal, baru melonjak di ujung. t dan hasilnya 0-1. */
const curve = (t: number) => t ** 2.4;
/** Tarikan (x, y) = arah tendangan dikali jarak tarik */
function strength(spots: Spots, disc: number, x: number, y: number) {
  const d = Math.hypot(x, y) || 1,
    dx = x / d,
    dy = y / d,
    px = spots[disc * 2],
    py = spots[disc * 2 + 1];
  // Jarak dari pion ke garis lapangan di arah tarikan
  const room = Math.min(
    dx > 0 ? px / dx : dx < 0 ? (px - L) / dx : 1e9,
    dy > 0 ? py / dy : dy < 0 ? (py - W) / dy : 1e9,
  );
  const full = Math.max(SHORTEST, Math.min(PULL, room - 2)),
    t = Math.min(1, d / full);
  return {
    dx,
    dy,
    t,
    full,
    power: curve(t),
    ready: t > 0.12,
    speed: MIN_SPEED + (MAX_SPEED - MIN_SPEED) * curve(t),
    pull: Math.min(t * full, room - 2),
  };
}
interface Aim {
  disc: number;
  x: number;
  y: number;
}

/** Garis lurus sampai benda pertama yang disentuh pion */
function reach(
  spots: Spots,
  who: number,
  dx: number,
  dy: number,
): [number, number] {
  let x = spots[who * 2],
    y = spots[who * 2 + 1];
  for (let t = 0; t < 220; t++) {
    x += dx;
    y += dy;
    if (x < DISC || x > L - DISC || y < DISC || y > W - DISC) break;
    let hit = false;
    for (let i = 0; i <= BALL_AT && !hit; i++)
      hit =
        i !== who &&
        Math.hypot(spots[i * 2] - x, spots[i * 2 + 1] - y) <
          DISC + (i === BALL_AT ? BALL : DISC);
    if (hit) break;
  }
  return [x, y];
}
const KEY = "meja.formasi";
const savedForm = (): Form | null => {
  try {
    const f = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return formError(f) ? null : f;
  } catch {
    return null;
  }
};
const saveForm = (f: Form) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(f));
  } catch {
    /* mode privat */
  }
};
const mix = (a: Spots, b: Spots, t: number) =>
  a.map((v, i) => v + (b[i] - v) * t);

export function Bola({ view, game }: { view: RoomView; game: BolaView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  /** Posisi yang sedang terlihat; berubah tiap frame tanpa render ulang React */
  const live = useRef<Spots>(game.spots);
  /** Tendangan terakhir yang animasinya sudah selesai di layar ini */
  const played = useRef(game.shots);
  const [aim, setAim] = useState<Aim | null>(null);
  // Formasi yang sedang disusun, selalu dilihat dari sisi kiri
  const [form, setForm] = useState<Form>(() => {
    const now = game.setup?.form,
      blank = !now || now.join() === FORMS[0].form.join();
    return (blank && savedForm()) || now || FORMS[0].form;
  });
  const [held, setHeld] = useState<number | null>(null);
  const ready0 = !!game.setup?.ready.includes(view.you);
  const placing = !!game.setup && !ready0 && game.ids.includes(view.you);
  const target = game.setup
    ? game.side
      ? kickoff(undefined, form)
      : kickoff(form)
    : game.spots;
  // Skor baru berubah setelah bolanya benar-benar masuk di layar
  const [score, setScore] = useState(game.score);
  const [sets, setSets] = useState(game.sets);
  const paint = useRef(() => {});
  const [solid, setSolid] = useState(true);

  const { run, stop } = useReel("soccer", () => !!stage.current);
  const show = (s: Spots) => {
    live.current = s;
    paint.current();
  };
  const settle = () => {
    const from = live.current,
      to = target;
    const far = Math.max(...from.map((v, i) => Math.abs(v - to[i])));
    if (far < 0.5 || calm() || document.hidden) {
      stop.current();
      return show(to);
    }
    // Kembali ke formasi awal setelah gol
    void run((ms) => {
      const t = Math.min(1, ms / 550);
      show(t === 1 ? to : mix(from, to, t * t * (3 - 2 * t)));
      return t === 1;
    });
  };

  const busy = useQueue(
    view,
    async (e: GameEvent) => {
      if (e.t === "kick") {
        const { frames } = simulate(e.from, e.disc, e.vx, e.vy);
        await run((ms) => {
          const f = (ms * 60) / 1000,
            i = Math.floor(f);
          if (i >= frames.length - 1) {
            show(frames[frames.length - 1]);
            return true;
          }
          show(mix(frames[i], frames[i + 1], f - i));
          return false;
        });
        played.current = e.no;
      } else if (e.t === "log" && e.text.includes("-")) setScore(game.score);
    },
    () => {
      played.current = game.shots;
      setScore(game.score);
      setSets(game.sets);
      settle();
    },
  );
  // Tendangan sudah tiba tapi belum diputar juga dihitung bergerak; tanpa ini layar sempat loncat ke posisi akhir
  const moving = busy || played.current < game.shots;
  useEffect(() => {
    if (!moving) {
      settle();
      setScore(game.score);
      setSets(game.sets);
    }
  }, [moving, target.join()]);

  const mine = game.turn === view.you && !moving;
  const arrange = placing && !moving;
  /** Dikirim tiap selesai digeser, jadi kalau waktu habis susunan terakhir yang dipakai */
  const place = (f: Form, ready = false) => {
    setForm(f);
    act({ t: "place", form: f, ready });
    if (ready) saveForm(f);
  };
  useEffect(() => {
    if (arrange) place(form);
    else setHeld(null);
  }, [arrange]);
  const drag = (k: number, x: number, y: number) => {
    const f = [...form];
    [f[k * 2], f[k * 2 + 1]] = clampSpot(x, y);
    if (formError(f)) return false; // menabrak pion lain atau kotak penalti penuh: tetap di tempat terakhir yang sah
    setForm(f);
    stop.current();
    show(game.side ? kickoff(undefined, f) : kickoff(f));
    return true;
  };
  useEffect(() => {
    if (!mine) setAim(null);
  }, [mine]);
  const own = game.side * TEAM;
  const seat = (p: number) => view.seats.find((s) => s.id === game.ids[p]);

  const shot = aim && strength(live.current, own + aim.disc, aim.x, aim.y),
    ready = !!shot?.ready;
  paint.current = () => {
    const s = live.current;
    stage.current?.draw({
      spots: s,
      can: mine || arrange ? game.side : null,
      hide: game.setup && !moving ? ((1 - game.side) as 0 | 1) : null,
      aim:
        aim && shot?.ready
          ? {
              disc: own + aim.disc,
              dx: shot.dx,
              dy: shot.dy,
              power: shot.power,
              pull: shot.pull,
              tip: reach(s, own + aim.disc, shot.dx, shot.dy),
            }
          : null,
    });
  };
  const painted = useRef(0);
  useEffect(() => {
    // Mouse dan jari mengirim lebih dari 60 gerakan per detik; gambarnya cukup sebanyak FPS
    const go = () => {
      painted.current = performance.now();
      paint.current();
    };
    const wait = 1000 / fpsOf("soccer") - (performance.now() - painted.current);
    if (wait <= 0) return go();
    const t = setTimeout(go, wait);
    return () => clearTimeout(t);
  }, [aim, mine, arrange, !game.setup, moving]);

  useEffect(() => {
    let gone = false,
      watch: ResizeObserver | undefined;
    const el = canvas.current!;
    const start = (make: (c: HTMLCanvasElement, side: 0 | 1) => Stage) => {
      const s = make(el, facing(view, game.side)),
        box = el.parentElement!;
      const fit = () => {
        if (box.clientWidth && box.clientHeight)
          s.resize(box.clientWidth, box.clientHeight, innerHeight > innerWidth);
      };
      stage.current = s;
      watch = new ResizeObserver(() => {
        fit();
        paint.current();
      });
      watch.observe(box);
      fit();
      paint.current();
    };
    if (!solid) start(flatStage);
    // Diunduh hanya saat main mini soccer
    else
      void (async () => {
        const [m, k] = await Promise.all([
          import("./stage3d"),
          import("./kit3d"),
        ]);
        if (k.tooSlow()) throw new Error("perangkat terlalu lambat");
        if (!gone)
          start((c, s) =>
            m.stage3d(c, s, () => {
              if (!gone) setSolid(false);
            }),
          );
      })().catch((e) => {
        console.warn("Tampilan 3D tidak tersedia", e);
        if (!gone) setSolid(false);
      });
    return () => {
      gone = true;
      stop.current();
      watch?.disconnect();
      stage.current?.dispose();
      stage.current = null;
    };
  }, [solid]);

  const down = (e: PointerEvent) => {
    const p = stage.current?.ground(e.clientX, e.clientY);
    if (!p || moving || game.winner) return;
    // Cukup menyentuh dekat pionnya; yang paling dekat yang dipilih
    const near = Array.from({ length: TEAM }, (_, k) => ({
      k,
      d: Math.hypot(
        live.current[(own + k) * 2] - p[0],
        live.current[(own + k) * 2 + 1] - p[1],
      ),
    })).sort((a, b) => a.d - b.d)[0];
    if (near.d > DISC * 2) return;
    if (arrange) {
      e.currentTarget.setPointerCapture(e.pointerId);
      return setHeld(near.k);
    }
    if (game.setup) return;
    if (!mine) return oops("Belum giliran kamu");
    e.currentTarget.setPointerCapture(e.pointerId);
    setAim({ disc: near.k, x: 0, y: 0 });
  };
  const move = (e: PointerEvent) => {
    if (held !== null) {
      const p = stage.current?.ground(e.clientX, e.clientY);
      if (p) {
        const [x, y] = game.side ? mirror(p) : p;
        drag(held, x, y);
      }
      return;
    }
    if (!aim || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const p = stage.current?.ground(e.clientX, e.clientY);
    if (p)
      setAim({
        ...aim,
        x: live.current[(own + aim.disc) * 2] - p[0],
        y: live.current[(own + aim.disc) * 2 + 1] - p[1],
      });
  };
  const kick = () => {
    if (held !== null) {
      setHeld(null);
      return place(form);
    }
    if (aim && shot?.ready)
      act({
        t: "kick",
        disc: aim.disc,
        vx: shot.dx * shot.speed,
        vy: shot.dy * shot.speed,
      });
    setAim(null);
  };
  const picked = useRef(0);
  const keys = (e: KeyboardEvent) => {
    if (arrange) {
      const k = Number(e.key),
        step = 1.5;
      if (k >= 1 && k <= TEAM) {
        picked.current = k - 1;
        return;
      }
      if (e.key === "Enter") return place(form, true);
      const go = {
        ArrowUp: portrait ? [step, 0] : [0, -step],
        ArrowDown: portrait ? [-step, 0] : [0, step],
        ArrowLeft: portrait ? [0, -step] : [-step, 0],
        ArrowRight: portrait ? [0, step] : [step, 0],
      }[e.key];
      if (go) {
        e.preventDefault();
        drag(
          picked.current,
          form[picked.current * 2] + go[0],
          form[picked.current * 2 + 1] + go[1],
        );
      }
      return;
    }
    if (!mine) return;
    const n = Number(e.key);
    if (n >= 1 && n <= TEAM) {
      const x = game.side ? -1 : 1;
      return setAim({
        disc: n - 1,
        x: x * strength(live.current, own + n - 1, x, 0).full * 0.6,
        y: 0,
      });
    }
    if (e.key === "Escape") return setAim(null);
    if (!aim) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return kick();
    }
    const turn = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0,
      more = { ArrowUp: 1, ArrowDown: -1 }[e.key] ?? 0;
    if (!turn && !more) return;
    e.preventDefault();
    const a = Math.atan2(aim.y, aim.x) + turn * 0.04,
      x = Math.cos(a),
      y = Math.sin(a);
    const d =
      strength(live.current, own + aim.disc, x, y).full *
      Math.max(0.15, Math.min(1, shot!.t + more * 0.05));
    setAim({ ...aim, x: x * d, y: y * d });
  };

  const line = lastLine(view),
    power = Math.max(1, Math.round((shot?.power ?? 0) * 100));
  const status = game.winner
    ? "Pertandingan selesai"
    : !moving && ready0
      ? `Menunggu ${seat(1 - game.side)?.name}`
      : moving
        ? ""
        : mine
          ? aim
            ? ready
              ? `Tenaga ${power}%`
              : "Tarik lebih jauh"
            : "Tarik pionmu ke belakang"
          : game.turn
            ? `Giliran ${seat(game.ids.indexOf(game.turn))?.name}`
            : "";
  const hint = ready0
    ? "Formasimu sudah terkunci"
    : line === "Ronde dimulai"
      ? `${game.target === 1 ? "Gol pertama menang" : `Duluan ${game.target} gol menang`}${game.bestOf > 1 ? " babak" : ""}. Serang ke ${portrait ? "atas" : "kanan"}`
      : game.left <= 20 && !game.winner
        ? `Sisa ${game.left} tendangan`
        : line;
  const team = (p: number) => {
    const on =
      !moving &&
      (game.setup
        ? !game.setup.ready.includes(game.ids[p])
        : game.turn === game.ids[p]);
    return (
      <div
        className={`bo-team p${p}${on ? " on" : ""}`}
        data-seat={seat(p)?.id}
      >
        <span className="who">
          {seat(p)?.name}
          {away(seat(p))}
        </span>
        {game.bestOf > 1 && (
          <span className="bo-sets" role="img" aria-label={`${sets[p]} babak`}>
            {Array.from({ length: (game.bestOf + 1) / 2 }, (_, i) => (
              <i key={i} className={i < sets[p] ? "won-set" : ""} />
            ))}
          </span>
        )}
        {on && <Timer game={game} />}
      </div>
    );
  };
  const left = facing(view, game.side) ? 1 : 0,
    right = 1 - left;
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="bola">
        <TopBar view={view} />
        <div
          className="bo-score"
          aria-label={`Skor ${seat(left)?.name} ${score[left]}, ${seat(right)?.name} ${score[right]}`}
        >
          {team(left)}
          <b>
            {score[left]}
            <i>-</i>
            {score[right]}
          </b>
          {team(right)}
        </div>
        {game.bestOf > 1 && (
          <p className="bo-round">
            Babak {game.round} dari {game.bestOf}
          </p>
        )}
        <div className={`bo-stage${mine ? " mine" : ""}`}>
          <canvas
            key={String(solid)}
            ref={canvas}
            tabIndex={0}
            role="application"
            aria-label="Lapangan. Saat menyusun formasi, tombol 1 sampai 5 memilih pion, panah menggesernya, Enter siap. Saat bermain, tombol 1 sampai 5 memilih pion, panah kiri kanan mengatur arah, panah atas bawah mengatur tenaga, Enter menendang."
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={kick}
            onPointerCancel={() => {
              setAim(null);
              setHeld(null);
            }}
            onKeyDown={keys}
            onKeyUp={(e) => {
              if (arrange && e.key.startsWith("Arrow")) place(form);
            }}
          />
        </div>
        {arrange ? (
          <div className="bo-form">
            <strong>Geser pionmu, atau pilih formasi</strong>
            <div className="bo-forms">
              {FORMS.map((f) => (
                <button
                  key={f.id}
                  aria-pressed={f.form.join() === form.join()}
                  onClick={() => place(f.form)}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <div className="jr-actions one">
              <button className="btn primary" onClick={() => place(form, true)}>
                Siap
              </button>
            </div>
          </div>
        ) : (
          <div className="bo-say" aria-live="polite">
            {status && (
              <>
                <strong>{status}</strong>
                {aim ? (
                  <i className="bo-power">
                    <i style={{ width: `${ready ? power : 0}%` }} />
                  </i>
                ) : (
                  <span>{hint}</span>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </Frame>
  );
}
