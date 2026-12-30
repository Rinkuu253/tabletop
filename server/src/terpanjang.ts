/**
 * Jalur terpanjang: berjalan sejauh mungkin tanpa melewati ruas yang sama dua kali.
 *
 * Mencoba semua kemungkinan cepat untuk jalur yang bercabang, tapi jumlahnya
 * meledak kalau jalurnya rapat dan banyak putarannya (150 ruas bisa bertahun-tahun).
 * Jadi pencarian penuh dibatasi; sisanya diperbaiki sepotong demi sepotong.
 */
export type Link = readonly [e: number, a: number, b: number];
/** Titik awal dan ruas-ruas yang dilalui berurutan */
export interface Trail {
  from: number;
  edges: number[];
}

/** Langkah pencarian penuh, lalu langkah untuk tiap potongan */
const FULL = 40_000,
  PART = 600,
  WINDOW = 14;

/**
 * @param links ruas milik pemain
 * @param stop titik yang tidak bisa dilewati (kampung lawan), cuma bisa jadi ujung
 * @param seed jalur terpanjang sebelumnya, supaya menambah ruas tidak pernah memendekkannya
 */
export function longestTrail(
  links: readonly Link[],
  stop: (v: number) => boolean,
  seed?: Trail,
): Trail {
  const at = new Map<number, Link[]>();
  for (const l of links)
    for (const v of [l[1], l[2]]) at.set(v, [...(at.get(v) ?? []), l]);
  const used = new Set<number>(),
    other = (l: Link, v: number) => (l[1] === v ? l[2] : l[1]);
  let left = 0;
  /** Jalan terpanjang dari satu titik lewat ruas yang belum dipakai; `to` kalau ujungnya harus di situ */
  const search = (from: number, to?: number): number[] | null => {
    let top: number[] | null = to === undefined || to === from ? [] : null;
    const path: number[] = [],
      go = (v: number) => {
        if (left-- <= 0) return;
        if ((to === undefined || v === to) && path.length > (top?.length ?? -1))
          top = [...path];
        if (path.length && stop(v)) return;
        for (const l of at.get(v) ?? []) {
          if (used.has(l[0])) continue;
          used.add(l[0]);
          path.push(l[0]);
          go(other(l, v));
          path.pop();
          used.delete(l[0]);
        }
      };
    go(from);
    return top;
  };

  let best: Trail = { from: links[0]?.[1] ?? -1, edges: [] },
    full = true;
  const share = Math.ceil(FULL / Math.max(1, at.size));
  let budget = FULL;
  for (const v of at.keys()) {
    // Yang bercabang saja selesai jauh sebelum jatahnya habis
    left = Math.max(share, budget - share * at.size);
    const was = left,
      edges = search(v)!;
    if (left < 0) full = false;
    budget -= was - Math.max(0, left);
    if (edges.length > best.edges.length) best = { from: v, edges };
  }
  if (full) return best;

  const byId = new Map(links.map((l) => [l[0], l]));
  if (seed && seed.edges.length > best.edges.length && valid(seed)) best = seed;
  function valid(t: Trail) {
    let v = t.from;
    return t.edges.every((e, i) => {
      const l = byId.get(e);
      if (!l || (l[1] !== v && l[2] !== v) || (i > 0 && stop(v))) return false;
      v = other(l, v);
      return true;
    });
  }

  // Ganti tiap potongan pendek dengan jalan memutar yang lebih panjang, sampai tidak ada lagi
  let still = 0;
  while (still < 2) {
    let again = false;
    for (let i = 0; i <= best.edges.length; i++) {
      const points = [best.from];
      for (const e of best.edges)
        points.push(other(byId.get(e)!, points[points.length - 1]));
      const j = Math.min(best.edges.length, i + WINDOW),
        tail = j === best.edges.length;
      used.clear();
      best.edges.forEach((e, k) => (k < i || k >= j) && used.add(e));
      left = PART;
      const mid =
        i > 0 && stop(points[i])
          ? null
          : search(points[i], tail ? undefined : points[j]);
      if (mid && mid.length > j - i) {
        best = {
          from: best.from,
          edges: [...best.edges.slice(0, i), ...mid, ...best.edges.slice(j)],
        };
        again = true;
      }
    }
    // Lalu dari arah sebaliknya, supaya ujung yang satu lagi ikut memanjang
    let end = best.from;
    for (const e of best.edges) end = other(byId.get(e)!, end);
    best = { from: end, edges: [...best.edges].reverse() };
    still = again ? 0 : still + 1;
  }
  return best;
}
