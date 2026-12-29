import { useCallback, useEffect, useRef, useState } from "react";
import {
  AFK_DAY,
  type AfkHaul,
  type Board,
  type Catch,
  fishOf,
  GACHA_PRICE,
  JUNK,
  kg,
  type Kolam,
  LEVEL_MAX,
  PITY,
  PITY_LEGEND,
  type Pull,
  type Reel,
  reelEnd,
  reelStart,
  reelStep,
  fighting,
  rodOf,
  RODS,
  SPOTS,
  statsOf,
  TEN_PRICE,
  TIER,
  TIERS,
  upgradeCost,
} from "../../../server/src/mancing-data";
import { AkunDoor } from "../Akun";
import { useKoleksi } from "../koleksi";
import { Modal } from "../Modal";
import { closeFishing } from "../sendiri/route";
import { play } from "../sound";
import { SoundButton } from "../Stickers";
import * as api from "./api";
import { FishArt, RodArt, Scene } from "./art";
import { Guide } from "./Guide";
import "./mancing.css";

const TABS = [
  ["kolam", "Mancing"],
  ["joran", "Joran"],
  ["buku", "Buku ikan"],
  ["peringkat", "Peringkat"],
] as const;
type Tab = (typeof TABS)[number][0];

const SPOT_KEY = "meja.mancing.lokasi",
  SEEN_KEY = "meja.mancing.panduan";
const saved = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* mode privat */
  }
};
const wait = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return s < 60 ? `${s} detik` : `${Math.floor(s / 60)} mnt ${s % 60} dtk`;
};
const message = (e: unknown) => (e instanceof Error ? e.message : "Gagal");

