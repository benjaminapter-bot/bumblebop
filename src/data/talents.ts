import type { SubjectId, Talent, TalentEffect } from "../types";

interface TreeFlavor {
  subject: SubjectId;
  xp: [string, string];
  eye: [string, string];
  hint: [string, string];
  retry: [string, string];
  gold: [string, string];
  mercy: [string, string];
  hp: [string, string];
  strike: [string, string];
  mastery: [string, string];
  cap: [string, string];
  capEffects: TalentEffect[];
}

const TREES: TreeFlavor[] = [
  {
    subject: "math",
    xp: ["Numeracy", "Patterns linger, and so does the experience they leave."],
    eye: ["Cancel the False", "Cross out the choice that cannot be true."],
    hint: ["Marginalia", "A note in the margin nudges you without spoiling the proof."],
    retry: ["Rewrite", "The first draft may be wrong. The second can be cleaner."],
    gold: ["Coin of Proof", "A tidy solution tends to pay."],
    mercy: ["Axiom Ward", "One shaky step does not have to break the whole argument."],
    hp: ["Peak Stamina", "Thin air at the summit bothers you less."],
    strike: ["Exact Blow", "A correct answer lands with the weight of a proof."],
    mastery: ["Proof Garden", "Careful work counts extra toward mastery."],
    cap: ["Prime Focus", "When the numbers matter most, nothing extra survives your attention."],
    capEffects: [{ kind: "perfectXp", perRank: 0.25, subject: "math" }],
  },
  {
    subject: "science",
    xp: ["Lab Notes", "What you test, you remember — and the realm rewards it."],
    eye: ["Distill Doubt", "Boil the choices down until a false one evaporates."],
    hint: ["Hypothesis", "A careful guess points at the evidence."],
    retry: ["Second Trial", "Repeat the experiment before you record the result."],
    gold: ["Reagent Purse", "Good method stretches the supply budget."],
    mercy: ["Safety Shield", "The lab's first rule: one mistake should not end the day."],
    hp: ["Lab Vitality", "You keep a steady pulse when the chimera stirs."],
    strike: ["Catalyst Strike", "The right conclusion hits harder than a wild guess."],
    mastery: ["Careful Method", "Trials you mostly understand settle deeper."],
    cap: ["Catalyst", "Your best work speeds the reaction in every science trial."],
    capEffects: [{ kind: "bossDefense", perRank: 10, subject: "science" }],
  },
  {
    subject: "history",
    xp: ["Living Dates", "Stories you can place in time stay with you."],
    eye: ["Cross-Reference", "Check the record and rule out what never happened."],
    hint: ["Footnote", "A small citation points toward the answer."],
    retry: ["Revision", "Historians rewrite when the evidence asks them to."],
    gold: ["Archive Stipend", "Careful keepers are paid in more than dust."],
    mercy: ["Benefit of the Doubt", "A single anachronism need not fell you."],
    hp: ["Long Memory", "You endure because you remember why you came."],
    strike: ["Cited Blow", "A sourced answer strikes cleaner."],
    mastery: ["Historiography", "Strong quizzes add an extra mark in the ledger."],
    cap: ["Primary Source", "You go back to the moment itself."],
    capEffects: [{ kind: "perfectXp", perRank: 0.2, subject: "history" }],
  },
  {
    subject: "language",
    xp: ["Word Hoard", "Language practiced is language kept, and kept work pays."],
    eye: ["Cut the Clutter", "Remove the choice that does not belong in the sentence."],
    hint: ["Gloss", "A plain-language note beside a tricky line."],
    retry: ["Revise the Line", "Say it once more, with the grammar mended."],
    gold: ["Patronage", "Clear speech earns a fuller purse."],
    mercy: ["Graceful Recovery", "You catch yourself before the griffin does."],
    hp: ["Breath for the Ballad", "You have the wind for a longer fight."],
    strike: ["Keen Phrase", "The precise word lands like a well-thrown line."],
    mastery: ["Close Reading", "When you mostly understand a passage, it counts for more."],
    cap: ["Silver Tongue", "In the library, your wording turns luck toward you."],
    capEffects: [{ kind: "perfectXp", perRank: 0.2, subject: "language" }],
  },
  {
    subject: "economics",
    xp: ["Market Sense", "You learn faster wherever prices and choices are the lesson."],
    eye: ["Price Out", "Discard the deal that cannot be the best one."],
    hint: ["Ledger Hint", "A margin note shows which cost you forgot."],
    retry: ["Recount", "Count the coins again before you close the book."],
    gold: ["Profit Margin", "A little extra clings to every reward."],
    mercy: ["Insurance", "The first loss is covered."],
    hp: ["Reserves", "Savings, even of stamina, matter in a long bargain."],
    strike: ["Shrewd Blow", "You spend effort only where it changes the price."],
    mastery: ["Balanced Books", "A solid quiz writes an extra correct line."],
    cap: ["Compound Interest", "Good choices keep paying you."],
    capEffects: [{ kind: "perfectXp", perRank: 0.2, subject: "economics" }],
  },
  {
    subject: "computing",
    xp: ["Clean Syntax", "Code you understand compiles into extra experience."],
    eye: ["Delete the Bug", "Remove one path that cannot be the output."],
    hint: ["Inline Comment", "A comment explains just enough."],
    retry: ["Retry the Build", "Run it again after you spot the mistake."],
    gold: ["Bounty Cache", "Fixed bugs pay a bounty."],
    mercy: ["Try / Catch", "The first exception is caught."],
    hp: ["Extra RAM", "You can take more bad input before you crash."],
    strike: ["Runtime Strike", "A correct trace hits the golem where it loops."],
    mastery: ["Test Coverage", "A mostly passing suite deepens mastery."],
    cap: ["Clean Compile", "In the forge, your builds come out sharper."],
    capEffects: [{ kind: "bossDefense", perRank: 10, subject: "computing" }],
  },
  {
    subject: "art",
    xp: ["Studio Hours", "Time at the easel turns into experience."],
    eye: ["Crop the Distraction", "Frame out one answer that does not belong."],
    hint: ["Underdrawing", "The sketch beneath the paint shows the way."],
    retry: ["Second Sitting", "Look again before you commit the stroke."],
    gold: ["Commission", "Finished studies attract a patron's coin."],
    mercy: ["Varnish Coat", "The first scratch does not reach the canvas."],
    hp: ["Staying Power", "You can stand through a longer critique."],
    strike: ["Bold Stroke", "A true observation hits with the whole brush."],
    mastery: ["Study from Life", "Quizzes you mostly read correctly settle in."],
    cap: ["Masterstroke", "In the gallery, light arranges itself for you."],
    capEffects: [{ kind: "bossDefense", perRank: 8, subject: "art" }],
  },
  {
    subject: "heart",
    xp: ["Steady Practice", "Naming a feeling makes the next lesson easier to keep."],
    eye: ["Name the Storm", "Set aside the thought that is only fear talking."],
    hint: ["Gentle Notice", "A quiet hint, the way a friend points without grabbing the pen."],
    retry: ["Try Kindness Again", "The first reply can be clumsy. The second can repair it."],
    gold: ["Shared Coin", "People remember the scholar who helped."],
    mercy: ["Self-Compassion", "One harsh moment does not get to decide the day."],
    hp: ["Grounded Stance", "Feet on the path, breath in the body."],
    strike: ["Clear Word", "A balanced sentence lands more softly and more truly."],
    mastery: ["Felt Sense", "When you mostly understand, the grove keeps an extra mark."],
    cap: ["Open Hearth", "In matters of the heart, your calm reaches the people beside you."],
    capEffects: [{ kind: "perfectXp", perRank: 0.2, subject: "heart" }],
  },
];

