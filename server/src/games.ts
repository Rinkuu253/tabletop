// Daftar game. Menambah game baru = satu class yang memenuhi kontrak Game (game.ts),
// satu baris di GAMES, dan satu layar di client.
import type { BotLevel, Levels } from "./bots.js";
import { Balik } from "./balik.js";
import { Bola } from "./bola.js";
import { Blackjack } from "./blackjack.js";
import { Bom } from "./bom.js";
import { Cangkul } from "./cangkul.js";
import { Sevens } from "./sevens.js";
import {
  applyCapsa,
  capsaBot,
  capsaTimeout,
  newCapsa,
  type CapsaState,
} from "./capsa.js";
import { Catur, CATUR_MODES } from "./catur.js";
import { Congklak } from "./congklak.js";
import { EmpatSatu } from "./empatsatu.js";
import { ES_ROUNDS } from "./empatsatu-rules.js";
import { RuleError, type Game, type Rng } from "./game.js";
import { Gambar } from "./gambar.js";
import { GAMBAR_MODES } from "./gambar-data.js";
import { Duel } from "./duel.js";
import { Gaple } from "./gaple.js";
import { Qiuqiu } from "./qiuqiu.js";
import { Ceme } from "./ceme.js";
import { Gundu, GUNDU_MODES } from "./gundu.js";
import { Golf, GOLF_MODES } from "./golf.js";
import { Boling, BOLING_MODES } from "./boling.js";
import { Halma } from "./halma.js";
import { Holdem } from "./holdem.js";
import { LENGTHS, THEMES, type Length, type ThemeId } from "./juragan-data.js";
import { Juragan } from "./juragan.js";
import { Kampung } from "./kampung.js";
import { MODES as KAMPUNG_MODES } from "./kampung-tiles.js";
import { readKapal } from "./kapal-map.js";
import { Kapal, KAPAL_MODES } from "./kapal.js";
import { Labirin } from "./labirin.js";
import { Ludo } from "./ludo.js";
import { Macanan, MACANAN_MODES, readMacanan } from "./macanan.js";
import { Mahjong } from "./mahjong.js";
import { Padang } from "./padang.js";
import { PADANG_MODES } from "./padang-cards.js";
import { Permata } from "./permata.js";
import { MATCH_MODES, readMode } from "./pitch.js";
import { Pool } from "./pool.js";
import { POOL_MODES, readPool } from "./pool-modes.js";
import type {
  Color,
  GameEvent,
  GameId,
  SatuMatch,
  XoxMode,
} from "./protocol.js";
import { Remi } from "./remi.js";
import { Samgong } from "./samgong.js";
import { Susun } from "./susun.js";
import { Rempah } from "./rempah.js";
import { Jagat } from "./jagat.js";
import { JAGAT_MODES, readJagat } from "./jagat-data.js";
import { isRempah, LOBBY_MODES, lobbyRempah } from "./rempah-map.js";
import {
  apply,
  botAction,
  canCall,
  canCatch,
  canDare,
  canDraw,
  canJump,
  fewest,
  leaves,
  nextTurn,
  canPass,
  canPlay,
  newGame,
  spoils,
  topCard,
  type State,
} from "./satu.js";
import { Surakarta } from "./surakarta.js";
import { Truf } from "./truf.js";
import { TRUF_ROUNDS } from "./truf-rules.js";
import { Ular } from "./ular.js";
import { UlarKartu } from "./ular-kartu.js";
import { goalOf, rulesOf, UNO_MODES } from "./uno-rules.js";
import { Werewolf } from "./werewolf.js";
import { WEREWOLF_MODES } from "./werewolf-data.js";
import { Xox } from "./xox.js";

