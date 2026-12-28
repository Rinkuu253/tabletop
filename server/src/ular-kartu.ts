// Ular Tangga dengan kartu iseng: sebelum melempar dadu boleh memainkan satu kartu untuk menolong diri atau mengerjai lawan.
import type { BotLevel } from "./bots.js";
import { need, say, type Rng } from "./game.js";
import type { GameEvent, IsengId, UlarView } from "./protocol.js";
import { slips } from "./ponder.js";
import { END, land, Ular, type Jump } from "./ular.js";

/** Kartu awal, paling banyak dipegang, petak kado, turunnya ular kecil, dorongan mundur, dan ular kecil paling banyak di papan */
export const START = 3,
  HOLD = 4,
  GIFTS = 8,
  DROP = 10,
  PUSH = 6,
  TRAPS = 6;
export interface IsengCard {
  id: IsengId;
  name: string;
  about: string;
  /** Yang dipilih saat memainkannya */ pick:
    "lawan" | "petak" | "angka" | null;
  /** Banyaknya di kocokan */ odds: number;
}
export const ISENG: Record<IsengId, IsengCard> = {
  tukar: {
    id: "tukar",
    name: "Tukar Posisi",
    about: "Pionmu bertukar petak dengan pion lawan pilihanmu.",
    pick: "lawan",
    odds: 2,
  },
  pasang: {
    id: "pasang",
    name: "Pasang Ular",
    about: `Taruh ular kecil di petak kosong. Siapa pun yang berhenti di situ turun ${DROP} petak, termasuk kamu. Sekali menggigit, ularnya pergi.`,
    pick: "petak",
    odds: 3,
  },
  kebal: {
    id: "kebal",
    name: "Kebal Ular",
    about: "Gigitan ular berikutnya tidak mempan. Berlaku sampai terpakai.",
    pick: null,
    odds: 3,
  },
  pilih: {
    id: "pilih",
    name: "Dadu Akal",
    about: "Tentukan sendiri angka dadumu kali ini.",
    pick: "angka",
    odds: 2,
  },
  dorong: {
    id: "dorong",
    name: "Dorong",
    about: `Lawan pilihanmu mundur ${PUSH} petak. Kalau berhenti di ular atau tangga, tetap berlaku.`,
    pick: "lawan",
    odds: 3,
  },
  tidur: {
    id: "tidur",
    name: "Nina Bobo",
    about: "Lawan pilihanmu ketiduran dan melewatkan satu giliran.",
    pick: "lawan",
    odds: 2,
  },
  dobel: {
    id: "dobel",
    name: "Dobel",
    about: "Lemparanmu berikutnya maju dua kali lipat.",
    pick: null,
    odds: 3,
  },
};
const DECK = Object.values(ISENG).flatMap((c) =>
  Array<IsengId>(c.odds).fill(c.id),
);

interface State {
  hand: IsengId[];
  kebal: boolean;
  tidur: boolean;
}
interface Move {
  t: "iseng";
  card: IsengId;
  q?: string;
  n?: number;
}

/** Petak yang boleh dipasangi ular kecil: kepala dan ekornya tidak menimpa apa pun */
export function trapSpots(
  jumps: Jump[],
  traps: number[],
  gifts: number[],
  pawns: number[],
): number[] {
  if (traps.length >= TRAPS) return [];
  const used = new Set([
      ...jumps.flatMap((j) => [j.from, j.to]),
      ...traps.flatMap((t) => [t, t - DROP]),
      ...gifts,
    ]),
    out: number[] = [];
  for (let n = DROP + 1; n < END; n++)
    if (!used.has(n) && !used.has(n - DROP) && !pawns.includes(n)) out.push(n);
  return out;
}

export class UlarKartu extends Ular {
  override readonly clockMs: number = 30_000;
  readonly gifts: number[] = [];
  traps: number[] = [];
  private readonly held: Record<string, State>;
  /** Kartu sudah dimainkan untuk lemparan ini */
  private played = false;
  private dobel = false;

