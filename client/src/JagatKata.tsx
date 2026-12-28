// Kalimat dengan ikon: nama barang di catatan ronde dan kabar Jagat Rempah diganti gambarnya, supaya cepat dibaca.
import type { ReactNode } from "react";
import { kata } from "./rasa";
import type { GameEvent, RoomView } from "../../server/src/protocol";
import { goodName, WARE } from "../../server/src/rempah-map";
import { WARES } from "../../server/src/jagat-data";
import { nameIn, sayLog } from "./parts";
import { GoodIcon, Koin, SapiIcon } from "./rempahart";
import { Fish } from "./RempahLaut";

const PICS: [string, ReactNode][] = [
  ...Array.from(
    { length: WARE + WARES.length },
    (_, g): [string, ReactNode] => [
      goodName(g).toLowerCase(),
      <GoodIcon g={g} />,
    ],
  ),
  ["koin", <Koin />],
  ["ikan", <Fish />],
  ["sapi", <SapiIcon />],
];
/** Nama yang panjang dicoba duluan, supaya "kalung emas" tidak kebaca sebagai emas */
const FIND = new RegExp(
  `\\b(${PICS.map(([name]) => name)
    .sort((a, b) => b.length - a.length)
    .join("|")})\\b`,
  "g",
);

export const Kata = ({ text }: { text: string }) => (
  <>
    {text.split(FIND).map((part, i) =>
      i % 2 ? (
        <span
          key={i}
          className="jg-kata"
          role="img"
          aria-label={kata(part)}
          title={kata(part)}
        >
          {PICS.find(([name]) => name === part)![1]}
        </span>
      ) : (
        kata(part)
      ),
    )}
  </>
);

/** Satu baris catatan ronde: nama pemain tebal dengan titik warnanya, barangnya jadi ikon. Kosong kalau tidak ada yang perlu dikatakan */
export function logLine(
  e: GameEvent,
  view: RoomView,
  seatOf: (id: string) => number,
): ReactNode {
  if (e.t !== "log") return sayLog(e, view);
  if (!e.text) return "";
  const who = (id: string, low: boolean) => {
    const name = nameIn(view, id);
    return (
      <b className="jg-siapa">
        <i style={{ background: `var(--s${seatOf(id)})` }} />
        {low && name === "Kamu" ? "kamu" : name}
      </b>
    );
  };
  return (
    <>
      {e.text.split(/(\{[pq]\})/).map((part, i) => (
        <span key={i}>
          {part === "{p}" ? (
            who(e.p, i > 1)
          ) : part === "{q}" ? (
            who(e.q, true)
          ) : (
            <Kata text={part} />
          )}
        </span>
      ))}
    </>
  );
}
