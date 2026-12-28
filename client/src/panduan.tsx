// Kerangka dan potongan bersama untuk semua panduan. Prinsipnya: sedikit teks, banyak gambar, ada yang bisa dicoba,
// dan rincian aturan dilipat. Pakai ini untuk panduan game baru.
import { useState, type CSSProperties, type ReactNode } from "react";
import { Modal } from "./Modal";
import { play } from "./sound";
import "./panduan.css";

export interface Chapter {
  id: string;
  /** Nama pendek di bawah gambar tab */
  name: string;
  /** Judul besar saat babnya terbuka */
  line?: string;
  /** Gambar tab; tanpa ini dipakai gambar menurut id */
  art?: ReactNode;
  /** Fungsi kalau isinya perlu membuka bab lain menurut id */
  body: ReactNode | ((go: (id: string) => void) => ReactNode);
}

/** `alert`: meja sedang menunggu pemain, padahal panduan menutupi papannya */
export function Book({
  title,
  chapters,
  onClose,
  alert = "",
  done = "Tutup",
  color = "#1d7482",
  className = "",
}: {
  title: string;
  chapters: Chapter[];
  onClose: () => void;
  alert?: string;
  done?: string;
  color?: string;
  className?: string;
}) {
  const [at, setAt] = useState(0),
    tab = chapters[at] ?? chapters[0],
    next = chapters[at + 1];
  return (
    <Modal label={title} onClose={onClose} className={`guide rg ${className}`}>
      <header style={{ background: color }}>
        <div>
          <small>{title}</small>
          <h2>{tab.line ?? tab.name}</h2>
        </div>
        {chapters.length > 1 && (
          <nav
            aria-label="Bab panduan"
            style={
              {
                "--n": chapters.length,
                "--m":
                  chapters.length > 10
                    ? Math.ceil(chapters.length / 2)
                    : chapters.length,
                // Di HP bab ketujuh sengaja terpotong separuh, tanda deretannya bisa digeser
                "--w":
                  chapters.length > 7 ? "clamp(50px, 100% / 6.5, 62px)" : 0,
              } as CSSProperties
            }
          >
            {chapters.map((t, i) => (
              <button
                key={t.id}
                ref={
                  i === at
                    ? (el) =>
                        el?.scrollIntoView({
                          block: "nearest",
                          inline: "nearest",
                        })
                    : undefined
                }
                aria-pressed={i === at}
                onClick={() => setAt(i)}
              >
                {t.art ?? <Ic n={TAB_ART[t.id] ?? "book"} />}
                <span>{t.name}</span>
              </button>
            ))}
          </nav>
        )}
      </header>
      <div className="g-body" key={tab.id} tabIndex={0}>
        {typeof tab.body === "function"
          ? tab.body((id) => {
              const i = chapters.findIndex((c) => c.id === id);
              if (i >= 0) setAt(i);
            })
          : tab.body}
      </div>
      <footer>
        {alert ? (
          <button className="btn primary" onClick={onClose}>
            {alert} Kembali ke meja
          </button>
        ) : (
          <>
            <button
              className={`btn${done === "Tutup" ? "" : " primary"}`}
              onClick={onClose}
            >
              {done}
            </button>
            {next && (
              <button
                className={`btn${done === "Tutup" ? " primary" : ""}`}
                onClick={() => setAt(at + 1)}
              >
                Lanjut: {next.name}
              </button>
            )}
          </>
        )}
      </footer>
    </Modal>
  );
}

// ---------- ikon ----------

