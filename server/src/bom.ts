// Kartu Bom: buka paket bergiliran, yang membuka bom tanpa Gunting Kabel keluar. Yang tersisa terakhir menang.
import type { BotLevel, Levels } from "./bots.js";
import { BOM_CARDS, BOM_KINDS, DEAL, isItem, PEEK, pileOf, type BomKind } from "./bom-cards.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny, ponder, slips } from "./ponder.js";
import type { BomCard, BomView, GameEvent } from "./protocol.js";

type Phase = BomView["phase"];
type Pending = NonNullable<BomView["pending"]>;
/** Waktu untuk meretur; selalu sama, supaya tidak ketahuan ada yang memegang Retur atau tidak */
const WINDOW_MS = 3400, BOOM_MS = 2600;
const CLOCK: Record<Phase, number> = { turn: 30_000, give: 20_000, bom: 12_000, hide: 20_000, window: WINDOW_MS, boom: BOOM_MS };
const name = (k: BomKind) => BOM_CARDS[k].name;
/** Makin besar makin sayang dilepas bot */
const WORTH: Partial<Record<BomKind, number>> = { gunting: 100, retur: 9, oper: 8, cuti: 7, sinar: 6, belakang: 5, oleng: 4, jatah: 4 };

export class Bom implements Game {
  seq = 0;
  winner: string | null = null;
  players: { id: string; hand: BomCard[]; /** Urutan keluar, 0 = masih main */ out: number; /** Paket yang sudah dibuka semua orang saat dia meledak */ until: number; /** Isi tumpukan yang dia tahu, sejajar dengan deck */ known: (BomKind | null)[] }[];
  /** Indeks 0 = paling atas */
  deck: BomKind[];
  pile: { kind: BomKind; p: string }[] = [];
  phase: Phase = "turn";
  cur: number;
  /** Sisa giliran pemain ini, dan apakah itu kiriman Oper Shift */
  left = 1;
  private handed = false;
  pending: Pending | null = null;
  reactMs = 1500;
  lagMs = 0;
  private cardNo = 0;
  private opened = 0;
  private defused = 0;
  /** Kabar terakhir yang cuma boleh dilihat pemiliknya */
  private news = new Map<string, NonNullable<BomView["news"]>>();

  constructor(ids: string[], mode: string, first: number, private rng: Rng) {
    need(ids.length >= 2 && ids.length <= 6, "Kartu Bom untuk 2-6 pemain");
    const all = shuffle(BOM_KINDS.flatMap((k) => Array<BomKind>(BOM_CARDS[k].n).fill(k)), rng);
    const { cards, bombs, spare } = pileOf(ids.length, mode);
    this.players = ids.map((id) => ({ id, hand: (["gunting", ...all.splice(0, DEAL)] as BomKind[]).map((k) => this.mint(k)), out: 0, until: 0, known: [] }));
    this.deck = shuffle([...all.slice(0, cards), ...Array<BomKind>(bombs).fill("bom"), ...Array<BomKind>(spare).fill("gunting")], rng);
    this.forget();
    this.cur = first % ids.length;
  }
  /** Id dibuat saat kartu masuk tangan, jadi tidak menceritakan letaknya di tumpukan */
  private mint(kind: BomKind): BomCard { return { id: `b${this.cardNo++}`, kind }; }
  private forget(but?: string) { for (const p of this.players) if (p.id !== but) p.known = this.deck.map(() => null); }
  private get me() { return this.players[this.cur]; }
  private of(id: string) { const p = this.players.find((x) => x.id === id); need(p, "Kamu tidak ikut ronde ini"); return p; }
  private alive() { return this.players.filter((p) => !p.out); }
  private after(i: number) { do i = (i + 1) % this.players.length; while (this.players[i].out); return i; }
  private has(p: { hand: BomCard[] }, k: BomKind) { return p.hand.some((c) => c.kind === k); }

