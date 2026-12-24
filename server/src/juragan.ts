// Monopoly, 40 petak. Selesai setelah sekian putaran (kekayaan terbesar menang) atau saat tinggal satu pemain.
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import {
  ACTIONS, buildCost, CARD_MS, builtCost, DRY, heat, JAIL, LANDMARK, levelName, MAX_LEVEL, OPEN_TAKE, PALAK, rentOf, SALARY, saleOf, SIZE, START_CASH, stationRent, stepMs, takeoverOf, TAX, TERM, THEMES, utilRent,
  type ActionId, type Effect, type Length, type ThemeId,
} from "./juragan-data.js";
import type { GameEvent, JuraganView } from "./protocol.js";

interface Player {
  id: string; pos: number; cash: number; jailed: boolean; tries: number; out: boolean;
  /** Pinjaman sudah dipakai; sekali seumur permainan */
  loaned: boolean;
  /** Kartu aksi yang disimpan */
  card: ActionId | null;
  /** Sewa petaknya dobel sampai gilirannya lagi; giliran berikutnya dilewati */
  boost: boolean; skip: boolean;
}
interface Own { p: number; level: number }
/** Serangan yang bisa dibatalkan korbannya dengan kartu Tolak */
interface Attack { kind: "takeover" | ActionId; victim: number; tile: number | null; cost: number }

export class Juragan implements Game {
  seq = 0;
  winner: string | null = null;
  phase: JuraganView["phase"] = "roll";
  round = 1;
  dice: [number, number] | null = null;
  pot = 0;
  lagMs = 0;
  pauseMs = 0;
  /** Permainan sudah berakhir; pemenangnya diumumkan setelah pion terakhir berhenti */
  private closing = false;
  /** null = main sampai tinggal satu pemain */
  readonly rounds: number | null;
  cur = 0;
  players: Player[];
  own: Record<number, Own> = {};
  /** Tagihan yang belum sanggup dibayar pemain di giliran ini. to null = kas */
  private debt: { n: number; to: number | null } | null = null;
  /** Sewa yang menunggu keputusan: bayar penuh, atau pakai kartu */
  private due: { n: number; to: number } | null = null;
  private fresh: ActionId | null = null;
  private attack: Attack | null = null;
  private built = false;
  private bought: number[] = [];
  private doubles = 0;
  private again = false;
  /** Jalan lagi karena kartu, bukan karena angka kembar */
  private treat = false;
  /** Angka = kartu pasif, teks = kartu aksi */
  deck: (number | ActionId)[] = [];
  private lastCard: string | null = null;
  private ev: GameEvent[] = [];
  private first: number;
  get clockMs() { return this.phase === "react" ? 12_000 : 25_000; }

  constructor(ids: string[], readonly theme: ThemeId, first: number, private rng: Rng, length: Length = "30") {
    this.rounds = length === "x" ? null : Number(length);
    need(ids.length >= 2 && ids.length <= 4, "Monopoly untuk 2-4 pemain");
    this.players = ids.map((id) => ({ id, pos: 0, cash: START_CASH, jailed: false, tries: 0, out: false, loaned: false, card: null, boost: false, skip: false }));
    this.cur = this.first = first % ids.length;
  }

