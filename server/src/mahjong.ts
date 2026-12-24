// Mahjong aturan sederhana: 4 pemain, 136 ubin, menang dengan 4 set + 1 pasang (atau 7 pasang).
import type { BotLevel } from "./bots.js";
import { need, say, shuffle, type Game, type Rng } from "./game.js";
import { pickAny, slips } from "./ponder.js";
import type { GameEvent, MahjongView, MjClaim, MjMeld, MjTile } from "./protocol.js";
import { counts, fans, isWin, shanten, waits } from "./tiles.js";

interface Player { id: string; hand: MjTile[]; melds: MjMeld[]; discards: MjTile[]; riichi: boolean; sideways: string | null; /** Jenis yang dibuang orang sesudah dia riichi dan tidak dia ambil, jadi pasti aman */ safe: number[] }
const kindsOf = (ts: MjTile[]) => ts.map((t) => t.kind);
const PRIORITY = { hu: 3, kan: 2, pon: 2, chi: 1, pass: 0 };

export class Mahjong implements Game {
  seq = 0;
  winner: string | null = null;
  phase: "discard" | "claim" = "discard";
  cur: number;
  players: Player[];
  wall: MjTile[];
  drawn: string | null = null;
  private last: { by: number; tile: MjTile } | null = null;
  private options = new Map<number, MjClaim>();
  private answers = new Map<number, { t: keyof typeof PRIORITY; use: string[] }>();
  private result: MahjongView["result"] = null;

  constructor(ids: string[], first: number, private rng: Rng) {
    need(ids.length === 4, "Mahjong harus 4 pemain");
    this.wall = shuffle(Array.from({ length: 136 }, (_, i) => ({ id: `u${i}`, kind: Math.floor(i / 4) })), rng);
    // Id diacak supaya tidak membocorkan jenis ubin
    const names = shuffle(this.wall.map((_, i) => `u${i}`), rng);
    this.wall.forEach((t, i) => (t.id = names[i]));
    this.players = ids.map((id) => ({ id, hand: this.wall.splice(0, 13), melds: [], discards: [], riichi: false, sideways: null, safe: [] }));
    this.dealer = this.cur = first % 4;
    this.draw();
  }
  private dealer: number;
  private wind(p: number) { return (p - this.dealer + 4) % 4; }

  get turn() { return this.players[this.cur].id; }
  get actors() {
    if (this.winner) return [];
    if (this.phase === "discard") return [this.turn];
    return [...this.options.keys()].filter((p) => !this.answers.has(p)).map((p) => this.players[p].id);
  }
  get clockMs() {
    if (this.phase === "claim") return 10_000;
    // Sesudah riichi tidak ada pilihan selain membuang ubin yang diambil, jadi jalan sendiri
    return this.players[this.cur].riichi && !this.canHu(this.cur) ? 1_200 : 30_000;
  }

  private draw(): boolean {
    const t = this.wall.pop();
    if (!t) return false;
    this.players[this.cur].hand.push(t);
    this.drawn = t.id;
    return true;
  }
  private canHu(p: number, extra?: number) {
    const x = this.players[p];
    return isWin([...kindsOf(x.hand), ...(extra === undefined ? [] : [extra])], x.melds.length);
  }
  /** Jenis yang bisa di-kan di giliran sendiri */
  private kans(p: number) {
    const x = this.players[p];
    if (!this.wall.length || x.riichi) return [];
    return counts(kindsOf(x.hand)).flatMap((n, k) => (n === 4 || (n && x.melds.some((m) => m.type === "pon" && m.tiles[0].kind === k)) ? [k] : []));
  }