export function Mancing() {
  const [kolam, setKolam] = useState<Kolam | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("kolam");
  const [guide, setGuide] = useState(() => !saved(SEEN_KEY));
  /** Selisih jam server dengan jam HP */
  const skew = useRef(0);
  const take = useCallback((k: Kolam) => {
    skew.current = k.now - Date.now();
    setKolam(k);
  }, []);
  const akun = useKoleksi()?.akun;
  const load = useCallback(() => {
    setError("");
    api.look().then(
      (x) => take(x.kolam),
      (e) => setError(message(e)),
    );
  }, [take]);
  useEffect(load, [load, akun]);
  useEffect(() => {
    if (!error || !kolam) return;
    const t = setTimeout(() => setError(""), 3000);
    return () => clearTimeout(t);
  }, [error, kolam]);
  useEffect(
    () => () => {
      document.title = "Meja";
    },
    [],
  );

  return (
    <main className="mancing">
      <header>
        <button type="button" className="mc-back" onClick={closeFishing}>
          <span aria-hidden="true">‹</span> Meja
        </button>
        <h1>Mancing</h1>
        <span className="mc-coins" title="Koin">
          <i aria-hidden="true" />
          {kolam ? kolam.coins.toLocaleString("id-ID") : "…"}
        </span>
        <button
          type="button"
          className="mc-help"
          aria-label="Panduan"
          onClick={() => setGuide(true)}
        >
          ?
        </button>
        <SoundButton />
      </header>
      {!kolam ? (
        <div className="mc-wait">
          <p role="status">{error || "Menyiapkan kail…"}</p>
          {error && (
            <button type="button" className="btn primary" onClick={load}>
              Coba lagi
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Kolamnya tetap terpasang di tab lain, supaya kail yang sedang ditunggu tidak hilang */}
          <Pond
            kolam={kolam}
            take={take}
            fail={setError}
            skew={skew}
            hidden={tab !== "kolam"}
          />
          {tab === "joran" && (
            <Rods kolam={kolam} take={take} fail={setError} />
          )}
          {tab === "buku" && <Book kolam={kolam} />}
          {tab === "peringkat" && <Ranks kolam={kolam} fail={setError} />}
        </>
      )}
      <nav aria-label="Bagian mancing">
        {TABS.map(([id, name]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
          >
            {name}
          </button>
        ))}
      </nav>
      {error && kolam && (
        <div className="toast" role="alert">
          {error}
        </div>
      )}
      {guide && (
        <Guide
          onClose={() => {
            save(SEEN_KEY, "1");
            setGuide(false);
          }}
        />
      )}
    </main>
  );
}

type Phase =
  | { at: "idle"; say?: string }
  | { at: "cast" }
  | { at: "wait"; fight: number; ready: number }
  | { at: "bite"; fight: number }
  | { at: "reel"; fight: number }
  | { at: "land" };

interface Props {
  kolam: Kolam;
  take: (k: Kolam) => void;
  fail: (msg: string) => void;
}

/** Waktu untuk mengetuk "Tarik!" */
const BITE_MS = 2500;

function Pond({
  kolam,
  take,
  fail,
  skew,
  hidden,
}: Props & { skew: { current: number }; hidden: boolean }) {
  const [spot, setSpot] = useState(() => saved(SPOT_KEY) ?? "empang");
  const [phase, setPhase] = useState<Phase>({ at: "idle" });
  const [line, setLine] = useState<Reel>(reelStart);
  const [got, setGot] = useState<Catch | null>(null);
  const [haul, setHaul] = useState<AfkHaul | null>(null);
  const [busy, setBusy] = useState(false);
  const pulling = useRef(false);
  const open = SPOTS.filter((s) => kolam.caught >= s.need);
  const here = open.find((s) => s.id === spot) ?? open[0];
  const afk = kolam.afk;
  const rod = rodOf(kolam.rod)!,
    power = statsOf(rod, kolam.rods[rod.id]).power;

  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!afk) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [afk]);
  const passed = afk ? Math.max(0, now + skew.current - afk.since) : 0,
    waiting = afk ? Math.min(afk.max, Math.floor(passed / afk.every)) : 0,
    full = !!afk && waiting >= afk.max;
  useEffect(() => {
    document.title = afk ? `(${waiting} ikan) Mancing` : "Mancing";
  }, [afk, waiting]);

  const lose = useCallback((say: string) => {
    setPhase({ at: "idle", say });
    play("bad");
    api.reel(false).catch(() => {});
  }, []);

  useEffect(() => {
    if (phase.at === "wait") {
      const t = setTimeout(
        () => {
          setPhase({ at: "bite", fight: phase.fight });
          play("splash");
          navigator.vibrate?.(180);
        },
        Math.max(0, phase.ready - Date.now()),
      );
      return () => clearTimeout(t);
    }
    if (phase.at === "bite") {
      const t = setTimeout(
        () => lose("Kelamaan, ikannya keburu kabur."),
        BITE_MS,
      );
      return () => clearTimeout(t);
    }
    if (phase.at !== "reel") return;
    let s = reelStart(),
      last = performance.now(),
      frame = 0;
    const tick = (at: number) => {
      const dt = Math.min(0.05, Math.max(0, (at - last) / 1000));
      last = at;
      s = reelStep(s, pulling.current, dt, phase.fight, power);
      setLine(s);
      const end = reelEnd(s);
      if (!end) {
        frame = requestAnimationFrame(tick);
        return;
      }
      pulling.current = false;
      if (end !== "dapat")
        return lose(
          end === "putus" ? "Senarnya putus!" : "Yah, ikannya lepas.",
        );
      setPhase({ at: "land" });
      api.reel(true).then(
        (x) => {
          take(x.kolam);
          setGot(x.catch);
          setPhase({ at: "idle" });
          play("win");
        },
        (e) => {
          fail(message(e));
          setPhase({ at: "idle" });
        },
      );
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, power, take, fail, lose]);

  const throwLine = () => {
    setPhase({ at: "cast" });
    play("card");
    api.cast(here.id).then(
      (x) =>
        setPhase({
          at: "wait",
          fight: x.fight,
          ready: Date.now() + x.wait,
        }),
      (e) => {
        fail(message(e));
        setPhase({ at: "idle" });
      },
    );
  };
  const strike = () => {
    if (phase.at !== "bite") return;
    setLine(reelStart());
    pulling.current = true;
    setPhase({ at: "reel", fight: phase.fight });
  };
  const run = <T extends { kolam: Kolam }>(
    job: Promise<T>,
    then?: (x: T) => void,
  ) => {
    setBusy(true);
    job
      .then(
        (x) => {
          take(x.kolam);
          then?.(x);
        },
        (e) => fail(message(e)),
      )
      .finally(() => setBusy(false));
  };

  // Spasi di laptop: sama dengan tombol besarnya
  const keys = useRef({ down: () => {}, up: () => {} });
  keys.current = {
    down: () => {
      if (hidden || got || haul || afk) return;
      if (phase.at === "idle") throwLine();
      else if (phase.at === "bite") strike();
      else if (phase.at === "reel") pulling.current = true;
    },
    up: () => (pulling.current = false),
  };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      if ((e.target as HTMLElement).closest("input, dialog, nav, header"))
        return;
      e.preventDefault();
      keys.current.down();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") keys.current.up();
    };
    const drop = () => keys.current.up();
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    addEventListener("blur", drop);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
      removeEventListener("blur", drop);
    };
  }, []);

  const next = SPOTS.find((s) => kolam.caught < s.need);
  const mood = afk
    ? "afk"
    : phase.at === "wait" || phase.at === "cast"
      ? "wait"
      : phase.at === "bite"
        ? "bite"
        : phase.at === "reel" || phase.at === "land"
          ? "reel"
          : "idle";
  const wild = phase.at === "reel" && fighting(line.t, phase.fight);
  return (
    <section className="mc-pond" hidden={hidden}>
      <div className="mc-spots" role="group" aria-label="Lokasi">
        {SPOTS.map((s) => {
          const locked = kolam.caught < s.need;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === here.id}
              disabled={!!afk || phase.at !== "idle"}
              className={locked ? "locked" : ""}
              onClick={() => {
                if (locked)
                  return fail(
                    `${s.name} terbuka setelah ${s.need - kolam.caught} ikan lagi`,
                  );
                setSpot(s.id);
                save(SPOT_KEY, s.id);
              }}
            >
              {locked && <span aria-label="terkunci">🔒 </span>}
              {s.name}
            </button>
          );
        })}
      </div>
      <div className="mc-view">
        <Scene spot={afk?.spot ?? here.id} rod={rod.color} mood={mood} />
        <p className="mc-tag">
          {rod.name}
          {kolam.rods[rod.id] > 1 && ` +${kolam.rods[rod.id] - 1}`}
          {next && (
            <small>
              {next.name}: {kolam.caught}/{next.need} ikan
            </small>
          )}
        </p>
        {phase.at === "reel" && (
          <div className={wild ? "mc-bars wild" : "mc-bars"}>
            <b>{wild ? "Ikan berontak, lepas!" : "Tahan untuk menarik"}</b>
            <label>
              Jarak
              <span className="near">
                <i style={{ width: `${line.near * 100}%` }} />
              </span>
            </label>
            <label>
              Senar
              <span className="strain">
                <i style={{ width: `${line.strain * 100}%` }} />
              </span>
            </label>
          </div>
        )}
      </div>
      <div className="mc-controls">
        {afk ? (
          <>
            <p role="status">
              <b>
                {waiting} ikan{full && " (penuh)"}
              </b>{" "}
              sudah nyangkut
              <small>
                {full
                  ? "Ember penuh, tidak ada yang nyangkut lagi."
                  : `Ikan berikutnya ${wait(afk.every - (passed % afk.every))} lagi. Ember muat ${afk.max} ikan.`}
              </small>
            </p>
            <button
              type="button"
              className="mc-big"
              disabled={busy}
              onClick={() => run(api.stopAfk(), (x) => setHaul(x.haul))}
            >
              Angkat kail
            </button>
          </>
        ) : (
          <>
            <p role="status">
              {phase.at === "idle"
                ? (phase.say ?? `Mancing di ${here.name}.`)
                : phase.at === "bite"
                  ? "Disambar! Ketuk sekarang!"
                  : phase.at === "reel"
                    ? "Jangan sampai senarnya penuh."
                    : phase.at === "land"
                      ? "Mengangkat…"
                      : "Menunggu gigitan…"}
            </p>
            <button
              type="button"
              className={`mc-big mc-${phase.at}`}
              disabled={
                phase.at === "cast" ||
                phase.at === "wait" ||
                phase.at === "land"
              }
              onPointerDown={(e) => {
                if (phase.at !== "bite" && phase.at !== "reel") return;
                e.currentTarget.setPointerCapture(e.pointerId);
                if (phase.at === "bite") strike();
                else pulling.current = true;
              }}
              onPointerUp={() => (pulling.current = false)}
              onPointerCancel={() => (pulling.current = false)}
              onContextMenu={(e) => e.preventDefault()}
              onClick={() => {
                if (phase.at === "idle") throwLine();
              }}
            >
              {phase.at === "idle"
                ? "Lempar kail"
                : phase.at === "bite"
                  ? "Tarik!"
                  : phase.at === "reel"
                    ? "Tahan"
                    : "Sabar…"}
            </button>
            <button
              type="button"
              className="mc-afk"
              disabled={busy || phase.at !== "idle" || !kolam.afkLeft}
              onClick={() => run(api.startAfk(here.id))}
            >
              Mancing AFK{" "}
              <small>
                {kolam.afkLeft
                  ? `jatah hari ini ${kolam.afkLeft} dari ${AFK_DAY} ikan`
                  : "jatah hari ini habis, besok lagi"}
              </small>
            </button>
          </>
        )}
      </div>
      {got && <Caught got={got} onClose={() => setGot(null)} />}
      {haul && <Haul haul={haul} onClose={() => setHaul(null)} />}
    </section>
  );
}

