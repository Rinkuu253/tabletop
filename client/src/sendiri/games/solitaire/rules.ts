// Solitaire Klondike: aturan, petunjuk, dan pencari jalan menang. Permainan disimpan sebagai benih + daftar langkah,
// jadi mengurungkan langkah cukup memutar ulang tanpa langkah terakhir.
import { shuffle } from "../../acak";
import { rng } from "../../save";
import { SEEDS } from "./deals";

/** Kartu 0-51: angka = kartu / 4 (0 = As, 12 = Raja), lambang = kartu % 4 dengan urutan Wajik, Keriting, Hati, Sekop */
export const rank = (c: number) => c >> 2;
export const suit = (c: number) => c & 3;
const black = (c: number) => c & 1;

export type Draw = 1 | 3;
export interface Solitaire {
  draw: Draw;
  tab: number[][];
  /** Jumlah kartu tertutup di tiap kolom */
  down: number[];
  /** Jumlah kartu yang sudah naik per lambang */
  up: number[];
  stock: number[];
  waste: number[];
}
/** "w" buangan, "f" tumpukan naik, "0".."6" kolom */
export type Pile = string;
/** "d" = buka tumpukan (atau balik buangannya kalau habis); selain itu asal, jumlah kartu, tujuan: "3:2>5", "w:1>f" */
export type Move = string;
export const mv = (from: Pile, n: number, to: Pile): Move =>
  `${from}:${n}>${to}`;
export const readMove = (m: Move) => {
  const [from, rest] = m.split(":"),
    [n, to] = rest.split(">");
  return { from, n: +n, to };
};

export function deal(seed: number, draw: Draw): Solitaire {
  const deck = shuffle(
    Array.from({ length: 52 }, (_, i) => i),
    rng(seed),
  );
  const tab = Array.from({ length: 7 }, (_, i) => deck.splice(0, i + 1));
  return {
    draw,
    tab,
    down: [0, 1, 2, 3, 4, 5, 6],
    up: [0, 0, 0, 0],
    stock: deck,
    waste: [],
  };
}
/** Benih yang sudah terbukti bisa dimenangkan */
export const winnable = (draw: Draw, rnd: () => number = Math.random) =>
  SEEDS[draw][Math.floor(rnd() * SEEDS[draw].length)];

/** Kartu yang akan ikut terangkat, dari yang terbawah; null kalau tidak boleh diangkat */
export function lifted(s: Solitaire, from: Pile, n: number): number[] | null {
  if (from === "w") return n === 1 && s.waste.length ? [s.waste.at(-1)!] : null;
  if (from[0] === "f") {
    const k = +from[1];
    return n === 1 && s.up[k] ? [(s.up[k] - 1) * 4 + k] : null;
  }
  const col = s.tab[+from];
  return n > 0 && n <= col.length - s.down[+from] ? col.slice(-n) : null;
}
export function legal(s: Solitaire, m: Move): boolean {
  if (m === "d") return s.stock.length + s.waste.length > 0;
  const { from, n, to } = readMove(m),
    cards = lifted(s, from, n);
  if (!cards || from === to) return false;
  const c = cards[0];
  if (to === "f")
    return n === 1 && from[0] !== "f" && s.up[suit(c)] === rank(c);
  const top = s.tab[+to].at(-1);
  return top === undefined
    ? rank(c) === 12
    : rank(top) === rank(c) + 1 && black(top) !== black(c);
}
/** Menjalankan langkah yang sudah pasti sah. State lama tidak diubah. */
export function apply(s: Solitaire, m: Move): Solitaire {
  if (m === "d") {
    if (!s.stock.length)
      return { ...s, stock: [...s.waste].reverse(), waste: [] };
    const k = Math.min(s.draw, s.stock.length);
    return {
      ...s,
      stock: s.stock.slice(0, -k),
      waste: [...s.waste, ...s.stock.slice(-k).reverse()],
    };
  }
  const { from, n, to } = readMove(m),
    cards = lifted(s, from, n)!;
  const x: Solitaire = {
    ...s,
    tab: [...s.tab],
    down: [...s.down],
    up: [...s.up],
  };
  if (from === "w") x.waste = s.waste.slice(0, -1);
  else if (from[0] === "f") x.up[+from[1]]--;
  else {
    const i = +from;
    x.tab[i] = s.tab[i].slice(0, -n);
    if (x.tab[i].length && x.down[i] === x.tab[i].length) x.down[i]--; // kartu tertutup teratas dibuka
  }
  if (to === "f") x.up[suit(cards[0])]++;
  else x.tab[+to] = [...x.tab[+to], ...cards];
  return x;
}
export const replay = (seed: number, draw: Draw, moves: Move[]) =>
  moves.reduce(apply, deal(seed, draw));
