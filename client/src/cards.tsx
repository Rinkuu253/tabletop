import type { Card, Color, Mode, Value } from "../../server/src/protocol";

export const COLORS: Color[] = ["cabai", "kunyit", "pandan", "telang"];
export const COLOR_NAME: Record<Color, string> = { cabai: "Cabai", kunyit: "Kunyit", pandan: "Pandan", telang: "Telang" };
export const MODES: { id: Mode; name: string; about: string }[] = [
  { id: "normal", name: "Normal", about: "Aturan klasik. +2 dan +4 langsung kena." },
  { id: "reverse", name: "Reverse", about: "Kartu balik lebih banyak, dan +2/+4 bisa dipantulkan ke pengirimnya." },
  { id: "attack", name: "Attack", about: "+2/+4 bisa ditumpuk. Ambil kartu lewat mesin, isinya 0 sampai 5." },
];

const VALUE_NAME: Partial<Record<Value, string>> = {
  skip: "Lewati", reverse: "Balik", draw2: "+2", wild: "Bebas", wild4: "Bebas +4",
};
export const cardName = (c: Card) =>
  `${VALUE_NAME[c.value] ?? c.value}${c.color ? ` ${COLOR_NAME[c.color]}` : ""}`;

/** Tiap warna punya bentuk sendiri, jadi tidak bergantung pada warna saja. */
export function Shape({ color }: { color: Color }) {
  return (
    <svg className="shape" viewBox="0 0 20 20" aria-hidden="true">
      {color === "cabai" && <path d="M10 2l9 16H1z" />}
      {color === "kunyit" && <circle cx="10" cy="10" r="8.500" />}
      {color === "pandan" && <path d="M10 .5L19.500 10 10 19.500.5 10z" />}
      {color === "telang" && <rect x="2" y="2" width="16" height="16" rx="2" />}
    </svg>
  );
}

function Glyph({ value }: { value: Value }) {
  if (value === "skip")
    return <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="3.600"><circle cx="12" cy="12" r="8.500" /><path d="M6 18L18 6" /></g></svg>;
  if (value === "reverse")
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 1l6 6-6 6V9H2V5h6zM16 11v4h6v4h-6v4l-6-6z" /></svg>;
  if (value === "draw2") return <>+2</>;
  if (value === "wild4") return <>+4</>;
  if (value === "wild") return <>✱</>;
  return <>{value}</>;
}

/** `as`: warna yang dipilih saat kartu bebas dimainkan */
export function CardFace({ card, as }: { card: Card; as?: Color }) {
  const color = card.color ?? as ?? null;
  return (
    <span className={`face ${color ? `c-${color}` : "c-wild"}`}>
      <span className="corner"><Glyph value={card.value} />{color && <Shape color={color} />}</span>
      <span className="big"><Glyph value={card.value} /></span>
      {!card.color && <span className="quad">{COLORS.map((c) => <i key={c} className={`c-${c}`}><Shape color={c} /></i>)}</span>}
    </span>
  );
}