function Caught({ got, onClose }: { got: Catch; onClose: () => void }) {
  const fish = fishOf(got.fish)!,
    junk = fish.shape === "sampah";
  return (
    <Modal label="Tangkapan" className="ask mc-got" onClose={onClose}>
      <span
        className="mc-tier"
        style={{ background: junk ? "#7d8799" : TIER[fish.tier].color }}
      >
        {junk ? "Sampah" : TIER[fish.tier].name}
      </span>
      <FishArt fish={fish} />
      <h2>{fish.name}</h2>
      <p className="mc-weight">{kg(got.gram)}</p>
      <p>
        +{got.coins} koin
        {got.fresh && " · Baru di buku ikan!"}
        {got.record && " · Rekor beratmu!"}
      </p>
      <button className="btn primary" autoFocus onClick={onClose}>
        Lanjut
      </button>
    </Modal>
  );
}

function Haul({ haul, onClose }: { haul: AfkHaul; onClose: () => void }) {
  return (
    <Modal label="Hasil AFK" className="ask mc-haul" onClose={onClose}>
      <h2>{haul.n ? `${haul.n} tangkapan` : "Belum ada yang nyangkut"}</h2>
      <p>
        {haul.n
          ? `+${haul.coins.toLocaleString("id-ID")} koin`
          : "Tunggu agak lama sebelum diangkat."}
      </p>
      <ul>
        {haul.fish.map((x) => {
          const fish = fishOf(x.fish)!;
          return (
            <li key={x.fish}>
              <FishArt fish={fish} />
              <span>
                <b>
                  {fish.name} ×{x.n}
                </b>
                <small>
                  paling berat {kg(x.top)}
                  {x.fresh && " · baru!"}
                </small>
              </span>
              <i style={{ background: TIER[fish.tier].color }} />
            </li>
          );
        })}
      </ul>
      <button className="btn primary" autoFocus onClick={onClose}>
        Oke
      </button>
    </Modal>
  );
}

