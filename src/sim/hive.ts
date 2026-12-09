export const HIVE_GOAL = 20;

export interface StoryCard {
  title: string;
  text: string;
  art: "bee" | "notes" | "wisps" | "flowers" | "hum";
}

export const HIVE_STORY: StoryCard[] = [
  {
    title: "I am Bumble",
    text: "Hi. I am Bumble, a little bee from the Bumblebop Hive. Our hive sits in the middle of town.",
    art: "bee",
  },
  {
    title: "Buzz-notes",
    text: "The hive hums buzz-notes. That soft hum tells the flowers it is time to bloom.",
    art: "notes",
  },
  {
    title: "The quiet",
    text: "Worry wisps got scared the hum was too big. They are not bad. They hid the notes to keep everyone safe. Then the hive went quiet.",
    art: "wisps",
  },
  {
    title: "Sleepy flowers",
    text: "Without the hum, the flowers got sleepy. Every job you finish brings one buzz-note home.",
    art: "flowers",
  },
  {
    title: "Bumble-BOP",
    text: "When all 20 notes are home, the meadow can hum Bumble-BOP! Every helper bee you freed flies in to join the hum. Thank you for listening.",
    art: "hum",
  },
];

export interface HelperWisp {
  questId: string;
  name: string;
  worry: string;
}

/** One named worry wisp for each side job. They are scared helpers, not villains. */
export const HELPER_WISPS: HelperWisp[] = [
  { questId: "red-apples", name: "Dot", worry: "Dot worries the apples might bump someone." },
  { questId: "chicken-eggs", name: "Peep", worry: "Peep worries the eggs might get cold." },
  { questId: "wheat-bundles", name: "Whisk", worry: "Whisk worries there might not be enough bread." },
  { questId: "blue-flowers", name: "Petal", worry: "Petal worries the bees might lose the path." },
  { questId: "acorns", name: "Oakie", worry: "Oakie worries the little trees might be forgotten." },
  { questId: "shiny-shells", name: "Sandy", worry: "Sandy worries the shells might wash away." },
  { questId: "pond-fish", name: "Splash", worry: "Splash worries the fish might feel lonely." },
  { questId: "red-leaves", name: "Rustle", worry: "Rustle worries the bright leaves might be missed." },
  { questId: "round-stones", name: "Peb", worry: "Peb worries the round stones might get lost." },
  { questId: "big-pumpkins", name: "Gourd", worry: "Gourd worries the biggest pumpkins might be too heavy." },
  { questId: "pinecones", name: "Cone", worry: "Cone worries the seeds might not get a cozy spot." },
  { questId: "town-berries", name: "Berry", worry: "Berry worries the town bushes might stay empty." },
  { questId: "market-honey", name: "Honey", worry: "Honey worries the hive might stay hungry." },
  { questId: "clock-stars", name: "Starling", worry: "Starling worries the stars might be forgotten." },
  { questId: "workshop-wood", name: "Chip", worry: "Chip worries the wood pieces might not find a job." },
];

export function wispFor(questId: string): HelperWisp | undefined {
  return HELPER_WISPS.find((wisp) => wisp.questId === questId);
}

export function beeFlag(questId: string): string {
  return `bee:${questId}`;
}

export function freedHelpers(flags: string[]): HelperWisp[] {
  const ids = new Set(flags.filter((flag) => flag.startsWith("bee:")).map((flag) => flag.slice(4)));
  return HELPER_WISPS.filter((wisp) => ids.has(wisp.questId));
}

export function buzzId(questId: string): string {
  return `buzz:${questId}`;
}

export function buzzCount(flags: string[]): number {
  return Math.min(HIVE_GOAL, new Set(flags.filter((flag) => flag.startsWith("buzz:"))).size);
}

export function bloomStage(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count >= 20) return 4;
  if (count >= 15) return 3;
  if (count >= 10) return 2;
  if (count >= 5) return 1;
  return 0;
}

export function guideLines(count: number): string[] {
  return [
    "I am Bumble, from the Bumblebop Hive.",
    count >= HIVE_GOAL
      ? "The hive is humming Bumble-BOP! The wisps came back as helper bees."
      : `The hive has ${count} of ${HIVE_GOAL} buzz-notes. It is still a little quiet.`,
    "Worry wisps hid the notes to keep them safe. They are helpers, not villains.",
    "Each side job has a named worry wisp. Finish it, and they become a helper bee.",
    "Finish a job with a friend in town. One buzz-note hums home.",
    "Look for the big hive in the town center. It glows as the notes return.",
  ];
}