interface Entry {
  /** Pilihan pertama jadi bawaan */
  modes: string[];
  /** Untuk game yang gabungan aturannya terlalu banyak untuk didaftar; modes cukup berisi bawaannya */
  fits?: (mode: string) => boolean;
  /** Sebutan pemain yang ditunjuk dadu pembuka; kosong = aturan gamenya sendiri yang menentukan */
  opener?: string | ((mode: string) => string | undefined);
  /** Untuk game yang kartunya sendiri menunjuk siapa yang mulai: alasannya */
  why?: string;
  /** Kalau juara ronde lalu yang membuka ronde berikutnya: alasannya */
  champ?: string;
  /** Naikkan kalau ronde yang sedang jalan tidak boleh diteruskan dengan aturan atau data yang baru; rondenya dibatalkan, mejanya tetap ada */
  rev?: number;
  /** first = kursi yang ditunjuk dadu. `stacks` = chip tiap kursi, cuma terisi di mode hardcore; tanpa itu pakai chip gratis */
  create(
    ids: string[],
    mode: string,
    first: number,
    rng: Rng,
    stacks?: number[],
    /** Kursi juara ronde lalu di game yang sama; -1 = belum ada */
    champ?: number,
  ): Game;
}
export const GAMES: Record<GameId, Entry> = {
  satu: {
    modes: UNO_MODES,
    opener: "jalan duluan",
    create: (ids, mode, first, rng) => new Satu(ids, mode, first, rng),
  },
  capsa: {
    modes: [],
    why: "Kartu 3 dibuang, 3 tertinggi jalan duluan",
    champ: "Juara ronde lalu jalan duluan",
    create: (ids, _m, _r, rng, _s, champ) =>
      new Capsa(newCapsa(ids, rng, champ), rng),
  },
  blackjack: {
    modes: [],
    create: (ids, _m, _r, rng, stacks) => new Blackjack(ids, rng, stacks),
  },
  juragan: {
    modes: Object.keys(THEMES).flatMap((t) => LENGTHS.map((l) => `${t}-${l}`)),
    opener: "jalan duluan",
    create: (ids, mode, first, rng) =>
      new Juragan(
        ids,
        mode.split("-")[0] as ThemeId,
        first,
        rng,
        mode.split("-")[1] as Length,
      ),
  },
  rempah: {
    // Yang bisa dipilih cuma aturan dasar. `fits` tetap menerima mode lama supaya ronde yang sedang jalan tidak batal
    modes: LOBBY_MODES,
    fits: isRempah,
    rev: 4,
    opener: "jalan duluan",
    create: (ids, mode, first, rng) => {
      const { size, goal } = lobbyRempah(mode);
      return new Rempah(ids, goal, first, rng, size);
    },
  },
  jagat: {
    modes: JAGAT_MODES,
    opener: "jalan duluan",
    create: (ids, mode, first, rng) => {
      const { size, goal, learning } = readJagat(mode);
      // Jagat Raya sudah digabung: meja lamanya mulai ronde baru di Samudra
      return new Jagat(
        ids,
        goal,
        first,
        rng,
        size === "raya" ? "segara" : size,
        learning,
      );
    },
  },
  mahjong: {
    modes: [],
    opener: "jadi bandar",
    create: (ids, _m, first, rng) => new Mahjong(ids, first, rng),
  },
  gaple: {
    modes: [],
    why: "Pemegang balak tertinggi jalan duluan",
    create: (ids, _m, _r, rng) => new Gaple(ids, rng),
  },
  qiuqiu: {
    modes: [],
    opener: "bicara duluan",
    create: (ids, _m, first, rng, stacks) =>
      new Qiuqiu(ids, first, rng, stacks),
  },
  ceme: {
    modes: [],
    opener: "jadi bandar pertama",
    create: (ids, _m, first, rng, stacks) => new Ceme(ids, first, rng, stacks),
  },
  remi: {
    modes: [],
    opener: "jalan duluan",
    create: (ids, _m, first, rng) => new Remi(ids, first, rng),
  },
  cangkul: {
    modes: [],
    opener: "jalan duluan",
    create: (ids, _m, first, rng) => new Cangkul(ids, first, rng),
  },
  sevens: {
    modes: [],
    why: "Pemegang 7 sekop jalan duluan",
    create: (ids, _m, _r, rng, stacks) => new Sevens(ids, rng, stacks),
  },
  bom: {
    modes: ["normal", "kilat", "normal-polos", "kilat-polos"],
    rev: 1,
    opener: "jalan duluan",
    create: (ids, mode, first, rng) => new Bom(ids, mode, first, rng),
  },
  truf: {
    modes: TRUF_ROUNDS,
    create: (ids, mode, first, rng) =>
      new Truf(ids, Number(mode) || 4, first, rng),
  },
  empatsatu: {
    modes: ES_ROUNDS,
    opener: "jalan duluan",
    create: (ids, mode, first, rng) =>
      new EmpatSatu(ids, Number(mode) || 5, first, rng),
  },
  samgong: {
    modes: ["2", "1", "3"],
    opener: "jadi bandar",
    create: (ids, mode, first, rng, stacks) =>
      new Samgong(ids, Number(mode) || 2, first, rng, stacks),
  },
  susun: {
    modes: ["5", "3", "8"],
    create: (ids, mode, _f, rng, stacks) =>
      new Susun(ids, Number(mode) || 5, rng, stacks),
  },
  permata: {
    modes: ["normal", "kilat"],
    opener: "jalan duluan",
    create: (ids, mode, first, rng) => new Permata(ids, mode, first, rng),
  },
  duel: {
    modes: ["normal", "kilat"],
    create: (ids, mode, _f, rng) => new Duel(ids, mode, rng),
  },
  padang: {
    modes: PADANG_MODES,
    create: (ids, mode, _r, rng) => new Padang(ids, Number(mode) || 3, rng),
  },
  poker: {
    modes: [],
    opener: "jadi dealer",
    create: (ids, _m, first, rng, stacks) =>
      new Holdem(ids, first + 1, rng, stacks),
  },
  werewolf: {
    modes: WEREWOLF_MODES,
    create: (ids, mode, _r, rng) => new Werewolf(ids, mode, rng),
  },
  gambar: {
    modes: GAMBAR_MODES,
    opener: "menggambar duluan",
    create: (ids, mode, first, rng) => new Gambar(ids, mode, first, rng),
  },
  ludo: {
    modes: ["cepat", "normal"],
    opener: "jalan duluan",
    create: (ids, mode, first, rng) =>
      new Ludo(ids, mode === "normal" ? 4 : 2, first, rng),
  },
  congklak: {
    modes: [],
    opener: "jalan duluan",
    create: (ids, _m, first, rng) => new Congklak(ids, first, rng),
  },
  xox: {
    modes: ["normal", "hilang", "luas"],
    opener: "jalan duluan",
    create: (ids, mode, first, rng) =>
      new Xox(ids, mode as XoxMode, first, rng),
  },
  ular: {
    modes: ["biasa", "kartu"],
    opener: "jalan duluan",
    create: (ids, mode, first, rng) =>
      mode === "kartu"
        ? new UlarKartu(ids, first, rng)
        : new Ular(ids, first, rng),
  },
  pool: {
    modes: POOL_MODES,
    opener: "break",
    create: (ids, mode, first, rng) => {
      const { bestOf, nine, magic } = readPool(mode);
      return new Pool(ids, first, rng, bestOf, nine, magic);
    },
  },
  bola: {
    modes: MATCH_MODES,
    opener: "tendang duluan",
    create: (ids, mode, first, rng) =>
      new Bola(ids, readMode(mode).firstTo, first, rng, readMode(mode).bestOf),
  },
  catur: {
    modes: CATUR_MODES,
    opener: "pegang putih",
    create: (ids, mode, first, rng) => new Catur(ids, mode, first, rng),
  },
  kapal: {
    modes: KAPAL_MODES,
    opener: "menembak duluan",
    create: (ids, mode, first, rng) => {
      const k = readKapal(mode);
      return new Kapal(ids, k.mode, first, rng, k.arms);
    },
  },
  kampung: {
    modes: KAMPUNG_MODES,
    opener: "jalan duluan",
    create: (ids, mode, first, rng) => new Kampung(ids, mode, first, rng),
  },
  // Kalau perannya sudah dipilih, tidak ada yang perlu diundi
  macanan: {
    modes: MACANAN_MODES,
    opener: (mode) =>
      readMacanan(mode).role === "acak" ? "jadi macan" : undefined,
    create: (ids, mode, first, rng) => new Macanan(ids, mode, first, rng),
  },
  surakarta: {
    modes: [],
    opener: "jalan duluan",
    create: (ids, _m, first, rng) => new Surakarta(ids, first, rng),
  },
  gundu: {
    modes: GUNDU_MODES,
    opener: "nyentil duluan",
    create: (ids, mode, first, rng) => new Gundu(ids, mode, first, rng),
  },
  golf: {
    modes: GOLF_MODES,
    create: (ids, mode, first, rng) => new Golf(ids, mode, first, rng),
  },
  boling: {
    modes: BOLING_MODES,
    opener: "lempar duluan",
    create: (ids, mode, first, rng) => new Boling(ids, mode, first, rng),
  },
  halma: {
    modes: ["6", "10"],
    opener: "jalan duluan",
    create: (ids, mode, first, rng) =>
      new Halma(ids, Number(mode) || 6, first, rng),
  },
  labirin: {
    modes: ["normal", "kilat"],
    opener: "jalan duluan",
    create: (ids, mode, first, rng) => new Labirin(ids, mode, first, rng),
  },
  balik: {
    modes: ["8", "6"],
    opener: "jalan duluan",
    create: (ids, mode, first, rng) => new Balik(ids, mode, first, rng),
  },
};