const INK = "#1b1512";
const o = {
  stroke: INK,
  strokeWidth: 2,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const line = (d: string, c = INK, w = 4) => (
  <path
    d={d}
    fill="none"
    stroke={c}
    strokeWidth={w}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);
/** Garis berwarna dengan tepi gelap, supaya tetap kelihatan di kepala panduan yang gelap */
const edged = (d: string, c: string, w: number) => (
  <>
    {line(d, INK, w + 4)}
    {line(d, c, w)}
  </>
);
const ICONS = {
  book: (
    <>
      <path
        d="M6 10c7-3 13-2 18 3 5-5 11-6 18-3v28c-7-3-13-2-18 3-5-5-11-6-18-3z"
        fill="#fff"
        {...o}
      />
      <path d="M24 13v28" {...o} fill="none" />
    </>
  ),
  goal: (
    <>
      <circle cx="24" cy="24" r="20" fill="#e5533a" {...o} />
      <circle cx="24" cy="24" r="13" fill="#fff" {...o} />
      <circle cx="24" cy="24" r="6" fill="#e5533a" {...o} />
    </>
  ),
  turn: (
    <>
      {edged("M40 24a16 16 0 1 1-5-11.500", "#7fd6e6", 5)}
      <path d="M40 4v13H27z" fill="#7fd6e6" {...o} />
    </>
  ),
  dice: (
    <>
      <rect x="7" y="7" width="34" height="34" rx="9" fill="#fff" {...o} />
      <circle cx="16" cy="16" r="3.500" />
      <circle cx="24" cy="24" r="3.500" />
      <circle cx="32" cy="32" r="3.500" />
    </>
  ),
  cards: (
    <>
      <rect
        x="7"
        y="11"
        width="21"
        height="30"
        rx="4"
        fill="#e5533a"
        {...o}
        transform="rotate(-12 17 26)"
      />
      <rect
        x="20"
        y="8"
        width="21"
        height="30"
        rx="4"
        fill="#fff"
        {...o}
        transform="rotate(10 30 23)"
      />
      <path d="M31 16l5 7-6 7-4-8z" fill="#e5533a" />
    </>
  ),
  tips: (
    <>
      <path
        d="M24 4c9 0 15 6 15 14 0 6-3 9-6 13v4H15v-4c-3-4-6-7-6-13C9 10 15 4 24 4z"
        fill="#ffd34d"
        {...o}
      />
      <path d="M16 40h16M19 45h10" {...o} fill="none" />
    </>
  ),
  star: (
    <path
      d="M24 4l6 13 14 1.500-10.500 9.500 3 14L24 35l-12.500 7 3-14L4 18.500 18 17z"
      fill="#ffd34d"
      {...o}
    />
  ),
  trophy: (
    <>
      <path d="M13 7h22v11a11 11 0 0 1-22 0z" fill="#ffd34d" {...o} />
      <path
        d="M13 11H6c0 7 3 10 8 10M35 11h7c0 7-3 10-8 10"
        {...o}
        fill="none"
      />
      <path d="M20 29h8v7h6v6H14v-6h6z" fill="#c98a1b" {...o} />
    </>
  ),
  yes: <>{edged("M9 25l10 10 20-22", "#35b866", 6)}</>,
  no: <>{edged("M12 12l24 24M36 12L12 36", "#f0553a", 6)}</>,
  warn: (
    <>
      <path d="M24 5l21 37H3z" fill="#ffd34d" {...o} />
      <path d="M24 18v11" {...o} fill="none" strokeWidth="4" />
      <circle cx="24" cy="35.500" r="2.800" />
    </>
  ),
  clock: (
    <>
      <circle cx="24" cy="24" r="19" fill="#fff" {...o} />
      <path d="M24 12v12l9 6" {...o} fill="none" strokeWidth="3.500" />
    </>
  ),
  eye: (
    <>
      <path d="M3 24c10-18 32-18 42 0-10 18-32 18-42 0z" fill="#fff" {...o} />
      <circle cx="24" cy="24" r="8" fill="#1d7482" {...o} />
    </>
  ),
  hide: (
    <>
      <path d="M3 24c10-18 32-18 42 0-10 18-32 18-42 0z" fill="#fff" {...o} />
      {line("M9 41L39 7", "#c42f17", 5)}
    </>
  ),
  people: (
    <>
      <circle cx="16" cy="16" r="8" fill="#e5533a" {...o} />
      <circle cx="33" cy="18" r="7" fill="#1d7482" {...o} />
      <path d="M3 42c0-18 26-18 26 0z" fill="#e5533a" {...o} />
      <path d="M27 42c0-4 0-9-3-12 8-6 21-2 21 12z" fill="#1d7482" {...o} />
    </>
  ),
  bot: (
    <>
      <rect x="9" y="14" width="30" height="26" rx="8" fill="#cdd6dd" {...o} />
      <circle cx="18" cy="26" r="4" />
      <circle cx="30" cy="26" r="4" />
      {line("M18 34h12M24 14V7", INK, 3)}
      <circle cx="24" cy="6" r="3" fill="#e5533a" {...o} />
    </>
  ),
  coin: (
    <>
      <circle cx="24" cy="24" r="19" fill="#ffd34d" {...o} />
      <circle cx="24" cy="24" r="12" fill="none" {...o} />
      <path d="M24 17v14M19 24h10" {...o} fill="none" strokeWidth="3" />
    </>
  ),
  swap: (
    <>
      {edged("M8 16h30m-8-8l9 8-9 8", "#7fd6e6", 4)}
      {edged("M40 33H10m8-8l-9 8 9 8", "#ff7a5c", 4)}
    </>
  ),
  move: (
    <>
      {edged(
        "M24 6v36M6 24h36M24 6l-6 6M24 6l6 6M24 42l-6-6M24 42l6-6M6 24l6-6M6 24l6 6M42 24l-6-6M42 24l-6 6",
        "#7fd6e6",
        3,
      )}
    </>
  ),
  attack: (
    <>
      <path d="M38 5h6v6L22 33l-7-7z" fill="#cdd6dd" {...o} />
      <path d="M10 25l13 13M13 35l-8 8" {...o} fill="none" strokeWidth="4" />
    </>
  ),
  shield: (
    <path
      d="M24 4l18 6v13c0 11-8 18-18 22C14 41 6 34 6 23V10z"
      fill="#4a8fd0"
      {...o}
    />
  ),
  heart: (
    <path
      d="M24 42S4 30 4 17c0-12 16-13 20-3 4-10 20-9 20 3 0 13-20 25-20 25z"
      fill="#e5533a"
      {...o}
    />
  ),
  bolt: <path d="M27 3L9 27h11l-3 18 21-27H26z" fill="#ffd34d" {...o} />,
  map: (
    <>
      <path
        d="M4 10l13-5 14 5 13-5v33l-13 5-14-5-13 5z"
        fill="#d9ecd2"
        {...o}
      />
      <path d="M17 5v33M31 10v33" {...o} fill="none" />
    </>
  ),
  grid: (
    <>
      <rect x="6" y="6" width="36" height="36" rx="5" fill="#fff" {...o} />
      <path d="M18 6v36M30 6v36M6 18h36M6 30h36" {...o} fill="none" />
    </>
  ),
  flag: (
    <>
      <path d="M11 44V5" {...o} fill="none" strokeWidth="4" />
      <path d="M13 7h28l-7 9 7 9H13z" fill="#e5533a" {...o} />
    </>
  ),
  chat: (
    <>
      <path d="M5 9h38v26H22l-11 9v-9H5z" fill="#fff" {...o} />
      <circle cx="15" cy="22" r="3" />
      <circle cx="24" cy="22" r="3" />
      <circle cx="33" cy="22" r="3" />
    </>
  ),
  pencil: (
    <>
      <path d="M6 42l3-12L31 8l9 9-22 22z" fill="#ffd34d" {...o} />
      <path d="M27 12l9 9M9 30l9 9" {...o} fill="none" />
    </>
  ),
  moon: (
    <path d="M31 4a21 21 0 1 0 13 30A18 18 0 0 1 31 4z" fill="#ffd34d" {...o} />
  ),
  sun: (
    <>
      <circle cx="24" cy="24" r="10" fill="#ffd34d" {...o} />
      {line(
        "M24 3v6M24 39v6M3 24h6M39 24h6M9 9l4 4M35 35l4 4M39 9l-4 4M13 35l-4 4",
        "#e08a12",
        4,
      )}
    </>
  ),
  gift: (
    <>
      <rect x="7" y="19" width="34" height="24" rx="3" fill="#e5533a" {...o} />
      <rect x="4" y="13" width="40" height="9" rx="3" fill="#e5533a" {...o} />
      <path d="M24 13v30" {...o} fill="none" strokeWidth="5" />
      <path d="M24 12c-10-14-18 0 0 1 18-1 10-15 0-1z" fill="#ffd34d" {...o} />
    </>
  ),
  lock: (
    <>
      <path
        d="M14 22v-7a10 10 0 0 1 20 0v7"
        {...o}
        fill="none"
        strokeWidth="5"
      />
      <rect x="9" y="21" width="30" height="23" rx="5" fill="#ffd34d" {...o} />
      <circle cx="24" cy="31" r="3.500" />
    </>
  ),
  trash: (
    <>
      <path d="M11 14h26l-3 29H14z" fill="#cdd6dd" {...o} />
      <path d="M7 13h34M19 13V7h10v6M20 21v15M28 21v15" {...o} fill="none" />
    </>
  ),
} satisfies Record<string, ReactNode>;
export type IcName = keyof typeof ICONS;
export const Ic = ({ n }: { n: IcName }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    {ICONS[n]}
  </svg>
);
const TAB_ART: Record<string, IcName> = {
  dasar: "goal",
  main: "goal",
  tips: "tips",
  poin: "star",
  kartu: "cards",
  aturan: "book",
  bantuan: "tips",
  harian: "clock",
  bonus: "gift",
  tempo: "clock",
};

// ---------- potongan ----------

export type Tint = "sea" | "sun" | "leaf" | "clove";
/** Kotak berwarna dengan judul: satu gagasan satu kotak */
export const Box = ({
  title,
  tint,
  children,
}: {
  title?: string;
  tint?: Tint;
  children: ReactNode;
}) => (
  <section className={`rg-box ${tint ?? ""}`}>
    {title && <h3>{title}</h3>}
    {children}
  </section>
);
/** Tujuan permainan, satu kalimat besar */
export const Goal = ({
  art = <Ic n="trophy" />,
  top,
  big,
  bottom,
}: {
  art?: ReactNode;
  top: ReactNode;
  big: ReactNode;
  bottom?: ReactNode;
}) => (
  <div className="rg-goal">
    {art}
    <div>
      <span>{top}</span>
      <strong>{big}</strong>
      {bottom && <span>{bottom}</span>}
    </div>
  </div>
);
export const More = ({
  title = "Aturan lengkapnya",
  children,
}: {
  title?: string;
  children: ReactNode;
}) => (
  <details className="rg-more">
    <summary>{title}</summary>
    <ul>{children}</ul>
  </details>
);
export type Item = [art: ReactNode, name: ReactNode, about: ReactNode];
const art = (a: ReactNode) =>
  typeof a === "string" && a in ICONS ? <Ic n={a as IcName} /> : a;
export const Steps = ({ items }: { items: Item[] }) => (
  <ol className="rg-steps">
    {items.map(([a, name, about], i) => (
      <li key={i}>
        <i>{art(a)}</i>
        <div>
          <b>
            {i + 1}. {name}
          </b>
          <span>{about}</span>
        </div>
      </li>
    ))}
  </ol>
);
/** Sama seperti Steps tapi tanpa nomor: untuk tips dan daftar istilah */
export const Tips = ({ items }: { items: Item[] }) => (
  <ul className="rg-tips">
    {items.map(([a, name, about], i) => (
      <li key={i}>
        <i>{art(a)}</i>
        <div>
          <b>{name}</b>
          <span>{about}</span>
        </div>
      </li>
    ))}
  </ul>
);
/** Kisi kartu bergambar */
export const Grid = ({
  items,
  wide = false,
}: {
  items: {
    art: ReactNode;
    name: ReactNode;
    about?: ReactNode;
    tag?: ReactNode;
  }[];
  wide?: boolean;
}) => (
  <ul className={`rg-grid${wide ? " wide" : ""}`}>
    {items.map((x, i) => (
      <li key={i}>
        {x.tag !== undefined && <em>{x.tag}</em>}
        <i>{art(x.art)}</i>
        <b>{x.name}</b>
        {x.about && <small>{x.about}</small>}
      </li>
    ))}
  </ul>
);
/** Angka-angka besar berjajar */
export const Facts = ({ items }: { items: [ReactNode, ReactNode][] }) => (
  <div className="rg-facts wide">
    {items.map(([n, label], i) => (
      <span key={i}>
        <b>{n}</b>
        {label}
      </span>
    ))}
  </div>
);

// ---------- peraga ----------

export interface Scene {
  art: ReactNode;
  say: ReactNode;
}
/** Contoh yang berjalan selangkah demi selangkah. `steps[i].tap` adalah tulisan tombol menuju adegan berikutnya */
export function Story({
  steps,
}: {
  steps: (Scene & { tap?: string; sound?: Parameters<typeof play>[0] })[];
}) {
  const [i, setI] = useState(0),
    s = steps[i],
    last = i === steps.length - 1;
  const go = () => {
    const n = last ? 0 : i + 1;
    setI(n);
    play(steps[n].sound ?? "card");
  };
  return (
    <div className="rg-play">
      <div className="rg-scene" key={i}>
        {s.art}
      </div>
      <p className="rg-say" aria-live="polite">
        {s.say}
      </p>
      <div className="rg-row">
        <span className="rg-dots" aria-hidden="true">
          {steps.map((_, k) => (
            <i key={k} className={k === i ? "on" : ""} />
          ))}
        </span>
        <button type="button" className="btn" onClick={go}>
          {last ? "Ulangi" : (s.tap ?? "Lanjut")}
        </button>
      </div>
    </div>
  );
}

/** Beberapa pilihan; yang ditekan memperlihatkan gambarnya sendiri */
export function Pick({
  label,
  items,
  start = 0,
}: {
  label: string;
  items: (Scene & { name: ReactNode })[];
  start?: number;
}) {
  const [k, setK] = useState(start),
    x = items[k];
  return (
    <div className="rg-play">
      <div
        className={`rg-seg${items.length > 4 ? " many" : ""}`}
        role="group"
        aria-label={label}
      >
        {items.map((s, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={i === k}
            onClick={() => {
              setK(i);
              play("card");
            }}
          >
            {s.name}
          </button>
        ))}
      </div>
      <div className="rg-scene" key={k}>
        {x.art}
      </div>
      <p className="rg-say" aria-live="polite">
        {x.say}
      </p>
    </div>
  );
}

export interface Question {
  art?: ReactNode;
  ask: ReactNode;
  options: { name: ReactNode; ok?: boolean; why: ReactNode }[];
}
/** Tebak dulu, baru lihat jawabannya */
export function Quiz({ questions }: { questions: Question[] }) {
  const [at, setAt] = useState(0),
    [got, setGot] = useState<number | null>(null),
    q = questions[at],
    a = got === null ? null : q.options[got];
  return (
    <div className="rg-play">
      {q.art && (
        <div className="rg-scene" key={at}>
          {q.art}
        </div>
      )}
      <p className="rg-ask">{q.ask}</p>
      <div className="rg-answers">
        {q.options.map((x, i) => (
          <button
            type="button"
            key={`${at}-${i}`}
            className={got === i ? (x.ok ? "yes" : "no") : ""}
            aria-pressed={got === i}
            onClick={() => {
              setGot(i);
              play(x.ok ? "coin" : "bad");
            }}
          >
            {x.name}
          </button>
        ))}
      </div>
      <p className="rg-say" aria-live="polite">
        {a ? (
          <>
            <b>{a.ok ? "Betul!" : "Belum."}</b> {a.why}
          </>
        ) : (
          "Coba tebak."
        )}
      </p>
      {questions.length > 1 && (
        <button
          type="button"
          className="btn"
          onClick={() => {
            setAt((at + 1) % questions.length);
            setGot(null);
            play("flip");
          }}
        >
          Soal berikutnya
        </button>
      )}
    </div>
  );
}

/** Geser angkanya, lihat akibatnya */
export function Slide({
  label,
  min,
  max,
  start,
  children,
}: {
  label: (n: number) => ReactNode;
  min: number;
  max: number;
  start: number;
  children: (n: number) => ReactNode;
}) {
  const [n, setN] = useState(start);
  return (
    <div className="rg-play">
      <label className="rg-range">
        <span>{label(n)}</span>
        <input
          type="range"
          min={min}
          max={max}
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
        />
      </label>
      {children(n)}
    </div>
  );
}