  /** Ubin yang kalau dibuang menyisakan tangan tertutup yang tinggal menunggu satu ubin */
  private riichiOptions(p: number): string[] {
    const x = this.players[p];
    if (x.riichi || !this.drawn || this.wall.length < 4 || x.melds.some((m) => m.open)) return [];
    const c = counts(kindsOf(x.hand)), ok = new Set<number>();
    for (const k of new Set(kindsOf(x.hand))) { c[k]--; if (shanten(c, x.melds.length) === 0) ok.add(k); c[k]++; }
    return x.hand.filter((t) => ok.has(t.kind)).map((t) => t.id);
  }

  private claimsFor(p: number, tile: MjTile, next: boolean): MjClaim | null {
    const hand = this.players[p].hand, k = tile.kind;
    if (this.players[p].riichi) return this.canHu(p, k) ? { hu: true, pon: false, kan: false, chi: [] } : null;
    const same = hand.filter((t) => t.kind === k).map((t) => t.id);
    const chi: string[][] = [];
    if (next && k < 27) {
      const one = (x: number) => (x >= 0 && x < 27 && Math.floor(x / 9) === Math.floor(k / 9) ? hand.find((t) => t.kind === x)?.id : undefined);
      for (const [a, b] of [[k - 2, k - 1], [k - 1, k + 1], [k + 1, k + 2]]) {
        const x = one(a), y = one(b);
        if (x && y) chi.push([x, y]);
      }
    }
    const c: MjClaim = { hu: this.canHu(p, k), pon: same.length >= 2, kan: same.length >= 3 && this.wall.length > 0, chi };
    return c.hu || c.pon || c.kan || chi.length ? c : null;
  }

  private win(p: number, from: number | null): GameEvent[] {
    const x = this.players[p];
    if (from !== null) { x.hand.push(this.last!.tile); this.players[from].discards.pop(); this.drawn = this.last!.tile.id; }
    const list = fans(kindsOf(x.hand), x.melds.map((m) => ({ type: m.type, kinds: kindsOf(m.tiles), open: m.open })), from === null, this.wind(p));
    if (x.riichi) list.splice(1, 0, { name: "Riichi", fan: 1 });
    this.cur = p;
    this.winner = x.id;
    this.result = { hand: this.sorted(x.hand), melds: x.melds, fans: list, from: from === null ? null : this.players[from].id };
    this.seq++;
    return [say(from === null ? "{p} TSUMO, ambil sendiri" : "{p} RON dari buangan {q}", x.id, from === null ? "" : this.players[from].id), { t: "win", p: x.id }];
  }
  private sorted(ts: MjTile[]) { return [...ts].sort((a, b) => a.kind - b.kind || (a.id < b.id ? -1 : 1)); }

  private nextTurn(): GameEvent[] {
    for (const x of this.players) if (x.riichi) x.safe.push(this.last!.tile.kind);
    this.phase = "discard";
    this.cur = (this.last!.by + 1) % 4;
    this.seq++;
    if (this.draw()) return [];
    this.winner = "draw";
    return [say("Ubin habis, ronde seri")];
  }

  private resolve(): GameEvent[] {
    if (this.actors.length) return [];
    const by = this.last!.by;
    const order = [1, 2, 3].map((d) => (by + d) % 4).filter((p) => this.answers.get(p) && this.answers.get(p)!.t !== "pass");
    const p = order.reduce<number | null>((m, x) => (m === null || PRIORITY[this.answers.get(x)!.t] > PRIORITY[this.answers.get(m)!.t] ? x : m), null);
    const a = p === null ? null : this.answers.get(p)!;
    this.options.clear();
    this.answers = new Map();
    if (p === null || !a) return this.nextTurn();
    if (a.t === "hu") return this.win(p, by);
    const x = this.players[p], tile = this.last!.tile;
    const used = x.hand.filter((t) => a.use.includes(t.id));
    x.hand = x.hand.filter((t) => !a.use.includes(t.id));
    this.players[by].discards.pop();
    x.melds.push({ type: a.t as MjMeld["type"], tiles: this.sorted([...used, tile]), open: true });
    this.cur = p;
    this.phase = "discard";
    this.drawn = null;
    this.seq++;
    if (a.t === "kan") this.draw();
    return [say(`{p} ${a.t.toUpperCase()} dari {q}`, x.id, this.players[by].id)];
  }

