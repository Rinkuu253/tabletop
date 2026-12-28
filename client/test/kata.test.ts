import { describe, expect, it } from "vitest";
import {
  answerOf,
  dayOf,
  judge,
  known,
  letters,
  noStats,
  over,
  practice,
  record,
  shareText,
  streakNow,
} from "../src/sendiri/games/kata/rules";
import { ANSWERS, EXTRA } from "../src/sendiri/games/kata/words";
import { rng } from "../src/sendiri/save";

describe("Tebak Kata", () => {
  it("daftar katanya rapi: lima huruf kecil, tidak ada yang dobel", () => {
    const all = [...ANSWERS, ...EXTRA];
    expect(all.filter((w) => !/^[a-z]{5}$/.test(w))).toEqual([]);
    expect(new Set(all).size).toBe(all.length);
    expect(ANSWERS.length).toBeGreaterThan(1000);
  });
  it("jawabannya tidak memuat kata kasar atau sensitif", () => {
    for (const w of [
      "bugil",
      "bokep",
      "lonte",
      "porno",
      "penis",
      "tolol",
      "bodoh",
      "idiot",
      "kafir",
      "ganja",
      "bunuh",
      "mayat",
      "allah",
      "bacot",
    ])
      expect(ANSWERS).not.toContain(w);
  });
  it("huruf kembar ditandai sebanyak yang ada di jawaban", () => {
    expect(judge("mawar", "makan")).toEqual([
      "pas",
      "pas",
      "nihil",
      "pas",
      "nihil",
    ]);
    expect(judge("katak", "kakak")).toEqual([
      "pas",
      "pas",
      "nihil",
      "pas",
      "pas",
    ]);
    expect(judge("aabab", "caacc")).toEqual([
      "ada",
      "pas",
      "nihil",
      "nihil",
      "nihil",
    ]);
    expect(letters(["mawar", "makan"], "makan")).toMatchObject({
      m: "pas",
      a: "pas",
      k: "pas",
      w: "nihil",
    });
  });
  it("kata berganti tengah malam waktu HP pemain", () => {
    expect(dayOf(new Date(2026, 11, 24, 23, 59))).toBe(1);
    expect(dayOf(new Date(2026, 11, 25, 0, 0))).toBe(2);
    expect(dayOf(new Date(2020, 0, 1))).toBe(1);
    expect(answerOf(ANSWERS.length + 1)).toBe(ANSWERS[0]);
    expect(known(answerOf(1)) && known("lonte") && !known("abcde")).toBe(true);
  });
  it("latihan tidak membocorkan kata hari ini dan sebulan ke depan", () => {
    const rnd = rng(1),
      soon = Array.from({ length: 31 }, (_, i) => answerOf(5 + i));
    for (let i = 0; i < 3000; i++) expect(soon).not.toContain(practice(5, rnd));
  });
  it("rentetan naik tiap hari, putus kalau bolong atau kalah, dan tidak dihitung dua kali", () => {
    let s = record(noStats(), 3, ["makan"], "makan");
    s = record(s, 3, ["makan"], "makan");
    s = record(s, 4, ["mawar", "makan"], "makan");
    expect(s).toMatchObject({
      played: 2,
      won: 2,
      streak: 2,
      best: 2,
      dist: [1, 1, 0, 0, 0, 0],
    });
    expect([streakNow(s, 5), streakNow(s, 6)]).toEqual([2, 0]);
    expect(record(s, 6, ["makan"], "makan").streak).toBe(1);
    expect(record(s, 5, Array(6).fill("mawar"), "makan")).toMatchObject({
      played: 3,
      won: 2,
      streak: 0,
      best: 2,
    });
  });
  it("teks berbagi tidak memuat hurufnya", () => {
    const t = shareText(7, ["mawar", "makan"], "makan");
    expect(t).toBe("Tebak Kata #7 2/6\n\n🟩🟩⬛🟩⬛\n🟩🟩🟩🟩🟩");
    expect(shareText(7, Array(6).fill("mawar"), "makan")).toContain("X/6");
    expect(over(Array(6).fill("mawar"), "makan")).toBe(true);
  });
});
