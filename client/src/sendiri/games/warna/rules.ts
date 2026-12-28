// Sortir Warna: tuang cairan antar tabung sampai tiap tabung satu warna. Semua level sudah dibuktikan bisa selesai
// (tools/level-sortir.ts), dan tesnya memeriksa ulang satu per satu.
import { shuffle } from "../../acak";
import { rng } from "../../save";
import { TRY } from "./levels";

export const CAP = 4,
  COUNT = TRY.length;
export interface Sortir {
  /** Isi tiap tabung dari dasar ke atas */
  tubes: number[][];
  /** Berapa lapis terbawah yang masih tertutup (level misteri) */
  hid: number[];
}
/** "3>5" menuang, "+" menambah satu tabung kosong */
export type Pour = string;

const STEPS = [
  [4, 3],
  [9, 4],
  [21, 5],
  [41, 6],
  [71, 7],
  [111, 8],
  [161, 9],
  [231, 10],
  [321, 11],
];
/** Warna makin banyak, dengan satu level napas di tiap lima level */
export function colorsOf(level: number): number {
  const n = STEPS.find(([until]) => level < until)?.[1] ?? 12;
  return level > 9 && level % 5 === 1 ? n - 1 : n;
}
/** Tiap level kelipatan lima: lapisan bawahnya baru kelihatan setelah yang di atasnya dituang */
export const mystery = (level: number) => level >= 15 && level % 5 === 0;

export function start(level: number, attempt = TRY[level - 1]): Sortir {
  const n = colorsOf(level),
    rnd = rng(level * 7919 + attempt * 104729);
  const all = shuffle(
    Array.from({ length: n * CAP }, (_, i) => Math.floor(i / CAP)),
    rnd,
  );
  const tubes = Array.from({ length: n + 2 }, (_, i) =>
    all.slice(i * CAP, i * CAP + CAP),
  );
  return {
    tubes,
    hid: tubes.map((t) => (mystery(level) ? peek(t, t.length) : 0)),
  };
}
/** Lapisan teratas selalu terbuka, berikut yang sewarna dengannya. `hid`: jumlah yang tertutup sebelumnya */
const peek = (t: number[], hid: number) => Math.min(hid, t.length - run(t));

export const whole = (t: number[]) =>
  t.length === CAP && t.every((c) => c === t[0]);
export const done = (s: Sortir) => s.tubes.every((t) => !t.length || whole(t));
/** Banyak lapis sewarna di atas yang ikut tertuang */
function run(t: number[]): number {
  let n = 0;
  while (n < t.length && t[t.length - 1 - n] === t.at(-1)) n++;
  return n;
}
export function legal(s: Sortir, a: number, b: number): boolean {
  const A = s.tubes[a],
    B = s.tubes[b];
  return (
    a !== b &&
    A.length > 0 &&
    B.length < CAP &&
    !whole(A) &&
    (!B.length || B.at(-1) === A.at(-1))
  );
}
export function apply(s: Sortir, m: Pour): Sortir {
  if (m === "+") return { tubes: [...s.tubes, []], hid: [...s.hid, 0] };
  const [a, b] = m.split(">").map(Number),
    A = s.tubes[a],
    B = s.tubes[b];
  const n = Math.min(run(A), CAP - B.length),
    tubes = [...s.tubes],
    hid = [...s.hid];
  tubes[a] = A.slice(0, -n);
  tubes[b] = [...B, ...A.slice(-n)];
  hid[a] = peek(tubes[a], hid[a]);
  return { tubes, hid };
}
export const replay = (level: number, moves: Pour[]) =>
  moves.reduce(apply, start(level));

/** Tuangan yang ada gunanya, yang paling menjanjikan lebih dulu */
function useful(tubes: number[][]): [number, number][] {
  const out: [number, number, number][] = [],
    empty = tubes.findIndex((t) => !t.length);
  tubes.forEach((A, a) => {
    if (!A.length || whole(A)) return;
    const n = run(A);
    tubes.forEach((B, b) => {
      if (a === b || B.length >= CAP) return;
      if (!B.length) {
        if (b === empty && n < A.length) out.push([a, b, n - 10]);
        return;
      }
      if (B.at(-1) !== A.at(-1)) return;
      const fit = n <= CAP - B.length;
      out.push([
        a,
        b,
        (n === A.length ? 6 : 0) +
          (run(B) === B.length ? 4 : 0) +
          (fit ? 3 : -4) +
          B.length,
      ]);
    });
  });
  return out.sort((x, y) => y[2] - x[2]).map(([a, b]) => [a, b]);
}
/** Masih ada tuangan yang mengubah sesuatu? */
export const stuck = (s: Sortir) =>
  !done(s) &&
  !s.tubes.some((A, a) =>
    s.tubes.some(
      (B, b) => legal(s, a, b) && (B.length > 0 || run(A) < A.length),
    ),
  );

/** Jalan sampai selesai; null = tidak ada; undefined = belum ketemu dalam batas `limit` */
export function solve(s: Sortir, limit = 60000): Pour[] | null | undefined {
  const seen = new Set<string>(),
    path: Pour[] = [];
  let left = limit;
  const key = (t: number[][]) =>
    t
      .map((x) => x.map((c) => String.fromCharCode(97 + c)).join(""))
      .sort()
      .join();
  const go = (x: Sortir): boolean => {
    if (done(x)) return true;
    const k = key(x.tubes);
    if (seen.has(k) || left-- <= 0) return false;
    seen.add(k);
    for (const [a, b] of useful(x.tubes)) {
      path.push(`${a}>${b}`);
      if (go(apply(x, path.at(-1)!))) return true;
      path.pop();
    }
    return false;
  };
  if (go({ tubes: s.tubes, hid: s.tubes.map(() => 0) })) return path;
  return left <= 0 ? undefined : null;
}
