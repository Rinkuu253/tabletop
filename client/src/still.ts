// Pengaturan gerakan latar di perangkat ini. Diam = hujan, ombak, awan, dan hiasan lain di papan tidak bergerak, untuk yang gampang pusing.
import { calm } from "./parts";

const KEY = "gerakan-latar";
const subs = new Set<() => void>();
let off = false;
try {
  off = localStorage.getItem(KEY) === "diam";
} catch {
  /* mode privat */
}
const mark = () => document.documentElement.toggleAttribute("data-diam", off);
mark();
export const stillness = {
  get: () => off,
  set(x: boolean) {
    off = x;
    try {
      localStorage.setItem(KEY, x ? "diam" : "gerak");
    } catch {
      /* mode privat */
    }
    mark();
    subs.forEach((f) => f());
  },
  watch: (f: () => void) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
};
/** Hiasan latar tidak boleh bergerak: dimatikan di pengaturan, atau perangkatnya meminta kurangi gerakan */
export const still = () => off || calm();
