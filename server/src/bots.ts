// Tingkat kesulitan dan nama bot. Dipakai server, dan client untuk menampilkannya.
import type { Rng } from "./game.js";
import type { GameId } from "./protocol.js";

export type BotLevel = "pemula" | "mudah" | "sedang" | "sulit";
/** Tingkat tiap bot menurut id kursinya; yang tidak tercatat dianggap "sedang" */
export type Levels = Record<string, BotLevel>;
export const LEVEL_NAME: Record<BotLevel, string> = {
  pemula: "Pemula",
  mudah: "Mudah",
  sedang: "Sedang",
  sulit: "Sulit",
};

/** Game yang punya tingkat tambahan di bawah Mudah */
const EXTRA: Partial<Record<GameId, BotLevel[]>> = { catur: ["pemula"] };
/** Game yang botnya sama saja di semua tingkat, dan alasannya. Game baru yang botnya belum punya tingkat: daftarkan di sini */
export const NO_LEVEL: Partial<Record<GameId, string>> = {
  ular: "Tanpa kartu iseng, Ular Tangga murni untung-untungan, jadi semua bot sama kuatnya.",
  receh:
    "Di Kartu Receh yang dinilai selera, jadi tidak ada bot yang lebih jago.",
};
/** Mode dari game di atas yang tetap butuh siasat */
const WITH_LEVEL = ["ular-kartu"];
/** Tingkat yang bisa dipilih di game ini; kosong = tidak ada bedanya */
export const levelsOf = (id: GameId, mode = ""): BotLevel[] =>
  NO_LEVEL[id] && !WITH_LEVEL.includes(`${id}-${mode}`)
    ? []
    : [...(EXTRA[id] ?? []), "mudah", "sedang", "sulit"];
/** Tingkat yang berlaku di game ini. Pilihan yang tidak ada di sini turun ke yang terdekat */
export const levelFor = (id: GameId, want: BotLevel, mode = ""): BotLevel => {
  const all = levelsOf(id, mode);
  return !all.length ? "sedang" : all.includes(want) ? want : all[0];
};

const NAMES = [
  "Ujang",
  "Sari",
  "Bagas",
  "Wulan",
  "Togar",
  "Made",
  "Asep",
  "Ratna",
  "Bonar",
  "Tuti",
  "Yanto",
  "Dewi",
  "Joko",
  "Siti",
  "Budi",
  "Agus",
  "Putu",
  "Ketut",
  "Nyoman",
  "Komang",
  "Cecep",
  "Neng",
  "Euis",
  "Dadang",
  "Entin",
  "Slamet",
  "Sri",
  "Tono",
  "Tini",
  "Wati",
  "Parjo",
  "Painem",
  "Poltak",
  "Tiur",
  "Ucok",
  "Butet",
  "Uda",
  "Upik",
  "Buyung",
  "Rohana",
  "Daeng",
  "Andi",
  "Baso",
  "Besse",
  "Ngatno",
  "Lastri",
  "Karman",
  "Yuni",
  "Rizky",
  "Fajar",
  "Bayu",
  "Intan",
  "Citra",
  "Galih",
  "Ratih",
  "Dimas",
  "Laras",
  "Gilang",
  "Ayu",
  "Hendra",
  "Mega",
  "Reza",
  "Nisa",
  "Wahyu",
  "Mbak Yem",
  "Pak RT",
  "Bu Lurah",
  "Mang Udin",
  "Bang Jago",
  "Kang Asep",
  "Mas Bro",
  "Teh Rini",
  "Cak Man",
  "Neng Geulis",
  "Om Bewok",
  "Tante Lis",
];
/** Nama acak yang belum dipakai siapa pun di meja, tanpa membedakan huruf besar dan kecil */
export function botName(taken: string[], rng: Rng): string {
  const used = new Set(taken.map((n) => n.toLowerCase())),
    free = NAMES.filter((n) => !used.has(n.toLowerCase()));
  if (free.length) return free[Math.floor(rng() * free.length)];
  for (let i = 1; ; i++) if (!used.has(`bot ${i}`)) return `Bot ${i}`;
}
