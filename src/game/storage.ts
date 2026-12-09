import { CLASS_BY_ID, ITEM_BY_ID, QUEST_BY_ID } from "../data";
import { AVATAR_STYLES } from "../data/appearance";
import type { Appearance, Character, ClassId, EquipSlot, QuizSession, SaveData, SubjectId } from "../types";
import { SPAWN } from "../world/map";
import { SUBJECTS, TIERS } from "../types";
import type { TierId } from "../types";
import { blankMastery } from "./logic";

export const SAVE_KEY = "scholars-realm-save-v2";
const OLD_KEY = "scholars-realm-save-v1";

export function emptySave(): SaveData {
  return { version: 2, characters: [], activeId: null, account: null };
}

function isHex(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

function cleanAppearance(value: unknown): Appearance {
  const raw = (value ?? {}) as Partial<Appearance>;
  const styles = new Set(AVATAR_STYLES.map((style) => style.id));
  const wornRaw = (raw.worn ?? {}) as Record<string, unknown>;
  const worn: Appearance["worn"] = {};
  for (const slot of ["hat", "top", "bottom", "shoes", "cape", "glasses"] as const) {
    if (typeof wornRaw[slot] === "string") worn[slot] = wornRaw[slot];
  }
  return {
    style: styles.has(raw.style as Appearance["style"]) ? (raw.style as Appearance["style"]) : "scholar",
    body: raw.body === "boy" ? "boy" : raw.body === "girl" ? "girl" : "boy",
    skin: isHex(raw.skin) ? raw.skin : "#f0c9a0",
    worn,
    hair: isHex(raw.hair) ? raw.hair : "#a15c2e",
    robe: isHex(raw.robe) ? raw.robe : "#1e3a5f",
    accent: isHex(raw.accent) ? raw.accent : "#e3c27a",
  };
}

function cleanQuiz(value: unknown): QuizSession | undefined {
  if (!value || typeof value !== "object") return undefined;
  const quiz = value as QuizSession;
  if (!QUEST_BY_ID[quiz.questId]) return undefined;
  if (!["lesson", "quiz", "feedback", "retry", "done"].includes(quiz.phase)) return undefined;
  return quiz;
}

function cleanCharacter(value: unknown): Character | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<Character>;
  if (typeof raw.name !== "string" || !CLASS_BY_ID[raw.classId as ClassId]) return null;
  const mastery = blankMastery();
  const incoming = (raw.mastery ?? {}) as Partial<Record<SubjectId, Character["mastery"][SubjectId]>>;
  for (const subject of SUBJECTS) {
    const record = incoming[subject];
    if (!record) continue;
    mastery[subject] = {
      correct: Math.max(0, Number(record.correct) || 0),
      attempted: Math.max(0, Number(record.attempted) || 0),
      bossDefeated: Boolean(record.bossDefeated),
    };
  }
  const talents: Record<string, number> = {};
  const equipment: Character["equipment"] = {};
  const slots: EquipSlot[] = ["head", "robe", "hands", "trinket"];
  for (const slot of slots) {
    const id = raw.equipment?.[slot];
    if (id && ITEM_BY_ID[id]?.slot === slot) equipment[slot] = id;
  }
  return {
    id: typeof raw.id === "string" ? raw.id : crypto.randomUUID(),
    name: raw.name.slice(0, 18),
    appearance: cleanAppearance(raw.appearance),
    classId: raw.classId as ClassId,
    level: Math.max(1, Math.floor(Number(raw.level) || 1)),
    xp: Math.max(0, Math.floor(Number(raw.xp) || 0)),
    gold: Math.max(0, Math.floor(Number(raw.gold) || 0)),
    goldEarned: Math.max(0, Math.floor(Number(raw.goldEarned) || 0)),
    talents,
    inventory: (raw.inventory ?? []).filter((id) => Boolean(ITEM_BY_ID[id])),
    equipment,
    titles: (raw.titles ?? []).filter((title) => typeof title === "string"),
    activeTitle: typeof raw.activeTitle === "string" ? raw.activeTitle : undefined,
    completedQuestIds: (raw.completedQuestIds ?? []).filter((id) => Boolean(QUEST_BY_ID[id])),
    readyQuestIds: (raw.readyQuestIds ?? []).filter((id) => Boolean(QUEST_BY_ID[id]) && !(raw.completedQuestIds ?? []).includes(id)),
    activeQuestIds: (raw.activeQuestIds ?? []).filter((id) => Boolean(QUEST_BY_ID[id])),
    mastery,
    achievements: (raw.achievements ?? []).filter((id) => typeof id === "string"),
    perfectQuizzes: Math.max(0, Math.floor(Number(raw.perfectQuizzes) || 0)),
    bossesDefeated: (raw.bossesDefeated ?? []).filter((id) => Boolean(QUEST_BY_ID[id])),
    questRecords: raw.questRecords ?? {},
    seenIntro: Boolean(raw.seenIntro),
    soundOn: raw.soundOn !== false,
    quiz: cleanQuiz(raw.quiz),
    createdAt: Number(raw.createdAt) || Date.now(),
    realmId: TIERS.includes(raw.realmId as TierId) ? (raw.realmId as TierId) : "apprentice",
    x: Number.isFinite(Number(raw.x)) ? Number(raw.x) : SPAWN.x,
    y: Number.isFinite(Number(raw.y)) ? Number(raw.y) : SPAWN.y,
    calm: Math.max(0, Math.min(100, Number(raw.calm ?? 72) || 72)),
    hearts: Math.max(0, Math.min(4, Number(raw.hearts ?? 4) || 4)),
    tries: Math.max(0, Math.floor(Number(raw.tries) || 0)),
    journal: Array.isArray(raw.journal) ? raw.journal.filter((entry) => entry && typeof entry.note === "string").slice(0, 40) : [],
    storyFlags: Array.isArray(raw.storyFlags) ? raw.storyFlags.filter((flag) => typeof flag === "string" && !flag.startsWith("part:") && !flag.startsWith("c:")).slice(0, 160) : [],
    facing: raw.facing === "up" || raw.facing === "left" || raw.facing === "right" ? raw.facing : "down",
  };
}

export function sanitizeSave(value: unknown): SaveData {
  if (!value || typeof value !== "object") return emptySave();
  const raw = value as {
    version?: number;
    characters?: unknown[];
    slots?: unknown[];
    activeId?: string | null;
    activeSlot?: number | null;
    account?: SaveData["account"];
  };
  const fromList = (raw.characters ?? raw.slots ?? []).map((entry) => cleanCharacter(entry)).filter((entry): entry is Character => Boolean(entry));
  const activeId = fromList.some((entry) => entry.id === raw.activeId) ? raw.activeId ?? null : null;
  return {
    version: 2,
    characters: fromList,
    activeId,
    account: raw.account?.token && raw.account.username ? { token: raw.account.token, username: raw.account.username } : null,
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(OLD_KEY);
    if (!raw) return emptySave();
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return emptySave();
  }
}

export function writeSave(save: SaveData): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}
