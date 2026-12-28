import { SIZE } from "../../server/src/juragan-data";

/** Petak terakhir di tiap sisi; papannya (SIDE + 1) x (SIDE + 1) */
export const SIDE = SIZE / 4,
  CELLS = SIDE + 1;
/** Baris dan kolom petak di papan; petak 0 di kiri bawah, jalan searah jarum jam. */
export const spot = (i: number): [number, number] =>
  i < SIDE
    ? [SIDE - i, 0]
    : i < SIDE * 2
      ? [0, i - SIDE]
      : i < SIDE * 3
        ? [i - SIDE * 2, SIDE]
        : [SIDE, SIZE - i];
