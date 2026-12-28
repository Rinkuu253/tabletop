// Bohong Dong: masukkan kartu tertutup sambil mengaku isinya apa. Siapa pun boleh menuduh; yang salah mengangkut sekotak.
import {
  BEKAL,
  BEKAL_KINDS,
  boxOf,
  honest,
  MAX_PLAY,
  WILDS,
  type Bekal,
} from "./bohong-cards.js";
import type { BotLevel } from "./bots.js";
import { pickAny, ponder, slips } from "./ponder.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import type { BekalCard, BohongView, GameEvent } from "./protocol.js";

type Phase = BohongView["phase"];
const MAX_TURNS = 260;
const name = (k: Bekal) => BEKAL[k].name;

export class Bohong implements Game {
  seq = 0;
  winner: string | null = null;
  phase: Phase = "turn";
  cur: number;
  lagMs = 0;
  players: { id: string; hand: BekalCard[]; fresh: string[] }[];
  pile: Bekal[] = [];
  claim: Bekal | null = null;
  last: { p: string; cards: Bekal[] } | null = null;
  passed: string[] = [];
  trust: string[] = [];
  proof: { by: string; lie: boolean } | null = null;
  readonly kinds: Bekal[];
  readonly copies: number;
  private fast: boolean;
  private cardNo = 0;
  private turns = 0;
  private total: number;
  /** Kiriman terbesar yang lolos padahal bohong */
  private slick = { p: "", n: 0, claim: "" };

  constructor(
    ids: string[],
    mode: string,
    first: number,
    private rng: Rng,
  ) {
    need(ids.length >= 3 && ids.length <= 6, "Bohong Dong untuk 3-6 pemain");
    const box = boxOf(ids.length, mode);
    this.fast = mode === "kilat";
    this.kinds = BEKAL_KINDS.slice(0, box.kinds);
    this.copies = box.copies;
    const all = shuffle(
      [
        ...this.kinds.flatMap((k) => Array<Bekal>(box.copies).fill(k)),
        ...Array<Bekal>(WILDS).fill("campur"),
      ],
      rng,
    );
    this.total = all.length;
    // Sisa pembagian tidak dipakai dan tidak diperlihatkan, jadi tidak ada yang bisa menghitung pasti
    this.players = ids.map((id) => ({
      id,
      hand: all.splice(0, box.deal).map((k) => this.mint(k)),
      fresh: [],
    }));
    this.cur = first % ids.length;
  }
  private mint(kind: Bekal): BekalCard {
    return { id: `m${this.cardNo++}`, kind };
  }
  private get me() {
    return this.players[this.cur];
  }
  private of(id: string) {
    const p = this.players.find((x) => x.id === id);
    need(p, "Kamu tidak ikut ronde ini");
    return p;
  }
  private index(id: string) {
    return this.players.findIndex((x) => x.id === id);
  }

  get actors() {
    if (this.winner || this.phase === "accused" || this.phase === "open")
      return [];
    if (this.phase === "turn") return [this.me.id];
    return this.players
      .map((p) => p.id)
      .filter((id) => id !== this.last!.p && !this.trust.includes(id));
  }
  get turn() {
    return this.winner ? "" : this.phase === "turn" ? this.me.id : this.last!.p;
  }
  get clockMs() {
    return this.phase === "window"
      ? this.fast
        ? 5000
        : 8000
      : this.fast
        ? 20_000
        : 30_000;
  }
  get pauseMs() {
    return this.phase === "accused" ? 1500 : 3600;
  }
  private go(phase: Phase, lag = 0) {
    this.phase = phase;
    this.lagMs = lag;
    this.seq++;
  }

