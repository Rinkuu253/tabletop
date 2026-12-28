// Catatan satu ronde untuk halaman hasil: hitungan dari event, dan naik turunnya skor tiap pemain.
// Game yang punya rekap sendiri (Monopoly) cukup mengisi recap() di kontrak Game.
import type { Game } from "./game.js";
import type { GameEvent, GameId, RecapView } from "./protocol.js";

/** Berapa yang ditambahkan event ini, dan ke siapa */
type Count = (e: GameEvent) => [string, number] | null;
const on =
  (t: GameEvent["t"]): Count =>
  (e) =>
    e.t === t && "p" in e ? [e.p, 1] : null;
/** Dari kalimat log; angka di kurung pertama dijumlahkan kalau ada */
const log =
  (re: RegExp, who: "p" | "q" = "p"): Count =>
  (e) => {
    const m = e.t === "log" ? re.exec(e.text) : null;
    return m && e.t === "log"
      ? [e[who], m[1] === undefined ? 1 : Number(m[1])]
      : null;
  };
const ROWS: Record<GameId, [string, Count][]> = {
  satu: [
    ["Kartu dimainkan", on("play")],
    ["Kartu diambil", (e) => (e.t === "draw" ? [e.p, e.n] : null)],
    ["Kena skip", on("skip")],
    ["Tantangan berhasil", (e) => (e.t === "dare" && e.ok ? [e.p, 1] : null)],
  ],
  capsa: [
    ["Kombinasi keluar", on("combo")],
    ["Lewat", on("pass")],
  ],
  blackjack: [
    ["Tangan menang", log(/ menang \d/)],
    ["Tangan kalah", log(/ kalah \d/)],
    ["Double dan split", log(/ (?:double|split)$/)],
  ],
  juragan: [],
  rempah: [],
  jagat: [],
  mahjong: [
    ["Buang ubin", on("discard")],
    ["Pon, chi, kan", log(/ (?:PON|CHI|KAN)\b/)],
    ["Riichi", log(/ RIICHI/)],
  ],
  gaple: [
    ["Batu dimainkan", log(/ main \d/)],
    ["Lewat", log(/ lewat$/)],
  ],
  remi: [
    ["Ambil dari tumpukan", log(/ ambil dari tumpukan/)],
    ["Pungut buangan", log(/ pungut buangan/)],
  ],
  cangkul: [
    ["Kartu hasil cangkul", log(/ cangkul (\d+)/)],
    ["Kartu meja diangkut", log(/ ambil (\d+) kartu di meja/)],
  ],
  bom: [
    [
      "Kartu dimainkan",
      (e) => (e.t === "bom" && e.do === "play" ? [e.p, 1] : null),
    ],
    [
      "Paket dibuka",
      (e) => (e.t === "bom" && e.do === "open" ? [e.p, 1] : null),
    ],
    ["Bom dijinakkan", log(/ menjinakkan bom/)],
    ["Kartu diretur", log(/ meretur kartu/)],
    [
      "Kartu didapat dari lawan",
      (e) => (e.t === "bom" && e.do === "take" ? [e.p, 1] : null),
    ],
  ],
  poker: [
    ["Pot dimenangkan", log(/ ambil \d/)],
    ["Fold", log(/ fold$/)],
    ["All-in", log(/ all-in/)],
  ],
  truf: [],
  empatsatu: [],
  werewolf: [],
  gambar: [],
  ludo: [
    ["Dapat angka 6", (e) => (e.t === "die" && e.n === 6 ? [e.p, 1] : null)],
    ["Makan pion lawan", log(/ makan pion/)],
    ["Pion dimakan", log(/ makan pion/, "q")],
  ],
  congklak: [
    ["Giliran jalan", on("sow")],
    ["Biji hasil nembak", log(/ nembak (\d+)/)],
  ],
  xox: [],
  ular: [
    ["Lempar dadu", on("hop")],
    ["Naik tangga", log(/ naik tangga/)],
    ["Digigit ular", log(/ digigit ular/)],
  ],
  pool: [
    ["Sodokan", on("shot")],
    ["Bola masuk", log(/ masukkan (\d+) bola/)],
    ["Pelanggaran", log(/ pelanggaran:/)],
  ],
  bola: [
    ["Tendangan", on("kick")],
    ["Gol", log(/ GOL,/)],
    ["Gol bunuh diri", log(/ bunuh diri/)],
  ],
  catur: [],
  macanan: [],
  surakarta: [],
  kapal: [],
  halma: [],
  kampung: [],
  gundu: [
    ["Sentilan", on("flick")],
    ["Gundu dikeluarkan", log(/ keluarkan (\d+) gundu/)],
    ["Rampasan", log(/ rampas (\d+)/)],
  ],
  pasar: [],
  receh: [],
  padang: [],
  permata: [],
  kereta: [],
  front: [],
  duel: [],
  labirin: [],
  balik: [],
  nelayan: [],
  golf: [],
  boling: [],
  petasan: [["Kena petasan", log(/ kena petasan/)]],
  bohong: [
    ["Ketahuan bohong", log(/ ketahuan bohong/)],
    ["Tuduhan benar", log(/ ketahuan bohong/, "q")],
    ["Salah tuduh", log(/ salah tuduh/)],
    [
      "Kartu diangkut",
      (e) => (e.t === "bohong" && e.do === "take" ? [e.p, e.n] : null),
    ],
  ],
};
/** Skor yang menarik dilihat naik turunnya. low = makin kecil makin bagus */
const SCORE: Partial<Record<GameId, { label: string; low?: boolean }>> = {
  satu: { label: "Sisa kartu", low: true },
  capsa: { label: "Sisa kartu", low: true },
  cangkul: { label: "Sisa kartu", low: true },
  gaple: { label: "Titik di tangan", low: true },
  remi: { label: "Kartu mati", low: true },
  blackjack: { label: "Chip" },
  poker: { label: "Chip" },
  congklak: { label: "Biji di lumbung" },
  ular: { label: "Petak" },
  ludo: { label: "Pion sampai" },
  gambar: { label: "Poin" },
  truf: { label: "Poin tim" },
  empatsatu: { label: "Poin" },
  xox: { label: "Poin" },
  rempah: { label: "Poin" },
  jagat: { label: "Poin" },
  bola: { label: "Skor" },
  pool: { label: "Skor" },
  juragan: { label: "Total" },
  catur: { label: "Nilai buah" },
  surakarta: { label: "Bidak tersisa" },
  kapal: { label: "Kapal tersisa" },
  halma: { label: "Pion sampai" },
  kampung: { label: "Poin" },
  gundu: { label: "Gundu" },
  golf: { label: "Pukulan", low: true },
  boling: { label: "Poin" },
  pasar: { label: "Lapak lengkap" },
  bohong: { label: "Sisa kartu", low: true },
  receh: { label: "Poin" },
  padang: { label: "Poin" },
  permata: { label: "Poin" },
  kereta: { label: "Poin" },
  front: { label: "Poin wilayah" },
  nelayan: { label: "Poin" },
  labirin: { label: "Sisa jarak", low: true },
  balik: { label: "Keping" },
  petasan: { label: "Ronde menang" },
};
const MAX_POINTS = 120;

