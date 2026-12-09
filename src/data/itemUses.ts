import { ITEMS } from "./items";
import { SHOP } from "../shop/catalog";

export type UseKind = "recipe" | "quest" | "gift" | "decor" | "wear" | "tool" | "food";

export type FunEffect =
  | "splash"
  | "light"
  | "net"
  | "water"
  | "hint"
  | "glide"
  | "picnic"
  | "sprint"
  | "jump"
  | "sparkle"
  | "heart";

export interface ItemUse {
  id: string;
  kind: UseKind;
  /** Simple words for the tooltip and the read-aloud line. */
  forText: string;
  effect?: FunEffect;
  recipe?: string;
  questId?: string;
  npcId?: string;
  buff?: "sprint" | "jump" | "sparkle";
}

/** Purely cosmetic. Keep this list short on purpose. */
export const COSMETIC_EXCEPTIONS = ["ears-bunny"] as const;

const QUEST_WEAR: ItemUse[] = [
  { id: "pebble-abacus", kind: "wear", effect: "hint", forText: "Wear this when you count. It shows a small hint." },
  { id: "half-cloak", kind: "wear", effect: "picnic", forText: "Wear this so friends can sit and share with you." },
  { id: "ratio-compass", kind: "wear", effect: "hint", forText: "Wear this to see which pile is bigger." },
  { id: "variable-circlet", kind: "wear", effect: "hint", forText: "Wear this on a hard question to peek at a hint." },
  { id: "summit-cuffs", kind: "wear", effect: "jump", forText: "Wear these to hop a little higher on hills." },
  { id: "prime-fang", kind: "wear", effect: "sparkle", forText: "Wear this after a boss. It leaves a sparkly trail." },
  { id: "mist-vial", kind: "tool", effect: "water", forText: "Use this in a garden. It waters the plants." },
  { id: "proton-goggles", kind: "wear", effect: "hint", forText: "Wear these to look closely and find a hint." },
  { id: "inertia-band", kind: "wear", effect: "sprint", forText: "Wear this to run a little faster for a short time." },
  { id: "leaf-cloak", kind: "wear", effect: "splash", forText: "Wear this to splash through a puddle shortcut." },
  { id: "kinetic-charm", kind: "wear", effect: "jump", forText: "Wear this to jump a little higher." },
  { id: "chimera-heart", kind: "wear", effect: "light", forText: "Wear this in a dark cave. It lights the path." },
  { id: "reed-stylus", kind: "quest", questId: "hist-rivers", forText: "Bring this to the history lesson. It is part of the story." },
  { id: "citizen-laurel", kind: "wear", effect: "picnic", forText: "Wear this in town so friends can gather with you." },
  { id: "manor-cloak", kind: "wear", effect: "splash", forText: "Wear this to walk through muddy shortcuts." },
  { id: "brass-astrolabe", kind: "tool", effect: "hint", forText: "Use this to find which way the path goes." },
  { id: "spark-cuffs", kind: "wear", effect: "sprint", forText: "Wear these to hurry along a road." },
  { id: "chrono-lens", kind: "wear", effect: "hint", forText: "Wear this to read a hidden hint on a hard question." },
  { id: "grammar-ribbon", kind: "wear", effect: "hint", forText: "Wear this when you sound out a word." },
  { id: "clause-book", kind: "quest", questId: "lang-sentences", forText: "Use this in the reading lesson. It shows a short sentence." },
  { id: "metaphor-lantern", kind: "tool", effect: "light", forText: "Use this to light a dark corner of a quest." },
  { id: "reader-cloak", kind: "wear", effect: "picnic", forText: "Wear this and friends can sit and listen with you." },
  { id: "stanza-laurel", kind: "wear", effect: "sparkle", forText: "Wear this after a rhyme. It sparkles when you cheer." },
  { id: "griffin-inkwell", kind: "gift", npcId: "lark", forText: "Give this to Page Lark. She loves ink and says thank you." },
  { id: "scarce-purse", kind: "quest", questId: "econ-scarcity", forText: "Use this in the sharing lesson. It shows more and less." },
  { id: "market-scales", kind: "tool", effect: "hint", forText: "Use this to see which pile has more." },
  { id: "two-path-coin", kind: "quest", questId: "econ-opportunity", forText: "Use this when a quest asks what you did not pick." },
  { id: "steady-coin", kind: "gift", npcId: "nessa", forText: "Give this to Nessa. She smiles and you earn a little XP." },
  { id: "ledger-cuffs", kind: "wear", effect: "hint", forText: "Wear these to count a shop list slowly." },
  { id: "gilded-signet", kind: "wear", effect: "picnic", forText: "Wear this to start a kind trade with a friend." },
  { id: "gear-of-steps", kind: "recipe", recipe: "build-robot", forText: "Use this in the Tinkerer's shop to build the toy robot." },
  { id: "bit-goggles", kind: "wear", effect: "hint", forText: "Wear these to spot the wrong step in a pattern." },
  { id: "loop-band", kind: "wear", effect: "sprint", forText: "Wear this to repeat a run a little faster." },
  { id: "bug-lens", kind: "tool", effect: "hint", forText: "Use this like a magnifying glass to reveal a hint." },
  { id: "packet-cloak", kind: "wear", effect: "glide", forText: "Wear this on a hill to glide a short way." },
  { id: "golem-core", kind: "recipe", recipe: "build-robot", forText: "Use this with gears to finish the toy robot." },
  { id: "pigment-pouch", kind: "recipe", recipe: "mix-paint", forText: "Use this in the Artist's studio to mix a color." },
  { id: "charcoal-cuffs", kind: "wear", effect: "hint", forText: "Wear these to trace a pattern." },
  { id: "vanishing-circlet", kind: "wear", effect: "hint", forText: "Wear this to notice a hidden hint." },
  { id: "plein-cloak", kind: "wear", effect: "splash", forText: "Wear this outside. Rain will not stop your walk." },
  { id: "contrast-brooch", kind: "quest", questId: "art-principles", forText: "Use this when a quest asks what is the same." },
  { id: "living-brush", kind: "recipe", recipe: "mix-paint", forText: "Use this with colors to paint a card for your house." },
  { id: "feeling-ribbon", kind: "gift", npcId: "lumen", forText: "Give this ribbon to Keeper Lumen. A little chest pops open." },
  { id: "breath-charm", kind: "wear", effect: "heart", forText: "Wear this to rest a heart while you practice breathing." },
  { id: "empathy-cloak", kind: "wear", effect: "picnic", forText: "Wear this so a friend can sit beside you." },
  { id: "mend-cuffs", kind: "wear", effect: "heart", forText: "Wear these after a nap. They help a heart come back." },
  { id: "choice-compass", kind: "tool", effect: "hint", forText: "Use this to see the next kind step." },
  { id: "storm-lantern", kind: "tool", effect: "light", forText: "Use this in a dark cave quest. It lights the way." },
];

