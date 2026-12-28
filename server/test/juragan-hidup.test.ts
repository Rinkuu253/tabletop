import { describe, expect, it } from "vitest";
import {
  gateTo,
  hidden0,
  liveTheme,
  THEMES,
  TOUR_FEE,
  type ThemeId,
} from "../src/juragan-data.js";
import { Juragan } from "../src/juragan.js";
import { decode, encode } from "../src/snapshot.js";
import { seeded } from "./rng.js";

const dice =
  (...ds: number[]) =>
  () =>
    ((ds.length ? ds.shift()! : 1) - 0.5) / 6;
const game = (theme: ThemeId, seed = 1) =>
  new Juragan(["a", "b"], theme, 0, seeded(seed)) as any;
const at = (g: any, kind: string) => g.B.findIndex((t: any) => t.t === kind);
/** Taruh pemain tiga petak sebelum tujuan lalu lempar 1 dan 2 */
const step = (g: any, to: number) => {
  g.players[g.cur].pos = (to + 37) % 40;
  g.rng = dice(1, 2);
  return g.act(g.turn, { t: "roll" });
};

describe("papan hidup", () => {
  it("arcade: nilai mini game jadi uang dan tiket, tiket ditukar hadiah", () => {
    const g = game("arcade");
    step(g, at(g, "mini"));
    expect(g.view("a").phase).toBe("mini");
    expect(() => g.act("a", { t: "mini", score: 9 })).toThrow();
    g.act("a", { t: "mini", score: 3 });
    expect([g.live.tickets[0], g.players[0].cash, g.turn]).toEqual([
      3,
      1850,
      "b",
    ]);
    g.live.tickets[1] = 8;
    g.act("b", { t: "redeem", prize: "lahan", tile: 39 });
    expect([g.own[39], g.live.tickets[1], g.turn]).toEqual([
      { p: 1, level: 0 },
      0,
      "b",
    ]);
    expect(() => g.act("b", { t: "redeem", prize: "kartu" })).toThrow("Tiket");
  });
  it("jalan pintas memindahkan pion, keliling membolehkan pilih tujuan", () => {
    const g = game("arcade"),
      gate = at(g, "gate"),
      tour = at(g, "tour");
    step(g, gate);
    expect(g.players[0].pos).toBe(gateTo(g.B, gate));
    g.players[0].cash = 1000;
    g.cur = 0;
    g.phase = "roll";
    expect(() => g.act("a", { t: "tour", tile: 39 })).toThrow("belum bisa");
    step(g, tour);
    g.cur = 0;
    expect(g.view("a").live.tour).toBe(true);
    const cash = g.players[0].cash;
    g.act("a", { t: "tour", tile: 39 });
    expect([g.players[0].pos, g.players[0].cash, g.live.tour[0]]).toEqual([
      39,
      cash - TOUR_FEE,
      false,
    ]);
  });
  it("gunung: petak bertanda jadi lava, pemiliknya diganti setengah, lalu muncul tanah baru", () => {
    const g = game("gunung");
    g.own[1] = { p: 0, level: 0 };
    g.live.warn = [1];
    const cash = g.players[0].cash;
    g.erupt();
    expect([g.B[1].t, g.own[1], g.players[0].cash]).toEqual([
      "lava",
      undefined,
      cash + 30,
    ]);
    g.erupt();
    g.erupt();
    expect([g.B[1].t, g.B[1].price > 60, g.N[1]]).toEqual([
      "prop",
      true,
      "Tanah Baru 1",
    ]);
    expect(liveTheme(THEMES.gunung, g.view("a").live.cells).tiles[1]).toBe(
      "Tanah Baru 1",
    );
  });
  it("dungeon: petak tertutup tidak dikirim ke pemain sampai diinjak", () => {
    const g = game("dungeon"),
      view = () => liveTheme(THEMES.dungeon, g.view("a").live.cells);
    expect(view().board.filter((t) => t.t === "fog")).toHaveLength(
      hidden0(THEMES.dungeon).length,
    );
    expect(g.view("a").live.cells).toEqual({});
    step(g, 3);
    expect([view().board[3].t, g.view("a").offer.tile]).toEqual(["prop", 3]);
  });
  it("dungeon: satu warna baru dobel kalau semua anggotanya dipunyai", () => {
    const g = game("dungeon");
    g.own[1] = { p: 0, level: 0 };
    const single = g.rent(1);
    g.own[3] = { p: 0, level: 0 };
    expect(g.rent(1)).toBe(single * 2);
  });
  it("bajak laut: menyalip merampok, berhenti di harta mengambilnya", () => {
    const g = game("bajak");
    g.live.treasure = 8;
    g.players[0].pos = 5;
    g.players[1].pos = 7;
    g.rng = dice(1, 2);
    g.act("a", { t: "roll" });
    expect([
      g.players[0].cash,
      g.players[1].cash,
      g.live.treasure === 8,
    ]).toEqual([1500 + 60 + 100, 1440, false]);
  });
  it("zombie: lahan tertular tanpa sewa, lawan tergigit lalu menularkan, pemilik membersihkan", () => {
    const g = game("zombie");
    g.own[3] = { p: 1, level: 0 };
    g.infect(3);
    expect(g.rent(3)).toBe(0);
    g.players[0].pos = 0;
    g.rng = dice(1, 2);
    g.act("a", { t: "roll" });
    expect([g.live.bitten[0], g.players[0].cash]).toEqual([true, 1450]);
    g.phase = "roll";
    g.cur = 1;
    g.players[1].pos = 0;
    g.rng = dice(1, 2);
    g.act("b", { t: "roll" });
    expect(g.live.sick).toEqual([]);
  });
  it("luar angkasa: petak bergeser beserta pemiliknya", () => {
    const g = game("orbit"),
      name = g.N[1];
    g.own[1] = { p: 0, level: 2 };
    g.rotate();
    expect([g.N[4], g.own[4], g.own[1], g.B[0].t]).toEqual([
      name,
      { p: 0, level: 2 },
      undefined,
      "start",
    ]);
    expect(liveTheme(THEMES.orbit, g.view("a").live.cells).tiles[4]).toBe(name);
  });
  it.each(["arcade", "gunung", "dungeon", "bajak", "zombie", "orbit"] as const)(
    "%s tetap utuh setelah disimpan dan dibuka lagi",
    (theme) => {
      const rng = seeded(9),
        g = new Juragan(["a", "b", "c"], theme, 0, rng) as any;
      for (let i = 0; i < 60 && !g.winner; i++) {
        const a = g.actors[0];
        if (a) g.bot(a);
        else g.step();
      }
      const back = decode<any>(encode(g, rng), rng);
      expect(back.view("a")).toEqual(g.view("a"));
    },
  );
});
