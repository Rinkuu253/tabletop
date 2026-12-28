import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { wornBy } from "./worn";
import type { GameEvent, PoolView, RoomView } from "../../server/src/protocol";
import {
  BALLS,
  clipSpin,
  free,
  groupOf,
  isOut,
  KITCHEN,
  LONG,
  MAX_POWER,
  MIN_POWER,
  OUT,
  R,
  sight,
  simulate,
  WIDE,
  type Balls,
  type Spin,
} from "../../server/src/table8";
import { act, oops } from "./net";
import { fpsOf } from "./pace";
import {
  away,
  clamp,
  Frame,
  lastLine,
  Timer,
  TopBar,
  useQueue,
  useViewport,
} from "./parts";
import { CueBall, SpinPad, spinName } from "./SpinPad";
import { poolSounds } from "./poolsound";
import { PoolBar } from "./PoolBar";
import { flatPool, inkOf, type PoolScene, type PoolStage } from "./pooltable";
import { useReel, useStage } from "./useStage";
import "./pool.css";

/** Kurva tenaga: pelan di awal supaya sodokan halus gampang diatur */
const speedOf = (t: number) => MIN_POWER + (MAX_POWER - MIN_POWER) * t ** 1.7;
const tOf = (speed: number) =>
  (Math.max(0, speed - MIN_POWER) / (MAX_POWER - MIN_POWER)) ** (1 / 1.7);
const REST = R + 1.5,
  DRAW = 26,
  SHORT = 0.05,
  FALL = 16;
/** Lama bola hantu berpindah dan bom meledak, dalam frame */
const HAUNT = 40,
  BLAST = 26;
const still = (
  game: PoolView,
): Pick<PoolScene, "magic" | "boom" | "haunt"> => ({
  magic: game.magic ?? {},
  boom: null,
  haunt: null,
});
const NAMES = ["polos", "belang"];

