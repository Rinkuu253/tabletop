// Pembuka ronde semua game multiplayer: nama game dengan aturan singkat, lalu kompas yang menunjuk siapa mulai duluan.
// Jalur dan Jagat Rempah menambah satu adegan untuk memperkenalkan petanya. Game tanpa urutan giliran berhenti di layar judul.
// Lamanya diatur server (INTRO_MS); di sini cuma dipotong jadi adegan, jadi yang baru masuk melanjutkan di adegan yang sama.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  INTRO_MS,
  type OpeningView,
  type RoomView,
} from "../../server/src/protocol";
import { musimOf } from "../../server/src/jagat-musim";
import { SIZES } from "../../server/src/rempah-map";
import { ART } from "./Art";
import { GAMES } from "./games";
import { readJagat } from "../../server/src/jagat-data";
import { TEASER } from "./introteks";
import { send } from "./net";
import { nameIn } from "./parts";
import { play } from "./sound";
import { still } from "./still";
import "./intro.css";

type Scene = "judul" | "peta" | "putar" | "hasil";
/** Adegan pada milidetik ke-t, dan berapa lama lagi sampai adegan berikutnya */
function sceneAt(scenes: [Scene, number][], t: number): [Scene, number] {
  let end = 0;
  for (const [s, ms] of scenes) {
    end += ms;
    if (t < end) return [s, end - t];
  }
  return ["hasil", 0];
}

