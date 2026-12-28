// Memilih kocokan yang bisa diselesaikan untuk tiap level Sortir Warna: npx tsx tools/level-sortir.ts [jumlah level]
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { solve, start, whole } from "../client/src/sendiri/games/warna/rules";

const levels = Number(process.argv[2] ?? 500);
const out = Array.from({ length: levels }, (_, i) => {
  for (let k = 0; ; k++) {
    const s = start(i + 1, k);
    if (!s.tubes.some(whole) && solve(s)) return k;
  }
});
writeFileSync(
  fileURLToPath(
    new URL("../client/src/sendiri/games/warna/levels.ts", import.meta.url),
  ),
  `// Kocokan ke berapa yang dipakai tiap level. Dibuat oleh tools/level-sortir.ts; mengubahnya mengubah level yang sedang dimainkan orang.\nexport const TRY: number[] = ${JSON.stringify(out)};\n`,
);
console.log(levels, "level, kocokan terjauh", Math.max(...out));
