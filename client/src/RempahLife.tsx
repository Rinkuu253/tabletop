// Yang membuat meja Jalur Rempah terasa hidup: ombak, awan, pedagang yang lewat, hewan laut, dadu besar, dan suasana hari.
// Semua yang bergerak terus adalah elemen HTML yang cuma digeser atau dipudarkan, jadi cukup ditangani GPU dan papannya tidak digambar ulang.
import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import type { RempahView } from "../../server/src/protocol";
import { gridOf, type RempahMap } from "../../server/src/rempah-map";
import { wet } from "../../server/src/rempah-laut";
import { Die } from "./Die";
import { still } from "./still";
import { viewOf, type Box, type XY } from "./RempahCamera";
import { Homes } from "./RempahGrow";
import { LandLife } from "./RempahDarat";
import { SeaLife } from "./RempahLaut";

/** Tanpa sentuhan selama ini, semua gerakan suasana berhenti supaya baterai tidak terbuang */
const SLEEP_MS = 120_000;
const EDGE_MS = 1700,
  REST_MS = 1400;

/** Waktu di papan berganti tiap sekian giliran. Hiasan saja */
export const TURNS_PER_TIME = 4;
export const TIMES = ["Pagi", "Siang", "Senja", "Malam"];
/** 0 pagi, 1 siang, 2 senja, 3 malam, lalu berulang */
export const hourOf = (game: RempahView) =>
  Math.floor(Math.max(0, game.turnNo - 1) / TURNS_PER_TIME) % TIMES.length;

export function useAsleep() {
  const [asleep, set] = useState(false);
  useEffect(() => {
    let t = 0;
    const wake = () => {
      clearTimeout(t);
      set(false);
      t = window.setTimeout(() => set(true), SLEEP_MS);
    };
    wake();
    for (const e of ["pointerdown", "pointermove", "keydown"])
      addEventListener(e, wake, { passive: true });
    return () => {
      clearTimeout(t);
      for (const e of ["pointerdown", "pointermove", "keydown"])
        removeEventListener(e, wake);
    };
  }, []);
  return asleep;
}

/** Laut di belakang papan dan warna langitnya */
export const Water = memo(() => (
  <div className="rp-water" aria-hidden="true">
    <i className="wave a" />
    <i className="wave b" />
    <i className="glow dawn" />
    <i className="glow dusk" />
    <i className="glow night" />
  </div>
));

const Puff = () => (
  <svg viewBox="0 0 200 80">
    <path d="M30 70a24 24 0 0 1 2-48 36 36 0 0 1 66-10 30 30 0 0 1 48 16 22 22 0 0 1 14 42z" />
  </svg>
);
/** Awan dan bayangannya, serta burung camar; lewat di atas papan */
export const Sky = memo(() => (
  <div className="rp-sky" aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <span key={i} className={`cloud c${i}`}>
        <Puff />
      </span>
    ))}
    <span className="gulls">
      <svg viewBox="0 0 90 40">
        <path d="M4 14q8-9 14 0 6-9 14 0M36 27q8-9 14 0 6-9 14 0M58 10q7-8 12 0 5-8 12 0" />
      </svg>
    </span>
  </div>
));

/** Rangkaian jalur terpanjang seorang pemain, dari ujung ke ujung */
export function pathOf(
  game: RempahView,
  p: string,
): { at: XY[]; sea: boolean[] } {
  const GRID = gridOf(game.map.size);
  const mine = new Set(game.routes.filter((r) => r.p === p).map((r) => r.e)),
    block = new Set(game.towns.filter((t) => t.p !== p).map((t) => t.v));
  let best: { v: number[]; e: number[] } = { v: [], e: [] };
  const used = new Set<number>();
  const walk = (v: number, vs: number[], es: number[]) => {
    if (es.length > best.e.length) best = { v: vs, e: es };
    if (es.length && block.has(v)) return;
    for (const e of GRID.verts[v].edges) {
      if (!mine.has(e) || used.has(e)) continue;
      const w = GRID.edges[e].a === v ? GRID.edges[e].b : GRID.edges[e].a;
      used.add(e);
      walk(w, [...vs, w], [...es, e]);
      used.delete(e);
    }
  };
  for (const v of new Set(
    [...mine].flatMap((e) => [GRID.edges[e].a, GRID.edges[e].b]),
  ))
    walk(v, [v], []);
  return {
    at: best.v.map((v) => GRID.verts[v]),
    sea: best.e.map((e) =>
      GRID.edges[e].cells.every((c) => game.map.island[c] < 0),
    ),
  };
}

