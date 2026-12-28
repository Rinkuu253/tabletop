// Hitungan Empat Satu yang dipakai server dan client.
import type { PCard, Suit } from "./protocol.js";

export const ES_ROUNDS = ["5", "1", "10"];
/** As 11; 10, J, Q, K bernilai 10; sisanya sesuai angkanya. Di deck52 kartu 2 ditulis 15 */
export const worth = (c: PCard) =>
  c.rank === 15 ? 2 : c.rank === 14 ? 11 : Math.min(10, c.rank);
/** Lambang yang paling menguntungkan: kartunya dijumlahkan, kartu lambang lain dikurangkan */
export function tally(hand: PCard[]): { suit: Suit; value: number } {
  const all = hand.reduce((n, c) => n + worth(c), 0);
  let best = { suit: 0 as Suit, value: -Infinity };
  for (const s of [3, 2, 1, 0] as Suit[]) {
    const value =
      2 * hand.reduce((n, c) => (c.suit === s ? n + worth(c) : n), 0) - all;
    if (value > best.value && hand.some((c) => c.suit === s))
      best = { suit: s, value };
  }
  return best;
}
/** Urutan menang satu ronde. Nilai sama: kartu terkecil di lambangnya yang lebih besar menang, lalu lambangnya */
export function rank(a: PCard[], b: PCard[]) {
  const x = tally(a),
    y = tally(b),
    low = (h: PCard[], s: Suit) =>
      Math.min(...h.filter((c) => c.suit === s).map(worth));
  return (
    y.value - x.value || low(b, y.suit) - low(a, x.suit) || y.suit - x.suit
  );
}
