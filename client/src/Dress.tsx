// Memasang kosmetik pemain di meja lewat CSS, dikunci ke data-seat. Layar tiap game tidak perlu tahu apa-apa:
// asalkan kursinya punya data-seat, punggung kartunya .back, dan papan namanya .plate atau .id.
import { useMemo } from "react";
import type { RoomView } from "../../server/src/protocol";
import type { Slot } from "../../server/src/kosmetik-data";
import { ART, DIE_FLAT, RIM, UNO_SKIN, uri } from "./kosmetikart";
import { matOf, MATS as ART_MATS } from "./kosmetikgame";
import { dieOf } from "./worn";

/** Bagian id setelah nama jenisnya, hanya kalau gambarnya memang ada */
const key = (
  id: string | undefined,
  slot: Slot,
  from: Record<string, string>,
) => {
  const k = id?.slice(slot.length + 1);
  return k && Object.hasOwn(from, k) ? k : null;
};

export function Dress({ view }: { view: RoomView }) {
  // Kartu teratas Sikat memakai corak orang yang melemparnya
  const last =
      view.gameId === "satu"
        ? view.events.findLast((x) => x.e.t === "play")?.e
        : null,
    top = last?.t === "play" ? last.p : "";
  const what = JSON.stringify(view.seats.map((s) => [s.id, s.worn]));
  // Dadu datar (Ular Tangga, Jalur Rempah, dan papan tanpa 3D)
  const die = dieOf(view),
    flat = die && Object.hasOwn(DIE_FLAT, die) ? DIE_FLAT[die] : null;
  const dice = flat
    ? `.table .die rect{fill:${flat[0]};stroke:${flat[2]};stroke-width:2}.table .die circle{fill:${flat[1]}}`
    : "";
  const css = useMemo(
    () =>
      view.seats
        .map(({ id, worn }) => {
          const at = `[data-seat="${CSS.escape(id)}"]`,
            out: string[] = [];
          const back =
            worn.punggung && Object.hasOwn(ART, worn.punggung)
              ? ART[worn.punggung]
              : null;
          if (back)
            out.push(
              `${at} .back:not(.bh-face):not(.mj){background:url("${uri(back)}") center/100% 100%;box-shadow:0 1px 3px rgb(0 0 0/.45)}`,
            );
          const uno = key(worn.uno, "uno", UNO_SKIN);
          if (uno)
            out.push(
              `.uno ${at} .face:not(.c-wild)${id === top ? ",.uno-piles .pile .face:not(.c-wild)" : ""}{background-image:url("${uri(UNO_SKIN[uno])}");background-size:100% 100%}`,
            );
          const rim = key(worn.bingkai, "bingkai", RIM);
          if (rim)
            out.push(
              `${at} .plate,${at}.plate,.uno ${at} .id${id === view.you ? ",.uno-me" : ""}{border:4px solid transparent;background:linear-gradient(var(--paper),var(--paper)) padding-box,url("${uri(RIM[rim])}") 0 0/10px 10px border-box}`,
            );
          // Panel nama di layar yang latarnya gelap: bingkainya jadi garis tepi bermotif, isinya tidak diganti
          if (rim)
            out.push(
              `.kt-players li${at},.pd-foes li${at} button,.pm-foes li${at} button,.km-room li${at}{border:4px solid;border-image:url("${uri(RIM[rim])}") 6 round}`,
            );
          const mat = matOf(key(worn.alas, "alas", ART_MATS) ?? undefined);
          if (mat)
            out.push(
              `.pm ${at}.pm-dock,.pm .pm-foes li${at} button{background:${mat}}`,
            );
          return out.join("");
        })
        .join(""),
    [what, top, view.you],
  );
  return css || dice ? <style>{css + dice}</style> : null;
}
