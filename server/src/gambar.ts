// Tebak Gambar: satu orang menggambar kata rahasia, yang lain rebutan menebak lewat ketikan.
// Goresannya lewat quick() dan packets(), bukan view(), supaya meja tidak dikirim ulang tiap garis.
import type { BotLevel, Levels } from "./bots.js";
import { need, say, type Game, type Rng } from "./game.js";
import { doodle, repertoire } from "./doodles.js";
import {
  addOp,
  allow,
  DARE_INKS,
  isOp,
  plain,
  readGambar,
  WORDS,
  type ArtOp,
  type Dare,
  type DareId,
} from "./gambar-data.js";
import type { ArtPacket, GameEvent, GambarView } from "./protocol.js";
import { cleanLine, Pace } from "./talk.js";

interface Player {
  id: string;
  score: number;
  gain: number;
  hit: boolean;
  hits: number;
  firsts: number;
  drawn: number;
}
/** Batas isi satu gambar */
const MAX_OPS = 600,
  MAX_NUMBERS = 40_000;
/** Kanvas masih kosong selama ini: gilirannya dilewati */
const IDLE = 25;

const near = (a: string, b: string) => {
  if (Math.abs(a.length - b.length) > 1 || b.length < 4) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = 0;
  while (
    j < a.length - i &&
    j < b.length - i &&
    a[a.length - 1 - j] === b[b.length - 1 - j]
  )
    j++;
  return Math.max(a.length, b.length) - i - j === 1;
};

/** Berapa detik sebelum bot menebak pertama kali, dan jarak ke tebakan berikutnya */
const GUESS: Record<BotLevel, { first: number; again: number }> = {
  pemula: { first: 28, again: 20 },
  mudah: { first: 28, again: 20 },
  sedang: { first: 15, again: 11 },
  sulit: { first: 8, again: 5 },
};

export class Gambar implements Game {
  seq = 0;
  winner: string | null = null;
  phase: GambarView["phase"] = "pick";
  players: Player[];
  /** Giliran ke berapa sejak awal */
  private turnNo = 0;
  private pic = 1;
  word = "";
  private choices: string[] = [];
  private used = new Set<string>();
  private open = new Set<number>();
  private left = 0;
  private art: ArtOp[] = [];
  private ops = 0;
  private numbers = 0;
  private out: ArtPacket[] = [];
  private chat: GambarView["chat"] = [];
  private lineNo = 0;
  private near = new Map<string, string>();
  private wrong = new Set<string>();
  private bots: string[] = [];
  private away: string[] = [];
  /** Kapan tiap bot menebak lagi, dalam sisa detik */
  private cues = new Map<string, number>();
  /** Goresan bot yang belum keluar */
  private sketch: ArtOp[] = [];
  private stride = 1;
  private pace = new Pace();
  private best = { p: "", word: "", s: Infinity };
  private missed = 0;
  /** Tantangan yang boleh keluar, dan yang berlaku untuk gambar ini */
  private dares: DareId[] = [];
  private dare: Dare | null = null;
  /** Goresan terakhir ditolak, jadi sambungannya ikut dibuang */
  private barred = false;
  readonly rounds: number;
  readonly limit: number;