/** Mode ini ada di game itu */
export const hasMode = (id: GameId, mode: unknown): mode is string =>
  typeof mode === "string" &&
  (GAMES[id].fits?.(mode) ?? GAMES[id].modes.includes(mode));

const indexOf = (players: { id: string }[], id: string) => {
  const p = players.findIndex((x) => x.id === id);
  if (p < 0) throw new RuleError("Kamu tidak ikut ronde ini");
  return p;
};

const slow = (e: GameEvent) =>
  e.t === "draw"
    ? e.n > 1
      ? 900
      : 0
    : e.t === "swap" || e.t === "shift"
      ? 1300
      : e.t === "dare"
        ? 1400
        : e.t === "flip"
          ? 1900
          : e.t === "out"
            ? 1300
            : e.t === "purge"
              ? 700
              : 0;
/** Bot menunggu selama ini saat ada yang lupa bilang SIKAT, supaya tombol di tengah sempat diperebutkan */
const RACE_MS = 3400;
/** Peluang bot ingat bilang SIKAT */
const CALLS: Record<BotLevel, number> = {
  pemula: 0.45,
  mudah: 0.45,
  sedang: 0.8,
  sulit: 0.98,
};
/** Peluang bot ikut berebut tombol SIKAT */
const GRABS: Record<BotLevel, number> = {
  pemula: 0.35,
  mudah: 0.35,
  sedang: 0.7,
  sulit: 0.92,
};
export class Satu implements Game {
  readonly clockMs = 25_000;
  /** Waktu untuk melihat efek kartunya sebelum bot jalan lagi */
  lagMs = 0;
  /** Jeda untuk melihat hasil ronde sebelum ronde berikutnya */
  readonly pauseMs = 8000;
  reactMs = 3000;
  private s: State;
  private match: SatuMatch | null;
  private best = { p: "", n: 0 };
  constructor(
    private ids: string[],
    private mode: string,
    private first: number,
    private rng: Rng,
  ) {
    const goal = goalOf(mode);
    this.s = newGame(ids, mode, rng, first);
    this.match = goal
      ? {
          goal,
          round: 1,
          scores: Object.fromEntries(ids.map((id) => [id, 0])),
          last: null,
        }
      : null;
  }
  get turn() {
    return this.s.winner !== null && !this.winner
      ? ""
      : this.s.players[this.s.turn].id;
  }
  /** Dengan skor, menang ronde belum tentu menang permainan */
  get winner() {
    const w = this.s.winner === null ? null : this.s.players[this.s.winner].id;
    return w && this.match && this.match.scores[w] < this.match.goal ? null : w;
  }
  get actors() {
    return this.s.winner !== null ? [] : [this.turn];
  }
  get seq() {
    return this.s.seq;
  }
  seat(id: string) {
    const p = this.s.players.find((x) => x.id === id),
      cards = p?.hand.length ?? 0;
    const score = this.match
      ? `${this.match.scores[id] ?? 0} poin`
      : p?.out
        ? `tersingkir, ${p.out} kartu`
        : `sisa ${cards}`;
    return { cards, called: p?.called ?? false, score };
  }

