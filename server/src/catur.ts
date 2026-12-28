// Catur: aturan lengkap, ditambah menyerah dan tawaran seri. Langkah dan bot ada di catur-rules.ts.
import {
  evaluate,
  from,
  note,
  Position,
  promo,
  square,
  think,
  to,
  type Level,
  type Move,
} from "./catur-rules.js";
import { need, say, type Game, type Rng } from "./game.js";
import type { CaturEnd, CaturView, GameEvent } from "./protocol.js";

export const PACES = [60, 180, 20];
/** Mode = waktu tiap langkah dalam detik; kekuatan botnya diatur dari tingkat bot di meja */
export const CATUR_MODES = PACES.map(String);
export const readCatur = (mode: string) =>
  PACES.includes(Number(mode)) ? Number(mode) : PACES[0];
const NAMES = ["", "pion", "kuda", "gajah", "benteng", "menteri", "raja"];
/** Nilai buah yang biasa dipakai orang */
export const POINTS = [0, 1, 3, 3, 5, 9, 0];
/** Setelah ditolak, menunggu sekian langkah sendiri sebelum boleh menawar seri lagi */
export const OFFER_GAP = 5;

export class Catur implements Game {
  seq = 0;
  winner: string | null = null;
  end: CaturEnd | null = null;
  readonly clockMs: number;
  /** Bot butuh sebentar untuk menimbang tawaran seri */
  readonly reactMs = 1500;
  /** [putih, hitam] */
  readonly ids: string[];
  private men: CaturView["men"] = [];
  private notes: string[] = [];
  private taken: number[][] = [[], []];
  private last: [number, number] | null = null;
  private offer: string | null = null;
  /** Banyaknya langkah saat tiap pemain terakhir menawar */
  private asked = [-99, -99];
  private seen = new Map<string, number>();
  private legal: Move[] = [];
  private checks = [0, 0];

  constructor(
    seats: string[],
    mode: string,
    first: number,
    private rng: Rng,
    private pos = new Position(),
  ) {
    need(seats.length === 2, "Catur untuk 2 pemain");
    this.ids = [seats[first % 2], seats[1 - (first % 2)]];
    this.clockMs = readCatur(mode) * 1000;
    pos.board.forEach((p, at) => {
      if (p) this.men.push({ id: at, k: Math.abs(p), side: p > 0 ? 0 : 1, at });
    });
    this.seen.set(pos.key, 1);
    this.legal = pos.legal();
  }
  private get cur() {
    return this.pos.side === 1 ? 0 : 1;
  }
  get turn() {
    return this.ids[this.cur];
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }

  private finish(end: CaturEnd, winner: string): GameEvent[] {
    this.end = end;
    this.winner = winner;
    this.offer = null;
    return winner === "draw" ? [] : [{ t: "win", p: winner }];
  }
  private play(m: Move): GameEvent[] {
    const { pos } = this,
      c = this.cur,
      id = this.ids[c],
      a = from(m),
      t = to(m),
      prey = pos.prey(m),
      man = this.men.find((x) => x.at === a)!;
    this.notes.push(note(pos, m));
    const ev: GameEvent[] = [{ t: "place", p: id, take: prey >= 0 }];
    if (prey >= 0) {
      const dead = this.men.find((x) => x.at === prey)!;
      this.men = this.men.filter((x) => x !== dead);
      this.taken[c].push(dead.k);
      ev.push(say(`{p} makan ${NAMES[dead.k]} di ${square(prey)}`, id));
    } else
      ev.push(
        say(
          pos.isCastle(m)
            ? "{p} rokade"
            : `{p} jalan ${NAMES[man.k]} ke ${square(t)}`,
          id,
        ),
      );
    if (pos.isCastle(m))
      this.men.find((x) => x.at === (t > a ? a + 3 : a - 4))!.at =
        t > a ? a + 1 : a - 1;
    man.at = t;
    if (promo(m)) {
      man.k = promo(m);
      ev.push(say(`{p} promosi jadi ${NAMES[man.k]}`, id));
    }
    pos.make(m);
    this.last = [a, t];
    this.seq++;
    if (this.offer && this.offer !== id) this.offer = null; // dijawab dengan jalan terus
    const count = (this.seen.get(pos.key) ?? 0) + 1;
    this.seen.set(pos.key, count);
    this.legal = pos.legal();
    const check = pos.check;
    if (check) this.checks[c]++;
    if (!this.legal.length)
      return [
        ...ev,
        say(check ? "{p} skakmat" : "Pat, tidak ada langkah yang sah", id),
        ...this.finish(check ? "mat" : "pat", check ? id : "draw"),
      ];
    if (pos.bare)
      return [
        ...ev,
        say("Buahnya tidak cukup untuk skakmat"),
        ...this.finish("kurang", "draw"),
      ];
    if (count >= 3)
      return [
        ...ev,
        say("Posisi yang sama tiga kali"),
        ...this.finish("ulang", "draw"),
      ];
    if (pos.half >= 100)
      return [
        ...ev,
        say("50 langkah tanpa makan atau pion jalan"),
        ...this.finish("limapuluh", "draw"),
      ];
    if (check) ev.push(say("{p} skak", id));
    return ev;
  }
  private canOffer(id: string) {
    return (
      !this.winner &&
      !this.offer &&
      this.notes.length - this.asked[this.ids.indexOf(id)] >= OFFER_GAP * 2
    );
  }