  act(id: string, m: any): GameEvent[] {
    const p = this.of(id);
    need(!this.winner, "Rondenya sudah selesai");
    if (m?.t === "lie" || m?.t === "trust") {
      need(this.phase === "window", "Terlambat, kotaknya sudah ditutup");
      need(id !== this.last!.p, "Itu kirimanmu sendiri");
      if (m.t === "lie") {
        this.proof = {
          by: id,
          lie: !this.last!.cards.every((k) => honest(k, this.claim!)),
        };
        this.go("accused");
        return [say("{p} menuduh {q} bohong!", id, this.last!.p)];
      }
      if (!this.trust.includes(id)) this.trust.push(id);
      return this.actors.length ? [] : this.pass();
    }
    need(this.phase === "turn" && this.me === p, "Belum giliran kamu");
    if (m?.t === "pass") {
      need(
        this.claim && this.last,
        "Kotaknya masih kosong, kamu harus mengisi",
      );
      this.passed.push(id);
      const ev = [say("{p} lewat", id)];
      this.cur = (this.cur + 1) % this.players.length;
      if (this.me.id !== this.last.p) {
        this.go("turn");
        return ev;
      }
      const n = this.pile.length;
      this.clear();
      this.go("turn", 900);
      return [
        ...ev,
        { t: "bohong", do: "clear", p: this.me.id, n },
        say("Semua lewat, kotaknya diangkat. {p} mulai lagi", this.me.id),
      ];
    }
    need(m?.t === "play" && Array.isArray(m.ids), "Pesan tidak dikenal");
    need(
      m.ids.length >= 1 &&
        m.ids.length <= MAX_PLAY &&
        new Set(m.ids).size === m.ids.length,
      `Pilih 1 sampai ${MAX_PLAY} kartu`,
    );
    const cards: BekalCard[] = m.ids.map((x: unknown) => {
      const c = p.hand.find((h) => h.id === x);
      need(c, "Kartu itu tidak ada di tanganmu");
      return c;
    });
    const claim = this.claim ?? m.claim;
    need(this.kinds.includes(claim), "Sebutkan dulu isinya mau kamu akui apa");
    this.claim = claim;
    p.hand = p.hand.filter((c) => !cards.includes(c));
    p.fresh = [];
    this.last = { p: id, cards: cards.map((c) => c.kind) };
    this.pile.push(...this.last.cards);
    this.passed = [];
    this.trust = [];
    this.turns++;
    this.go("window", 1300);
    return [
      { t: "bohong", do: "play", p: id, n: cards.length },
      say(
        `{p} mengaku: ${cards.length} ${name(this.claim!)}${p.hand.length ? "" : ", dan kartunya habis"}`,
        id,
      ),
    ];
  }
  /** Tidak ada yang menuduh */
  private pass(): GameEvent[] {
    const { p: id, cards } = this.last!,
      n = cards.filter((k) => !honest(k, this.claim!)).length;
    if (n > this.slick.n) this.slick = { p: id, n, claim: name(this.claim!) };
    if (!this.of(id).hand.length) return this.win(id);
    this.cur = (this.index(id) + 1) % this.players.length;
    if (this.turns >= MAX_TURNS) {
      const best = this.players.reduce((a, b) =>
        b.hand.length < a.hand.length ? b : a,
      );
      return [
        say("Terlalu lama. {p} menang dengan kartu paling sedikit", best.id),
        ...this.win(best.id),
      ];
    }
    this.go("turn", 200);
    return [];
  }
  private win(id: string): GameEvent[] {
    this.winner = id;
    this.phase = "turn";
    this.seq++;
    return [{ t: "win", p: id }];
  }
  private clear() {
    this.pile = [];
    this.claim = null;
    this.last = null;
    this.passed = [];
    this.trust = [];
    this.proof = null;
  }

  step(): GameEvent[] {
    const { by, lie } = this.proof!,
      { p: id } = this.last!;
    if (this.phase === "accused") {
      this.go("open");
      return [
        { t: "bohong", do: "open", p: id, n: 0 },
        lie
          ? say("{p} ketahuan bohong oleh {q}", id, by)
          : say("{p} salah tuduh, {q} jujur", by, id),
      ];
    }
    const loser = this.of(lie ? id : by),
      n = this.pile.length;
    const got = this.pile.map((k) => this.mint(k));
    loser.hand.push(...got);
    loser.fresh = got.map((c) => c.id);
    this.clear();
    const ev: GameEvent[] = [
      { t: "bohong", do: "take", p: loser.id, n },
      say(`{p} mengangkut ${n} kartu`, loser.id),
    ];
    if (!lie && !this.of(id).hand.length) return [...ev, ...this.win(id)];
    // Yang benar membuka kotak berikutnya
    this.cur = this.index(lie ? by : id);
    this.go("turn", 800);
    return ev;
  }