  /** Ronde berikutnya; yang mulai bergeser satu kursi */
  step() {
    const m = this.match!,
      seq = this.s.seq + 1;
    this.s = {
      ...newGame(this.ids, this.mode, this.rng, this.first + m.round),
      seq,
    };
    this.match = { ...m, round: m.round + 1, last: null };
    this.lagMs = 1200;
    return [{ t: "start" as const }];
  }
  recap() {
    const m = this.match;
    return m
      ? {
          facts: [
            { label: "Jumlah ronde", text: `${m.round} ronde`, p: "", q: "" },
            {
              label: "Ronde paling untung",
              text: `{p}, ${this.best.n} poin`,
              p: this.best.p,
              q: "",
            },
          ],
        }
      : {};
  }

  private do(p: number, a: Parameters<typeof apply>[2]) {
    const { state, events } = apply(this.s, p, a, this.rng);
    // Dengan serobot, bot memberi manusia kesempatan yang sama tiap giliran (bukan cuma kalau ada yang punya kembarannya)
    if (state.seq !== this.s.seq)
      this.lagMs =
        Math.max(
          rulesOf(state.mode).jump ? 900 : 0,
          state.catchable !== null ? RACE_MS : 0,
        ) + events.reduce((ms, e) => ms + slow(e), 0);
    this.s = state;
    this.reactMs = state.catchable !== null ? 1600 + this.rng() * 1600 : 3000;
    if (state.winner !== null && this.match) {
      const m = this.match,
        id = state.players[state.winner].id,
        hands = spoils(state),
        n = hands.reduce((a, h) => a + h.points, 0);
      this.match = {
        ...m,
        scores: { ...m.scores, [id]: m.scores[id] + n },
        last: { p: id, n, hands, pauseMs: this.pauseMs },
      };
      if (n > this.best.n) this.best = { p: id, n };
      events.push({ t: "points", p: id, n });
    }
    return events;
  }

