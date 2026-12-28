import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { Akun, Limit } from "../src/akun.js";
import { Dompet } from "../src/dompet.js";
import { seeded } from "./rng.js";

const A = "a".repeat(20),
  B = "b".repeat(20),
  C = "c".repeat(20),
  PW = "rahasia banget";
const make = () => {
  const db = new DatabaseSync(":memory:"),
    d = new Dompet(db, seeded(3));
  return { db, d, akun: new Akun(d) };
};
const isi = (x: object) => ({
  nama: "",
  sandi: "",
  baru: "",
  kode: "",
  gabung: true,
  ...x,
});
const masuk = (nama: string, sandi = PW, gabung = true) =>
  isi({ nama, sandi, gabung });

describe("akun", () => {
  it("koleksi tamu jadi milik akun, dan terbuka di browser lain", async () => {
    const { db, d, akun } = make();
    d.pay("r", [{ device: A, n: 200 }]);
    const { koleksi, kode } = await akun.daftar("ip", A, masuk("Mat_1"));
    expect(koleksi).toMatchObject({ akun: "Mat_1", points: 250 });
    expect(kode).toHaveLength(12);
    expect((await akun.masuk("ip", B, masuk("mat_1"))).koleksi).toMatchObject({
      akun: "Mat_1",
      points: 250,
    });
    expect(d.who(A)).toBe(d.who(B));
    expect(
      JSON.stringify(db.prepare("SELECT * FROM akun").all()),
    ).not.toContain(PW);
  });
  it("nama tidak boleh kembar, dan sandi salah ditolak dengan pesan yang sama", async () => {
    const { akun, d } = make();
    await akun.daftar("ip", A, masuk("Mat"));
    await expect(akun.daftar("ip", B, masuk("mAT"))).rejects.toThrow(
      "sudah dipakai",
    );
    await expect(akun.daftar("ip", A, masuk("Lain"))).rejects.toThrow(
      "sudah masuk",
    );
    await expect(
      akun.masuk("ip", B, masuk("Mat", "salah semua")),
    ).rejects.toThrow("atau sandinya salah");
    await expect(akun.masuk("ip", B, masuk("Siapa"))).rejects.toThrow(
      "atau sandinya salah",
    );
    for (const x of [
      masuk("ab"),
      masuk("ada spasi"),
      masuk("Oke", "pendek"),
      masuk("samasama", "SamaSama"),
    ])
      await expect(akun.daftar("ip", B, x)).rejects.toThrow();
    expect(d.look(B).akun).toBeNull();
  });
  it("masuk tanpa menggabung menyisihkan koleksi tamu, dan keluar mengembalikannya", async () => {
    const { akun, d } = make();
    await akun.daftar("ip", A, masuk("Mat"));
    d.pay("r", [{ device: B, n: 100 }]);
    expect(
      (await akun.masuk("ip", B, masuk("Mat", PW, false))).koleksi.points,
    ).toBe(0);
    expect(d.leave(B)).toMatchObject({ akun: null, points: 150 });
    expect((await akun.masuk("ip", B, masuk("Mat"))).koleksi.points).toBe(150);
    expect(d.leave(B)).toMatchObject({ akun: null, points: 0 });
    expect(d.look(A).points).toBe(150);
  });
  it("pindah akun tidak pernah menggabungkan atau menghapus akun lama", async () => {
    const { akun, d } = make();
    d.pay("r", [
      { device: A, n: 100 },
      { device: B, n: 200 },
    ]);
    await akun.daftar("ip", A, masuk("Satu"));
    await akun.daftar("ip", B, masuk("Dua"));
    expect((await akun.masuk("ip", B, masuk("Satu"))).koleksi).toMatchObject({
      akun: "Satu",
      points: 150,
    });
    expect((await akun.masuk("ip", B, masuk("Dua"))).koleksi).toMatchObject({
      akun: "Dua",
      points: 250,
    });
    expect(d.link(B, d.code(A))).toMatchObject({ akun: "Satu", points: 150 });
    expect((await akun.masuk("ip", B, masuk("Dua"))).koleksi.points).toBe(250);
  });
  it("ganti sandi mengeluarkan browser lain; lupa sandi lewat kode, sekali pakai", async () => {
    const { akun, d } = make();
    const { kode } = await akun.daftar("ip", A, masuk("Mat"));
    d.pay("r", [{ device: B, n: 100 }]);
    await akun.masuk("ip", B, masuk("Mat", PW, false));
    await akun.masuk("ip", C, masuk("Mat"));
    await expect(
      akun.ganti(
        "ip",
        A,
        isi({ sandi: "keliru lagi", baru: "sandi yang baru" }),
      ),
    ).rejects.toThrow("salah");
    const next = await akun.ganti(
      "ip",
      A,
      isi({ sandi: PW, baru: "sandi yang baru" }),
    );
    expect(next.koleksi.akun).toBe("Mat");
    expect(d.look(B)).toMatchObject({ akun: null, points: 150 });
    expect(d.look(C).akun).toBeNull();
    await expect(akun.masuk("ip", C, masuk("Mat"))).rejects.toThrow("salah");
    await expect(
      akun.lupa("ip", C, isi({ kode, baru: "sandi ketiga" })),
    ).rejects.toThrow("tidak cocok");
    expect(
      (await akun.lupa("ip", C, isi({ kode: next.kode, baru: "sandi ketiga" })))
        .koleksi.akun,
    ).toBe("Mat");
    expect(d.look(A).akun).toBeNull();
    expect(
      (await akun.masuk("ip", A, masuk("Mat", "sandi ketiga"))).koleksi.akun,
    ).toBe("Mat");
  });
  it("percobaan dibatasi, dan pulih setelah waktunya lewat", async () => {
    const { akun } = make();
    await akun.daftar("ip", A, masuk("Mat"));
    for (let i = 0; i < 8; i++)
      await expect(
        akun.masuk("x", B, masuk("Mat", "tebakan ini")),
      ).rejects.toThrow("salah");
    await expect(akun.masuk("x", B, masuk("Mat"))).rejects.toThrow(
      "Terlalu banyak",
    );
    expect((await akun.masuk("lain", B, masuk("Mat"))).koleksi.akun).toBe(
      "Mat",
    );
    let now = 0;
    const l = new Limit(2, 1000, () => now);
    l.hit("a");
    l.hit("a");
    expect(() => l.hit("a")).toThrow();
    now = 1000;
    l.hit("a");
  });
  it("file dari versi sebelum ada akun tetap terbuka", () => {
    const { db, d } = make();
    d.pay("r", [{ device: A, n: 100 }]);
    db.exec("DROP TABLE akun; ALTER TABLE perangkat DROP COLUMN tamu");
    const again = new Dompet(db);
    expect(again.look(A)).toMatchObject({ points: 150, akun: null });
    expect(again.leave(A).points).toBe(150);
  });
});

describe("progres quest tutorial", () => {
  it("cuma untuk yang masuk, ikut ke browser lain, dan tidak dobel", async () => {
    const { d, akun } = make();
    expect(() => d.passQuest(A, "dasar-awal")).toThrow("Masuk dulu");
    await akun.daftar("ip", A, masuk("Mat"));
    expect(d.quests(A)).toEqual([]);
    d.passQuest(A, "dasar-awal");
    d.passQuest(A, "dasar-awal");
    expect(() => d.passQuest(A, "../x")).toThrow("tidak ada");
    await akun.masuk("ip", B, masuk("Mat"));
    expect(d.quests(B)).toEqual(["dasar-awal"]);
    d.leave(B);
    expect(d.quests(B)).toEqual([]);
  });
});
