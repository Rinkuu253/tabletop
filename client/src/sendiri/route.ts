// Alamat bagian main sendiri: /sendiri untuk daftarnya, /sendiri/<id> untuk satu game.
import { useSyncExternalStore } from "react";

const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
addEventListener("popstate", tell);
export const usePath = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    () => location.pathname,
  );

/** Game sendirian di alamat ini; null = daftar; undefined = bukan bagian main sendiri */
export function soloOf(path: string): string | null | undefined {
  const m = path.match(/^\/sendiri(?:\/([a-z0-9-]+))?\/?$/);
  return m ? (m[1] ?? null) : undefined;
}

/** Game berdua satu HP di alamat ini; null = daftar; undefined = bukan bagian itu */
export function duoOf(path: string): string | null | undefined {
  const m = path.match(/^\/berdua(?:\/([a-z0-9-]+))?\/?$/);
  return m ? (m[1] ?? null) : undefined;
}
/** Quest tutorial di alamat ini; null = daftar; undefined = bukan bagian itu */
export function questOf(path: string): string | null | undefined {
  const m = path.match(/^\/belajar(?:\/([a-z0-9-]+))?\/?$/);
  return m ? (m[1] ?? null) : undefined;
}
/** Latihan Jagat Rempah sendirian, tanpa bot */
export const isLatihan = (path: string) => /^\/latihan\/?$/.test(path);
/** Pintu langsung ke mode beta: tidak ditautkan dari mana pun, jadi cuma yang tahu alamatnya yang sampai */
export const isLearning = (path: string) => /^\/rempah-learning\/?$/.test(path);
/** Kolam mancing */
export const isMancing = (path: string) => /^\/mancing\/?$/.test(path);
export type Side = "bareng" | "sendiri" | "berdua";

const TAB = "meja.halaman";
/** Pindah antar bagian halaman depan; pilihannya diingat */
export function showTab(side: Side) {
  try {
    localStorage.setItem(TAB, side);
  } catch {
    /* mode privat */
  }
  history.replaceState(null, "", side === "bareng" ? "/" : `/${side}`);
  tell();
}
function open(path: string) {
  history.pushState({ dalam: true }, "", path);
  scrollTo(0, 0);
  tell();
}
export const openSolo = (id: string) => open(`/sendiri/${id}`);
export const openDuo = (id: string) => open(`/berdua/${id}`);
/** Tombol kembali di game: sama dengan tombol kembali HP kalau datang dari daftar */
function close(list: string) {
  if ((history.state as { dalam?: boolean } | null)?.dalam) history.back();
  else {
    history.replaceState(null, "", list);
    tell();
  }
}
export const openQuests = () => open("/belajar");
/** Pindah dari satu quest ke quest berikutnya tidak menumpuk riwayat: tombol kembali selalu ke daftar */
export function openQuest(key: string) {
  if (!location.pathname.startsWith("/belajar/"))
    return open(`/belajar/${key}`);
  history.replaceState(history.state, "", `/belajar/${key}`);
  scrollTo(0, 0);
  tell();
}
export const openLatihan = () => open("/latihan");
export const closeLatihan = () => close("/");
export const openFishing = () => open("/mancing");
export const closeFishing = () => close("/");
export const closeQuest = () => close("/belajar");
export const closeQuests = () => close("/");
export const closeSolo = () => close("/sendiri");
export const closeDuo = () => close("/berdua");

// Dibuka di alamat utama: lanjut ke bagian yang terakhir dipakai, atau ke main sendiri kalau sedang tanpa internet
if (location.pathname === "/") {
  let last: string | null = null;
  try {
    last = localStorage.getItem(TAB);
  } catch {
    /* mode privat */
  }
  if (last === "berdua") history.replaceState(null, "", "/berdua");
  else if (last === "sendiri" || !navigator.onLine)
    history.replaceState(null, "", "/sendiri");
}