  get turn() { return this.players[this.cur].id; }
  get actors() { return this.winner || this.closing ? [] : [this.phase === "react" ? this.players[this.attack!.victim].id : this.turn]; }
  private get T() { return THEMES[this.theme]; }
  private get B() { return this.T.board; }
  private price(i: number) { const t = this.B[i]; return "price" in t ? t.price : 0; }
  private group(i: number) {
    const t = this.B[i];
    if (t.t === "prop") return this.B.flatMap((x, j) => (x.t === "prop" && x.group === t.group ? [j] : []));
    return this.B.flatMap((x, j) => (x.t === t.t ? [j] : []));
  }
  private full(i: number, p: number) { return this.group(i).every((j) => this.own[j]?.p === p); }
  /** Pengali sewa saat ini */
  get heat() { return this.rounds === null ? heat(this.round) : 1; }
  rent(i: number): number { return this.base(i) * this.heat * (this.own[i] && this.players[this.own[i].p].boost ? 2 : 1); }
  private base(i: number): number {
    const o = this.own[i];
    if (!o) return 0;
    const held = () => this.group(i).filter((j) => this.own[j]?.p === o.p).length;
    if (this.B[i].t === "station") return stationRent(held());
    if (this.B[i].t === "util") return utilRent(held()) * (this.dice ? this.dice[0] + this.dice[1] : 7);
    return rentOf(this.price(i), o.level, this.full(i, o.p));
  }
  /** Rincian kekayaan: uang, harga petak, biaya bangunan */
  assets(p: number) {
    let land = 0, build = 0;
    for (const [i, o] of Object.entries(this.own)) if (o.p === p) { land += this.price(+i); build += builtCost(this.price(+i), o.level); }
    return { land, build };
  }
  worth(p: number) { const { land, build } = this.assets(p); return this.players[p].cash + land + build; }
  private assetsOf(p: number) { return Object.keys(this.own).map(Number).filter((i) => this.own[i].p === p); }
  private takeoverCost(i: number) { return takeoverOf(this.rent(i)); }
  /** Satu tingkat tiap giliran, dan lahan yang baru dibeli belum boleh dibangun di giliran yang sama */
  private canBuild(i: number, p: number) {
    const o = this.own[i];
    return !this.built && !this.bought.includes(i) && o?.p === p && this.B[i].t === "prop" && o.level < MAX_LEVEL && this.players[p].cash >= buildCost(this.price(i), o.level + 1);
  }
  private sites(p: number) { return this.B.flatMap((_, i) => (this.canBuild(i, p) ? [i] : [])); }
  private canRush(p: number) { const o = this.own[this.players[p].pos]; return o?.p === p && this.players[p].card === "kilat" && o.level + 2 <= MAX_LEVEL; }
  /** Petak lawan tempat p berdiri bisa diambil dengan kartu yang dia simpan */
  private cardTakes(p: number) {
    const o = this.own[this.players[p].pos], c = this.players[p].card;
    return !!o && o.p !== p && this.B[this.players[p].pos].t === "prop" && (o.level === LANDMARK ? c === "ambilmark" : c === "ambil3");
  }
  /** Kartu di tangan yang dimainkan sebelum lempar dadu */
  private playable(p: number) {
    const me = this.players[p], foes = this.players.some((x, q) => q !== p && !x.out);
    switch (me.card) {
      case "bebas": return me.jailed;
      case "langkah": return !me.jailed;
      case "gusur": return this.razeable(p).length > 0;
      case "palak": case "lapor": return foes;
      default: return false;
    }
  }
  private razeable(p: number) { return Object.entries(this.own).flatMap(([i, o]) => (o.p !== p && o.level > 0 && o.level < LANDMARK ? [+i] : [])); }

  // ---------- uang ----------

  /** Bayar seadanya; tidak pernah membuat bangkrut */
  private give(p: number, n: number, to: number | null) {
    const paid = Math.min(this.players[p].cash, n);
    this.players[p].cash -= paid;
    if (to === null) this.pot += paid; else this.players[to].cash += paid;
  }
  /** Tagihan pemain yang sedang jalan. Kalau uangnya kurang dia memilih sendiri: jual petak, atau pinjam. */
  private pay(p: number, n: number, to: number | null) {
    const me = this.players[p];
    if (me.cash >= n) return this.give(p, n, to);
    const most = me.cash + this.assetsOf(p).reduce((a, i) => a + saleOf(this.base(i)), 0);
    if (!me.loaned || most >= n) { this.debt = { n, to }; this.phase = "debt"; return; }
    // Dijual semua pun tidak cukup dan pinjaman sudah dipakai: uangnya habis untuk penagih, petaknya kembali ke bank (di settle)
    this.give(p, n, to);
    me.out = true;
    this.ev.push(to === null ? say("{p} bangkrut", me.id) : say("{p} bangkrut, semua uangnya untuk {q}", me.id, this.players[to].id));
  }
  private charge(p: number, n: number, to: number) {
    this.ev.push(say(`{p} bayar sewa ${n} ke {q}`, this.players[p].id, this.players[to].id));
    this.pay(p, n, to);
    this.offerTakeover(p);
  }
  /** Setelah urusan sewa, petaknya boleh diambil alih beserta bangunannya */
  private offerTakeover(p: number) {
    const i = this.players[p].pos, o = this.own[i];
    if (this.phase !== "roll" || this.players[p].out || this.B[i].t !== "prop" || !o || o.p === p) return;
    if ((o.level <= OPEN_TAKE && this.players[p].cash >= this.takeoverCost(i)) || this.cardTakes(p)) this.phase = "offer";
  }
  private settleDebt(id: string, m: any) {
    const p = this.cur, me = this.players[p], { n, to } = this.debt!;
    if (m?.t === "sellauto") {
      const plan = this.salePlan();
      need(plan, "Dijual semua pun tidak cukup");
      for (const tile of plan.tiles) this.settleDebt(id, { t: "sell", tile });
      return;
    }
    if (m?.t === "loan") {
      need(!me.loaned, "Pinjaman cuma sekali");
      me.loaned = true;
      this.ev.push(to === null ? say("{p} pinjam, uangnya habis", id) : say("{p} pinjam, semua uangnya untuk {q}", id, this.players[to].id));
      this.give(p, n, to);
    } else {
      need(m?.t === "sell" && Number.isInteger(m.tile) && this.own[m.tile]?.p === p, "Pilih petak yang dijual, atau pinjam");
      const got = saleOf(this.base(m.tile)); // tanpa pengali akhir permainan, supaya uang baru tidak terus tercetak
      delete this.own[m.tile];
      me.cash += got;
      this.ev.push(say(`{p} jual ${this.T.tiles[m.tile]} ${got}`, id));
      if (me.cash < n && !me.loaned) { this.seq++; return; }
    }
    this.debt = null;
    this.phase = "roll";
    if (m.t === "sell") {
      this.pay(p, n, to); // masih kurang: tagihannya muncul lagi, atau bangkrut kalau sudah tidak tertolong
      if (this.debt) { this.seq++; return; }
      if (!me.out) { this.ev.push(to === null ? say(`{p} lunas ${n}`, id) : say(`{p} lunas ${n} ke {q}`, id, this.players[to].id)); if (to !== null) this.offerTakeover(p); }
    }
    this.settle();
  }