  constructor(ids: string[], first: number, rng: Rng, jumps?: Jump[]) {
    super(ids, first, rng, jumps);
    this.held = Object.fromEntries(
      ids.map((id) => [
        id,
        {
          hand: Array.from({ length: START }, () => this.draw()),
          kebal: false,
          tidur: false,
        },
      ]),
    );
    // Satu kado di tiap potongan papan, supaya tidak menumpuk di satu tempat
    const used = new Set(this.jumps.flatMap((j) => [j.from, j.to])),
      span = Math.floor((END - 6) / GIFTS);
    for (let k = 0; k < GIFTS; k++) {
      const free = Array.from(
        { length: span },
        (_, i) => 4 + k * span + i,
      ).filter((n) => !used.has(n));
      if (free.length) this.gifts.push(free[Math.floor(rng() * free.length)]);
    }
  }
  private draw() {
    return DECK[Math.floor(this.rng() * DECK.length)];
  }
  private spots() {
    return trapSpots(
      this.jumps,
      this.traps,
      this.gifts,
      this.players.map((p) => p.pos),
    );
  }

  override act(id: string, m: any): GameEvent[] {
    if (m?.t !== "iseng") {
      need(this.actors.includes(id), "Belum giliran kamu");
      need(m?.t === "roll", "Lempar dadu dulu");
      this.seq++;
      return this.throw(1 + Math.floor(this.rng() * 6));
    }
    need(this.actors.includes(id), "Belum giliran kamu");
    need(!this.played, "Satu kartu saja tiap lemparan");
    const mine = this.held[id],
      k = mine.hand.indexOf(m.card),
      me = this.players[this.cur];
    need(k >= 0, "Kartu itu tidak ada di tanganmu");
    const card = ISENG[m.card as IsengId];
    let q = "",
      n = 0;
    const ev: GameEvent[] = [];
    if (card.pick === "lawan") {
      const foe = this.players.find((p) => p.id === m.q && p.id !== id);
      need(foe, "Pilih dulu lawannya");
      q = foe.id;
      if (card.id === "tidur") need(!this.held[q].tidur, "Dia sudah tidur");
      if (card.id === "dorong") need(foe.pos > 1, "Dia masih di awal papan");
      if (card.id === "tukar")
        need(foe.pos !== me.pos, "Kalian di petak yang sama");
    } else if (card.pick === "angka") {
      n = m.n;
      need(Number.isInteger(n) && n >= 1 && n <= 6, "Pilih angka 1 sampai 6");
    } else if (card.pick === "petak") {
      n = m.n;
      need(this.traps.length < TRAPS, "Papan sudah penuh ular kecil");
      need(
        this.spots().includes(n),
        "Ular kecil tidak bisa dipasang di petak itu",
      );
    } else if (card.id === "kebal") need(!mine.kebal, "Kamu masih kebal");

    this.seq++;
    mine.hand.splice(k, 1);
    this.played = true;
    this.lagMs = 1500;
    ev.push({ t: "iseng", p: id, card: card.id, q, n });
    if (card.id === "tukar") {
      const foe = this.players.find((p) => p.id === q)!,
        a = me.pos,
        b = foe.pos;
      me.pos = b;
      foe.pos = a;
      ev.push(
        say("{p} bertukar posisi dengan {q}", id, q),
        { t: "geser", p: id, from: a, to: b },
        { t: "geser", p: q, from: b, to: a },
      );
      this.lagMs += 1400;
    } else if (card.id === "pasang") {
      this.traps.push(n);
      ev.push(say(`{p} memasang ular kecil di petak ${n}`, id));
    } else if (card.id === "kebal") {
      mine.kebal = true;
      ev.push(say("{p} kebal dari satu gigitan ular", id));
    } else if (card.id === "tidur") {
      this.held[q].tidur = true;
      ev.push(say("{p} meninabobokan {q}", id, q));
    } else if (card.id === "dobel") {
      this.dobel = true;
      ev.push(say("Lemparan {p} berikutnya dobel", id));
    } else if (card.id === "dorong") {
      const i = this.players.findIndex((p) => p.id === q),
        from = this.players[i].pos,
        to = Math.max(1, from - PUSH);
      ev.push(say(`{p} mendorong {q} mundur ke petak ${to}`, id, q), {
        t: "geser",
        p: q,
        from,
        to,
      });
      this.lagMs += 700;
      this.arrive(i, to, ev);
    } else {
      ev.push(say(`{p} memilih angka ${n}`, id));
      return [...ev, ...this.throw(n)];
    }
    return ev;
  }
  private throw(d: number) {
    const steps = this.dobel ? d * 2 : d;
    this.dobel = this.played = false;
    const ev = this.go(d, steps);
    if (steps > d)
      ev.splice(
        1,
        0,
        say(`{p} maju dobel, ${steps} petak`, ev[0].t === "die" ? ev[0].p : ""),
      );
    return ev;
  }
  protected override arrive(k: number, at: number, ev: GameEvent[]) {
    const p = this.players[k],
      me = this.held[p.id],
      trap = this.traps.indexOf(at),
      bite = trap >= 0 || this.jumps.some((j) => j.from === at && j.to < at);
    if (bite && me.kebal) {
      me.kebal = false;
      p.pos = at;
      if (trap >= 0) this.traps.splice(trap, 1);
      ev.push(say("{p} kebal, ularnya gagal menggigit", p.id));
      return;
    }
    if (trap >= 0) {
      this.traps.splice(trap, 1);
      p.pos = at - DROP;
      ev.push(say(`{p} digigit ular kecil, turun ke ${p.pos}`, p.id), {
        t: "slide",
        p: p.id,
        from: at,
        to: p.pos,
      });
      this.lagMs += 1000;
    } else super.arrive(k, at, ev);
    // Kado hanya untuk yang jalan sendiri ke sana, bukan yang didorong
    if (k !== this.cur || !this.gifts.includes(at)) return;
    if (me.hand.length >= HOLD) {
      ev.push(say("Kartu {p} sudah penuh, kadonya tidak diambil", p.id));
      return;
    }
    me.hand.push(this.draw());
    ev.push({ t: "kado", p: p.id }, say("{p} dapat kado kartu iseng", p.id));
    this.lagMs += 500;
  }
  protected override pass(ev: GameEvent[]) {
    super.pass(ev);
    for (let st = this.held[this.turn]; st.tidur; st = this.held[this.turn]) {
      st.tidur = false;
      ev.push(say("{p} ketiduran, gilirannya lewat", this.turn));
      this.lagMs += 500;
      super.pass(ev);
    }
  }

