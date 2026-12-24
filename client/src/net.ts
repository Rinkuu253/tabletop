import { useSyncExternalStore } from "react";
import { Client, type Room } from "@colyseus/sdk";
import type { GameId, Peek, RoomView } from "../../server/src/protocol";

const url = import.meta.env.VITE_SERVER_URL
  || (import.meta.env.DEV ? `http://${location.hostname}:2567` : location.origin);
const client = new Client(url);

interface Net {
  status: "idle" | "connecting" | "on" | "reconnecting";
  view: RoomView | null;
  error: string | null;
  oops: { n: number; msg: string } | null;
}
let net: Net = { status: "idle", view: null, error: null, oops: null };
let room: Room | null = null;
const subs = new Set<() => void>();
const set = (x: Partial<Net>) => { net = { ...net, ...x }; subs.forEach((f) => f()); };

export const useNet = () =>
  useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => net);

const read = (s: () => Storage, k: string) => { try { return s().getItem(k); } catch { return null; } };
const write = (s: () => Storage, k: string, v: string) => { try { s().setItem(k, v); } catch { /* mode privat */ } };
const session = () => sessionStorage;
const local = () => localStorage;

export const savedName = () => read(local, "meja.name") ?? "";
export const saveName = (n: string) => write(local, "meja.name", n);

// Identitas per tab: selamat saat refresh, dan dua tab bisa jadi dua pemain.
let pid = read(session, "meja.pid")
  ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
write(session, "meja.pid", pid);
// Sama untuk semua tab di browser ini; hanya dipakai server untuk menolak yang dikeluarkan host
const device = read(local, "meja.device") ?? pid;
write(local, "meja.device", device);

// Browser juga ingat kursi di tiap meja, supaya tab yang ditutup bisa duduk lagi lewat link-nya.
// Kunci "meja:<pid>" dipegang selama tab hidup, jadi tab kedua tidak merebut kursi tab pertama.
interface OldSeat { code: string; pid: string; at: number; left?: boolean }
const DAY = 24 * 60 * 60 * 1000;
const oldSeats = (): OldSeat[] => {
  try {
    const xs: unknown = JSON.parse(read(local, "meja.seats") ?? "[]");
    return Array.isArray(xs) ? xs.filter((s: OldSeat) => typeof s?.pid === "string" && Date.now() - s.at < DAY) : [];
  } catch { return []; }
};
const remember = (code: string, left = false) =>
  write(local, "meja.seats", JSON.stringify([{ code, pid, at: Date.now(), left }, ...oldSeats().filter((s) => s.pid !== pid || s.code !== code)].slice(0, 20)));

/** Memegang kunci sampai tab ditutup. false = tab lain sedang memakainya. */
const hold = (id: string) => new Promise<boolean>((done) => {
  if (!navigator.locks) return done(false);
  navigator.locks.request(`meja:${id}`, { ifAvailable: true }, (lock) => {
    done(!!lock);
    return lock ? new Promise<never>(() => {}) : undefined;
  }).catch(() => done(false));
});
// Setelah refresh, kunci halaman lama bisa belum lepas; yang ini antre sampai dapat
navigator.locks?.request(`meja:${pid}`, () => new Promise<never>(() => {})).catch(() => {});

/** Pakai lagi kursi lama di meja ini kalau ada dan tidak sedang dipakai tab lain. */
async function reclaim(code: string): Promise<OldSeat | null> {
  if (read(session, "meja.room") === code) return null; // refresh: identitas tab ini sudah benar
  // Kursi yang ditinggal tanpa pamit didahulukan daripada yang sengaja keluar
  for (const s of oldSeats().filter((x) => x.code === code).sort((a, b) => Number(!!a.left) - Number(!!b.left))) {
    if (s.pid !== pid && !(await hold(s.pid))) continue;
    pid = s.pid;
    write(session, "meja.pid", pid);
    return s;
  }
  return null;
}

/** Meja terakhir yang ditinggal tanpa pamit, masih ada, dan tidak sedang dibuka di tab lain. */
export async function lastTable(): Promise<string | null> {
  try {
    const held = new Set((await navigator.locks?.query())?.held?.map((l) => l.name));
    const s = oldSeats().find((x) => !x.left && (x.pid === pid || !held.has(`meja:${x.pid}`)));
    if (!s) return null;
    const res = await fetch(`${url}/meja/${encodeURIComponent(s.code)}`);
    return (await res.json()).ok === true ? s.code : null;
  } catch { return null; }
}