  get actors() {
    if (this.winner || this.phase === "window" || this.phase === "boom") return [];
    return [this.phase === "give" ? this.pending!.q : this.me.id];
  }
  get turn() { return this.winner ? "" : this.actors[0] ?? this.me.id; }
  get clockMs() { return CLOCK[this.phase]; }
  get pauseMs() { return CLOCK[this.phase]; }
  private get bombs() { return this.deck.filter((k) => k === "bom").length; }
  /** Peluang paket teratas (atau terbawah) berisi bom, sejauh yang diketahui pemain ini */
  risk(id: string, at = 0) {
    const { known } = this.of(id), k = known.at(at);
    if (k) return k === "bom" ? 1 : 0;
    const blind = known.filter((x) => x === null).length;
    return blind ? (this.bombs - known.filter((x) => x === "bom").length) / blind : 0;
  }

  // ---------- langkah ----------

  private go(phase: Phase, lag = 0) { this.phase = phase; this.lagMs = lag; this.seq++; }
  private drop(p: { id: string; hand: BomCard[] }, cards: BomCard[]) {
    p.hand = p.hand.filter((c) => !cards.includes(c));
    for (const c of cards) this.pile.push({ kind: c.kind, p: p.id });
  }
  /** Satu giliran habis; yang diserang Oper Shift masih harus menghabiskan sisanya */
  private spend(lag = 0) {
    if (--this.left <= 0) { this.cur = this.after(this.cur); this.left = 1; this.handed = false; }
    this.go("turn", lag);
  }

