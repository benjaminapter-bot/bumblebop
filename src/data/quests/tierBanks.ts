import type { Question, TierId } from "../../types";
import { TIER_ROWS_FINAL } from "./tierRowsFinal";
import { TIER_ROWS_LAST } from "./tierRowsLast";
import { TIER_ROWS_MORE } from "./tierRowsMore";
import { TIER_ROWS_REST } from "./tierRowsRest";
import { TIER_ROWS } from "./tierRows";

const ROWS = [...TIER_ROWS, ...TIER_ROWS_MORE, ...TIER_ROWS_REST, ...TIER_ROWS_FINAL, ...TIER_ROWS_LAST];

export const TIER_BANKS: Record<string, Partial<Record<TierId, Question[]>>> = {};

const counts: Record<string, number> = {};
for (const [tier, quest, prompt, choices, answer, hint, explanation] of ROWS) {
  const key = `${quest}:${tier}`;
  counts[key] = (counts[key] ?? 0) + 1;
  const question: Question = {
    id: `${quest}-${tier}-q${counts[key]}`,
    type: "mc",
    prompt,
    choices,
    answer,
    hint,
    explanation,
  };
  const bucket = TIER_BANKS[quest] ?? (TIER_BANKS[quest] = {});
  const list = bucket[tier] ?? (bucket[tier] = []);
  list.push(question);
}
