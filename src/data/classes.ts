import type { StudyClass } from "../types";

export const CLASSES: StudyClass[] = [
  {
    id: "arcanist",
    name: "Number Helper",
    subject: "math",
    motto: "Count, then build.",
    description: "You are good at numbers and shapes.",
    bonus: { logic: 6, insight: 2, memory: 1, eloquence: 1 },
  },
  {
    id: "alchemist",
    name: "Science Helper",
    subject: "science",
    motto: "Try it and see.",
    description: "You like tests, plants, and how things move.",
    bonus: { logic: 2, insight: 6, memory: 2, eloquence: 0 },
  },
  {
    id: "chronicler",
    name: "Story Keeper",
    subject: "history",
    motto: "Old stories still matter.",
    description: "You remember people, places, and what happened next.",
    bonus: { logic: 1, insight: 2, memory: 6, eloquence: 1 },
  },
  {
    id: "bard",
    name: "Word Friend",
    subject: "language",
    motto: "Clear words help.",
    description: "You like letters, rhymes, and stories.",
    bonus: { logic: 0, insight: 2, memory: 2, eloquence: 6 },
  },
  {
    id: "merchant",
    name: "Shop Helper",
    subject: "economics",
    motto: "Trade and share.",
    description: "You like coins, trades, and fair shares.",
    bonus: { logic: 3, insight: 2, memory: 1, eloquence: 4 },
  },
  {
    id: "artificer",
    name: "Robot Friend",
    subject: "computing",
    motto: "Steps in order.",
    description: "You like buttons, robots, and fixing mistakes.",
    bonus: { logic: 5, insight: 4, memory: 1, eloquence: 0 },
  },
  {
    id: "illuminator",
    name: "Art Friend",
    subject: "art",
    motto: "Color and shape.",
    description: "You like pictures, colors, and making things.",
    bonus: { logic: 1, insight: 4, memory: 1, eloquence: 4 },
  },
  {
    id: "hearthwarden",
    name: "Helper",
    subject: "heart",
    motto: "Help and try again.",
    description: "You like team jobs, sharing, and another try.",
    bonus: { logic: 1, insight: 3, memory: 2, eloquence: 4 },
  },
];

export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((study) => [study.id, study])) as Record<
  StudyClass["id"],
  StudyClass
>;
