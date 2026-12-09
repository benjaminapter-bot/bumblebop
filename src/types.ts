export const SUBJECTS = [
  "math",
  "science",
  "history",
  "language",
  "economics",
  "computing",
  "art",
  "heart",
] as const;

export const TIERS = ["apprentice", "adept", "master", "legendary"] as const;
export type TierId = (typeof TIERS)[number];

/** Realms kept in code. Only the easy meadow is shown for now. */
export const SHIPPED_REALMS: TierId[] = ["apprentice"];

export const REALMS: { id: TierId; name: string; band: string; blurb: string; reward: number }[] = [
  { id: "apprentice", name: "Little Meadow", band: "Ages 5–7", blurb: "Counting, letters, colors, and kind friends. Short lessons and big buttons.", reward: 0.85 },
  { id: "adept", name: "Adept", band: "Middle school", blurb: "The realm's common road. Clear lessons and fair trials.", reward: 1 },
  { id: "master", name: "Master", band: "High school", blurb: "Harder reasoning. Victories pay more gold and experience.", reward: 1.45 },
  { id: "legendary", name: "Legendary", band: "College introduction", blurb: "First-year ideas. The fog here is thick, and the bounty is greatest.", reward: 1.8 },
];

export type SubjectId = (typeof SUBJECTS)[number];

export type ClassId =
  | "arcanist"
  | "alchemist"
  | "chronicler"
  | "bard"
  | "merchant"
  | "artificer"
  | "illuminator"
  | "hearthwarden";

export type EquipSlot = "head" | "robe" | "hands" | "trinket";

export type Rarity = "common" | "uncommon" | "rare" | "epic";

export type AvatarStyle = "windswept" | "braided" | "scholar" | "hooded" | "curly" | "tufted" | "long" | "ponytail" | "pigtails" | "bun" | "spiky";
export type BodyKind = "girl" | "boy";

export type ItemLook =
  | "none"
  | "circlet"
  | "goggles"
  | "laurel"
  | "ribbon"
  | "helm"
  | "hood"
  | "cloak"
  | "cuffs"
  | "gem"
  | "book";

export type MasteryRank = "Untried" | "Familiar" | "Proficient" | "Mastered";

export interface Appearance {
  style: AvatarStyle;
  body: BodyKind;
  skin: string;
  hair: string;
  robe: string;
  accent: string;
  worn?: Partial<Record<"hat" | "top" | "bottom" | "shoes" | "cape" | "glasses", string>>;
}

export interface Stats {
  logic: number;
  insight: number;
  memory: number;
  eloquence: number;
}

export type Question =
  | {
      id: string;
      type: "mc";
      prompt: string;
      choices: string[];
      answer: number;
      hint: string;
      explanation: string;
    }
  | {
      id: string;
      type: "short";
      prompt: string;
      answers: string[];
      hint: string;
      explanation: string;
    };

export interface BossDef {
  name: string;
  epithet: string;
  taunt: string;
}

export interface Quest {
  id: string;
  zoneId: string;
  title: string;
  giverId: string;
  summary: string;
  lesson: string[];
  questions: Question[];
  xp: number;
  gold: number;
  loot?: string;
  titleReward?: string;
  requires?: string;
  elite?: boolean;
  boss?: BossDef;
  recommendedLevel: number;
  difficulty: "easy" | "medium" | "hard" | "elite";
}

export interface Npc {
  id: string;
  name: string;
  role: string;
  greeting: string;
  doneLine: string;
  quests: string[];
  hue: string;
}

export interface Zone {
  id: string;
  name: string;
  subject: SubjectId;
  tagline: string;
  description: string;
  recommendedLevel: number;
  map: { x: number; y: number };
  npcs: Npc[];
}

export interface Item {
  id: string;
  name: string;
  slot: EquipSlot;
  rarity: Rarity;
  subject: SubjectId;
  look: ItemLook;
  tint?: string;
  description: string;
}

