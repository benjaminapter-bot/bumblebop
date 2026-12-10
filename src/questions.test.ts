import { QUESTS } from "./data/quests";
import { questionsFor } from "./data/quests/access";
import { TIERS, type Question, type TierId } from "./types";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

function choicesOf(question: Question): string[] {
  return question.type === "mc" ? question.choices : question.answers;
}

function checkQuestion(question: Question, where: string) {
  assert(question.prompt.trim().length > 0, `${where} has an empty prompt`);
  const choices = choicesOf(question);
  const needed = question.type === "mc" ? 2 : 1;
  assert(choices.length >= needed, `${where} needs answer text`);
  choices.forEach((choice, index) => {
    assert(typeof choice === "string" && choice.trim().length > 0, `${where} choice ${index + 1} is blank`);
  });
  if (question.type === "mc") {
    assert(question.answer >= 0 && question.answer < question.choices.length, `${where} answer index is off the list`);
  }
}

let economy = 0;
for (const quest of QUESTS) {
  for (const tier of TIERS) {
    const bank = questionsFor(quest, tier as TierId);
    if (tier !== "adept") assert(bank.length > 0, `${quest.id} ${tier} has no questions`);
    for (const question of bank) {
      checkQuestion(question, `${quest.id} ${tier} ${question.id}`);
      if (quest.zoneId === "market-of-coin" || quest.id.startsWith("econ-")) economy += 1;
    }
  }
  for (const question of quest.questions) checkQuestion(question, `${quest.id} lesson ${question.id}`);
}
assert(economy >= 16, "the economy bank was not checked");

console.log(`question choice tests passed (${economy} economy questions)`);
