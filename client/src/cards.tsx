import type { Color, Side, Value } from "../../server/src/protocol";
import "./uno.css";

export const COLORS: Color[] = ["cabai", "kunyit", "pandan", "telang"];
/** Sisi gelap Sikat Flip */
export const DARK: Color[] = ["mawar", "toska", "jingga", "lembayung"];
export const COLOR_NAME: Record<Color, string> = {
  cabai: "Merah",
  kunyit: "Kuning",
  pandan: "Hijau",
  telang: "Biru",
  mawar: "Pink",
  toska: "Toska",
  jingga: "Oranye",
  lembayung: "Ungu",
};

const VALUE_NAME: Partial<Record<Value, string>> = {
  skip: "Lewati",
  reverse: "Balik",
  draw2: "+2",
  wild: "Bebas",
  wild4: "Bebas +4",
  draw1: "+1",
  wild2: "Bebas +2",
  flip: "Flip",
  draw5: "+5",
  skipall: "Lewati semua",
  hunt: "Berburu warna",
  wild6: "Bebas +6",
  wild10: "Bebas +10",
  purge: "Buang semua",
};
export const cardName = (c: Side) =>
  `${VALUE_NAME[c.value] ?? c.value}${c.color ? ` ${COLOR_NAME[c.color]}` : ""}`;

/** Tiap warna punya bentuk sendiri, jadi tidak bergantung pada warna saja. */
export function Shape({ color }: { color: Color }) {
  return (
    <svg className="shape" viewBox="0 0 20 20" aria-hidden="true">
      {color === "cabai" && <path d="M10 2l9 16H1z" />}
      {color === "kunyit" && <circle cx="10" cy="10" r="8.500" />}
      {color === "pandan" && <path d="M10 .5L19.500 10 10 19.500.5 10z" />}
      {color === "mawar" && (
        <path d="M10 18C2 12 1 8 2 5.500 3.500 2 8 2 10 5.500 12 2 16.500 2 18 5.500 19 8 18 12 10 18z" />
      )}
      {color === "toska" && <path d="M5 2h10l4.500 8L15 18H5L.5 10z" />}
      {color === "jingga" && (
        <path d="M10 .8l2.800 6 6.600.8-4.900 4.500 1.300 6.500L10 15.400l-5.800 3.200 1.300-6.500L.6 7.600l6.600-.8z" />
      )}
      {color === "lembayung" && (
        <path d="M10 1a9 9 0 1 0 9 11A7.500 7.500 0 0 1 10 1z" />
      )}
      {color === "telang" && <rect x="2" y="2" width="16" height="16" rx="2" />}
    </svg>
  );
}

export function Glyph({ value }: { value: Value }) {
  if (value === "skip")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="3.600">
          <circle cx="12" cy="12" r="8.500" />
          <path d="M6 18L18 6" />
        </g>
      </svg>
    );
  if (value === "reverse")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M8 1l6 6-6 6V9H2V5h6zM16 11v4h6v4h-6v4l-6-6z"
        />
      </svg>
    );
  if (value === "skipall")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="2.800">
          <circle cx="9" cy="9" r="7" />
          <path d="M4 14L14 4" />
          <path
            d="M20.500 9.500A8 8 0 1 1 9.500 20.500"
            strokeLinecap="round"
          />
          <path d="M10.500 21L21 10.500" />
        </g>
      </svg>
    );
  if (value === "flip")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M3 5l8-3v16l-8 3z" />
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2.400"
          strokeLinejoin="round"
          d="M14 4.500l7-2.500v15.500L14 20z"
        />
      </svg>
    );
  if (value === "hunt")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="3">
          <circle cx="12" cy="12" r="8.500" />
          <path d="M12 1v6M12 17v6M1 12h6M17 12h6" strokeLinecap="round" />
        </g>
      </svg>
    );
  if (value === "purge")
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.400"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d="M9 2h12v13" opacity=".55" />
          <path d="M6 5.500h12v13" opacity=".8" />
          <rect x="2.500" y="9" width="12" height="13" rx="1.500" />
          <path d="M8.500 12.500v6M5.800 16l2.700 2.700L11.200 16" />
        </g>
      </svg>
    );
  if (value === "wild6") return <>+6</>;
  if (value === "wild10") return <>+10</>;
  if (value === "draw1") return <>+1</>;
  if (value === "wild2") return <>+2</>;
  if (value === "draw5") return <>+5</>;
  if (value === "draw2") return <>+2</>;
  if (value === "wild4") return <>+4</>;
  if (value === "wild") return <>✱</>;
  return <>{value}</>;
}

/** `as`: warna yang dipilih saat kartu bebas dimainkan */
export function CardFace({ card, as }: { card: Side; as?: Color }) {
  const color = card.color ?? as ?? null;
  return (
    <span
      className={`face ${color ? `c-${color}` : "c-wild"}${card.dark ? " dk" : ""}${card.value === "wild10" ? " long" : ""}`}
    >
      <span className="corner">
        <Glyph value={card.value} />
        {color && <Shape color={color} />}
      </span>
      <span className="big">
        <Glyph value={card.value} />
      </span>
      {!card.color && (
        <span className="quad">
          {(card.dark ? DARK : COLORS).map((c) => (
            <i key={c} className={`c-${c}`}>
              <Shape color={c} />
            </i>
          ))}
        </span>
      )}
    </span>
  );
}
