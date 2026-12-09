import type { Achievement, Character, SubjectId } from "../types";
import { masteryRank } from "../game/logic";

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-steps", name: "First Steps", description: "Complete your first quest." },
  { id: "chain-walker", name: "Chain Walker", description: "Complete 5 quests." },
  { id: "level-5", name: "Apprentice", description: "Reach level 5." },
  { id: "level-10", name: "Journeyman", description: "Reach level 10." },
  { id: "level-20", name: "Loremaster", description: "Reach level 20." },
  { id: "boss-slayer", name: "Elite Scholar", description: "Defeat any zone boss." },
  { id: "realm-champion", name: "Realm Champion", description: "Defeat every zone boss." },
  { id: "talent-touched", name: "Talent Touched", description: "Spend a talent point." },
  { id: "multiclass", name: "Many Paths", description: "Spend points in two different talent trees." },
  { id: "gold-500", name: "Full Purse", description: "Earn 500 gold over your career." },
  { id: "collector", name: "Curious Collector", description: "Own 5 pieces of gear." },
  { id: "perfect-quiz", name: "Flawless Recitation", description: "Finish a quiz with every answer correct." },
  { id: "mastered", name: "Subject Master", description: "Reach Mastered in any subject." },
  { id: "polymath", name: "Polymath", description: "Reach Proficient or better in 3 subjects." },
  { id: "class-loyal", name: "Deep Calling", description: "Spend 10 points in your class's talent tree." },
  { id: "never-give-up", name: "Never Give Up", description: "Win a lesson after you had to try again." },
];

export function evaluateAchievements(
  char: Character,
  info: { trees: Record<string, SubjectId>; bossIds: string[]; classTree: SubjectId },
): string[] {
  const earned = new Set(char.achievements);
  const grant = (id: string, ok: boolean) => {
    if (ok) earned.add(id);
  };
  grant("first-steps", char.completedQuestIds.length >= 1);
  grant("chain-walker", char.completedQuestIds.length >= 5);
  grant("level-5", char.level >= 5);
  grant("level-10", char.level >= 10);
  grant("level-20", char.level >= 20);
  grant("boss-slayer", char.bossesDefeated.length >= 1);
  grant("realm-champion", info.bossIds.every((id) => char.bossesDefeated.includes(id)));
  const spent = Object.values(char.talents).reduce((sum, rank) => sum + rank, 0);
  grant("talent-touched", spent >= 1);
  const treesUsed = new Set<SubjectId>();
  let classSpent = 0;
  for (const [id, rank] of Object.entries(char.talents)) {
    if (rank <= 0) continue;
    const tree = info.trees[id];
    if (!tree) continue;
    treesUsed.add(tree);
    if (tree === info.classTree) classSpent += rank;
  }
  grant("multiclass", treesUsed.size >= 2);
  grant("gold-500", char.goldEarned >= 500);
  grant("collector", char.inventory.length >= 5);
  grant("perfect-quiz", char.perfectQuizzes >= 1);
  const ranks = Object.values(char.mastery).map((record) => masteryRank(record));
  grant("mastered", ranks.includes("Mastered"));
  grant("polymath", ranks.filter((rank) => rank === "Proficient" || rank === "Mastered").length >= 3);
  grant("class-loyal", classSpent >= 10);
  grant("never-give-up", (char.tries ?? 0) >= 1 && char.completedQuestIds.length >= 1);
  return [...earned];
}
