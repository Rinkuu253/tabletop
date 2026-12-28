// Pemain otomatis untuk mengukur keseimbangan Turun Gua. `cards: false` = tidak pernah mengambil kartu, `mind: false` = main asal.
import {
  CARDS,
  type CardId,
  type JimatId,
  type Kelas,
  type TokohId,
} from "../src/sendiri/games/gua/data";
import * as G from "../src/sendiri/games/gua/rules";
import { seeded } from "./acak";

/** `love`: kartu yang diutamakan, dipakai untuk menguji satu strategi */
export interface Style {
  mind?: boolean;
  cards?: boolean;
  love?: CardId[];
  kelas?: Kelas;
}

const POWER: Partial<Record<CardId, number>> = {
  tekad: 26,
  mata: 20,
  karat: 18,
  kuda: 15,
  tiang: 13,
  lorong: 9,
  paku: 13,
  spora: 20,
  wabah: 10,
  hemat: 10,
  matagelap: 9,
  dendam: 9,
};
/** Nilai keadaan pertarungan: makin besar makin baik */
function value(run: G.Run): number {
  if (run.phase === "mati") return -1e6;
  if (run.phase !== "tarung") return 1e5 + run.hp * 10 + run.minyak * 2;
  const g = run.fight!;
  let v = run.hp * 1.0 + run.minyak * 0.9;
  let hurt = 0,
    foes = 0;
  for (const x of g.foes) {
    const dying = x.racun >= x.hp;
    if (!dying && !x.bius && !G.blockedFoe(run, x))
      hurt += Math.max(
        0,
        G.threat(run, x) * (G.moveOf(x).x ?? 1) - (g.duri ? 0 : 0),
      );
    // Racun N menghasilkan sekitar N + N-1 + ...; dihitung sebagian karena musuhnya bisa keburu tumbang
    const rot = Math.min(x.hp, x.racun * Math.min(4, (x.racun + 1) / 2));
    foes +=
      6 +
      (x.hp + x.tameng * 0.5 - rot * 0.85) * 0.62 +
      x.otot * 2 -
      Math.min(3, x.rapuh) * 2.2 -
      Math.min(3, x.lemah) * 2.2;
  }
  const guard = g.tameng + (g.kuat.penyangga ?? 0),
    through = Math.max(0, hurt - guard);
  v -= through * 1.05 + (through >= run.hp ? 400 : 0) + foes;
  if (g.kuat.awet) v += Math.max(0, guard - hurt) * 0.5;
  v += g.otot * 5 + g.duri * 2.5 - g.lemah * 2 - g.rapuh * 2 - g.racun * 1.5;
  v += Math.min(g.tenaga, g.hand.length) * 0.6 + g.hand.length * 0.35;
  const long = Math.min(1, g.foes.reduce((a, x) => a + x.hp, 0) / 90);
  const K: Record<string, number> = {
    penyangga: 3,
    awet: 16,
    lorong: 1.6,
    spora: 9,
    wabah: 5,
    hemat: 8,
    matagelap: 1.6,
    nafas: 14,
    tekad: 18,
    dendam: 6,
  };
  for (const [k, n] of Object.entries(g.kuat)) v += K[k] * n * long;
  return v;
}
function peek(
  run: G.Run,
  id: number,
  target: number | undefined,
  rng: () => number,
): number {
  const sim = structuredClone(run);
  sim.rng = Math.floor(rng() * 1e9);
  const g = sim.fight!;
  for (let i = g.pile.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [g.pile[i], g.pile[j]] = [g.pile[j], g.pile[i]];
  }
  G.playCard(sim, id, target);
  return value(sim);
}
function fight(run: G.Run, rng: () => number, style: Style) {
  const g = run.fight!;
  if (style.mind === false) {
    const ok = g.hand.filter((c) => !G.cannotPlay(run, c));
    if (ok.length)
      G.playCard(
        run,
        ok[Math.floor(rng() * ok.length)].id,
        g.foes[Math.floor(rng() * g.foes.length)].id,
      );
    else G.endTurn(run);
    return;
  }
  if (run.ramuan.length && (g.jenis !== "biasa" || run.hp < run.max * 0.4))
    for (let i = 0; i < run.ramuan.length; i++) {
      const k = run.ramuan[i];
      if (
        k === "merah"
          ? run.hp < run.max - 25
          : k === "minyak"
            ? run.minyak < 6
            : true
      ) {
        G.drink(run, i);
        return;
      }
    }
  let top = value(run),
    move: [number, number | undefined] | null = null;
  const seen = new Set<string>();
  for (const c of g.hand) {
    if (G.cannotPlay(run, c)) continue;
    const key = c.k + (c.plus ? "+" : "");
    if (seen.has(key)) continue;
    seen.add(key);
    for (const t of G.needsTarget(c) ? g.foes.map((x) => x.id) : [undefined]) {
      const v = peek(run, c.id, t, rng);
      if (v > top + 0.01) {
        top = v;
        move = [c.id, t];
      }
    }
  }
  if (move) G.playCard(run, ...move);
  else G.endTurn(run);
}
function taste(run: G.Run, c: G.Card, style: Style): number {
  const d = CARDS[c.k],
    same = run.deck.filter((x) => x.k === c.k).length,
    mine = d.kelas === run.tokoh || d.kelas === style.kelas;
  let v =
    { awal: 0, biasa: 10, langka: 15, pusaka: 24 }[d.rare] +
    (mine ? 5 : d.kelas === "umum" ? 2 : -5) +
    (POWER[c.k] ? (same ? -6 : 4) : 0) -
    same * 2.5 +
    (c.plus ? 4 : 0);
  if (style.love?.includes(c.k)) v += 14;
  const oil = run.deck.filter((x) => G.spec(x).minyak).length;
  if (G.spec(c).minyak && oil >= 5) v -= 8;
  if (c.k === "peras" || c.k === "kental" || c.k === "kebal")
    v +=
      run.deck.filter((x) => G.spec(x).fx.some((f) => f.t === "racun")).length *
        1.5 -
      5;
  if (c.k === "seruduk" || c.k === "runtuh" || c.k === "karat")
    v +=
      run.deck.filter((x) => G.spec(x).fx.some((f) => f.t === "tameng"))
        .length - 5;
  if (c.k === "bakar" || c.k === "ledak") v -= 3;
  return v - Math.max(0, run.deck.length - 22) * 1.2;
}
function pickCard(run: G.Run, mode: G.Run["pilih"], style: Style): number {
  const w = (c: G.Card) => taste(run, { ...c, plus: false }, style);
  if (mode === "buang")
    return [...run.deck].sort(
      (a, b) =>
        (CARDS[a.k].kelas === "sial"
          ? -99
          : a.k === "pukul"
            ? -20
            : a.k === "tangkis"
              ? -10
              : w(a)) -
        (CARDS[b.k].kelas === "sial"
          ? -99
          : b.k === "pukul"
            ? -20
            : b.k === "tangkis"
              ? -10
              : w(b)),
    )[0].id;
  const ok = mode === "asah" ? run.deck.filter(G.canPlus) : run.deck;
  return [...ok].sort((a, b) => w(b) - w(a))[0].id;
}
const WANT: Record<G.Isi, number> = {
  harta: 30,
  unggun: 0,
  warung: 12,
  minyak: 20,
  koin: 9,
  acara: 14,
  lawan: 11,
  besar: 4,
  kosong: 1,
  mulai: 0,
  dinding: -99,
  tangga: -20,
};
function walk(run: G.Run) {
  const well = run.hp / run.max,
    spots = run.peta.map((_, i) => i).filter((i) => G.canStep(run, i));
  if (!spots.length) throw new Error("terjebak di lantai " + run.lantai);
  const dark = run.minyak <= 0;
  const stairs = run.peta.findIndex((p) => p.isi === "tangga" && p.lihat);
  const score = (i: number) => {
    const p = run.peta[i];
    let v = p.lihat ? WANT[p.isi] : 6;
    if (p.lihat && p.isi === "unggun") v = (1 - well) * 50 + 8;
    if (p.lihat && p.isi === "besar") v = well > 0.75 ? 16 : -30;
    if (p.lihat && p.isi === "lawan") v = well > 0.5 ? 12 : -8;
    if (p.lihat && p.isi === "tangga")
      v =
        dark || run.minyak < 2
          ? 40
          : run.lantai % 2 === 0 && well < 0.6
            ? -25
            : -4;
    const goal = stairs >= 0 ? stairs : W5(run);
    v -=
      (Math.abs((i % G.W) - (goal % G.W)) +
        Math.abs(Math.floor(i / G.W) - Math.floor(goal / G.W))) *
      (run.minyak < 6 ? 3 : 0.4);
    return v;
  };
  G.step(run, spots.sort((a, b) => score(b) - score(a))[0]);
}
const W5 = (_: G.Run) => G.W * (G.H - 1) + 2;
export function playRun(
  seed: number,
  tokoh: TokohId,
  style: Style = {},
  dalam = 0,
): G.Run {
  const run = G.newRun(seed, tokoh, dalam),
    rng = seeded(seed * 17 + 3);
  for (let guard = 0; guard < 20000; guard++) {
    if (run.phase === "menang" || run.phase === "mati") return run;
    if (run.phase === "tarung") {
      if (run.fight!.giliran > 60)
        throw new Error("pertarungan tidak selesai: " + run.rombongan.at(-1));
      fight(run, rng, style);
    } else if (run.phase === "jelajah") walk(run);
    else if (run.phase === "hadiah") {
      run.hadiah.forEach((h, i) => {
        if (h.t === "kartu") {
          if (style.cards === false) return;
          const best = h.k
            .map((c, j) => ({ j, v: taste(run, c, style) }))
            .sort((a, b) => b.v - a.v)[0];
          if (best.v > 8) G.take(run, i, best.j);
        } else if (h.t === "ramuan") {
          if (run.ramuan.length < G.saku(run)) G.take(run, i);
        } else if (h.t === "pilihjimat") {
          const like: JimatId[] = [
            "topeng",
            "jantung",
            "karung",
            "kitab",
            "mataketiga",
          ];
          if (h.k.length)
            G.take(
              run,
              i,
              h.k
                .map((k, j) => ({ j, r: like.indexOf(k) }))
                .sort((a, b) => a.r - b.r)[0].j,
            );
        } else G.take(run, i);
      });
      G.leave(run);
    } else if (run.phase === "warung") {
      let did = false;
      for (const [i, w] of run.warung.entries()) {
        if (G.cannotBuy(run, w)) continue;
        const want =
          w.t === "jimat" ||
          w.t === "buang" ||
          (w.t === "minyak" && run.minyak < 12) ||
          (w.t === "kartu" &&
            style.cards !== false &&
            taste(run, w.k, style) > 17) ||
          (w.t === "ramuan" && run.koin > 80);
        if (want) {
          G.buy(run, i);
          did = true;
          break;
        }
      }
      if (!did) G.leave(run);
    } else if (run.phase === "unggun") {
      if (run.hp < run.max * 0.6 && G.restHeal(run)) G.rest(run, "tidur");
      else if (run.deck.some(G.canPlus)) G.rest(run, "asah");
      else G.leave(run);
    } else if (run.phase === "pilih")
      G.choose(run, pickCard(run, run.pilih, style));
    else {
      const o = G.ACARA[run.acara!].opsi
        .map((o, i) => ({ o, i }))
        .filter(({ o }) => o.can?.(run) ?? true);
      const safe = o.filter(({ o }) => !o.bad);
      const go = run.hp > run.max * 0.55 ? o : safe.length ? safe : o;
      G.answer(run, go[Math.floor(rng() * go.length)].i);
    }
  }
  throw new Error("permainan tidak selesai");
}
