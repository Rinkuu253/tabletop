import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import {
  claims,
  fedBy,
  JOB,
  landOf,
  PART_NAME,
  type Placed,
  plusTile,
  region,
  spots as spotsOf,
  TILES,
  WARGA,
  worth,
  type Land,
} from "../../server/src/kampung-tiles";
import type { KampungView, RoomView } from "../../server/src/protocol";
import { wornBy } from "./worn";
import { Folk, FOLK, folkAt, Tile } from "./kampungart";
import { KampungGuide } from "./KampungGuide";
import { act, oops } from "./net";
import { Papan, usePick } from "./Papan";
import { calm, lastLine, nameIn } from "./parts";
import { Camera, type Box } from "./RempahCamera";
import "./rempah.css";
import "./kampung.css";

const ZOOM = { touch: 38, near: 62, max: 120, pad: 0.55 };
/** Paling sempit sekian ubin, supaya awal permainan tidak terlalu besar */
const LEAST = 4.6;

/** Yang didapat kalau bagian ini dijaga */
function promise(land: Land, i: number, f: number): string {
  const r = region(land, i, f),
    size = r.t === "b" ? 9 - r.open.length : r.tiles.length;
  if (r.t === "s") {
    const n = fedBy(land, r).length;
    return n ? `${n} kampung jadi, sampai akhir` : "Dihitung di akhir";
  }
  return r.open.length
    ? r.t === "b"
      ? `${size} dari 9 ubin`
      : `${size} ubin, belum jadi`
    : `Langsung jadi, +${worth(land, r)}`;
}

