import { questionsFor } from "../data/quests/access";
import { SPAWN } from "../world/map";
import { REALMS, SUBJECTS } from "../types";
import type {
  Character,
  ClassId,
  MasteryRank,
  MasteryRecord,
  Perks,
  Quest,
  Question,
  QuizSession,
  Reward,
  Stats,
  SubjectId,
  Talent,
  TierId,
} from "../types";

export const BASE_HIT = 26;
export const BASE_WRONG = 32;
export const BASE_HP = 100;

export function xpToNext(level: number): number {
  return 100 + (level - 1) * 35;
}

export function blankMastery(): Record<SubjectId, MasteryRecord> {
  const out = {} as Record<SubjectId, MasteryRecord>;
  for (const subject of SUBJECTS) {
    out[subject] = { correct: 0, attempted: 0, bossDefeated: false };
  }
  return out;
}

export function makeCharacter(input: {
  name: string;
  classId: ClassId;
  appearance: Character["appearance"];
  realmId?: TierId;
}): Character {
  return {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    appearance: input.appearance,
    classId: input.classId,
    level: 1,
    xp: 0,
    gold: 0,
    goldEarned: 0,
    talents: {},
    inventory: [],
    equipment: {},
    titles: [],
    completedQuestIds: [],
    readyQuestIds: [],
    activeQuestIds: [],
    mastery: blankMastery(),
    achievements: [],
    perfectQuizzes: 0,
    bossesDefeated: [],
    questRecords: {},
    seenIntro: false,
    soundOn: true,
    createdAt: Date.now(),
    realmId: input.realmId ?? "apprentice",
    x: SPAWN.x,
    y: SPAWN.y,
    calm: 72,
    hearts: 4,
    tries: 0,
    journal: [],
    storyFlags: [],
    facing: "down",
  };
}

export function getStats(level: number, bonus: Stats): Stats {
  const keys = ["logic", "insight", "memory", "eloquence"] as const;
  const primary = keys.reduce((best, key) => (bonus[key] > bonus[best] ? key : best));
  const secondary = keys
    .filter((key) => key !== primary)
    .reduce((best, key) => (bonus[key] > bonus[best] ? key : best));
  const steps = Math.floor(Math.max(0, level - 1) / 2);
  const half = Math.floor(steps / 2);
  const stats: Stats = {
    logic: 8 + bonus.logic,
    insight: 8 + bonus.insight,
    memory: 8 + bonus.memory,
    eloquence: 8 + bonus.eloquence,
  };
  stats[primary] += steps;
  stats[secondary] += half;
  return stats;
}

export function statMods(stats: Stats): {
  bossDamage: number;
  xp: number;
  gold: number;
  bossHp: number;
} {
  return {
    bossDamage: Math.max(0, stats.logic - 10),
    xp: Math.max(0, stats.insight - 10) / 100,
    gold: Math.max(0, (stats.memory - 10) * 2) / 100,
    bossHp: Math.max(0, (stats.eloquence - 10) * 2),
  };
}

export function statBlurb(stats: Stats): Record<keyof Stats, string> {
  const mods = statMods(stats);
  return {
    logic: `Boss strikes deal +${mods.bossDamage} damage.`,
    insight: `Experience rewards +${Math.round(mods.xp * 100)}%.`,
    memory: `Gold rewards +${Math.round(mods.gold * 100)}%.`,
    eloquence: `Boss fights begin with +${mods.bossHp} health.`,
  };
}

export function spentPoints(char: Character): number {
  return Object.values(char.talents).reduce((sum, rank) => sum + rank, 0);
}

export function unspentPoints(char: Character): number {
  return Math.max(0, char.level - 1 - spentPoints(char));
}

export function respecCost(level: number): number {
  return 15 + level * 10;
}

export function pointsInTree(char: Character, talents: Talent[], tree: SubjectId): number {
  return talents.reduce((sum, talent) => {
    if (talent.tree !== tree) return sum;
    return sum + (char.talents[talent.id] ?? 0);
  }, 0);
}

export function effectiveRank(points: number, tree: SubjectId, classSubject: SubjectId): number {
  if (points <= 0) return 0;
  return points + (tree === classSubject ? 1 : 0);
}