  act(id: string, m: any): GameEvent[] {
    need(this.actors.includes(id), "Belum giliran kamu");
    const p = this.players.findIndex((x) => x.id === id), x = this.players[p];
    if (this.phase === "claim") {
      const o = this.options.get(p)!;
      const same = x.hand.filter((t) => t.kind === this.last!.tile.kind).map((t) => t.id);
      if (m?.t === "pass") this.answers.set(p, { t: "pass", use: [] });
      else if (m?.t === "hu" && o.hu) this.answers.set(p, { t: "hu", use: [] });
      else if (m?.t === "pon" && o.pon) this.answers.set(p, { t: "pon", use: same.slice(0, 2) });
      else if (m?.t === "kan" && o.kan) this.answers.set(p, { t: "kan", use: same.slice(0, 3) });
      else if (m?.t === "chi" && Number.isInteger(m.i) && o.chi[m.i]) this.answers.set(p, { t: "chi", use: o.chi[m.i] });
      else need(false, "Tidak bisa ambil ubin itu");
      return this.resolve();
    }
    if (m?.t === "hu") { need(this.drawn && this.canHu(p), "Tanganmu belum jadi"); return this.win(p, null); }
    if (m?.t === "kan") {
      need(this.kans(p).includes(m.kind), "Tidak bisa kan");
      const mine = x.hand.filter((t) => t.kind === m.kind);
      x.hand = x.hand.filter((t) => t.kind !== m.kind);
      const pon = x.melds.find((y) => y.type === "pon" && y.tiles[0].kind === m.kind);
      if (pon) { pon.type = "kan"; pon.tiles.push(...mine); } else x.melds.push({ type: "kan", tiles: mine, open: false });
      this.draw();
      this.seq++;
      return [say("{p} KAN", id)];
    }
    need(m?.t === "discard", "Pesan tidak dikenal");
    const i = x.hand.findIndex((t) => t.id === m.id);
    need(i >= 0, "Ubin itu tidak ada di tanganmu");
    need(!x.riichi || m.id === this.drawn, "Sudah riichi, hanya bisa buang ubin yang baru diambil");
    const declare = m.riichi === true;
    if (declare) { need(this.riichiOptions(p).includes(m.id), "Belum bisa riichi dengan buangan itu"); x.riichi = true; }
    const [tile] = x.hand.splice(i, 1);
    // Kalau ubin tandanya diambil lawan, buangan berikutnya yang direbahkan
    if (x.riichi && !x.discards.some((t) => t.id === x.sideways)) x.sideways = tile.id;
    x.discards.push(tile);
    this.last = { by: p, tile };
    this.drawn = null;
    for (const d of [1, 2, 3]) {
      const q = (p + d) % 4, c = this.claimsFor(q, tile, d === 1);
      if (c) this.options.set(q, c);
    }
    const ev: GameEvent[] = [{ t: "discard", p: id, tile }, ...(declare ? [say("{p} RIICHI!", id)] : [])];
    if (!this.options.size) return [...ev, ...this.nextTurn()];
    this.phase = "claim";
    this.seq++;
    return ev;
  }

  timeout(id: string) {
    if (this.phase === "claim") return this.act(id, { t: "pass" });
    const hand = this.players[this.cur].hand;
    return this.act(id, { t: "discard", id: this.drawn ?? hand[hand.length - 1].id });
  }

