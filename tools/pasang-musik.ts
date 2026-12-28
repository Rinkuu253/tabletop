// Memasang lagu jadi (misalnya dari Flow Music) sebagai loop:
//   node tools/pasang-musik.ts <file> <nama> [mulai] [akhir] [--bpm=100]
// Isi --bpm kalau temponya diketahui dan tetap: panjang loop jadi pas sekian birama 4/4.
// <nama>: lobby, nama game di kode (satu, capsa, ludo, ...), atau juragan-<tema>. `mulai` dan `akhir` dalam detik, boleh kosong.
import { spawnSync } from "node:child_process";
import { saveLoop, SR } from "./loop.ts";

/** Kekerasan semua lagu disamakan ke sini, dan panjang silangan di sambungan loop */
const LUFS = -19.5,
  CROSS = 1.5;

const args = process.argv.slice(2),
  bpm = Number(args.find((x) => x.startsWith("--bpm="))?.slice(6) ?? 0);
const [file, id, from, to] = args.filter((x) => !x.startsWith("--"));
if (!file || !/^[a-z0-9-]+$/.test(id ?? "")) {
  console.error(
    "Pakai: node tools/pasang-musik.ts <file> <nama> [mulai] [akhir] [--bpm=100]",
  );
  process.exit(1);
}

const ffmpeg = (args: string[], input?: Buffer) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...args], {
    input,
    maxBuffer: 2 ** 30,
  });
  if (r.status !== 0) throw r.error ?? new Error(r.stderr.toString());
  return r;
};
const raw = ffmpeg([
  "-v",
  "error",
  "-i",
  file,
  "-vn",
  "-f",
  "f32le",
  "-ac",
  "2",
  "-ar",
  String(SR),
  "-",
]).stdout;
const pcm = new Float32Array(new Uint8Array(raw).buffer),
  total = pcm.length / 2;

/** Energi per 10 ms, untuk mencari batas lagu dan mencocokkan ketukan */
const HOP = SR / 100,
  env = new Float32Array(Math.floor(total / HOP));
for (let h = 0; h < env.length; h++) {
  let e = 0;
  for (let i = h * HOP * 2; i < (h + 1) * HOP * 2; i++) e += pcm[i] ** 2;
  env[h] = Math.sqrt(e / HOP / 2);
}
const mean = (a: number, b: number) => {
  let s = 0;
  for (let i = a; i < b; i++) s += env[i];
  return s / (b - a);
};
const usual = [...env].sort((a, b) => a - b)[env.length >> 1];

let a = from ? Math.round(Number(from) * 100) : 0,
  b = to ? Math.min(env.length, Math.round(Number(to) * 100)) : env.length;
if (!from) while (a < b && env[a] < usual * 0.1) a++; // hening di awal
if (!to) while (b - a > 200 && mean(b - 200, b) < usual * 0.6) b -= 10; // lagu yang memelan di akhir
const cross = CROSS * 100;
if (!(b - a > 1000))
  throw new Error("Bagian yang dipakai kurang dari 10 detik");

/** Nada yang berbunyi tiap 0,1 detik (Goertzel, C3 sampai B6), supaya akor sebelum dan sesudah sambungan nyambung */
const STEP = SR / 10,
  WIN = 8192,
  NOTES = 48,
  chords = new Map<number, Float32Array>();
function chord(at: number) {
  const known = chords.get(at);
  if (known) return known;
  const out = new Float32Array(NOTES);
  for (let k = 0; k < NOTES; k++) {
    const c = 2 * Math.cos((2 * Math.PI * 130.813 * 2 ** (k / 12)) / SR);
    let p = 0,
      q = 0;
    for (let i = 0; i < WIN; i++) {
      const j = (at + i) * 2,
        x = j + 1 < pcm.length ? pcm[j] + pcm[j + 1] : 0,
        y = x * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WIN)) + c * p - q;
      q = p;
      p = y;
    }
    out[k] = Math.sqrt(Math.sqrt(Math.max(0, p * p + q * q - c * p * q)));
  }
  chords.set(at, out);
  return out;
}
const cosine = (u: ArrayLike<number>, v: ArrayLike<number>) => {
  let uv = 0,
    uu = 0,
    vv = 0;
  for (let i = 0; i < u.length; i++) {
    uv += u[i] * v[i];
    uu += u[i] ** 2;
    vv += v[i] ** 2;
  }
  return uv / Math.sqrt(uu * vv || 1);
};