/** Pedagang yang bolak-balik di jalurnya: gerobak di darat, perahu di laut */
/** `second`: pedagang kedua di jalur yang sudah panjang, berangkat dari tengah perjalanan */
function Trader({
  view,
  path,
  seat,
  u,
  asleep,
  second = false,
}: {
  view: Box;
  path: { at: XY[]; sea: boolean[] };
  seat: number;
  u: number;
  asleep: boolean;
  second?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null),
    face = useRef<HTMLDivElement>(null),
    boat = useRef<HTMLElement>(null),
    cart = useRef<HTMLElement>(null);
  const runs = useRef<Animation[]>([]),
    left = useRef<{ key: string; t: number } | null>(null),
    key = `${path.at.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ")}`;
  useLayoutEffect(() => {
    const n = path.sea.length;
    if (!n || !u || !box.current) return;
    // Berhenti sedikit sebelum ujung, supaya tidak menutupi kampungnya
    const near = (a: XY, b: XY): XY => ({
      x: a.x + (b.x - a.x) * 0.36,
      y: a.y + (b.y - a.y) * 0.36,
    });
    const at = path.at.map((p, i) =>
      i === 0 ? near(p, path.at[1]) : i === n ? near(p, path.at[n - 1]) : p,
    );
    const go = [...at, ...at.slice(0, -1).reverse()],
      sea = [...path.sea, ...[...path.sea].reverse()];
    const total = 2 * (n * EDGE_MS + REST_MS),
      spot = (p: XY) =>
        `translate(${(p.x - view.x) * u}px, ${(p.y - view.y) * u}px)`;
    const move: Keyframe[] = [],
      turn: Keyframe[] = [],
      sail: Keyframe[] = [],
      roll: Keyframe[] = [];
    let t = 0;
    sea.forEach((s, i) => {
      const a = t / total,
        b = (t + EDGE_MS) / total,
        dir = `scaleX(${go[i + 1].x < go[i].x ? -1 : 1})`;
      move.push(
        { transform: spot(go[i]), offset: a },
        { transform: spot(go[i + 1]), offset: b },
      );
      // Berbalik dan berganti kendaraan langsung, tanpa bentuk di antaranya
      turn.push({ transform: dir, offset: a, easing: "step-end" });
      sail.push({ opacity: s ? 1 : 0, offset: a, easing: "step-end" });
      roll.push({ opacity: s ? 0 : 1, offset: a, easing: "step-end" });
      t += EDGE_MS + (i === n - 1 || i === 2 * n - 1 ? REST_MS : 0);
    });
    for (const k of [move, turn, sail, roll])
      k.push({ ...k.at(-1)!, offset: 1 });
    const opt = {
      duration: total,
      iterations: still() ? 1 : Infinity,
      iterationStart: second ? 0.5 : 0,
    };
    runs.current = (
      [
        [box, move],
        [face, turn],
        [boat, sail],
        [cart, roll],
      ] as const
    ).map(([el, k]) => el.current!.animate(k, opt));
    if (still())
      runs.current.forEach((r) => {
        r.pause();
        r.currentTime = EDGE_MS / 2;
      });
    // Papannya diperbesar di tengah jalan: lanjutkan dari tempat yang sama
    else if (left.current?.key === key)
      runs.current.forEach((r) => {
        r.currentTime = left.current!.t;
      });
    return () => {
      left.current = { key, t: Number(runs.current[0].currentTime ?? 0) };
      runs.current.forEach((r) => r.cancel());
    };
  }, [key, u]);
  useEffect(() => {
    if (!still()) runs.current.forEach((r) => (asleep ? r.pause() : r.play()));
  }, [asleep, key, u]);
  return (
    <div
      className="rp-trader"
      ref={box}
      style={{ "--pc": `var(--s${seat})`, "--u": `${u}px` } as CSSProperties}
    >
      <div ref={face}>
        <i ref={boat}>
          <svg viewBox="0 0 40 40">
            <path className="hull" d="M3 25h34l-6 10H10z" />
            <path
              className="sail"
              d="M19 23V3c10 4 14 12 13 20zM16 23V9C9 12 6 18 7 23z"
            />
          </svg>
        </i>
        <i ref={cart}>
          <svg viewBox="0 0 40 40">
            <path className="hull" d="M2 24h26l8-9 2 2-8 11H5z" />
            <path
              className="sail"
              d="M6 24c-3-6 0-11 5-12l-1-4h6l-1 4c5 1 8 6 6 12z"
            />
            <circle cx="15" cy="30" r="7" />
            <path d="M15 24v12M9 30h12" />
          </svg>
        </i>
      </div>
    </div>
  );
}

