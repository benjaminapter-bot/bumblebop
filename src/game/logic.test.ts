import type { Character, Quest, QuizSession, Talent } from "../types";
import { locomotionOf } from "../world/figure";
import { addToBag, chooseGoal, depositJar, emptyJar, takeFromBag } from "../sim/bag";
import { snackHearts } from "../data/itemUses";
import { eatOrRest } from "../sim/hearts";
import { groupPress, plateWait, retryCatch } from "../sim/plates";
import { bloomStage, buzzCount, freedHelpers, guideLines, HELPER_WISPS, wispFor } from "../sim/hive";
import { GATHER_QUESTS } from "../data/gathers";
import {
  completeAtNpc,
  addXp,
  applyVictory,
  combatNumbers,
  computeReward,
  createSession,
  effectiveRank,
  eliminateOne,
  getPerks,
  getStats,
  makeCharacter,
  markReady,
  masteryRank,
  matchesShort,
  neededToPass,
  resolveAnswer,
  xpToNext,
} from "./logic";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function equal<T>(actual: T, expected: T, message: string) {
  if (actual !== expected) throw new Error(`${message}: expected ${String(expected)} but got ${String(actual)}`);
}

const bonus = { logic: 6, insight: 2, memory: 1, eloquence: 1 };
const mc: Quest = {
  id: "sample",
  zoneId: "number-peaks",
  title: "Sample",
  giverId: "bramble",
  summary: "A test quest.",
  lesson: ["One.", "Two."],
  questions: [
    {
      id: "q1",
      type: "mc",
      prompt: "Pick B",
      choices: ["A", "B", "C", "D"],
      answer: 1,
      hint: "Second.",
      explanation: "B is correct.",
    },
    {
      id: "q2",
      type: "short",
      prompt: "Half of 10",
      answers: ["5"],
      hint: "Divide.",
      explanation: "5.",
    },
  ],
  xp: 100,
  gold: 20,
  recommendedLevel: 1,
  difficulty: "easy",
};

const eliminateTalent: Talent = {
  id: "math-eye",
  tree: "math",
  name: "Cancel",
  flavor: "Cut.",
  tier: 1,
  col: 1,
  maxRank: 2,
  requires: 0,
  effects: [{ kind: "eliminate", perRank: 1 }],
};

function scholar(): Character {
  return makeCharacter({
    name: "Mira",
    classId: "arcanist",
    appearance: { style: "scholar", body: "girl", skin: "#f0c9a0", hair: "#a15c2e", robe: "#1e3a5f", accent: "#e3c27a" },
  });
}

equal(xpToNext(1), 100, "level 1 xp");
equal(xpToNext(2), 135, "level 2 xp");
const leveled = addXp(1, 0, 235);
equal(leveled.level, 3, "two levels from 235 xp");
equal(leveled.gained, 2, "gained two levels");

const stats = getStats(1, bonus);
equal(stats.logic, 14, "arcanist logic");
assert(matchesShort(" 12 ", ["12"]), "trimmed number");
assert(matchesShort("7.0", ["7"]), "numeric equality");
assert(!matchesShort("nope", ["7"]), "wrong text");

equal(effectiveRank(1, "math", "math"), 2, "class affinity adds a rank");
equal(effectiveRank(1, "science", "math"), 1, "other trees do not");
equal(effectiveRank(0, "math", "math"), 0, "untrained talent");

const hero = scholar();
hero.talents = { "math-eye": 1 };
const perks = getPerks(hero, "math", [eliminateTalent], "math");
equal(perks.eliminate, 2, "one point in the class tree dismisses twice");

const session = createSession(stats, perks, mc);
equal(session.eliminateLeft, 2, "session copies perk charges");
const removed = eliminateOne({ ...session, phase: "quiz" }, mc);
assert(!removed.error, "eliminate works");
equal(removed.session.eliminateLeft, 1, "charge spent");
const gone = removed.session.eliminated.q1 ?? [];
equal(gone.length, 1, "one choice removed");
assert(!gone.includes(1), "the correct choice stays");

let cursor: QuizSession = { ...session, phase: "quiz", retriesLeft: 1 };
const retry = resolveAnswer(cursor, mc, { choice: 0 });
equal(retry.session.phase, "retry", "second chance opens");
assert(!retry.mastery, "a retry is not recorded yet");
const fixed = resolveAnswer(retry.session, mc, { choice: 1 });
equal(fixed.session.phase, "feedback", "correct answer after retry");
equal(fixed.mastery?.correct, 1, "recovered answer counts");

const boss: Quest = {
  ...mc,
  id: "boss",
  elite: true,
  boss: { name: "Wyrm", epithet: "Test", taunt: "Speak." },
  questions: Array.from({ length: 5 }, (_, index) => ({
    id: `b${index}`,
    type: "mc" as const,
    prompt: "B",
    choices: ["A", "B"],
    answer: 1,
    hint: "B",
    explanation: "B",
  })),
};
const fight = createSession(getStats(1, { logic: 0, insight: 0, memory: 0, eloquence: 0 }), { ...perks, eliminate: 0, hints: 0, retries: 0, mercy: 0, bossDamage: 0, bossHp: 0 }, boss);
const numbers = combatNumbers(getStats(1, { logic: 0, insight: 0, memory: 0, eloquence: 0 }), { ...perks, eliminate: 0, bossDamage: 0, bossHp: 0 }, 5, true);
equal(numbers.bossMaxHp, 26 * 4, "boss can survive one missed hit at base damage");
let state: QuizSession = { ...fight, phase: "quiz" };
let correctHits = 0;
for (let i = 0; i < 4; i += 1) {
  const step = resolveAnswer(state, boss, { choice: 1 });
  state = {
    ...step.session,
    phase: step.session.phase === "feedback" ? "quiz" : step.session.phase,
    questionIndex: step.session.phase === "done" ? step.session.questionIndex : step.session.questionIndex + 1,
  };
  if (step.session.feedback?.correct) correctHits += 1;
  if (step.session.outcome === "victory") break;
}
equal(state.outcome, "victory", "four base hits fell the boss");
assert(correctHits >= 4, "victory took four hits");

