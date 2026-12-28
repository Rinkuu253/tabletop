// Kartu Receh: isi kalimat rumpang dengan kartu paling konyol. Juri memilih tanpa tahu siapa pengirimnya.
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { GameEvent, RecehView } from "./protocol.js";
import { ANSWERS, blanks, PROMPTS, RECEH_HAND } from "./receh-cards.js";

interface Card {
  id: string;
  text: string;
}
const ANSWER_MS = 60_000,
  JUDGE_MS = 60_000,
  SHOW_MS = 7000;

export class Receh implements Game {
  seq = 0;
  winner: string | null = null;
  phase: RecehView["phase"] = "answer";
  round = 1;
  judge: number;
  players: {
    id: string;
    hand: Card[];
    score: number;
    laughs: number;
    swap: boolean;
  }[];
  prompt = "";
  /** Kiriman ronde ini; urutannya diacak sebelum dibuka */
  sent: { p: string; cards: Card[]; laughs: string[] }[] = [];
  won: { at: number; p: string } | null = null;
  // Teksnya disimpan langsung, bukan nomornya, supaya ronde yang sedang jalan tidak berubah kalau daftarnya disunting
  private deck: string[];
  private used: string[] = [];
  private prompts: string[];
  private cardNo = 0;
  private bots: string[] = [];
  /** Yang paling banyak ditertawakan */
  private best = { p: "", text: "", n: 0 };

