import { Box, Goal, Ic, Pick, Tips } from "../../../panduan";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  buzz,
  calm,
  Frame,
  fx,
  load,
  oops,
  play,
  Result,
  RUN,
  save,
  shareText as share,
} from "../../kit";
import {
  answerOf,
  dayOf,
  FIRST,
  judge,
  known,
  LEN,
  letters,
  noStats,
  over,
  practice,
  record,
  shareText,
  solved,
  streakNow,
  TRIES,
  type Mark,
  type Stats,
} from "./rules";
import "./style.css";

const ID = "kata",
  FLIP = 260;
const okList = (g: unknown) =>
  Array.isArray(g) &&
  g.length <= TRIES &&
  g.every((w) => typeof w === "string" && w.length === LEN);
const okStats = (s: Stats) =>
  typeof s?.played === "number" &&
  typeof s.last === "number" &&
  Array.isArray(s.dist) &&
  s.dist.length === TRIES;
const NAME: Record<Mark, string> = {
  pas: "tepat",
  ada: "salah tempat",
  nihil: "tidak ada",
};

const Row = ({ w, m }: { w: string; m: (Mark | "")[] }) => (
  <div
    className="kt-demo"
    role="img"
    aria-label={`${w}: ${m
      .map((x, i) => (x ? `${w[i]} ${NAME[x]}` : ""))
      .filter(Boolean)
      .join(", ")}`}
  >
    {[...w].map((c, i) => (
      <i key={i} className={m[i]}>
        {c}
      </i>
    ))}
  </div>
);
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Tebak lima huruf",
    body: (
      <>
        <Goal
          art={<Ic n="goal" />}
          top="Kata Indonesia 5 huruf,"
          big="6 tebakan"
        />
        <Box title="Warna itu petunjuk" tint="leaf">
          <Pick
            label="Warna"
            items={[
              {
                name: "Hijau",
                art: <Row w="pagar" m={["pas", "", "", "", ""]} />,
                say: (
                  <>
                    <b>Hijau:</b> P ada dan tempatnya sudah tepat.
                  </>
                ),
              },
              {
                name: "Kuning",
                art: <Row w="tikus" m={["", "", "ada", "", ""]} />,
                say: (
                  <>
                    <b>Kuning:</b> K ada, tapi tempatnya bukan di situ.
                  </>
                ),
              },
              {
                name: "Abu-abu",
                art: <Row w="melon" m={["", "", "", "nihil", ""]} />,
                say: (
                  <>
                    <b>Abu-abu:</b> O tidak ada di kata ini.
                  </>
                ),
              },
            ]}
          />
        </Box>
      </>
    ),
  },
  {
    id: "harian",
    name: "Harian",
    line: "Satu kata tiap hari",
    body: (
      <Tips
        items={[
          [
            "clock",
            "Kata hari ini",
            "Sama untuk semua orang, ganti tengah malam.",
          ],
          ["chat", "Bagikan", "Hurufnya tidak ikut terlihat."],
          [
            "bolt",
            "Rentetan",
            "Menang tiap hari menambahnya. Bolong sehari, mulai dari nol.",
          ],
          ["turn", "Latihan", "Katanya acak dan tidak masuk hitungan."],
          ["warn", "Huruf kembar", "Bisa muncul dua kali, seperti K di KAKAK."],
        ]}
      />
    ),
  },
];

const until = () => {
  const n = new Date(),
    m = Math.ceil(
      (new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1).getTime() -
        n.getTime()) /
        60000,
    );
  return m > 60 ? `${Math.round(m / 60)} jam` : `${m} menit`;
};

