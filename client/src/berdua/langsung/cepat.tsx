// Adu Cepat: dua paruh layar saling berhadapan, tantangan yang sama, siapa cepat dan benar dapat poin.
import { useEffect, useState } from "react";
import { play } from "../../sound";
import { closeDuo } from "../../sendiri/route";
import { Setup, Winner, useNames } from "../layar";
import type { Duel } from "../list";
import { soal, type Soal } from "./soal";

const TOP = 7;
interface Round {
  q: Soal;
  n: number;
  lit: boolean;
  out: boolean[];
  done: { p: number; ok: boolean } | null;
}
const round = (n: number, before?: Soal["kind"]): Round => ({
  q: soal(Math.random, before),
  n,
  lit: false,
  out: [false, false],
  done: null,
});

function Play({
  names,
  onLeave,
  onAgain,
}: {
  names: string[];
  onLeave: () => void;
  onAgain: () => void;
}) {
  const [score, setScore] = useState([0, 0]);
  const [r, set] = useState(() => round(1));
  const winner = score.findIndex((n) => n >= TOP);
  useEffect(() => {
    if (r.q.kind !== "hijau" || r.lit || r.done) return;
    const t = setTimeout(() => {
      set((x) => ({ ...x, lit: true }));
      play("turn");
    }, r.q.after);
    return () => clearTimeout(t);
  }, [r.n, r.lit, !r.done]);
  // Jeda sebentar supaya hasilnya terbaca, lalu tantangan berikutnya
  useEffect(() => {
    if (!r.done || winner >= 0) return;
    const t = setTimeout(() => set((x) => round(x.n + 1, x.q.kind)), 1500);
    return () => clearTimeout(t);
  }, [r.done, winner]);

  const tap = (p: number, i: number) => {
    if (r.done || r.out[p] || winner >= 0) return;
    const ok = i === r.q.answer && (r.q.kind !== "hijau" || r.lit);
    if (ok) {
      const next = score.map((n, k) => (k === p ? n + 1 : n));
      setScore(next);
      set({ ...r, done: { p, ok } });
      play(next[p] >= TOP ? "win" : "coin");
      return;
    }
    play("bad");
    const out = r.out.map((x, k) => x || k === p);
    // Salah: poin untuk tantangan ini tinggal bisa diambil lawan
    set({ ...r, out, done: out[0] && out[1] ? { p: -1, ok: false } : null });
  };

  const half = (p: number) => {
    const mine = r.done?.p === p,
      note = r.done
        ? mine
          ? "Poin untukmu!"
          : r.done.p < 0
            ? "Dua-duanya salah"
            : `Keduluan ${names[r.done.p]}`
        : r.out[p]
          ? "Salah! Tunggu lawan"
          : r.q.ask;
    return (
      <section
        className={`dd-half p${p}${mine ? " won" : ""}${r.out[p] ? " out" : ""}`}
        aria-label={names[p]}
      >
        <header>
          <span>{names[p]}</span>
          <b>
            {score[p]}
            <small>/{TOP}</small>
          </b>
        </header>
        <p role="status">{note}</p>
        {r.q.show && <strong style={{ color: r.q.ink }}>{r.q.show}</strong>}
        <div className={`dd-options ${r.q.kind}${r.lit ? " lit" : ""}`}>
          {r.q.options.map((o, i) => (
            <button
              key={`${r.n}-${i}`}
              type="button"
              disabled={!!r.done || r.out[p]}
              onPointerDown={() => tap(p, i)}
              onKeyDown={(e) => {
                if (e.key === "Enter") tap(p, i);
              }}
            >
              {r.q.kind === "hijau" && r.lit ? "SEKARANG!" : o}
            </button>
          ))}
        </div>
      </section>
    );
  };
  return (
    <main className="dd-live split cepat">
      {half(1)}
      <button
        className="theme dd-exit"
        aria-label="Keluar"
        title="Keluar"
        onClick={onLeave}
      >
        ✕
      </button>
      {half(0)}
      {winner >= 0 && (
        <Winner
          title={`${names[winner]} menang!`}
          text={`${score[0]} - ${score[1]}`}
          onAgain={onAgain}
        />
      )}
    </main>
  );
}

export default function AduCepat({ duel }: { duel: Duel }) {
  const [names, setNames] = useNames();
  const [n, setN] = useState(0);
  if (!n)
    return (
      <Setup
        duel={duel}
        names={names}
        onNames={setNames}
        onStart={() => setN(1)}
      />
    );
  return (
    <Play
      key={n}
      names={names}
      onLeave={closeDuo}
      onAgain={() => setN(n + 1)}
    />
  );
}