const CRITTERS = {
  paus: (
    <svg viewBox="0 0 80 50">
      <path
        className="spray"
        d="M24 18C22 8 14 8 12 12M24 18C26 8 34 8 36 12"
      />
      <path
        d="M6 44C6 26 16 20 30 20c18 0 24 14 34 14 4 0 5-5 3-10 6 1 9 5 8 11-1 6-6 9-9 9z"
        fill="#3b5f86"
      />
      <circle cx="17" cy="33" r="2" fill="#fff" />
    </svg>
  ),
  lumba: (
    <svg viewBox="0 0 80 50">
      <path
        d="M6 44C10 18 34 6 58 18l10-4-3 10 9 8-14-2C48 22 30 26 18 46z"
        fill="#7fa3b8"
      />
      <path d="M36 12l6-9 5 11z" fill="#7fa3b8" />
    </svg>
  ),
  penyu: (
    <svg viewBox="0 0 80 50">
      <path
        d="M16 30L4 40l16-3zM56 30l14 9-16-2zM22 16L12 8l16 4zM52 16l10-8-16 4z"
        fill="#7fae5b"
      />
      <ellipse cx="66" cy="23" rx="8" ry="6" fill="#7fae5b" />
      <ellipse cx="38" cy="25" rx="23" ry="16" fill="#4d7a3a" />
      <path
        d="M28 15l10 7 10-7M28 35l10-7 10 7M38 22v6"
        fill="none"
        stroke="#a9cc7c"
        strokeWidth="2.500"
      />
    </svg>
  ),
  botol: (
    <svg viewBox="0 0 80 50">
      <path d="M16 24h30c4 0 6-4 10-4h8v12h-8c-4 0-6-4-10-4" fill="#a9d9c0" />
      <rect x="12" y="17" width="38" height="18" rx="8" fill="#a9d9c0" />
      <rect x="22" y="21" width="18" height="10" rx="2" fill="#fff3d0" />
      <rect x="63" y="22" width="6" height="8" fill="#9a6233" />
    </svg>
  ),
};
type Kind = keyof typeof CRITTERS;
/** Sesekali ada yang muncul di petak laut. Cuma hiasan, tidak berpengaruh ke permainan */
function Critters({
  view,
  map,
  u,
  asleep,
}: {
  view: Box;
  map: RempahMap;
  u: number;
  asleep: boolean;
}) {
  const [now, setNow] = useState<{
    n: number;
    kind: Kind;
    x: number;
    y: number;
  } | null>(null);
  useEffect(() => {
    if (asleep || still()) {
      setNow(null);
      return;
    }
    const sea = gridOf(map.size).cells.filter(
      (c, i) =>
        wet(map, i) &&
        c.x > view.x &&
        c.x < view.x + view.w &&
        c.y > view.y &&
        c.y < view.y + view.h &&
        map.ports.every((p) => Math.hypot(p.x - c.x, p.y - c.y) > 0.8),
    );
    if (!sea.length) return;
    let t = 0;
    const next = (first: boolean) => {
      t = window.setTimeout(
        () => {
          const c = sea[Math.floor(Math.random() * sea.length)],
            kinds = Object.keys(CRITTERS) as Kind[];
          if (!document.hidden)
            setNow((o) => ({
              n: (o?.n ?? 0) + 1,
              kind: kinds[Math.floor(Math.random() * kinds.length)],
              x: c.x,
              y: c.y,
            }));
          next(false);
        },
        first ? 5000 : 11_000 + Math.random() * 11_000,
      );
    };
    next(true);
    return () => clearTimeout(t);
  }, [asleep, view]);
  return (
    now && (
      <div
        key={now.n}
        className={`rp-critter ${now.kind}`}
        style={
          {
            left: (now.x - view.x) * u,
            top: (now.y - view.y) * u,
            "--u": `${u}px`,
          } as CSSProperties
        }
      >
        {CRITTERS[now.kind]}
        <i />
      </div>
    )
  );
}

