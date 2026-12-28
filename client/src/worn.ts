// Kosmetik yang dipakai seorang pemain, untuk layar yang memasangnya sendiri (papan 3D dan Ular Tangga).
import type { RoomView } from "../../server/src/protocol";
import type { Slot } from "../../server/src/kosmetik-data";

/** Nama item tanpa jenisnya, misalnya "joglo"; undefined = tampilan bawaan */
export const wornBy = (view: RoomView, id: string | undefined, slot: Slot) =>
  view.seats.find((s) => s.id === id)?.worn[slot]?.slice(slot.length + 1);
/** Dadu memakai tampilan milik yang terakhir melempar */
export function dieOf(view: RoomView): string | null {
  const e = view.events.findLast((x) => x.e.t === "roll" || x.e.t === "die")?.e;
  return (e && "p" in e && wornBy(view, e.p, "dadu")) || null;
}
