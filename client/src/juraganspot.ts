/** Baris dan kolom petak di papan 7x7; petak 0 di kiri bawah, jalan searah jarum jam. */
export const spot = (i: number): [number, number] => (i < 6 ? [6 - i, 0] : i < 12 ? [0, i - 6] : i < 18 ? [i - 12, 6] : [6, 24 - i]);
