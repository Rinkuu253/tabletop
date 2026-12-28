import type { PCard, Suit } from "../../server/src/protocol";

const SUIT_NAME = ["Wajik", "Keriting", "Hati", "Sekop"];
const SUIT_PATH = [
  "M10 .5L17.500 10 10 19.500 2.500 10z",
  "M10 1a4.300 4.300 0 0 1 3.900 6.200A4.300 4.300 0 1 1 11 14.300L12.500 19h-5L9 14.300A4.300 4.300 0 1 1 6.100 7.200 4.300 4.300 0 0 1 10 1z",
  "M10 18.500C4 13.500 1 10.300 1 6.500a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 3.800-3 7-9 12z",
  "M10 1c5.500 4.500 9 7.500 9 11a4.300 4.300 0 0 1-7.700 2.600L12.500 19h-5l1.200-4.400A4.300 4.300 0 0 1 1 12c0-3.500 3.500-6.500 9-11z",
];
const rankName = (r: number) =>
  ({ 11: "J", 12: "Q", 13: "K", 14: "A", 15: "2" })[r] ?? String(r);
export const name = (c: PCard) => `${rankName(c.rank)} ${SUIT_NAME[c.suit]}`;
export const SuitMark = ({ suit }: { suit: Suit }) => (
  <svg className="shape" viewBox="0 0 20 20" aria-hidden="true">
    <path d={SUIT_PATH[suit]} />
  </svg>
);
export const Face = ({ card }: { card: PCard }) => (
  <span className={`face poker ${card.suit % 2 ? "black" : "red"}`}>
    <span className="corner">
      {rankName(card.rank)}
      <SuitMark suit={card.suit} />
    </span>
    <span className="pip">
      <SuitMark suit={card.suit} />
    </span>
  </span>
);
