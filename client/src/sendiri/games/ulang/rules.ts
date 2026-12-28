// Ingat Urutan: tiru urutan lampu yang menyala; tiap ronde bertambah satu.
export interface Run {
  seq: number[];
  at: number;
}
export const fresh = (): Run => ({ seq: [], at: 0 });
export const grow = (r: Run, rnd: () => number = Math.random): Run => ({
  seq: [...r.seq, Math.floor(rnd() * 4)],
  at: 0,
});
/** "lanjut": masih ada sisa; "ronde": urutannya tuntas; "salah": selesai */
export function press(
  r: Run,
  pad: number,
): { run: Run; got: "lanjut" | "ronde" | "salah" } {
  if (r.seq[r.at] !== pad) return { run: r, got: "salah" };
  const run = { ...r, at: r.at + 1 };
  return { run, got: run.at === r.seq.length ? "ronde" : "lanjut" };
}
/** Lama satu lampu menyala, milidetik; makin panjang urutannya makin cepat */
export const beat = (length: number) => Math.max(190, 460 - length * 18);
