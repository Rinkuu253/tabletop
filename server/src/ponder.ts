// Cara berpikir bot tingkat Sulit: mencoba tiap pilihan di banyak salinan permainan, lalu mengambil yang paling sering menang.
// Botnya tidak mengintip: sebelum dicoba, semua yang tidak terlihat olehnya diacak ulang lewat blur().
import type { BotLevel } from "./bots.js";
import type { Game, Rng } from "./game.js";

export interface Ponderable extends Game {
  /** Mengganti isi yang tidak boleh diketahui pemain ini (tangan lawan, tumpukan) dengan tebakan acak yang masih mungkin */
  blur(id: string, rng: Rng): void;
}
/** Salah langkah: true kalau bot sebaiknya memilih asal. `mid` = peluangnya di tingkat Sedang, untuk game yang bot biasanya sudah hampir sempurna */
export const slips = (level: BotLevel, rng: Rng, easy: number, mid = 0) =>
  level !== "sulit" && rng() < (level === "sedang" ? mid : easy);
export const pickAny = <T>(xs: T[], rng: Rng): T =>
  xs[Math.floor(rng() * xs.length)];

/** Pengacak ringan untuk salinan; benihnya dari pengacak ronde */
export function quickRng(rng: Rng): Rng {
  let a = Math.floor(rng() * 2 ** 32);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Salinan utuh satu permainan. Isi yang dibekukan (Object.freeze) dipakai bersama; pengacaknya diganti */
export function duplicate<T extends object>(root: T, from: Rng, to: Rng): T {
  const done = new Map<object, object>();
  const walk = (v: any): any => {
    if (v === from) return to;
    if (v === null || typeof v !== "object" || Object.isFrozen(v)) return v;
    const old = done.get(v);
    if (old) return old;
    let out: any;
    if (Array.isArray(v)) {
      out = new Array(v.length);
      done.set(v, out);
      for (let i = 0; i < v.length; i++) out[i] = walk(v[i]);
      return out;
    }
    if (v instanceof Map) {
      out = new Map();
      done.set(v, out);
      for (const [k, x] of v) out.set(walk(k), walk(x));
      return out;
    }
    if (v instanceof Set) {
      out = new Set();
      done.set(v, out);
      for (const x of v) out.add(walk(x));
      return out;
    }
    if (ArrayBuffer.isView(v)) return (v as Uint8Array).slice();
    out = Object.create(Object.getPrototypeOf(v));
    done.set(v, out);
    for (const k of Object.keys(v)) out[k] = walk(v[k]);
    return out;
  };
  return walk(root);
}

interface Options<G> {
  /** Batas langkah yang dimainkan di semua salinan; inilah yang menjaga server tidak tertahan */
  steps: number;
  /** Salinan dihentikan setelah sekian langkah, lalu dinilai dengan score() */
  depth?: number;
  /** Salinan juga berhenti begitu ini terpenuhi, misalnya rondenya selesai */
  done?: (g: G) => boolean;
  /** Nilai akhir untuk pemain ini, 0-1; bawaannya 1 kalau menang */
  score?: (g: G) => number;
  /** Pilihan pertama adalah kebiasaan bot biasa: baru ditinggalkan kalau ada yang jelas lebih baik, bukan karena kebetulan */
  habit?: boolean;
}
/** Pilihan terbaik untuk pemain ini. Pilihan yang jelas kalah dicoret bertahap supaya langkahnya dipakai untuk yang bersaing */
export function ponder<G extends Ponderable, M>(
  game: G,
  id: string,
  moves: M[],
  rng: Rng,
  { steps, depth = 600, done, score, habit = false }: Options<G>,
): M {
  if (moves.length < 2) return moves[0];
  const fast = quickRng(rng);
  let live = moves.map((m) => ({ m, sum: 0, sq: 0 })),
    n = 0,
    used = 0;
  while (used < steps) {
    const world = duplicate(game, rng, fast);
    world.blur(id, fast);
    let base = 0;
    for (const x of live) {
      const g = duplicate(world, fast, fast);
      g.act(id, x.m);
      let k = 1;
      for (; !g.winner && k < depth && !done?.(g); k++) {
        const [a] = g.actors;
        if (a) g.bot(a);
        else g.step!();
      }
      used += k;
      let v = score
        ? score(g)
        : g.winner === id
          ? 1
          : g.winner === "draw"
            ? 0.5
            : 0;
      if (habit) {
        if (x === live[0]) base = v;
        v -= base;
      }
      x.sum += v;
      x.sq += v * v;
    }
    n++;
    if (!habit && n >= 8 && Math.log2(n) % 1 === 0 && live.length > 2)
      live = live
        .sort((a, b) => b.sum - a.sum)
        .slice(0, Math.ceil(live.length / 2));
  }
  if (habit) {
    const sure = live.map((x, i) => {
      const mean = x.sum / n;
      return i
        ? mean - 1.2 * Math.sqrt(Math.max(1e-6, x.sq / n - mean * mean) / n)
        : 0;
    });
    return live[sure.indexOf(Math.max(...sure))].m;
  }
  return live.reduce((a, b) => (b.sum > a.sum ? b : a)).m;
}