function talent(
  subject: SubjectId,
  key: string,
  name: string,
  flavor: string,
  tier: Talent["tier"],
  col: Talent["col"],
  maxRank: number,
  requires: number,
  effects: TalentEffect[],
): Talent {
  return { id: `${subject}-${key}`, tree: subject, name, flavor, tier, col, maxRank, requires, effects };
}

const KID_TREE: Record<SubjectId, string> = {
  math: "number",
  science: "science",
  history: "story",
  language: "word",
  economics: "shop",
  computing: "robot",
  art: "art",
  heart: "helper",
};

export const TALENTS: Talent[] = TREES.flatMap((tree) => {
  const topic = KID_TREE[tree.subject];
  return [
    talent(tree.subject, "xp", "More stars", `${topic} lessons give a few more stars.`, 1, 0, 3, 0, [
      { kind: "xp", perRank: 0.08, subject: tree.subject },
    ]),
    talent(tree.subject, "eye", "Cross one out", "One wrong button goes away.", 1, 1, 2, 0, [{ kind: "eliminate", perRank: 1, subject: tree.subject }]),
    talent(tree.subject, "hint", "A hint", "You can peek at one hint.", 1, 2, 2, 0, [{ kind: "hint", perRank: 1, subject: tree.subject }]),
    talent(tree.subject, "retry", "Try again", "You get another try.", 2, 0, 2, 5, [{ kind: "retry", perRank: 1, subject: tree.subject }]),
    talent(tree.subject, "gold", "More coins", `${topic} lessons pay a few more coins.`, 2, 1, 3, 5, [{ kind: "gold", perRank: 0.08, subject: tree.subject }]),
    talent(tree.subject, "mercy", "Soft miss", "The first miss in a boss fight does not hurt.", 2, 2, 2, 5, [{ kind: "mercy", perRank: 1, subject: tree.subject }]),
    talent(tree.subject, "hp", "More hearts", "You get extra hearts in a boss fight.", 3, 0, 3, 10, [{ kind: "bossHp", perRank: 25, subject: tree.subject }]),
    talent(tree.subject, "strike", "Strong hit", "A right answer hits harder in a boss fight.", 3, 1, 3, 10, [{ kind: "bossDamage", perRank: 6, subject: tree.subject }]),
    talent(tree.subject, "mastery", "Extra mark", "A good quiz counts a little more.", 3, 2, 2, 10, [{ kind: "mastery", perRank: 1, subject: tree.subject }]),
    talent(tree.subject, "cap", "Big bonus", `A big bonus for ${topic} lessons.`, 4, 1, 1, 15, tree.capEffects),
  ];
});