export function emptyPerks(): Perks {
  return {
    xp: 0,
    gold: 0,
    eliminate: 0,
    hints: 0,
    retries: 0,
    mercy: 0,
    bossHp: 0,
    bossDamage: 0,
    bossDefense: 0,
    perfectXp: 0,
    mastery: 0,
    calm: 0,
  };
}

export function getPerks(
  char: Character,
  subject: SubjectId,
  talents: Talent[],
  classSubject: SubjectId,
): Perks {
  const perks = emptyPerks();
  for (const talent of talents) {
    const rank = effectiveRank(char.talents[talent.id] ?? 0, talent.tree, classSubject);
    if (rank <= 0) continue;
    for (const effect of talent.effects) {
      if (effect.subject && effect.subject !== subject) continue;
      const value = effect.perRank * rank;
      switch (effect.kind) {
        case "xp":
          perks.xp += value;
          break;
        case "gold":
          perks.gold += value;
          break;
        case "eliminate":
          perks.eliminate += value;
          break;
        case "hint":
          perks.hints += value;
          break;
        case "retry":
          perks.retries += value;
          break;
        case "mercy":
          perks.mercy += value;
          break;
        case "bossHp":
          perks.bossHp += value;
          break;
        case "bossDamage":
          perks.bossDamage += value;
          break;
        case "bossDefense":
          perks.bossDefense += value;
          break;
        case "perfectXp":
          perks.perfectXp += value;
          break;
        case "mastery":
          perks.mastery += value;
          break;
        case "calm":
          perks.calm += value;
          break;
        default:
          break;
      }
    }
  }
  perks.eliminate = Math.round(perks.eliminate);
  perks.hints = Math.round(perks.hints);
  perks.retries = Math.round(perks.retries);
  perks.mercy = Math.round(perks.mercy);
  perks.bossHp = Math.round(perks.bossHp);
  perks.bossDamage = Math.round(perks.bossDamage);
  perks.bossDefense = Math.round(perks.bossDefense);
  perks.mastery = Math.round(perks.mastery);
  perks.calm = Math.round(perks.calm);
  return perks;
}

export function tierOf(session?: { tier?: TierId } | null, fallback: TierId = "adept"): TierId {
  return session?.tier ?? fallback;
}

export function rewardMultiplier(tier: TierId): number {
  return REALMS.find((realm) => realm.id === tier)?.reward ?? 1;
}

export function combatNumbers(stats: Stats, perks: Perks, questionCount: number, elite: boolean) {
  const mods = statMods(stats);
  const hitDamage = BASE_HIT + mods.bossDamage + perks.bossDamage;
  const wrongDamage = Math.max(10, BASE_WRONG - perks.bossDefense);
  const playerMaxHp = BASE_HP + mods.bossHp + perks.bossHp;
  const bossMaxHp = elite ? BASE_HIT * Math.max(1, questionCount - 1) : 0;
  return { hitDamage, wrongDamage, playerMaxHp, bossMaxHp };
}

export function createSession(stats: Stats, perks: Perks, quest: Quest, tier: TierId = "adept"): QuizSession {
  const questions = questionsFor(quest, tier);
  const combat = combatNumbers(stats, perks, questions.length, !!quest.elite);
  return {
    questId: quest.id,
    tier,
    phase: "lesson",
    questionIndex: 0,
    correctCount: 0,
    attemptedCount: 0,
    eliminated: {},
    hintsRevealed: [],
    eliminateLeft: perks.eliminate,
    hintsLeft: perks.hints,
    retriesLeft: tier === "apprentice" ? Math.max(1, perks.retries) : perks.retries,
    mercyLeft: perks.mercy,
    hitDamage: combat.hitDamage,
    wrongDamage: combat.wrongDamage,
    playerHp: combat.playerMaxHp,
    playerMaxHp: combat.playerMaxHp,
    bossHp: combat.bossMaxHp,
    bossMaxHp: combat.bossMaxHp,
    log: quest.elite ? [`${quest.boss?.name ?? "The foe"} blocks the path.`] : [],
  };
}