/** Hentakan: kenaikan energi. Sambungan dicari di tempat hentakan dan nadanya paling mirip dengan awal lagu, supaya ketukannya tidak lompat */
const hit = env.map((x, i) => (i ? Math.max(0, x - env[i - 1]) : 0)),
  s = a * HOP,
  max = b - a - cross;
const beats = (n: number) => {
  const m = Math.min(800, b - a - n);
  return cosine(hit.subarray(a, a + m), hit.subarray(a + n, a + n + m));
};
const tones = (n: number) => {
  let t = 0,
    m = 0;
  for (let at = 0; at < 8 * SR && s + n + at + WIN < b * HOP; at += STEP * 2) {
    t += cosine(chord(s + at), chord(s + n + at));
    m++;
  }
  return m ? t / m : 0;
};
/** Panjang loop yang mungkin, dalam sampel */
let options: number[] = [];
const min = to ? max - 100 : Math.floor((b - a) * 0.7);
if (bpm) {
  const bar = (240 / bpm) * SR;
  for (
    let k = Math.ceil(((to ? max - 25000 / bpm : min) * HOP) / bar);
    k * bar <= max * HOP;
    k++
  )
    options.push(Math.round(k * bar));
} else
  options = Array.from({ length: max - min + 1 }, (_, i) => min + i)
    .sort((x, y) => beats(y) - beats(x))
    .slice(0, 40)
    .map((x) => x * HOP);
if (!options.length) throw new Error("Tidak ada panjang loop yang muat");
const scored = options
  .map((n) => {
    const hits = beats(Math.round(n / HOP)),
      tone = tones(n);
    return { n, hits, tone, score: hits + tone * 2 };
  })
  .sort((x, y) => y.score - x.score);
const { n, hits, tone } = scored[0];

const x = cross * HOP,
  l = new Float32Array(n),
  r = new Float32Array(n);
for (let i = 0; i < n; i++) {
  const w = i < x ? Math.sin((i / x) * (Math.PI / 2)) : 1,
    v = i < x ? Math.cos((i / x) * (Math.PI / 2)) : 0;
  l[i] = pcm[(s + i) * 2] * w + (v && pcm[(s + n + i) * 2] * v);
  r[i] = pcm[(s + i) * 2 + 1] * w + (v && pcm[(s + n + i) * 2 + 1] * v);
}
const both = new Float32Array(n * 2);
for (let i = 0; i < n; i++) {
  both[i * 2] = l[i];
  both[i * 2 + 1] = r[i];
}
const loud = Number(
  /I:\s+(-?[\d.]+) LUFS\s+Threshold/.exec(
    ffmpeg(
      [
        "-f",
        "f32le",
        "-ar",
        String(SR),
        "-ac",
        "2",
        "-i",
        "-",
        "-af",
        "ebur128=framelog=quiet",
        "-f",
        "null",
        "-",
      ],
      Buffer.from(both.buffer),
    ).stderr.toString(),
  )?.[1],
);
if (!Number.isFinite(loud)) throw new Error("Kekerasan lagu tidak terbaca");
console.log(
  `Dipakai ${(a / 100).toFixed(2)} sampai ${(a / 100 + n / SR).toFixed(2)} detik${bpm ? ` (${Math.round(((n / SR) * bpm) / 240)} birama)` : ""}, kecocokan ketukan ${(hits * 100).toFixed(0)}% dan nada ${(tone * 100).toFixed(0)}%, ${loud} LUFS`,
);
if (hits < 0.4 || tone < 0.7)
  console.log(
    "Sambungannya mungkin terasa. Dengarkan, lalu coba atur mulai dan akhirnya.",
  );
saveLoop(id, l, r, 10 ** ((LUFS - loud) / 20));