  // ---------- kartu aksi ----------

  private useCard(p: number) {
    const c = this.players[p].card!;
    this.players[p].card = null;
    this.ev.push(say(`{p} pakai kartu ${ACTIONS[c].name}`, this.players[p].id));
    return c;
  }
  /** Kalau korbannya memegang Tolak, dia ditanya dulu */
  private strike(a: Attack) {
    if (this.players[a.victim].card === "tolak") { this.attack = a; this.phase = "react"; this.seq++; return; }
    this.hit(a);
  }
  private hit(a: Attack) {
    const p = this.cur, me = this.players[p], foe = this.players[a.victim];
    switch (a.kind) {
      case "takeover": case "ambil3": case "ambilmark": {
        const i = a.tile!;
        this.ev.push(say(`{p} ambil alih ${this.T.tiles[i]} dari {q}`, me.id, foe.id));
        me.cash -= a.cost; foe.cash += a.cost;
        this.own[i] = { p, level: this.own[i].level };
        // Putaran pertama cuma dapat tanahnya; mulai putaran kedua boleh langsung dibangun
        if (this.round < 2) this.bought.push(i);
        break;
      }
      case "palak": {
        const n = Math.min(PALAK, foe.cash);
        foe.cash -= n; me.cash += n;
        this.ev.push(say(`{p} palak ${n} dari {q}`, me.id, foe.id));
        break;
      }
      case "lapor": this.toJail(a.victim); break;
      case "gusur": this.own[a.tile!].level--; this.ev.push(say(`{p} gusur satu ${this.T.house} {q} di ${this.T.tiles[a.tile!]}`, me.id, foe.id)); break;
    }
    this.afterStrike(a);
  }
  private afterStrike(a: Attack) {
    this.attack = null;
    this.phase = "roll";
    // Ambil alih menutup langkah; kartu lain dimainkan sebelum lempar dadu, jadi gilirannya masih jalan
    if (!["takeover", "ambil3", "ambilmark"].includes(a.kind)) { this.seq++; return; }
    if (this.canBuild(a.tile!, this.cur)) this.phase = "offer";
    this.settle();
  }
  private playCard(p: number, m: any) {
    need(this.playable(p), "Kartumu belum bisa dipakai sekarang");
    const me = this.players[p], foe = this.players.findIndex((x) => x.id === m.target);
    switch (me.card) {
      case "bebas": this.useCard(p); me.jailed = false; this.ev.push(say("{p} bebas", me.id)); this.seq++; return;
      case "langkah":
        need(Number.isInteger(m.steps) && m.steps >= 1 && m.steps <= 6, "Pilih 1 sampai 6 langkah");
        this.useCard(p); this.again = false; this.lastCard = null; this.move(p, m.steps); this.settle(); return;
      case "gusur":
        need(Number.isInteger(m.tile) && this.razeable(p).includes(m.tile), "Pilih petak lawan yang ada rumahnya");
        this.useCard(p); return this.strike({ kind: "gusur", victim: this.own[m.tile].p, tile: m.tile, cost: 0 });
      case "palak": case "lapor":
        need(foe >= 0 && foe !== p && !this.players[foe].out, "Pilih pemainnya");
        return this.strike({ kind: this.useCard(p), victim: foe, tile: null, cost: 0 });
    }
  }
  private anyAction() {
    const acts = (Object.keys(ACTIONS) as ActionId[]).flatMap((a) => new Array<ActionId>(ACTIONS[a].n).fill(a));
    return acts[Math.floor(this.rng() * acts.length)];
  }
  private draw(p: number) {
    const me = this.players[p];
    if (!this.deck.length) {
      const acts = (Object.keys(ACTIONS) as ActionId[]).flatMap((a) => new Array<ActionId>(ACTIONS[a].n).fill(a));
      this.deck = shuffle<number | ActionId>([...this.T.cards.keys(), ...acts], this.rng);
    }
    const c = this.deck.pop()!;
    this.lagMs += CARD_MS + 200;
    if (typeof c === "number") {
      this.lastCard = this.T.cards[c].text;
      this.ev.push({ t: "card", p: me.id, text: this.lastCard });
      return this.effect(p, this.T.cards[c].fx);
    }
    this.lastCard = "Dapat kartu aksi";
    this.ev.push({ t: "card", p: me.id, text: this.lastCard });
    this.gain(p, c);
  }
  /** Isinya rahasia: orang lain cuma tahu dia dapat kartu */
  private gain(p: number, c: ActionId) {
    this.ev.push(say("{p} dapat kartu aksi", this.players[p].id));
    if (!this.players[p].card) this.players[p].card = c; else { this.fresh = c; this.phase = "swap"; }
  }
  /** Rumah di petak termahal p roboh satu; landmark aman */
  private shake(p: number) {
    const i = this.assetsOf(p).filter((x) => this.own[x].level > 0 && this.own[x].level < LANDMARK).sort((a, b) => this.price(b) - this.price(a))[0];
    if (i === undefined) return;
    this.own[i].level--;
    this.ev.push(say(`{p} kehilangan satu ${this.T.house} di ${this.T.tiles[i]}`, this.players[p].id));
  }

