// Tombol lempar dadu untuk semua game berdadu, lengkap dengan pilihan lempar otomatis.
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { act } from "./net";

// Pilihan pemain di Pengaturan; berlaku untuk perangkat ini saja
const KEY = "meja.dadu";
let auto = (() => {
  try {
    return localStorage.getItem(KEY) === "otomatis";
  } catch {
    return false;
  }
})();
const subs = new Set<() => void>();
export const autoRoll = {
  get: () => auto,
  set(x: boolean) {
    auto = x;
    try {
      localStorage.setItem(KEY, x ? "otomatis" : "sendiri");
    } catch {
      /* mode privat */
    }
    subs.forEach((f) => f());
  },
  watch: (f: () => void) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
};
/** Jeda sebelum dilempar: cukup untuk menekan Tukar atau membuka kartu dulu */
const DELAY_MS = 1200,
  TICK_MS = 100;

/** `turn`: berganti tiap lemparan baru, supaya dadu kembar juga dilempar lagi. `hold`: ada pilihan penting sebelum melempar, jadi tunggu pemainnya */
export function RollButton({
  ready,
  turn,
  hold = false,
  onRoll = () => act({ t: "roll" }),
  children,
}: {
  ready: boolean;
  turn: string | number;
  hold?: boolean;
  /** Pengganti lemparan biasa, misalnya supaya dadunya langsung bergulir di layar */ onRoll?: () => void;
  children: ReactNode;
}) {
  const on = useSyncExternalStore(autoRoll.watch, autoRoll.get),
    armed = on && ready && !hold;
  const [counting, setCounting] = useState(false);
  useEffect(() => {
    if (!armed) return;
    let left = DELAY_MS;
    const t = setInterval(() => {
      // Selama ada popup terbuka atau layarnya ditinggal, hitungannya diulang dari awal
      const free = !document.hidden && !document.querySelector("dialog[open]");
      setCounting(free);
      left = free ? left - TICK_MS : DELAY_MS;
      if (left <= 0) {
        clearInterval(t);
        setCounting(false);
        onRoll();
      }
    }, TICK_MS);
    return () => {
      clearInterval(t);
      setCounting(false);
    };
  }, [armed, turn]);
  return (
    <button
      className={`btn primary${counting ? " rolling-soon" : ""}`}
      disabled={!ready}
      onClick={() => onRoll()}
    >
      {children}
    </button>
  );
}