const GATHERING: ItemUse[] = [
  { id: "seeds", kind: "recipe", recipe: "grow-tomato", forText: "Use these in the Gardener's plot. They grow into tomatoes." },
  { id: "wood", kind: "recipe", recipe: "build-stool", forText: "Use this in the Builder's shop to make a small stool." },
  { id: "berries", kind: "recipe", recipe: "bake-tart", forText: "Use these in the Cook's kitchen to bake a tart." },
  { id: "flour", kind: "recipe", recipe: "bake-bread", forText: "Use this in the Cook's kitchen to bake bread." },
  { id: "red-color", kind: "recipe", recipe: "mix-paint", forText: "Use this in the Artist's studio. Red mixes into new colors." },
  { id: "yellow-color", kind: "recipe", recipe: "mix-paint", forText: "Use this in the Artist's studio with blue or red." },
  { id: "blue-color", kind: "recipe", recipe: "mix-paint", forText: "Use this in the Artist's studio to mix green or purple." },
  { id: "gears", kind: "recipe", recipe: "build-robot", forText: "Use these in the Tinkerer's shop to build a robot." },
  { id: "wild-flower", kind: "gift", npcId: "lumen", questId: "heart-feelings", forText: "Give this to Keeper Lumen, or bring three for the apple job." },
  { id: "shell", kind: "gift", npcId: "bramble", forText: "Give this to Warden Bramble. He keeps shore stories." },
  { id: "fish", kind: "recipe", recipe: "study-fish", forText: "Use this with the Naturalist to learn where fish live." },
  { id: "butterfly", kind: "quest", questId: "sci-cells", forText: "Catch this with a net for the nature lesson." },
  { id: "red-apple", kind: "recipe", recipe: "bake-pie", questId: "red-apples", forText: "Farmer Nia bakes these into a pie. Extra apples can go to the cook." },
  { id: "green-apple", kind: "quest", questId: "red-apples", forText: "Leave the green apples. They are not ripe yet." },
  { id: "egg", kind: "recipe", recipe: "bake-pie", forText: "Use eggs in the kitchen with the apples." },
  { id: "wheat", kind: "recipe", recipe: "bake-bread", forText: "Wheat becomes flour for bread." },
  { id: "blue-flower", kind: "gift", npcId: "lumen", questId: "blue-flowers", forText: "Bring blue flowers to Keeper Lumen." },
  { id: "acorn", kind: "recipe", recipe: "build-stool", forText: "Acorns remind the builder how a tree starts. Extras become little wooden bits." },
  { id: "red-leaf", kind: "recipe", recipe: "mix-paint", forText: "Saffron presses red leaves into a color card." },
  { id: "round-stone", kind: "quest", questId: "round-stones", forText: "Round stones show a circle you can hold." },
  { id: "pumpkin-big", kind: "recipe", recipe: "bake-pie", forText: "Pip cooks the big pumpkins into soup." },
  { id: "pumpkin-small", kind: "quest", questId: "big-pumpkins", forText: "This pumpkin is smaller. The quest wants the biggest ones." },
  { id: "pinecone", kind: "decor", forText: "Set pinecones by a window at home." },
  { id: "honey", kind: "recipe", recipe: "bake-bread", forText: "Drizzle honey on bread." },
  { id: "paper-star", kind: "decor", forText: "Hang paper stars by the clock." },
];