export function normalizeAnswer(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.…]+$/g, "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/,/g, "")
    .replace(/\s+/g, " ");
}

export function matchesShort(input: string, accepted: string[]): boolean {
  const normalized = normalizeAnswer(input);
  if (!normalized) return false;
  return accepted.some((answer) => {
    const candidate = normalizeAnswer(answer);
    if (candidate === normalized) return true;
    const left = Number(normalized);
    const right = Number(candidate);
    return Number.isFinite(left) && Number.isFinite(right) && left === right;
  });
}

export function neededToPass(quest: Quest, tier: TierId = "adept"): number {
  if (tier === "apprentice") return 1;
  return Math.ceil(questionsFor(quest, tier).length / 2);
}

export function strikesNeeded(session: QuizSession): number {
  if (session.hitDamage <= 0) return 0;
  return Math.ceil(session.bossHp / session.hitDamage);
}

export function sessionQuestions(quest: Quest, session: { tier?: TierId }): Question[] {
  return questionsFor(quest, session.tier ?? "adept");
}

function currentQuestion(session: QuizSession, quest: Quest): Question | undefined {
  return sessionQuestions(quest, session)[session.questionIndex];
}

export function eliminateOne(
  session: QuizSession,
  quest: Quest,
): { session: QuizSession; error?: string } {
  if (session.phase !== "quiz" && session.phase !== "retry") {
    return { session, error: "You can only dismiss an answer during a question." };
  }
  if (session.eliminateLeft <= 0) return { session, error: "No dismissals left this quiz." };
  const question = currentQuestion(session, quest);
  if (!question || question.type !== "mc") {
    return { session, error: "This riddle has no listed choices to dismiss." };
  }
  const removed = new Set(session.eliminated[question.id] ?? []);
  const wrongs = question.choices
    .map((_, index) => index)
    .filter((index) => index !== question.answer && !removed.has(index));
  if (wrongs.length === 0) return { session, error: "No false answers remain." };
  const pick = wrongs[Math.floor(Math.random() * wrongs.length)];
  return {
    session: {
      ...session,
      eliminateLeft: session.eliminateLeft - 1,
      eliminated: { ...session.eliminated, [question.id]: [...removed, pick] },
      log: [...session.log, "A false answer fades from the page."].slice(-8),
    },
  };
}

export function revealHint(
  session: QuizSession,
  quest: Quest,
): { session: QuizSession; error?: string } {
  if (session.phase !== "quiz" && session.phase !== "retry") {
    return { session, error: "Hints open while a question is waiting." };
  }
  const question = currentQuestion(session, quest);
  if (!question) return { session, error: "No question is open." };
  if (session.hintsRevealed.includes(question.id)) {
    return { session, error: "That hint is already unfurled." };
  }
  if (session.hintsLeft <= 0) return { session, error: "No hint scrolls left this quiz." };
  return {
    session: {
      ...session,
      hintsLeft: session.hintsLeft - 1,
      hintsRevealed: [...session.hintsRevealed, question.id],
    },
  };
}

export function beginQuestions(session: QuizSession): QuizSession {
  if (session.phase !== "lesson") return session;
  return { ...session, phase: "quiz" };
}

export interface ResolvedAnswer {
  session: QuizSession;
  error?: string;
  mastery?: { correct: number; attempted: number };
}

