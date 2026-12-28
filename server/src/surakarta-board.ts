// Papan Surakarta: 6x6 titik dengan lingkaran di keempat sudut. Dipakai server dan client. Titik = y * 6 + x.

export const SIZE = 6;
export const xy = (p: number): [number, number] => [
  p % SIZE,
  Math.floor(p / SIZE),
];
const at = (x: number, y: number) => y * SIZE + x;

/** Satu titik di lintasan; loop = sebelum sampai di sini lewat lingkaran sudut itu */
export interface Stop {
  p: number;
  loop?: { cx: number; cy: number; r: number };
}
/** Dua lintasan makan: lingkaran kecil (garis kedua) dan lingkaran besar (garis ketiga). Tiap lintasan memutar */
export const TRACKS: Stop[][] = [1, 2].map((r) => {
  const n = SIZE - 1,
    line = (f: (i: number) => number, cx: number, cy: number) =>
      Array.from({ length: SIZE }, (_, i): Stop =>
        i ? { p: f(i) } : { p: f(0), loop: { cx, cy, r } },
      );
  return [
    ...line((i) => at(i, r), 0, 0),
    ...line((i) => at(n - r, i), n, 0),
    ...line((i) => at(n - i, n - r), n, n),
    ...line((i) => at(r, n - i), 0, n),
  ];
});

/** 0 kosong, 1 atau 2 = bidak pihak itu (pihak 1 mulai di bawah) */
export type Cells = number[];
/** route = lintasan makan, dari titik asal sampai mangsanya */
export interface SurakartaMove {
  from: number;
  to: number;
  route: Stop[] | null;
}

export const start = (): Cells =>
  Array.from({ length: SIZE * SIZE }, (_, p) => (p >= 24 ? 1 : p < 12 ? 2 : 0));
const AROUND = [-1, 0, 1]
  .flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy]))
  .filter(([dx, dy]) => dx || dy);
export const NEXT: number[][] = Array.from({ length: SIZE * SIZE }, (_, p) => {
  const [x, y] = xy(p);
  return AROUND.flatMap(([dx, dy]) =>
    x + dx >= 0 && x + dx < SIZE && y + dy >= 0 && y + dy < SIZE
      ? [at(x + dx, y + dy)]
      : [],
  );
});

/** Di lintasan mana dan urutan ke berapa tiap titik dilewati, supaya tidak dicari berulang-ulang */
const PASSES: [Stop[], number][][] = Array.from(
  { length: SIZE * SIZE },
  (_, p) =>
    TRACKS.flatMap((t) =>
      t.flatMap((s, i): [Stop[], number][] => (s.p === p ? [[t, i]] : [])),
    ),
);
/** Sama dengan captures(), tapi cuma menjawab ada atau tidak; dipakai bot saat menimbang ribuan posisi */
export function canEat(cells: Cells, from: number): boolean {
  const me = cells[from];
  for (const [track, i] of PASSES[from]) {
    const n = track.length;
    for (let dir = -1; dir <= 1; dir += 2) {
      let looped = false;
      for (let k = 1, j = i; k < n; k++) {
        const before = j;
        j = (j + dir + n) % n;
        if (track[dir === 1 ? j : before].loop) looped = true;
        const to = track[j].p,
          c = cells[to];
        if (to === from || !c) continue;
        if (c !== me && looped) return true;
        break;
      }
    }
  }
  return false;
}

/** Makan: meluncur di lintasan lewat paling sedikit satu lingkaran, tanpa melompati siapa pun, lalu mendarat di lawan */
export function captures(cells: Cells, from: number): SurakartaMove[] {
  const me = cells[from],
    out = new Map<number, SurakartaMove>();
  for (const track of TRACKS) {
    const n = track.length;
    track.forEach((stop, i) => {
      if (stop.p !== from) return;
      for (const dir of [1, -1]) {
        const route: Stop[] = [{ p: from }];
        let looped = false;
        for (let k = 1; k < n; k++) {
          const j = (((i + dir * k) % n) + n) % n,
            to = track[j].p;
          // Lingkarannya ada di antara titik ini dan sebelumnya
          const loop = dir === 1 ? track[j].loop : track[(j + 1) % n].loop;
          if (loop) looped = true;
          route.push({ p: to, loop });
          // Titik asal sudah ditinggalkan, jadi boleh dilewati
          if (to === from || !cells[to]) continue;
          if (
            cells[to] !== me &&
            looped &&
            (!out.has(to) || out.get(to)!.route!.length > route.length)
          )
            out.set(to, { from, to, route: [...route] });
          break;
        }
      }
    });
  }
  return [...out.values()];
}
export const steps = (cells: Cells, from: number): SurakartaMove[] =>
  NEXT[from]
    .filter((to) => !cells[to])
    .map((to) => ({ from, to, route: null }));
export function moves(cells: Cells, side: number): SurakartaMove[] {
  const eat: SurakartaMove[] = [],
    walk: SurakartaMove[] = [];
  cells.forEach((c, p) => {
    if (c === side) {
      eat.push(...captures(cells, p));
      walk.push(...steps(cells, p));
    }
  });
  return [...eat, ...walk];
}
