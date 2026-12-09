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
    text: "Little sprites lost the buzz-notes in the grass. The hive went quiet. The flowers got sleepy.",
    art: "wisps",
  },
  {
    title: "Sleepy flowers",
    text: "Without the hum, the flowers got sleepy. Every job you finish brings one buzz-note home.",
    art: "flowers",
  },
  {
    title: "Bumble-BOP",
    text: "Bring 20 buzz-notes home. The meadow hums Bumble-BOP, and your helper bees fly in.",
    art: "hum",
  },
];

export interface HelperWisp {
  questId: string;
  name: string;
  lost: string;
}

/** One lost sprite for each side job. Finishing the job turns them into a helper bee. */
export const HELPER_WISPS: HelperWisp[] = [
  { questId: "red-apples", name: "Dot", lost: "Dot lost her apples." },
  { questId: "chicken-eggs", name: "Peep", lost: "Peep lost the eggs." },
  { questId: "wheat-bundles", name: "Whisk", lost: "Whisk lost the wheat." },
  { questId: "blue-flowers", name: "Petal", lost: "Petal lost the blue flowers." },
  { questId: "acorns", name: "Oakie", lost: "Oakie lost the acorns." },
  { questId: "shiny-shells", name: "Sandy", lost: "Sandy lost the shells." },
  { questId: "pond-fish", name: "Splash", lost: "Splash lost the fish." },
  { questId: "red-leaves", name: "Rustle", lost: "Rustle lost the red leaves." },
  { questId: "round-stones", name: "Peb", lost: "Peb lost the round stones." },
  { questId: "big-pumpkins", name: "Gourd", lost: "Gourd lost the big pumpkins." },
  { questId: "pinecones", name: "Cone", lost: "Cone lost the pinecones." },
  { questId: "town-berries", name: "Berry", lost: "Berry lost the berries." },
  { questId: "market-honey", name: "Honey", lost: "Honey lost the honey pots." },
  { questId: "clock-stars", name: "Starling", lost: "Starling lost the paper stars." },
  { questId: "workshop-wood", name: "Chip", lost: "Chip lost the wood pieces." },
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
      ? "The hive is humming Bumble-BOP!"
      : `Buzz-notes: ${count} of ${HIVE_GOAL}.`,
    "A lost sprite is near a job. Finish the job and they buzz home.",
    "Turn a job in. One buzz-note comes back.",
    "Look for the big hive in the town center. It glows as the notes return.",
  ];
}