  // ---------- gerak ----------

  private move(p: number, steps: number) {
    const me = this.players[p];
    const from = me.pos;
    me.pos = (from + steps + SIZE) % SIZE;
    this.ev.push({ t: "move", p: me.id, from, steps });
    this.lagMs += Math.abs(steps) * stepMs(steps) + 500;
    if (steps > 0 && from + steps >= SIZE && (this.rounds !== null || this.round < DRY)) {
      me.cash += SALARY;
      this.ev.push(say(`{p} lewat ${this.T.tiles[0]}, dapat ${SALARY}`, me.id));
    }
    this.land(p);
  }
  private toJail(p: number) {
    const me = this.players[p];
    this.ev.push({ t: "move", p: me.id, from: me.pos, steps: 0 }, say(`{p} masuk ${this.T.tiles[JAIL]}`, me.id));
    Object.assign(me, { pos: JAIL, jailed: true, tries: 0 });
    if (p === this.cur) this.again = false;
    this.lagMs += 600;
  }

  private land(p: number) {
    const me = this.players[p], i = me.pos, tile = this.B[i], name = this.T.tiles[i];
    switch (tile.t) {
      // Berhenti pas di Start: boleh membangun satu tingkat di lahan mana saja miliknya
      case "start": if (this.sites(p).length) this.phase = "offer"; return;
      // Angka kembar tidak berlaku lagi begitu berhenti di petak penjara
      case "jail": this.again = false; return;
      case "gotojail": return this.toJail(p);
      case "tax":
        this.ev.push(say(`{p} bayar ${name} ${TAX}`, me.id));
        return this.pay(p, TAX, null);
      case "free":
        if (this.pot) {
          this.ev.push(say(`{p} dapat uang kas ${this.pot}`, me.id));
          me.cash += this.pot;
          this.pot = 0;
        }
        return;
      case "card": return this.draw(p);
      case "prop": case "station": case "util": {
        const o = this.own[i];
        if (!o) { if (me.cash >= tile.price) this.phase = "offer"; return; }
        // Berhenti di lahan sendiri: boleh membangun satu tingkat di situ
        if (o.p === p) { if (this.canBuild(i, p)) this.phase = "offer"; return; }
        const n = this.rent(i);
        if (me.card === "gratis" || me.card === "diskon") { this.due = { n, to: o.p }; this.phase = "rent"; return; }
        this.charge(p, n, o.p);
      }
    }
  }