const TOOLS: ItemUse[] = [
  { id: "rain-boots", kind: "tool", effect: "splash", forText: "Wear these to splash through puddles on a shortcut path." },
  { id: "lantern", kind: "tool", effect: "light", forText: "Use this to light a dark cave quest." },
  { id: "bug-net", kind: "tool", effect: "net", forText: "Use this to catch butterflies for the Naturalist." },
  { id: "watering-can", kind: "tool", effect: "water", forText: "Use this to water a garden." },
  { id: "magnifying-glass", kind: "tool", effect: "hint", forText: "Use this on a hard question. It reveals one hint." },
  { id: "kite", kind: "tool", effect: "glide", forText: "Use this on a hill to glide a short way down." },
  { id: "picnic-blanket", kind: "tool", effect: "picnic", forText: "Use this so friends can sit and emote together." },
];

const FOOD: ItemUse[] = [
  { id: "berry-tart", kind: "food", buff: "sprint", forText: "Eat this to run faster for a little while. You can share it." },
  { id: "honey-bread", kind: "food", buff: "jump", forText: "Eat this to jump higher for a little while. You can share it." },
  { id: "sparkle-cookie", kind: "food", buff: "sparkle", effect: "heart", forText: "Eat this for a sparkly trail and one heart back. Share with your party." },
];

