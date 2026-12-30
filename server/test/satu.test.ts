import { describe, expect, it } from "vitest";
import {
  apply,
  botAction,
  buildDeck,
  canDare,
  canJump,
  canPlay,
  newGame,
  topCard,
  type State,
} from "../src/satu.js";
import { PRESETS, rulesOf, UNO_MODES } from "../src/uno-rules.js";
import { RuleError } from "../src/game.js";
import type { Card, Color, Mode, Value } from "../src/protocol.js";

let n = 0;
const card = (color: Color | null, value: Value): Card => ({
  id: `t${n++}`,
  color,
  value,
});
const filler = () => Array.from({ length: 30 }, () => card("telang", "9"));

function setup(
  mode: Mode,
  hands: Card[][],
  top: Card,
  extra: Partial<State> = {},
): State {
  return {
    mode,
    players: hands.map((hand, i) => ({
      id: `p${i}`,
      hand,
      called: false,
      out: 0,
    })),
    deck: filler(),
    discard: [top],
    color: top.color ?? "cabai",
    dir: 1,
    turn: 0,
    pending: 0,
    hunt: false,
    dark: false,
    bluff: null,
    drawnId: null,
    catchable: null,
    winner: null,
    seq: 0,
    ...extra,
  };
}
const pad = () => [card("telang", "1"), card("telang", "2")];
const play = (s: State, p: number, c: Card, color?: Color, rng = () => 0) =>
  apply(s, p, { t: "play", cardId: c.id, color }, rng).state;
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

describe("aturan dasar", () => {
  it("deck normal 108 kartu dengan id unik", () => {
    const d = buildDeck(rulesOf("uno-"));
    expect(d).toHaveLength(108);
    expect(new Set(d.map((c) => c.id)).size).toBe(108);
  });
  it("cocok lewat warna, nilai, atau wild", () => {
    const [a, b, w, x] = [
      card("cabai", "3"),
      card("pandan", "5"),
      card(null, "wild"),
      card("pandan", "3"),
    ];
    const s = setup("uno-", [[a, b, w, x], pad()], card("cabai", "5"));
    expect([a, b, w, x].map((c) => canPlay(s, 0, c))).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });
  it("menolak langkah di luar giliran, kartu orang lain, dan wild tanpa warna", () => {
    const w = card(null, "wild");
    const other = card("cabai", "1");
    const s = setup(
      "uno-",
      [
        [w, ...pad()],
        [other, ...pad()],
      ],
      card("cabai", "5"),
    );
    expect(() => play(s, 1, other)).toThrow(RuleError);
    expect(() => play(s, 0, other)).toThrow(RuleError);
    expect(() => play(s, 0, w)).toThrow("Pilih warna dulu");
    expect(() => play(s, 0, w, "ungu" as Color)).toThrow("Pilih warna dulu");
  });
  it("tidak mengubah state lama", () => {
    const a = card("cabai", "3");
    const s = setup("uno-", [[a, ...pad()], pad()], card("cabai", "5"));
    const before = structuredClone(s);
    play(s, 0, a);
    expect(s).toEqual(before);
  });
  it("+2 langsung kena dan melewati korban di mode normal", () => {
    const d = card("cabai", "draw2");
    const s = play(
      setup("uno-", [[d, ...pad()], pad(), pad()], card("cabai", "5")),
      0,
      d,
    );
    expect(s.players[1].hand).toHaveLength(4);
    expect(s.turn).toBe(2);
  });
  it("reverse membalik arah; berdua berarti jalan lagi", () => {
    const r = card("cabai", "reverse");
    expect(
      play(
        setup("uno-", [[r, ...pad()], pad(), pad()], card("cabai", "5")),
        0,
        r,
      ).turn,
    ).toBe(2);
    expect(
      play(setup("uno-", [[r, ...pad()], pad()], card("cabai", "5")), 0, r)
        .turn,
    ).toBe(0);
  });
  it("kartu yang baru ditarik boleh dimainkan atau dilewati, kartu lain tidak", () => {
    const got = card("cabai", "7");
    const old = card("cabai", "2");
    let s = setup("uno-", [[old, ...pad()], pad()], card("cabai", "5"));
    s.deck.push(got);
    s = apply(s, 0, { t: "draw" }, () => 0).state;
    expect(s.drawnId).toBe(got.id);
    expect(() => play(s, 0, old)).toThrow(RuleError);
    expect(apply(s, 0, { t: "pass" }, () => 0).state.turn).toBe(1);
    expect(play(s, 0, got).turn).toBe(1);
  });
});

