// Capsa banting (Big Two). Pure, sama seperti satu.ts.
import type { BotLevel } from "./bots.js";
import { RuleError, shuffle, type Rng } from "./game.js";
import { beats, evaluate, legalPlays, power, type Combo } from "./combo.js";
import { pickAny, quickRng, slips } from "./ponder.js";
import type { CapsaAction, GameEvent, PCard, Suit } from "./protocol.js";

export const HAND = 13;

export interface CapsaState {
  players: { id: string; hand: PCard[] }[];
  turn: number;
  /** Kombinasi yang harus dikalahkan; null = meja bebas */
  current: Combo | null;
  /** Kombinasi terakhir untuk ditampilkan */
  last: { by: number; combo: Combo } | null;
  /** Sudah lewat, tidak bisa main lagi sampai meja bebas */
  passed: number[];
  must: string | null;
  /** Terisi (dengan juara 1) begitu rondenya selesai */
  winner: number | null;
  /** Kartu 3 yang dibuang di awal ronde pertama, per kursi */
  thrown?: { p: number; cards: PCard[] }[];
  /** Kursi menurut urutan habis; yang terakhir ikut masuk saat ronde selesai */
  done: number[];
  /** Kartu yang sudah keluar; semua orang melihatnya */
  seen: PCard[];
  seq: number;
}

export const deck52 = (): PCard[] =>
  Array.from({ length: 52 }, (_, i) => {
    const rank = 3 + Math.floor(i / 4),
      suit = (i % 4) as Suit;
    return { id: `${rank}-${suit}`, rank, suit };
  });

/** `champ`: kursi juara ronde lalu, yang membuka dengan bebas; tanpa itu pemegang 3 tertinggi */
export function newCapsa(ids: string[], rng: Rng, champ = -1): CapsaState {
  if (ids.length < 2) throw new RuleError("Minimal 2 pemain");
  if (ids.length > 4) throw new RuleError("Capsa maksimal 4 pemain");
  const deck = shuffle(deck52(), rng);
  const players = ids.map((id) => ({
    id,
    hand: deck.splice(0, HAND).sort((a, b) => power(a) - power(b)),
  }));
  // Ronde pertama: pemegang 3 tertinggi (3 sekop kalau terbagi) membuka dengan bebas, dan semua kartu 3 dibuang
  // dulu. Berdua atau bertiga bisa saja tidak ada angka 3 yang terbagi; kalau begitu angka terendah berikutnya
  // yang menunjuk, tanpa ada yang dibuang
  let turn = champ;
  const thrown: { p: number; cards: PCard[] }[] = [];
  if (champ < 0) {
    const dealt = players.flatMap((p) => p.hand),
      low = Math.min(...dealt.map((c) => c.rank)),
      top = dealt
        .filter((c) => c.rank === low)
        .reduce((a, b) => (b.suit > a.suit ? b : a));
    turn = players.findIndex((p) => p.hand.includes(top));
    if (low === 3)
      players.forEach((p, i) => {
        const cards = p.hand.filter((c) => c.rank === 3);
        if (!cards.length) return;
        thrown.push({ p: i, cards });
        p.hand = p.hand.filter((c) => c.rank !== 3);
      });
  }
  return {
    players,
    turn,
    current: null,
    last: null,
    passed: [],
    must: null,
    thrown,
    winner: null,
    done: [],
    // Kartu yang dibuang kelihatan semua orang, jadi bot juga menghitungnya
    seen: thrown.flatMap((t) => t.cards),
    seq: 0,
  };
}

function advance(s: CapsaState, events: GameEvent[]) {
  const n = s.players.length;
  const owner = s.last!.by,
    holds = (i: number) => s.players[i].hand.length > 0;
  const next = (i: number) => {
    do i = (i + 1) % n;
    while (!holds(i));
    return i;
  };
  if (
    s.players.every((_, i) => i === owner || !holds(i) || s.passed.includes(i))
  ) {
    s.passed = [];
    s.current = null;
    // Pemilik meja sudah habis: yang di sebelahnya membuka
    s.turn = holds(owner) ? owner : next(owner);
    events.push({ t: "lead", p: s.players[s.turn].id });
    return;
  }
  do s.turn = next(s.turn);
  while (s.passed.includes(s.turn));
}