/** Nama pembangun muncul di atas bangunan barunya, supaya giliran orang lain gampang diikuti */
function Banners({
  view,
  game,
  u,
  seatOf,
  nameOf,
}: {
  view: Box;
  game: RempahView;
  u: number;
  seatOf: (id: string) => number;
  nameOf: (id: string) => string;
}) {
  const { verts } = gridOf(game.map.size);
  const known = useRef<Set<string> | null>(null),
    count = useRef(0);
  const [list, setList] = useState<
    { n: number; v: number; p: string; big: boolean; top: boolean }[]
  >([]);
  useEffect(() => {
    const keys = game.towns.map((t) => `${t.v}${t.big}${t.top}`),
      old = known.current;
    known.current = new Set(keys);
    if (!old) return;
    const fresh = game.towns
      .filter((_, i) => !old.has(keys[i]))
      .map((t) => ({ ...t, n: ++count.current }));
    if (!fresh.length) return;
    setList((x) => [...x.slice(-3), ...fresh]);
    const last = count.current;
    setTimeout(() => setList((x) => x.filter((b) => b.n > last)), 2000);
  }, [game.towns.map((t) => `${t.v}${t.big}${t.top}`).join()]);
  return (
    <>
      {list.map((b) => (
        <div
          key={b.n}
          className="rp-banner"
          style={
            {
              left: (verts[b.v].x - view.x) * u,
              top: (verts[b.v].y - view.y) * u,
              "--pc": `var(--s${seatOf(b.p)})`,
              "--u": `${u}px`,
            } as CSSProperties
          }
        >
          <i />
          <b>
            {nameOf(b.p)}
            {b.top ? ": keraton!" : b.big ? ": bandar!" : ""}
          </b>
        </div>
      ))}
    </>
  );
}

/** Keterangan waktu di pojok papan */
export const Clock = ({ hour }: { hour: number }) => (
  <span key={hour} className="rp-clock" role="status">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {hour === 3 ? (
        <path d="M15 3a9 9 0 1 0 6 13A8 8 0 0 1 15 3z" fill="#ffe680" />
      ) : (
        <>
          <circle
            cx="12"
            cy={hour === 1 ? 12 : 15}
            r="6"
            fill={hour === 2 ? "#ff8a3d" : "#ffd34d"}
          />
          {hour === 1 ? (
            <path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2" />
          ) : (
            <path d="M2 19h20M12 3v4M4 8l2.500 2.500M20 8l-2.500 2.500" />
          )}
        </>
      )}
    </svg>
    <span>{TIMES[hour]}</span>
  </span>
);
export interface Throw {
  n: number;
  dice: [number, number];
  seat: number;
  still: boolean;
}
/** Dadu dilempar ke tengah papan dari sisi pemainnya */
export const Dice = ({ roll }: { roll: Throw }) => (
  <div
    key={roll.n}
    className={`rp-throw from${roll.seat}${roll.dice[0] + roll.dice[1] === 7 ? " seven" : ""}`}
  >
    {roll.dice.map((d, i) => (
      <span key={i} className={`d${i}`}>
        <Die n={d} rolling={!roll.still} />
      </span>
    ))}
    {roll.still && <b>{roll.dice[0] + roll.dice[1]}</b>}
  </div>
);