export function resolveAnswer(
  session: QuizSession,
  quest: Quest,
  input: { choice?: number; text?: string },
): ResolvedAnswer {
  if (session.phase !== "quiz" && session.phase !== "retry") {
    return { session, error: "Nothing is waiting for an answer." };
  }
  const question = currentQuestion(session, quest);
  if (!question) return { session, error: "That question is missing." };

  let correct = false;
  if (question.type === "mc") {
    if (input.choice === undefined) return { session, error: "Choose an answer." };
    if ((session.eliminated[question.id] ?? []).includes(input.choice)) {
      return { session, error: "That choice was dismissed." };
    }
    correct = input.choice === question.answer;
  } else if (!input.text || !input.text.trim()) {
    return { session, error: "Write an answer first." };
  } else {
    correct = matchesShort(input.text, question.answers);
  }

  const young = session.tier === "apprentice";
  if (!correct && session.retriesLeft > 0) {
    return {
      session: {
        ...session,
        phase: "retry",
        retriesLeft: session.retriesLeft - 1,
        log: [...session.log, young ? "Nice try! Have another look." : "Second chance steadies you. Try once more — this miss is not final."].slice(-8),
      },
    };
  }

  const elite = !!quest.elite;
  let playerHp = session.playerHp;
  let bossHp = session.bossHp;
  let mercyLeft = session.mercyLeft;
  let mercy = false;
  const log = [...session.log];
  const floatNote = elite ? quest.boss?.name ?? "the foe" : "";

  if (correct) {
    log.push(young ? "Yes! That is right." : elite ? `A true answer strikes ${floatNote} for ${session.hitDamage}.` : "That answer holds.");
    if (elite && !young) bossHp = Math.max(0, bossHp - session.hitDamage);
    if (elite && young) bossHp = Math.max(0, bossHp - session.hitDamage);
  } else if (young) {
    log.push("Nice try! That one does not take anything away.");
  } else if (elite && mercyLeft > 0) {
    mercyLeft -= 1;
    mercy = true;
    log.push("Shield of Margin catches the mistake. You take no damage.");
  } else if (elite) {
    playerHp = Math.max(0, playerHp - session.wrongDamage);
    log.push(`The reply misses. You take ${session.wrongDamage} damage.`);
  } else {
    log.push("That answer does not hold.");
  }

  const correctCount = session.correctCount + (correct ? 1 : 0);
  const attemptedCount = session.attemptedCount + 1;
  const list = sessionQuestions(quest, session);
  const last = session.questionIndex + 1 >= list.length;
  let phase: QuizSession["phase"] = "feedback";
  let outcome: QuizSession["outcome"];
  let defeatReason: string | undefined;

  if (!young && elite && playerHp <= 0) {
    phase = "done";
    outcome = "defeat";
    defeatReason = "Your health reached zero.";
  } else if (elite && bossHp <= 0) {
    phase = "done";
    outcome = "victory";
    log.push(young ? "The silly friend sits down. Go tell the person who asked you!" : `${floatNote} yields.`);
  } else if (last) {
    phase = "done";
    if (young) {
      outcome = correctCount >= neededToPass(quest, "apprentice") ? "victory" : "victory";
      if (correctCount < 1) {
        outcome = "defeat";
        defeatReason = "Nice try. Let's look again together.";
      } else {
        log.push("You are ready to turn this in. Look for the golden ?.");
      }
    } else if (elite) {
      outcome = "defeat";
      defeatReason = "The foe still stands. Not enough answers landed.";
    } else if (correctCount < neededToPass(quest, session.tier ?? "adept")) {
      outcome = "defeat";
      defeatReason = `You needed ${neededToPass(quest, session.tier ?? "adept")} of ${list.length} to pass this trial.`;
    } else {
      outcome = "victory";
    }
  }

  const title = correct ? (young ? "Yes!" : "Correct") : mercy ? "Caught by mercy" : young ? "Nice try" : "Not quite";
  return {
    session: {
      ...session,
      phase,
      correctCount,
      attemptedCount,
      playerHp,
      bossHp,
      mercyLeft,
      log: log.slice(-8),
      feedback: { correct, title, explanation: question.explanation, mercy },
      outcome,
      defeatReason,
    },
    mastery: { correct: correct ? 1 : 0, attempted: 1 },
  };
}

export function continueQuiz(session: QuizSession): QuizSession {
  if (session.phase !== "feedback") return session;
  return {
    ...session,
    phase: "quiz",
    questionIndex: session.questionIndex + 1,
    feedback: undefined,
  };
}

export function addXp(level: number, xp: number, amount: number): {
  level: number;
  xp: number;
  gained: number;
} {
  let nextLevel = level;
  let nextXp = xp + Math.max(0, amount);
  let gained = 0;
  let guard = 0;
  while (nextXp >= xpToNext(nextLevel) && guard < 80) {
    nextXp -= xpToNext(nextLevel);
    nextLevel += 1;
    gained += 1;
    guard += 1;
  }
  return { level: nextLevel, xp: nextXp, gained };
}

