// Simpanan game sendirian, semuanya di perangkat ini (localStorage). Tidak ada yang dikirim ke server.
const PRE = "meja.sendiri.";
const read = (k: string) => {
  try {
    return localStorage.getItem(PRE + k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(PRE + k);
    else localStorage.setItem(PRE + k, v);
  } catch {
    /* mode privat atau penuh: tetap bisa main, cuma tidak tersimpan */
  }
};

/** Permainan yang sedang jalan disimpan dengan kunci ini; selama ada, kotaknya di halaman depan bertuliskan "Lanjutkan" */
export const RUN = "main";

/** `ok` memeriksa bentuk simpanan lama. Naikkan syaratnya kalau bentuknya berubah, supaya simpanan usang dibuang */
export function load<T>(
  game: string,
  key: string,
  ok: (x: T) => boolean,
): T | null {
  try {
    const s = read(`${game}.${key}`);
    if (s === null) return null;
    const x = JSON.parse(s) as T;
    return ok(x) ? x : null;
  } catch {
    return null;
  }
}
export const save = (game: string, key: string, x: unknown) =>
  write(
    `${game}.${key}`,
    x === null || x === undefined ? null : JSON.stringify(x),
  );
export const running = (game: string) => read(`${game}.${RUN}`) !== null;

export interface Stats {
  plays: number;
  wins: number;
  streak: number;
  longest: number;
  best: number | null;
}
const EMPTY: Stats = { plays: 0, wins: 0, streak: 0, longest: 0, best: null };
/** `mode`: tingkat atau ukuran papan, kalau rekornya dipisah */
export const stats = (game: string, mode = ""): Stats => ({
  ...EMPTY,
  ...load<Stats>(
    game,
    `rekor${mode && `.${mode}`}`,
    (x) => typeof x?.plays === "number",
  ),
});

/** Dipanggil sekali saat permainan selesai: mencatat hasil, menghapus permainan yang jalan, dan memberi tahu apakah rekornya pecah.
 *  `low`: makin kecil makin bagus, misalnya waktu. Skor yang tidak dikirim tidak mengubah rekor. */
export function finish(
  game: string,
  {
    mode = "",
    score,
    won,
    low = false,
  }: { mode?: string; score?: number; won?: boolean; low?: boolean },
): Stats & { record: boolean } {
  const s = stats(game, mode);
  const record =
    score !== undefined &&
    (s.best === null || (low ? score < s.best : score > s.best));
  const streak = won === undefined ? s.streak : won ? s.streak + 1 : 0;
  const next: Stats = {
    plays: s.plays + 1,
    wins: s.wins + (won ? 1 : 0),
    streak,
    longest: Math.max(s.longest, streak),
    best: record ? score! : s.best,
  };
  save(game, `rekor${mode && `.${mode}`}`, next);
  save(game, RUN, null);
  return { ...next, record: record && (low || score! > 0) };
}

/** Acak yang bisa diulang: benih sama, urutan sama */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Nomor hari menurut jam perangkat; berganti tepat tengah malam di tempat pemain */
export const today = (d = new Date()) =>
  Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