describe("SIKAT!", () => {
  const start = () => {
    const a = card("cabai", "3");
    return {
      a,
      s: setup(
        "uno-",
        [[a, card("telang", "4")], pad(), pad()],
        card("cabai", "5"),
      ),
    };
  };
  it("lupa bilang bisa ditangkap, +2 kartu", () => {
    const { a, s } = start();
    const t = apply(play(s, 0, a), 2, { t: "catch" }, () => 0).state;
    expect(t.players[0].hand).toHaveLength(3);
  });
  it("aman kalau bilang sebelum atau sesudah main", () => {
    const { a, s } = start();
    expect(
      play(apply(s, 0, { t: "call" }, () => 0).state, 0, a).catchable,
    ).toBeNull();
    const late = apply(play(s, 0, a), 0, { t: "call" }, () => 0).state;
    expect(() => apply(late, 1, { t: "catch" }, () => 0)).toThrow(RuleError);
  });
  it("kesempatan menangkap hilang setelah pemain berikutnya jalan", () => {
    const { a, s } = start();
    expect(
      apply(play(s, 0, a), 1, { t: "draw" }, () => 0).state.catchable,
    ).toBeNull();
  });
});

describe("mode", () => {
  it("reverse: hukuman dipantulkan ke pengirim", () => {
    const d = card("cabai", "draw2");
    const r = card("cabai", "reverse");
    let s = setup(
      "uno-b",
      [[d, ...pad()], [r, ...pad()], pad()],
      card("cabai", "5"),
    );
    s = play(play(s, 0, d), 1, r);
    expect([s.turn, s.pending]).toEqual([0, 2]);
    s = apply(s, 0, { t: "draw" }, () => 0).state;
    expect(s.players[0].hand).toHaveLength(4);
    expect([s.turn, s.pending]).toEqual([2, 0]);
  });
  it("attack: +2 dan +4 menumpuk, +2 tidak bisa menimpa +4", () => {
    const d = card("cabai", "draw2");
    const w = card(null, "wild4");
    const d2 = card("pandan", "draw2");
    let s = setup(
      "uno-mt",
      [
        [d, ...pad()],
        [w, ...pad()],
        [d2, ...pad()],
      ],
      card("cabai", "5"),
    );
    s = play(play(s, 0, d), 1, w, "pandan");
    expect(s.pending).toBe(6);
    expect(canPlay(s, 2, d2)).toBe(false);
    expect(
      apply(s, 2, { t: "draw" }, () => 0).state.players[2].hand,
    ).toHaveLength(9);
  });
  it("attack: mesin memberi jumlah acak lalu giliran pindah", () => {
    const s = setup("uno-mt", [pad(), pad()], card("cabai", "5"));
    expect(
      apply(s, 0, { t: "draw" }, () => 0).state.players[0].hand,
    ).toHaveLength(2);
    const t = apply(s, 0, { t: "draw" }, () => 0.99).state;
    expect([t.players[0].hand.length, t.turn]).toEqual([7, 1]);
  });
});

describe("simulasi penuh dengan bot", () => {
  for (const mode of [
    ...PRESETS.map((p) => p.id),
    "uno-cdjst",
    "uno-bcdjst",
    "uno-f",
    "uno-bcdfjst",
    "uno-fmt",
    "uno-abdjmst",
  ]) {
    it(`${mode}: 300 ronde selesai dan jumlah kartu selalu utuh`, () => {
      const total = buildDeck(rulesOf(mode)).length;
      for (let g = 0; g < 300; g++) {
        const rng = seeded(g * 7 + 1);
        const count = 2 + (g % 5);
        let s = newGame(
          Array.from({ length: count }, (_, i) => `p${i}`),
          mode,
          rng,
          g,
        );
        let steps = 0;
        while (s.winner === null) {
          if (++steps > 5000) throw new Error(`macet: ronde ${g}`);
          s = apply(s, s.turn, botAction(s, s.turn, rng), rng).state;
          const all = [
            ...s.deck,
            ...s.discard,
            ...s.players.flatMap((p) => p.hand),
          ];
          if (
            new Set(all.map((c) => c.id)).size !== total ||
            all.length !== total
          )
            throw new Error("kartu hilang/dobel");
        }
        expect(topCard(s)).toBeTruthy();
      }
    }, 30_000);
  }
});