  /** Ubin yang sudah terlihat oleh pemain p, untuk menghitung sisa. */
  private seen(p: number) {
    return counts([...kindsOf(this.players[p].hand), ...this.players.flatMap((x) => [...kindsOf(x.discards), ...x.melds.flatMap((m) => kindsOf(m.tiles))])]);
  }
  bestDiscard(p: number, hand = this.players[p].hand, melds = this.players[p].melds.length): { id: string; sh: number } {
    const c = counts(kindsOf(hand)), seen = this.seen(p);
    let best = { id: hand[0].id, sh: 99, v: -1 };
    for (const t of hand.filter((t, i) => hand.findIndex((x) => x.kind === t.kind) === i)) {
      c[t.kind]--;
      const sh = shanten(c, melds);
      if (sh <= best.sh) {
        let v = 0;
        for (let k = 0; k < 34; k++) if (seen[k] < 4) { c[k]++; if (shanten(c, melds) < sh) v += 4 - seen[k]; c[k]--; }
        v += t.kind >= 27 ? 0.5 : 0;
        if (sh < best.sh || v > best.v) best = { id: t.id, sh, v };
      }
      c[t.kind]++;
    }
    return best;
  }

  /** Tingkat Sulit: selain jarak ke tangan jadi, dihitung juga seberapa banyak ubin yang memajukannya dua langkah ke depan */
  private keen(p: number, hand = this.players[p].hand, melds = this.players[p].melds.length): { id: string; sh: number; v: number } {
    const c = counts(kindsOf(hand)), seen = this.seen(p), left = (k: number) => Math.max(0, 4 - seen[k]);
    const kinds = [...new Set(kindsOf(hand))], rated = kinds.map((k) => { c[k]--; const sh = shanten(c, melds); c[k]++; return { k, sh }; }), low = Math.min(...rated.map((x) => x.sh));
    const gain = (sh: number) => { let v = 0; for (let k = 0; k < 34; k++) if (left(k)) { c[k]++; if (shanten(c, melds) < sh) v += left(k); c[k]--; } return v; };
    const threats = this.players.filter((x, i) => i !== p && x.riichi);
    // Jauh dari jadi sementara ada yang riichi: mengalah, buang yang pasti aman
    if (threats.length && low >= 2) { const safe = rated.filter((x) => threats.every((t) => t.safe.includes(x.k))).sort((a, b) => a.sh - b.sh)[0]; if (safe) return { id: hand.find((t) => t.kind === safe.k)!.id, sh: safe.sh, v: 0 }; }
    let best = rated.filter((x) => x.sh === low).map((x) => { c[x.k]--; const v = gain(low); c[x.k]++; return { ...x, v }; }).sort((a, b) => b.v - a.v).slice(0, 5);
    if (low > 0 && low <= 2) best = best.map((x) => {
      let v = 0;
      c[x.k]--;
      for (let k = 0; k < 34; k++) if (left(k)) {
        c[k]++;
        if (shanten(c, melds) < low) { let next = 0; for (let d = 0; d < 34; d++) if (c[d]) { c[d]--; if (shanten(c, melds) < low) next = Math.max(next, gain(low - 1)); c[d]++; } v += left(k) * next; }
        c[k]--;
      }
      c[x.k]++;
      return { ...x, v: x.v + v / 12 };
    }).sort((a, b) => b.v - a.v);
    return { id: hand.find((t) => t.kind === best[0].k)!.id, sh: low, v: best[0].v };
  }
  private sharp(id: string, p: number): GameEvent[] {
    const x = this.players[p];
    if (this.phase === "discard") {
      const best = this.keen(p), kan = this.kans(p).find((k) => shanten(counts(kindsOf(x.hand.filter((t) => t.kind !== k))), x.melds.some((m) => m.type === "pon" && m.tiles[0].kind === k) ? x.melds.length : x.melds.length + 1) <= best.sh);
      if (kan !== undefined) return this.act(id, { t: "kan", kind: kan });
      // Riichi mengunci tangan, jadi hanya kalau yang ditunggu masih banyak
      return this.act(id, { t: "discard", id: best.id, riichi: best.v >= 5 && this.riichiOptions(p).includes(best.id) });
    }
    const o = this.options.get(p)!, now = shanten(counts(kindsOf(x.hand)), x.melds.length), same = x.hand.filter((t) => t.kind === this.last!.tile.kind).map((t) => t.id);
    const ways = [...(o.pon ? [{ m: { t: "pon" }, use: same.slice(0, 2) }] : []), ...o.chi.map((use, i) => ({ m: { t: "chi", i }, use }))]
      .map((w) => ({ m: w.m as object, ...this.keen(p, x.hand.filter((t) => !w.use.includes(t.id)), x.melds.length + 1) })).filter((w) => w.sh < now).sort((a, b) => a.sh - b.sh || b.v - a.v);
    return this.act(id, ways[0]?.m ?? { t: "pass" });
  }
  bot(id: string, level: BotLevel = "sedang") {
    const p = this.players.findIndex((x) => x.id === id), x = this.players[p];
    if (this.phase === "discard") {
      if (this.drawn && this.canHu(p)) return this.act(id, { t: "hu" });
      const kan = level === "sulit" ? undefined : this.kans(p).find((k) => k >= 27);
      if (kan !== undefined) return this.act(id, { t: "kan", kind: kan });
      if (x.riichi) return this.timeout(id);
      if (slips(level, this.rng, 0.3)) return this.act(id, { t: "discard", id: pickAny(x.hand, this.rng).id });
      if (level === "sulit") return this.sharp(id, p);
      const best = this.bestDiscard(p).id;
      return this.act(id, { t: "discard", id: best, riichi: this.riichiOptions(p).includes(best) });
    }
    const o = this.options.get(p)!;
    if (o.hu) return this.act(id, { t: "hu" });
    if (slips(level, this.rng, 0.5)) return this.act(id, { t: "pass" });
    if (level === "sulit") return this.sharp(id, p);
    const now = shanten(counts(kindsOf(x.hand)), x.melds.length);
    const after = (use: string[]) => this.bestDiscard(p, x.hand.filter((t) => !use.includes(t.id)), x.melds.length + 1).sh;
    const same = x.hand.filter((t) => t.kind === this.last!.tile.kind).map((t) => t.id);
    if (o.pon && after(same.slice(0, 2)) < now) return this.act(id, { t: "pon" });
    const i = o.chi.findIndex((c) => after(c) < now);
    if (i >= 0 && now <= 2) return this.act(id, { t: "chi", i });
    return this.act(id, { t: "pass" });
  }