  act(id: string, m: any): GameEvent[] {
    const p = this.of(id);
    need(!this.winner && !p.out, "Kamu sudah keluar dari ronde ini");
    if (m?.t === "retur") return this.retur(p);
    need(this.actors.includes(id), this.phase === "window" ? "Tunggu sebentar, kartunya masih bisa diretur" : "Belum giliran kamu");
    const card = (x: unknown) => { const c = p.hand.find((h) => h.id === x); need(c, "Kartu itu tidak ada di tanganmu"); return c; };
    if (this.phase === "bom") {
      need(m?.t === "cut", "Gunting dulu kabelnya");
      this.drop(p, [p.hand.find((c) => c.kind === "gunting")!]);
      this.defused++;
      this.go("hide");
      return [{ t: "bom", do: "safe", p: id, q: "" }, say("{p} menjinakkan bom", id)];
    }
    if (this.phase === "hide") {
      need(m?.t === "hide" && Number.isInteger(m.at) && m.at >= 0 && m.at <= this.deck.length, "Pilih tempat untuk bomnya");
      this.deck.splice(m.at, 0, "bom");
      p.known.splice(m.at, 0, "bom");
      this.forget(id);
      this.spend(500);
      return [{ t: "bom", do: "hide", p: id, q: "" }, say("{p} menyelipkan bomnya lagi ke tumpukan", id)];
    }
    if (this.phase === "give") {
      need(m?.t === "give", "Pilih kartu yang mau kamu kasih");
      const c = card(m.id), to = this.of(this.pending!.p);
      this.pending = null;
      this.hand(p, to, c);
      this.go("turn", 500);
      return [{ t: "bom", do: "take", p: to.id, q: id }, say("{p} kasih satu kartu ke {q}", id, to.id)];
    }
    if (m?.t === "draw") return this.open(false);
    if (m?.t === "play") {
      const c = card(m.id);
      need(c.kind !== "gunting", "Gunting Kabel dipakai saat bomnya terbuka");
      need(c.kind !== "retur", "Retur dipakai saat ada kartu yang baru dimainkan");
      need(!isItem(c.kind), "Barang nyasar harus dimainkan 2 atau 3 yang kembar");
      return this.announce(p, [c], { what: "card", q: c.kind === "jatah" ? this.target(p, m.target) : "", want: null });
    }
    if (m?.t === "combo") {
      need(Array.isArray(m.ids) && (m.ids.length === 2 || m.ids.length === 3) && new Set(m.ids).size === m.ids.length, "Pilih 2 atau 3 kartu kembar");
      const cards: BomCard[] = m.ids.map(card);
      need(isItem(cards[0].kind) && cards.every((c) => c.kind === cards[0].kind), "Harus barang nyasar yang sama");
      const trio = cards.length === 3;
      need(!trio || (BOM_KINDS.includes(m.want) && m.want !== "bom"), "Sebut kartu yang kamu mau");
      return this.announce(p, cards, { what: trio ? "trio" : "pair", q: this.target(p, m.target), want: trio ? m.want : null });
    }
    need(false, "Pesan tidak dikenal");
  }
  private target(p: { id: string }, id: unknown) {
    const q = this.players.find((x) => x.id === id);
    need(q && q !== p && !q.out, "Pilih lawan yang masih main");
    need(q.hand.length, "Kartunya sudah habis, pilih lawan lain");
    return q.id;
  }
  private announce(p: { id: string; hand: BomCard[] }, cards: BomCard[], x: Pick<Pending, "what" | "q" | "want">): GameEvent[] {
    const { kind } = cards[0];
    this.drop(p, cards);
    this.pending = { ...x, kind, p: p.id, off: false, last: p.id };
    this.wait();
    const text = x.what === "card" ? `{p} main ${name(kind)}${x.q ? " ke {q}" : ""}` : `{p} main ${cards.length} ${name(kind)} ke {q}${x.want ? `, minta ${name(x.want)}` : ""}`;
    return [{ t: "bom", do: "play", p: p.id, q: x.q }, say(text, p.id, x.q)];
  }
  private wait() { this.reactMs = 1100 + this.rng() * 1300; this.go("window"); }
  private canRetur(p: { id: string; hand: BomCard[]; out: number }) {
    return this.phase === "window" && !p.out && this.pending!.last !== p.id && this.has(p, "retur");
  }
  private retur(p: { id: string; hand: BomCard[]; out: number }): GameEvent[] {
    need(this.phase === "window", "Tidak ada kartu yang bisa diretur");
    need(this.pending!.last !== p.id, "Tidak bisa meretur kartumu sendiri");
    const c = p.hand.find((x) => x.kind === "retur");
    need(c, "Kamu tidak punya Retur");
    const from = this.pending!.last;
    this.drop(p, [c]);
    this.pending = { ...this.pending!, off: !this.pending!.off, last: p.id };
    this.wait();
    return [{ t: "bom", do: "retur", p: p.id, q: from }, say("{p} meretur kartu {q}", p.id, from)];
  }
  /** Kartu pindah tangan; cuma dua orang ini yang tahu kartunya apa */
  private hand(from: { id: string; hand: BomCard[] }, to: { id: string; hand: BomCard[] }, c: BomCard) {
    from.hand = from.hand.filter((x) => x !== c);
    const got = this.mint(c.kind);
    to.hand.push(got);
    this.news.set(to.id, { n: this.seq, how: "got", kind: c.kind, who: from.id, id: got.id });
    this.news.set(from.id, { n: this.seq, how: "lost", kind: c.kind, who: to.id, id: null });
  }
  private open(bottom: boolean): GameEvent[] {
    const p = this.me, kind = bottom ? this.deck.pop()! : this.deck.shift()!;
    for (const x of this.players) if (bottom) x.known.pop(); else x.known.shift();
    this.opened++;
    const ev: GameEvent[] = [{ t: "bom", do: "open", p: p.id, q: "" }];
    if (kind === "bom") {
      const safe = this.has(p, "gunting");
      this.go(safe ? "bom" : "boom");
      return [...ev, { t: "bom", do: "tick", p: p.id, q: "" }, say(safe ? "{p} membuka bom!" : "{p} membuka bom, dan tidak punya gunting", p.id)];
    }
    const c = this.mint(kind);
    p.hand.push(c);
    this.news.set(p.id, { n: this.seq, how: "open", kind, who: "", id: c.id });
    this.spend(300);
    return [...ev, say(bottom ? "{p} membuka paket paling bawah, aman" : "{p} membuka paket, aman", p.id)];
  }

