// Halaman quest tutorial (/belajar): daftar bab, dan satu quest yang dimainkan di meja asli dengan kotak petunjuk di atasnya.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { RuleError } from "../../../server/src/game";
import type { RoomView } from "../../../server/src/protocol";
import { Akun } from "../Akun";
import { lessons, passLesson, refresh, useKoleksi } from "../koleksi";
import { oops, setLocal } from "../net";
import { useNewEvents, useTurnSound } from "../parts";
import { useWake } from "../Tiles";
import { kata, pakai } from "../rasa";
import { part } from "../part";
import { Rempah } from "../Rempah";
import { closeQuest, closeQuests, openQuest } from "../sendiri/route";
import { Shouts } from "../Show";
import { CHAPTERS, QUESTS, questOfKey } from ".";
import { CHAPTER_ART } from "./art";
import { Run, YOU, type Quest } from "./run";
import "./quest.css";

const NAMES: Record<string, string> = {
  [YOU]: "Kamu",
  guru: "Guru",
  laras: "Laras",
  bayu: "Bayu",
  sekar: "Sekar",
  lawan1: "Laras",
  teman: "Bayu",
  lawan2: "Sekar",
};

/** Layar game selain Rempah, diunduh saat quest-nya dibuka */
const SCREENS: Record<string, ReturnType<typeof part<any>>> = {
  mahjong: part(() => import("../Mahjong").then((m) => m.Mahjong), "page"),
  satu: part(() => import("../Uno").then((m) => m.Uno), "page"),
  truf: part(() => import("../Truf").then((m) => m.Truf), "page"),
  catur: part(() => import("../Catur").then((m) => m.Catur), "page"),
  juragan: part(() => import("../Juragan").then((m) => m.Juragan), "page"),
};

/** Quest berikutnya sesudah yang ini. Bab Rempah bersambungan; game lain berhenti di babnya sendiri */
function follow(key: string) {
  const at = QUESTS.findIndex((q) => q.key === key),
    after = QUESTS[at + 1];
  return after && (!after.game || after.chapter === QUESTS[at].chapter)
    ? after
    : undefined;
}

