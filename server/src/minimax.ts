// Pencarian langkah untuk game dua pemain yang tidak menyembunyikan apa pun (Macanan, Surakarta).
// Negamax dengan alpha-beta; yang menjaga server tidak tertahan adalah batas simpulnya.

export interface Position<M> {
  /** Langkah sah pemain yang sedang jalan */
  moves(): M[];
  /** Mainkan, dan kembalikan cara membatalkannya */
  make(m: M): () => void;
  /** Nilai dari sisi yang sedang jalan */
  score(): number;
  /** Sudah selesai: nilainya untuk yang sedang jalan */
  over(): number | null;
}
export const WIN = 100_000;

/** Nilai tiap langkah, dari pencarian paling dalam yang sempat selesai */
export function rank<M>(
  pos: Position<M>,
  depth: number,
  nodes: number,
): { m: M; v: number }[] {
  let left = nodes;
  const walk = (d: number, a: number, b: number): number => {
    const end = pos.over();
    // Menang lebih cepat lebih bagus, kalah selambat mungkin
    if (end !== null) return end > 0 ? end + d : end < 0 ? end - d : 0;
    // Simpul ujung ikut dihitung: menilainya yang paling makan waktu
    if (--left <= 0 || d <= 0) return pos.score();
    let best = -Infinity;
    for (const m of pos.moves()) {
      const undo = pos.make(m),
        v = -walk(d - 1, -b, -a);
      undo();
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) break;
    }
    return best === -Infinity ? pos.score() : best;
  };
  let out = pos.moves().map((m) => ({ m, v: 0 }));
  for (let d = 1; d <= depth && out.length > 1; d++) {
    const next: typeof out = [];
    let best = -Infinity;
    for (const { m } of out) {
      const undo = pos.make(m);
      // Jendelanya sedikit dilonggarkan supaya langkah yang hampir sama bagus tetap dinilai tepat
      const v = -walk(d - 1, -Infinity, -best + 25);
      undo();
      next.push({ m, v });
      best = Math.max(best, v);
      if (left <= 0) break;
    }
    if (left <= 0 && d > 1) break;
    out = next.sort((x, y) => y.v - x.v);
  }
  return out;
}