  // ---------- bot: yang dihitung cuma papan, letak pion, dan kartunya sendiri ----------

  /** Kira-kira berapa lemparan lagi sampai 100 dari tiap petak */
  private far(): number[] {
    const to = Array.from({ length: END + 1 }, (_, n) => n),
      e = new Array<number>(END + 1).fill(20);
    for (const j of this.jumps) to[j.from] = j.to;
    for (const t of this.traps) to[t] = t - DROP;
    e[END] = 0;
    for (let k = 0; k < 60; k++)
      for (let n = END - 1; n >= 0; n--) {
        let sum = 0;
        for (let d = 1; d <= 6; d++) sum += e[to[land(n, d)]];
        e[n] = 1 + sum / 6;
      }
    return to.map((n) => e[n]);
  }
  /** Tiap pilihan kartu dan untungnya, dihitung dalam lemparan */
  private worth(id: string): { m: Move; v: number }[] {
    const e = this.far(),
      me = this.players[this.cur],
      mine = this.held[id],
      foes = this.players.filter((p) => p.id !== id),
      out: { m: Move; v: number }[] = [];
    const lead = Math.min(...foes.map((p) => e[p.pos]));
    // Mengganggu yang paling dekat finis lebih berharga daripada yang tertinggal jauh
    const w = (p: { pos: number }) =>
      (e[p.pos] - lead < 3 ? 0.9 : 0.35) / Math.sqrt(foes.length);
    const roll = (at: number, times = 1) => {
      let s = 0;
      for (let d = 1; d <= 6; d++) s += e[land(at, d * times)];
      return s / 6;
    };
    for (const card of new Set(mine.hand)) {
      const add = (v: number, more: Partial<Move> = {}) =>
        out.push({ m: { t: "iseng", card, ...more }, v });
      if (card === "tukar")
        for (const p of foes) {
          if (p.pos !== me.pos)
            add((e[me.pos] - e[p.pos]) * (1 + w(p)), { q: p.id });
        }
      else if (card === "dorong")
        for (const p of foes) {
          if (p.pos > 1)
            add((e[Math.max(1, p.pos - PUSH)] - e[p.pos]) * w(p), { q: p.id });
        }
      else if (card === "tidur")
        for (const p of foes) {
          if (!this.held[p.id].tidur)
            add(w(p) * (e[p.pos] < 4 ? 2 : 1), { q: p.id });
        }
      else if (card === "pilih") {
        const now = roll(me.pos);
        for (let n = 1; n <= 6; n++)
          add(now - e[land(me.pos, n * (this.dobel ? 2 : 1))], { n });
      } else if (card === "dobel") add(roll(me.pos) - roll(me.pos, 2));
      else if (card === "kebal") {
        if (!mine.kebal)
          add(
            Math.max(
              0,
              ...[
                ...this.jumps,
                ...this.traps.map((t) => ({ from: t, to: t - DROP })),
              ].map((j) =>
                j.to < j.from && j.from > me.pos && j.from <= me.pos + 10
                  ? (e[j.to] - e[j.from - 1]) * 0.28
                  : 0,
              ),
            ),
          );
      } else
        for (const n of this.spots()) {
          const hit = (p: { pos: number }) => {
            let s = 0;
            for (let d = 1; d <= 6; d++) if (land(p.pos, d) === n) s++;
            return s / 6;
          };
          const v =
            foes.reduce((s, p) => s + hit(p) * w(p), 0) * 1.6 -
            hit(me) -
            (n > me.pos ? 0.05 : 0);
          if (v > 0) add(v * (e[n - DROP] - e[n]), { n });
        }
    }
    return out;
  }
  override bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    const { hand } = this.held[id],
      roll = { t: "roll" };
    if (this.played || !hand.length) return this.act(id, roll);
    const all = this.worth(id).sort((a, b) => b.v - a.v);
    // Bot Mudah sering asal main kartu, Sedang kadang-kadang
    if (slips(level, this.rng, 0.75, 0.35))
      return this.act(
        id,
        all.length && this.rng() < 0.4
          ? all[Math.floor(this.rng() * all.length)].m
          : roll,
      );
    // Kartu disimpan dulu sampai untungnya jelas; makin penuh tangannya makin gampang dilepas
    return this.act(
      id,
      all.length &&
        all[0].v >
          (hand.length >= HOLD ? 0.4 : hand.length === START ? 1.6 : 2.4)
        ? all[0].m
        : roll,
    );
  }

  override seat(id: string) {
    return { ...super.seat(id), cards: this.held[id]?.hand.length ?? 0 };
  }
  override view(id: string): Omit<UlarView, "remainingMs" | "totalMs"> {
    return {
      ...super.view(id),
      iseng: {
        hand: this.held[id]?.hand ?? [],
        traps: this.traps,
        gifts: this.gifts,
        dobel: this.dobel,
        canPlay: this.actors.includes(id) && !this.played,
        players: this.players.map((p) => ({
          id: p.id,
          cards: this.held[p.id].hand.length,
          kebal: this.held[p.id].kebal,
          tidur: this.held[p.id].tidur,
        })),
      },
    };
  }
}
