// Halaman koleksi: buka peti, lihat dan pakai item, tukar serpihan, dan pindah browser.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LEVEL_NAME, levelsOf } from "../../server/src/bots";
import type { GameId } from "../../server/src/protocol";
import {
  BOT_RATE,
  lengthsOf,
  pointsFor,
  CASE_PRICE,
  DAY_CAP,
  EPIC_BY,
  ITEMS,
  itemOf,
  LEGENDARY_BY,
  SLOTS,
  TIER,
  TIERS,
  type Item,
  type Koleksi as Data,
  type Prize,
  type Slot,
} from "../../server/src/kosmetik-data";
import { AkunNudge } from "./Akun";
import {
  FORGE,
  forge,
  points,
  reveal,
  shatter,
  stop,
  tick,
  unlock,
  worn,
} from "./casesound";
import {
  connect,
  craft,
  openCase,
  refresh,
  secret,
  useKoleksi,
  wear,
} from "./koleksi";
import { ART, uri } from "./kosmetikart";
import { GAMES } from "./games";
import { Modal } from "./Modal";
import { calm } from "./parts";
import "./koleksi.css";

const src = Object.fromEntries(
  Object.entries(ART).map(([id, x]) => [id, uri(x)]),
);
const Pic = ({ id }: { id: string }) => (
  <img src={src[id]} alt="" draggable={false} />
);
const num = (n: number) => n.toLocaleString("id-ID");
const pct = (n: number) =>
  `${String(+(n * 100).toFixed(1)).replace(".", ",")}%`;
export const Poin = ({ n }: { n: number }) => (
  <span className="ks-poin">
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle
        cx="10"
        cy="10"
        r="9"
        fill="#f2b01e"
        stroke="#7a5600"
        strokeWidth="1.600"
      />
      <path
        d="M10 4.500l1.600 3.600 3.900.4-2.900 2.600.8 3.900-3.400-2-3.400 2 .8-3.900L4.500 8.500l3.900-.4z"
        fill="#7a5600"
      />
    </svg>
    {num(n)}
    <i className="sr">poin</i>
  </span>
);
const Dust = ({ n }: { n: number }) => (
  <span className="ks-poin">
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 1l5 7-5 11L5 8z" fill="#8f6bff" />
      <path d="M10 1l5 7h-5zM5 8h5v11z" fill="#c4b0ff" />
    </svg>
    {num(n)}
    <i className="sr">serpihan</i>
  </span>
);
const Case = () => (
  <svg className="ks-case" viewBox="0 0 160 120" aria-hidden="true">
    <ellipse cx="80" cy="110" rx="66" ry="8" fill="#000" opacity=".25" />
    <path d="M14 52h132v48a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z" fill="#2b5c9e" />
    <path d="M14 52h132v9H14z" fill="#1b3f70" />
    <g className="ks-lid">
      <path
        d="M22 18h116a10 10 0 0 1 10 10v26H12V28a10 10 0 0 1 10-10z"
        fill="#3d7ac8"
      />
      <path d="M22 18h116a10 10 0 0 1 9 6H13a10 10 0 0 1 9-6z" fill="#6ea4e6" />
    </g>
    <g fill="#f2b01e">
      <path d="M32 18h13v90H32zM115 18h13v90h-13z" />
      <path d="M12 28a10 10 0 0 1 10-10h7L12 36zM148 28a10 10 0 0 0-10-10h-7l17 18zM14 90v10a8 8 0 0 0 8 8h10zM146 90v10a8 8 0 0 1-8 8h-10z" />
    </g>
    <rect
      x="64"
      y="40"
      width="32"
      height="32"
      rx="7"
      fill="#f2b01e"
      stroke="#7a5600"
      strokeWidth="2.500"
    />
    <path
      d="M80 47l2.800 6 6.500.7-4.900 4.300 1.400 6.500-5.800-3.300-5.800 3.300 1.400-6.500-4.900-4.300 6.500-.7z"
      fill="#7a5600"
    />
  </svg>
);