  private effect(p: number, fx: Effect) {
    const me = this.players[p];
    const sum = "money" in fx ? fx.money : "each" in fx ? fx.each : "salary" in fx ? SALARY : 0;
    if (sum) this.ev.push(say(`{p} ${sum > 0 ? "dapat" : "bayar"} ${Math.abs(sum)}${"each" in fx ? (sum > 0 ? " dari tiap pemain" : " ke tiap pemain") : ""}`, me.id));
    if ("money" in fx) { if (fx.money > 0) me.cash += fx.money; else this.pay(p, -fx.money, null); }
    else if ("salary" in fx) me.cash += SALARY;
    else if ("each" in fx) {
      this.players.forEach((x, q) => {
        if (q === p || x.out) return;
        if (fx.each > 0) this.give(q, fx.each, p); else this.give(p, -fx.each, q);
      });
    }
    else if ("to" in fx) this.move(p, (fx.to - me.pos + SIZE) % SIZE || SIZE);
    else if ("back" in fx) this.move(p, -fx.back);
    else if ("station" in fx) { let k = 1; while (this.B[(me.pos + k) % SIZE].t !== "station") k++; this.move(p, k); }
    else if ("jail" in fx) this.toJail(p);
    else if ("wealth" in fx) { const n = Math.round((this.worth(p) * fx.wealth) / 1000) * 10; if (n) { this.ev.push(say(`{p} bayar ${n}`, me.id)); this.pay(p, n, null); } }
    else if ("quake" in fx) this.shake(p);
    else if ("quakeAll" in fx) this.players.forEach((x, q) => { if (!x.out) this.shake(q); });
    else if ("all" in fx) { this.ev.push(say(`Semua bayar ${fx.all} ke kas`)); this.players.forEach((x, q) => { if (!x.out) this.give(q, fx.all, null); }); }
    else if ("gamble" in fx) {
      const lucky = this.rng() < 0.5;
      this.ev.push(say(lucky ? `{p} untung ${fx.gamble}` : `{p} rugi ${fx.gamble}`, me.id));
      if (lucky) me.cash += fx.gamble; else this.pay(p, fx.gamble, null);
    }
    else if ("rob" in fx || "alms" in fx) {
      const foes = this.players.flatMap((x, q) => (q !== p && !x.out ? [q] : [])).sort((a, b) => this.players[b].cash - this.players[a].cash);
      const q = "rob" in fx ? foes[0] : foes[foes.length - 1], n = "rob" in fx ? fx.rob : fx.alms;
      this.ev.push(say("rob" in fx ? `{p} dapat ${n} dari {q}` : `{p} beri ${n} ke {q}`, me.id, this.players[q].id));
      if ("rob" in fx) this.give(q, n, p); else this.give(p, n, q);
    }
    else if ("again" in fx) this.again = this.treat = true;
    else if ("skip" in fx) { me.skip = true; this.again = false; this.ev.push(say("{p} lewat satu giliran nanti", me.id)); }
    else if ("swap" in fx) {
      const pool = this.players.filter((x) => x !== me && !x.out && !x.jailed);
      if (!pool.length) return;
      const foe = pool[Math.floor(this.rng() * pool.length)];
      this.ev.push(say("{p} tukar tempat dengan {q}", me.id, foe.id), { t: "move", p: me.id, from: me.pos, steps: 0 }, { t: "move", p: foe.id, from: foe.pos, steps: 0 });
      [me.pos, foe.pos] = [foe.pos, me.pos];
      this.lagMs += 800;
    }
    else if ("vacant" in fx) { for (let k = 1; k < SIZE; k++) { const at = (me.pos + k) % SIZE; if (this.price(at) && !this.own[at]) return this.move(p, k); } }
    else if ("boost" in fx) { me.boost = true; this.ev.push(say("{p} sewanya dobel sampai giliran berikutnya", me.id)); }
    else if ("action" in fx) this.gain(p, this.anyAction());
    else if ("drop" in fx) { if (me.card) this.ev.push(say("{p} kehilangan kartu aksinya", me.id)); me.card = null; }
    else {
      const n = Object.values(this.own).reduce((x, o) => x + (o.p === p ? 1 + o.level : 0), 0) * fx.repair;
      if (n) { this.ev.push(say(`{p} bayar ${n}`, me.id)); this.pay(p, n, null); }
    }
  }

  private roll() {
    const p = this.cur, me = this.players[p];
    const d = (): number => 1 + Math.floor(this.rng() * 6);
    this.dice = [d(), d()];
    this.lastCard = null;
    this.lagMs = 700;
    const [a, b] = this.dice, dbl = a === b;
    this.ev.push({ t: "roll", p: me.id, dice: this.dice });
    if (me.jailed) {
      this.again = false;
      if (dbl) { me.jailed = false; this.ev.push(say("{p} dapat angka kembar, bebas", me.id)); }
      else {
        // Giliran terakhirnya tetap hangus; giliran berikutnya jalan seperti biasa
        if (++me.tries >= TERM) me.jailed = false;
        this.ev.push(say(me.jailed ? "{p} belum bebas" : "{p} selesai ditahan, giliran depan bebas", me.id));
        return this.settle();
      }
    } else {
      this.again = dbl;
      if (dbl && ++this.doubles >= 3) { this.toJail(p); return this.settle(); }
    }
    this.move(p, a + b);
    this.settle();
  }