  step(): GameEvent[] {
    if (this.phase === "boom") return this.explode();
    const x = this.pending!, p = this.of(x.p);
    this.pending = null;
    if (x.off) { this.go("turn", 200); return [say(`${name(x.kind)} dari {p} batal`, p.id)]; }
    if (x.what !== "card" || x.kind === "jatah") {
      const q = this.of(x.q);
      if (!q.hand.length) { this.go("turn"); return [say("Kartu {q} sudah habis, {p} tidak dapat apa-apa", p.id, q.id)]; }
      if (x.what === "card") { this.pending = x; this.go("give"); return [say("{p} memilih kartu untuk {q}", q.id, p.id)]; }
      const c = x.what === "pair" ? q.hand[Math.floor(this.rng() * q.hand.length)] : q.hand.find((h) => h.kind === x.want);
      if (c) this.hand(q, p, c);
      this.go("turn", 500);
      if (!c) return [say(`{p} tidak punya ${name(x.want!)}`, q.id)];
      return [{ t: "bom", do: "take", p: p.id, q: q.id }, say(x.what === "pair" ? "{p} mencuri satu kartu {q}" : `{p} dapat ${name(c.kind)} dari {q}`, p.id, q.id)];
    }
    switch (x.kind) {
      case "belakang": return this.open(true);
      case "cuti": this.spend(200); return [say("{p} cuti, tidak membuka paket", p.id)];
      case "oper": {
        const n = (this.handed ? this.left : 0) + 2;
        this.cur = this.after(this.cur); this.left = n; this.handed = true;
        this.go("turn", 300);
        return [say(`{p} oper shift, {q} jalan ${n} giliran`, p.id, this.me.id)];
      }
      case "sinar":
        for (let i = 0; i < Math.min(PEEK, this.deck.length); i++) p.known[i] = this.deck[i];
        this.go("turn", 200);
        return [say(`{p} mengintip ${Math.min(PEEK, this.deck.length)} paket teratas`, p.id)];
      default: // oleng
        shuffle(this.deck, this.rng);
        this.forget();
        this.go("turn", 700);
        return [{ t: "bom", do: "mix", p: p.id, q: "" }, say("Tumpukan paket ambruk dan terkocok", p.id)];
    }
  }
  private explode(): GameEvent[] {
    const p = this.me;
    p.out = this.players.filter((x) => x.out).length + 1;
    p.until = this.opened;
    this.drop(p, [...p.hand]);
    this.pile.push({ kind: "bom", p: p.id });
    const ev: GameEvent[] = [{ t: "bom", do: "boom", p: p.id, q: "" }, say("{p} meledak!", p.id)], left = this.alive();
    if (left.length === 1) { this.winner = left[0].id; this.seq++; return [...ev, { t: "win", p: this.winner }]; }
    this.left = 0; // sisa giliran dari Oper Shift ikut hangus
    this.spend(900);
    return ev;
  }

  // ---------- otomatis ----------

