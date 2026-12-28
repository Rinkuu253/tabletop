// Bagian yang diunduh belakangan: kodenya baru diminta saat pertama dipakai, jadi halaman depan tidak ikut memikul semua game.
import { useEffect, useState, type ComponentType } from "react";

/** File lama sudah tidak ada di server (baru deploy) atau jaringan putus: muat ulang halamannya, paling sering sekali semenit */
function reload() {
  try {
    const at = Number(sessionStorage.getItem("meja.bagian") ?? 0);
    if (Date.now() - at < 60_000) return false;
    sessionStorage.setItem("meja.bagian", `${Date.now()}`);
  } catch {
    return false; // tanpa catatan bisa muat ulang tanpa henti
  }
  location.reload();
  return true;
}

/** Komponen yang diunduh saat dibutuhkan. `preload` mengunduhnya lebih dulu, supaya saat dipakai langsung tampil tanpa jeda */
export function part<P extends object>(
  load: () => Promise<ComponentType<P>>,
  wait: "quiet" | "page" = "quiet",
) {
  let Loaded: ComponentType<P> | undefined;
  let pending: Promise<void> | undefined;
  const preload = () =>
    (pending ??= load().then(
      (c) => {
        Loaded = c;
      },
      (e: unknown) => {
        pending = undefined; // boleh dicoba lagi
        throw e;
      },
    ));
  function Part(props: P) {
    const [, redraw] = useState(0);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
      if (Loaded || failed) return;
      let on = true;
      preload().then(
        () => on && redraw((n) => n + 1),
        () => on && !reload() && setFailed(true),
      );
      return () => {
        on = false;
      };
    }, [failed]);
    if (Loaded) return <Loaded {...props} />;
    if (wait === "quiet") return null;
    return (
      <p className="part-wait muted" role="status">
        {failed ? "Gagal memuat. " : "Memuat…"}
        {failed && (
          <button
            type="button"
            className="link"
            onClick={() => setFailed(false)}
          >
            Coba lagi
          </button>
        )}
      </p>
    );
  }
  Part.preload = () => void preload().catch(() => {});
  return Part;
}