  seat(id: string) {
    const x = this.players.find((y) => y.id === id);
    const total = this.result?.fans.reduce((n, f) => n + f.fan, 0);
    return { cards: x?.hand.length ?? 0, called: false, score: this.winner === id ? `${total} fan` : "" };
  }
  view(id: string) {
    const p = this.players.findIndex((x) => x.id === id), me = this.players[p];
    const mine = !!me && !this.winner && this.phase === "discard" && this.cur === p;
    const answered = this.answers.has(p);
    return {
      kind: "mahjong" as const, turn: this.phase === "claim" ? "" : this.turn, winner: this.winner,
      hand: me ? this.sorted(me.hand) : [], drawnId: mine ? this.drawn : null, wall: this.wall.length,
      players: this.players.map((x, i) => ({
        id: x.id, wind: this.wind(i), discards: x.discards, riichi: x.riichi, sideways: x.sideways,
        melds: x.melds.map((m) => (m.open || i === p || this.winner ? m : { ...m, tiles: [] })),
      })),
      last: this.last?.tile.id ?? null, lastBy: this.last ? this.players[this.last.by].id : null,
      claiming: this.phase === "claim" && !this.winner,
      claim: this.phase === "claim" && !answered && !this.winner ? this.options.get(p) ?? null : null,
      canHu: mine && !!this.drawn && this.canHu(p), riichi: mine ? this.riichiOptions(p) : [], kans: mine ? this.kans(p) : [],
      waits: me && !mine && me.hand.length % 3 === 1 ? waits(kindsOf(me.hand), me.melds.length) : [],
      result: this.result,
    };
  }
}