export function applyCapsa(
  prev: CapsaState,
  p: number,
  a: CapsaAction,
): { state: CapsaState; events: GameEvent[] } {
  if (prev.winner !== null) throw new RuleError("Ronde sudah selesai");
  if (prev.turn !== p) throw new RuleError("Belum giliran kamu");
  const s: CapsaState = {
    ...prev,
    players: prev.players.map((x) => ({ ...x })),
    passed: [...prev.passed],
    done: [...(prev.done ?? [])],
  };
  const me = s.players[p];
  const events: GameEvent[] = [];

  if (a.t === "pass") {
    if (!s.current) throw new RuleError("Meja bebas, kamu harus main");
    s.passed.push(p);
    events.push({ t: "pass", p: me.id });
  } else {
    const ids = new Set(a.cards);
    const cards = me.hand.filter((c) => ids.has(c.id));
    if (!cards.length || cards.length !== a.cards.length)
      throw new RuleError("Kartu itu tidak ada di tanganmu");
    const combo = evaluate(cards);
    if (!combo) throw new RuleError("Itu bukan kombinasi capsa");
    if (s.must && !ids.has(s.must))
      throw new RuleError("Langkah pertama harus pakai angka 3 tertinggimu");
    if (s.current && combo.cards.length !== s.current.cards.length)
      throw new RuleError(`Harus ${s.current.cards.length} kartu`);
    if (s.current && !beats(combo, s.current))
      throw new RuleError("Kurang tinggi");
    me.hand = me.hand.filter((c) => !ids.has(c.id));
    s.current = combo;
    s.seen = [...s.seen, ...combo.cards];
    s.last = { by: p, combo };
    s.must = null;
    events.push({ t: "combo", p: me.id, cards: combo.cards, type: combo.type });
    if (!me.hand.length) {
      s.done.push(p);
      events.push({
        t: "log",
        text: `{p} habis, juara ${s.done.length}`,
        p: me.id,
        q: "",
      });
      const left = s.players.flatMap((x, i) => (x.hand.length ? [i] : []));
      // Tinggal satu yang masih pegang kartu: urutannya sudah lengkap
      if (left.length < 2) {
        s.done.push(...left);
        s.winner = s.done[0];
        s.seq++;
        events.push({ t: "win", p: s.players[s.winner].id });
        return { state: s, events };
      }
    }
  }
  s.seq++;
  advance(s, events);
  return { state: s, events };
}

/** Kehabisan waktu: lewat kalau boleh, kalau tidak buka dengan kartu pembuka atau yang terendah. */
export const capsaTimeout = (s: CapsaState): CapsaAction =>
  s.current
    ? { t: "pass" }
    : { t: "play", cards: [s.must ?? s.players[s.turn].hand[0].id] };

/** Bot: pilih langkah yang membuat sisa tangannya paling cepat habis. Tidak mengintip tangan lawan. */
export function capsaBot(
  s: CapsaState,
  p: number,
  level: BotLevel = "sedang",
  rng: Rng = Math.random,
): CapsaAction {
  const hand = s.players[p].hand;
  const plays = legalPlays(hand, s.current, s.must);
  if (!plays.length) return { t: "pass" };
  if (slips(level, rng, 0.6))
    return s.current && rng() < 0.3
      ? { t: "pass" }
      : { t: "play", cards: pickAny(plays, rng).cards.map((c) => c.id) };

  const fives =
    hand.length >= 5
      ? legalPlays(hand, null, null).filter((c) => c.cards.length === 5)
      : [];
  const without = (cs: PCard[], out: PCard[]) =>
    cs.filter((c) => !out.includes(c));
  const groups = (cs: PCard[]) => new Set(cs.map((c) => c.rank)).size;
  const turnsLeft = (cs: PCard[]) => {
    let best = groups(cs);
    for (const f of fives)
      if (f.cards.every((c) => cs.includes(c)))
        best = Math.min(best, 1 + groups(without(cs, f.cards)));
    return best;
  };

  const now = turnsLeft(hand);
  const others = s.players
    .filter((x, i) => i !== p && x.hand.length && !s.passed.includes(i))
    .map((x) => x.hand.length);
  const danger = Math.min(...others) <= 3;
  const oneLeft = others.includes(1);
  const rated = plays
    .map((c) => {
      const rest = without(hand, c.cards);
      if (!rest.length) return { c, v: -1000 };
      let v = (turnsLeft(rest) - now) * 10;
      // Kartu tinggi disimpan untuk merebut meja, kecuali keadaan genting
      v +=
        c.cards.reduce(
          (x, k) => x + (k.rank === 15 ? 5 : k.rank === 14 ? 2 : 0),
          0,
        ) * (danger ? 0.3 : 1);
      v += c.cards.reduce((x, k) => x + k.rank, 0) / c.cards.length / 10;
      if (!s.current) v -= c.cards.length;
      if (oneLeft && c.cards.length === 1) v += (60 - power(c.cards[0])) * 0.5; // jangan beri jalan ke yang sisa satu
      return { c, v };
    })
    .sort((a, b) => a.v - b.v);

  if (level === "sulit")
    return deepCapsa(
      s,
      p,
      rated.slice(0, 9).map((r) => r.c),
      rng,
    );
  if (s.current && !danger && rated[0].v > 6) return { t: "pass" };
  return { t: "play", cards: rated[0].c.cards.map((c) => c.id) };
}

// ---------- tingkat Sulit ----------

