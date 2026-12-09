import type { Quest, Question, TierId } from "../../types";
import { TIER_BANKS } from "./tierBanks";

export function questionsFor(quest: Quest, tier: TierId = "adept"): Question[] {
  if (tier === "adept") return quest.questions;
  return TIER_BANKS[quest.id]?.[tier] ?? [];
}
