// Peran, susunan, dan pilihan waktu Werewolf; dipakai server, layar, dan panduannya.
export type Role =
  "serigala" | "warga" | "penerawang" | "penjaga" | "pemburu" | "dukun";

export const ROLES: Record<
  Role,
  { name: string; about: string; /** Ajakan di malam hari */ night: string }
> = {
  serigala: {
    name: "Serigala",
    about:
      "Tiap malam memilih satu korban bersama serigala lain. Siangnya pura-pura jadi warga.",
    night: "Pilih mangsa malam ini",
  },
  warga: {
    name: "Warga",
    about:
      "Tidak punya kekuatan khusus, tapi suaranya sama kuat. Cari serigalanya lewat obrolan.",
    night: "Tebak siapa serigalanya",
  },
  penerawang: {
    name: "Penerawang",
    about: "Tiap malam menerawang satu orang: dia serigala atau bukan.",
    night: "Mau menerawang siapa?",
  },
  penjaga: {
    name: "Penjaga",
    about:
      "Tiap malam melindungi satu orang dari serigala, boleh diri sendiri. Tidak boleh orang yang sama dua malam berturut-turut.",
    night: "Mau menjaga siapa?",
  },
  pemburu: {
    name: "Pemburu",
    about:
      "Kalau gugur, dengan cara apa pun, boleh membawa satu orang ikut pergi.",
    night: "Tebak siapa serigalanya",
  },
  dukun: {
    name: "Dukun",
    about:
      "Sekali seumur permainan boleh menyantet satu orang di malam hari. Penjaga tidak bisa menahannya.",
    night: "Mau menyantet siapa?",
  },
};
export const WOLVES = (n: number) => (n >= 11 ? 3 : n >= 8 ? 2 : 1);
export const SETS = ["klasik", "rame"] as const;
export const TALKS = [2, 1, 4];
export const WEREWOLF_MODES = SETS.flatMap((s) =>
  TALKS.map((m) => `${s}-${m}`),
);

/** Susunan peran untuk n pemain */
export function deckOf(n: number, set: string): Role[] {
  const deck: Role[] = [
    ...Array<Role>(WOLVES(n)).fill("serigala"),
    "penerawang",
    "penjaga",
  ];
  if (set === "rame")
    deck.push("pemburu", ...(n >= 7 ? ["dukun" as const] : []));
  while (deck.length < n) deck.push("warga");
  return deck;
}