/** Tangan dipecah jadi kombinasi yang dimainkan bersama: lima kartu dulu, lalu tris, pair, dan satuan */
function split(hand: PCard[]): Combo[] {
  const out: Combo[] = [];
  let rest = [...hand].sort((a, b) => power(a) - power(b));
  const take = (cs: PCard[]) => {
    out.push(evaluate(cs)!);
    rest = rest.filter((c) => !cs.includes(c));
  };
  const sets = () => {
    const by = new Map<number, PCard[]>();
    for (const c of rest) by.set(c.rank, [...(by.get(c.rank) ?? []), c]);
    return [...by.values()];
  };
  for (;;) {
    const by = sets(),
      four = by.find((g) => g.length === 4),
      three = by.find((g) => g.length === 3),
      pair = by.find((g) => g.length === 2);
    if (four && rest.length > 4) {
      take([
        ...four,
        (by.find((g) => g.length === 1) ?? by.find((g) => g !== four)!)[0],
      ]);
      continue;
    }
    if (three && pair && three[0].rank < 15) {
      take([...three, ...pair]);
      continue;
    }
    const suited = [0, 1, 2, 3]
      .map((s) => rest.filter((c) => c.suit === s))
      .find((g) => g.length >= 5);
    if (suited) {
      take(suited.slice(0, 5));
      continue;
    }
    const lone = by
      .filter((g) => g[0].rank < 15)
      .sort((a, b) => a[0].rank - b[0].rank);
    const at = lone.findIndex(
      (g, i) =>
        i + 5 <= lone.length &&
        lone[i + 4][0].rank === g[0].rank + 4 &&
        lone.slice(i, i + 5).filter((x) => x.length > 1).length <= 1,
    );
    if (at < 0) break;
    take(lone.slice(at, at + 5).map((g) => g[0]));
  }
  for (const g of sets())
    out.push(
      evaluate(g.length === 4 ? g.slice(0, 3) : g)!,
      ...(g.length === 4 ? [evaluate([g[3]])!] : []),
    );
  return out.sort(
    (a, b) => a.cards.length - b.cards.length || a.score[0] - b.score[0],
  );
}
const WORLDS = 160;
/** Tiap langkah dicoba di banyak pembagian kartu yang mungkin, dengan semua orang membuang kombinasi terendahnya */
function deepCapsa(
  s: CapsaState,
  p: number,
  plays: Combo[],
  rng: Rng,
): CapsaAction {
  const fast = quickRng(rng),
    n = s.players.length,
    hand = s.players[p].hand;
  const all: (Combo | null)[] = s.current ? [...plays, null] : plays;
  const rest = (c: Combo | null) =>
    c ? hand.filter((x) => !c.cards.includes(x)) : hand;
  if (all.length < 2 || plays.some((c) => c.cards.length === hand.length)) {
    const c = plays.find((x) => x.cards.length === hand.length) ?? plays[0];
    return { t: "play", cards: c.cards.map((x) => x.id) };
  }
  const mine = all.map((c) => split(rest(c))),
    sum = all.map(() => 0);
  // Kartu yang sudah keluar bukan milik siapa-siapa lagi; sisanya bisa di tangan siapa pun
  const gone = new Set([...hand, ...s.seen].map((c) => c.id)),
    hidden = deck52().filter((c) => !gone.has(c.id));
  for (let w = 0; w < WORLDS; w++) {
    shuffle(hidden, fast);
    let at = 0;
    const foes = s.players.map((x, i) =>
      i === p ? [] : split(hidden.slice(at, (at += x.hand.length))),
    );
    all.forEach((first, k) => {
      sum[k] +=
        playout(
          s,
          p,
          first,
          foes.map((g, i) => [...(i === p ? mine[k] : g)]),
          n,
        ) === p
          ? 1
          : 0;
    });
  }
  const best = all[sum.indexOf(Math.max(...sum))];
  return best
    ? { t: "play", cards: best.cards.map((c) => c.id) }
    : { t: "pass" };
}
function playout(
  s: CapsaState,
  p: number,
  first: Combo | null,
  hands: Combo[][],
  n: number,
): number {
  let cur = first ?? s.current,
    owner = first ? p : s.last!.by,
    turn = p;
  const passed = new Set(s.passed);
  if (!first) passed.add(p);
  for (let k = 0; k < 200; k++) {
    if (passed.size >= n - 1) {
      passed.clear();
      cur = null;
      turn = owner;
    } else
      do turn = (turn + 1) % n;
      while (passed.has(turn));
    const h = hands[turn];
    // Meja bebas: buang kombinasi terpanjang dulu selagi memegang kendali, dari yang terlemah
    let i = cur
      ? h.findIndex((c) => beats(c, cur!))
      : h.findIndex((c) => c.cards.length === h[h.length - 1].cards.length);
    if (
      !cur &&
      h.length > 1 &&
      hands.some(
        (x, q) =>
          q !== turn &&
          x.length === 1 &&
          x[0].cards.length === h[i].cards.length,
      )
    )
      i = h.findLastIndex((c) => c.cards.length === h[i].cards.length);
    if (i < 0) {
      passed.add(turn);
      continue;
    }
    [cur] = h.splice(i, 1);
    owner = turn;
    if (!h.length) return turn;
  }
  return -1;
}
