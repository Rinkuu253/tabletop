// Membuat ulang bank soal Sudoku: npx tsx tools/soal-sudoku.ts [jumlah per tingkat]
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { shuffle } from "../client/src/sendiri/acak";
import { rng } from "../client/src/sendiri/save";
import {
  levelOf,
  LEVELS,
  solutions,
  type Level,
} from "../client/src/sendiri/games/sudoku/rules";

const each = Number(process.argv[2] ?? 80),
  rnd = rng(2412);
const bank: Record<Level, string[]> = {
  gampang: [],
  sedang: [],
  susah: [],
  ahli: [],
};
const full = () => {
  const out: number[][] = [];
  solutions(Array(81).fill(0), 1, out, rnd);
  return out[0];
};
for (let turn = 0; LEVELS.some((l) => bank[l.id].length < each); turn++) {
  const g = full(),
    easy = bank.gampang.length < each && turn % 2 === 0,
    stop = easy ? 38 + Math.floor(rnd() * 5) : 0;
  // Angka dihapus berpasangan (simetri putar), selama jawabannya tetap satu
  for (const i of shuffle(
    Array.from({ length: 41 }, (_, i) => i),
    rnd,
  )) {
    if (g.filter(Boolean).length - 2 < stop) break;
    const a = g[i],
      b = g[80 - i];
    g[i] = g[80 - i] = 0;
    if (solutions(g) !== 1) {
      g[i] = a;
      g[80 - i] = b;
    }
  }
  const lv = levelOf(g);
  if (lv && bank[lv].length < each)
    bank[lv].push(g.map((v) => v || ".").join(""));
}
writeFileSync(
  fileURLToPath(
    new URL("../client/src/sendiri/games/sudoku/bank.ts", import.meta.url),
  ),
  `// Dibuat oleh tools/soal-sudoku.ts, jangan disunting tangan.\nexport const BANK: Record<"gampang" | "sedang" | "susah" | "ahli", string[]> = ${JSON.stringify(bank, null, 2)};\n`,
);
console.log(Object.fromEntries(LEVELS.map((l) => [l.id, bank[l.id].length])));
