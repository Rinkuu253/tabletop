// Aturan Tebak Kata. Daftar katanya di words.ts.
import { ANSWERS, EXTRA } from "./words";

export const LEN = 5,
  TRIES = 6;
/** Tepat di tempatnya, ada tapi salah tempat, tidak ada */
export type Mark = "pas" | "ada" | "nihil";

const words = new Set([...ANSWERS, ...EXTRA]);
export const known = (w: string) => words.has(w);

/** Huruf kembar dihitung: menebak dua A padahal jawabannya cuma punya satu, hanya satu yang ditandai */
export function judge(guess: string, answer: string): Mark[] {
  const left = new Map<string, number>();
  const out: Mark[] = [...guess].map((c, i) => {
    if (c === answer[i]) return "pas";
    left.set(answer[i], (left.get(answer[i]) ?? 0) + 1);
    return "nihil";
  });
  return out.map((m, i) => {
    const n = left.get(guess[i]) ?? 0;
    if (m === "pas" || !n) return m;
    left.set(guess[i], n - 1);
    return "ada";
  });
}

/** Tanda terbaik tiap huruf, untuk mewarnai keyboard */
export function letters(
  guesses: string[],
  answer: string,
): Record<string, Mark> {
  const rank = { nihil: 0, ada: 1, pas: 2 },
    out: Record<string, Mark> = {};
  for (const g of guesses)
    judge(g, answer).forEach((m, i) => {
      const c = g[i];
      if (!out[c] || rank[m] > rank[out[c]]) out[c] = m;
    });
  return out;
}

/** Kata nomor 1 jatuh pada 24 Desember 2026 */
export const FIRST = Date.UTC(2026, 11, 24) / 864e5;
/** Nomor kata hari ini menurut tanggal di HP pemain, jadi gantinya tepat tengah malam setempat */
export const dayOf = (d: Date) =>
  Math.max(
    1,
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - FIRST + 1,
  );
export const answerOf = (day: number) => ANSWERS[(day - 1) % ANSWERS.length];
/** Latihan mengambil kata sembarang, tapi tidak membocorkan kata hari ini dan 30 hari ke depan */
export function practice(
  today: number,
  rnd: () => number = Math.random,
): string {
  const ahead = new Set(
    Array.from({ length: 31 }, (_, i) => answerOf(today + i)),
  );
  let w;
  do w = ANSWERS[Math.floor(rnd() * ANSWERS.length)];
  while (ahead.has(w));
  return w;
}

export const solved = (guesses: string[], answer: string) =>
  guesses.at(-1) === answer;
export const over = (guesses: string[], answer: string) =>
  solved(guesses, answer) || guesses.length >= TRIES;

export interface Stats {
  played: number;
  won: number;
  streak: number;
  best: number;
  last: number;
  dist: number[];
}
export const noStats = (): Stats => ({
  played: 0,
  won: 0,
  streak: 0,
  best: 0,
  last: 0,
  dist: Array(TRIES).fill(0),
});
/** Mencatat hasil harian. Hari yang sama tidak dihitung dua kali; bolong sehari memutus rentetan. */
export function record(
  s: Stats,
  day: number,
  guesses: string[],
  answer: string,
): Stats {
  if (s.last >= day) return s;
  const win = solved(guesses, answer),
    streak = win ? (s.last === day - 1 ? s.streak : 0) + 1 : 0;
  return {
    played: s.played + 1,
    won: s.won + +win,
    streak,
    best: Math.max(s.best, streak),
    last: day,
    dist: s.dist.map((n, i) => n + +(win && i === guesses.length - 1)),
  };
}
/** Rentetan yang masih hidup hari ini: kalau kemarin tidak main, sudah putus */
export const streakNow = (s: Stats, day: number) =>
  s.last >= day - 1 ? s.streak : 0;

/** Teks untuk dibagikan. Tidak memuat satu huruf pun, jadi aman dikirim ke teman yang belum main. */
export function shareText(
  day: number,
  guesses: string[],
  answer: string,
): string {
  const box = { pas: "🟩", ada: "🟨", nihil: "⬛" };
  return [
    `Tebak Kata #${day} ${solved(guesses, answer) ? guesses.length : "X"}/${TRIES}`,
    "",
    ...guesses.map((g) =>
      judge(g, answer)
        .map((m) => box[m])
        .join(""),
    ),
  ].join("\n");
}