export default function Main() {
  const [day, setDay] = useState(() => dayOf(new Date()));
  const [daily, setDaily] = useState<string[]>(() => {
    const x = load<{ day: number; guesses: string[] }>(ID, "hari", (x) =>
      okList(x?.guesses),
    );
    return x?.day === day ? x.guesses : [];
  });
  const [free, setFree] = useState(
    () =>
      load<{ answer: string; guesses: string[] }>(
        ID,
        "latihan",
        (x) =>
          known(x?.answer) && okList(x.guesses) && !over(x.guesses, x.answer),
      ) ?? { answer: practice(day), guesses: [] },
  );
  const [stats, setStats] = useState<Stats>(
    () => load<Stats>(ID, "hasil", okStats) ?? noStats(),
  );
  const [mode, setMode] = useState<"hari" | "latihan">(() =>
    over(daily, answerOf(day)) && free.guesses.length ? "latihan" : "hari",
  );
  const answer = mode === "hari" ? answerOf(day) : free.answer,
    guesses = mode === "hari" ? daily : free.guesses;
  const [word, setWord] = useState(""),
    [shake, setShake] = useState(0);
  /** Baris yang sedang dibalik; warnanya di keyboard baru muncul setelah selesai */
  const [turning, setTurning] = useState(-1),
    [party, setParty] = useState(false);
  const wait = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => wait.current.forEach(clearTimeout), []);
  const later = (ms: number, f: () => void) => {
    wait.current.push(setTimeout(f, ms));
  };
  const end = over(guesses, answer),
    shown = turning < 0 ? guesses : guesses.slice(0, turning);

  // "Lanjutkan" di halaman depan muncul selama ada kata yang belum selesai
  useEffect(() => {
    const open =
      (daily.length > 0 && !over(daily, answerOf(day))) ||
      (free.guesses.length > 0 && !over(free.guesses, free.answer));
    save(ID, RUN, open ? 1 : null);
  }, [daily, free, day]);
  // Aplikasinya dibuka lagi besoknya: ganti ke kata baru
  useEffect(() => {
    const look = () => {
      const d = dayOf(new Date());
      if (!document.hidden && d !== day) {
        setDay(d);
        setDaily([]);
        setWord("");
        setParty(false);
        setTurning(-1);
      }
    };
    document.addEventListener("visibilitychange", look);
    const t = setInterval(look, 30_000);
    return () => {
      document.removeEventListener("visibilitychange", look);
      clearInterval(t);
    };
  }, [day]);

  const no = (msg: string) => {
    oops(msg);
    setShake((n) => n + 1);
    buzz([25, 40, 25]);
    fx((tone) => tone(0, 180, 0.16, 0.16, "square", 140));
  };
  const press = (k: string) => {
    if (end || turning >= 0) return;
    if (k === "hapus") {
      setWord((w) => w.slice(0, -1));
      return;
    }
    if (k !== "tebak") {
      if (word.length < LEN) {
        setWord((w) => (w.length < LEN ? w + k : w));
        fx((tone) => tone(0, 420, 0.03, 0.07, "triangle"));
        buzz(6);
      }
      return;
    }
    if (word.length < LEN) return no("Hurufnya kurang");
    if (!known(word)) return no("Kata itu tidak ada di daftar");
    if (guesses.includes(word)) return no("Sudah pernah ditebak");
    const next = [...guesses, word],
      row = guesses.length,
      marks = judge(word, answer),
      fin = over(next, answer),
      win = solved(next, answer);
    if (mode === "hari") {
      setDaily(next);
      save(ID, "hari", { day, guesses: next });
      if (fin) {
        const s = record(stats, day, next, answer);
        setStats(s);
        save(ID, "hasil", { ...s, first: FIRST - 1 });
      }
    } else {
      setFree({ answer, guesses: next });
      save(ID, "latihan", fin ? null : { answer, guesses: next });
    }
    setWord("");
    setTurning(row);
    const step = calm() ? 0 : FLIP;
    marks.forEach((m, i) =>
      later(step * i + step / 2, () =>
        fx((tone) =>
          tone(
            0,
            m === "pas" ? 660 + i * 60 : m === "ada" ? 440 : 250,
            0.09,
            m === "nihil" ? 0.07 : 0.14,
            "triangle",
          ),
        ),
      ),
    );
    later(step * LEN + 250, () => {
      setTurning(-1);
      if (fin) {
        setParty(win);
        play(win ? "win" : "lose");
        buzz(win ? [20, 50, 20, 50, 60] : 60);
      }
    });
  };
  const typed = useRef(press);
  typed.current = press;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      // Enter di tombol yang sedang disorot tetap menekan tombol itu
      if (e.key === "Enter") {
        if (!(e.target as Element).closest?.("button")) typed.current("tebak");
      } else if (e.key === "Backspace") typed.current("hapus");
      else if (/^[a-z]$/i.test(e.key)) typed.current(e.key.toLowerCase());
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  const swap = (m: typeof mode) => {
    if (turning >= 0 || m === mode) return;
    setMode(m);
    setWord("");
    setParty(false);
  };
  const again = () => {
    const f = { answer: practice(day), guesses: [] };
    setFree(f);
    save(ID, "latihan", null);
    setMode("latihan");
    setWord("");
    setParty(false);
  };
  const color = letters(shown, answer),
    won = solved(guesses, answer),
    most = Math.max(1, ...stats.dist);
  const key = (k: string, label = k, cls = "") => (
    <button
      key={k}
      type="button"
      className={`${color[k] ?? ""} ${cls}`}
      aria-label={
        k === "hapus"
          ? "Hapus huruf"
          : color[k]
            ? `${k}, ${NAME[color[k]]}`
            : undefined
      }
      onPointerDown={(e) => {
        e.preventDefault();
        press(k);
      }}
      onClick={(e) => {
        if (e.detail === 0) press(k);
      }}
    >
      {label}
    </button>
  );
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      tools={
        <div className="kt-keys" aria-label="Papan ketik">
          <div>{[..."qwertyuiop"].map((k) => key(k))}</div>
          <div className="mid">{[..."asdfghjkl"].map((k) => key(k))}</div>
          <div>
            {key("tebak", "Tebak", "wide")}
            {[..."zxcvbnm"].map((k) => key(k))}
            {key("hapus", "⌫", "wide")}
          </div>
        </div>
      }
    >
      <div className="kt">
        <div className="kt-mode" role="group" aria-label="Mode">
          <button aria-pressed={mode === "hari"} onClick={() => swap("hari")}>
            Kata hari ini
          </button>
          <button
            aria-pressed={mode === "latihan"}
            onClick={() => swap("latihan")}
          >
            Latihan
          </button>
        </div>
        <div
          className="kt-grid"
          key={`${mode}${mode === "hari" ? day : free.answer}`}
        >
          {Array.from({ length: TRIES }, (_, r) => {
            const w =
                r < guesses.length
                  ? guesses[r]
                  : r === guesses.length
                    ? word
                    : "",
              m = r < guesses.length ? judge(w, answer) : null,
              now = r === guesses.length && !end;
            return (
              <div
                key={r}
                className={`kt-row${r === turning ? " turn" : ""}${won && r === guesses.length - 1 && turning < 0 ? " won" : ""}`}
                role="img"
                aria-label={
                  m
                    ? `Tebakan ${r + 1}: ${[...w].map((c, i) => `${c} ${NAME[m[i]]}`).join(", ")}`
                    : `Baris ${r + 1}${w ? `: ${w}` : " kosong"}`
                }
              >
                <div
                  key={now ? shake : 0}
                  className={now && shake ? "shake" : ""}
                >
                  {Array.from({ length: LEN }, (_, i) => (
                    <i
                      key={i}
                      className={`${m ? m[i] : ""}${w[i] ? " has" : ""}`}
                      style={{ "--i": i } as CSSProperties}
                    >
                      {w[i]}
                    </i>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {end && turning < 0 && (
        <Result
          key={mode}
          title={
            won
              ? ["Sakti!", "Tajam!", "Mantap!", "Dapat!", "Aman!", "Nyaris!"][
                  guesses.length - 1
                ]
              : "Belum ketebak"
          }
          party={party}
          text={
            <>
              {won ? "Katanya" : "Jawabannya"}{" "}
              <b className="kt-word">{answer}</b>
              {mode === "hari" && <>. Kata baru {until()} lagi.</>}
            </>
          }
          nums={
            mode === "hari"
              ? [
                  { label: "Main", value: stats.played },
                  {
                    label: "Menang",
                    value: `${Math.round((stats.won / Math.max(1, stats.played)) * 100)}%`,
                  },
                  { label: "Rentetan", value: streakNow(stats, day) },
                  { label: "Terpanjang", value: stats.best },
                ]
              : []
          }
          again={mode === "hari" ? "Main latihan" : "Kata lain"}
          onAgain={again}
        >
          {mode === "hari" && (
            <>
              <ol className="kt-dist" aria-label="Menang di tebakan ke berapa">
                {stats.dist.map((n, i) => (
                  <li
                    key={i}
                    className={won && i === guesses.length - 1 ? "me" : ""}
                  >
                    <span>{i + 1}</span>
                    <i style={{ width: `${8 + (n / most) * 92}%` }}>{n}</i>
                  </li>
                ))}
              </ol>
              <button
                className="btn kt-share"
                onClick={() =>
                  void share(
                    `${shareText(day, guesses, answer)}\n\n${location.origin}/sendiri/kata`,
                  )
                }
              >
                Bagikan hasil
              </button>
            </>
          )}
        </Result>
      )}
    </Frame>
  );
}