export function computeReward(
  alreadyDone: boolean,
  quest: Quest,
  session: QuizSession,
  perks: Perks,
  stats: Stats,
): Reward {
  const accuracy = session.attemptedCount === 0 ? 1 : session.correctCount / session.attemptedCount;
  const mods = statMods(stats);
  let xp = quest.xp;
  let gold = quest.gold;
  if (quest.elite) {
    const hpRatio = session.playerMaxHp ? session.playerHp / session.playerMaxHp : 1;
    xp = Math.round(quest.xp * (0.9 + 0.1 * hpRatio));
    gold = Math.round(quest.gold * (0.9 + 0.1 * hpRatio));
  } else {
    xp = Math.round(quest.xp * (0.55 + 0.45 * accuracy));
    gold = Math.round(quest.gold * (0.6 + 0.4 * accuracy));
  }
  xp = Math.round(xp * (1 + perks.xp + mods.xp));
  const total = sessionQuestions(quest, session).length;
  const mult = rewardMultiplier(session.tier ?? "adept");
  const perfect = session.attemptedCount > 0 && session.correctCount === total && accuracy === 1;
  if (perfect) xp = Math.round(xp * (1 + perks.perfectXp));
  xp = Math.round(xp * mult);
  gold = Math.round(gold * (1 + perks.gold + mods.gold) * mult);
  if (alreadyDone) {
    xp = Math.max(1, Math.round(xp * 0.4));
    gold = Math.max(1, Math.round(gold * 0.4));
  }
  return {
    xp,
    gold,
    first: !alreadyDone,
    perfect,
    lootId: alreadyDone ? undefined : quest.loot,
    title: alreadyDone ? undefined : quest.titleReward,
  };
}

export function masteryRank(record: MasteryRecord): MasteryRank {
  if (record.attempted < 5) return "Untried";
  const accuracy = record.correct / record.attempted;
  if (record.bossDefeated && record.attempted >= 20 && accuracy >= 0.85) return "Mastered";
  if (record.attempted >= 12 && accuracy >= 0.7) return "Proficient";
  if (accuracy >= 0.5) return "Familiar";
  return "Untried";
}

export function masteryAccuracy(record: MasteryRecord): number {
  if (record.attempted <= 0) return 0;
  return record.correct / record.attempted;
}

export function canLearnTalent(
  char: Character,
  talent: Talent,
  talents: Talent[],
): { ok: boolean; reason?: string } {
  const owned = char.talents[talent.id] ?? 0;
  if (owned >= talent.maxRank) return { ok: false, reason: "You already learned all of this." };
  const spent = pointsInTree(char, talents, talent.tree);
  if (spent < talent.requires) {
    return { ok: false, reason: `Learn ${talent.requires} powers in this tree first.` };
  }
  if (unspentPoints(char) <= 0) return { ok: false, reason: "No stars left. Level up to get more." };
  return { ok: true };
}

export function learnTalent(char: Character, talent: Talent, talents: Talent[]): { char: Character; error?: string } {
  const check = canLearnTalent(char, talent, talents);
  if (!check.ok) return { char, error: check.reason };
  return {
    char: {
      ...char,
      talents: { ...char.talents, [talent.id]: (char.talents[talent.id] ?? 0) + 1 },
    },
  };
}

export function addMastery(
  char: Character,
  subject: SubjectId,
  delta?: { correct: number; attempted: number },
): Character {
  if (!delta) return char;
  const record = char.mastery[subject];
  return {
    ...char,
    mastery: {
      ...char.mastery,
      [subject]: {
        ...record,
        correct: record.correct + delta.correct,
        attempted: record.attempted + delta.attempted,
      },
    },
  };
}

