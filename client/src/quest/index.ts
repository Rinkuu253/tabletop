import { CATUR } from "./catur";
import { DASAR } from "./dasar";
import { JAGAT } from "./jagat";
import { MAHJONG } from "./mahjong";
import { MOD } from "./mod";
import { MONOPOLY } from "./monopoly";
import { PETA } from "./peta";
import { TRUF } from "./truf";
import { UNO } from "./uno";
import type { Chapter, Quest } from "./run";

export const CHAPTERS: Chapter[] = [
  DASAR,
  MOD,
  JAGAT,
  PETA,
  MAHJONG,
  UNO,
  TRUF,
  CATUR,
  MONOPOLY,
];
export const QUESTS: (Quest & { key: string; chapter: Chapter })[] =
  CHAPTERS.flatMap((chapter) =>
    chapter.quests.map((q) => ({
      ...q,
      key: `${chapter.id}-${q.id}`,
      chapter,
    })),
  );
export const questOfKey = (key: string) => QUESTS.find((q) => q.key === key);