  constructor(
    ids: string[],
    mode: string,
    private first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 3 && ids.length <= 8, "Tebak Gambar untuk 3-8 pemain");
    const m = readGambar(mode);
    this.rounds = m.rounds;
    this.limit = m.seconds;
    this.dares = m.dares;
    this.players = ids.map((id) => ({
      id,
      score: 0,
      gain: 0,
      hit: false,
      hits: 0,
      firsts: 0,
      drawn: 0,
    }));
    this.offer();
  }
  get artist() {
    return this.players[(this.first + this.turnNo) % this.players.length].id;
  }
  get turn() {
    return this.winner || this.phase === "reveal" ? "" : this.artist;
  }
  get actors() {
    return this.phase === "pick" && !this.winner ? [this.artist] : [];
  }
  get clockMs() {
    return this.phase === "pick"
      ? 15_000
      : this.phase === "draw"
        ? this.left * 1000
        : 6000;
  }
  get pauseMs() {
    return this.phase === "draw" ? 1000 : 6000;
  }
  private levels: Levels = {};
  crew(bots: string[], away: string[], levels: Levels = {}) {
    this.bots = bots;
    this.away = away;
    this.levels = levels;
  }
  private tempo(id: string) {
    return GUESS[this.levels[id] ?? "sedang"];
  }
  seat(id: string) {
    return {
      cards: 0,
      called: false,
      score: `${this.get(id)?.score ?? 0} poin`,
    };
  }
  private get(id: string) {
    return this.players.find((p) => p.id === id);
  }
  private any<T>(xs: T[]): T {
    return xs[Math.floor(this.rng() * xs.length)];
  }
  private write(p: string, text: string, hit = false) {
    this.chat = [...this.chat, { n: ++this.lineNo, p, text, hit }].slice(-40);
  }

  private offer() {
    this.phase = "pick";
    this.word = "";
    this.choices = WORDS.map((row) => {
      const fresh = row.filter((w) => !this.used.has(w));
      return this.any(fresh.length ? fresh : row);
    });
    this.art = [];
    this.ops = 0;
    this.numbers = 0;
    this.sketch = [];
    const id = this.dares?.length ? this.any(this.dares) : null;
    this.dare =
      id && (id === "warna" ? { id, ink: this.any(DARE_INKS) } : { id });
    this.barred = false;
    this.open.clear();
    this.near.clear();
    this.wrong.clear();
    this.cues.clear();
    for (const p of this.players) {
      p.gain = 0;
      p.hit = false;
    }
  }
  private begin(word: string): GameEvent[] {
    this.word = word;
    this.used.add(word);
    this.phase = "draw";
    this.left = this.limit;
    this.seq++;
    for (const id of this.bots)
      if (id !== this.artist)
        this.cues.set(
          id,
          this.limit - this.tempo(id).first - Math.floor(this.rng() * 15),
        );
    return [say("{p} mulai menggambar", this.artist)];
  }

  // ---------- goresan ----------
  quick(id: string, m: any): ArtPacket | undefined {
    if (m?.t === "all")
      return { pic: this.pic, n: 0, ops: this.art, all: true };
    if (
      m?.t !== "art" ||
      id !== this.artist ||
      this.phase !== "draw" ||
      this.winner ||
      !Array.isArray(m.ops) ||
      m.ops.length > 60
    )
      return;
    this.lay(m.ops.filter(isOp));
  }
  private lay(ops: ArtOp[]) {
    const ok: ArtOp[] = [];
    for (const x of ops) {
      if (x[0] === "m" && this.barred) continue;
      const o = allow(this.art, x, this.dare);
      if (x[0] === "s") this.barred = !o;
      if (!o) continue;
      if (
        o[0] !== "u" &&
        o[0] !== "c" &&
        (this.art.length >= MAX_OPS || this.numbers > MAX_NUMBERS)
      )
        continue;
      this.numbers += o.length;
      addOp(this.art, o);
      ok.push(o);
    }
    if (!ok.length) return;
    this.out.push({ pic: this.pic, n: this.ops, ops: ok });
    this.ops += ok.length;
  }
  packets() {
    return this.out.splice(0);
  }

  // ---------- menebak ----------
  act(id: string, m: any): GameEvent[] {
    const p = this.get(id);
    need(p, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Permainan sudah selesai");
    if (m?.t === "word") {
      need(
        this.phase === "pick" && id === this.artist,
        "Bukan giliranmu menggambar",
      );
      need(this.choices.includes(m.word), "Pilih salah satu kata");
      return this.begin(m.word);
    }
    need(m?.t === "guess", "Pesan tidak dikenal");
    const text = cleanLine(m.text, 40);
    if (!text) return [];
    need(
      id !== this.artist || this.phase === "reveal",
      "Yang menggambar tidak boleh mengetik",
    );
    need(
      this.phase !== "draw" || !p.hit,
      "Kamu sudah menebak benar. Jangan dibocorkan!",
    );
    need(this.pace.ok(id), "Pelan-pelan ngetiknya");
    return this.answer(p, text);
  }
  private answer(p: Player, text: string): GameEvent[] {
    const id = p.id;
    if (this.phase !== "draw") {
      this.write(id, text);
      return [];
    }
    const said = plain(text),
      goal = plain(this.word);
    if (said !== goal) {
      // Kalimat yang memuat jawabannya tidak boleh terbaca orang lain
      need(
        !` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `.includes(
          ` ${this.word.replace(/-/g, " ")} `,
        ),
        "Ketik katanya saja, tanpa kata lain",
      );
      this.wrong.add(said);
      if (near(said, goal)) this.near.set(id, text);
      else this.near.delete(id);
      this.write(id, text);
      return [];
    }
    const early = !this.players.some((x) => x.hit);
    p.hit = true;
    p.hits++;
    if (early) p.firsts++;
    p.gain = 40 + Math.round((60 * this.left) / this.limit) + (early ? 20 : 0);
    p.score += p.gain;
    this.near.delete(id);
    if (early && this.limit - this.left < this.best.s)
      this.best = { p: id, word: this.word, s: this.limit - this.left };
    this.write(id, "", true);
    const ev: GameEvent[] = [
      say("{p} berhasil menebak!", id),
      { t: "points", p: id, n: p.gain },
    ];
    return this.waiting.length ? ev : [...ev, ...this.reveal()];
  }
  /** Yang masih menebak dan sedang ada di mejanya */
  private get waiting() {
    return this.players.filter(
      (p) => p.id !== this.artist && !p.hit && !this.away.includes(p.id),
    );
  }
  private reveal(): GameEvent[] {
    const hits = this.players.filter((p) => p.hit),
      a = this.get(this.artist)!;
    // Bagian penggambar: rata-rata poin penebak, dihitung dari semua yang bisa menebak
    a.gain = Math.round(
      hits.reduce((n, p) => n + p.gain, 0) / (this.players.length - 1),
    );
    a.score += a.gain;
    a.drawn += a.gain;
    if (!hits.length) this.missed++;
    this.phase = "reveal";
    this.seq++;
    return [
      say(
        hits.length === this.players.length - 1
          ? "Semua berhasil menebak"
          : hits.length
            ? `Waktu habis, ${hits.length} orang menebak`
            : "Tidak ada yang berhasil menebak",
      ),
    ];
  }

  step(): GameEvent[] {
    this.seq++;
    if (this.phase === "reveal") return this.next();
    this.left--;
    if (this.sketch.length) this.lay(this.sketch.splice(0, this.stride));
    this.hint();
    const gone = this.away.includes(this.artist) && !this.sketch.length;
    const blank = !this.ops && this.limit - this.left >= (gone ? 6 : IDLE);
    if (blank)
      return [
        say("{p} tidak menggambar, gilirannya dilewati", this.artist),
        ...this.reveal(),
      ];
    if (this.left <= 0 || !this.waiting.length) return this.reveal();
    const ev: GameEvent[] = [];
    for (const [id, at] of [...this.cues])
      if (this.left <= at && this.phase === "draw") ev.push(...this.guess(id));
    return ev;
  }
  /** Huruf dibuka saat waktunya tinggal separuh, lalu seperempat */
  private hint() {
    const letters = [...this.word].flatMap((c, i) =>
        /[a-z]/.test(c) ? [i] : [],
      ),
      most = Math.max(1, Math.floor(letters.length / 3));
    const want =
      this.left <= this.limit / 4
        ? most
        : this.left <= this.limit / 2
          ? Math.ceil(most / 2)
          : 0;
    while (this.open.size < want)
      this.open.add(this.any(letters.filter((i) => !this.open.has(i))));
  }
  private next(): GameEvent[] {
    const total = this.rounds * this.players.length;
    let skipped = 0;
    // Yang sedang tidak di meja dilewati, kecuali semuanya begitu
    do this.turnNo++;
    while (
      this.turnNo < total &&
      this.away.includes(this.artist) &&
      ++skipped < this.players.length
    );
    this.pic++;
    if (this.turnNo >= total) {
      this.turnNo--;
      const top = [...this.players].sort(
          (a, b) => b.score - a.score || b.hits - a.hits,
        ),
        [a, b] = top;
      this.winner = a.score === b.score && a.hits === b.hits ? "draw" : a.id;
      this.pic--;
      return this.winner === "draw"
        ? [say("Poinnya sama kuat")]
        : [{ t: "win", p: a.id }];
    }
    this.offer();
    return [say("{p} giliran menggambar", this.artist)];
  }

  // ---------- bot ----------
  /** Bot menebak dari yang juga terlihat di layar: banyaknya huruf, huruf yang sudah terbuka, dan tebakan yang salah */
  private guess(id: string): GameEvent[] {
    this.cues.set(
      id,
      this.left - this.tempo(id).again - Math.floor(this.rng() * 10),
    );
    const me = this.get(id)!;
    if (!this.ops || me.hit) return [];
    // Kata tidak pernah diulang selama masih ada yang baru; tingkat Sulit mengingat yang sudah keluar
    const mask = this.mask(),
      sharp = this.levels[id] === "sulit";
    const fit = WORDS.flat().filter(
      (w) =>
        w.length === mask.length &&
        !this.wrong.has(plain(w)) &&
        (!sharp || w === this.word || !this.used.has(w)) &&
        [...w].every((c, i) => (mask[i] ? mask[i] === c : /[a-z]/.test(c))),
    );
    return fit.length ? this.answer(me, this.any(fit)) : [];
  }
  bot(id: string): GameEvent[] {
    // Bot cuma bisa menggambar yang ada di buku gambarnya
    const all = repertoire(this.dare),
      known = all.filter((w) => !this.used.has(w));
    const word = this.any(known.length ? known : all);
    const ev = this.act(id, { t: "word", word: (this.choices = [word])[0] });
    this.sketch = doodle(word, this.rng, this.dare).flatMap(cut);
    this.stride = Math.max(
      1,
      Math.ceil(this.sketch.length / (this.limit * 0.45)),
    );
    return ev;
  }
  timeout(id: string): GameEvent[] {
    return this.act(id, { t: "word", word: this.any(this.choices) });
  }

  private mask() {
    return [...this.word].map((c, i) =>
      /[a-z]/.test(c) ? (this.open.has(i) ? c : "") : c,
    );
  }
  recap(ids: string[]) {
    const v = (f: (p: Player) => number) => ids.map((id) => f(this.get(id)!));
    return {
      rows: [
        { label: "Tebakan benar", v: v((p) => p.hits) },
        { label: "Menebak paling dulu", v: v((p) => p.firsts) },
        { label: "Poin dari menggambar", v: v((p) => p.drawn) },
      ],
      facts: [
        ...(this.best.p
          ? [
              {
                label: "Tebakan tercepat",
                text: `{p}, "${this.best.word}" dalam ${this.best.s} detik`,
                p: this.best.p,
                q: "",
              },
            ]
          : []),
        ...(this.missed
          ? [
              {
                label: "Tidak tertebak siapa pun",
                text: `${this.missed} gambar`,
                p: "",
                q: "",
              },
            ]
          : []),
      ],
    };
  }
  view(id: string): Omit<GambarView, "remainingMs" | "totalMs"> {
    const me = this.get(id),
      mine = id === this.artist,
      shown = this.phase === "reveal" || !!this.winner;
    return {
      kind: "gambar",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      artist: this.artist,
      round: Math.min(
        this.rounds,
        Math.floor(this.turnNo / this.players.length) + 1,
      ),
      rounds: this.rounds,
      pic: this.pic,
      dare: this.dare ?? null,
      choices: this.phase === "pick" && mine ? this.choices : [],
      word: this.word && (shown || mine || me?.hit) ? this.word : null,
      mask: this.mask(),
      left: this.phase === "draw" ? this.left : 0,
      limit: this.limit,
      players: this.players.map((p) => ({
        id: p.id,
        score: p.score,
        gain: p.gain,
        hit: p.hit,
      })),
      chat: this.chat,
      near: this.near.get(id) ?? null,
      canGuess:
        !this.winner &&
        (this.phase === "draw"
          ? !mine && !me?.hit
          : this.phase === "reveal" || !mine),
    };
  }
}
/** Garis panjang dipotong, supaya gambar bot muncul pelan-pelan */
function cut(o: ArtOp): ArtOp[] {
  if (o[0] !== "s" || o.length <= 27) return [o];
  const xy = o.slice(3) as number[],
    out: ArtOp[] = [["s", o[1], o[2], ...xy.slice(0, 24)]];
  for (let i = 24; i < xy.length; i += 24)
    out.push(["m", ...xy.slice(i, i + 24)]);
  return out;
}