export function Kampung({ view, game }: { view: RoomView; game: KampungView }) {
  const mine = game.turn === view.you && !game.winner,
    me = game.players.find((p) => p.id === view.you);
  const hat = (id: string) => wornBy(view, id, "warga");
  const color = (id: string) =>
    Math.max(
      0,
      view.seats.findIndex((s) => s.id === id),
    ) % FOLK.length;
  const step = game.tiles.length + game.turn + game.now;
  const land = useMemo(
    () =>
      landOf(
        game.tiles.map(([k, x, y, r]) => ({ k, x, y, r })),
        game.men,
      ),
    [step],
  );
  const places = useMemo(
    () => (mine && game.now !== null ? spotsOf(land, game.now) : []),
    [land, mine],
  );
  const [at, setAt] = usePick<Placed | null>(step, null),
    [job, setJob] = usePick<number | null>(step, null);
  const ghost = at && game.now !== null && mine ? at : null,
    i = land.tiles.length;
  const next = useMemo(
    () => (ghost ? plusTile(land, ghost) : null),
    [ghost, land],
  );
  const free = useMemo(
    () => (ghost && me?.men ? claims(land, ghost, game.farm) : []),
    [ghost, land],
  );
  const pick = job !== null && free.includes(job) ? job : null;
  const turnsAt = ghost
    ? places.find((p) => p.x === ghost.x && p.y === ghost.y)!.rs
    : [];

  const put = (x: number, y: number) => {
    const rs = places.find((p) => p.x === x && p.y === y)?.rs;
    if (!rs) return;
    if (ghost?.x === x && ghost.y === y) return rotate();
    setJob(null);
    setAt({ k: game.now!, x, y, r: at && rs.includes(at.r) ? at.r : rs[0] });
  };
  const rotate = () => {
    if (ghost && turnsAt.length > 1) {
      setJob(null);
      setAt({
        ...ghost,
        r: turnsAt[(turnsAt.indexOf(ghost.r) + 1) % turnsAt.length],
      });
    }
  };
  const send = () => {
    if (!ghost) return oops("Pilih dulu tempat ubinnya di peta");
    act({ t: "ubin", x: ghost.x, y: ghost.y, r: ghost.r, f: pick });
  };

  // Bidang peta tumbuh bersama ubinnya, dengan satu petak kosong di sekelilingnya
  const box = useMemo((): Box => {
    const xs = land.tiles.map((t) => t.x),
      ys = land.tiles.map((t) => t.y),
      x0 = Math.min(...xs) - 1.05,
      y0 = Math.min(...ys) - 1.05,
      w = Math.max(...xs) + 2.05 - x0,
      h = Math.max(...ys) + 2.05 - y0;
    const gw = Math.max(0, LEAST - w) / 2,
      gh = Math.max(0, LEAST - h) / 2;
    return { x: x0 - gw, y: y0 - gh, w: w + 2 * gw, h: h + 2 * gh };
  }, [land.tiles.length]);
  // Ubin baru di pinggir: kamera hanya mendekat kalau petaknya sudah terlalu kecil untuk jari
  const targets = useMemo(
    () =>
      mine
        ? ghost
          ? [{ x: ghost.x + 0.5, y: ghost.y + 0.5 }]
          : places.map((p) => ({ x: p.x + 0.5, y: p.y + 0.5 }))
        : null,
    [mine, ghost?.x, ghost?.y, places],
  );

  // Poin yang baru didapat melayang sebentar di atas wilayahnya
  const [news, setNews] = useState<KampungView["last"]>(null);
  const [seen] = useState({ n: game.tiles.length });
  useEffect(() => {
    if (game.tiles.length === seen.n) return;
    seen.n = game.tiles.length;
    setNews(game.last);
    const t = setTimeout(() => setNews(null), calm() ? 2600 : 2200);
    return () => clearTimeout(t);
  }, [game.tiles.length]);
  const middle = (tiles: number[]) => {
    const on = tiles.map((n) => land.tiles[n]),
      cx = on.reduce((s, t) => s + t.x, 0) / on.length,
      cy = on.reduce((s, t) => s + t.y, 0) / on.length;
    return on.reduce((a, b) =>
      Math.hypot(b.x - cx, b.y - cy) < Math.hypot(a.x - cx, a.y - cy) ? b : a,
    );
  };

  const hot =
    next && pick !== null
      ? region(next, i, pick).tiles.map((n) => next.tiles[n])
      : [];
  const key = (go: () => void, label: string) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    onClick: go,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    },
  });
  const map = (
    <Camera view={box} spots={targets} stay={mine} zoom={ZOOM}>
      {() => (
        <svg
          className="km-map"
          viewBox={`${box.x * 100} ${box.y * 100} ${box.w * 100} ${box.h * 100}`}
          role="group"
          aria-label={`Peta, ${game.tiles.length} ubin`}
        >
          {land.tiles.map((t, n) => (
            <g key={n} transform={`translate(${t.x * 100} ${t.y * 100})`}>
              <g className={n === game.last?.i ? "km-new" : ""}>
                <Tile k={t.k} r={t.r} />
              </g>
            </g>
          ))}
          {game.last && !ghost && (
            <rect
              className="km-last"
              x={land.tiles[game.last.i].x * 100 + 2}
              y={land.tiles[game.last.i].y * 100 + 2}
              width="96"
              height="96"
              style={{ stroke: FOLK[color(game.last.p)][0] }}
            />
          )}
          {places.map((p) => (
            <rect
              key={`${p.x},${p.y}`}
              className="km-spot"
              x={p.x * 100 + 5}
              y={p.y * 100 + 5}
              width="90"
              height="90"
              rx="10"
              {...key(
                () => put(p.x, p.y),
                `Taruh di kolom ${p.x}, baris ${p.y}`,
              )}
            />
          ))}
          {ghost && (
            <g
              transform={`translate(${ghost.x * 100} ${ghost.y * 100})`}
              className="km-ghost"
              {...key(rotate, "Putar ubin")}
            >
              <Tile k={ghost.k} r={ghost.r} />
              <rect width="100" height="100" />
            </g>
          )}
          {hot.map((t) => (
            <rect
              key={`${t.x},${t.y}`}
              className="km-hot"
              x={t.x * 100 + 3}
              y={t.y * 100 + 3}
              width="94"
              height="94"
              style={{ stroke: FOLK[color(view.you)][0] }}
            />
          ))}
          {game.men.map((m) => {
            const t = land.tiles[m.i],
              [a, b] = folkAt(t, m.f);
            return (
              <g
                key={`${m.i}/${m.f}`}
                transform={`translate(${t.x * 100 + a} ${t.y * 100 + b})`}
                className="km-man"
              >
                <Folk hat={hat(m.p)} c={color(m.p)} s={1.25} />
              </g>
            );
          })}
          {ghost &&
            pick !== null &&
            (([a, b]) => (
              <g
                transform={`translate(${ghost.x * 100 + a} ${ghost.y * 100 + b})`}
                className="km-man"
              >
                <Folk hat={hat(view.you)} c={color(view.you)} s={1.25} />
              </g>
            ))(folkAt(ghost, pick))}
          {news?.got.map((g, n) => {
            const t = middle(g.tiles);
            return (
              <g
                key={`${news.i}/${n}`}
                transform={`translate(${t.x * 100 + 50} ${t.y * 100 + 50 + news.got.slice(0, n).filter((o) => middle(o.tiles) === t).length * 56})`}
              >
                <g className="km-plus">
                  <text style={{ stroke: FOLK[color(g.p)][0] }}>+{g.n}</text>
                </g>
              </g>
            );
          })}
          {game.ending?.map((e, n) => {
            const t = land.tiles[e.i];
            return (
              <g
                key={`e${n}`}
                transform={`translate(${t.x * 100 + 50} ${t.y * 100 + 50})`}
              >
                <g
                  className="km-plus stay"
                  style={{ animationDelay: `${Math.min(n * 0.12, 1.6)}s` }}
                >
                  <text style={{ stroke: FOLK[color(e.p)][0] }}>+{e.n}</text>
                </g>
              </g>
            );
          })}
        </svg>
      )}
    </Camera>
  );

  const show =
    ghost ?? (game.now !== null ? { k: game.now, r: 0, x: 0, y: 0 } : null);
  const tools = show && (
    <div className="km-tray">
      <div className="km-now">
        <svg viewBox="-3 -3 106 106" role="img" aria-label="Ubin sekarang">
          <Tile k={show.k} r={show.r} />
          {ghost &&
            free.map((f) => {
              const [a, b] = folkAt(show, f);
              return (
                <g
                  key={f}
                  transform={`translate(${a} ${b})`}
                  className={`km-pin${pick === f ? " on" : ""}`}
                  onClick={() => setJob(pick === f ? null : f)}
                >
                  <circle r="17" className="pad" />
                  {pick === f ? (
                    <Folk c={color(view.you)} s={1.05} />
                  ) : (
                    <>
                      <circle r="10" />
                      <path d="M-5 0H5M0-5V5" />
                    </>
                  )}
                </g>
              );
            })}
        </svg>
        <small>Sisa {game.left}</small>
      </div>
      {ghost ? (
        <div className="km-jobs" role="group" aria-label="Tugaskan warga">
          {free.map((f) => {
            const t = TILES[ghost.k].feats[f].t;
            return (
              <button
                key={f}
                type="button"
                aria-pressed={pick === f}
                onClick={() => setJob(pick === f ? null : f)}
              >
                <b>{JOB[t][0].toUpperCase() + JOB[t].slice(1)}</b>
                <span>{promise(next!, i, f)}</span>
              </button>
            );
          })}
          {!free.length && (
            <p>
              {me?.men
                ? "Semua wilayah di ubin ini sudah ada yang jaga."
                : "Semua wargamu sedang bertugas. Mereka pulang saat wilayahnya jadi."}
            </p>
          )}
        </div>
      ) : (
        <p className="km-say">
          {mine
            ? "Ketuk kotak kuning di peta. Tepi ubinnya harus nyambung dengan sebelahnya."
            : `Ubin untuk ${nameIn(view, game.turn)}`}
        </p>
      )}
    </div>
  );
  const rows = game.players.map((p) => ({
    id: p.id,
    chip: (
      <svg viewBox="-19 -22 38 41">
        <Folk hat={hat(p.id)} c={color(p.id)} />
      </svg>
    ),
    score: p.score,
    info: (
      <span className="km-men" aria-label={`${p.men} warga siap`}>
        {Array.from({ length: WARGA }, (_, n) => (
          <i
            key={n}
            style={n < p.men ? { background: FOLK[color(p.id)][0] } : undefined}
          />
        ))}
      </span>
    ),
  }));
  const title = game.winner
    ? "Ubin habis"
    : !mine
      ? `Giliran ${nameIn(view, game.turn)}`
      : !ghost
        ? "Taruh ubinmu"
        : pick !== null
          ? `Tugaskan ${JOB[TILES[ghost.k].feats[pick].t]}?`
          : free.length
            ? "Mau dijaga warga?"
            : "Pasang di sini?";
  const hint = game.winner
    ? "Wilayah yang belum jadi ikut dihitung"
    : mine && ghost
      ? pick !== null
        ? `Menjaga ${PART_NAME[TILES[ghost.k].feats[pick].t]}`
        : free.length
          ? "Pilih tugasnya, atau pasang tanpa warga"
          : ""
      : mine && !game.last
        ? "Sambung peta, jaga wilayah, kumpulkan poin"
        : lastLine(view);
  return (
    <Papan
      view={view}
      game={game}
      room="km-room"
      rows={rows}
      board={map}
      title={title}
      hint={hint}
      tools={tools}
      guide={(close, alert) => (
        <KampungGuide game={game} onClose={close} alert={alert} />
      )}
    >
      {mine && (
        <>
          <button
            className="btn"
            disabled={turnsAt.length < 2}
            onClick={rotate}
          >
            Putar
          </button>
          <button className="btn primary" disabled={!ghost} onClick={send}>
            {pick !== null ? "Pasang dan jaga" : "Pasang"}
          </button>
        </>
      )}
    </Papan>
  );
}
