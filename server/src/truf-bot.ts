// Bot Truf. Hanya memakai yang memang boleh dia tahu: tangannya, kartu yang sudah keluar, kartu tebakan yang dibuka,
// dan siapa yang ketahuan habis lambangnya. Tangan orang lain dibagi acak berkali-kali, lalu dicari langkah yang hasilnya paling baik.
import type { BotLevel } from "./bots.js";
import { shuffle, type Rng } from "./game.js";
import type { PCard, Suit } from "./protocol.js";
import { bidOf, gain, legal, num, over } from "./truf-rules.js";

/** Banyaknya kemungkinan tangan lawan yang dibayangkan bot menurut tingkatnya */
export const SAMPLES: Record<BotLevel, number> = {
  pemula: 1,
  mudah: 1,
  sedang: 6,
  sulit: 60,
};
/** Seberapa meleset perkiraan tebakannya */
export const NOISE: Record<BotLevel, number> = {
  pemula: 5,
  mudah: 5,
  sedang: 0.8,
  sulit: 0.1,
};

/** Perkiraan jumlah trik dari satu tangan kalau trufnya `trump` */
export function strength(hand: PCard[], trump: Suit) {
  let n = 0;
  const trumps = hand.filter((c) => c.suit === trump).length;
  for (let s = 0; s < 4; s++) {
    const own = hand.filter((c) => c.suit === s).map(num),
      len = own.length;
    if (s === trump) {
      for (const r of own)
        n +=
          r === 14 ? 1 : r === 13 ? 0.9 : r === 12 ? 0.7 : r === 11 ? 0.5 : 0.2;
      n += Math.max(0, len - 3) * 0.55;
    } else {
      if (own.includes(14)) n += 0.85;
      if (own.includes(13)) n += len > 1 ? 0.55 : 0.25;
      if (own.includes(12)) n += len > 2 ? 0.25 : 0.1;
      if (len < 3 && trumps > 1) n += (3 - len) * 0.3;
    }
  }
  return n;
}
/** Peluang tebakan sebesar n jadi yang tertinggi, jadi lambangnya yang menjadi truf */
const LEAD = [0, 0, 0.02, 0.1, 0.35, 0.65, 0.85, 0.95, 1, 1, 1];
/** Kartu tebakan yang angkanya paling dekat dengan perkiraan hasilnya */
export function chooseBid(hand: PCard[], noise: () => number = () => 0): PCard {
  const by = ([0, 1, 2, 3] as Suit[]).map((s) => strength(hand, s));
  const cost = (c: PCard) => {
    const v = bidOf(c),
      rest = by.filter((_, s) => s !== c.suit).reduce((a, b) => a + b, 0) / 3;
    return (
      Math.abs(v - (LEAD[v] * by[c.suit] + (1 - LEAD[v]) * rest)) -
      v * 0.05 +
      noise()
    );
  };
  return hand
    .map((c) => ({ c, v: cost(c) }))
    .sort((a, b) => a.v - b.v || a.c.id.localeCompare(b.c.id))[0].c;
}

export interface Scene {
  /** Nomor pemain di giliran ini; 0 dan 2 setim, 1 dan 3 setim */
  me: number;
  hand: PCard[];
  /** Banyaknya kartu di tangan tiap pemain */
  counts: number[];
  /** Kartu yang belum terlihat olehku */
  unseen: PCard[];
  /** Kartu tebakan yang belum dimainkan, jadi pemiliknya sudah pasti */
  known: (PCard | null)[];
  /** empty[p][lambang] = p ketahuan tidak punya lambang itu */
  empty: boolean[][];
  trick: { p: number; card: PCard }[];
  trump: Suit;
  broken: boolean;
  took: number[];
  targets: number[];
}

