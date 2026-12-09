export const SKILLS = [
  { id: "counting", label: "Counting" },
  { id: "adding", label: "Adding and subtracting" },
  { id: "shapes", label: "Shapes" },
  { id: "colors", label: "Colors" },
  { id: "letters", label: "Letter sounds" },
  { id: "sight", label: "Sight words" },
  { id: "rhyme", label: "Rhyming" },
  { id: "pattern", label: "Patterns" },
  { id: "time", label: "Telling time" },
  { id: "nature", label: "Science and nature" },
] as const;

export type SkillId = (typeof SKILLS)[number]["id"];

export function skillForQuest(questId: string): SkillId | null {
  if (questId.startsWith("math-stones") || questId.startsWith("math-boss")) return "counting";
  if (questId.startsWith("math-fractions") || questId.startsWith("math-ratios") || questId.startsWith("math-algebra")) return "adding";
  if (questId.startsWith("math-geometry")) return "shapes";
  if (questId.startsWith("art-color") || questId.startsWith("art-elements")) return "colors";
  if (questId.startsWith("lang-parts")) return "letters";
  if (questId.startsWith("lang-sentences") || questId.startsWith("lang-reading")) return "sight";
  if (questId.startsWith("lang-poetry") || questId.startsWith("lang-figurative") || questId.startsWith("lang-boss")) return "rhyme";
  if (questId.startsWith("code-") || questId.startsWith("hist-classical") || questId.startsWith("hist-industry")) return "pattern";
  if (questId.startsWith("hist-medieval") || questId.startsWith("hist-boss")) return "time";
  if (questId.startsWith("sci-")) return "nature";
  return null;
}

export interface SkillAttempt { skill: SkillId; correct: boolean; firstTry: boolean; day: string }

export function summarizeSkills(attempts: SkillAttempt[], today: string) {
  const recentCut = shiftDay(today, -14);
  const priorCut = shiftDay(today, -28);
  const skills = SKILLS.map((skill) => {
    const rows = attempts.filter((row) => row.skill === skill.id);
    const tried = rows.length;
    const first = rows.filter((row) => row.firstTry && row.correct).length;
    const recent = rows.filter((row) => row.day >= recentCut);
    const prior = rows.filter((row) => row.day >= priorCut && row.day < recentCut);
    const recentRate = rate(recent);
    const priorRate = rate(prior);
    const trend = recent.length === 0 ? "Not enough recent answers to see a change."
      : prior.length === 0 ? "This is a new stretch of practice."
      : recentRate > priorRate + 0.05 ? "A little stronger than the two weeks before."
      : recentRate < priorRate - 0.05 ? "A little shakier than the two weeks before. That is ordinary."
      : "About the same as the two weeks before.";
    return { id: skill.id, label: skill.label, tried, firstTryPercent: tried ? Math.round((first / tried) * 100) : 0, trend };
  });
  const practice = [...skills].sort((a, b) => a.firstTryPercent - b.firstTryPercent || a.tried - b.tried).slice(0, 3)
    .map((skill) => skill.tried === 0 ? `${skill.label} has not been tried yet.` : `${skill.label} was right on the first try ${skill.firstTryPercent}% of the time.`);
  return { skills, practice };
}

function rate(rows: SkillAttempt[]): number {
  if (!rows.length) return 0;
  return rows.filter((row) => row.firstTry && row.correct).length / rows.length;
}

function shiftDay(day: string, delta: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function playMinutes(secondsByDay: { day: string; seconds: number }[], today: string) {
  const week = shiftDay(today, -6);
  const todaySeconds = secondsByDay.find((row) => row.day === today)?.seconds ?? 0;
  const weekSeconds = secondsByDay.filter((row) => row.day >= week && row.day <= today).reduce((sum, row) => sum + row.seconds, 0);
  return { todayMinutes: Math.round(todaySeconds / 60), weekMinutes: Math.round(weekSeconds / 60) };
}

export function capFamilyReward(coins: number, xp: number): { coins: number; xp: number } | null {
  const wholeCoins = Math.floor(coins);
  const wholeXp = Math.floor(xp);
  if (wholeCoins < 1 || wholeCoins > 15 || wholeXp < 1 || wholeXp > 40) return null;
  return { coins: wholeCoins, xp: wholeXp };
}

export const FAMILY_NOTES = ["Proud of you!", "I see you trying!", "That was kind!"] as const;

export const FAMILY_QUESTS = [
  { id: "count-apples", title: "Count 5 apples for Mom", prompt: "Count five apples out loud with your grown-up.", coins: 8, xp: 20 },
  { id: "red-flower", title: "Find the red flower", prompt: "Find something red and tell your grown-up its name.", coins: 8, xp: 20 },
  { id: "kind-sentence", title: "A kind sentence", prompt: "Say one kind sentence to someone in your family.", coins: 6, xp: 15 },
  { id: "shape-hunt", title: "Shape hunt", prompt: "Find a circle and a square in the room you are in.", coins: 8, xp: 20 },
  { id: "three-breaths", title: "Three slow breaths", prompt: "Take three slow breaths together.", coins: 6, xp: 15 },
] as const;

export function familyNote(id: string): string | null {
  return FAMILY_NOTES.find((note) => note === id) ?? null;
}
