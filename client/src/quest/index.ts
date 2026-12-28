import { DASAR } from "./dasar";
import { JAGAT } from "./jagat";
import { MOD } from "./mod";
import { PETA } from "./peta";
import type { Chapter, Quest } from "./run";

export const CHAPTERS: Chapter[] = [DASAR, MOD, JAGAT, PETA];
export const QUESTS: (Quest & { key: string; chapter: Chapter })[] =
  CHAPTERS.flatMap((chapter) =>
    chapter.quests.map((q) => ({
      ...q,
      key: `${chapter.id}-${q.id}`,
      chapter,
    })),
  );
export const questOfKey = (key: string) => QUESTS.find((q) => q.key === key);