  act(id: string, m: any) {
    const p = indexOf(this.s.players, id);
    if (m?.t === "play" && typeof m.cardId === "string")
      return this.do(p, {
        t: "play",
        cardId: m.cardId,
        color: m.color as Color,
        target: typeof m.target === "string" ? m.target : undefined,
      });
    if (["draw", "pass", "call", "catch", "dare"].includes(m?.t))
      return this.do(p, { t: m.t });
    throw new RuleError("Pesan tidak dikenal");
  }
  timeout() {
    return this.do(this.s.turn, this.s.drawnId ? { t: "pass" } : { t: "draw" });
  }
  bot(_id = this.turn, level: BotLevel = "sedang") {
    const p = this.s.turn,
      pal = this.jumper(this.botIds);
    if (pal && this.rng() < 0.5) return this.do(...pal);
    const a = botAction(this.s, p, this.rng, level);
    const card =
      a.t === "play" && this.s.players[p].hand.find((c) => c.id === a.cardId);
    const called =
      card &&
      leaves(this.s, p, card) === 1 &&
      canCall(this.s, p) &&
      this.rng() < CALLS[level]
        ? this.do(p, { t: "call" })
        : [];
    return [...called, ...this.do(p, a)];
  }
  private botIds: string[] = [];
  /** Bot yang bisa menyerobot, dan langkahnya */
  private jumper(ids: string[]): [number, Parameters<typeof apply>[2]] | null {
    for (const id of ids) {
      const p = this.s.players.findIndex((x) => x.id === id),
        card = this.s.players[p]?.hand.find((c) => canJump(this.s, p, c));
      if (card)
        return [
          p,
          { t: "play", cardId: card.id, target: fewest(this.s, p).id },
        ];
    }
    return null;
  }
  react(botIds: string[], levels: Levels = {}) {
    this.botIds = botIds;
    const seq = this.s.seq,
      late = this.s.catchable;
    if (late !== null) {
      // Bot yang lupa ikut berebut dengan yang mau menangkapnya
      const who = botIds
        .map((id) => this.s.players.findIndex((x) => x.id === id))
        .filter((p) => p === late || (p >= 0 && canCatch(this.s, p)));
      if (!who.length) return null;
      const p = who[Math.floor(this.rng() * who.length)];
      return () =>
        this.s.catchable === late &&
        this.rng() < GRABS[levels[this.s.players[p].id] ?? "sedang"]
          ? this.do(p, { t: p === late ? "call" : "catch" })
          : [];
    }
    if (this.jumper(botIds))
      return () => {
        const j = this.s.seq === seq ? this.jumper(botIds) : null;
        return j && this.rng() < 0.5 ? this.do(...j) : [];
      };
    return null;
  }

