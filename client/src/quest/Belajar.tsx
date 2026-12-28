// Halaman quest tutorial (/belajar): daftar bab, dan satu quest yang dimainkan di meja asli dengan kotak petunjuk di atasnya.
import { useEffect, useRef, useState } from "react";
import { RuleError } from "../../../server/src/game";
import type { RoomView } from "../../../server/src/protocol";
import { Akun } from "../Akun";
import { lessons, passLesson, refresh, useKoleksi } from "../koleksi";
import { oops, setLocal } from "../net";
import { useNewEvents, useTurnSound } from "../parts";
import { kata, pakai } from "../rasa";
import { Rempah } from "../Rempah";
import { closeQuest, closeQuests, openQuest } from "../sendiri/route";
import { Shouts } from "../Show";
import { ThemeToggle } from "../theme";
import { CHAPTERS, QUESTS, questOfKey } from ".";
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

export function Belajar({ id }: { id: string | null }) {
  const akun = useKoleksi();
  const [passed, setPassed] = useState<string[] | null>(null);
  const [failed, setFailed] = useState("");
  const [login, setLogin] = useState(false);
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

  const next = passed && QUESTS.find((q) => !passed.includes(q.key));
  const count = passed
    ? QUESTS.filter((q) => passed.includes(q.key)).length
    : 0;
  return (
    <main className="belajar">
      <header>
        <button type="button" className="link" onClick={closeQuests}>
          ← Kembali
        </button>
        <ThemeToggle />
      </header>
      <h1>Belajar Jalur Rempah</h1>
      <p className="muted">
        Tiap quest dimainkan di papan asli, pelan-pelan, dituntun satu langkah
        demi satu langkah. Mulai dari dasar, lalu mod, lalu Jagat Rempah dan
        petanya.
      </p>
      {failed && (
        <p className="error" role="alert">
          {failed}
        </p>
      )}
      {!akun ? (
        !failed && <p className="muted">Memuat…</p>
      ) : !name ? (
        <section className="bl-tamu">
          <p>Quest tutorial khusus yang sudah masuk, supaya progresmu ingat.</p>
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
                {count ? "Lanjut: " : "Mulai: "}
                {next.name}
              </button>
            ) : (
              <p>
                <b>Semua quest tamat. Selamat berlayar!</b>
              </p>
            )}
            {CHAPTERS.map((c, i) => (
              <section key={c.id}>
                <h2>
                  {i + 1}. {c.name}
                  <small>
                    {
                      c.quests.filter((q) => passed.includes(`${c.id}-${q.id}`))
                        .length
                    }
                    /{c.quests.length}
                  </small>
                </h2>
                <p className="muted">{c.about}</p>
                <ul>
                  {c.quests.map((q) => {
                    const key = `${c.id}-${q.id}`,
                      done = passed.includes(key);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          className={`${done ? "done" : ""}${next?.key === key ? " next" : ""}`}
                          onClick={() => openQuest(key)}
                        >
                          <i aria-hidden="true">{done ? "✓" : ""}</i>
                          <b>{q.name}</b>
                          <small>{q.about}</small>
                          {done && <span className="sr">Sudah tamat</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </>
        )
      )}
      {login && <Akun onClose={() => setLogin(false)} />}
    </main>
  );
}

/** Tampilan meja seperti yang dikirim server */
function viewOf(run: Run): RoomView {
  const g = run.g,
    ids: string[] = g.players.map((p: { id: string }) => p.id);
  return {
    code: "",
    phase: g.winner ? "over" : "playing",
    gameId: g.constructor.name === "Jagat" ? "jagat" : "rempah",
    mode: "",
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
    game: { ...g.view(YOU), remainingMs: 0, totalMs: 0 },
    kicked: [],
    events: run.events,
    opening: null,
    resuming: false,
    paused: false,
    recap: null,
    again: [],
    prize: null,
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
      900 + (run.g.lagMs ?? 0),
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
  pakai(run.g.map.size);
  return (
    <>
      <Rempah view={view} game={view.game as never} />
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
    </>
  );
}

/** Menyorot tombol yang dimaksud petunjuk. Tombolnya muncul dan hilang mengikuti gilirannya, jadi dicek berkala */
function usePoint(label: string | undefined) {
  useEffect(() => {
    if (!label) return;
    const mark = () => {
      for (const b of document.querySelectorAll(".rempah button"))
        b.classList.toggle(
          "q-point",
          !!b.textContent?.trim().startsWith(label),
        );
    };
    mark();
    const t = setInterval(mark, 300);
    return () => {
      clearInterval(t);
      for (const b of document.querySelectorAll(".q-point"))
        b.classList.remove("q-point");
    };
  }, [label]);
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
  usePoint(step?.point && kata(step.point));
  const at = QUESTS.findIndex((q) => q.key === quest.key),
    after = QUESTS[at + 1];
  if (run.done || run.lost)
    return (
      <div className="q-end" role="dialog" aria-label="Hasil quest">
        <div>
          <h2>{run.done ? "Quest selesai!" : "Belum berhasil"}</h2>
          <p>
            {run.done
              ? kata(quest.end)
              : "Kali ini Guru duluan. Coba sekali lagi."}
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
    <aside className={small ? "q-coach small" : "q-coach"} aria-live="polite">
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
