import { useSyncExternalStore } from "react";
import { Client, type Room } from "@colyseus/sdk";
import type { RoomView } from "../../server/src/protocol";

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
let pid = read(session, "meja.pid");
if (!pid) {
  pid = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  write(session, "meja.pid", pid);
}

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
  r.onMessage("oops", (msg: string) => { if (room === r) oops(msg); });
  r.onDrop(() => { if (room === r) set({ status: "reconnecting" }); });
  r.onReconnect(() => { if (room === r) { set({ status: "on" }); r.send("sync"); } });
  r.onLeave((code) => { if (room === r) void lost(r.roomId, code); });
  r.send("sync");
  write(session, "meja.room", r.roomId);
  history.replaceState(null, "", `/r/${r.roomId}`);
  set({ error: null });
}

/** Reconnect otomatis SDK menyerah: coba duduk lagi pakai identitas yang sama. */
async function lost(code: string, reason: number) {
  room = null;
  if (reason === 4001) return reset("Meja ini dibuka di tab lain.");
  set({ status: "reconnecting" });
  for (const ms of [500, 2000, 5000]) {
    await wait(ms);
    if (net.status !== "reconnecting") return;
    try {
      const r = await client.joinById(code, { pid, name: savedName() });
      if (net.status !== "reconnecting") { void r.leave(); return; }
      return attach(r);
    } catch { /* coba lagi */ }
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

export const create = (name: string) => open(() => client.create("kartu", { pid, name }));
export const join = (name: string, code: string) => open(() => client.joinById(code.toUpperCase(), { pid, name }));
export function leave() {
  const r = room;
  history.replaceState(null, "", "/");
  reset(null);
  void r?.leave();
}
export const send = (type: string, payload?: unknown) => { if (net.status === "on") room?.send(type, payload); };
/** Bentuk aksinya tergantung game; server yang memeriksa. */
export const act = (a: { t: string; [k: string]: unknown }) => send("action", a);

let oopsNo = 0;
export const oops = (msg: string) => set({ oops: { n: ++oopsNo, msg } });

// Refresh di tengah permainan: langsung duduk lagi.
if (codeFromUrl() && read(session, "meja.room") === codeFromUrl() && savedName()) void join(savedName(), codeFromUrl());