  view(id: string) {
    const g = this.s;
    const p = g.players.findIndex((x) => x.id === id);
    const me = g.players[p];
    return {
      kind: "satu" as const,
      turn: this.turn,
      winner: this.winner,
      top: topCard(g),
      color: g.color,
      dir: g.dir,
      pending: g.pending,
      deck: g.deck.length,
      hand: me?.hand ?? [],
      playable: me
        ? me.hand.filter((c) => canPlay(g, p, c)).map((c) => c.id)
        : [],
      jump: me ? me.hand.filter((c) => canJump(g, p, c)).map((c) => c.id) : [],
      flip: rulesOf(g.mode).flip
        ? {
            dark: g.dark,
            deck: g.deck.at(-1)?.back ?? null,
            behind: Object.fromEntries(
              g.players.map((x) => [
                x.id,
                x.hand
                  .map((c) => c.back!)
                  .sort((a, b) =>
                    `${a.color ?? "z"}${a.value}`.localeCompare(
                      `${b.color ?? "z"}${b.value}`,
                    ),
                  ),
              ]),
            ),
          }
        : null,
      hunt: g.hunt,
      mode: g.mode,
      next: g.players[nextTurn(g)].id,
      match: this.match,
      out: g.players.filter((x) => x.out).map((x) => x.id),
      race:
        g.winner === null && g.catchable !== null
          ? g.players[g.catchable].id
          : null,
      dare: me && canDare(g, p) ? g.players[g.bluff!.by].id : null,
      drawnId: me && g.turn === p ? g.drawnId : null,
      canDraw: !!me && canDraw(g, p),
      canPass: !!me && canPass(g, p),
      canCall: !!me && canCall(g, p),
      canCatch: !!me && canCatch(g, p),
    };
  }
}

class Capsa implements Game {
  readonly clockMs = 40_000;
  constructor(
    private s: CapsaState,
    private rng: Rng,
  ) {}
  get turn() {
    return this.s.players[this.s.turn].id;
  }
  get winner() {
    return this.s.winner === null ? null : this.s.players[this.s.winner].id;
  }
  get actors() {
    return this.winner ? [] : [this.turn];
  }
  get seq() {
    return this.s.seq;
  }
  /** Yang sudah punya peringkat, dari juara 1 */
  get finishOrder() {
    return (this.s.done ?? []).map((i) => this.s.players[i].id);
  }
  seat(id: string) {
    const cards = this.s.players.find((x) => x.id === id)?.hand.length ?? 0,
      place = this.finishOrder.indexOf(id) + 1;
    // Angka pertama dipakai halaman hasil sebagai sisa kartu
    const score = `sisa ${cards}${place && !cards ? ` · juara ${place}` : ""}`;
    return { cards, called: false, score };
  }

  private do(p: number, a: Parameters<typeof applyCapsa>[2]) {
    const { state, events } = applyCapsa(this.s, p, a);
    this.s = state;
    return events;
  }
  act(id: string, m: any) {
    const p = indexOf(this.s.players, id);
    if (m?.t === "pass") return this.do(p, { t: "pass" });
    if (
      m?.t === "play" &&
      Array.isArray(m.cards) &&
      m.cards.length <= 5 &&
      m.cards.every((c: unknown) => typeof c === "string")
    )
      return this.do(p, { t: "play", cards: m.cards });
    throw new RuleError("Pesan tidak dikenal");
  }
  timeout() {
    return this.do(this.s.turn, capsaTimeout(this.s));
  }
  bot(_id = this.turn, level: BotLevel = "sedang") {
    return this.do(this.s.turn, capsaBot(this.s, this.s.turn, level, this.rng));
  }

  view(id: string) {
    const g = this.s;
    const me = g.players.find((x) => x.id === id);
    return {
      kind: "capsa" as const,
      turn: this.turn,
      winner: this.winner,
      hand: me?.hand ?? [],
      table: g.last && {
        by: g.players[g.last.by].id,
        cards: g.last.combo.cards,
        type: g.last.combo.type,
      },
      open: !g.current,
      passed: g.passed.map((i) => g.players[i].id),
      done: this.finishOrder,
      thrown: (g.thrown ?? []).map((t) => ({
        p: g.players[t.p].id,
        cards: t.cards,
      })),
      must: me && this.turn === id ? g.must : null,
    };
  }
}

/** Semua class game, supaya ronde yang disimpan bisa dibaca lagi (snapshot.ts) */
export const CLASSES = [
  Satu,
  Capsa,
  Blackjack,
  Juragan,
  Rempah,
  Jagat,
  Mahjong,
  Gaple,
  Remi,
  Cangkul,
  Sevens,
  Bom,
  Holdem,
  Werewolf,
  Gambar,
  Ludo,
  Congklak,
  Xox,
  Ular,
  UlarKartu,
  Pool,
  Bola,
  Catur,
  Kapal,
  Halma,
  Kampung,
  Truf,
  EmpatSatu,
  Samgong,
  Susun,
  Padang,
  Permata,
  Macanan,
  Surakarta,
  Gundu,
  Labirin,
  Balik,
  Duel,
  Golf,
  Boling,
  Qiuqiu,
  Ceme,
];
