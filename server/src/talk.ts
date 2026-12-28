// Yang diketik pemain: dirapikan dulu, dan dibatasi kecepatannya.
export const cleanLine = (x: unknown, max: number) =>
  (typeof x === "string" ? x : "")
    .replace(/[\p{C}\s]+/gu, " ")
    .replace(/[{}]/g, "")
    .trim()
    .slice(0, max)
    .trim();

/** Paling banyak 4 pesan tiap 3 detik untuk tiap orang */
export class Pace {
  private at = new Map<string, number[]>();
  constructor(private now = Date.now) {}
  ok(id: string) {
    const t = this.now(),
      xs = (this.at.get(id) ?? []).filter((x) => t - x < 3000);
    if (xs.length >= 4) return false;
    this.at.set(id, [...xs, t]);
    return true;
  }
}