  /** Setelah langkah selesai: bangkrut, keputusan yang ditunggu, atau pindah giliran. */
  private settle() {
    this.seq++;
    for (const [i, o] of Object.entries(this.own)) if (this.players[o.p].out) delete this.own[+i];
    for (const x of this.players) if (x.out) x.card = null;
    const alive = this.players.filter((x) => !x.out);
    if (alive.length === 1) return this.finish();
    const me = this.players[this.cur];
    if (me.out) this.phase = "roll";
    if (this.phase !== "roll") return;
    if (this.again && !me.out && !me.jailed) { this.ev.push(say(this.treat ? "{p} jalan lagi" : "{p} dapat angka kembar, jalan lagi", me.id)); this.treat = false; return; }
    this.doubles = 0;
    this.again = this.built = this.treat = false;
    this.bought = [];
    do {
      this.cur = (this.cur + 1) % this.players.length;
      if (this.cur === this.first) {
        this.round++;
        if (this.round === this.rounds) this.ev.push(say("Putaran terakhir"));
        if (this.rounds === null && this.round === DRY) this.ev.push(say("Gaji berhenti, sewa jadi 2x"));
        else if (this.rounds === null && this.heat > heat(this.round - 1)) this.ev.push(say(`Sewa naik jadi ${this.heat}x`));
      }
      if (this.players[this.cur].skip && !this.players[this.cur].out) { this.players[this.cur].skip = false; this.players[this.cur].boost = false; this.ev.push(say("{p} dilewati", this.turn)); continue; }
      if (!this.players[this.cur].out) break;
    } while (true);
    this.players[this.cur].boost = false; // sewa dobelnya berakhir di gilirannya sendiri
    // Batas 200 hanya jaring pengaman untuk mode sampai bangkrut
    if (this.round > (this.rounds ?? 200)) this.finish();
  }
  private finish() {
    this.round = Math.min(this.round, this.rounds ?? 200);
    this.phase = "roll";
    this.closing = true;
    this.pauseMs = this.lagMs + 900;
  }
  step(): GameEvent[] {
    this.seq++;
    this.winner = this.players.map((x, i) => ({ x, w: x.out ? -1 : this.worth(i) })).reduce((a, b) => (b.w > a.w ? b : a)).x.id;
    return [{ t: "win", p: this.winner }];
  }

  act(id: string, m: any): GameEvent[] {
    need(!this.winner && !this.closing, "Ronde sudah selesai");
    need(this.actors.includes(id), "Belum giliran kamu");
    this.ev = [];
    const p = this.cur, me = this.players[p], i = me.pos;
    if (this.phase !== "roll") this.lagMs = 0;
    switch (this.phase) {
      case "react": {
        const a = this.attack!;
        need(m?.t === "block" || m?.t === "allow", "Pilih: tolak atau biarkan");
        if (m.t === "allow") this.hit(a);
        else { this.useCard(a.victim); this.ev.push(say("{p} MENOLAK {q}", this.players[a.victim].id, me.id)); this.afterStrike(a); }
        return this.ev;
      }
      case "debt": this.settleDebt(id, m); return this.ev;
      case "rent": {
        const { n, to } = this.due!;
        need(m?.t === "pay" || m?.t === "card", "Bayar, atau pakai kartu");
        this.due = null;
        this.phase = "roll";
        if (m.t === "pay") this.charge(p, n, to);
        else if (this.useCard(p) === "diskon") this.charge(p, Math.round(n / 10) * 5, to);
        else this.offerTakeover(p);
        this.settle();
        return this.ev;
      }
      case "swap": {
        need(m?.t === "keep" && typeof m.fresh === "boolean", "Pilih satu kartu untuk disimpan");
        if (m.fresh) me.card = this.fresh;
        this.fresh = null;
        this.phase = "roll";
        this.settle();
        return this.ev;
      }
      case "offer": return this.answer(p, i, m);
    }
    if (m?.t === "card") { this.lagMs = 0; this.playCard(p, m); return this.ev; }
    need(m?.t === "roll", "Pesan tidak dikenal");
    this.roll();
    return this.ev;
  }
  /** Beli, bangun, ambil alih, atau lewati */
  private answer(p: number, i: number, m: any) {
    const me = this.players[p], o = this.own[i];
    need(m?.t === "buy" || m?.t === "skip" || (m?.t === "card" && (this.cardTakes(p) || this.canRush(p))), "Pilih dulu: ambil atau lewati");
    // Di Start pemain memilih sendiri lahannya
    const at = i === 0 && m.t === "buy" ? m.tile : i;
    if (i === 0 && m.t === "buy") need(Number.isInteger(at) && this.sites(p).includes(at), "Pilih lahanmu yang mau dibangun");
    if (o && o.p !== p && m.t !== "skip") {
      if (m.t === "buy") need(o.level <= OPEN_TAKE && me.cash >= this.takeoverCost(i), "Tidak bisa diambil alih dengan uang");
      const cost = m.t === "buy" ? this.takeoverCost(i) : 0, kind = m.t === "buy" ? "takeover" as const : this.useCard(p);
      this.strike({ kind, victim: o.p, tile: i, cost });
      return this.ev;
    }
    this.phase = "roll";
    if (m.t === "card") {
      const cost = buildCost(this.price(i), o.level + 1);
      this.useCard(p);
      me.cash -= cost; o.level += 2; this.built = true;
      this.ev.push(say(`{p} bangun ${levelName(this.T, o.level)} di ${this.T.tiles[i]}`, me.id));
    } else if (m.t === "buy" && this.own[at]?.p === p) {
      const level = ++this.own[at].level;
      me.cash -= buildCost(this.price(at), level);
      this.built = true;
      this.ev.push(say(`{p} bangun ${levelName(this.T, level)} di ${this.T.tiles[at]}`, me.id));
    } else if (m.t === "buy") {
      me.cash -= this.price(i);
      this.own[i] = { p, level: 0 };
      this.bought.push(i);
      this.ev.push(say(`{p} beli ${this.T.tiles[i]}`, me.id));
    }
    this.settle();
    return this.ev;
  }

