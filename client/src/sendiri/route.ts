// Alamat bagian main sendiri: /sendiri untuk daftarnya, /sendiri/<id> untuk satu game.
import { useSyncExternalStore } from "react";

const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
addEventListener("popstate", tell);
export const usePath = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => location.pathname);

/** Game sendirian di alamat ini; null = daftar; undefined = bukan bagian main sendiri */
export function soloOf(path: string): string | null | undefined {
  const m = path.match(/^\/sendiri(?:\/([a-z0-9-]+))?\/?$/);
  return m ? m[1] ?? null : undefined;
}

const TAB = "meja.halaman";
/** Pindah antara "Bareng teman" dan "Main sendiri" di halaman depan; pilihannya diingat */
export function showTab(solo: boolean) {
  try { localStorage.setItem(TAB, solo ? "sendiri" : "bareng"); } catch { /* mode privat */ }
  history.replaceState(null, "", solo ? "/sendiri" : "/");
  tell();
}
export function openSolo(id: string) { history.pushState({ dalam: true }, "", `/sendiri/${id}`); scrollTo(0, 0); tell(); }
/** Tombol kembali di game: sama dengan tombol kembali HP kalau datang dari daftar */
export function closeSolo() {
  if ((history.state as { dalam?: boolean } | null)?.dalam) history.back();
  else { history.replaceState(null, "", "/sendiri"); tell(); }
}

// Dibuka di alamat utama: lanjut ke bagian yang terakhir dipakai, atau ke main sendiri kalau sedang tanpa internet
if (location.pathname === "/") {
  let last: string | null = null;
  try { last = localStorage.getItem(TAB); } catch { /* mode privat */ }
  if (last === "sendiri" || !navigator.onLine) history.replaceState(null, "", "/sendiri");
}
