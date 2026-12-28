export const angka = (n: number) => n.toLocaleString("id-ID");
/** Milidetik jadi 3:07 atau 1:02:45 */
export function jam(ms: number) {
  const s = Math.floor(ms / 1000),
    h = Math.floor(s / 3600),
    two = (n: number) => String(n).padStart(2, "0");
  return h
    ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`
    : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
