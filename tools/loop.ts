// Menyimpan satu lagu sebagai loop: MP3 di client/src/musik/ dan panjangnya di panjang.json
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const SR = 44100;
/** Potongan di kedua ujung file supaya sambungan loop tidak kena jeda bawaan MP3. Harus sama dengan PAD di client/src/music.ts */
const PAD = 0.25;
const DIR = fileURLToPath(new URL("../client/src/musik/", import.meta.url));

/** Puncak di atas 0,6 ditekuk halus supaya tidak pecah */
const soft = (x: number) => {
  const y = Math.abs(x);
  return Math.sign(x) * (y < 0.6 ? y : 0.6 + 0.3 * Math.tanh((y - 0.6) / 0.3));
};

export function saveLoop(
  id: string,
  l: Float32Array,
  r: Float32Array,
  gain: number,
) {
  mkdirSync(DIR, { recursive: true });
  const n = l.length,
    pad = Math.round(PAD * SR),
    pcm = new Int16Array((n + pad * 2) * 2);
  for (let i = 0; i < pcm.length / 2; i++) {
    const k = (i - pad + n) % n;
    pcm[i * 2] = soft(l[k] * gain) * 32767;
    pcm[i * 2 + 1] = soft(r[k] * gain) * 32767;
  }
  const run = spawnSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-y",
      "-f",
      "s16le",
      "-ar",
      String(SR),
      "-ac",
      "2",
      "-i",
      "-",
      "-map_metadata",
      "-1",
      "-c:a",
      "libmp3lame",
      "-b:a",
      "96k",
      `${DIR}${id}.mp3`,
    ],
    { input: Buffer.from(pcm.buffer), stdio: ["pipe", "inherit", "inherit"] },
  );
  if (run.status !== 0) throw run.error ?? new Error("ffmpeg gagal");
  let all: Record<string, number> = {};
  try {
    all = JSON.parse(readFileSync(`${DIR}panjang.json`, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  all[id] = n / SR;
  writeFileSync(
    `${DIR}panjang.json`,
    `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`,
  );
  console.log(`${id}.mp3: loop ${(n / SR).toFixed(2)} detik`);
}