describe("aturan rumah", () => {
  const wild4 = () => card(null, "wild4");
  it("semua kombinasi unik dan sah, bawaannya Klasik", () => {
    expect(new Set(UNO_MODES).size).toBe(UNO_MODES.length);
    expect(UNO_MODES[0]).toBe(PRESETS[0].id);
    for (const p of PRESETS) expect(UNO_MODES).toContain(p.id);
    expect(UNO_MODES.some((m) => rulesOf(m).dig && rulesOf(m).machine)).toBe(
      false,
    );
  });
  it("tantang +4: yang bohong ambil 4 dan penantang tetap jalan, salah tuduh ambil 6 dan lewat", () => {
    const w = wild4();
    const lie = play(
      setup(
        "uno-d",
        [[w, card("cabai", "1"), card("telang", "2")], pad(), pad()],
        card("cabai", "5"),
      ),
      0,
      w,
      "telang",
    );
    expect([lie.turn, lie.pending, canDare(lie, 1), canDare(lie, 2)]).toEqual([
      1,
      4,
      true,
      false,
    ]);
    const a = apply(lie, 1, { t: "dare" }, () => 0).state;
    expect([
      a.players[0].hand.length,
      a.players[1].hand.length,
      a.turn,
      a.pending,
    ]).toEqual([6, 2, 1, 0]);
    const honest = play(
      setup("uno-d", [[w, ...pad()], pad(), pad()], card("cabai", "5")),
      0,
      w,
      "telang",
    );
    const b = apply(honest, 1, { t: "dare" }, () => 0).state;
    expect([
      b.players[0].hand.length,
      b.players[1].hand.length,
      b.turn,
    ]).toEqual([2, 8, 2]);
    const c = apply(honest, 1, { t: "draw" }, () => 0).state;
    expect([c.players[1].hand.length, c.turn, canDare(c, 2)]).toEqual([
      6,
      2,
      false,
    ]);
  });
  it("+4 yang dipakai membalas tumpukan tidak bisa ditantang", () => {
    const d = card("cabai", "draw2"),
      w = wild4();
    let s = play(
      setup(
        "uno-dt",
        [[d, ...pad()], [w, card("cabai", "1"), card("telang", "1")], pad()],
        card("cabai", "5"),
      ),
      0,
      d,
    );
    s = play(s, 1, w, "pandan");
    expect([s.turn, s.pending, canDare(s, 2)]).toEqual([2, 6, false]);
  });
  it("7 menukar tangan dan wajib memilih lawan, 0 menggeser semua tangan", () => {
    const seven = card("cabai", "7"),
      zero = card("cabai", "0"),
      x = card("telang", "3"),
      y = card("pandan", "4"),
      z = card("kunyit", "6");
    const s = setup(
      "uno-j",
      [[seven, x], [y, ...pad()], [z]],
      card("cabai", "5"),
    );
    expect(() => play(s, 0, seven)).toThrow("Pilih lawan");
    const t = apply(
      s,
      0,
      { t: "play", cardId: seven.id, target: "p2" },
      () => 0,
    ).state;
    expect([t.players[0].hand, t.players[2].hand, t.catchable]).toEqual([
      [z],
      [x],
      null,
    ]);
    const u = play(
      setup("uno-j", [[zero, x], [y], [z]], card("cabai", "5")),
      0,
      zero,
    );
    expect(u.players.map((p) => p.hand[0])).toEqual([z, x, y]);
    const v = play(
      setup("uno-j", [[zero, x], [y], [z]], card("cabai", "5"), { dir: -1 }),
      0,
      zero,
    );
    expect(v.players.map((p) => p.hand[0])).toEqual([y, z, x]);
  });
  it("7 sebagai kartu terakhir langsung menang tanpa menukar", () => {
    const seven = card("cabai", "7");
    expect(
      play(
        setup("uno-j", [[seven], pad(), pad()], card("cabai", "5")),
        0,
        seven,
      ).winner,
    ).toBe(0);
  });
  it("serobot: harus kembar persis, dan giliran lanjut dari penyerobot", () => {
    const same = card("cabai", "5"),
      near = card("cabai", "6");
    const s = setup(
      "uno-s",
      [pad(), pad(), [same, near, ...pad()], pad()],
      card("cabai", "5"),
    );
    expect([
      canJump(s, 2, same),
      canJump(s, 2, near),
      canJump({ ...s, mode: "uno-" }, 2, same),
      canJump({ ...s, pending: 2 }, 2, same),
    ]).toEqual([true, false, false, false]);
    expect(() => play(s, 2, near)).toThrow(RuleError);
    const { state, events } = apply(
      s,
      2,
      { t: "play", cardId: same.id },
      () => 0,
    );
    expect(state.turn).toBe(3);
    expect(events[0]).toEqual({ t: "jump", p: "p2" });
  });
  it("ambil sampai dapat yang cocok, lalu boleh langsung dimainkan", () => {
    const hit = card("cabai", "9"),
      s = setup("uno-c", [pad(), pad()], card("cabai", "5"));
    s.deck = [
      card("pandan", "1"),
      hit,
      card("telang", "1"),
      card("telang", "3"),
    ];
    const { state, events } = apply(s, 0, { t: "draw" }, () => 0);
    expect(events).toEqual([{ t: "draw", p: "p0", n: 3, why: "ambil" }]);
    expect([state.drawnId, state.turn]).toEqual([hit.id, 0]);
  });
});

