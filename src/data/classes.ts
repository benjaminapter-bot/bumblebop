import type { StudyClass } from "../types";

export const CLASSES: StudyClass[] = [
  {
    id: "arcanist",
    name: "Arcanist of Numbers",
    subject: "math",
    motto: "Every pattern hides a spell.",
    description: "You read the world as quantities, shapes, and proofs. Logic is your sharpest tool.",
    bonus: { logic: 6, insight: 2, memory: 1, eloquence: 1 },
  },
  {
    id: "alchemist",
    name: "Alchemist",
    subject: "science",
    motto: "Test it, then trust it.",
    description: "You mix careful questions with curious hands. Insight leads you through the lab.",
    bonus: { logic: 2, insight: 6, memory: 2, eloquence: 0 },
  },
  {
    id: "chronicler",
    name: "Chronicler",
    subject: "history",
    motto: "The past is a trail, not a rumor.",
    description: "You keep the record straight. Memory holds names, places, and why they mattered.",
    bonus: { logic: 1, insight: 2, memory: 6, eloquence: 1 },
  },
  {
    id: "bard",
    name: "Bard",
    subject: "language",
    motto: "A clear sentence can open a gate.",
    description: "You shape words until they sing. Eloquence is how you teach, persuade, and remember.",
    bonus: { logic: 0, insight: 2, memory: 2, eloquence: 6 },
  },
  {
    id: "merchant",
    name: "Merchant",
    subject: "economics",
    motto: "Every choice spends something.",
    description: "You see trade, cost, and consequence. Logic and eloquence share the counter.",
    bonus: { logic: 3, insight: 2, memory: 1, eloquence: 4 },
  },
  {
    id: "artificer",
    name: "Artificer",
    subject: "computing",
    motto: "Instructions, in the right order, wake the forge.",
    description: "You build thinking machines out of clear steps. Logic and insight keep the gears true.",
    bonus: { logic: 5, insight: 4, memory: 1, eloquence: 0 },
  },
  {
    id: "illuminator",
    name: "Illuminator",
    subject: "art",
    motto: "Light, line, and color tell the truth slant.",
    description: "You study how pictures guide the eye. Insight and eloquence share a brush.",
    bonus: { logic: 1, insight: 4, memory: 1, eloquence: 4 },
  },
  {
    id: "hearthwarden",
    name: "Hearthwarden",
    subject: "heart",
    motto: "A steady breath can clear a storm.",
    description: "You study feelings, kindness, and choices. Insight and eloquence keep the grove calm.",
    bonus: { logic: 1, insight: 3, memory: 2, eloquence: 4 },
  },
];

export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((study) => [study.id, study])) as Record<
  StudyClass["id"],
  StudyClass
>;
