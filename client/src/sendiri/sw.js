// Membuat bagian main sendiri bisa dibuka tanpa internet. Angka dan daftar filenya diisi vite.config.ts saat build.
// Aturannya: halaman SELALU diminta ke server dulu, jadi rilis baru langsung terpakai. Simpanan cuma cadangan kalau jaringannya gagal.
// Meja bareng teman (/r/..., /meja, /matchmake, WebSocket) dan musiknya tidak disentuh sama sekali.
const FILES = __FILES__,
  ENTRY = __ENTRY__,
  CACHE = "sendiri-__VERSION__";
const SHELL = "/";
const isPage = (p) =>
  p === "/" || /^\/(sendiri|berdua)(\/[a-z0-9-]+)?\/?$/.test(p);

/** Saat deploy, container lama bisa menjawab. Yang salah jangan pernah disimpan: lebih baik gagal memasang dan dicoba lagi di kunjungan berikutnya */
async function take(cache, path) {
  const res = await fetch(path, {
    cache:
      path === SHELL
        ? "no-store"
        : path.startsWith("/assets/")
          ? "default"
          : "no-cache",
  });
  const type = res.headers.get("content-type") || "";
  if (
    !res.ok ||
    res.redirected ||
    (/\.js$/.test(path) && !/javascript/.test(type)) ||
    (/\.css$/.test(path) && !/css/.test(type))
  )
    throw new Error(`${path}: ${res.status} ${type}`);
  if (path === SHELL && !(await res.clone().text()).includes(ENTRY))
    throw new Error("halamannya dari versi lain");
  await cache.put(path, res);
}

addEventListener("install", (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await Promise.all([SHELL, ...FILES].map((f) => take(cache, f)));
      } catch (err) {
        await caches.delete(CACHE);
        throw err;
      }
      await skipWaiting();
    })(),
  );
});
// Versi sebelumnya disisakan satu, untuk tab lama yang belum dimuat ulang dan masih butuh filenya
addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter(
        (k) => k.startsWith("sendiri-") && k !== CACHE,
      );
      await Promise.all(old.slice(0, -1).map((k) => caches.delete(k)));
      await clients.claim();
    })(),
  );
});

const shell = async () =>
  (await caches.open(CACHE)).match(SHELL, { ignoreVary: true });
async function page(req, solo) {
  const live = fetch(req);
  // Jaringan yang menggantung: game sendirian tidak perlu menunggu selamanya
  const late = new Promise((_, no) => {
    if (solo) setTimeout(() => no(new Error("lama")), 6000);
  });
  try {
    const res = await Promise.race([live, late]);
    if (res.status >= 500 || res.status === 404) return (await shell()) || res;
    return res;
  } catch {
    return (await shell()) || live;
  }
}

addEventListener("fetch", (e) => {
  const { request: req } = e,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    if (isPage(url.pathname)) e.respondWith(page(req, url.pathname !== "/"));
    return;
  }
  // Nama file di /assets/ berganti kalau isinya berganti, jadi yang tersimpan tidak pernah basi
  if (url.pathname.startsWith("/assets/")) {
    if (/\.(js|css|woff2|png|webp|svg|jpg|json)$/.test(url.pathname))
      e.respondWith(
        caches
          .match(url.pathname, { ignoreVary: true })
          .then((hit) => hit || fetch(req)),
      );
  } else if (FILES.includes(url.pathname))
    e.respondWith(
      fetch(req).catch(
        async () =>
          (await caches.match(url.pathname, { ignoreVary: true })) ||
          Response.error(),
      ),
    );
});
