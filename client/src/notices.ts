import { useEffect, useRef, useState } from "react";
import type { RoomView } from "../../server/src/protocol";

/** Refresh memutus koneksi sebentar; jangan diumumkan kalau dia langsung kembali. */
const GRACE_MS = 3000;
const SHOW_MS = 3500;

/** "Rina masuk", "Dodi keluar", dan seterusnya. Kalau tab sedang tidak dilihat, disimpan sampai kamu kembali. */
export function useNotices(view: RoomView | null): string | null {
  const [queue, setQueue] = useState<string[]>([]);
  const [visible, setVisible] = useState(!document.hidden);
  const seen = useRef<{
    code: string;
    who: Map<string, { name: string; online: boolean; auto: boolean }>;
  } | null>(null);
  const drops = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const f = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);

  useEffect(() => {
    const settle = (id: string) => {
      const t = drops.current.get(id);
      clearTimeout(t);
      return drops.current.delete(id);
    };
    if (!view) {
      seen.current = null;
      for (const id of [...drops.current.keys()]) settle(id);
      setQueue([]);
      return;
    }
    const who = new Map(
      view.seats
        .filter((s) => !s.bot && s.id !== view.you)
        .map((s) => [
          s.id,
          { name: s.name, online: s.online, auto: s.autopilot },
        ]),
    );
    const old = seen.current?.code === view.code ? seen.current.who : null;
    seen.current = { code: view.code, who };
    if (!old) return;
    const out = (id: string) => view.kicked.some((k) => k.id === id);
    const say = (text: string) => setQueue((q) => [...q, text]);
    for (const [id, s] of who) {
      const was = old.get(id);
      if (!was) say(`${s.name} masuk`);
      else if (s.auto && !was.auto) {
        settle(id);
        say(
          `${s.name} ${out(id) ? "dikeluarkan host" : "keluar"}, kursinya dimainkan otomatis`,
        );
      } else if (was.online && !s.online) {
        drops.current.set(
          id,
          setTimeout(() => {
            drops.current.delete(id);
            say(`${s.name} terputus`);
          }, GRACE_MS),
        );
      } else if (!was.online && s.online && !settle(id))
        say(`${s.name} kembali`);
    }
    for (const [id, s] of old)
      if (!who.has(id)) {
        settle(id);
        if (!s.auto)
          say(`${s.name} ${out(id) ? "dikeluarkan host" : "keluar"}`);
      }
  }, [view]);

  const shown = visible && queue.length ? queue.slice(-3).join(", ") : null;
  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setQueue([]), SHOW_MS);
    return () => clearTimeout(t);
  }, [shown]);
  return shown;
}