export function GameIntro({ view, o }: { view: RoomView; o: OpeningView }) {
  const game = view.game?.kind === "rempah" ? view.game : null,
    ordered = o.order.length > 0;
  const [scenes] = useState(() => {
    const list: [Scene, number][] = [["judul", INTRO_MS.title]];
    if (game) list.push(["peta", INTRO_MS.map]);
    if (ordered) list.push(["putar", INTRO_MS.spin]);
    return list;
  });
  const [start] = useState(() => performance.now() - (o.totalMs - o.leftMs));
  const [[scene], set] = useState(() => sceneAt(scenes, o.totalMs - o.leftMs));
  const [skipped, setSkipped] = useState(false);
  const shown: Scene = skipped ? "hasil" : scene;
  // Tanpa urutan giliran, layar terakhirnya tetap judul dan aturannya
  const title = shown === "judul" || (shown === "hasil" && !ordered);
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (shown === "hasil") {
      play("turn");
      go.current?.focus({ preventScroll: true });
      return;
    }
    if (shown === "putar") play("dice");
    const [, left] = sceneAt(scenes, performance.now() - start);
    const t = setTimeout(
      () => set(sceneAt(scenes, performance.now() - start)),
      left + 20,
    );
    return () => clearTimeout(t);
  }, [shown, start, scenes]);
  // Selagi peta diperkenalkan, panel permainan disembunyikan supaya petanya saja yang terlihat
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-intro", shown);
    return () => root.removeAttribute("data-intro");
  }, [shown]);

  const entry = GAMES.find((g) => g.id === view.gameId),
    name =
      view.gameId === "jagat" && readJagat(view.mode).learning
        ? "Rempah Learning"
        : (entry?.name ?? "Permainan"),
    mode = entry?.modes?.find((m) => m.id === view.mode)?.name,
    art = ART[view.gameId];
  const size = game && SIZES[game.map.size],
    season = game?.jagat?.musim;
  const facts = [
    game ? game.jagat && size!.name : mode,
    game && `Target ${game.goal} poin`,
    `${view.seats.length} pemain`,
    game && season && `Musim ${musimOf(game.map.size, season.id).name}`,
  ];
  const people = view.seats.filter((s) => !s.bot && s.online),
    ready = people.filter((s) => o.ready.includes(s.id)).length,
    pressed = o.ready.includes(view.you);
  return (
    <div
      className={`ri ${title ? "judul" : shown}${game?.jagat ? " jagat" : ""}`}
      // Selain Jalur dan Jagat, warnanya ikut warna ruangan gamenya, diterangkan supaya terbaca
      style={
        game
          ? undefined
          : ({
              "--aksen": `color-mix(in srgb, ${art.room ?? art.g} 45%, #ffe9b0)`,
            } as CSSProperties)
      }
      role="dialog"
      aria-label={`Pembuka ${name}`}
    >
      <div className="ri-isi">
        {title && (
          <div className="ri-judul">
            <small>Meja · Permainan dimulai</small>
            <strong>{name}</strong>
            <i />
            <span>{facts.filter(Boolean).join(" · ")}</span>
            <ol>
              {TEASER[view.gameId].map(([icon, text], i) => (
                <li key={text} style={{ "--i": i } as CSSProperties}>
                  <b aria-hidden="true">{icon}</b>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
            {!ordered && o.why && <span>{o.why}</span>}
          </div>
        )}
        {shown === "peta" && game && (
          <div className="ri-peta">
            <small>Medan ronde ini</small>
            <strong>Peta {size!.name}</strong>
            {season && (
              <span>Musim {musimOf(game.map.size, season.id).name}</span>
            )}
          </div>
        )}
        {ordered && (shown === "putar" || shown === "hasil") && (
          <Compass view={view} o={o} done={shown === "hasil"} />
        )}
      </div>
      <div className="ri-kaki">
        {shown === "hasil" ? (
          <button
            ref={go}
            className="btn primary"
            disabled={pressed}
            onClick={() => send("ready")}
          >
            {pressed && ready < people.length
              ? `Menunggu yang lain, ${ready} dari ${people.length} siap`
              : "Siap main"}
          </button>
        ) : (
          <button className="btn ri-lewati" onClick={() => setSkipped(true)}>
            Lewati ›
          </button>
        )}
        <span className="ri-waktu">
          <Bar o={o} />
        </span>
      </div>
    </div>
  );
}

/** Garis sisa waktu; nilainya dipegang dari saat pertama dipasang */
function Bar({ o }: { o: OpeningView }) {
  const [delay] = useState(o.leftMs - o.totalMs);
  return (
    <i
      style={{
        animationName: "op-left",
        animationDuration: `${o.totalMs}ms`,
        animationDelay: `${delay}ms`,
      }}
    />
  );
}

const point = (r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [r * Math.sin(a), -r * Math.cos(a)] as const;
};
const star = (r: number, deg: number) =>
  [point(r, deg), point(8, deg - 70), [0, 0], point(8, deg + 70)].join(" ");
const short = (s: string) => (s.length > 11 ? `${s.slice(0, 10)}…` : s);

/** Astrolab di tengah, pemain mengelilinginya menurut kursi, jarumnya berhenti di yang jalan duluan */
function Compass({
  view,
  o,
  done,
}: {
  view: RoomView;
  o: OpeningView;
  done: boolean;
}) {
  const n = view.seats.length,
    first = view.seats.findIndex((s) => s.id === o.p),
    end = (first * 360) / n;
  const [quiet] = useState(still);
  const who = nameIn(view, o.p);
  const walk = o.role === "jalan duluan";
  const mine = o.order.indexOf(view.you);
  return (
    <div className="ri-kompas">
      <svg viewBox="-200 -162 400 324" aria-hidden="true">
        <defs>
          <linearGradient id="ri-kuningan" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbe6a6" />
            <stop offset=".35" stopColor="#c99a3c" />
            <stop offset=".65" stopColor="#7d5a1e" />
            <stop offset="1" stopColor="#e8c56c" />
          </linearGradient>
          <radialGradient id="ri-pendar">
            <stop offset="0" stopColor="#ffd76a" stopOpacity=".7" />
            <stop offset="1" stopColor="#ffd76a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform="scale(.9)">
          <circle r="78" fill="#0d1526" opacity=".9" />
          {[
            [92, 1],
            [78, 2.5],
            [52, 0.8],
            [24, 0.8],
          ].map(([r, w]) => (
            <circle key={r} className="ri-garis" r={r} strokeWidth={w} />
          ))}
          {Array.from({ length: 16 }, (_, i) => {
            const [x1, y1] = point(78, i * 22.5),
              [x2, y2] = point(92, i * 22.5);
            return (
              <line
                key={i}
                className="ri-garis"
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth=".8"
              />
            );
          })}
          {Array.from({ length: 8 }, (_, i) => (
            <polygon
              key={i}
              className="ri-garis"
              points={star(i % 2 ? 44 : 74, i * 45)}
              strokeWidth="1.2"
            />
          ))}
          <g
            className={`ri-jarum${done || quiet ? "" : " putar"}`}
            style={
              {
                "--akhir": `${end}deg`,
                animationDuration: `${INTRO_MS.spin - 400}ms`,
              } as CSSProperties
            }
          >
            <polygon points="0,-98 8,0 0,-10 -8,0" fill="#f4f1ea" />
            <polygon className="ri-ekor" points="0,56 6,0 0,8 -6,0" />
          </g>
          <circle className="ri-poros" r="6" />
        </g>
        {view.seats.map((s, seat) => {
          const deg = (seat * 360) / n,
            [sx, sy] = point(1, deg),
            x = sx * 150,
            y = sy * 121,
            no = o.order.indexOf(s.id) + 1,
            on = done && s.id === o.p;
          return (
            <g
              key={s.id}
              className={`ri-pemain p${seat}${on ? " on" : ""}`}
              transform={`translate(${x} ${y})`}
            >
              {on && <circle r="50" fill="url(#ri-pendar)" />}
              <circle cy="-10" r="22" fill="url(#ri-kuningan)" />
              <circle cy="-10" r="17" fill="var(--pc)" />
              <text className="ri-huruf" y="-9">
                {s.name[0]?.toUpperCase()}
              </text>
              <rect
                x="-46"
                y="12"
                width="92"
                height="22"
                rx="4"
                fill={on ? "url(#ri-kuningan)" : "#1b2236"}
                stroke="url(#ri-kuningan)"
                strokeWidth="1.5"
              />
              <text className="ri-nama" y="23.5">
                {short(nameIn(view, s.id))}
              </text>
              {done && (
                <g className="ri-nomor">
                  <circle cx="20" cy="-24" r="11" />
                  <text x="20" y="-23">
                    {no}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <p role="status">
        {done ? `${who} ${o.role}` : "Menentukan siapa duluan…"}
      </p>
      <small>
        {!done
          ? "\u00a0"
          : o.why ||
            (walk && mine > 0
              ? `Kamu jalan ke-${mine + 1}, setelah ${nameIn(view, o.order[mine - 1])}`
              : "\u00a0")}
      </small>
      {done && (
        <ol className="ri-urutan">
          {o.order.map((id) => (
            <li key={id}>{nameIn(view, id)}</li>
          ))}
        </ol>
      )}
    </div>
  );
}
