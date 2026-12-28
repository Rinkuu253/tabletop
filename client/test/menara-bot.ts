// Pemain otomatis untuk mengukur keseimbangan Menara Kartu. `fav`: kombinasi yang dikejar, null = bebas.
import {
  SAKTI,
  type DekId,
  type SaktiId,
} from "../src/sendiri/games/menara/data";
import * as M from "../src/sendiri/games/menara/rules";
import { seeded } from "./acak";

export interface Style {
  fav?: number[];
  swap?: boolean;
  shop?: boolean;
}
/** Kandidat susunan yang masuk akal, tanpa mencoba semua kemungkinan */
function plays(run: M.Run): number[][] {
  const cards = run.hand
    .map((id) => M.cardOf(run, id))
    .sort((a, b) => b.r - a.r);
  const out: number[][] = [],
    by = new Map<number, M.Card[]>();
  for (const c of cards) by.set(c.r, [...(by.get(c.r) ?? []), c]);
  const sets = [...by.values()]
    .filter((g) => g.length > 1)
    .sort((a, b) => b.length - a.length || b[0].r - a[0].r);
  const ids = (cs: M.Card[]) => cs.map((c) => c.id);
  out.push(ids(cards.slice(0, 1)), ids(cards.slice(0, 5)));
  for (const g of sets) {
    out.push(ids(g.slice(0, 5)), ids(g.slice(0, 2)), ids(g.slice(0, 3)));
    for (const h of sets)
      if (h !== g)
        out.push(
          ids([...g.slice(0, 3), ...h.slice(0, 2)]),
          ids([...g.slice(0, 2), ...h.slice(0, 2)]),
        );
  }
  const need = M.has(run, "pintas") ? 4 : 5;
  for (const s of [0, 1, 2, 3]) {
    const f = cards.filter((c) => c.s === s || c.m === "karet");
    if (f.length >= need) out.push(ids(f.slice(0, 5)), ids(f.slice(-5)));
  }
  const uniq = [...by.values()].map((g) => g[0]);
  if (uniq[0]?.r === 14) uniq.push(uniq[0]);
  for (let i = 0; i + need <= uniq.length; i++)
    for (const n of [5, need]) {
      const w = uniq.slice(i, i + n);
      if (new Set(w).size === w.length && w.length === n) out.push(ids(w));
    }
  if (run.badai === "inspeksi" || M.has(run, "ikut") || M.has(run, "pelangi"))
    for (const x of [...out])
      if (x.length < 5)
        out.push([
          ...x,
          ...ids(cards.filter((c) => !x.includes(c.id))).slice(0, 5 - x.length),
        ]);
  return out.filter((x) => x.length && !M.blocked(run, x));
}
export function best(run: M.Run): { ids: number[]; s: M.Score } | null {
  let top: { ids: number[]; s: M.Score } | null = null;
  const seen = new Set<string>();
  for (const ids of plays(run)) {
    const k = ids.join();
    if (seen.has(k)) continue;
    seen.add(k);
    const s = M.score(run, ids);
    if (!top || s.tinggi > top.s.tinggi) top = { ids, s };
  }
  return top;
}
/** Kartu yang layak disimpan untuk tiap rencana */
function keeps(run: M.Run, fav?: number[]): number[][] {
  const cards = run.hand
      .map((id) => M.cardOf(run, id))
      .sort((a, b) => b.r - a.r),
    out: number[][] = [];
  const all = (cs: M.Card[]) => out.push(cs.map((c) => c.id));
  const pairs = cards.filter((c) => cards.some((d) => d !== c && d.r === c.r));
  if (!fav || fav.some((f) => [1, 2, 3, 6, 7, 9].includes(f))) {
    all(pairs);
    const hi = pairs.filter((c) => c.r === pairs[0].r);
    all(hi);
  }
  if (!fav || fav.includes(5) || fav.includes(8))
    for (const s of [0, 1, 2, 3]) {
      const f = cards.filter((c) => c.s === s || c.m === "karet");
      if (f.length >= 3) all(f);
    }
  if (!fav || fav.includes(4) || fav.includes(8))
    for (let lo = 1; lo <= 10; lo++) {
      const got = new Map<number, M.Card>();
      for (const c of cards)
        for (const r of c.r === 14 ? [14, 1] : [c.r])
          if (r >= lo && r < lo + 5) got.set(r, c);
      if (got.size >= 3) all([...got.values()]);
    }
  if (!out.length) all(cards.slice(0, 3));
  return out;
}
const copy = <T>(x: T): T => structuredClone(x);
function bestSwap(
  run: M.Run,
  rng: () => number,
  fav?: number[],
): { drop: number[]; mean: number } | null {
  let top: { drop: number[]; mean: number } | null = null;
  for (const keep of keeps(run, fav)) {
    const drop = run.hand
      .filter((i) => !keep.includes(i))
      .sort((a, b) => M.cardOf(run, a).r - M.cardOf(run, b).r)
      .slice(0, 5);
    if (!drop.length) continue;
    let sum = 0;
    const N = 5;
    for (let i = 0; i < N; i++) {
      const pile = [...run.pile];
      for (let j = 0; j < 5 && j < pile.length; j++) {
        const k = j + Math.floor(rng() * (pile.length - j));
        [pile[j], pile[k]] = [pile[k], pile[j]];
      }
      const sim = {
        ...run,
        hand: [
          ...run.hand.filter((x) => !drop.includes(x)),
          ...pile.slice(0, drop.length),
        ],
        swapped: true,
      };
      sum += best(sim)?.s.tinggi ?? 0;
    }
    if (!top || sum / N > top.mean) top = { drop, mean: sum / N };
  }
  return top;
}
/** Kira-kira sekuat apa susunan sekarang: rata-rata lantai terbaik dari beberapa tangan acak, dengan jumlah susun ikut dihitung */
function power(run: M.Run, fav?: number[]): number {
  const rng = seeded(77);
  let sum = 0;
  const N = 14;
  for (let i = 0; i < N; i++) {
    const ids = run.deck.map((c) => c.id),
      size = M.handSize(run) + 3;
    for (let j = 0; j < size; j++) {
      const k = j + Math.floor(rng() * (ids.length - j));
      [ids[j], ids[k]] = [ids[k], ids[j]];
    }
    const floors: M.Floor[] =
      i % 3 === 0
        ? []
        : [
            {
              combo: fav?.[0] ?? M.favourite(run),
              kokoh: (i % 3) - 1,
              goyah: false,
              tinggi: 0,
            },
          ];
    const sim: M.Run = {
      ...run,
      phase: "main",
      badai: null,
      hand: ids.slice(0, size),
      pile: ids.slice(size),
      floors,
      susun: (i % 4) + 1,
      swapped: true,
      koin: Math.min(run.koin, 14),
    };
    const b = best(sim);
    sum += Math.sqrt(
      (b?.s.tinggi ?? 0) * (fav && b && !fav.includes(b.s.combo) ? 0.6 : 1),
    );
  }
  return (sum / N) ** 2;
}
const EXTRA: Partial<Record<SaktiId, number>> = {
  lembur: 1.25,
  kopi: 1.12,
  rak: 1.12,
  bukukas: 1.12,
  pemulung: 1.1,
  rayap: 1.12,
  kontrak: 1.1,
  bertuah: 1.3,
  naga: 0.75,
  undur: 1.05,
  monumen: 1.25,
  sulap: 1.05,
  bolakaca: 1,
  pantang: 0.9,
};
function worthIt(run: M.Run, w: M.Ware, now: number, style: Style): number {
  const sim: M.Run = {
    ...run,
    sakti: [...run.sakti],
    denah: [...run.denah],
    deck: [...run.deck],
  };
  if (w.t === "sakti") {
    sim.sakti.push({ id: 9999, k: w.k, n: SAKTI[w.k].n ?? 0, paid: 0 });
    return (power(sim, style.fav) / now) * (EXTRA[w.k] ?? 1);
  }
  if (w.t === "denah") {
    sim.denah[w.k]++;
    return power(sim, style.fav) / now;
  }
  if (w.t === "kartu")
    return w.m === "baja" || w.m === "kaca" || w.m === "akar" ? 1.04 : 1;
  if (w.t === "izin")
    return {
      slot: 1.4,
      susun: 1.4,
      tangan: 1.2,
      tukar: 1.15,
      diskon: 1.1,
      bunga: 1.05,
      denah: 1.25,
      tas: 1,
    }[w.k];
  return 1.03;
}
function shop(run: M.Run, rng: () => number, style: Style) {
  for (let turn = 0; turn < 12; turn++) {
    const now = power(run, style.fav);
    const deals = run.shop.map((w, i) => ({
      w,
      i,
      v: w.sold ? 0 : worthIt(run, w, now, style),
    }));
    // Penuh: ganti kartu sakti yang paling lemah kalau yang baru jauh lebih baik
    if (run.sakti.length >= M.slots(run)) {
      const up = deals
        .filter((d) => d.w.t === "sakti")
        .sort((a, b) => b.v - a.v)[0];
      const loss = run.sakti
        .map((x) => ({
          x,
          v:
            (now /
              power(
                { ...run, sakti: run.sakti.filter((y) => y !== x) },
                style.fav,
              )) *
            (EXTRA[x.k] ?? 1),
        }))
        .sort((a, b) => a.v - b.v)[0];
      if (
        up &&
        loss &&
        up.v > loss.v * 1.12 &&
        run.koin + M.resale(loss.x) >= M.price(run, up.w)
      ) {
        M.sell(run, loss.x.id);
        M.buy(run, up.i);
        continue;
      }
    }
    const ok = deals
      .filter(
        (d) =>
          !M.cannotBuy(run, d.w) &&
          d.v >
            (d.w.t === "sakti" ? (run.sakti.length < 3 ? 1.02 : 1.06) : 1.03) &&
          (d.w.t !== "alat" || run.koin > 8),
      )
      .sort(
        (a, b) => (b.v - 1) / M.price(run, b.w) - (a.v - 1) / M.price(run, a.w),
      )[0];
    if (ok) {
      M.buy(run, ok.i);
      order(run);
      continue;
    }
    if (
      run.koin >= 12 + M.rerollCost(run) + (run.tingkat < 3 ? 5 : 0) &&
      run.reroll < 5
    ) {
      M.reroll(run);
      continue;
    }
    break;
  }
  order(run);
}
/** Yang mengalikan ditaruh paling kanan */
function order(run: M.Run) {
  const mult = (k: SaktiId) => (/dikali/.test(SAKTI[k].about) ? 1 : 0);
  run.sakti.sort((a, b) => mult(a.k) - mult(b.k));
}
function tools(run: M.Run, style: Style) {
  for (let i = run.alat.length - 1; i >= 0; i--) {
    const k = run.alat[i],
      cards = run.hand.map((id) => M.cardOf(run, id)).sort((a, b) => b.r - a.r);
    const plain = cards.filter((c) => !c.m),
      flat = [...cards].reverse().filter((c) => !c.m);
    const pick: Record<string, number[]> = {
      palu: flat.slice(0, 3).map((c) => c.id),
      semen: plain.slice(0, 2).map((c) => c.id),
      las: plain.slice(0, 2).map((c) => c.id),
      tungku: plain.slice(0, 2).map((c) => c.id),
      sepuh: plain.slice(0, 2).map((c) => c.id),
      getah: plain.slice(0, 3).map((c) => c.id),
      bibit: flat.slice(0, 2).map((c) => c.id),
      dongkrak: flat.slice(0, 3).map((c) => c.id),
      fotokopi: cards.slice(0, 1).map((c) => c.id),
      cetakan: [cards[0]?.id, cards.at(-1)!.id],
      kuas: [
        ...(style.fav?.includes(5)
          ? cards.filter((c) => c.s === cards[0].s).slice(0, 1)
          : cards.slice(0, 1)),
        ...flat.slice(0, 3),
      ]
        .map((c) => c.id)
        .filter((x, j, a) => a.indexOf(x) === j),
    };
    const ids = pick[k] ?? [];
    if (!M.cannotUse(run, k, ids)) M.use(run, i, ids);
  }
}
export function playRun(
  seed: number,
  style: Style = {},
  dek: DekId = "biasa",
  cuaca = 0,
  endless = false,
): M.Run {
  const run = M.newRun(seed, dek, cuaca),
    rng = seeded(seed * 31 + 7);
  for (let guard = 0; guard < 3000; guard++) {
    if (run.phase === "kalah" || (run.phase === "menang" && !endless))
      return run;
    if (run.phase === "menang") M.onward(run);
    else if (run.phase === "badai") {
      const bad = ["tinggi", "mogok", "revisi", "bawel", "petir"];
      M.brave(
        run,
        [...run.choice].sort((a, b) => bad.indexOf(a) - bad.indexOf(b))[0],
      );
    } else if (run.phase === "pasar") {
      if (style.shop !== false) shop(run, rng, style);
      if (run.phase === "pasar") M.next(run);
    } else {
      if (run.alat.length) tools(run, style);
      const b = best(run);
      if (style.swap === false) {
        M.play(run, b ? b.ids : run.hand.slice(0, 5));
        continue;
      }
      const left = run.target - run.tinggi;
      if (b && b.s.tinggi >= left) {
        M.play(run, b.ids);
        continue;
      }
      const s = run.tukar > 0 ? bestSwap(run, rng, style.fav) : null;
      if (s && (!b || s.mean > b.s.tinggi * 1.08)) {
        M.swap(run, s.drop);
        continue;
      }
      if (!b) {
        if (run.tukar > 0) {
          M.swap(run, run.hand.slice(0, 5));
          continue;
        }
        return run;
      }
      M.play(run, b.ids);
    }
  }
  throw new Error("permainan tidak selesai");
}