export type TalentEffectKind =
  | "xp"
  | "gold"
  | "eliminate"
  | "hint"
  | "retry"
  | "mercy"
  | "bossHp"
  | "bossDamage"
  | "bossDefense"
  | "perfectXp"
  | "mastery"
  | "calm";

export interface TalentEffect {
  kind: TalentEffectKind;
  perRank: number;
  /** When set, the effect applies only while questing in this subject. */
  subject?: SubjectId;
}

export interface Talent {
  id: string;
  tree: SubjectId;
  name: string;
  flavor: string;
  tier: 1 | 2 | 3 | 4;
  col: 0 | 1 | 2;
  maxRank: number;
  requires: number;
  effects: TalentEffect[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
}

export interface MasteryRecord {
  correct: number;
  attempted: number;
  bossDefeated: boolean;
}

export interface QuizFeedback {
  correct: boolean;
  title: string;
  explanation: string;
  mercy?: boolean;
}

export interface QuizSession {
  questId: string;
  phase: "lesson" | "quiz" | "feedback" | "retry" | "done";
  questionIndex: number;
  correctCount: number;
  attemptedCount: number;
  eliminated: Record<string, number[]>;
  hintsRevealed: string[];
  eliminateLeft: number;
  hintsLeft: number;
  retriesLeft: number;
  mercyLeft: number;
  hitDamage: number;
  wrongDamage: number;
  playerHp: number;
  playerMaxHp: number;
  bossHp: number;
  bossMaxHp: number;
  log: string[];
  feedback?: QuizFeedback;
  outcome?: "victory" | "defeat";
  defeatReason?: string;
  rewardApplied?: boolean;
  reward?: Reward;
  levelUp?: LevelUpInfo;
  tier?: TierId;
}

export interface QuestRecord {
  completions: number;
  bestCorrect: number;
  bestTotal: number;
}

export interface Character {
  id: string;
  name: string;
  appearance: Appearance;
  classId: ClassId;
  level: number;
  xp: number;
  gold: number;
  goldEarned: number;
  talents: Record<string, number>;
  inventory: string[];
  equipment: Partial<Record<EquipSlot, string>>;
  titles: string[];
  activeTitle?: string;
  completedQuestIds: string[];
  /** Objectives finished. Coins and rewards wait for an in-person turn-in. */
  readyQuestIds: string[];
  activeQuestIds: string[];
  mastery: Record<SubjectId, MasteryRecord>;
  achievements: string[];
  perfectQuizzes: number;
  bossesDefeated: string[];
  questRecords: Record<string, QuestRecord>;
  seenIntro: boolean;
  soundOn: boolean;
  quiz?: QuizSession;
  createdAt: number;
  realmId: TierId;
  x: number;
  y: number;
  calm: number;
  hearts: number;
  tries: number;
  journal: { feeling: string; note: string; at: number }[];
  storyFlags: string[];
  facing: "up" | "down" | "left" | "right";
}

export interface SaveData {
  version: 2;
  characters: Character[];
  activeId: string | null;
  account: { token: string; username: string } | null;
}

export type Screen =
  | { name: "title" }
  | { name: "parents" }
  | { name: "create"; realm: TierId }
  | { name: "world" }
  | { name: "quest"; questId: string }
  | { name: "sheet" }
  | { name: "talents" }
  | { name: "log" }
  | { name: "achievements" }
  | { name: "inventory" };

export interface Reward {
  xp: number;
  gold: number;
  first: boolean;
  perfect: boolean;
  lootId?: string;
  title?: string;
}

export interface LevelUpInfo {
  from: number;
  to: number;
  points: number;
}

export interface Perks {
  xp: number;
  gold: number;
  eliminate: number;
  hints: number;
  retries: number;
  mercy: number;
  bossHp: number;
  bossDamage: number;
  bossDefense: number;
  perfectXp: number;
  mastery: number;
  calm: number;
}

export interface StudyClass {
  id: ClassId;
  name: string;
  subject: SubjectId;
  motto: string;
  description: string;
  bonus: Stats;
}
