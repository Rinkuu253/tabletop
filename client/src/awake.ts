// Hal-hal kecil selama duduk di meja: layar tidak mati, getar saat giliranmu, dan judul tab yang memberi tahu.
import { useEffect } from "react";
import type { RoomView } from "../../server/src/protocol";
import { gameTitle } from "./GamePicker";

const KEY = "meja.getar";
let on = (() => {
  try {
    return localStorage.getItem(KEY) !== "mati";
  } catch {
    return true;
  }
})();
const subs = new Set<() => void>();
export const buzzer = {
  get: () => on,
  set(x: boolean) {
    on = x;
    try {
      localStorage.setItem(KEY, x ? "nyala" : "mati");
    } catch {
      /* mode privat */
    }
    subs.forEach((f) => f());
    if (x) turnBuzz();
  },
  watch: (f: () => void) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
  can: () =>
    typeof navigator.vibrate === "function" &&
    matchMedia("(pointer: coarse)").matches,
};
export const turnBuzz = () => {
  if (on && buzzer.can())
    try {
      navigator.vibrate([35, 60, 35]);
    } catch {
      /* belum disentuh */
    }
};

/** Menunggu giliran bisa lama tanpa menyentuh layar. Browser melepas kuncinya tiap halaman disembunyikan, jadi diminta lagi */
export function useAwake(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null,
      off = false;
    const ask = () => {
      if (document.visibilityState !== "visible" || (lock && !lock.released))
        return;
      navigator.wakeLock.request("screen").then(
        (l) => {
          if (off) void l.release();
          else lock = l;
        },
        () => {
          /* baterai lemah, atau tidak diizinkan */
        },
      );
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      off = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, [active]);
}

export function useTitle(view: RoomView | null) {
  const text = !view
    ? null
    : view.phase === "playing" && view.game?.turn === view.you && !view.opening
      ? `Giliranmu! ${gameTitle(view)}`
      : `${gameTitle(view)}, meja ${view.code}`;
  useEffect(() => {
    if (!text) return;
    const before = "Meja";
    document.title = text;
    return () => {
      document.title = before;
    };
  }, [text]);
}