/** Satu kemungkinan isi tangan semua orang yang cocok dengan semua yang terlihat */
function guess(s: Scene, rng: Rng): PCard[][] {
  for (let tries = 0; ; tries++) {
    const hands: PCard[][] = s.counts.map((_, p) =>
      p === s.me ? [...s.hand] : s.known[p] ? [s.known[p]!] : [],
    );
    const strict = tries < 12;
    const fits = (c: PCard) =>
      [0, 1, 2, 3].filter(
        (p) =>
          p !== s.me &&
          hands[p].length < s.counts[p] &&
          (!strict || !s.empty[p][c.suit]),
      );
    const pool = shuffle(
      s.unseen.filter((c) => !s.known.includes(c)),
      rng,
    );
    // Lambang yang pemiliknya paling terbatas dibagi duluan
    if (strict) pool.sort((a, b) => fits(a).length - fits(b).length);
    let ok = true;
    for (const c of pool) {
      const who = fits(c);
      if (!who.length) {
        ok = false;
        break;
      }
      // Yang masih butuh banyak kartu lebih sering kebagian
      let x =
        rng() * who.reduce((a, p) => a + s.counts[p] - hands[p].length, 0);
      const p =
        who.find((q) => (x -= s.counts[q] - hands[q].length) < 0) ??
        who[who.length - 1];
      hands[p].push(c);
    }
    if (ok) return hands;
  }
}

/** Langkah masuk akal yang murah dihitung, dipakai untuk memainkan sisa ronde di kepala */
function quick(
  hand: PCard[],
  trick: { p: number; card: PCard }[],
  p: number,
  trump: Suit,
  broken: boolean,
  need: number,
): PCard {
  const lead = trick[0]?.card.suit ?? null,
    ok = legal(hand, lead, trump, broken);
  const cheap = (c: PCard) => num(c) + (c.suit === trump ? 20 : 0);
  const low = (cs: PCard[]) =>
      cs.reduce((a, b) => (cheap(b) < cheap(a) ? b : a)),
    high = (cs: PCard[]) => cs.reduce((a, b) => (cheap(b) > cheap(a) ? b : a));
  if (lead === null)
    return need > 0
      ? ok.reduce((a, b) => (num(b) > num(a) ? b : a))
      : ok.reduce((a, b) => (num(b) < num(a) ? b : a));
  const best = trick.reduce((a, b) => (over(b.card, a.card, trump) ? b : a)),
    wins = ok.filter((c) => over(c, best.card, trump)),
    lose = ok.filter((c) => !wins.includes(c));
  if (need > 0) {
    if (best.p % 2 === p % 2 && (trick.length === 3 || num(best.card) > 11))
      return low(ok);
    return wins.length
      ? trick.length === 3 || wins[0].suit === trump
        ? low(wins)
        : high(wins)
      : low(ok);
  }
  return lose.length ? high(lose) : trick.length === 3 ? high(wins) : low(wins);
}

function finish(s: Scene, hands: PCard[][], first: PCard): number {
  const took = [...s.took],
    trick = [...s.trick];
  let p = s.me,
    broken = s.broken,
    left = s.counts.reduce((a, b) => a + b, 0),
    card: PCard | null = first;
  while (left > 0) {
    const t = p % 2,
      c: PCard =
        card ??
        quick(hands[p], trick, p, s.trump, broken, s.targets[t] - took[t]);
    card = null;
    hands[p].splice(hands[p].indexOf(c), 1);
    trick.push({ p, card: c });
    if (c.suit === s.trump) broken = true;
    left--;
    if (trick.length === 4) {
      p = trick.reduce((a, b) => (over(b.card, a.card, s.trump) ? b : a)).p;
      took[p % 2]++;
      trick.length = 0;
    } else p = (p + 1) % 4;
  }
  const mine = s.me % 2;
  return (
    gain(s.targets[mine], took[mine]) -
    0.9 * gain(s.targets[1 - mine], took[1 - mine])
  );
}

export function choosePlay(s: Scene, rng: Rng, samples: number): PCard {
  const ok = legal(s.hand, s.trick[0]?.card.suit ?? null, s.trump, s.broken);
  if (ok.length === 1) return ok[0];
  const sum = ok.map(() => 0);
  for (let k = 0; k < samples; k++) {
    const hands = guess(s, rng);
    ok.forEach((c, i) => {
      sum[i] += finish(
        s,
        hands.map((h) => [...h]),
        c,
      );
    });
  }
  return ok[sum.indexOf(Math.max(...sum))];
}
