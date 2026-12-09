import { CLASSES } from "../data/classes";
import { GATHER_NODES, GATHER_QUESTS } from "../data/gathers";
import { COSMETIC_EXCEPTIONS, itemsMissingUse, knownItemIds, purposeFor } from "../data/itemUses";
import { PLACES } from "../world/places";
import { ITEMS } from "../data/items";
import { QUESTS } from "../data/quests";
import { TALENTS } from "../data/talents";
import { ZONES } from "../data/zones";
import { questionsFor } from "../data/quests/access";
import { SUBJECTS, TIERS } from "../types";
import type { Quest, Question, SubjectId } from "../types";

function checkQuestions(questions: Question[], questionIds: Set<string>, errors: string[]) {
  for (const question of questions) {
    if (questionIds.has(question.id)) errors.push(`Duplicate question ${question.id}`);
    questionIds.add(question.id);
    if (!question.hint.trim() || !question.explanation.trim() || !question.prompt.trim()) {
      errors.push(`${question.id} is missing prompt, hint, or explanation`);
    }
    if (question.type === "mc") {
      if (question.choices.length < 2) errors.push(`${question.id} needs choices`);
      if (question.answer < 0 || question.answer >= question.choices.length) errors.push(`${question.id} answer out of range`);
      if (new Set(question.choices).size !== question.choices.length) errors.push(`${question.id} has duplicate choices`);
    } else if (question.answers.length === 0 || question.answers.some((answer) => !answer.trim())) {
      errors.push(`${question.id} needs accepted answers`);
    }
  }
}

export function validateContent(): string[] {
  const errors: string[] = [];
  const questIds = new Set<string>();
  const questionIds = new Set<string>();
  const itemIds = new Set(ITEMS.map((item) => item.id));
  const zones = new Map(ZONES.map((zone) => [zone.id, zone]));
  const subjects = new Set<SubjectId>();

  if (new Set(ITEMS.map((item) => item.id)).size !== ITEMS.length) errors.push("Duplicate item ids");
  if (CLASSES.length < 7) errors.push("Need at least 7 classes");
  for (const subject of SUBJECTS) {
    if (!CLASSES.some((study) => study.subject === subject)) errors.push(`No class for ${subject}`);
    if (!ZONES.some((zone) => zone.subject === subject)) errors.push(`No zone for ${subject}`);
  }
  if (new Set(ZONES.map((zone) => zone.subject)).size !== SUBJECTS.length) errors.push("Zone subjects are not unique");

  for (const zone of ZONES) {
    subjects.add(zone.subject);
    const npcIds = new Set(zone.npcs.map((npc) => npc.id));
    if (npcIds.size !== zone.npcs.length) errors.push(`Duplicate NPCs in ${zone.id}`);
    const quests = QUESTS.filter((quest) => quest.zoneId === zone.id);
    if (quests.length < 5) errors.push(`${zone.name} has ${quests.length} quests`);
    if (!quests.some((quest) => quest.elite)) errors.push(`${zone.name} has no elite quest`);
    const listed = new Set(zone.npcs.flatMap((npc) => npc.quests));
    for (const quest of quests) {
      if (!listed.has(quest.id)) errors.push(`${quest.id} is not offered by an NPC`);
      if (!npcIds.has(quest.giverId)) errors.push(`${quest.id} giver ${quest.giverId} is missing`);
      const giver = zone.npcs.find((npc) => npc.id === quest.giverId);
      if (giver && !giver.quests.includes(quest.id)) errors.push(`${quest.id} giver does not list it`);
    }
  }

  for (const quest of QUESTS) {
    if (questIds.has(quest.id)) errors.push(`Duplicate quest ${quest.id}`);
    questIds.add(quest.id);
    if (!zones.has(quest.zoneId)) errors.push(`${quest.id} has unknown zone`);
    if (quest.lesson.length < 2 || quest.lesson.length > 4) errors.push(`${quest.id} lesson length ${quest.lesson.length}`);
    if (quest.loot && !itemIds.has(quest.loot)) errors.push(`${quest.id} loot ${quest.loot} missing`);
    if (quest.elite && !quest.boss?.name) errors.push(`${quest.id} elite is missing a boss`);
    if (!quest.elite && quest.boss) errors.push(`${quest.id} has a boss but is not elite`);
    for (const tier of TIERS) {
      const bank = questionsFor(quest, tier);
      if (bank.length < 4) errors.push(`${quest.id} ${tier} has ${bank.length} questions`);
      checkQuestions(bank, questionIds, errors);
    }
  }

  for (const zone of ZONES) {
    const quests = QUESTS.filter((quest) => quest.zoneId === zone.id);
    const byId = new Map(quests.map((quest) => [quest.id, quest]));
    const starts = quests.filter((quest) => !quest.requires);
    if (starts.length !== 1) errors.push(`${zone.id} should have one chain start, found ${starts.length}`);
    const seen = new Set<string>();
    let cursor: Quest | undefined = starts[0];
    let guard = 0;
    while (cursor && guard < 20) {
      if (seen.has(cursor.id)) {
        errors.push(`Cycle at ${cursor.id}`);
        break;
      }
      seen.add(cursor.id);
      cursor = quests.find((quest) => quest.requires === cursor?.id);
      guard += 1;
    }
    if (seen.size !== quests.length) errors.push(`${zone.id} chain does not include every quest`);
    for (const quest of quests) {
      if (quest.requires && !byId.has(quest.requires)) errors.push(`${quest.id} requires missing ${quest.requires}`);
      if (quest.requires && byId.get(quest.requires)?.zoneId !== quest.zoneId) errors.push(`${quest.id} requires another zone`);
    }
    const elites = quests.filter((quest) => quest.elite);
    if (elites.length !== 1) errors.push(`${zone.id} should have one elite`);
    const last = [...seen].at(-1);
    if (last && !byId.get(last)?.elite) errors.push(`${zone.id} elite is not the end of the chain`);
  }

  for (const place of PLACES.filter((entry) => entry.kind === "village")) {
    const count = GATHER_QUESTS.filter((quest) => quest.placeId === place.id).length;
    if (count < 2 || count > 3) errors.push(`${place.name} has ${count} gather quests`);
  }
  for (const place of PLACES.filter((entry) => entry.kind !== "village")) {
    if (!GATHER_QUESTS.some((quest) => quest.placeId === place.id)) errors.push(`${place.name} needs a gather quest`);
  }
  for (const quest of GATHER_QUESTS) {
    if (!purposeFor(quest.itemId)) errors.push(`${quest.itemId} gather item has no use`);
    if (!GATHER_NODES.some((node) => node.questId === quest.id)) errors.push(`${quest.id} has no gather nodes`);
    if (!quest.ask.includes(String(quest.need))) errors.push(`${quest.id} ask should include the count`);
  }
  if (COSMETIC_EXCEPTIONS.length > 3) errors.push("The cosmetic exception list is too long");
  for (const id of itemsMissingUse(knownItemIds())) errors.push(`${id} has no use`);
  const trees = new Set(TALENTS.map((talent) => talent.tree));
  if (trees.size !== SUBJECTS.length) errors.push("Every subject needs a talent tree");
  for (const subject of SUBJECTS) {
    const tree = TALENTS.filter((talent) => talent.tree === subject);
    if (tree.length < 8) errors.push(`${subject} tree is thin`);
    if (!tree.some((talent) => talent.tier === 4)) errors.push(`${subject} tree has no capstone`);
  }

  return errors;
}
