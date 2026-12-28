// Memasang sw.js setelah halamannya selesai dimuat, supaya tidak berebut jaringan dengan permainan
export function keepOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const go = () =>
    setTimeout(() => {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch(() => {
          /* cuma pelengkap; dicoba lagi di kunjungan berikutnya */
        });
    }, 2500);
  if (document.readyState === "complete") go();
  else addEventListener("load", go, { once: true });
}
