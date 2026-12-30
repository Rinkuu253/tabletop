import { useSyncExternalStore } from "react";
import { Client, type Room } from "@colyseus/sdk";
import type { GameId, Peek, RoomView } from "../../server/src/protocol";

export const url =
  import.meta.env.VITE_SERVER_URL ||
  (import.meta.env.DEV ? `http://${location.hostname}:2567` : location.origin);
const client = new Client(url);

interface Net {
  status: "idle" | "connecting" | "on" | "reconnecting";
  /** Putusnya karena server sedang diperbarui */
  updating: boolean;
  view: RoomView | null;
  error: string | null;
  oops: { n: number; msg: string } | null;
}
let net: Net = {
  status: "idle",
  updating: false,
  view: null,
  error: null,
  oops: null,
};
let room: Room | null = null;
const subs = new Set<() => void>();
const set = (x: Partial<Net>) => {
  net = { ...net, ...x };
  subs.forEach((f) => f());
};

export const useNet = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    () => net,
  );

const read = (s: () => Storage, k: string) => {
  try {
    return s().getItem(k);
  } catch {
    return null;
  }
};
const write = (s: () => Storage, k: string, v: string) => {
  try {
    s().setItem(k, v);
  } catch {
    /* mode privat */
  }
};
const session = () => sessionStorage;
const local = () => localStorage;

export const savedName = () => read(local, "meja.name") ?? "";
export const saveName = (n: string) => write(local, "meja.name", n);

// Identitas per tab: selamat saat refresh, dan dua tab bisa jadi dua pemain.
let pid =
  read(session, "meja.pid") ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
write(session, "meja.pid", pid);
// Sama untuk semua tab di browser ini. Dipakai server untuk menolak yang dikeluarkan host, dan sebagai kunci koleksi kosmetik: jangan pernah ditampilkan
export const device = read(local, "meja.device") ?? pid;
write(local, "meja.device", device);

// Browser juga ingat kursi di tiap meja, supaya tab yang ditutup bisa duduk lagi lewat link-nya.
// Kunci "meja:<pid>" dipegang selama tab hidup, jadi tab kedua tidak merebut kursi tab pertama.
interface OldSeat {
  code: string;
  pid: string;
  at: number;
  left?: boolean;
  /** Kursinya sudah dilepas, jadi mejanya tidak ditawarkan lagi */
  gone?: boolean;
}
const DAY = 24 * 60 * 60 * 1000;
/** Selama ini kursi diingat, sama dengan umur meja Jagat Rempah yang dijeda atau istirahat di server */
const KEEP_MS = 7 * DAY;
const oldSeats = (): OldSeat[] => {
  try {
    const xs: unknown = JSON.parse(read(local, "meja.seats") ?? "[]");
    return Array.isArray(xs)
      ? xs.filter(
          (s: OldSeat) =>
            typeof s?.pid === "string" && Date.now() - s.at < KEEP_MS,
        )
      : [];
  } catch {
    return [];
  }
};
const remember = (code: string, left = false, gone = false) =>
  write(
    local,
    "meja.seats",
    JSON.stringify(
      [
        { code, pid, at: Date.now(), left, gone },
        ...oldSeats().filter((s) => s.pid !== pid || s.code !== code),
      ].slice(0, 20),
    ),
  );