const percent = (x: number) => `+${Math.round(x * 100)}%`;

function Rods({ kolam, take, fail }: Props) {
  const [pull, setPull] = useState<Pull[] | null>(null);
  const [busy, setBusy] = useState(false);
  const run = (job: Promise<{ kolam: Kolam; pulls?: Pull[] }>) => {
    setBusy(true);
    job
      .then(
        (x) => {
          take(x.kolam);
          if (x.pulls) {
            setPull(x.pulls);
            const best = Math.max(
              ...x.pulls.map((p) => TIERS.indexOf(rodOf(p.rod)!.tier)),
            );
            play(best >= 2 ? "win" : "coin");
          }
        },
        (e) => fail(message(e)),
      )
      .finally(() => setBusy(false));
  };
  // Satu tarikan ditampilkan besar, sepuluh jadi daftar
  const one = pull?.length === 1 ? pull[0] : null,
    won = one && rodOf(one.rod)!;
  return (
    <section className="mc-list">
      <div className="mc-gacha">
        <div>
          <b>Gacha joran</b>
          <small>
            Pasti epik dalam {PITY - kolam.pity}, pasti legenda dalam{" "}
            {PITY_LEGEND - kolam.legendPity} tarikan
          </small>
          <small>
            {TIERS.map(
              (t) => `${TIER[t].name} ${TIER[t].rod.toLocaleString("id-ID")}%`,
            ).join(" · ")}
          </small>
        </div>
        <div className="mc-pulls">
          <button
            type="button"
            className="btn"
            disabled={busy || kolam.coins < GACHA_PRICE}
            onClick={() => run(api.gacha(false))}
          >
            Tarik {GACHA_PRICE} koin
          </button>
          <button
            type="button"
            className="btn"
            disabled={busy || kolam.coins < TEN_PRICE}
            onClick={() => run(api.gacha(true))}
          >
            Tarik 10× {TEN_PRICE.toLocaleString("id-ID")}
          </button>
        </div>
      </div>
      <p className="mc-shards">
        <b>{kolam.shards.toLocaleString("id-ID")} serpihan</b> dari joran
        kembar, untuk menaikkan joran pilihanmu.
      </p>
      <ul className="mc-rods">
        {RODS.map((r) => {
          const level = kolam.rods[r.id] ?? 0,
            s = statsOf(r, level || 1),
            used = kolam.rod === r.id;
          return (
            <li key={r.id} className={level ? "" : "missing"}>
              <RodArt color={level ? r.color : "#5b6475"} />
              <div>
                <b>
                  {r.name}
                  {level > 0 && (
                    <em>
                      Tk {level}/{LEVEL_MAX}
                    </em>
                  )}
                </b>
                <small style={{ color: TIER[r.tier].color }}>
                  {TIER[r.tier].name}
                </small>
                <small>
                  Hoki {percent(s.luck)} · Senar {percent(s.power)} · Cepat{" "}
                  {percent(s.speed)}
                </small>
              </div>
              {level > 0 && (
                <div className="mc-acts">
                  <button
                    type="button"
                    className={used ? "btn primary" : "btn"}
                    disabled={busy || used}
                    onClick={() => run(api.wear(r.id))}
                  >
                    {used ? "Dipakai" : "Pakai"}
                  </button>
                  {level < LEVEL_MAX && (
                    <button
                      type="button"
                      className="btn"
                      disabled={busy || kolam.shards < upgradeCost(r, level)}
                      onClick={() => run(api.upgrade(r.id))}
                    >
                      Naik <small>{upgradeCost(r, level)} serpihan</small>
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {one && won && (
        <Modal
          label="Hasil gacha"
          className="ask mc-got"
          onClose={() => setPull(null)}
        >
          <span
            className="mc-tier"
            style={{ background: TIER[won.tier].color }}
          >
            {TIER[won.tier].name}
          </span>
          <RodArt color={won.color} />
          <h2>{won.name}</h2>
          <p>
            {one.shards
              ? `Sudah punya, jadi ${one.shards} serpihan.`
              : "Joran baru!"}
          </p>
          <div className="choices">
            <button className="btn" onClick={() => setPull(null)}>
              Tutup
            </button>
            <button
              className="btn primary"
              autoFocus
              onClick={() => {
                setPull(null);
                if (kolam.rod !== won.id) run(api.wear(won.id));
              }}
            >
              Pakai
            </button>
          </div>
        </Modal>
      )}
      {pull && !one && (
        <Modal
          label="Hasil gacha"
          className="ask mc-haul"
          onClose={() => setPull(null)}
        >
          <h2>10 tarikan</h2>
          <ul>
            {pull.map((p, i) => {
              const r = rodOf(p.rod)!;
              return (
                <li key={i}>
                  <RodArt color={r.color} />
                  <span>
                    <b>{r.name}</b>
                    <small>
                      {TIER[r.tier].name} ·{" "}
                      {p.shards ? `+${p.shards} serpihan` : "baru!"}
                    </small>
                  </span>
                  <i style={{ background: TIER[r.tier].color }} />
                </li>
              );
            })}
          </ul>
          <button
            className="btn primary"
            autoFocus
            onClick={() => setPull(null)}
          >
            Oke
          </button>
        </Modal>
      )}
    </section>
  );
}

function Book({ kolam }: { kolam: Kolam }) {
  const places = [
    ...SPOTS.map((s) => ({ name: s.name, fish: s.fish })),
    { name: "Bukan ikan", fish: JUNK },
  ];
  return (
    <section className="mc-list">
      {places.map((p) => (
        <div key={p.name}>
          <h2>
            {p.name}{" "}
            <small>
              {p.fish.filter((x) => kolam.book[x.id]).length}/{p.fish.length}
            </small>
          </h2>
          <ul className="mc-book">
            {p.fish.map((x) => {
              const got = kolam.book[x.id];
              return (
                <li key={x.id} style={{ borderColor: TIER[x.tier].color }}>
                  <FishArt fish={x} hidden={!got} />
                  <b>{got ? x.name : "???"}</b>
                  <small>
                    {got ? `×${got[0]} · ${kg(got[1])}` : TIER[x.tier].name}
                  </small>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Ranks({ kolam, fail }: { kolam: Kolam; fail: (msg: string) => void }) {
  const [week, setWeek] = useState(true);
  const [board, setBoard] = useState<Board | null>(null);
  useEffect(() => {
    let on = true;
    setBoard(null);
    api.ranks(week).then(
      (x) => on && setBoard(x.board),
      (e) => on && fail(message(e)),
    );
    return () => {
      on = false;
    };
  }, [week, kolam.akun, fail]);
  const list = (title: string, rows: Board["heavy"], heavy: boolean) => (
    <div>
      <h2>{title}</h2>
      {!board ? (
        <p className="muted">Memuat…</p>
      ) : !rows.length ? (
        <p className="muted">Belum ada. Jadi yang pertama!</p>
      ) : (
        <ol className="mc-rank">
          {rows.map((x, i) => (
            <li key={x.nama} className={x.nama === kolam.akun ? "mc-me" : ""}>
              <i>{i + 1}</i>
              <span>
                {x.nama}
                {x.fish && <small>{fishOf(x.fish)?.name}</small>}
              </span>
              <b>{heavy ? kg(x.value) : `${x.value} ikan`}</b>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
  return (
    <section className="mc-list">
      <div className="mc-spots" role="group" aria-label="Rentang waktu">
        <button type="button" aria-pressed={week} onClick={() => setWeek(true)}>
          Minggu ini
        </button>
        <button
          type="button"
          aria-pressed={!week}
          onClick={() => setWeek(false)}
        >
          Selamanya
        </button>
      </div>
      {!kolam.akun && (
        <div className="mc-guest">
          Namamu belum tampil karena kamu masih tamu. <AkunDoor />
        </div>
      )}
      {list("Ikan terberat", board?.heavy ?? [], true)}
      {list("Ikan terbanyak", board?.count ?? [], false)}
    </section>
  );
}
