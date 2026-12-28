// Satu latihan tersimpan di perangkat ini. IndexedDB menyimpan Map dan Set apa adanya, jadi isinya tidak perlu diubah dulu.
import type { Simpanan } from "./meja";

const KEY = "jagat";
const buka = () =>
  new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open("meja.latihan", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("meja");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
async function pakai<T>(
  mode: IDBTransactionMode,
  f: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T | undefined> {
  try {
    const db = await buka();
    return await new Promise<T>((ok, no) => {
      const r = f(db.transaction("meja", mode).objectStore("meja"));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    }).finally(() => db.close());
  } catch {
    return undefined; // mode privat: latihannya tetap jalan, cuma tidak tersimpan
  }
}
export const muat = () =>
  pakai<Simpanan | undefined>("readonly", (s) => s.get(KEY));
export const simpan = (x: Simpanan) => pakai("readwrite", (s) => s.put(x, KEY));
