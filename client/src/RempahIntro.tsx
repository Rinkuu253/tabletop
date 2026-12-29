// Pembuka ronde Jalur dan Jagat Rempah: nama game, aturan singkat, peta, lalu kompas yang menunjuk siapa jalan duluan.
// Lamanya diatur server (INTRO_MS); di sini cuma dipotong jadi adegan, jadi yang baru masuk melanjutkan di adegan yang sama.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  INTRO_MS,
  type OpeningView,
  type RempahView,
  type RoomView,
} from "../../server/src/protocol";
import { musimOf } from "../../server/src/jagat-musim";
import { safeOf, SIZES } from "../../server/src/rempah-map";
import { send } from "./net";
import { nameIn } from "./parts";
import { play } from "./sound";
import { still } from "./still";
import "./intro.css";

type Scene = "judul" | "aturan" | "peta" | "putar" | "hasil";
const SCENES: [Scene, number][] = [
  ["judul", INTRO_MS.title],
  ["aturan", INTRO_MS.rules],
  ["peta", INTRO_MS.map],
  ["putar", INTRO_MS.spin],
];
/** Adegan pada milidetik ke-t, dan berapa lama lagi sampai adegan berikutnya */
function sceneAt(t: number): [Scene, number] {
  let end = 0;
  for (const [s, ms] of SCENES) {
    end += ms;
    if (t < end) return [s, end - t];
  }
  return ["hasil", 0];
}

const rules = (game: RempahView): [string, string][] => {
  const safe = safeOf(game.map.size);
  return game.jagat
    ? [
        [
          "🏆",
          `Kumpulkan ${game.goal} poin duluan: kampung, bandar, keraton, bengkel, dan misi.`,
        ],
        [
          "🎲",
          `Dadu menentukan petak yang panen. Kena angka 7, yang pegang lebih dari ${safe} barang buang separuh.`,
        ],
        [
          "🐫",
          "Singkap kabut, lalu kirim karavan ke kota dagang buat cari cuan.",
        ],
        ["🌦️", "Musim berganti, harga naik, dan alam bisa mengganggu."],
      ]
    : [
        [
          "🏆",
          `Yang duluan dapat ${game.goal} poin menang. Kampung 1 poin, bandar 2 poin.`,
        ],
        [
          "🎲",
          "Dadu menentukan petak yang panen, buat semua kampung yang menempel.",
        ],
        [
          "🏴‍☠️",
          `Angka 7: yang pegang lebih dari ${safe} barang buang separuh, lalu perompak beraksi.`,
        ],
        [
          "🏠",
          "Awalnya tiap orang menaruh 2 kampung dan 2 jalur gratis, maju lalu mundur.",
        ],
      ];
};

export function RempahIntro({ view, o }: { view: RoomView; o: OpeningView }) {
  const game = view.game as RempahView;
  const [start] = useState(() => performance.now() - (o.totalMs - o.leftMs));
  const [[scene], set] = useState(() => sceneAt(o.totalMs - o.leftMs));
  const [skipped, setSkipped] = useState(false);
  const shown: Scene = skipped ? "hasil" : scene;
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (shown === "hasil") {
      play("turn");
      go.current?.focus({ preventScroll: true });
      return;
    }
    if (shown === "putar") play("dice");
    const [, left] = sceneAt(performance.now() - start);
    const t = setTimeout(
      () => set(sceneAt(performance.now() - start)),
      left + 20,
    );
    return () => clearTimeout(t);
  }, [shown, start]);
  // Selagi peta diperkenalkan, panel permainan disembunyikan supaya petanya saja yang terlihat
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-intro", shown);
    return () => root.removeAttribute("data-intro");
  }, [shown]);

  const name = game.jagat ? "Jagat Rempah" : "Jalur Rempah",
    size = SIZES[game.map.size],
    season = game.jagat?.musim;
  const people = view.seats.filter((s) => !s.bot && s.online),
    ready = people.filter((s) => o.ready.includes(s.id)).length,
    pressed = o.ready.includes(view.you);
  return (
    <div
      className={`ri ${shown}${game.jagat ? " jagat" : ""}`}
      role="dialog"
      aria-label={`Pembuka ${name}`}
    >
      <div className="ri-isi">
        {shown === "judul" && (
          <div className="ri-judul">
            <small>Selamat datang di</small>
            <strong>{name}</strong>
            <i />
            <span>
              {game.jagat
                ? "Jelajahi samudra, berdagang, dan jadi kerajaan terbesar."
                : "Panen, barter, dan bangun kampung di kepulauan rempah."}
            </span>
          </div>
        )}
        {shown === "aturan" && (
          <div className="ri-aturan">
            <h2>Cara mainnya</h2>
            <ol>
              {rules(game).map(([icon, text], i) => (
                <li key={i} style={{ "--i": i } as CSSProperties}>
                  <b aria-hidden="true">{icon}</b>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {shown === "peta" && (
          <div className="ri-peta">
            <small>Medan ronde ini</small>
            <strong>Peta {size.name}</strong>
            <span>
              {game.jagat
                ? `Sebagian besar masih tertutup kabut${season ? `. Musim pertama: ${musimOf(game.map.size, season.id).name}.` : "."}`
                : "Petak dan angkanya diacak baru setiap ronde."}
            </span>
          </div>
        )}
        {(shown === "putar" || shown === "hasil") && (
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
    first = view.seats.findIndex((s) => s.id === o.order[0]),
    end = (first * 360) / n;
  const [quiet] = useState(still);
  const who = nameIn(view, o.order[0]);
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
                animationDuration: `${INTRO_MS.spin - 500}ms`,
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
            on = done && no === 1;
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
        {done ? `${who} jalan duluan` : "Menentukan siapa duluan…"}
      </p>
      <small>
        {done && mine > 0
          ? `Kamu jalan ke-${mine + 1}, setelah ${nameIn(view, o.order[mine - 1])}`
          : "\u00a0"}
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