  private cheapest(p: { hand: BomCard[] }) {
    const v = (c: BomCard) => WORTH[c.kind] ?? p.hand.filter((x) => x.kind === c.kind).length;
    return p.hand.reduce((a, b) => (v(b) < v(a) ? b : a));
  }
  timeout(id: string): GameEvent[] {
    switch (this.phase) {
      case "bom": return this.act(id, { t: "cut" });
      case "hide": return this.act(id, { t: "hide", at: Math.floor(this.rng() * (this.deck.length + 1)) });
      case "give": return this.act(id, { t: "give", id: this.cheapest(this.of(id)).id });
      default: return this.act(id, { t: "draw" });
    }
  }
  /** Bot cuma memakai yang juga bisa dilihat pemain: tangannya sendiri, catatannya, dan jumlah bom di tumpukan */
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    if (slips(level, this.rng, this.phase === "turn" ? 0.55 : 0.8)) return this.timeout(id);
    if (level === "sulit" && this.phase !== "bom") return this.act(id, ponder(this, id, this.choices(id), this.rng, { steps: 4500 }));
    if (this.phase === "hide") {
      const n = this.deck.length, mine = this.left > 1; // masih harus membuka lagi: jangan ditaruh di atas
      const at = !mine && this.rng() < 0.55 ? Math.floor(this.rng() * 2) : Math.floor((mine ? 0.4 + this.rng() * 0.6 : this.rng()) * (n + 1));
      return this.act(id, { t: "hide", at: Math.min(at, n) });
    }
    if (this.phase !== "turn") return this.timeout(id);
    const p = this.me, risk = this.risk(id), safe = this.has(p, "gunting"), sure = p.known[0] !== null;
    const find = (k: BomKind) => p.hand.find((c) => c.kind === k);
    const play = (k: BomKind, more = {}) => this.act(id, { t: "play", id: find(k)!.id, ...more });
    const foes = this.players.filter((x) => !x.out && x !== p && x.hand.length).sort((a, b) => b.hand.length - a.hand.length);
    const foe = foes[this.rng() < 0.6 ? 0 : Math.floor(this.rng() * foes.length)];
    const same = p.hand.filter((c) => isItem(c.kind)).map((c) => p.hand.filter((x) => x.kind === c.kind)).sort((a, b) => b.length - a.length)[0] ?? [];
    // Mengumpulkan kartu, terutama kalau sudah tidak punya gunting
    if (foe && this.rng() < (safe ? 0.3 : 0.85)) {
      if (same.length >= 3) return this.act(id, { t: "combo", ids: same.slice(0, 3).map((c) => c.id), target: foe.id, want: safe ? "retur" : "gunting" });
      if (same.length === 2) return this.act(id, { t: "combo", ids: same.map((c) => c.id), target: foe.id });
      if (find("jatah")) return play("jatah", { target: foe.id });
    }
    if (risk > (safe ? 0.34 : 0.13)) {
      if (!sure && find("sinar")) return play("sinar");
      if (find("oper")) return play("oper");
      if (find("belakang") && this.risk(id, -1) < risk) return play("belakang");
      if (find("cuti")) return play("cuti");
      if (sure && find("oleng")) return play("oleng");
    }
    return this.act(id, { t: "draw" });
  }
  /** Semua pilihan yang masuk akal di fase ini, untuk ditimbang bot tingkat Sulit */
  private choices(id: string): object[] {
    const p = this.of(id), n = this.deck.length;
    if (this.phase === "hide") return [...new Set([0, 1, 2, 3, Math.floor(n / 2), n - 1, n])].filter((at) => at >= 0 && at <= n).map((at) => ({ t: "hide", at }));
    const kinds = [...new Map(p.hand.map((c) => [c.kind, c])).values()];
    if (this.phase === "give") return kinds.map((c) => ({ t: "give", id: c.id }));
    const foes = this.players.filter((x) => !x.out && x !== p && x.hand.length).sort((a, b) => b.hand.length - a.hand.length).slice(0, 2);
    return [{ t: "draw" }, ...kinds.flatMap((c): object[] => {
      if (c.kind === "gunting" || c.kind === "retur") return [];
      if (c.kind === "jatah") return foes.map((f) => ({ t: "play", id: c.id, target: f.id }));
      if (!isItem(c.kind)) return c.kind === "sinar" && p.known[0] ? [] : [{ t: "play", id: c.id }];
      const ids = p.hand.filter((x) => x.kind === c.kind).map((x) => x.id);
      return foes.flatMap((f) => [
        ...(ids.length >= 2 ? [{ t: "combo", ids: ids.slice(0, 2), target: f.id }] : []),
        ...(ids.length >= 3 ? [{ t: "combo", ids: ids.slice(0, 3), target: f.id, want: "gunting" }] : []),
      ]);
    })];
  }
  /** Letak paket dan tangan lawan ditebak ulang; yang sudah diintip pemain ini tetap di tempatnya */
  blur(id: string, rng: Rng) {
    const me = this.of(id), foes = this.players.filter((p) => p !== me && !p.out), at = me.known.flatMap((k, i) => (k ? [] : [i]));
    const hidden = at.map((i) => this.deck[i]), bombs = hidden.filter((k) => k === "bom");
    const pool = [...hidden.filter((k) => k !== "bom"), ...foes.flatMap((p) => p.hand.map((c) => c.kind))];
    let tools = pool.filter((k) => k === "gunting").length;
    const rest: BomKind[] = shuffle(pool.filter((k) => k !== "gunting"), rng), hands = foes.map((): BomKind[] => []);
    // Hampir semua orang masih menyimpan guntingnya selama belum terpakai
    for (const i of shuffle(foes.map((_, k) => k), rng)) if (tools && foes[i].hand.length && rng() < 0.85) { hands[i].push("gunting"); tools--; }
    rest.push(...Array<BomKind>(tools).fill("gunting")); shuffle(rest, rng);
    foes.forEach((p, i) => { while (hands[i].length < p.hand.length) hands[i].push(rest.pop()!); p.hand = p.hand.map((c, k) => ({ id: c.id, kind: hands[i][k] })); });
    shuffle([...rest, ...bombs], rng).forEach((k, n) => { this.deck[at[n]] = k; });
    // Siapa yang pernah mengintip itu terlihat semua orang, isinya tidak
    for (const p of foes) p.known = p.known.map((k, i) => (k ? this.deck[i] : null));
  }
  react(botIds: string[], levels: Levels = {}) {
    const x = this.pending, seq = this.seq;
    if (this.phase !== "window" || !x) return null;
    const next = this.players[this.after(this.cur)].id;
    const keen = (id: string) => (x.off ? (id === x.p ? 0.6 : 0) : x.q === id ? 0.7 : x.kind === "oper" && next === id ? 0.65 : 0.05);
    const who = this.players.filter((p) => botIds.includes(p.id) && this.canRetur(p));
    if (!who.length) return null;
    return () => {
      const p = this.seq === seq ? who.find((w) => this.rng() < keen(w.id) * ({ pemula: 0.3, mudah: 0.3, sedang: 1, sulit: 1.35 })[levels[w.id] ?? "sedang"]) : null;
      return p ? this.retur(p) : [];
    };
  }

  // ---------- tampilan ----------

  seat(id: string) {
    const p = this.players.find((x) => x.id === id);
    return { cards: p?.hand.length ?? 0, called: false, score: p?.out ? `bertahan ${p.until} paket` : "selamat" };
  }
  recap(ids: string[]) {
    const last = this.players.reduce((a, b) => (b.out > a.out ? b : a));
    return { facts: [
      { label: "Paket dibuka", text: `${this.opened} paket`, p: "", q: "" },
      { label: "Bom dijinakkan", text: `${this.defused} kali`, p: "", q: "" },
      ...(ids.length > 2 ? [{ label: "Terakhir meledak", text: "{p}", p: last.id, q: "" }] : []),
    ] };
  }
  view(id: string): Omit<BomView, "remainingMs" | "totalMs"> {
    const p = this.players.find((x) => x.id === id), known = p && !p.out ? p.known : [];
    return {
      kind: "bom", turn: this.turn, winner: this.winner, phase: this.phase, cur: this.me.id, left: this.left,
      next: this.players[this.after(this.cur)].id,
      deck: this.deck.length, bombs: this.bombs, risk: p && !p.out ? this.risk(id) : 0,
      hand: p ? [...p.hand].sort((a, b) => BOM_KINDS.indexOf(a.kind) - BOM_KINDS.indexOf(b.kind)) : [],
      pile: this.pile.slice(-4), pending: this.pending, canRetur: !!p && this.canRetur(p),
      known: known.flatMap((kind, at) => (kind ? [{ at, kind }] : [])),
      out: this.players.filter((x) => x.out).sort((a, b) => a.out - b.out).map((x) => x.id),
      news: this.news.get(id) ?? null,
    };
  }
}