export function Pool({ view, game }: { view: RoomView; game: PoolView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const {
    canvas,
    stage: solid,
    on,
    flat,
  } = useStage<PoolStage>(() =>
    Promise.all([
      import("./pool3d"),
      document.fonts?.load("800 20px 'Bricolage Grotesque Variable'"),
    ]).then(
      ([m]) =>
        (el, giveUp) =>
          m.pool3d(el, giveUp),
    ),
  );
  const plain = useRef<PoolStage | null>(null);
  const stage = () => solid.current ?? plain.current;
  const { run, stop } = useReel("pool", () => !!stage());
  /** Yang sedang terlihat; berubah tiap frame tanpa render ulang React */
  const live = useRef<
    Pick<PoolScene, "balls" | "falling" | "cue" | "magic" | "boom" | "haunt">
  >({ balls: game.balls, falling: [], cue: null, ...still(game) });
  const played = useRef(game.shots);
  /** Papan skor baru berubah setelah bolanya berhenti di layar */
  const [shown, setShown] = useState(game);
  const [angle, setAngle] = useState(0);
  const [pull, setPull] = useState(0);
  const [spin, setSpin] = useState<Spin>([0, 0]);
  const [pad, setPad] = useState(false);
  const [white, setWhite] = useState<[number, number]>([
    game.balls[0],
    game.balls[1],
  ]);
  const paint = useRef(() => {});

  const busy = useQueue(
    view,
    async (e: GameEvent) => {
      if (e.t !== "shot") return;
      const roll = simulate(e.from, e.vx, e.vy, true, [e.sx, e.sy], e.magic),
        { frames, pots, booms } = roll,
        speed = Math.hypot(e.vx, e.vy),
        hear = poolSounds(roll, speed / MAX_POWER),
        dx = e.vx / speed,
        dy = e.vy / speed,
        back = REST + tOf(speed) * DRAW;
      // Penyodoknya sudah menarik stik sendiri; penonton melihat tarikannya dulu
      const lead = e.p === view.you ? 0 : 420,
        HIT = 70,
        ends = Math.max(frames.length - 1, ...pots.map((p) => p.at + FALL)),
        over = ends + (e.hantu ? HAUNT : 0);
      // Bom tetap berlencana sampai saatnya meledak
      const magicAt = (f: number) => ({
        ...game.magic,
        ...Object.fromEntries(
          Object.entries(e.magic ?? {}).filter(
            ([b]) => !booms.some((x) => x.ball === Number(b) && x.at <= f),
          ),
        ),
      });
      await run((ms) => {
        if (ms < lead + HIT) {
          const u =
            ms < lead ? Math.min(1, (ms / lead) * 1.3) : 1 - (ms - lead) / HIT;
          live.current = {
            balls: e.from,
            falling: [],
            magic: magicAt(-1),
            boom: null,
            haunt: null,
            cue: {
              x: e.from[0],
              y: e.from[1],
              dx,
              dy,
              spin: [e.sx, e.sy],
              back: R * 0.8 + (back - R * 0.8) * u,
              skin: wornBy(view, e.p, "stik"),
              look: null,
              wrong: false,
            },
          };
          paint.current();
          return false;
        }
        const f = Math.min(over, ((ms - lead - HIT) * 60) / 1000);
        hear(f);
        const i = Math.min(frames.length - 1, Math.floor(f)),
          a = frames[i],
          b = frames[Math.min(frames.length - 1, i + 1)],
          t = Math.min(1, f - i);
        // Setelah semua bola berhenti, bola hantu mengecil lalu muncul di tempat barunya
        const u = e.hantu && f > ends ? (f - ends) / HAUNT : 0,
          moved = e.hantu && u > 0.5,
          shot = booms.find((x) => f >= x.at && f < x.at + BLAST);
        const seen = a.map((v, k) =>
          v === OUT || b[k] === OUT ? v : v + (b[k] - v) * t,
        );
        if (moved) {
          seen[e.hantu!.ball * 2] = e.hantu!.x;
          seen[e.hantu!.ball * 2 + 1] = e.hantu!.y;
        }
        live.current = {
          cue: null,
          balls: seen,
          magic: magicAt(f),
          haunt: u ? { ball: e.hantu!.ball, k: Math.abs(1 - u * 2) } : null,
          boom: shot
            ? { x: shot.x, y: shot.y, u: (f - shot.at) / BLAST }
            : null,
          falling: pots
            .filter((p) => f >= p.at && f < p.at + FALL)
            .map((p) => {
              const from =
                frames.slice(0, p.at + 1).findLast((q) => !isOut(q, p.ball)) ??
                e.from;
              return {
                ball: p.ball,
                pocket: p.pocket,
                u: (f - p.at) / FALL,
                x: from[p.ball * 2],
                y: from[p.ball * 2 + 1],
              };
            }),
        };
        paint.current();
        return f >= over;
      });
      played.current = e.no;
    },
    () => {
      played.current = game.shots;
    },
  );
  // Sodokan sudah tiba tapi belum diputar juga dihitung bergerak
  const moving = busy || played.current < game.shots;
  const mine = game.turn === view.you && !moving,
    hand = mine ? game.hand : null;

  const balls: Balls = hand ? [...white, ...game.balls.slice(2)] : game.balls;
  useEffect(() => {
    if (moving) return;
    stop.current();
    setShown(game);
    live.current = {
      balls: game.balls,
      falling: [],
      cue: null,
      ...still(game),
    };
    paint.current();
  }, [moving, game.shots, game.round, game.balls.join()]);
  // Giliran baru: stik mengarah ke bola sasaran terdekat
  useEffect(() => {
    setPull(0);
    setSpin([0, 0]);
    setPad(false);
    if (!mine) return;
    const [x, y] = game.balls;
    setWhite([x, y]);
    const near = game.targets
      .map((i) => [game.balls[i * 2] - x, game.balls[i * 2 + 1] - y])
      .sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0];
    if (near) setAngle(Math.atan2(near[1], near[0]));
  }, [mine, game.shots, game.round]);

  const dx = Math.cos(angle),
    dy = Math.sin(angle);
  paint.current = () => {
    if (mine) {
      const look = sight(balls, dx, dy, spin, game.magic ?? {});
      return stage()?.draw({
        balls,
        falling: [],
        ...still(game),
        targets: game.targets,
        hand,
        cue: {
          x: balls[0],
          y: balls[1],
          dx,
          dy,
          spin,
          back: REST + pull * DRAW,
          skin: wornBy(view, view.you, "stik"),
          look,
          wrong:
            look.ball !== null &&
            game.shots > 0 &&
            !game.targets.includes(look.ball) &&
            game.hand !== "dapur",
        },
      });
    }
    stage()?.draw({ ...live.current, targets: [], hand: null });
  };
  const painted = useRef(0);
  useEffect(() => {
    const go = () => {
      painted.current = performance.now();
      paint.current();
    };
    const left = 1000 / fpsOf("pool") - (performance.now() - painted.current);
    if (left <= 0) return go();
    const t = setTimeout(go, left);
    return () => clearTimeout(t);
  }, [angle, pull, spin.join(), white.join(), mine, on, flat]);
  useEffect(() => {
    if (!flat || !canvas.current) return;
    const s = (plain.current = flatPool(canvas.current)),
      box = canvas.current.parentElement!;
    const fit = () => {
      s.resize(box.clientWidth, box.clientHeight, innerHeight > innerWidth);
      paint.current();
    };
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    fit();
    return () => {
      watch.disconnect();
      plain.current = null;
    };
  }, [flat]);

  const shoot = () => {
    if (mine && pull > SHORT)
      act({
        t: "shot",
        vx: dx * speedOf(pull),
        vy: dy * speedOf(pull),
        sx: spin[0],
        sy: spin[1],
        ...(hand && { x: white[0], y: white[1] }),
      });
    else setPull(0);
  };

  // Ketuk = arahkan ke titik itu. Geser = putar pelan mengelilingi bola putih, makin jauh jarinya makin teliti.
  const grip = useRef<{
    kind: "white" | "aim";
    x: number;
    y: number;
    at: number;
    moved: boolean;
  } | null>(null);
  const bearing = (p: [number, number]) =>
    Math.atan2(p[1] - balls[1], p[0] - balls[0]);
  const carry = (x: number, y: number) => {
    const to: [number, number] = [
      clamp(R, x, hand === "dapur" ? KITCHEN : LONG - R),
      clamp(R, y, WIDE - R),
    ];
    if (free(game.balls, ...to)) setWhite(to);
  };
  const down = (e: PointerEvent) => {
    const p = stage()?.ground(e.clientX, e.clientY);
    if (!p || moving || !game.turn) return;
    if (!mine) return oops("Belum giliran kamu");
    setPad(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = {
      kind:
        hand && Math.hypot(p[0] - balls[0], p[1] - balls[1]) < R * 3.4
          ? "white"
          : "aim",
      x: e.clientX,
      y: e.clientY,
      at: bearing(p),
      moved: false,
    };
  };
  const move = (e: PointerEvent) => {
    const g = grip.current,
      p = g && mine && stage()?.ground(e.clientX, e.clientY);
    if (!g || !p) return;
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
    if (g.kind === "white") {
      g.moved = true;
      return carry(...p);
    }
    const at = bearing(p);
    if (g.moved) {
      const d = at - g.at;
      setAngle((a) => a + Math.atan2(Math.sin(d), Math.cos(d)));
    }
    g.at = at;
    g.moved = true;
  };
  const up = (e: PointerEvent) => {
    const g = grip.current,
      p = g && stage()?.ground(e.clientX, e.clientY);
    grip.current = null;
    if (!g || !p || !mine || g.moved || g.kind === "white") return;
    const on = Array.from({ length: BALLS - 1 }, (_, i) => i + 1).find(
      (i) =>
        !isOut(balls, i) &&
        Math.hypot(balls[i * 2] - p[0], balls[i * 2 + 1] - p[1]) < R * 1.3,
    );
    setAngle(bearing(on ? [balls[on * 2], balls[on * 2 + 1]] : p));
  };
  const keys = (e: KeyboardEvent) => {
    if (!mine) return;
    const go = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    }[e.key];
    if (go && e.altKey && hand) {
      e.preventDefault();
      return carry(
        white[0] + (portrait ? -go[1] : go[0]) * 2,
        white[1] + (portrait ? go[0] : go[1]) * 2,
      );
    }
    if (go) {
      e.preventDefault();
      if (go[0]) setAngle((a) => a + go[0] * (e.shiftKey ? 0.002 : 0.02));
      else setPull((t) => clamp(0, t + go[1] * 0.05, 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      shoot();
    }
  };

  const from = useRef(0);
  const slide = {
    onPointerDown: (e: PointerEvent) => {
      if (!mine) return;
      setPad(false);
      e.currentTarget.setPointerCapture(e.pointerId);
      from.current = e.clientY;
    },
    onPointerMove: (e: PointerEvent) => {
      if (mine && e.currentTarget.hasPointerCapture(e.pointerId))
        setPull(
          clamp(
            0,
            (e.clientY - from.current) /
              Math.min(300, e.currentTarget.clientHeight * 0.68),
            1,
          ),
        );
    },
    onPointerUp: shoot,
    onPointerCancel: () => setPull(0),
  };

  const seat = (p: number) => view.seats.find((s) => s.id === game.ids[p]);
  const team = (p: number) => {
    const active = !moving && game.turn === game.ids[p],
      g = shown.groups[p];
    const all =
        g === null
          ? []
          : Array.from({ length: BALLS }, (_, i) => i).filter(
              (i) => groupOf(i) === g,
            ),
      left = all.filter((i) => !isOut(shown.balls, i));
    return (
      <div className={`pl-team${active ? " on" : ""}`} data-seat={seat(p)?.id}>
        <span className="who">
          {seat(p)?.name}
          {away(seat(p))}
          {game.bestOf > 1 && (
            <span
              className="bo-sets"
              role="img"
              aria-label={`${shown.sets[p]} babak`}
            >
              {Array.from({ length: (game.bestOf + 1) / 2 }, (_, i) => (
                <i key={i} className={i < shown.sets[p] ? "won-set" : ""} />
              ))}
            </span>
          )}
        </span>
        {game.nine ? (
          <span className="pl-pips">
            <small>{`${shown.got[p]} bola masuk`}</small>
          </span>
        ) : (
          <span
            className="pl-pips"
            role="img"
            aria-label={
              g === null
                ? "Belum ada kelompok"
                : `Bola ${NAMES[g]}, sisa ${left.length}`
            }
          >
            {g === null ? (
              <small>polos atau belang</small>
            ) : left.length ? (
              all.map((i) => (
                <i
                  key={i}
                  className={`${i > 8 ? "half" : ""}${left.includes(i) ? "" : " gone"}`}
                  style={{ "--b": inkOf(i) } as React.CSSProperties}
                />
              ))
            ) : (
              <>
                <i className="eight" />
                <small>tinggal bola 8</small>
              </>
            )}
          </span>
        )}
        {active && <Timer game={game} />}
      </div>
    );
  };
  const me = game.side,
    group = shown.groups[me],
    line = lastLine(view),
    power = Math.round(pull * 100);
  const status = game.winner
    ? "Pertandingan selesai"
    : moving
      ? ""
      : mine
        ? pull > SHORT
          ? `Tenaga ${power}%`
          : hand
            ? "Taruh bola putih, lalu bidik"
            : "Bidik, lalu tarik stiknya"
        : game.turn
          ? `Giliran ${seat(game.ids.indexOf(game.turn))?.name}`
          : "";
  const goal = game.nine
    ? game.targets[0] === 9
      ? "Masukkan bola 9"
      : `Kena bola ${game.targets[0] ?? 1} duluan. Bola 9 masuk, menang`
    : game.targets.length === 1 && game.targets[0] === 8
      ? "Masukkan bola 8"
      : group === null
        ? "Bola pertama yang masuk jadi kelompokmu"
        : `Kamu bola ${NAMES[group]}`;
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80}>
      <div className="bola pool">
        <TopBar view={view} />
        <div className="pl-score">
          {team(me)}
          {team(1 - me)}
        </div>
        {portrait && <PoolBar game={shown} />}
        <div className="pl-main">
          {!portrait && <PoolBar game={shown} />}
          <div className={`bo-stage${mine ? " mine" : ""}`}>
            <canvas
              key={String(flat)}
              ref={canvas}
              tabIndex={0}
              role="application"
              aria-label="Meja billiard. Panah kiri dan kanan memutar bidikan, dengan Shift lebih halus. Panah atas dan bawah mengatur tenaga, Enter menyodok. Alt dan panah menggeser bola putih kalau boleh."
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={() => {
                grip.current = null;
              }}
              onKeyDown={keys}
              onWheel={(e) =>
                mine && setAngle((a) => a + Math.sign(e.deltaY) * 0.003)
              }
            />
          </div>
          <div className="pl-side">
            <button
              type="button"
              className={`pl-spin${pad ? " on" : ""}`}
              disabled={!mine}
              aria-expanded={pad}
              aria-label={`Atur spin, sekarang ${spinName(spin)}`}
              onClick={() => setPad(!pad)}
            >
              <CueBall spin={spin} />
              <span>Spin</span>
            </button>
            <div
              className={`pl-power${mine ? "" : " off"}`}
              role="slider"
              aria-label="Tenaga. Tarik ke bawah lalu lepas untuk menyodok"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={power}
              aria-disabled={!mine}
              {...slide}
            >
              <i
                className="fill"
                style={{ top: pull ? `${6 + pull * 62}%` : 0 }}
              />
              <i className="stick" style={{ top: `${6 + pull * 62}%` }} />
              <span>{pull > 0 ? `${power}%` : "Tarik"}</span>
            </div>
          </div>
          {pad && mine && (
            <SpinPad
              spin={spin}
              onSpin={(x, y) => setSpin(clipSpin(x, y))}
              onClose={() => setPad(false)}
            />
          )}
        </div>
        <div className="bo-say" aria-live="polite">
          {status && (
            <>
              <strong>{status}</strong>
              <span>
                {line && line !== "Ronde dimulai" && !mine
                  ? line
                  : mine && line.includes("pelanggaran")
                    ? `${line}. ${goal}`
                    : goal}
              </span>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}
