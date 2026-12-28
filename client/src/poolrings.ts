// Dari hasil simulasi billiard ke daftar bunyi. Murni, tanpa WebAudio; dites di client/test/poolrings.test.ts.
import { MAX_POWER, type Roll } from "../../server/src/table8";

export interface Ring {
  at: number;
  kind: "bola" | "bantalan" | "lubang" | "ledak";
  /** 0-1 */ loud: number;
}
/** Benturan yang nyaris tidak terdengar dibuang, dan yang bersamaan (misalnya saat break) cukup diwakili yang paling keras */
const QUIET = 5,
  TOGETHER = 1.5;

export function ringsOf({
  knocks,
  pots,
  booms = [],
}: Pick<Roll, "knocks" | "pots"> & Partial<Pick<Roll, "booms">>): Ring[] {
  const out: Ring[] = [];
  for (const k of knocks) {
    if (k.speed < QUIET) continue;
    const kind = k.rail ? "bantalan" : "bola",
      loud = Math.min(1, (k.speed / (MAX_POWER * 0.7)) ** 0.6);
    const near = out.findLast((r) => r.kind === kind && k.at - r.at < TOGETHER);
    if (near) near.loud = Math.max(near.loud, loud);
    else out.push({ at: k.at, kind, loud });
  }
  return [
    ...out,
    ...pots.map((p): Ring => ({ at: p.at, kind: "lubang", loud: 1 })),
    ...booms.map((b): Ring => ({ at: b.at, kind: "ledak", loud: 1 })),
  ].sort((a, b) => a.at - b.at);
}
