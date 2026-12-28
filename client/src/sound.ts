// Efek suara dibuat langsung di browser dengan WebAudio, tanpa file. Musik latar ada di music.ts. Dipanggil lewat announce() dan langkah pion.
const KEY = "meja.suara";
let on = (() => {
  try {
    return localStorage.getItem(KEY) !== "mati";
  } catch {
    return true;
  }
})();
const subs = new Set<() => void>();
export const sound = {
  get: () => on,
  watch: (f: () => void) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
  set(x: boolean) {
    on = x;
    try {
      localStorage.setItem(KEY, x ? "nyala" : "mati");
    } catch {
      /* mode privat */
    }
    subs.forEach((f) => f());
    if (x) {
      wake();
      play("turn");
    }
  },
};

/** Volume 0 sampai 100 yang diingat di perangkat ini */
function dial(key: string, start: number, apply: () => void) {
  let v = (() => {
    try {
      const x = localStorage.getItem(key),
        n = Number(x);
      return x !== null && n >= 0 && n <= 100 ? n : start;
    } catch {
      return start;
    }
  })();
  const subs = new Set<() => void>();
  return {
    get: () => v,
    /** Telinga mendengar volume tidak lurus, jadi angkanya dilengkungkan */
    gain: () => (v / 100) ** 1.5,
    watch: (f: () => void) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    set(x: number) {
      v = x;
      try {
        localStorage.setItem(key, String(x));
      } catch {
        /* mode privat */
      }
      apply();
      subs.forEach((f) => f());
    },
  };
}
export const volume = {
  effects: dial("meja.volume.efek", 100, () => mix()),
  music: dial("meja.volume.musik", 50, () => mix()),
};

let ctx: AudioContext | null = null,
  master: GainNode,
  music: GainNode,
  hiss: AudioBuffer;
function mix() {
  if (!ctx) return;
  master.gain.setTargetAtTime(
    0.5 * volume.effects.gain(),
    ctx.currentTime,
    0.02,
  );
  music.gain.setTargetAtTime(volume.music.gain(), ctx.currentTime, 0.02);
}
const awake = new Set<() => void>();
/** Jalur untuk musik; null sampai layar disentuh. `watch` dipanggil tiap browser menyalakan atau menahan suara */
export const audio = Object.assign(() => (ctx ? { ctx, music } : null), {
  watch: (f: () => void) => {
    awake.add(f);
  },
});
/** Browser baru mengizinkan suara setelah layarnya disentuh */
function wake() {
  if (!ctx) {
    if (typeof AudioContext === "undefined") return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5 * volume.effects.gain();
    music = ctx.createGain();
    music.gain.value = volume.music.gain();
    music.connect(ctx.destination);
    ctx.onstatechange = () => awake.forEach((f) => f());
    const limit = ctx.createDynamicsCompressor();
    master.connect(limit).connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== "running") void ctx.resume();
}
for (const e of ["pointerdown", "keydown"])
  addEventListener(
    e,
    () => {
      if (on) wake();
    },
    { passive: true },
  );

