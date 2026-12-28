// Matematika mahjong. Pure. Jenis ubin 0-33:
// 0-8 karakter, 9-17 lingkaran, 18-26 bambu, 27-30 angin T S B U, 31-33 naga merah, hijau, putih.
export const suitOf = (k: number) => (k >= 27 ? 3 : Math.floor(k / 9));
export const counts = (kinds: number[]) => {
  const c = new Array<number>(34).fill(0);
  for (const k of kinds) c[k]++;
  return c;
};

/** tabel[pakaiPasangan][jumlahSet] = calon set terbanyak, -1 = mustahil */
type Table = number[][];
const memo = new Map<string, Table>();

function table(c: number[], runs: boolean): Table {
  const key = c.join("") + (runs ? "r" : "h");
  const hit = memo.get(key);
  if (hit) return hit;
  const best: Table = [
    [-1, -1, -1, -1, -1],
    [-1, -1, -1, -1, -1],
  ];
  const go = (i: number, sets: number, part: number, pair: number) => {
    while (i < c.length && !c[i]) i++;
    if (i >= c.length) {
      if (sets <= 4 && part > best[pair][sets]) best[pair][sets] = part;
      return;
    }
    const take = (js: number[], ds: number, dp: number, dh: number) => {
      for (const j of js) c[j]--;
      go(i, sets + ds, part + dp, pair + dh);
      for (const j of js) c[j]++;
    };
    if (c[i] >= 3) take([i, i, i], 1, 0, 0);
    if (c[i] >= 2) {
      if (!pair) take([i, i], 0, 0, 1);
      take([i, i], 0, 1, 0);
    }
    if (runs) {
      if (c[i + 1] && c[i + 2]) take([i, i + 1, i + 2], 1, 0, 0);
      if (c[i + 1]) take([i, i + 1], 0, 1, 0);
      if (c[i + 2]) take([i, i + 2], 0, 1, 0);
    }
    take([i], 0, 0, 0);
  };
  go(0, 0, 0, 0);
  if (memo.size > 200_000) memo.clear();
  memo.set(key, best);
  return best;
}

/** Jarak ke tangan jadi: -1 = menang, 0 = tinggal satu ubin. */
export function shanten(c: number[], melds: number): number {
  let dp: Table = [
    [0, -1, -1, -1, -1],
    [-1, -1, -1, -1, -1],
  ];
  for (let s = 0; s < 4; s++) {
    const t = table(c.slice(s * 9, s === 3 ? 34 : s * 9 + 9), s < 3);
    const next: Table = [
      [-1, -1, -1, -1, -1],
      [-1, -1, -1, -1, -1],
    ];
    for (let h = 0; h < 2; h++)
      for (let n = 0; n < 5; n++)
        if (dp[h][n] >= 0)
          for (let h2 = 0; h + h2 < 2; h2++)
            for (let m = 0; n + m < 5; m++)
              if (t[h2][m] >= 0)
                next[h + h2][n + m] = Math.max(
                  next[h + h2][n + m],
                  dp[h][n] + t[h2][m],
                );
    dp = next;
  }
  let best = 8;
  for (let h = 0; h < 2; h++)
    for (let n = 0; n + melds < 5; n++)
      if (dp[h][n] >= 0) {
        const sets = n + melds;
        best = Math.min(best, 8 - 2 * sets - Math.min(dp[h][n], 4 - sets) - h);
      }
  if (!melds) {
    const pairs = c.filter((x) => x >= 2).length,
      kinds = c.filter(Boolean).length;
    best = Math.min(best, 6 - pairs + Math.max(0, 7 - kinds));
  }
  return best;
}
export const isWin = (kinds: number[], melds: number) =>
  kinds.length + melds * 3 === 14 && shanten(counts(kinds), melds) === -1;

/** Jenis ubin yang membuat 13 ubin ini jadi. */
export function waits(kinds: number[], melds: number): number[] {
  const c = counts(kinds);
  if (shanten(c, melds) !== 0) return [];
  return c.flatMap((n, k) => {
    if (n >= 4) return [];
    c[k]++;
    const ok = shanten(c, melds) === -1;
    c[k]--;
    return ok ? [k] : [];
  });
}

export interface MeldLike {
  type: "chi" | "pon" | "kan";
  kinds: number[];
  open: boolean;
}
/** Pola yang dihitung. Menang selalu sah walau tanpa pola (1 fan dasar). */
export function fans(
  kinds: number[],
  melds: MeldLike[],
  self: boolean,
  wind: number,
): { name: string; fan: number }[] {
  const out = [{ name: "Menang", fan: 1 }];
  const add = (ok: boolean, name: string, fan: number) => {
    if (ok) out.push({ name, fan });
  };
  const c = counts(kinds);
  const all = [...kinds, ...melds.flatMap((m) => m.kinds)];
  const closed = melds.every((m) => !m.open);
  const triple = (k: number) =>
    c[k] >= 3 || melds.some((m) => m.type !== "chi" && m.kinds[0] === k);
  const pairs7 = !melds.length && c.filter((x) => x === 2).length === 7;
  const suits = new Set(all.map(suitOf));
  add(self, "Ambil sendiri", 1);
  add(closed, "Tangan tertutup", 1);
  add(triple(31), "Naga merah", 1);
  add(triple(32), "Naga hijau", 1);
  add(triple(33), "Naga putih", 1);
  add(triple(27 + wind), "Angin kursi", 1);
  add(pairs7, "Tujuh pasang", 4);
  add(
    !pairs7 &&
      c.every((x) => x !== 1 && x !== 4) &&
      c.filter((x) => x === 2).length === 1 &&
      melds.every((m) => m.type !== "chi"),
    "Semua kembar tiga",
    3,
  );
  if (suits.size === 1)
    add(
      true,
      suits.has(3) ? "Semua huruf" : "Satu jenis",
      suits.has(3) ? 10 : 6,
    );
  else add(suits.size === 2 && suits.has(3), "Satu jenis dan huruf", 3);
  return out;
}
