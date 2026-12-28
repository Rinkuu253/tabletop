/** Batas gambar per detik bawaan tiap panggung 3D. Posisi dan aturan main tidak terpengaruh. */
const FPS = {
  mahjong: 30,
  ludo: 30,
  congklak: 30,
  juragan: 30,
  soccer: 45,
  pool: 45,
};
export type Stage3D = keyof typeof FPS;
export const CHOICES = [30, 45, 60] as const;

// Pilihan pemain di menu Tampilan; null = ikut bawaan. Berlaku untuk perangkat ini saja.
const KEY = "meja.fps";
let choice: number | null = null;
try {
  const n = Number(localStorage.getItem(KEY));
  choice = (CHOICES as readonly number[]).includes(n) ? n : null;
} catch {
  /* mode privat */
}
const subs = new Set<() => void>();
export const fpsChoice = {
  get: () => choice,
  set(n: number | null) {
    choice = n;
    try {
      if (n) localStorage.setItem(KEY, String(n));
      else localStorage.removeItem(KEY);
    } catch {
      /* mode privat */
    }
    subs.forEach((f) => f());
  },
  watch(f: () => void) {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
};
export const fpsOf = (game: Stage3D) => choice ?? FPS[game];

/**
 * Pembatas fps supaya HP tidak cepat panas. Dipanggil tiap frame layar; true = waktunya menggambar.
 * Jadwalnya dihitung dari rencana, bukan dari gambar terakhir, jadi 45 fps tetap 45 rata-rata di layar 60 Hz.
 */
export function pacer(game: Stage3D) {
  let next = 0;
  return (now: number) => {
    if (now < next - 3) return false;
    const step = 1000 / fpsOf(game);
    next = now - next > step ? now + step : next + step;
    return true;
  };
}
