// Papan Macanan: kotak 5x5 berdiagonal dengan dua segitiga "gunung" di atas dan bawah. Dipakai server dan client.
// y = 0..4 kotaknya, y negatif segitiga atas, y 5..6 segitiga bawah.

export const POINTS: [number, number][] = [];
const INDEX = new Map<string, number>();
const add = (x: number, y: number) => {
  INDEX.set(`${x},${y}`, POINTS.length);
  POINTS.push([x, y]);
};
for (const x of [0, 2, 4]) add(x, -2);
for (const x of [1, 2, 3]) add(x, -1);
for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) add(x, y);
for (const x of [1, 2, 3]) add(x, 5);
for (const x of [0, 2, 4]) add(x, 6);
export const at = (x: number, y: number) => INDEX.get(`${x},${y}`)!;

const run = (x: number, y: number, dx: number, dy: number, n: number) =>
  Array.from({ length: n }, (_, i) => at(x + dx * i, y + dy * i));
/** Semua garis lurus di papan; langkah dan terkaman cuma lewat sini */
export const LINES: number[][] = [
  ...[0, 1, 2, 3, 4].map((y) => run(0, y, 1, 0, 5)),
  ...[0, 1, 3, 4].map((x) => run(x, 0, 0, 1, 5)),
  run(2, -2, 0, 1, 9),
  // Diagonal kotak; yang lewat titik tengah atas atau bawah tersambung lurus ke segitiga
  run(0, 0, 1, 1, 5),
  run(4, 0, -1, 1, 5),
  run(0, -2, 1, 1, 5),
  run(4, -2, -1, 1, 5),
  run(0, 6, 1, -1, 5),
  run(4, 6, -1, -1, 5),
  // Alas dan garis tengah segitiga
  run(0, -2, 2, 0, 3),
  run(1, -1, 1, 0, 3),
  run(1, 5, 1, 0, 3),
  run(0, 6, 2, 0, 3),
];
/** Arah-arah dari tiap titik: barisan titik sampai ujung garisnya */
export const RAYS: number[][][] = POINTS.map((_, p) =>
  LINES.flatMap((l) => {
    const i = l.indexOf(p);
    return i < 0
      ? []
      : [l.slice(i + 1), l.slice(0, i).reverse()].filter((r) => r.length);
  }),
);
export const NEXT: number[][] = RAYS.map((rays) => [
  ...new Set(rays.map((r) => r[0])),
]);

export type Tigers = 1 | 2;
export const SETUP: Record<
  Tigers,
  {
    men: number;
    start: number;
    /** Macan menang kalau sisa orang tinggal segini */ low: number;
    odd: boolean;
  }
> = {
  1: { men: 21, start: 9, low: 13, odd: true },
  2: { men: 8, start: 0, low: 4, odd: false },
};
/** 0 kosong, 1 orang, 2 macan */
export type Cells = number[];
export interface MacananState {
  tigers: Tigers;
  cells: Cells;
  /** Orang yang belum turun ke papan */
  hand: number;
  /** Macan yang belum ditaruh */
  dens: number;
  /** 0 = giliran macan, 1 = giliran orang */
  side: 0 | 1;
}
/** from -1 = menaruh bidak baru; eat = orang yang diterkam */
export interface MacananMove {
  from: number;
  to: number;
  eat: number[];
}

export function start(tigers: Tigers): MacananState {
  const cells: Cells = POINTS.map(() => 0),
    s = SETUP[tigers];
  for (let y = 1; y <= 3; y++)
    for (let x = 1; x <= 3; x++) if (s.start) cells[at(x, y)] = 1;
  return { tigers, cells, hand: s.men - s.start, dens: tigers, side: 0 };
}

/** Terkaman macan di titik `from`: lompati deretan orang yang ganjil (1 macan) atau genap (2 macan), mendarat di titik kosong sesudahnya */
export function pounces(
  cells: Cells,
  from: number,
  odd: boolean,
): MacananMove[] {
  const out: MacananMove[] = [];
  for (const ray of RAYS[from]) {
    let n = 0;
    while (n < ray.length && cells[ray[n]] === 1) n++;
    if (n && n < ray.length && !cells[ray[n]] && n % 2 === (odd ? 1 : 0))
      out.push({ from, to: ray[n], eat: ray.slice(0, n) });
  }
  return out;
}
export function moves(s: MacananState): MacananMove[] {
  const out: MacananMove[] = [],
    { cells } = s,
    empty = () =>
      cells.flatMap((c, to) => (c ? [] : [{ from: -1, to, eat: [] }]));
  if (s.side === 0) {
    if (s.dens) return empty();
    cells.forEach((c, from) => {
      if (c !== 2) return;
      out.push(...pounces(cells, from, SETUP[s.tigers].odd));
      for (const to of NEXT[from])
        if (!cells[to]) out.push({ from, to, eat: [] });
    });
    return out;
  }
  if (s.hand) return empty();
  cells.forEach((c, from) => {
    if (c === 1)
      for (const to of NEXT[from])
        if (!cells[to]) out.push({ from, to, eat: [] });
  });
  return out;
}
/** Mainkan di tempat; hasilnya pembatal */
export function make(s: MacananState, m: MacananMove): () => void {
  const side = s.side,
    man = side === 0 ? 2 : 1;
  if (m.from < 0) {
    if (side === 0) s.dens--;
    else s.hand--;
  } else s.cells[m.from] = 0;
  s.cells[m.to] = man;
  for (const p of m.eat) s.cells[p] = 0;
  s.side = side === 0 ? 1 : 0;
  return () => {
    s.side = side;
    for (const p of m.eat) s.cells[p] = 1;
    s.cells[m.to] = 0;
    if (m.from < 0) {
      if (side === 0) s.dens++;
      else s.hand++;
    } else s.cells[m.from] = man;
  };
}
export const menLeft = (s: MacananState) =>
  s.hand + s.cells.reduce((n, c) => n + (c === 1 ? 1 : 0), 0);
export const trapped = (s: MacananState) =>
  !s.dens &&
  s.cells.every(
    (c, p) =>
      c !== 2 ||
      (NEXT[p].every((q) => s.cells[q]) &&
        !pounces(s.cells, p, SETUP[s.tigers].odd).length),
  );
/** 0 = macan menang, 1 = orang menang, null = belum */
export const champion = (s: MacananState): 0 | 1 | null =>
  menLeft(s) <= SETUP[s.tigers].low ? 0 : trapped(s) ? 1 : null;
