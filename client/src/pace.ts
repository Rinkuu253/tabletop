/** Batas gambar per detik untuk panggung 3D. Ubah di sini; posisi dan aturan main tidak terpengaruh. */
export const FPS = { mahjong: 30, ludo: 30, soccer: 45 };

/**
 * Pembatas fps supaya HP tidak cepat panas. Dipanggil tiap frame layar; true = waktunya menggambar.
 * Jadwalnya dihitung dari rencana, bukan dari gambar terakhir, jadi 45 fps tetap 45 rata-rata di layar 60 Hz.
 */
export function pacer(fps: number) {
  const step = 1000 / fps;
  let next = 0;
  return (now: number) => {
    if (now < next - 3) return false;
    next = now - next > step ? now + step : next + step;
    return true;
  };
}