export const TALENT_BY_ID = Object.fromEntries(TALENTS.map((talentDef) => [talentDef.id, talentDef]));

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function describeEffect(effect: TalentEffect, rank: number): string {
  const amount = effect.perRank * Math.max(1, rank);
  const rounded = Math.round(amount);
  const percent = Math.round(amount * 100);
  let sentence = "";
  switch (effect.kind) {
    case "xp":
      sentence = `+${percent}% more stars`;
      break;
    case "gold":
      sentence = `+${percent}% more coins`;
      break;
    case "eliminate":
      sentence = `Cross out ${plural(rounded, "wrong button")}`;
      break;
    case "hint":
      sentence = `${plural(rounded, "hint")}`;
      break;
    case "retry":
      sentence = `${plural(rounded, "extra try")}`;
      break;
    case "mercy":
      sentence = rounded === 1 ? "The first boss miss does not hurt" : `The first ${rounded} boss misses do not hurt`;
      break;
    case "bossHp":
      sentence = `+${rounded} hearts in a boss fight`;
      break;
    case "bossDamage":
      sentence = `+${rounded} hit on a right boss answer`;
      break;
    case "bossDefense":
      sentence = `Boss misses hurt ${rounded} less`;
      break;
    case "perfectXp":
      sentence = `A perfect quiz gives +${percent}% more stars`;
      break;
    case "mastery":
      sentence = `A good quiz adds ${plural(rounded, "extra mark")}`;
      break;
    case "calm":
      sentence = `Rest gives ${rounded} more calm`;
      break;
    default:
      sentence = "A quiet perk";
  }
  if (effect.subject) sentence += ` on ${KID_TREE[effect.subject]} jobs`;
  return `${sentence}.`;
}

export function describeTalent(talentDef: Talent, rank: number): string {
  const shown = Math.max(1, rank);
  return talentDef.effects.map((effect) => describeEffect(effect, shown)).join(" ");
}