export function Belajar({ id }: { id: string | null }) {
  const akun = useKoleksi();
  const [passed, setPassed] = useState<string[] | null>(null);
  const [failed, setFailed] = useState("");
  const [login, setLogin] = useState(false);
  /** Bab yang dibuka; awalnya bab tempat quest berikutnya */
  const [picked, setPicked] = useState("");
  const name = akun?.akun;
  useEffect(() => {
    refresh().catch((e: Error) => setFailed(e.message));
  }, []);
  useEffect(() => {
    if (name)
      lessons().then(
        (x) => setPassed(x.selesai),
        (e: Error) => setFailed(e.message),
      );
    else setPassed(null);
  }, [name]);
  const quest = id ? questOfKey(id) : undefined;
  // Kotaknya baru ada setelah progres termuat
  const wake = useWake(!!passed && !quest);
  useEffect(() => {
    document.title = `${quest?.name ?? "Belajar"} | Meja`;
    return () => {
      document.title = "Meja";
    };
  }, [quest]);
  useEffect(() => {
    scrollTo(0, 0);
  }, [id]);

  if (name && quest)
    return (
      <Play
        key={quest.key}
        quest={quest}
        onPass={() => {
          setPassed((p) => [...new Set([...(p ?? []), quest.key])]);
          passLesson(quest.key).then(
            (x) => setPassed(x.selesai),
            (e: Error) => oops(e.message),
          );
        }}
      />
    );

  const count = passed
    ? QUESTS.filter((q) => passed.includes(q.key)).length
    : 0;
  const first = passed && QUESTS.find((q) => !passed.includes(q.key));
  const chapter =
    CHAPTERS.find((c) => c.id === (picked || first?.chapter.id)) ?? CHAPTERS[0];
  // Tombol besar mengikuti bab yang sedang dipilih
  const next =
    passed &&
    (QUESTS.find((q) => q.chapter === chapter && !passed.includes(q.key)) ??
      first);
  const doneIn = (c: (typeof CHAPTERS)[number]) =>
    c.quests.filter((q) => passed?.includes(`${c.id}-${q.id}`)).length;
  return (
    <main className="belajar">
      <div className="bl-door">
        <header>
          <a
            className="lockup"
            href="https://satuinti.my.id"
            target="_blank"
            rel="noopener"
          >
            <img src="/logo.png" alt="" width="52" height="52" />
            <span>
              SATU <b>INTI</b>
            </span>
          </a>
          <button type="button" className="btn" onClick={closeQuests}>
            ← Menu
          </button>
        </header>
        <h1>Belajar</h1>
        <p className="lead">
          Untuk game yang aturannya banyak. Main di papan asli, dituntun satu
          langkah demi satu langkah.
        </p>
        {failed && (
          <p className="error" role="alert">
            {failed}
          </p>
        )}
        {passed && name && (
          <div className="bl-lanjut">
            <div className="bl-jalan">
              <progress value={count} max={QUESTS.length} />
              <span>
                {count} dari {QUESTS.length} quest
              </span>
            </div>
            {next ? (
              <button
                type="button"
                className="btn primary"
                onClick={() => openQuest(next.key)}
              >
                <small>{count ? "Lanjut" : "Mulai"}</small>
                {next.name}
              </button>
            ) : (
              <p>
                <b>Semua quest tamat. Selamat bermain!</b>
              </p>
            )}
          </div>
        )}
      </div>
      <div className="shelf">
        {!akun ? (
          !failed && <p className="muted">Memuat…</p>
        ) : !name ? (
          <section className="bl-tamu">
            <p>
              Quest tutorial khusus yang sudah masuk, supaya progresmu ingat.
            </p>
            <button
              type="button"
              className="btn primary"
              onClick={() => setLogin(true)}
            >
              Masuk / daftar
            </button>
          </section>
        ) : (
          passed && (
            <>
              <h2>Mau belajar apa?</h2>
              <ul className="gboxes bl-bab" ref={wake}>
                {CHAPTERS.map((c) => {
                  const art = CHAPTER_ART[c.id];
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        className="gbox"
                        style={{ "--b": art.b, "--t": art.t } as CSSProperties}
                        aria-pressed={c === chapter}
                        onClick={() => setPicked(c.id)}
                      >
                        <svg
                          className="gart"
                          viewBox="0 0 200 200"
                          preserveAspectRatio="xMidYMid slice"
                          aria-hidden="true"
                          style={{ background: art.g }}
                        >
                          <art.Draw />
                        </svg>
                        <span>
                          <b>{art.name}</b>
                          <small>
                            {doneIn(c) === c.quests.length
                              ? "Tamat ✓"
                              : `${doneIn(c)}/${c.quests.length} quest`}
                          </small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <section aria-label={chapter.name}>
                <h3>{chapter.name}</h3>
                <p className="muted">{chapter.about}</p>
                <ol>
                  {chapter.quests.map((q, i) => {
                    const key = `${chapter.id}-${q.id}`,
                      done = passed.includes(key);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          className={`${done ? "done" : ""}${next?.key === key ? " next" : ""}`}
                          onClick={() => openQuest(key)}
                        >
                          <i
                            aria-hidden="true"
                            style={{ background: CHAPTER_ART[chapter.id].g }}
                          >
                            {done ? "✓" : i + 1}
                          </i>
                          <b>{q.name}</b>
                          <small>{q.about}</small>
                          {done && <span className="sr">Sudah tamat</span>}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </>
          )
        )}
      </div>
      {login && <Akun onClose={() => setLogin(false)} />}
    </main>
  );
}

/** Tampilan meja seperti yang dikirim server */
function viewOf(run: Run): RoomView {
  const { g, ids } = run;
  return {
    code: "",
    phase: g.winner ? "over" : "playing",
    gameId:
      run.quest.game ?? (g.constructor.name === "Jagat" ? "jagat" : "rempah"),
    mode: run.quest.mode ?? "",
    level: "sedang",
    you: YOU,
    host: null,
    minSeats: ids.length,
    maxSeats: ids.length,
    seats: ids.map((id) => ({
      id,
      name: NAMES[id] ?? id,
      bot: id !== YOU,
      online: true,
      autopilot: false,
      auto: false,
      wins: 0,
      worn: {},
      ...g.seat(id),
    })),
    game: { ...g.view(YOU), remainingMs: 60_000, totalMs: 60_000 },
    kicked: [],
    events: run.events,
    opening: null,
    resuming: false,
    paused: false,
    recap: null,
    again: [],
    prize: null,
    stake: null,
    payout: null,
  };
}

function Play({
  quest,
  onPass,
}: {
  quest: (typeof QUESTS)[number];
  onPass: () => void;
}) {
  const [round, setRound] = useState(0);
  return (
    <Table
      key={round}
      quest={quest}
      onPass={onPass}
      onRetry={() => setRound(round + 1)}
    />
  );
}

function Table({
  quest,
  onPass,
  onRetry,
}: {
  quest: Quest & { key: string };
  onPass: () => void;
  onRetry: () => void;
}) {
  const [run] = useState(() => new Run(quest));
  const [view, setView] = useState(() => viewOf(run));
  const show = () => setView(viewOf(run));
  useEffect(() => {
    setLocal((type, payload) => {
      if (type === "leave") return closeQuest();
      if (type !== "action") return;
      try {
        run.act(payload);
      } catch (e) {
        if (!(e instanceof RuleError)) throw e;
        return oops(e.message);
      }
      show();
    });
    return () => setLocal(null);
  }, []);
  // Giliran bot diberi jeda supaya animasinya sempat terlihat
  useEffect(() => {
    if (!run.waiting || run.done) return;
    const own = run.g.actors.some((id: string) => id !== YOU);
    const t = setTimeout(
      () => {
        try {
          run.bot();
        } catch (e) {
          if (!(e instanceof RuleError)) throw e;
          return oops(e.message);
        }
        show();
      },
      !own && quest.game ? (run.g.pauseMs ?? 1200) : 900 + (run.g.lagMs ?? 0),
    );
    return () => clearTimeout(t);
  }, [view]);
  useNewEvents(view, () => {});
  useTurnSound(view, true);
  const passed = useRef(false);
  useEffect(() => {
    if (run.done && !passed.current) {
      passed.current = true;
      onPass();
    }
  }, [view]);
  if (!quest.game) pakai(run.g.map.size);
  const Screen = quest.game && SCREENS[quest.game];
  return (
    <div className={`q-meja q-${quest.game ?? "rempah"}`}>
      {Screen ? (
        <Screen view={view} game={view.game} />
      ) : (
        <Rempah view={view} game={view.game as never} />
      )}
      <Shouts />
      <Coach
        run={run}
        quest={quest}
        onNext={() => {
          run.next();
          show();
        }}
        onRetry={onRetry}
      />
    </div>
  );
}

/** Menyorot tombol (lewat awalan tulisannya) dan elemen papan yang dimaksud petunjuk. Muncul dan hilang mengikuti giliran, jadi dicek berkala */
function usePoint(label: string | undefined, mark: string | undefined) {
  useEffect(() => {
    if (!label && !mark) return;
    const clear = () => {
      for (const b of document.querySelectorAll(".q-point"))
        b.classList.remove("q-point");
    };
    const paint = () => {
      clear();
      if (label)
        for (const b of document.querySelectorAll("button"))
          if (
            !b.closest(".q-coach, .q-end") &&
            b.textContent?.trim().startsWith(label)
          )
            b.classList.add("q-point");
      if (mark)
        for (const b of document.querySelectorAll(mark))
          b.classList.add("q-point");
    };
    paint();
    const t = setInterval(paint, 300);
    return () => {
      clearInterval(t);
      clear();
    };
  }, [label, mark]);
}

function Coach({
  run,
  quest,
  onNext,
  onRetry,
}: {
  run: Run;
  quest: Quest & { key: string };
  onNext: () => void;
  onRetry: () => void;
}) {
  const [small, setSmall] = useState(false);
  const step = run.step;
  useEffect(() => setSmall(false), [run.at]);
  usePoint(step?.point && kata(step.point), step?.mark);
  const after = follow(quest.key);
  // Kotaknya bisa dipindah kalau menutupi bagian papan yang mau dilihat
  const [low, setLow] = useState(false);
  if (run.done || run.lost)
    return (
      <div className="q-end" role="dialog" aria-label="Hasil quest">
        <div>
          <h2>{run.done ? "Quest selesai!" : "Belum berhasil"}</h2>
          <p>
            {run.done
              ? kata(quest.end)
              : "Permainannya keburu selesai. Coba sekali lagi."}
          </p>
          {run.done &&
            after &&
            after.key.split("-")[0] !== quest.key.split("-")[0] && (
              <p>
                <b>
                  Berikutnya bab baru:{" "}
                  {CHAPTERS.find((c) => c.id === after.key.split("-")[0])?.name}
                </b>
              </p>
            )}
          {run.done && after && (
            <button
              type="button"
              className="btn primary"
              onClick={() => openQuest(after.key)}
            >
              Lanjut: {after.name}
            </button>
          )}
          <button
            type="button"
            className={run.done ? "btn" : "btn primary"}
            onClick={onRetry}
          >
            Ulangi quest ini
          </button>
          <button type="button" className="link" onClick={closeQuest}>
            Daftar quest
          </button>
        </div>
      </div>
    );
  return (
    <aside
      className={`q-coach${small ? " small" : ""}${low ? " low" : ""}`}
      aria-live="polite"
    >
      <header>
        <b>
          {quest.name}
          <small>
            {" "}
            {run.at + 1}/{run.steps.length}
          </small>
        </b>
        <button type="button" className="link" onClick={onRetry}>
          Ulangi
        </button>
        <button type="button" className="link" onClick={() => setLow(!low)}>
          Geser
        </button>
        <button
          type="button"
          className="link"
          aria-expanded={!small}
          onClick={() => setSmall(!small)}
        >
          {small ? "Buka" : "Kecilkan"}
        </button>
      </header>
      {!small && step && (
        <>
          <p>{kata(step.say)}</p>
          {!step.done && (
            <button type="button" className="btn primary" onClick={onNext}>
              Lanjut
            </button>
          )}
        </>
      )}
    </aside>
  );
}
