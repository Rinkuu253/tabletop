// Musik latar. Satu file per game di musik/, dipasang lewat tools/pasang-musik.ts.
// Diunduh hanya saat gamenya dimainkan, setelah layar disentuh, dan kalau suaranya nyala.
import type { RoomView } from "../../server/src/protocol";
import lengths from "./musik/panjang.json";
import { audio, sound, volume } from "./sound";

/** Potongan di kedua ujung file, di luar bagian yang diulang. Sama dengan PAD di tools/loop.ts */
const PAD = 0.25;
/** Lagu tiga menit di 48 kHz makan 70 MB memori; di sini sepertiga lebih hemat, dan MP3-nya memang tidak berisi nada di atas 16 kHz */
const RATE = 32000;
const urls = import.meta.glob<string>("./musik/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});
/** Nama file → alamat dan panjang bagian yang diulang (detik) */
const SONGS: Record<string, { url: string; len: number }> = Object.fromEntries(
  Object.entries(lengths).flatMap(([id, len]) => {
    const url = urls[`./musik/${id}.mp3`];
    return url ? [[id, { url, len }]] : [];
  }),
);

/** Lagu untuk layar ini. Game atau tema yang belum punya file: hening */
export function songOf(view: RoomView | null): string | null {
  if (!view) return null;
  const g = view.game,
    id =
      view.phase === "lobby"
        ? "lobby"
        : g?.kind === "juragan"
          ? `juragan-${g.theme}`
          : g?.kind === "rempah" && g.jagat
            ? "jagat"
            : g?.kind;
  // Tema yang belum punya lagu sendiri memakai lagu Tuan Tanah biasa
  return id && id in SONGS
    ? id
    : id?.startsWith("juragan-") && "juragan-normal" in SONGS
      ? "juragan-normal"
      : null;
}

/** Nama lagunya kalau filenya ada, selain itu null */
export const songNamed = (id: string) => (id in SONGS ? id : null);

let want: string | null = null;
let ready: { id: string; buffer: AudioBuffer } | null = null,
  loading: string | null = null,
  retryAt = 0;
let now: {
  id: string;
  node: AudioBufferSourceNode;
  fade: GainNode;
  from: number;
} | null = null;
/** Tempat berhenti terakhir, supaya pindah tab sebentar tidak mengulang lagu dari awal */
let left: { id: string; at: number } | null = null;

async function load(id: string) {
  if (loading === id || performance.now() < retryAt) return;
  loading = id;
  try {
    const res = await fetch(SONGS[id].url);
    if (!res.ok) throw new Error(String(res.status));
    const buffer = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(
      await res.arrayBuffer(),
    );
    if (want === id) ready = { id, buffer };
  } catch {
    retryAt =
      performance.now() +
      15_000; /* musik cuma pelengkap: main tetap jalan tanpa musik */
  }
  if (loading === id) loading = null;
  sync();
}

function stop(ctx: AudioContext) {
  if (!now) return;
  const { id, node, fade, from } = now,
    t = ctx.currentTime;
  left = { id, at: (t - from) % SONGS[id].len };
  fade.gain.cancelScheduledValues(t);
  fade.gain.setTargetAtTime(0, t, 0.15);
  node.stop(t + 0.9);
  now = null;
}

function sync() {
  const out = audio();
  if (!out) return;
  const { ctx, music } = out,
    id =
      want && sound.get() && volume.music.get() > 0 && !document.hidden
        ? want
        : null;
  if (now && now.id !== id) stop(ctx);
  if (!id || now || ctx.state !== "running") return;
  if (ready?.id !== id) {
    ready = null;
    void load(id);
    return;
  }
  const node = ctx.createBufferSource(),
    fade = ctx.createGain(),
    at = left?.id === id ? left.at : 0,
    t = ctx.currentTime;
  node.buffer = ready.buffer;
  node.loop = true;
  node.loopStart = PAD;
  node.loopEnd = PAD + SONGS[id].len;
  fade.gain.setValueAtTime(0, t);
  fade.gain.setTargetAtTime(1, t, 0.5);
  node.playbackRate.value = pace;
  node.connect(fade).connect(music);
  node.start(t, PAD + at);
  now = { id, node, fade, from: t - at };
}
sound.watch(sync);
volume.music.watch(sync);
audio.watch(sync);
document.addEventListener("visibilitychange", sync);

let pace = 1;
/** Musik dipercepat sedikit saat suasana menegang; 1 = biasa */
export function setPace(x: number) {
  pace = x;
  const c = audio()?.ctx;
  if (now && c) now.node.playbackRate.setTargetAtTime(x, c.currentTime, 0.6);
}

/** Lagu yang seharusnya terdengar sekarang; null = hening */
export function setSong(id: string | null) {
  if (id === want) return;
  want = id;
  left = null;
  retryAt = 0;
  sync();
}
