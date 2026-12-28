// Mencari kocokan Solitaire yang pasti bisa dimenangkan: npx tsx tools/kocokan-solitaire.ts [jumlah per mode]
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  deal,
  search,
  type Draw,
} from "../client/src/sendiri/games/solitaire/rules";

const each = Number(process.argv[2] ?? 500);
const find = (draw: Draw) => {
  const out: number[] = [];
  let seed = 0;
  while (out.length < each)
    if (search(deal(++seed, draw), 1500).path) out.push(seed);
  console.log(`buka ${draw}: ${each} dari ${seed} kocokan`);
  return out;
};
const [one, three] = [find(1), find(3)];
writeFileSync(
  fileURLToPath(
    new URL("../client/src/sendiri/games/solitaire/deals.ts", import.meta.url),
  ),
  `// Benih kocokan yang terbukti bisa dimenangkan. Dibuat oleh tools/kocokan-solitaire.ts, jangan disunting tangan.\nexport const SEEDS: Record<1 | 3, number[]> = {\n  1: ${JSON.stringify(one)},\n  3: ${JSON.stringify(three)},\n};\n`,
);