export function applyVictory(
  char: Character,
  quest: Quest,
  subject: SubjectId,
  perks: Perks,
  stats: Stats,
  evaluate: (next: Character) => string[],
): Character {
  const session = char.quiz;
  if (!session || session.outcome !== "victory" || session.rewardApplied) return char;
  const reward = computeReward(char.completedQuestIds.includes(quest.id), quest, session, perks, stats);
  const leveled = addXp(char.level, char.xp, reward.xp);
  const next: Character = {
    ...char,
    level: leveled.level,
    xp: leveled.xp,
    gold: char.gold + reward.gold + leveled.gained * 8,
    goldEarned: char.goldEarned + reward.gold + leveled.gained * 8,
    completedQuestIds: char.completedQuestIds,
    activeQuestIds: char.activeQuestIds,
    readyQuestIds: (char.readyQuestIds ?? []).filter((id) => id !== quest.id),
    inventory: char.inventory,
    titles: char.titles,
    bossesDefeated: char.bossesDefeated,
    perfectQuizzes: char.perfectQuizzes + (reward.perfect ? 1 : 0),
  };
  if (reward.first) {
    next.completedQuestIds = [...char.completedQuestIds, quest.id];
    next.activeQuestIds = char.activeQuestIds.filter((id) => id !== quest.id);
    if (reward.lootId && !char.inventory.includes(reward.lootId)) {
      next.inventory = [...char.inventory, reward.lootId];
    }
    if (reward.title && !char.titles.includes(reward.title)) {
      next.titles = [...char.titles, reward.title];
      if (!next.activeTitle) next.activeTitle = reward.title;
    }
  }
  const mastery = { ...next.mastery[subject] };
  if (quest.elite) {
    mastery.bossDefeated = true;
    if (!next.bossesDefeated.includes(quest.id)) next.bossesDefeated = [...next.bossesDefeated, quest.id];
  }
  const accuracy = session.attemptedCount ? session.correctCount / session.attemptedCount : 0;
  if (accuracy >= 0.7 && perks.mastery > 0) mastery.correct += perks.mastery;
  next.mastery = { ...next.mastery, [subject]: mastery };
  const previous = char.questRecords[quest.id];
  next.questRecords = {
    ...char.questRecords,
    [quest.id]: {
      completions: (previous?.completions ?? 0) + 1,
      bestCorrect: Math.max(previous?.bestCorrect ?? 0, session.correctCount),
      bestTotal: sessionQuestions(quest, session).length,
    },
  };
  next.achievements = evaluate(next);
  next.quiz = {
    ...session,
    rewardApplied: true,
    reward,
    levelUp: leveled.gained > 0 ? { from: char.level, to: leveled.level, points: leveled.gained } : undefined,
  };
  return next;
}

export function completeAtNpc(char: Character, quest: Quest): { char: Character; coins: number } {
  const ready = char.readyQuestIds ?? [];
  if (!ready.includes(quest.id) || char.completedQuestIds.includes(quest.id)) return { char, coins: 0 };
  const leveled = addXp(char.level, char.xp, quest.xp);
  return {
    coins: quest.elite ? 16 : 10,
    char: {
      ...char,
      level: leveled.level,
      xp: leveled.xp,
      completedQuestIds: [...char.completedQuestIds, quest.id],
      readyQuestIds: ready.filter((id) => id !== quest.id),
      activeQuestIds: char.activeQuestIds.filter((id) => id !== quest.id),
    },
  };
}

export function markReady(char: Character, questId: string): Character {
  if (char.completedQuestIds.includes(questId)) return char;
  const ready = new Set(char.readyQuestIds ?? []);
  ready.add(questId);
  return {
    ...char,
    readyQuestIds: [...ready],
    activeQuestIds: char.activeQuestIds.filter((id) => id !== questId),
  };
}

export function questStatus(
  char: Character,
  quest: Quest,
): "locked" | "available" | "active" | "ready" | "complete" {
  if (char.completedQuestIds.includes(quest.id)) return "complete";
  if ((char.readyQuestIds ?? []).includes(quest.id)) return "ready";
  if (char.activeQuestIds.includes(quest.id) || char.quiz?.questId === quest.id) return "active";
  if (quest.requires && !char.completedQuestIds.includes(quest.requires)) return "locked";
  return "available";
}

export function validName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) return "Use at least 2 characters.";
  if (trimmed.length > 18) return "Use 18 characters or fewer.";
  if (!/^[\p{L}][\p{L}'’ -]{0,17}$/u.test(trimmed)) {
    return "Use letters, spaces, hyphens, or apostrophes.";
  }
  return null;
}