/** Isi meja untuk yang baru membuka link-nya. null = meja sudah tidak ada; error = server tidak terjangkau */
export async function peek(code: string): Promise<Peek | null> {
  const res = await fetch(`${url}/meja/${encodeURIComponent(code)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).table ?? null;
}
/** Browser ini pernah duduk di meja itu, jadi boleh masuk walau ronde sedang jalan */
export const hasSeat = (code: string) => oldSeats().some((s) => s.code === code);

export const codeFromUrl = () => location.pathname.match(/^\/r\/([A-Za-z0-9]{4})$/)?.[1].toUpperCase() ?? "";

function message(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  // Browser tidak memberi alasan saat WebSocket ditolak, jadi pesannya kosong
  if (!m.trim()) return "Server hidup, tapi koneksi live (WebSocket) gagal. Coba jaringan lain, atau matikan VPN/proxy.";
  if (/not found|invalid room|is not defined/i.test(m)) return "Meja tidak ditemukan. Cek lagi kodenya, atau mejanya sudah bubar.";
  if (/fetch|network|offline|ECONN|undefined/i.test(m)) return "Server tidak bisa dihubungi. Cek koneksi, lalu coba lagi.";
  return m;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function attach(r: Room) {
  room = r;
  r.onMessage("view", (view: RoomView) => { if (room === r) set({ view, status: "on" }); });
  r.onMessage("sticker", (m: Sticker) => { if (room === r) stickerSubs.forEach((f) => f(m)); });
  r.onMessage("live", (x: unknown) => { if (room === r) liveSubs.forEach((f) => f(x)); });
  r.onMessage("oops", (msg: string) => { if (room === r) oops(msg); });
  r.onDrop(() => { if (room === r) set({ status: "reconnecting" }); });
  r.onReconnect(() => { if (room === r) { set({ status: "on" }); r.send("sync"); } });
  r.onLeave((code) => { if (room === r) void lost(r.roomId, code); });
  r.send("sync");
  write(session, "meja.room", r.roomId);
  remember(r.roomId);
  history.replaceState(null, "", `/r/${r.roomId}`);
  set({ error: null });
}

/** Reconnect otomatis SDK menyerah: coba duduk lagi pakai identitas yang sama. */
async function lost(code: string, reason: number) {
  room = null;
  if (reason === 4001) return reset("Meja ini dibuka di tab lain.");
  if (reason === 4002) { remember(code, true); return reset("Kamu dikeluarkan host dari meja ini."); }
  set({ status: "reconnecting" });
  for (const ms of [500, 2000, 5000]) {
    await wait(ms);
    if (net.status !== "reconnecting") return;
    try {
      const r = await client.joinById(code, { pid, device, name: savedName() });
      if (net.status !== "reconnecting") { void r.leave(); return; }
      return attach(r);
    } catch (e) { if (/dikeluarkan/.test(message(e))) { remember(code, true); return reset(message(e)); } }
  }
  reset("Koneksi ke meja terputus.");
}

function reset(error: string | null) {
  room = null;
  write(session, "meja.room", "");
  set({ status: "idle", view: null, error });
}

async function open(fn: () => Promise<Room>) {
  if (net.status === "connecting") return;
  set({ status: "connecting", error: null });
  try { attach(await fn()); } catch (e) { reset(message(e)); }
}

export const create = (name: string, game?: GameId) => open(() => client.create("kartu", { pid, device, name, game }));
export const join = (name: string, code: string) => open(async () => {
  await reclaim(code.toUpperCase());
  return client.joinById(code.toUpperCase(), { pid, device, name });
});
export function leave() {
  const r = room;
  if (r) remember(r.roomId, true);
  history.replaceState(null, "", "/");
  reset(null);
  void r?.leave();
}
export const send = (type: string, payload?: unknown) => { if (net.status === "on") room?.send(type, payload); };
/** Bentuk aksinya tergantung game; server yang memeriksa. */
export const act = (a: { t: string; [k: string]: unknown }) => send("action", a);

/** Reaksi cepat dari pemain p, nomor k di Stickers.tsx */
export interface Sticker { p: string; k: number }
const stickerSubs = new Set<(s: Sticker) => void>();
export const onSticker = (f: (s: Sticker) => void) => { stickerSubs.add(f); return () => { stickerSubs.delete(f); }; };

/** Jalur cepat di luar isi meja, misalnya goresan gambar. false = sedang tidak tersambung */
export const live = (x: unknown) => { if (net.status !== "on" || !room) return false; room.send("live", x); return true; };
const liveSubs = new Set<(x: unknown) => void>();
export const onLive = (f: (x: unknown) => void) => { liveSubs.add(f); return () => { liveSubs.delete(f); }; };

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