export const won = (s: Solitaire) => s.up.every((n) => n === 13);

/** Tujuan terbaik kalau kartunya cuma diketuk */
export function tapTo(s: Solitaire, from: Pile, n: number): Move | null {
  const all = ["f", ..."0123456"]
    .map((to) => mv(from, n, to))
    .filter((m) => legal(s, m));
  const good = all.filter((m) => !m.endsWith("f") && s.tab[+m.at(-1)!].length);
  // Raja yang sudah di dasar kolom tidak perlu pindah ke kolom kosong lain
  const king =
    from !== "w" && from[0] !== "f" && n === s.tab[+from].length
      ? []
      : all.filter((m) => !m.endsWith("f") && !s.tab[+m.at(-1)!].length);
  return all.find((m) => m.endsWith("f")) ?? good[0] ?? king[0] ?? null;
}

/** Semua kartu sudah terbuka: sisanya bisa diselesaikan otomatis */
export const canFinish = (s: Solitaire) =>
  !won(s) &&
  s.down.every((n) => !n) &&
  (s.draw === 1 || !(s.stock.length + s.waste.length));
export const finishStep = (s: Solitaire): Move =>
  ["w", ..."0123456"].map((p) => mv(p, 1, "f")).find((m) => legal(s, m)) ?? "d";

/** Langkah yang dicoba pencari jalan. Tiap langkah boleh didahului beberapa kali buka tumpukan.
 *  `full`: ikutkan juga langkah yang jarang berguna (memecah barisan, menurunkan kartu), untuk memastikan benar-benar buntu */
function tries(s: Solitaire, full = false): Move[][] {
  const out: Move[][] = [],
    low = [Math.min(s.up[1], s.up[3]), Math.min(s.up[0], s.up[2])];
  // Kartu yang tidak akan dibutuhkan lagi di kolom langsung naik
  const safe = (c: number) =>
    s.up[suit(c)] === rank(c) && rank(c) <= low[black(c)] + 1;
  for (let i = 0; i < 7; i++) {
    const c = s.tab[i].at(-1);
    if (c === undefined) continue;
    if (safe(c)) return [[mv(String(i), 1, "f")]];
    if (s.up[suit(c)] === rank(c)) out.push([mv(String(i), 1, "f")]);
  }
  const empty = s.tab.findIndex((t) => !t.length);
  const targets = (c: number) =>
    s.tab
      .map((t, i) =>
        (t.length ? legalOn(t.at(-1)!, c) : i === empty && rank(c) === 12)
          ? i
          : -1,
      )
      .filter((i) => i >= 0);
  for (let i = 0; i < 7; i++) {
    const t = s.tab[i],
      open = t.length - s.down[i];
    for (let n = open; n > 0; n--) {
      const c = t[t.length - n];
      if (n === t.length && rank(c) === 12) continue;
      // Memecah barisan hanya berguna kalau kartu di bawahnya jadi bisa naik
      if (n < open && !full) {
        const under = t[t.length - n - 1];
        if (s.up[suit(under)] !== rank(under)) continue;
      }
      for (const to of targets(c))
        if (to !== i) out.push([mv(String(i), n, String(to))]);
    }
  }
  if (full)
    for (let k = 0; k < 4; k++)
      if (s.up[k])
        for (const to of targets((s.up[k] - 1) * 4 + k))
          out.push([mv(`f${k}`, 1, String(to))]);
  const total = s.stock.length + s.waste.length,
    seen = new Set<number>();
  let x = s;
  const lead: Move[] = [];
  for (let k = 0; total && k <= 2 * Math.ceil(total / s.draw) + 2; k++) {
    const c = x.waste.at(-1);
    if (c !== undefined && !seen.has(c)) {
      seen.add(c);
      if (s.up[suit(c)] === rank(c)) {
        const m = [...lead, mv("w", 1, "f")];
        if (safe(c) && s.draw === 1) return [m];
        out.push(m);
      }
      for (const to of targets(c)) out.push([...lead, mv("w", 1, String(to))]);
    }
    x = apply(x, "d");
    lead.push("d");
  }
  return out;
}
const legalOn = (top: number, c: number) =>
  rank(top) === rank(c) + 1 && black(top) !== black(c);

