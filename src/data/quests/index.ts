import type { Quest } from "../../types";
import { artQuests } from "./art";
import { heartQuests } from "./heart";
import { computingQuests } from "./computing";
import { economicsQuests } from "./economics";
import { historyQuests } from "./history";
import { languageQuests } from "./language";
import { mathQuests } from "./math";
import { scienceQuests } from "./science";

export const QUESTS: Quest[] = [
  ...mathQuests,
  ...languageQuests,
  ...artQuests,
  ...scienceQuests,
  ...historyQuests,
  ...economicsQuests,
  ...computingQuests,
  ...heartQuests,
];

export const QUEST_BY_ID: Record<string, Quest> = Object.fromEntries(QUESTS.map((quest) => [quest.id, quest]));

export function getQuest(id: string): Quest | undefined {
  return QUEST_BY_ID[id];
}