describe("Sikat Flip", () => {
  const two = (
    id: string,
    light: [Color | null, Value],
    dark: [Color | null, Value],
  ): Card => ({
    id,
    color: light[0],
    value: light[1],
    back: { color: dark[0], value: dark[1], dark: true },
  });
  const fill = () => [
    two(`a${n++}`, ["telang", "1"], ["toska", "1"]),
    two(`a${n++}`, ["telang", "2"], ["toska", "2"]),
  ];
  const deck = () =>
    Array.from({ length: 30 }, () =>
      two(`d${n++}`, ["telang", "9"], ["jingga", "9"]),
    );
  const table = (hand: Card[], top: Card, extra: Partial<State> = {}) => ({
    ...setup("uno-df", [[...hand, ...fill()], fill(), fill()], top),
    deck: deck(),
    ...extra,
  });
  it("112 kartu dua sisi, tiap sisi lengkap", () => {
    const d = buildDeck(rulesOf("uno-f"), seeded(1));
    expect(d).toHaveLength(112);
    const count = (v: Value) => [
      d.filter((c) => c.value === v).length,
      d.filter((c) => c.back!.value === v).length,
    ];
    expect([
      count("draw1"),
      count("draw5"),
      count("flip"),
      count("hunt"),
      count("wild2"),
    ]).toEqual([
      [8, 0],
      [0, 8],
      [8, 8],
      [0, 4],
      [4, 0],
    ]);
  });
  it("kartu Flip membalik semua kartu, dan kartu terbawah tumpukan jadi teratas", () => {
    const f = two("f", ["cabai", "flip"], ["mawar", "3"]),
      first = two("t", ["cabai", "5"], ["lembayung", "8"]);
    const { state, events } = apply(
      table([f], first),
      0,
      { t: "play", cardId: "f" },
      () => 0,
    );
    expect(events.at(-1)).toEqual({ t: "flip", p: "p0", dark: true });
    expect([state.dark, state.color, topCard(state).id, state.turn]).toEqual([
      true,
      "lembayung",
      "t",
      1,
    ]);
    expect(state.players[1].hand[0]).toMatchObject({
      color: "toska",
      value: "1",
      dark: true,
      back: { color: "telang", value: "1" },
    });
  });
  it("sisi belakang teratas berupa kartu bebas: diganti kartu berwarna", () => {
    const f = two("f", ["cabai", "flip"], ["mawar", "3"]),
      first = two("t", ["cabai", "5"], [null, "wild"]);
    const s = play(table([f], first), 0, f);
    expect([topCard(s).id, s.color, s.discard.length]).toEqual([
      "f",
      "mawar",
      2,
    ]);
  });
  it("sisi gelap: +5, lewati semua, dan ambil sampai dapat warnanya", () => {
    const dark = (id: string, c: Color | null, v: Value): Card => ({
      id,
      color: c,
      value: v,
      dark: true,
      back: { color: "cabai", value: "1" },
    });
    const t = dark("t", "mawar", "5"),
      hand = [dark("x", "mawar", "2"), dark("y", "mawar", "4")];
    const start = (c: Card, mode: string, deckTop: Card[] = []) => ({
      ...setup(mode, [[c, ...hand], [...hand], [...hand]], t),
      dark: true,
      deck: [
        ...Array.from({ length: 20 }, (_, i) => dark(`q${i}`, "jingga", "7")),
        ...deckTop,
      ],
    });
    const five = dark("c", "mawar", "draw5");
    expect(play(start(five, "uno-f"), 0, five).players[1].hand).toHaveLength(7);
    const all = dark("c", "mawar", "skipall");
    expect(play(start(all, "uno-f"), 0, all).turn).toBe(0);
    const hunt = dark("c", null, "hunt"),
      top = [
        dark("k1", "toska", "3"),
        dark("k2", "jingga", "3"),
        dark("k3", "jingga", "4"),
      ];
    const s = play(start(hunt, "uno-f", top), 0, hunt, "toska");
    expect([s.players[1].hand.length, s.turn]).toEqual([5, 2]);
    expect(() => play(start(hunt, "uno-f"), 0, hunt, "cabai")).toThrow(
      "Pilih warna",
    );
    // Bisa ditantang: pelempar masih punya mawar, jadi dia sendiri yang berburu
    const w = play(start(hunt, "uno-df", top), 0, hunt, "toska");
    expect([
      w.hunt,
      canDare(w, 1),
      w.players[1].hand.some((c) => canPlay(w, 1, c)),
    ]).toEqual([true, true, false]);
    const v = apply(w, 1, { t: "dare" }, () => 0).state;
    expect([v.players[0].hand.length, v.hunt, v.pending, v.turn]).toEqual([
      5,
      false,
      0,
      1,
    ]);
  });
});