  constructor(
    ids: string[],
    readonly goal: number,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 3 && ids.length <= 10, "Kartu Receh untuk 3-10 pemain");
    this.deck = shuffle([...ANSWERS], rng);
    this.prompts = shuffle([...PROMPTS], rng);
    this.players = ids.map((id) => ({
      id,
      hand: [],
      score: 0,
      laughs: 0,
      swap: true,
    }));
    this.judge = first % ids.length;
    this.open();
  }
  private card(): Card {
    if (!this.deck.length) {
      this.deck = shuffle(this.used, this.rng);
      this.used = [];
    }
    return { id: `r${this.cardNo++}`, text: this.deck.pop()! };
  }
  private open() {
    if (!this.prompts.length)
      this.prompts = shuffle(
        PROMPTS.filter((x) => x !== this.prompt),
        this.rng,
      );
    this.prompt = this.prompts.pop()!;
    for (const p of this.players)
      while (p.hand.length < RECEH_HAND) p.hand.push(this.card());
    this.sent = [];
    this.won = null;
    this.phase = "answer";
    this.seq++;
  }
  crew(bots: string[]) {
    this.bots = bots;
  }
  private get lead() {
    return this.players[this.judge];
  }
  private late() {
    return this.players
      .filter((p) => p !== this.lead && !this.sent.some((s) => s.p === p.id))
      .map((p) => p.id);
  }
  get actors() {
    return this.winner || this.phase === "show"
      ? []
      : this.phase === "judge"
        ? [this.lead.id]
        : this.late();
  }
  get turn() {
    return this.winner ? "" : this.lead.id;
  }
  get clockMs() {
    return this.phase === "answer" ? ANSWER_MS : JUDGE_MS;
  }
  get pauseMs() {
    return SHOW_MS;
  }
  /** Waktu membaca; juri bot memberi semua orang kesempatan membaca dan ketawa dulu */
  get lagMs() {
    return this.phase === "judge"
      ? this.sent.length * (this.bots.includes(this.lead.id) ? 1800 : 700) +
          1500
      : 0;
  }

  act(id: string, m: any): GameEvent[] {
    const p = this.players.find((x) => x.id === id);
    need(p, "Kamu tidak ikut ronde ini");
    need(!this.winner, "Permainannya sudah selesai");
    if (m?.t === "laugh") {
      need(this.phase !== "answer", "Jawabannya belum dibuka");
      const s = Number.isInteger(m.at) ? this.sent[m.at] : undefined;
      need(s, "Pilih salah satu jawaban");
      need(s.p !== id, "Jangan ketawa sendiri di kartu sendiri");
      s.laughs = s.laughs.includes(id)
        ? s.laughs.filter((x) => x !== id)
        : [...s.laughs, id];
      return [];
    }
    if (m?.t === "swap") {
      need(
        this.phase === "answer" && this.late().includes(id),
        "Sekarang belum bisa ganti kartu",
      );
      need(p.swap, "Jatah ganti kartumu sudah terpakai");
      this.used.push(...p.hand.map((c) => c.text));
      p.hand = p.hand.map(() => this.card());
      p.swap = false;
      return [say("{p} mengganti semua kartunya", id)];
    }
    if (m?.t === "send") {
      need(this.phase === "answer", "Jawabannya sudah dikumpulkan");
      need(p !== this.lead, "Kamu jurinya, tunggu jawaban yang lain");
      need(this.late().includes(id), "Kamu sudah mengirim");
      const n = blanks(this.prompt);
      need(
        Array.isArray(m.ids) && m.ids.length === n && new Set(m.ids).size === n,
        `Pilih ${n} kartu`,
      );
      const cards: Card[] = m.ids.map((x: unknown) => {
        const c = p.hand.find((h) => h.id === x);
        need(c, "Kartu itu tidak ada di tanganmu");
        return c;
      });
      p.hand = p.hand.filter((c) => !cards.includes(c));
      this.sent.push({ p: id, cards, laughs: [] });
      if (this.late().length) return [];
      shuffle(this.sent, this.rng);
      this.phase = "judge";
      this.seq++;
      return [
        { t: "receh", do: "show", p: this.lead.id },
        say("Semua jawaban terkumpul, {p} memilih", this.lead.id),
      ];
    }
    need(m?.t === "pick", "Pesan tidak dikenal");
    need(this.phase === "judge", "Belum waktunya memilih");
    need(p === this.lead, "Cuma juri yang memilih");
    const s = Number.isInteger(m.at) ? this.sent[m.at] : undefined;
    need(s, "Pilih salah satu jawaban");
    const w = this.players.find((x) => x.id === s.p)!;
    w.score++;
    this.won = { at: m.at, p: w.id };
    this.phase = "show";
    this.seq++;
    return [
      { t: "receh", do: "pick", p: w.id },
      say("Kartu {p} paling receh, dapat 1 poin", w.id),
    ];
  }
  /** Ronde berikutnya, atau selesai */
  step(): GameEvent[] {
    for (const s of this.sent) {
      this.players.find((x) => x.id === s.p)!.laughs += s.laughs.length;
      if (s.laughs.length > this.best.n)
        this.best = {
          p: s.p,
          n: s.laughs.length,
          text: s.cards.map((c) => c.text).join(" + "),
        };
      this.used.push(...s.cards.map((c) => c.text));
    }
    const top = this.players.find((p) => p.score >= this.goal);
    if (top) {
      this.winner = top.id;
      this.seq++;
      return [{ t: "win", p: top.id }];
    }
    this.judge = (this.judge + 1) % this.players.length;
    this.round++;
    this.open();
    return [say("{p} jadi juri", this.lead.id)];
  }

  timeout(id: string): GameEvent[] {
    return this.bot(id);
  }
  bot(id: string): GameEvent[] {
    if (this.phase === "judge") {
      // Yang paling banyak ditertawakan; kalau tidak ada yang ketawa, asal pilih
      const top = Math.max(...this.sent.map((s) => s.laughs.length)),
        at = this.sent.flatMap((s, i) => (s.laughs.length === top ? [i] : []));
      return this.act(id, {
        t: "pick",
        at: at[Math.floor(this.rng() * at.length)],
      });
    }
    const hand = this.players.find((x) => x.id === id)!.hand;
    return this.act(id, {
      t: "send",
      ids: shuffle(
        hand.map((c) => c.id),
        this.rng,
      ).slice(0, blanks(this.prompt)),
    });
  }

  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return {
      cards: p?.hand.length ?? 0,
      called: false,
      score: `${p?.score ?? 0} poin`,
    };
  }
  recap(ids: string[]) {
    const of = (id: string) => this.players.find((x) => x.id === id)!;
    return {
      rows: [{ label: "Bikin ketawa", v: ids.map((id) => of(id).laughs) }],
      facts: [
        { label: "Jumlah ronde", text: `${this.round} ronde`, p: "", q: "" },
        ...(this.best.n
          ? [
              {
                label: `Paling ditertawakan, ${this.best.n} orang`,
                text: `{p}: ${this.best.text}`,
                p: this.best.p,
                q: "",
              },
            ]
          : []),
      ],
    };
  }
  view(id: string): Omit<RecehView, "remainingMs" | "totalMs"> {
    const p = this.players.find((x) => x.id === id),
      mine = this.sent.find((s) => s.p === id);
    return {
      kind: "receh",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      round: this.round,
      goal: this.goal,
      judge: this.lead.id,
      prompt: this.prompt,
      pick: blanks(this.prompt),
      hand: p?.hand ?? [],
      sent: mine?.cards.map((c) => c.text) ?? [],
      waiting: this.phase === "answer" ? this.late() : [],
      answers:
        this.phase === "answer"
          ? []
          : this.sent.map((s) => ({
              texts: s.cards.map((c) => c.text),
              laughs: s.laughs.length,
              mine: s.p === id,
              laughed: s.laughs.includes(id),
            })),
      won: this.won,
      players: this.players.map((x) => ({ id: x.id, score: x.score })),
      canSwap: !!p?.swap && this.phase === "answer" && this.late().includes(id),
    };
  }
}