/** Poin kalau menang satu lawan satu, dari mode terpendek sampai terpanjang */
const span = (id: GameId, people: number, level: keyof typeof BOT_RATE) =>
  [...new Set([lengthsOf(id)[0], lengthsOf(id).at(-1)!])]
    .map((m) =>
      pointsFor(m, Infinity, people, 1, { n: people < 2 ? 1 : 0, level }),
    )
    .join("–");

/** Banyaknya kotak di pita, dan kotak yang berhenti di tengah */
const REEL = 42,
  STOP = 36,
  SPIN_MS = 6200;
/** Pengisi pita: diacak dengan peluang dasar, tidak dibuat lebih menggoda dari aslinya */
function filler(): Item {
  let r = Math.random();
  const tier = TIERS.find((t) => (r -= TIER[t].odds) < 0) ?? "common",
    pool = ITEMS.filter((x) => x.tier === tier);
  return pool[Math.floor(Math.random() * pool.length)];
}

function Opening({
  got,
  onDone,
}: {
  got: { item: Item; dust: number };
  onDone: (again: boolean) => void;
}) {
  const strip = useRef<HTMLDivElement>(null),
    run = useRef<Animation | null>(null);
  const [open, setOpen] = useState(calm);
  const reel = useMemo(
    () =>
      Array.from({ length: REEL }, (_, i) =>
        i === STOP ? got.item : filler(),
      ),
    [got],
  );
  const k = useKoleksi();
  useEffect(() => {
    const el = strip.current;
    if (!el || open) return;
    const cell = el.children[STOP] as HTMLElement,
      box = el.parentElement!.clientWidth;
    // Berhenti di titik acak di dalam kotaknya, tidak selalu pas di tengah
    const to =
      cell.offsetLeft +
      cell.offsetWidth * (0.2 + Math.random() * 0.6) -
      box / 2;
    const a = el.animate(
      [{ transform: "translateX(0)" }, { transform: `translateX(${-to}px)` }],
      {
        duration: SPIN_MS,
        easing: "cubic-bezier(.08,.72,.1,1)",
        fill: "forwards",
      },
    );
    run.current = a;
    unlock();
    let raf = 0,
      seen = 0,
      last = performance.now();
    const step = el.children[1]
      ? (el.children[1] as HTMLElement).offsetLeft -
        (el.children[0] as HTMLElement).offsetLeft
      : 1;
    const watch = () => {
      const at = Math.floor(
        (box / 2 - new DOMMatrix(getComputedStyle(el).transform).m41) / step,
      );
      const now = performance.now();
      if (at !== seen && now - last > 40) {
        tick(now - last);
        seen = at;
        last = now;
      }
      raf = requestAnimationFrame(watch);
    };
    raf = requestAnimationFrame(watch);
    let wait: ReturnType<typeof setTimeout>;
    a.finished.then(
      () => {
        cancelAnimationFrame(raf);
        stop();
        wait = setTimeout(() => setOpen(true), 500);
      },
      () => {},
    );
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(wait);
      a.cancel();
    };
  }, [reel]);
  useEffect(() => {
    if (open) {
      reveal(got.item.tier);
      if (got.dust)
        shatter(
          got.item.tier === "legendary"
            ? 2.6
            : got.item.tier === "epic"
              ? 1.2
              : 0.5,
        );
    }
  }, [open]);
  const { item, dust } = got;
  return (
    <Modal
      label="Buka peti"
      className="ks-open"
      onClose={() => (open ? onDone(false) : run.current?.finish())}
    >
      {!open ? (
        <>
          <h2>Membuka peti…</h2>
          <div className="ks-reel">
            <div ref={strip}>
              {reel.map((x, i) => (
                <span key={i} className={`ks-cell t-${x.tier}`}>
                  <Pic id={x.id} />
                  <b>{x.name}</b>
                </span>
              ))}
            </div>
          </div>
          <button className="link" onClick={() => run.current?.finish()}>
            Lewati animasi
          </button>
        </>
      ) : (
        <div className={`ks-got t-${item.tier}`} role="status">
          <p className="ks-tier">{TIER[item.tier].name}</p>
          <div className="ks-shine">
            <Pic id={item.id} />
          </div>
          <h2>{item.name}</h2>
          <p className="muted">{SLOTS[item.slot]}</p>
          {dust > 0 && (
            <p>
              Sudah punya, jadi berubah menjadi <b>{dust} serpihan</b>.
            </p>
          )}
          <div className="choices">
            {!dust && k?.worn[item.slot] !== item.id && (
              <button
                className="btn"
                onClick={() => {
                  void wear(item.slot, item.id).then(
                    () => {
                      worn(item.slot, true);
                      onDone(false);
                    },
                    () => onDone(false),
                  );
                }}
              >
                Pakai
              </button>
            )}
            <button className="btn" onClick={() => onDone(false)}>
              Tutup
            </button>
            <button
              className="btn primary"
              disabled={!k || k.points < CASE_PRICE}
              onClick={() => onDone(true)}
            >
              Buka lagi
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Detail({
  item,
  k,
  busy,
  run,
  onClose,
}: {
  item: Item;
  k: Data;
  busy: boolean;
  run: (f: () => Promise<unknown>) => void;
  onClose: () => void;
}) {
  const have = k.items.includes(item.id),
    on = k.worn[item.slot] === item.id,
    { cost, name } = TIER[item.tier];
  return (
    <Modal label={item.name} className="ks-open" onClose={onClose}>
      <div className={`ks-got t-${item.tier}`}>
        <p className="ks-tier">{name}</p>
        <div className="ks-shine">
          <Pic id={item.id} />
        </div>
        <h2>{item.name}</h2>
        <p className="muted">{SLOTS[item.slot]}</p>
        {!have && (
          <p>
            {k.dust >= cost
              ? `Tukar dengan ${num(cost)} serpihan, atau tunggu keluar dari peti.`
              : `Harganya ${num(cost)} serpihan, kurang ${num(cost - k.dust)} lagi. Bisa juga keluar dari peti.`}
          </p>
        )}
        <div className="choices">
          <button className="btn" onClick={onClose}>
            Tutup
          </button>
          {have ? (
            <button
              className="btn primary"
              disabled={busy}
              onClick={() =>
                run(() =>
                  wear(item.slot, on ? null : item.id).then(() => {
                    worn(item.slot, !on);
                    onClose();
                  }),
                )
              }
            >
              {on ? "Lepas" : "Pakai"}
            </button>
          ) : (
            <button
              className="btn primary"
              disabled={busy || k.dust < cost}
              onClick={() =>
                run(() =>
                  craft(item.id).then(() => {
                    forge();
                    setTimeout(() => reveal(item.tier), FORGE * 1000);
                  }),
                )
              }
            >
              Tukar
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Pindah({
  busy,
  run,
}: {
  busy: boolean;
  run: (f: () => Promise<unknown>) => void;
}) {
  const [mine, setMine] = useState(""),
    [code, setCode] = useState("");
  return (
    <details className="ks-more">
      <summary>Pakai koleksi ini di HP lain</summary>
      <p>
        Simpan kode rahasia ini, lalu masukkan di HP lain atau setelah data
        browser terhapus. Siapa pun yang tahu kodenya bisa memakai koleksimu.
      </p>
      {mine ? (
        <p className="ks-kode">{mine.match(/.{4}/g)!.join("-")}</p>
      ) : (
        <button
          className="btn"
          disabled={busy}
          onClick={() => run(() => secret().then(setMine))}
        >
          Lihat kodeku
        </button>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => connect(code).then(() => setCode("")));
        }}
      >
        <label htmlFor="ks-kode">
          Punya kode dari HP lain? Isi koleksinya digabung ke sini.
        </label>
        <div>
          <input
            id="ks-kode"
            value={code}
            maxLength={16}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="XXXX-XXXX-XXXX"
            onChange={(e) => setCode(e.target.value.toUpperCase())}
          />
          <button
            className="btn"
            disabled={busy || code.replace(/\W/g, "").length !== 12}
          >
            Sambungkan
          </button>
        </div>
      </form>
    </details>
  );
}

/** Isi tombol "?": poin, peluang, dan pindah HP. Sengaja tidak di halaman utama */
function Info({
  k,
  busy,
  run,
  error,
  onClose,
}: {
  k: Data;
  busy: boolean;
  run: (f: () => Promise<unknown>) => void;
  error: string;
  onClose: () => void;
}) {
  return (
    <Modal label="Info peti dan poin" className="ks-info" onClose={onClose}>
      <h2>Info</h2>
      <ul>
        <li>
          Poin dari ronde yang selesai. Hari ini <b>{num(k.today)}</b> dari{" "}
          {num(DAY_CAP)}.
        </li>
        <li>Menang ×1,5. Lawan orang lebih besar daripada bot.</li>
        <li>
          Pasti Epic ke atas dalam <b>{EPIC_BY - k.pity.epic}</b> peti,
          Legendary dalam <b>{LEGENDARY_BY - k.pity.legendary}</b>.
        </li>
        <li>Item dobel jadi serpihan, untuk ditukar item pilihanmu.</li>
      </ul>
      <ul className="ks-odds">
        {TIERS.map((t) => (
          <li key={t} className={`t-${t}`}>
            <b>{TIER[t].name}</b>
            <span>{pct(TIER[t].odds)}</span>
          </li>
        ))}
      </ul>
      <details className="ks-more">
        <summary>Poin per game</summary>
        <p>
          Bot {LEVEL_NAME.mudah} {pct(BOT_RATE.mudah)}, {LEVEL_NAME.sedang}{" "}
          {pct(BOT_RATE.sedang)}, {LEVEL_NAME.sulit} {pct(BOT_RATE.sulit)} dari
          poin lawan orang.
        </p>
        <table className="ks-tabel">
          <caption>Menang satu lawan satu, bot Sedang</caption>
          <thead>
            <tr>
              <th>Game</th>
              <th>Bot</th>
              <th>Orang</th>
            </tr>
          </thead>
          <tbody>
            {GAMES.map((g) => {
              const l = levelsOf(g.id).length
                ? ("sedang" as const)
                : ("sama" as const);
              return (
                <tr key={g.id}>
                  <th>{g.name}</th>
                  <td>{span(g.id, 1, l)}</td>
                  <td>{span(g.id, 2, l)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </details>
      {!k.akun && <Pindah busy={busy} run={run} />}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn primary" autoFocus onClick={onClose}>
        Oke
      </button>
    </Modal>
  );
}

export function Koleksi({ onClose }: { onClose: () => void }) {
  const k = useKoleksi();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [got, setGot] = useState<{
    item: Item;
    dust: number;
    n: number;
  } | null>(null);
  const [look, setLook] = useState<Item | null>(null);
  const [slot, setSlot] = useState<Slot>(() => Object.keys(SLOTS)[0] as Slot),
    [info, setInfo] = useState(false);
  const run = (f: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    f()
      .catch((e: Error) => {
        setLook(null);
        setError(e.message);
      })
      .finally(() => setBusy(false));
  };
  useEffect(() => run(refresh), []);
  const spin = () =>
    run(async () => {
      const x = await openCase();
      setGot((old) => ({
        item: itemOf(x.item)!,
        dust: x.dust,
        n: (old?.n ?? 0) + 1,
      }));
    });
  const short = k ? CASE_PRICE - k.points : 0;
  return (
    <Modal label="Koleksi" className="ks" onClose={onClose}>
      <header>
        <h2>Koleksi</h2>
        {k && (
          <span>
            <Poin n={k.points} />
            <Dust n={k.dust} />
          </span>
        )}
        {k && (
          <button
            className="btn ks-tanya"
            aria-label="Cara dapat poin dan peluang peti"
            onClick={() => setInfo(true)}
          >
            ?
          </button>
        )}
        <button className="btn" onClick={onClose}>
          Tutup
        </button>
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!k ? (
        !error && <p className="muted">Membuka koleksimu…</p>
      ) : (
        <>
          <section className="ks-hero">
            <Case />
            <button
              className="btn primary"
              disabled={busy || short > 0}
              onClick={spin}
            >
              {short > 0
                ? `Kurang ${num(short)} poin`
                : `Buka peti · ${CASE_PRICE}`}
            </button>
            <ul className="ks-peluang" aria-label="Peluang tiap peti">
              {TIERS.map((t) => (
                <li key={t} className={`t-${t}`} title={TIER[t].name}>
                  <i className="sr">{TIER[t].name}</i> {pct(TIER[t].odds)}
                </li>
              ))}
            </ul>
          </section>
          <div className="ks-jenis" role="group" aria-label="Jenis item">
            {(Object.keys(SLOTS) as Slot[]).map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={x === slot}
                onClick={() => setSlot(x)}
              >
                {SLOTS[x]}{" "}
                <small>
                  {
                    ITEMS.filter((y) => y.slot === x && k.items.includes(y.id))
                      .length
                  }
                  /{ITEMS.filter((y) => y.slot === x).length}
                </small>
              </button>
            ))}
          </div>
          <div className="ks-grid">
            {ITEMS.filter((x) => x.slot === slot).map((x) => {
              const have = k.items.includes(x.id),
                on = k.worn[slot] === x.id;
              return (
                <button
                  key={x.id}
                  className={`ks-cell t-${x.tier}${have ? "" : " none"}${on ? " on" : ""}`}
                  onClick={() => setLook(x)}
                  aria-label={`${x.name}, ${TIER[x.tier].name}${on ? ", dipakai" : have ? "" : ", belum punya"}`}
                >
                  <Pic id={x.id} />
                  <b>{x.name}</b>
                  {on && <em>Dipakai</em>}
                </button>
              );
            })}
          </div>
          {!k.akun && <AkunNudge />}
          {info && (
            <Info
              k={k}
              busy={busy}
              run={run}
              error={error}
              onClose={() => setInfo(false)}
            />
          )}
          {look && (
            <Detail
              item={look}
              k={k}
              busy={busy}
              run={run}
              onClose={() => setLook(null)}
            />
          )}
          {got && (
            <Opening
              key={got.n}
              got={got}
              onDone={(again) => (again ? spin() : setGot(null))}
            />
          )}
        </>
      )}
    </Modal>
  );
}

/** Tombol di halaman depan. Baru muncul kalau server memang menyimpan koleksi */
export function KoleksiDoor() {
  const k = useKoleksi();
  useEffect(() => {
    refresh().catch(() => {
      /* tanpa internet, atau koleksinya belum dinyalakan */
    });
  }, []);
  if (!k) return null;
  const cases = Math.floor(k.points / CASE_PRICE);
  return (
    <KoleksiButton>
      <span
        className="peti"
        title={
          cases ? `Buka ${cases} peti` : `${CASE_PRICE - k.points} poin lagi`
        }
      >
        <span className="peti-ikon">
          <Case />
          {cases > 0 && (
            <i>
              {cases}
              <span className="sr"> peti siap dibuka</span>
            </i>
          )}
        </span>
        <b>Koleksi</b>
      </span>
    </KoleksiButton>
  );
}

/** Tombol pembuka koleksi */
export function KoleksiButton({
  children = "Koleksi",
  className = "btn",
}: {
  children?: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open && <Koleksi onClose={() => setOpen(false)} />}
    </>
  );
}

/** Poin yang didapat dari ronde ini, untuk halaman hasil */
export function PrizeCard({ prize }: { prize: Prize }) {
  useEffect(() => {
    if (prize.n > 0) points(prize.n);
  }, []);
  return (
    <section className="fin-card ks-prize" aria-label="Poin koleksi">
      {prize.n > 0 ? (
        <h2>
          +<Poin n={prize.n} />
        </h2>
      ) : (
        <h2>Belum dapat poin</h2>
      )}
      <p>
        {prize.why ??
          `${prize.first ? "Termasuk bonus ronde pertama hari ini. " : ""}${prize.alone ? "Main bareng orang dapat lebih banyak. " : ""}Poinmu sekarang ${num(prize.total)}${prize.total >= CASE_PRICE ? ", cukup untuk buka peti." : "."}`}
      </p>
      <KoleksiButton>
        {prize.total >= CASE_PRICE ? "Buka peti" : "Lihat koleksi"}
      </KoleksiButton>
    </section>
  );
}