/** Nada; `to` = nada akhirnya kalau meluncur */
function tone(
  at: number,
  f: number,
  len: number,
  vol: number,
  type: OscillatorType = "sine",
  to = f,
) {
  const t = ctx!.currentTime + at,
    o = ctx!.createOscillator(),
    g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + len + 0.02);
}
/** Desis yang disaring di sekitar nada f: ketukan, gesekan kartu, kocokan dadu */
function noise(at: number, f: number, len: number, vol: number, q = 1) {
  const t = ctx!.currentTime + at,
    n = ctx!.createBufferSource(),
    b = ctx!.createBiquadFilter(),
    g = ctx!.createGain();
  n.buffer = hiss;
  b.type = "bandpass";
  b.frequency.value = f;
  b.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  n.connect(b).connect(g).connect(master);
  n.start(t, Math.random() * 0.7);
  n.stop(t + len + 0.02);
}
const SOUNDS = {
  step: () => {
    tone(0, 520, 0.05, 0.16, "triangle", 390);
    noise(0, 1800, 0.03, 0.12, 2);
  },
  dice: () => {
    for (let i = 0; i < 6; i++)
      noise(i * 0.075, 1500 + Math.random() * 1500, 0.045, 0.5, 3);
    noise(0.52, 900, 0.09, 0.7, 2);
  },
  card: () => noise(0, 3200, 0.09, 0.32, 0.8),
  flip: () => {
    noise(0, 2400, 0.16, 0.3, 0.7);
    tone(0.12, 660, 0.18, 0.12, "triangle", 880);
  },
  coin: () => {
    tone(0, 1320, 0.09, 0.14, "square");
    tone(0.07, 1760, 0.22, 0.14, "square");
  },
  build: () => {
    for (const t of [0, 0.13, 0.26]) {
      noise(t, 700, 0.06, 0.6, 3);
      tone(t, 190, 0.08, 0.3, "triangle", 120);
    }
  },
  roar: () => {
    tone(0, 150, 0.9, 0.34, "sawtooth", 52);
    tone(0.04, 96, 0.95, 0.3, "square", 40);
    noise(0.05, 520, 0.9, 0.5, 0.7);
  },
  hit: () => {
    noise(0, 420, 0.07, 0.7, 1.5);
    tone(0, 170, 0.12, 0.4, "sine", 80);
  },
  cannon: () => {
    noise(0, 260, 0.4, 0.9, 0.7);
    tone(0, 130, 0.35, 0.5, "sine", 42);
  },
  splash: () => {
    noise(0, 1500, 0.28, 0.32, 0.6);
    noise(0.08, 2800, 0.3, 0.16, 0.8);
  },
  sonar: () => {
    for (const t of [0, 0.5]) tone(t, 1180, 0.45, 0.2, "sine", 1080);
  },
  shout: () => {
    tone(0, 300, 0.2, 0.2, "sawtooth", 620);
    noise(0, 1200, 0.2, 0.2, 0.6);
  },
  news: () => {
    for (const [i, f] of [784, 784, 1046].entries())
      tone(i * 0.13, f, 0.14, 0.2, "triangle");
  },
  bad: () => {
    for (const [i, f] of [392, 330, 262].entries())
      tone(i * 0.16, f, 0.24, 0.18, "sawtooth", f * 0.94);
  },
  tick: () => {
    for (let i = 0; i < 6; i++)
      tone(i * 0.22, i % 2 ? 1180 : 1480, 0.05, 0.22, "square");
  },
  boom: () => {
    noise(0, 160, 0.9, 1, 0.5);
    noise(0, 700, 0.35, 0.8, 0.6);
    tone(0, 130, 0.8, 0.6, "sine", 30);
  },
  turn: () => {
    tone(0, 660, 0.14, 0.2);
    tone(0.11, 990, 0.26, 0.2);
  },
  sticker: () => tone(0, 480, 0.12, 0.2, "sine", 960),
  win: () => {
    for (const [i, f] of [523, 659, 784, 1046].entries())
      tone(i * 0.12, f, i === 3 ? 0.6 : 0.18, 0.22, "triangle");
    tone(0.36, 784, 0.6, 0.12, "triangle");
  },
  lose: () => {
    for (const [i, f] of [440, 392, 349].entries())
      tone(i * 0.17, f, 0.3, 0.16, "triangle");
  },
};
/** Bunyi racikan game sendiri: fx((tone, noise) => { tone(0, 440, .1, .2); }) */
export function fx(make: (t: typeof tone, n: typeof noise) => void) {
  if (on && ctx && ctx.state === "running" && !document.hidden)
    make(tone, noise);
}
export type SoundId = keyof typeof SOUNDS;
const last = new Map<SoundId, number>();
export function play(id: SoundId) {
  if (
    !on ||
    !ctx ||
    ctx.state !== "running" ||
    (document.hidden && id !== "turn")
  )
    return;
  const now = performance.now();
  if (now - (last.get(id) ?? -99) < 45) return; // beberapa event sekaligus cukup satu bunyi
  last.set(id, now);
  SOUNDS[id]();
}