  /** Petak termurah yang cukup menutup utang; kalau tidak ada yang cukup, yang termahal */
  private toSell() {
    const p = this.cur, short = this.debt!.n - this.players[p].cash;
    const all = this.assetsOf(p).map((i) => ({ i, v: saleOf(this.base(i)) })).sort((a, b) => a.v - b.v);
    return all.find((x) => x.v >= short) ?? all.at(-1);
  }
  /** Petak yang dijual otomatis sampai tagihannya tertutup; null kalau dijual semua pun kurang */
  private salePlan() {
    const own = this.own, me = this.players[this.cur], cash = me.cash, tiles: number[] = [];
    this.own = { ...own };
    try {
      while (me.cash < this.debt!.n) {
        const s = this.toSell();
        if (!s) return null;
        tiles.push(s.i); me.cash += s.v; delete this.own[s.i];
      }
      return { tiles, total: me.cash - cash };
    } finally { this.own = own; me.cash = cash; }
  }
  timeout(id: string): GameEvent[] {
    switch (this.phase) {
      case "roll": return this.act(id, { t: "roll" });
      case "offer": return this.act(id, { t: "skip" });
      case "rent": return this.act(id, { t: "pay" });
      case "swap": return this.act(id, { t: "keep", fresh: false });
      case "react": return this.act(id, { t: "allow" });
    }
    const ev: GameEvent[] = [];
    while (this.phase === "debt" && this.turn === id && !this.closing) {
      // Pinjam dulu; petak baru dijual kalau pinjamannya sudah pernah dipakai
      ev.push(...this.act(id, this.players[this.cur].loaned ? { t: "sell", tile: this.toSell()!.i } : { t: "loan" }));
    }
    return ev;
  }