export class Recap {
  private began = Date.now();
  private ended = 0;
  private sums: Map<string, number>[];
  private scores: Map<string, number[]>;
  private thought = new Map<string, { ms: number; n: number }>();
  private final: RecapView["players"] = [];

  constructor(
    private gameId: GameId,
    private game: Game,
    private ids: string[],
  ) {
    this.sums = ROWS[gameId].map(() => new Map());
    this.scores = new Map(ids.map((id) => [id, []]));
    this.sample();
  }
  private get leftover() {
    return this.ids.some((id) => this.game.seat(id).score.startsWith("sisa"));
  }
  private number(id: string) {
    const m = /-?\d+/.exec(this.game.seat(id).score);
    return m ? Number(m[0]) : null;
  }
  add(events: GameEvent[]) {
    ROWS[this.gameId].forEach(([, count], k) => {
      for (const e of events) {
        const hit = count(e);
        if (hit)
          this.sums[k].set(hit[0], (this.sums[k].get(hit[0]) ?? 0) + hit[1]);
      }
    });
    this.sample();
  }
  private sample() {
    const now = this.ids.map((id) => this.number(id)),
      old = this.ids.map((id) => this.scores.get(id)!.at(-1));
    // Skor yang belum ada (atau dirahasiakan) tidak bisa digambar
    if (now.some((x) => x === null) || now.every((x, i) => x === old[i]))
      return;
    this.ids.forEach((id, i) => this.scores.get(id)!.push(now[i]!));
  }
  think(id: string, ms: number) {
    const t = this.thought.get(id) ?? { ms: 0, n: 0 };
    this.thought.set(id, { ms: t.ms + Math.max(0, ms), n: t.n + 1 });
  }
  /** `winners`: untuk game beregu, semua yang ikut menang */
  finish(
    winner: string | null,
    name: (id: string) => string,
    winners = [winner],
  ) {
    this.ended = Date.now();
    const low = SCORE[this.gameId]?.low ? 1 : -1,
      worst = low * Infinity;
    // Billiard satu babak menulis sisa bola dan UNO satu ronde menulis sisa kartu, jadi makin sedikit makin bagus
    const sign =
      this.gameId === "pool" || this.gameId === "satu"
        ? this.leftover
          ? 1
          : -1
        : low;
    const key = (id: string) => {
      const n = this.number(id);
      return n === null ? (sign > 0 ? Math.abs(worst) : -Math.abs(worst)) : n;
    };
    const seat = this.ids;
    this.ids = [...this.ids].sort(
      (a, b) =>
        Number(winners.includes(b)) - Number(winners.includes(a)) ||
        (key(a) === key(b) ? 0 : sign * (key(a) - key(b))),
    );
    this.final = this.ids.map((id) => ({
      id,
      name: name(id),
      score: this.game.seat(id).score,
      seat: seat.indexOf(id),
    }));
  }
  view(): RecapView {
    const own = this.game.recap?.(this.ids),
      lines = this.ids.map((id) => thin(this.scores.get(id)!));
    const rows =
      own?.rows ??
      ROWS[this.gameId].map(([label], k) => ({
        label,
        v: this.ids.map((id) => this.sums[k].get(id) ?? 0),
      }));
    const pace = this.ids.map((id) => {
      const t = this.thought.get(id);
      return t ? Math.round(t.ms / t.n / 100) / 10 : null;
    });
    return {
      ms: this.ended - this.began,
      players: this.final,
      chart:
        own?.chart !== undefined
          ? own.chart
          : lines[0].length > 2
            ? {
                label:
                  this.gameId === "pool" && this.leftover
                    ? "Sisa bola"
                    : this.gameId === "satu" && !this.leftover
                      ? "Poin"
                      : (SCORE[this.gameId]?.label ?? "Skor"),
                x: "Jalannya ronde",
                lines,
              }
            : null,
      rows: [
        ...rows,
        ...(pace.some((x) => x !== null)
          ? [{ label: "Rata-rata mikir", v: pace, unit: " dtk" }]
          : []),
      ],
      facts: own?.facts ?? [],
    };
  }
}
/** Paling banyak MAX_POINTS titik, yang pertama dan terakhir selalu ikut */
function thin(xs: number[]) {
  if (xs.length <= MAX_POINTS) return xs;
  return Array.from(
    { length: MAX_POINTS },
    (_, i) => xs[Math.round((i * (xs.length - 1)) / (MAX_POINTS - 1))],
  );
}