// Ronde Jagat Rempah yang masih jalan atau dijeda, supaya bisa dipilih lagi dari halaman depan
export const activeCodes = (): string[] => {
  try {
    const xs: unknown = JSON.parse(read(local, "meja.aktif") ?? "[]");
    return Array.isArray(xs)
      ? xs.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
};
/** Meja lain yang pernah kamu duduki dan kursinya belum dilepas. Ditawarkan lagi kalau ternyata masih dijeda atau istirahat */
export const heldCodes = (): string[] => {
  const active = activeCodes();
  return [
    ...new Set(
      oldSeats()
        .filter((s) => !s.gone)
        .map((s) => s.code),
    ),
  ].filter((c) => !active.includes(c));
};
export const setActive = (code: string, on: boolean) => {
  const xs = activeCodes();
  if (xs.includes(code) !== on)
    write(
      local,
      "meja.aktif",
      JSON.stringify(
        on ? [code, ...xs].slice(0, 6) : xs.filter((x) => x !== code),
      ),
    );
};

/** Kunci yang sudah dipegang tab ini, supaya bisa kembali ke kursi itu setelah main di meja lain */
const owned = new Set<string>();
/** Memegang kunci sampai tab ditutup. false = tab lain sedang memakainya. */
const hold = (id: string) =>
  new Promise<boolean>((done) => {
    if (!navigator.locks) return done(false);
    navigator.locks
      .request(`meja:${id}`, { ifAvailable: true }, (lock) => {
        done(!!lock);
        return lock ? new Promise<never>(() => {}) : undefined;
      })
      .catch(() => done(false));
  });
owned.add(pid);
// Setelah refresh, kunci halaman lama bisa belum lepas; yang ini antre sampai dapat
navigator.locks
  ?.request(`meja:${pid}`, () => new Promise<never>(() => {}))
  .catch(() => {});

/** Pakai lagi kursi lama di meja ini kalau ada dan tidak sedang dipakai tab lain. */
async function reclaim(code: string): Promise<OldSeat | null> {
  if (read(session, "meja.room") === code) return null; // refresh: identitas tab ini sudah benar
  // Kursi yang ditinggal tanpa pamit didahulukan daripada yang sengaja keluar
  for (const s of oldSeats()
    .filter((x) => x.code === code)
    .sort((a, b) => Number(!!a.left) - Number(!!b.left))) {
    if (s.pid !== pid && !owned.has(s.pid)) {
      if (!(await hold(s.pid))) continue;
      owned.add(s.pid);
    }
    pid = s.pid;
    write(session, "meja.pid", pid);
    return s;
  }
  return null;
}

/** wait = mejanya sedang pindah ke server yang baru. web = nama file utama halaman di server itu */
interface Status {
  ok: boolean;
  table: Peek | null;
  wait?: boolean;
  web?: string | null;
}
async function status(code: string): Promise<Status> {
  const res = await fetch(`${url}/meja/${encodeURIComponent(code)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Meja terakhir yang ditinggal tanpa pamit, masih ada, dan tidak sedang dibuka di tab lain. */
export async function lastTable(): Promise<string | null> {
  try {
    const held = new Set(
      (await navigator.locks?.query())?.held?.map((l) => l.name),
    );
    const s = oldSeats().find(
      (x) => !x.left && (x.pid === pid || !held.has(`meja:${x.pid}`)),
    );
    if (!s) return null;
    const x = await status(s.code);
    return x.ok || x.wait ? s.code : null;
  } catch {
    return null;
  }
}

/** Isi meja untuk yang baru membuka link-nya. null = meja sudah tidak ada; error = belum bisa diketahui */
export async function peek(code: string): Promise<Peek | null> {
  const x = await status(code);
  if (x.wait) throw new Error("Meja sedang pindah server");
  return x.table ?? null;
}
/** Browser ini pernah duduk di meja itu, jadi boleh masuk walau ronde sedang jalan */
export const hasSeat = (code: string) =>
  oldSeats().some((s) => s.code === code);

export const codeFromUrl = () =>
  location.pathname.match(/^\/r\/([A-Za-z0-9]{4})$/)?.[1].toUpperCase() ?? "";

function message(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  // Browser tidak memberi alasan saat WebSocket ditolak, jadi pesannya kosong
  if (!m.trim())
    return "Server hidup, tapi koneksi live (WebSocket) gagal. Coba jaringan lain, atau matikan VPN/proxy.";
  if (/not found|invalid room|is not defined/i.test(m))
    return "Meja tidak ditemukan. Cek lagi kodenya, atau mejanya sudah bubar.";
  if (/fetch|network|offline|ECONN|undefined/i.test(m))
    return "Server tidak bisa dihubungi. Cek koneksi, lalu coba lagi.";
  return m;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function attach(r: Room) {
  room = r;
  r.onMessage("view", (view: RoomView) => {
    if (room !== r) return;
    setActive(view.code, view.phase === "playing" && view.gameId === "jagat");
    set({ view, status: "on", updating: false });
  });
  r.onMessage("sticker", (m: Sticker) => {
    if (room === r) stickerSubs.forEach((f) => f(m));
  });
  r.onMessage("live", (x: unknown) => {
    if (room === r) liveSubs.forEach((f) => f(x));
  });
  r.onMessage("oops", (msg: string) => {
    if (room === r) oops(msg);
  });
  // Setelah beberapa kali gagal, lost() mengambil alih; dia juga bisa kembali ke meja yang pindah server
  r.reconnection.maxRetries = 4;
  r.onDrop(() => {
    if (room === r) set({ status: "reconnecting" });
  });
  r.onReconnect(() => {
    if (room === r) {
      set({ status: "on", updating: false });
      r.send("sync");
    }
  });
  r.onLeave((code) => {
    if (room === r) void lost(r.roomId, code);
  });
  r.send("sync");
  write(session, "meja.room", r.roomId);
  remember(r.roomId);
  // Satu lapis riwayat di bawah meja, supaya tombol kembali di HP tidak langsung menutup situsnya
  const here = `/r/${r.roomId}`;
  if (history.state?.meja) history.replaceState({ meja: true }, "", here);
  else {
    history.replaceState(null, "", "/");
    history.pushState({ meja: true }, "", here);
  }
  set({ error: null });
}

const backSubs = new Set<() => void>();
/** Tombol kembali ditekan selagi duduk di meja */
export const onBack = (f: () => void) => {
  backSubs.add(f);
  return () => {
    backSubs.delete(f);
  };
};
addEventListener("popstate", () => {
  if (
    (!room && net.status !== "reconnecting") ||
    !net.view ||
    history.state?.meja
  )
    return;
  history.pushState({ meja: true }, "", `/r/${net.view.code}`);
  backSubs.forEach((f) => f());
});

/** Kode tutup dari server yang akan mati; mejanya muncul lagi di server penggantinya */
const MOVING = 4100;
/** Selama ini mencoba kembali sebelum menyerah */
const RETURN_MS = 3 * 60_000;
class Gone extends Error {}

/** Mencoba duduk lagi pakai identitas yang sama sampai mejanya ada. Gone = mejanya memang sudah tidak ada. */
async function comeBack(
  code: string,
  still: () => boolean,
): Promise<Room | null> {
  const end = Date.now() + RETURN_MS;
  let none = 0;
  for (let n = 0; Date.now() < end; n++) {
    await wait(n ? 1000 + Math.random() * 1000 : 400);
    if (!still()) return null;
    try {
      const x = await status(code);
      if (x.ok) {
        const r = await client.joinById(code, {
          pid,
          device,
          name: savedName(),
        });
        if (still()) return r;
        void r.leave();
        return null;
      }
      // Selama pergantian, jawaban bisa datang dari server lama atau baru; baru percaya setelah beberapa kali
      if (!x.wait && ++none >= 5) throw new Gone();
    } catch (e) {
      if (
        e instanceof Gone ||
        /dikeluarkan|sedang berjalan|sudah penuh/.test(message(e))
      )
        throw e;
    }
  }
  throw new Error("Koneksi ke meja terputus.");
}

/** Putus dan SDK menyerah, atau servernya diganti: cari mejanya lagi. */
async function lost(code: string, reason: number) {
  room = null;
  if (reason === 4001) return reset("Meja ini dibuka di tab lain.");
  if (reason === 4002) {
    remember(code, true, true);
    setActive(code, false);
    return reset("Kamu dikeluarkan host dari meja ini.");
  }
  const updating = reason === MOVING;
  set({ status: "reconnecting", updating });
  try {
    const r = await comeBack(
      code,
      () => net.status === "reconnecting" && !room,
    );
    if (!r) return;
    attach(r);
    void refresh(code);
  } catch (e) {
    if (e instanceof Gone)
      return reset(
        updating
          ? "Server baru diperbarui dan meja tadi tidak bisa dilanjutkan. Buat meja baru, ya."
          : "Meja tadi sudah bubar. Buat meja baru, ya.",
      );
    if (/dikeluarkan/.test(message(e))) remember(code, true);
    reset(message(e));
  }
}

/** Server yang baru bisa membawa halaman yang baru juga. Kursinya aman saat dimuat ulang. */
async function refresh(code: string) {
  if (import.meta.env.DEV || new URL(url).origin !== location.origin) return;
  try {
    const { web } = await status(code),
      mine = document.querySelector<HTMLScriptElement>(
        'script[type="module"][src]',
      );
    if (web && mine && new URL(mine.src).pathname !== web) location.reload();
  } catch {
    /* nanti saja */
  }
}

function reset(error: string | null) {
  room = null;
  write(session, "meja.room", "");
  set({ status: "idle", updating: false, view: null, error });
}

async function open(fn: () => Promise<Room>) {
  if (net.status === "connecting") return;
  set({ status: "connecting", error: null });
  try {
    attach(await fn());
  } catch (e) {
    reset(message(e));
  }
}

/** `mode`: cuma untuk pintu khusus seperti /rempah-learning; biasanya dipilih di lobby */
export const create = (name: string, game?: GameId, mode?: string) =>
  open(() => client.create("kartu", { pid, device, name, game, mode }));
export const join = (name: string, code: string) =>
  open(async () => {
    code = code.toUpperCase();
    await reclaim(code);
    // Halaman dibuka pas server sedang berganti: tunggu mejanya pindah
    if (
      await status(code).then(
        (x) => x.wait,
        () => false,
      )
    )
      return (
        (await comeBack(code, () => net.status === "connecting")) ??
        Promise.reject(new Error("Batal"))
      );
    return client.joinById(code, { pid, device, name });
  });
export function leave() {
  const r = room;
  if (r) remember(r.roomId, true);
  // Keluar di tengah ronde melepas kursi, jadi tidak lagi tampil sebagai meja aktif. Waktu dijeda atau istirahat, kursinya tetap dipegang
  if (r && net.view && !net.view.paused && !net.view.rests)
    setActive(r.roomId, false);
  history.replaceState(null, "", "/");
  reset(null);
  void r?.leave();
}
type LocalTable = (type: string, payload?: unknown) => void;
let atTable: LocalTable | null = null;
/** Meja satu HP (berdua/): aksinya dijalankan di browser ini, tidak dikirim ke server. null = kembali ke server */
export const setLocal = (f: LocalTable | null) => {
  atTable = f;
};
export const send = (type: string, payload?: unknown) => {
  if (atTable) atTable(type, payload);
  else if (net.status === "on") room?.send(type, payload);
};
/** Melepas kursi di meja yang dijeda, lalu keluar */
export function quit() {
  const code = room?.roomId;
  send("quit");
  leave();
  if (code) {
    remember(code, true, true);
    setActive(code, false);
  }
}
/** Bentuk aksinya tergantung game; server yang memeriksa. */
export const act = (a: { t: string; [k: string]: unknown }) =>
  send("action", a);

/** Reaksi cepat dari pemain p, nomor k di Stickers.tsx */
export interface Sticker {
  p: string;
  k: number;
}
const stickerSubs = new Set<(s: Sticker) => void>();
export const onSticker = (f: (s: Sticker) => void) => {
  stickerSubs.add(f);
  return () => {
    stickerSubs.delete(f);
  };
};

/** Jalur cepat di luar isi meja, misalnya goresan gambar. false = sedang tidak tersambung */
export const live = (x: unknown) => {
  if (net.status !== "on" || !room) return false;
  room.send("live", x);
  return true;
};
const liveSubs = new Set<(x: unknown) => void>();
export const onLive = (f: (x: unknown) => void) => {
  liveSubs.add(f);
  return () => {
    liveSubs.delete(f);
  };
};

let oopsNo = 0;
export const oops = (msg: string) => set({ oops: { n: ++oopsNo, msg } });

// Refresh, atau link dibuka lagi setelah tab ditutup: langsung duduk. Yang sengaja keluar harus menekan Masuk.
void (async () => {
  const code = codeFromUrl();
  if (!code || !savedName()) return;
  if (read(session, "meja.room") === code) return join(savedName(), code);
  const old = await reclaim(code);
  if (old && !old.left && net.status === "idle") await join(savedName(), code);
})();