const SHOP_USES: ItemUse[] = [
  { id: "shirt-red", kind: "wear", effect: "sparkle", forText: "Wear this. Friends see a little sparkle when you cheer." },
  { id: "shirt-blue", kind: "wear", effect: "heart", forText: "Wear this. Resting brings a heart back a little sooner." },
  { id: "shirt-sun", kind: "wear", effect: "sprint", forText: "Wear this to feel speedy in the sunshine." },
  { id: "glasses", kind: "wear", effect: "hint", forText: "Wear these to look closely and find a hint." },
  { id: "cap-prop", kind: "wear", effect: "glide", forText: "Wear this. The propeller helps a tiny glide off a step." },
  { id: "hat-wizard", kind: "wear", effect: "light", forText: "Wear this tall hat. The tip glows in dark quests." },
  { id: "cape", kind: "wear", effect: "jump", forText: "Wear this cape to jump a little higher." },
  { id: "pack", kind: "tool", forText: "Wear this backpack. It holds a few more snacks and gifts." },
  { id: "crown", kind: "wear", effect: "picnic", forText: "Wear this when you share. Friends can sit with you." },
  { id: "pet-pup", kind: "wear", effect: "heart", forText: "This puppy follows you and keeps you company after a nap." },
  { id: "pet-kit", kind: "wear", effect: "heart", forText: "This kitten follows you and sits with you when you rest." },
  { id: "pet-dragon", kind: "wear", effect: "sparkle", forText: "This tiny dragon follows you and leaves a sparkle." },
  { id: "craft-tomato", kind: "decor", recipe: "grow-tomato", forText: "Place this tomato basket in your house." },
  { id: "craft-bread", kind: "food", buff: "jump", recipe: "bake-bread", forText: "Eat the bread you baked, or set it on your table." },
  { id: "craft-stool", kind: "decor", recipe: "build-stool", forText: "Place this stool in your house. Friends can sit." },
  { id: "craft-robot", kind: "decor", recipe: "build-robot", forText: "Place this robot in your house. It shows your program." },
  { id: "craft-fish", kind: "decor", recipe: "study-fish", forText: "Place this clay fish in your house." },
  { id: "craft-paint", kind: "decor", recipe: "mix-paint", forText: "Hang this painted card in your house." },
  { id: "rug", kind: "decor", forText: "Put this rug in your house so the floor is soft." },
  { id: "plant", kind: "decor", forText: "Put this plant in your house. It likes water." },
  { id: "lamp", kind: "decor", effect: "light", forText: "Put this lamp in your house. It lights the room." },
  { id: "chest", kind: "decor", forText: "Put this toy chest in your house to keep toys." },
  { id: "shelf", kind: "decor", forText: "Put this shelf in your house for small prizes." },
  { id: "garden", kind: "decor", forText: "Put this tomato patch in your house garden." },
  { id: "bed", kind: "decor", effect: "heart", forText: "Rest in this bed at home to fill your hearts." },
  { id: "pet-bed", kind: "decor", forText: "Put this pet bed in your house so your pet can nap." },
  { id: "tank", kind: "decor", forText: "Put this fish tank in your house." },
  { id: "poster", kind: "decor", forText: "Hang this poster on your house wall." },
  { id: "kind-cap", kind: "wear", effect: "picnic", forText: "Wear this cap from the Kind Friend badge. Friends can sit with you." },
  { id: "streak-star", kind: "wear", effect: "sparkle", forText: "Wear this star from your first-try streak. It sparkles when you walk." },
];

export const ITEM_USES: ItemUse[] = [...QUEST_WEAR, ...GATHERING, ...TOOLS, ...FOOD, ...SHOP_USES];

export const USE_BY_ID: Record<string, ItemUse> = Object.fromEntries(ITEM_USES.map((use) => [use.id, use]));

export const RECIPES = [
  { id: "grow-tomato", needs: ["seeds"], makes: "craft-tomato" },
  { id: "build-stool", needs: ["wood"], makes: "craft-stool" },
  { id: "bake-tart", needs: ["berries"], makes: "berry-tart" },
  { id: "bake-bread", needs: ["flour"], makes: "honey-bread" },
  { id: "mix-paint", needs: ["red-color", "yellow-color"], makes: "craft-paint" },
  { id: "build-robot", needs: ["gears"], makes: "craft-robot" },
  { id: "study-fish", needs: ["fish"], makes: "craft-fish" },
] as const;

export function purposeFor(id: string): ItemUse | undefined {
  return USE_BY_ID[id];
}

export function tooltipFor(id: string): string {
  return USE_BY_ID[id]?.forText ?? "This is a keepsake you can wear.";
}

export function isCosmeticException(id: string): boolean {
  return (COSMETIC_EXCEPTIONS as readonly string[]).includes(id);
}

export function itemsMissingUse(ids: string[]): string[] {
  return ids.filter((id) => !USE_BY_ID[id] && !isCosmeticException(id));
}

export function knownItemIds(): string[] {
  return [...ITEMS.map((item) => item.id), ...SHOP.map((item) => item.id), ...GATHERING.map((item) => item.id), ...TOOLS.map((item) => item.id), ...FOOD.map((item) => item.id)];
}

const SNACKS = new Set(["sparkle-cookie", "berry-tart", "honey-bread", "craft-bread", "red-apple", "berries", "honey"]);

export function snackHearts(id: string): number {
  if (SNACKS.has(id) || foodBuff(id)) return 1;
  return 0;
}

export function foodBuff(id: string): ItemUse["buff"] | undefined {
  const use = USE_BY_ID[id];
  if (use?.kind !== "food") return undefined;
  return use.buff;
}

export function shareFood(id: string, friendIds: string[]): { id: string; buff: NonNullable<ItemUse["buff"]>; who: string[] } | null {
  const buff = foodBuff(id);
  if (!buff) return null;
  return { id, buff, who: ["you", ...friendIds] };
}

export function npcGift(npcId: string, itemId: string): { xp: number; line: string } | null {
  const use = USE_BY_ID[itemId];
  if (!use || use.kind !== "gift" || use.npcId !== npcId) return null;
  return { xp: 8, line: "" };
}