  act(id: string, m: any): GameEvent[] {
    need(this.ids.includes(id) && !this.winner, "Kamu tidak ikut ronde ini");
    if (m?.t === "resign") {
      this.seq++;
      return [
        say("{p} menyerah", id),
        ...this.finish(
          "menyerah",
          this.ids.find((x) => x !== id)!,
        ),
      ];
    }
    if (m?.t === "offer") {
      need(!this.offer, "Masih ada tawaran seri yang belum dijawab");
      need(
        this.canOffer(id),
        `Tunggu ${OFFER_GAP} langkah dulu sebelum menawar seri lagi`,
      );
      this.offer = id;
      this.asked[this.ids.indexOf(id)] = this.notes.length;
      return [say("{p} menawar seri", id)];
    }
    if (m?.t === "accept" || m?.t === "decline") {
      need(this.offer && this.offer !== id, "Tidak ada tawaran seri");
      if (m.t === "decline") {
        this.offer = null;
        return [say("{p} menolak seri", id)];
      }
      this.seq++;
      return [say("{p} setuju seri", id), ...this.finish("sepakat", "draw")];
    }
    need(m?.t === "move", "Pesan tidak dikenal");
    need(this.turn === id, "Belum giliran kamu");
    const move = this.legal.find(
      (x) => from(x) === m.from && to(x) === m.to && promo(x) === (m.up ?? 0),
    );
    need(move !== undefined, "Langkah itu tidak sah");
    return this.play(move);
  }
  bot(_id = this.turn, level: Level = "sedang"): GameEvent[] {
    return this.play(think(this.pos, level, this.rng, this.seen).move);
  }
  timeout(): GameEvent[] {
    return [
      say("Waktu {p} habis, langkahnya dipilihkan", this.turn),
      ...this.play(think(this.pos, "mudah", this.rng, this.seen).move),
    ];
  }
  react(botIds: string[]) {
    const by = this.offer,
      bot = by && botIds.find((id) => id !== by && this.ids.includes(id));
    if (!bot || this.winner) return null;
    return () => {
      if (this.offer !== by || this.winner) return [];
      // Bot setuju kalau posisinya sendiri tidak lebih baik
      const mine = evaluate(this.pos) * (this.turn === bot ? 1 : -1);
      return this.act(bot, {
        t: mine <= (this.notes.length > 80 ? 40 : -80) ? "accept" : "decline",
      });
    };
  }

  private worth(side: number) {
    return this.men.reduce(
      (n, x) => n + (x.side === side ? POINTS[x.k] : 0),
      0,
    );
  }
  seat(id: string) {
    return {
      cards: 0,
      called: false,
      score:
        this.winner === "draw"
          ? "Seri"
          : `${this.worth(this.ids.indexOf(id))} nilai buah`,
    };
  }
  recap(ids: string[]) {
    const of = (f: (side: number) => number) =>
      ids.map((id) => f(this.ids.indexOf(id)));
    return {
      rows: [
        { label: "Buah dimakan", v: of((s) => this.taken[s].length) },
        { label: "Skak", v: of((s) => this.checks[s]) },
      ],
      facts: [
        {
          label: "Lama permainan",
          text: `${Math.ceil(this.notes.length / 2)} langkah`,
          p: "",
          q: "",
        },
        { label: "Pegang putih", text: "{p}", p: this.ids[0], q: "" },
      ],
    };
  }
  view(id: string): Omit<CaturView, "remainingMs" | "totalMs"> {
    const mine = this.turn === id && !this.winner;
    return {
      kind: "catur",
      turn: this.winner ? "" : this.turn,
      winner: this.winner,
      ids: this.ids,
      men: this.men,
      moves: mine ? this.legal.map((m) => [from(m), to(m), promo(m)]) : [],
      last: this.last,
      check: this.pos.check ? this.pos.king[this.cur] : null,
      notes: this.notes,
      taken: this.taken,
      offer: this.offer,
      canOffer: this.ids.includes(id) && this.canOffer(id),
      end: this.end,
    };
  }
}