const normal = createSession(stats, perks, mc);
let quiz: QuizSession = { ...normal, phase: "quiz", retriesLeft: 0 };
quiz = resolveAnswer(quiz, mc, { choice: 1 }).session;
assert(quiz.phase === "feedback", "first answer waits for continue");
quiz = { ...quiz, phase: "quiz", questionIndex: 1, feedback: undefined };
const done = resolveAnswer(quiz, mc, { text: "5" });
equal(done.session.outcome, "victory", "half of the questions is enough to pass");
equal(neededToPass(mc), 1, "two questions need one correct");

const reward = computeReward(false, mc, done.session, { ...perks, xp: 0.1, gold: 0, perfectXp: 0 }, stats);
assert(reward.xp > mc.xp, "insight and perfect play increase xp");
assert(reward.first, "first clear");

const rewarded = applyVictory(
  { ...hero, quiz: done.session },
  mc,
  "math",
  perks,
  stats,
  () => ["first-steps"],
);
equal(rewarded.quiz?.rewardApplied, true, "reward applies once");
assert(rewarded.completedQuestIds.includes("sample"), "quest completes");
const twice = applyVictory(rewarded, mc, "math", perks, stats, () => ["first-steps"]);
equal(twice.gold, rewarded.gold, "a second apply does not pay again");

equal(masteryRank({ correct: 0, attempted: 0, bossDefeated: false }), "Untried", "empty mastery");
equal(masteryRank({ correct: 4, attempted: 6, bossDefeated: false }), "Familiar", "familiar bar");
equal(masteryRank({ correct: 18, attempted: 20, bossDefeated: true }), "Mastered", "mastered bar");

equal(locomotionOf({ moving: false, sprint: true, airborne: false, dodging: false }), "idle", "still is idle");
equal(locomotionOf({ moving: true, sprint: false, airborne: false, dodging: false }), "walk", "moving walks");
equal(locomotionOf({ moving: true, sprint: true, airborne: false, dodging: false }), "run", "sprint runs");
equal(locomotionOf({ moving: true, sprint: true, airborne: true, dodging: false }), "jump", "air beats run");
equal(locomotionOf({ moving: true, sprint: false, airborne: true, dodging: true }), "dodge", "roll beats jump");

const waiting = markReady(hero, "sample");
const turned = completeAtNpc(waiting, mc);
equal(turned.coins, 10, "turning in a lesson pays coins");
assert(turned.char.completedQuestIds.includes("sample"), "turn-in completes the lesson");
equal(completeAtNpc(turned.char, mc).coins, 0, "a second turn-in pays nothing");

const packed = addToBag([], "red-apple");
assert(packed.ok && packed.items.length === 1, "a pickup goes in the bag");
const given = takeFromBag(packed.items, "red-apple");
assert(given.ok && given.items.length === 0, "a gift leaves the bag");
const jar = chooseGoal(5);
assert(jar, "a jar goal is 5, 10, or 20");
const dropped = depositJar(3, jar!, 2);
equal(dropped.jar.saved, 2, "coins drop into the jar");
equal(dropped.coins, 1, "dropped coins leave the purse");
const full = depositJar(10, { goal: 5, saved: 4 }, 1);
assert(full.filled, "the jar fills at the goal");
equal(emptyJar(0, full.jar).coins, 5, "emptying the jar returns the coins");
equal(snackHearts("red-apple"), 1, "an apple is a snack");
equal(snackHearts("shell"), 0, "a shell is not food");
equal(eatOrRest(2, 1), 3, "food brings a heart back");
equal(eatOrRest(4, 1), 4, "hearts stop at four");
const solo = groupPress({ playerOn: true, friendsOn: 0, plates: 3 });
equal(solo.buddies, 2, "two buddies stand in when you play alone");
assert(solo.ready, "the plates sing once everyone is standing");
assert(!groupPress({ playerOn: false, friendsOn: 2, plates: 3 }).ready, "the quest waits for you too");
equal(buzzCount(["buzz:a", "buzz:a", "met-ivo"]), 1, "one quest returns one buzz-note");
equal(bloomStage(0), 0, "a quiet hive has sleepy flowers");
equal(bloomStage(7), 1, "seven notes open the first blooms");
equal(bloomStage(20), 4, "a full hive is in full bloom");
assert(guideLines(7)[1].includes("7 of 20"), "Bumble mentions the hive count");
assert(GATHER_QUESTS.every((quest) => wispFor(quest.id)), "every side quest has a named lost sprite");
equal(plateWait(2) < plateWait(0), true, "friends open the plate door faster than buddies alone");
equal(retryCatch(true, 1), 2, "a catch after a miss scores a bonus");
equal(retryCatch(false, 0), 0, "a miss stays a miss");
equal(new Set(HELPER_WISPS.map((wisp) => wisp.name)).size, HELPER_WISPS.length, "helper bees have their own names");
equal(freedHelpers(["bee:red-apples", "bee:not-a-quest"]).length, 1, "only a finished side quest frees its wisp");
equal(freedHelpers(["bee:red-apples"])[0]?.name, "Dot", "Dot becomes the apple helper bee");

console.log("logic tests passed");