/** Paling banyak kampung yang berasap dan kapalnya bergoyang bersamaan: tiap gerak jadi satu lembar GPU sendiri */
const HIDUP = 10;
/** Menandai hiasan yang di luar layar dengan data-jauh, supaya CSS tidak menggambarnya. Letaknya tetap dihitung, jadi muncul lagi sebelum terlihat */
function useFar(root: RefObject<HTMLDivElement | null>) {
  const io = useRef<IntersectionObserver | null>(null),
    known = useRef(new Set<Element>());
  useEffect(() => {
    const life = root.current!;
    io.current ??= new IntersectionObserver(
      (list) => {
        list.forEach((x) =>
          x.target.toggleAttribute("data-jauh", !x.isIntersecting),
        );
        // Yang sudah hidup didahulukan, supaya asapnya tidak berpindah-pindah
        let n = 0;
        [...life.querySelectorAll(".rp-home")]
          .filter((x) => {
            if (!x.hasAttribute("data-jauh")) return true;
            x.removeAttribute("data-hidup");
            return false;
          })
          .sort(
            (a, b) =>
              Number(b.hasAttribute("data-hidup")) -
              Number(a.hasAttribute("data-hidup")),
          )
          .forEach((x) => x.toggleAttribute("data-hidup", n++ < HIDUP));
      },
      { root: life.closest(".rp-stage"), rootMargin: "120px" },
    );
    for (const el of known.current)
      if (!el.isConnected) {
        io.current.unobserve(el);
        known.current.delete(el);
      }
    life
      .querySelectorAll(".rp-home, .rp-arus, .rp-peti, .rp-tikus")
      .forEach((el) => {
        if (known.current.has(el)) return;
        known.current.add(el);
        io.current!.observe(el);
      });
  });
  useEffect(
    () => () => {
      io.current?.disconnect();
      io.current = null;
      known.current.clear();
    },
    [],
  );
}

export function Life({
  game,
  u,
  hit,
  asleep,
  seatOf,
  nameOf,
}: {
  game: RempahView;
  u: number;
  /** Pukulan terakhir ke gurita */ hit: { n: number; d: number } | null;
  asleep: boolean;
  seatOf: (id: string) => number;
  nameOf: (id: string) => string;
}) {
  const view = viewOf(game.map),
    routes =
      game.routes.map((r) => `${r.e}${r.p}`).join() +
      game.towns.map((t) => t.v).join();
  const [paths, setPaths] = useState<
    { p: string; path: ReturnType<typeof pathOf> }[]
  >([]);
  useEffect(() => {
    setPaths(
      game.round > 0
        ? game.players.map((x) => ({ p: x.id, path: pathOf(game, x.id) }))
        : [],
    );
  }, [routes, game.round > 0]);
  const root = useRef<HTMLDivElement>(null);
  useFar(root);
  return (
    <div className="rp-life" ref={root} aria-hidden="true">
      <Critters view={view} map={game.map} u={u} asleep={asleep} />
      <Homes view={view} game={game} u={u} seatOf={seatOf} />
      {paths.map(
        ({ p, path }) =>
          path.sea.length > 0 && (
            <Trader
              key={p}
              view={view}
              path={path}
              seat={seatOf(p)}
              u={u}
              asleep={asleep}
            />
          ),
      )}
      {!still() &&
        paths.map(
          ({ p, path }) =>
            path.sea.length > 4 && (
              <Trader
                key={`2${p}`}
                view={view}
                path={path}
                seat={seatOf(p)}
                u={u}
                asleep={asleep}
                second
              />
            ),
        )}
      <LandLife view={view} game={game} u={u} />
      <SeaLife view={view} game={game} u={u} hit={hit} />
      <Banners view={view} game={game} u={u} seatOf={seatOf} nameOf={nameOf} />
    </div>
  );
}
