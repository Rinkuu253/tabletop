/** Semua gambar 3D dibatasi 30 fps supaya HP tidak cepat panas dan boros baterai. */
export const FRAME_MS = 1000 / 30;
/** Sudah waktunya menggambar lagi? Toleransi 3 ms karena layar 60, 90, dan 120 Hz tidak selalu pas. */
export const due = (now: number, last: number) => now - last >= FRAME_MS - 3;