  bot(id: string): GameEvent[] {
    const p = this.cur, me = this.players[p], i = me.pos, o = this.own[i];
    const spare = (n: number, keep: number) => me.cash - n >= keep;
    switch (this.phase) {
      case "react": {
        const a = this.attack!, level = a.tile === null ? 0 : this.own[a.tile].level;
        return this.act(id, { t: a.kind !== "takeover" || level > 0 || this.price(a.tile!) >= 200 ? "block" : "allow" });
      }
      case "debt": {
        const s = this.toSell(), short = this.debt!.n - me.cash;
        return this.act(id, !me.loaned && (!s || s.v < short || short > 300) ? { t: "loan" } : { t: "sell", tile: s!.i });
      }
      case "rent": return this.act(id, { t: this.due!.n >= (me.card === "gratis" ? 90 : 120) || this.due!.n > me.cash ? "card" : "pay" });
      case "swap": {
        const rank: ActionId[] = ["ambilmark", "ambil3", "tolak", "kilat", "gratis", "palak", "gusur", "langkah", "diskon", "lapor", "bebas"];
        return this.act(id, { t: "keep", fresh: rank.indexOf(this.fresh!) < rank.indexOf(me.card!) });
      }
      case "offer": {
        if (i === 0) {
          const best = this.sites(p).filter((x) => spare(buildCost(this.price(x), this.own[x].level + 1), 150)).pop();
          return this.act(id, best === undefined ? { t: "skip" } : { t: "buy", tile: best });
        }
        if (o?.p === p && this.canRush(p)) return this.act(id, { t: "card" });
        if (o?.p === p) return this.act(id, { t: spare(buildCost(this.price(i), o.level + 1), 150) ? "buy" : "skip" });
        if (o && this.cardTakes(p) && o.level >= 1) return this.act(id, { t: "card" });
        if (o && (o.level > OPEN_TAKE || me.cash < this.takeoverCost(i))) return this.act(id, { t: "skip" });
        const completes = this.group(i).every((j) => j === i || this.own[j]?.p === p);
        return this.act(id, { t: spare(o ? this.takeoverCost(i) : this.price(i), completes ? 60 : 150) ? "buy" : "skip" });
      }
    }
    if (this.playable(p)) {
      const rich = this.players.filter((x) => !x.out && x !== me).sort((a, b) => b.cash - a.cash)[0];
      if (me.card === "bebas" && this.round < 15) return this.act(id, { t: "card" });
      if (me.card === "palak" && rich.cash >= PALAK) return this.act(id, { t: "card", target: rich.id });
      if (me.card === "lapor" && this.round > 3) return this.act(id, { t: "card", target: rich.id });
      if (me.card === "gusur") return this.act(id, { t: "card", tile: this.razeable(p).sort((a, b) => this.rent(b) - this.rent(a))[0] });
      if (me.card === "langkah") {
        const good = [1, 2, 3, 4, 5, 6].find((k) => { const at = (i + k) % SIZE, x = this.own[at]; return x ? x.p === p && this.canBuild(at, p) : this.price(at) > 0 && spare(this.price(at), 200); });
        if (good) return this.act(id, { t: "card", steps: good });
      }
    }
    return this.act(id, { t: "roll" });
  }

  seat(id: string) {
    const p = this.players.findIndex((x) => x.id === id);
    return { cards: 0, called: false, score: p < 0 ? "" : this.players[p].out ? "bangkrut" : `${this.worth(p)} ${this.T.unit}` };
  }
  view(id: string) {
    const mine = this.actors.includes(id), self = this.players.find((x) => x.id === id), roll = mine && this.phase === "roll";
    const p = this.cur, me = this.players[p], i = me.pos, o = this.own[i], a = this.attack;
    return {
      kind: "juragan" as const, turn: this.turn, winner: this.winner, theme: this.theme, phase: this.phase,
      round: this.round, rounds: this.rounds, heat: this.heat, dice: this.dice, pot: this.pot, card: this.lastCard,
      players: this.players.map((x, k) => ({ id: x.id, pos: x.pos, cash: x.cash, worth: x.out ? 0 : this.worth(k), ...this.assets(k), jailed: x.jailed, out: x.out, loaned: x.loaned, holding: !!x.card, boost: x.boost })),
      own: Object.entries(this.own).map(([k, v]) => ({ tile: +k, p: this.players[v.p].id, level: v.level, rent: this.B[+k].t === "util" ? this.heat * (this.players[v.p].boost ? 2 : 1) * utilRent(this.group(+k).filter((j) => this.own[j]?.p === v.p).length) : this.rent(+k) })),
      offer: this.phase !== "offer" ? null : i === 0
        ? { tile: 0, price: 0, from: null, build: 0, card: false, sites: this.sites(p) } : o?.p === p
        ? { tile: i, price: buildCost(this.price(i), o.level + 1), from: null, build: o.level + 1, card: mine && this.canRush(p), sites: [] }
        : { tile: i, price: !o ? this.price(i) : o.level <= OPEN_TAKE && me.cash >= this.takeoverCost(i) ? this.takeoverCost(i) : null, from: o ? this.players[o.p].id : null, build: 0, card: mine && this.cardTakes(p), sites: [] },
      debt: this.debt && { n: this.debt.n, to: this.debt.to === null ? null : this.players[this.debt.to].id, loan: !me.loaned, sell: this.assetsOf(p).map((t) => ({ tile: t, price: saleOf(this.base(t)) })), auto: mine ? this.salePlan() : null },
      hand: self?.card ?? null, canPlay: roll && this.playable(p),
      rent: mine && this.due ? { n: this.due.n, to: this.players[this.due.to].id } : null,
      swap: mine && this.phase === "swap" ? this.fresh : null,
      attack: mine && a ? { by: this.turn, kind: a.kind, tile: a.tile } : null,
      canRoll: roll,
    };
  }
}