  // ---------- otomatis ----------

  timeout(id: string): GameEvent[] {
    if (this.phase === "window") return this.act(id, { t: "trust" });
    if (this.claim) return this.act(id, { t: "pass" });
    const c = this.of(id).hand[0];
    return this.act(id, {
      t: "play",
      ids: [c.id],
      claim: c.kind === "campur" ? this.kinds[0] : c.kind,
    });
  }
  /** Bot cuma memakai tangannya sendiri dan yang terlihat semua orang */
  /** Isi kotak dan tangan lawan dibagi acak dari kartu yang tidak ada di tangannya */
  blur(id: string, rng: Rng) {
    const me = this.of(id),
      left = [
        ...this.kinds.flatMap((k) => Array<Bekal>(this.copies).fill(k)),
        ...Array<Bekal>(WILDS).fill("campur"),
      ];
    for (const c of me.hand) left.splice(left.indexOf(c.kind), 1);
    const pool = shuffle(left, rng);
    for (const p of this.players)
      if (p !== me)
        p.hand = p.hand.map((c) => ({ id: c.id, kind: pool.pop()! }));
    this.pile = this.pile.map(() => pool.pop()!);
    if (this.last && this.last.p !== id)
      this.last = {
        p: this.last.p,
        cards: this.pile.slice(-this.last.cards.length),
      };
  }
  /** Pilihan tingkat Sulit: jujur, menitip satu atau dua kartu, atau lewat */
  private choices(p: { hand: BekalCard[] }): Record<string, unknown>[] {
    const of = (k: Bekal) => p.hand.filter((c) => c.kind === k),
      wild = of("campur"),
      out: Record<string, unknown>[] = [];
    const claims = this.claim
      ? [this.claim]
      : [...this.kinds].sort((a, b) => of(b).length - of(a).length).slice(0, 3);
    for (const claim of claims) {
      const own = of(claim).slice(0, MAX_PLAY),
        junk = p.hand
          .filter((c) => c.kind !== claim && c.kind !== "campur")
          .sort((a, b) => of(a.kind).length - of(b.kind).length);
      for (const cards of [
        own,
        [...own, ...junk.slice(0, 1)],
        [...own, ...junk.slice(0, 2)],
        [...own, ...wild.slice(0, 1)],
        [...own, ...wild],
      ])
        if (
          cards.length &&
          cards.length <= MAX_PLAY &&
          !out.some(
            (m) =>
              m.claim === claim &&
              (m.ids as string[]).join() === cards.map((c) => c.id).join(),
          )
        )
          out.push({ t: "play", ids: cards.map((c) => c.id), claim });
    }
    return this.claim ? [...out, { t: "pass" }] : out;
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    const p = this.of(id);
    if (slips(level, this.rng, 0.6)) {
      if (this.phase === "window")
        return this.act(id, { t: this.rng() < 0.3 ? "lie" : "trust" });
      return this.act(id, {
        t: "play",
        ids: shuffle(
          p.hand.map((c) => c.id),
          this.rng,
        ).slice(0, 1 + Math.floor(this.rng() * 2)),
        claim: pickAny(this.kinds, this.rng),
      });
    }
    if (level === "sulit" && this.phase === "turn")
      return this.act(
        id,
        ponder<Bohong, Record<string, unknown>>(
          this,
          id,
          this.choices(p),
          this.rng,
          {
            steps: 6000,
            depth: 60,
            score: (g) => {
              if (g.winner) return Number(g.winner === id);
              const v = g.players.map((x) => 1 / (x.hand.length + 1.5) ** 1.5);
              return (
                v[g.players.findIndex((x) => x.id === id)] /
                v.reduce((a, b) => a + b, 0)
              );
            },
          },
        ),
      );
    if (this.phase === "window")
      return this.act(id, { t: this.rng() < this.doubt(p) ? "lie" : "trust" });
    const wild = p.hand.filter((c) => c.kind === "campur"),
      of = (k: Bekal) => p.hand.filter((c) => c.kind === k);
    const count = this.kinds
      .map((k) => ({ k, n: of(k).length }))
      .sort((a, b) => b.n - a.n || this.rng() - 0.5);
    const claim = this.claim ?? (count[0].n ? count[0].k : this.kinds[0]);
    let cards = of(claim).slice(0, MAX_PLAY);
    if (
      !cards.length &&
      this.claim &&
      this.rng() < (p.hand.length < 5 ? 0.45 : 0.6)
    )
      return this.act(id, { t: "pass" });
    if (
      cards.length < 2 &&
      wild.length &&
      (p.hand.length <= 3 || !cards.length) &&
      this.rng() < 0.7
    )
      cards = [...cards, wild[0]];
    // Titip kartu yang tidak ada hubungannya, dari jenis yang paling sedikit
    const junk = p.hand
      .filter(
        (c) => !cards.includes(c) && c.kind !== claim && c.kind !== "campur",
      )
      .sort((a, b) => of(a.kind).length - of(b.kind).length);
    const sneak = !cards.length
      ? 1 + Number(this.rng() < 0.3)
      : cards.length < 3 && this.rng() < 0.28
        ? 1
        : 0;
    cards = [...cards, ...junk.slice(0, sneak)];
    if (!cards.length) cards = [p.hand[0]];
    return this.act(id, { t: "play", ids: cards.map((c) => c.id), claim });
  }
  private doubt(p: { id: string; hand: BekalCard[] }) {
    const { p: q, cards } = this.last!,
      n = cards.length,
      claim = this.claim!;
    const free =
      this.copies + WILDS - p.hand.filter((c) => honest(c.kind, claim)).length;
    if (n > free) return 1;
    const left = this.of(q).hand.length,
      before = this.pile.length - n;
    const hope =
      (Math.max(0.3, free - before * 0.55) * (left + n)) /
      Math.max(1, this.total - p.hand.length);
    let x = (n / (hope + 0.8) - 0.75) * 0.3;
    if (!left) x = 0.35 + x; // kalau dibiarkan dia menang
    x *= 1 - Math.min(0.5, this.pile.length * 0.025); // kotak penuh: salah tuduh mahal
    return (
      Math.max(0.03, Math.min(0.75, x)) *
      (left ? 3 / this.players.length + 0.15 : 1)
    );
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const cards = this.players.find((x) => x.id === id)?.hand.length ?? 0;
    return { cards, called: false, score: `sisa ${cards}` };
  }
  recap() {
    const s = this.slick;
    return {
      facts: [
        { label: "Kiriman ke kotak", text: `${this.turns} kali`, p: "", q: "" },
        ...(s.n
          ? [
              {
                label: "Bohong paling mulus",
                text: `{p}, ${s.n} kartu ngaku ${s.claim}`,
                p: s.p,
                q: "",
              },
            ]
          : []),
      ],
    };
  }
  view(id: string): Omit<BohongView, "remainingMs" | "totalMs"> {
    const p = this.players.find((x) => x.id === id),
      order = (c: BekalCard) =>
        c.kind === "campur" ? 99 : this.kinds.indexOf(c.kind);
    const x = this.proof,
      open = this.phase === "open";
    return {
      kind: "bohong",
      turn: this.turn,
      winner: this.winner,
      phase: this.phase,
      cur: this.me.id,
      hand: p ? [...p.hand].sort((a, b) => order(a) - order(b)) : [],
      claim: this.claim,
      kinds: this.kinds,
      copies: this.copies,
      last: this.last && { p: this.last.p, n: this.last.cards.length },
      pile: this.pile.length,
      passed: this.passed,
      trust: this.trust,
      canAccuse:
        this.phase === "window" &&
        !!p &&
        id !== this.last!.p &&
        !this.trust.includes(id),
      // Siapa yang benar baru dikirim setelah kotaknya dibuka
      proof: x && {
        by: x.by,
        p: this.last!.p,
        cards: open ? this.last!.cards : [],
        lie: open && x.lie,
        loser: open ? (x.lie ? this.last!.p : x.by) : "",
        n: this.pile.length,
      },
      fresh: p?.fresh ?? [],
    };
  }
}
