// Potongan alur antar ronde yang dipakai Samgong dan Capsa Susun: pembuka ronde, buka kartu bertahap, dan tombol Lanjut.
import { useEffect, useState, type ReactNode } from "react";
import { act } from "./net";
import { calm } from "./parts";

/** Langkah 0..last yang maju sendiri tiap `ms` selama `on`. skip() langsung ke akhir */
export function useSteps(on: boolean, last: number, ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) return setN(0);
    if (calm()) return setN(last);
    const t = setInterval(() => setN((x) => Math.min(last, x + 1)), ms);
    return () => clearInterval(t);
  }, [on, last, ms]);
  return { step: on ? Math.min(n, last) : 0, skip: () => setN(last) };
}

/** true selama `ms` setiap kali `key` berganti, termasuk saat pertama tampil */
export function useFresh(key: unknown, ms: number) {
  const [done, setDone] = useState<unknown>(null);
  useEffect(() => {
    const t = setTimeout(() => setDone(key), calm() ? 0 : ms);
    return () => clearTimeout(t);
  }, [key, ms]);
  return done !== key;
}

/** Pembuka ronde: dek dikocok di tengah layar */
export const Opener = ({ title, sub }: { title: string; sub?: ReactNode }) => (
  <div className="rd-opener" aria-live="polite">
    <span className="rd-deck" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <i key={i} className="card back" />
      ))}
    </span>
    <strong>{title}</strong>
    {sub && <span>{sub}</span>}
  </div>
);

/** Angka yang menghitung naik atau turun menuju nilainya */
export function Count({ to, bare }: { to: number; bare?: boolean }) {
  const [n, setN] = useState(calm() ? to : 0);
  useEffect(() => {
    if (calm()) return setN(to);
    const t0 = performance.now();
    let id = requestAnimationFrame(function tick(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / 700));
      setN(Math.round(to * k));
      if (k < 1) id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [to]);
  // `bare`: tanpa tanda, untuk kalimat yang sudah bilang untung atau rugi
  return <>{bare ? Math.abs(n) : n > 0 ? `+${n}` : n}</>;
}

/** Tombol Lanjut dengan garis waktu: kalau tidak ditekan, ronde berikutnya mulai sendiri */
export function Next({
  label,
  pressed,
  pauseMs,
}: {
  label: string;
  pressed: boolean;
  pauseMs: number;
}) {
  return (
    <button
      className="btn primary rd-next"
      disabled={pressed}
      onClick={() => act({ t: "next" })}
    >
      {pressed ? "Menunggu yang lain" : label}
      <i style={{ animationDuration: `${pauseMs}ms` }} />
    </button>
  );
}