const keyOf = (s: Solitaire) =>
  s.tab
    .map((t, i) => `${s.down[i]}.${t.join(",")}`)
    .sort()
    .join("|") +
  "/" +
  s.up.join() +
  "/" +
  (s.draw === 1 ? "" : s.waste.length);
/** Makin kecil makin dekat menang */
const far = (s: Solitaire) => {
  let v =
    -s.up.reduce((a, b) => a + b) * 2 + (s.stock.length + s.waste.length) * 1.5;
  s.down.forEach((d, i) => {
    v += d * 6 + (s.tab[i].length ? 0 : -3);
  });
  // Kartu kecil yang tertimbun barisan terbuka memperlambat
  for (const t of s.tab)
    for (let i = 0; i < t.length; i++)
      for (let j = i + 1; j < t.length; j++)
        if (
          suit(t[i]) === suit(t[j]) ? t[i] < t[j] : rank(t[i]) < rank(t[j]) - 2
        ) {
          v += 0.7;
          break;
        }
  return v;
};

/** Mencari jalan menang. `stuck` = semua kemungkinannya sudah habis dicoba. */
export function search(
  s: Solitaire,
  limit: number,
  full = false,
): { path: Move[] | null; stuck: boolean } {
  type Node = { s: Solitaire; up: Node | null; by: Move[] };
  const heap: { v: number; n: Node }[] = [],
    seen = new Set([keyOf(s)]);
  const push = (v: number, n: Node) => {
    let i = heap.push({ v, n }) - 1;
    while (i) {
      const p = (i - 1) >> 1;
      if (heap[p].v <= heap[i].v) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        let k = i * 2 + 1;
        if (k >= heap.length) break;
        if (heap[k + 1]?.v < heap[k].v) k++;
        if (heap[i].v <= heap[k].v) break;
        [heap[k], heap[i]] = [heap[i], heap[k]];
        i = k;
      }
    }
    return top.n;
  };
  push(far(s), { s, up: null, by: [] });
  for (let n = 0; heap.length; n++) {
    if (n >= limit) return { path: null, stuck: false };
    const at = pop();
    if (won(at.s)) {
      const path: Move[][] = [];
      for (let x: Node | null = at; x; x = x.up) path.unshift(x.by);
      return { path: path.flat(), stuck: false };
    }
    for (const by of tries(at.s, full)) {
      const x = by.reduce(apply, at.s),
        k = keyOf(x);
      if (seen.has(k)) continue;
      seen.add(k);
      push(far(x) + by.length * 0.05, { s: x, up: at, by });
    }
  }
  return { path: null, stuck: true };
}

/** Petunjuk: `plan` = rencana sampai menang kalau ketemu. Kalau tidak, langkah yang paling masuk akal. */
export function hint(
  s: Solitaire,
  limit = 6000,
): { plan: Move[]; sure: boolean } | null {
  let { path, stuck } = search(s, limit);
  if (stuck) ({ path, stuck } = search(s, limit, true));
  if (path) return { plan: path, sure: true };
  if (stuck) return null;
  const t = tries(s)
    .sort((a, b) => far(b.reduce(apply, s)) - far(a.reduce(apply, s)))
    .at(-1);
  return t ? { plan: t, sure: false } : null;
}
