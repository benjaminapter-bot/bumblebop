import { PLACES } from "../world/places";
import { SPAWN } from "../world/map";

export interface GatherNode {
  id: string;
  questId: string;
  x: number;
  y: number;
  source: string;
  itemId: string;
  color?: string;
  size?: "big" | "small";
}

export interface GatherQuest {
  id: string;
  placeId: string;
  giverId: string;
  giverName: string;
  ask: string;
  itemLabel: string;
  itemId: string;
  need: number;
  acceptColor?: string;
  acceptSize?: "big";
  fact: string;
  baked: string;
  coins: number;
  group?: boolean;
}

const spot = (placeId: string, dx: number, dy: number) => {
  const place = PLACES.find((entry) => entry.id === placeId);
  return { x: (place?.x ?? SPAWN.x) + dx, y: (place?.y ?? SPAWN.y) + dy };
};

export const GATHER_QUESTS: GatherQuest[] = [
  { id: "red-apples", placeId: "number-peaks", giverId: "farmer-nia", giverName: "Farmer Nia", ask: "Can you collect 5 red apples from the apple trees by the farm?", itemLabel: "apples", itemId: "red-apple", need: 5, acceptColor: "red", fact: "Apples grow on trees from flowers!", baked: "Nia bakes the apples into a pie you can see.", coins: 10 },
  { id: "chicken-eggs", placeId: "number-peaks", giverId: "farmer-nia", giverName: "Farmer Nia", ask: "Can you collect 3 eggs from the chicken coop?", itemLabel: "eggs", itemId: "egg", need: 3, fact: "Chickens lay eggs in a cozy coop.", baked: "Nia uses the eggs in the pie.", coins: 8 },
  { id: "wheat-bundles", placeId: "number-peaks", giverId: "farmer-nia", giverName: "Farmer Nia", ask: "Can you collect 10 wheat bundles from the field?", itemLabel: "wheat bundles", itemId: "wheat", need: 10, fact: "Wheat becomes flour for bread.", baked: "The mill turns extra wheat into flour for the baker.", coins: 12, group: true },
  { id: "blue-flowers", placeId: "grove-of-hearts", giverId: "lumen", giverName: "Keeper Lumen", ask: "Can you collect 3 blue flowers in the Whisper Woods meadow?", itemLabel: "blue flowers", itemId: "blue-flower", need: 3, acceptColor: "blue", fact: "Bees visit flowers and help them make seeds.", baked: "Lumen puts the flowers in a cup of water.", coins: 8 },
  { id: "acorns", placeId: "grove-of-hearts", giverId: "lumen", giverName: "Keeper Lumen", ask: "Can you collect 6 acorns from the oak trees?", itemLabel: "acorns", itemId: "acorn", need: 6, fact: "An oak tree grows from one acorn.", baked: "Extra acorns go to the builder as little wooden bits.", coins: 8 },
  { id: "shiny-shells", placeId: "library-of-tongues", giverId: "lark", giverName: "Page Lark", ask: "Can you collect 4 shiny shells on Sandy Beach?", itemLabel: "shells", itemId: "shell", need: 4, fact: "A shell was once a home for a sea animal.", baked: "Lark lines the shells on a shelf.", coins: 8 },
  { id: "pond-fish", placeId: "library-of-tongues", giverId: "lark", giverName: "Page Lark", ask: "Can you collect 4 fish from the pond?", itemLabel: "fish", itemId: "fish", need: 4, fact: "Fish live in water and breathe with gills.", baked: "The naturalist studies the fish, then lets the extras splash home.", coins: 8 },
  { id: "red-leaves", placeId: "gallery-of-hues", giverId: "saffron", giverName: "Mixer Saffron", ask: "Can you collect 4 red leaves from the color bushes?", itemLabel: "red leaves", itemId: "red-leaf", need: 4, acceptColor: "red", fact: "Leaves use sunlight to make food for the plant.", baked: "Saffron presses the leaves into a color card.", coins: 8 },
  { id: "round-stones", placeId: "gallery-of-hues", giverId: "saffron", giverName: "Mixer Saffron", ask: "Can you collect 3 round stones by the paint path?", itemLabel: "round stones", itemId: "round-stone", need: 3, fact: "A round stone is a circle you can hold.", baked: "Saffron sorts the round stones from the square ones.", coins: 8 },
  { id: "big-pumpkins", placeId: "lab-of-elements", giverId: "pip", giverName: "Apprentice Pip", ask: "Can you collect 3 of the BIGGEST pumpkins in the patch?", itemLabel: "big pumpkins", itemId: "pumpkin-big", need: 3, acceptSize: "big", fact: "Pumpkins grow on vines along the ground.", baked: "Pip scoops the pumpkins for a warm soup.", coins: 8 },
  { id: "pinecones", placeId: "lab-of-elements", giverId: "pip", giverName: "Apprentice Pip", ask: "Can you collect 4 pinecones under the weather pines?", itemLabel: "pinecones", itemId: "pinecone", need: 4, fact: "Pinecones protect tiny seeds until they are ready.", baked: "Pip sets the pinecones by the window.", coins: 8 },
  { id: "town-berries", placeId: "safe-haven", giverId: "ivo", giverName: "Archivist Ivo", ask: "Can you collect 4 berries from the town bushes?", itemLabel: "berries", itemId: "berries", need: 4, fact: "Berries grow on bushes after the flowers.", baked: "Ivo stirs the berries into a small tart.", coins: 8 },
  { id: "market-honey", placeId: "market-of-coin", giverId: "nessa", giverName: "Stallkeeper Nessa", ask: "Can you collect 3 honey pots from the market hives?", itemLabel: "honey pots", itemId: "honey", need: 3, fact: "Bees make honey from flower nectar.", baked: "Nessa drizzles honey on bread.", coins: 8 },
  { id: "clock-stars", placeId: "archive-of-ages", giverId: "iona", giverName: "Archivist Iona", ask: "Can you collect 4 paper stars from the library oaks?", itemLabel: "paper stars", itemId: "paper-star", need: 4, fact: "People used stars to tell the time of year.", baked: "Iona hangs the stars above the clock.", coins: 8 },
  { id: "workshop-wood", placeId: "forge-of-code", giverId: "cog", giverName: "Tinkerer Cog", ask: "Can you collect 4 wood pieces from the workshop piles?", itemLabel: "wood pieces", itemId: "wood", need: 4, fact: "Wood comes from trees. We use fallen pieces, not a whole trunk.", baked: "Cog builds a small stool from the extra wood.", coins: 8, group: true },
];

export const GATHER_NODES: GatherNode[] = [
  { id: "apple-a", questId: "red-apples", x: SPAWN.x + 20, y: SPAWN.y + 70, source: "apple tree", itemId: "red-apple", color: "red" },
  { id: "apple-b", questId: "red-apples", x: SPAWN.x + 70, y: SPAWN.y + 100, source: "apple tree", itemId: "red-apple", color: "red" },
  { id: "apple-c", questId: "red-apples", x: SPAWN.x - 40, y: SPAWN.y + 110, source: "apple tree", itemId: "green-apple", color: "green" },
  { id: "apple-d", questId: "red-apples", x: SPAWN.x + 110, y: SPAWN.y + 60, source: "apple tree", itemId: "red-apple", color: "red" },
  ...nodeRow("chicken-eggs", "number-peaks", "coop", "egg"),
  ...nodeRow("wheat-bundles", "number-peaks", "wheat", "wheat"),
  ...nodeRow("blue-flowers", "grove-of-hearts", "flower patch", "blue-flower", "blue"),
  ...nodeRow("acorns", "grove-of-hearts", "oak tree", "acorn"),
  ...nodeRow("shiny-shells", "library-of-tongues", "sand", "shell"),
  ...nodeRow("pond-fish", "library-of-tongues", "pond", "fish"),
  ...nodeRow("red-leaves", "gallery-of-hues", "bush", "red-leaf", "red"),
  ...nodeRow("round-stones", "gallery-of-hues", "path", "round-stone"),
  ...nodeRow("big-pumpkins", "lab-of-elements", "pumpkin", "pumpkin-big", undefined, "big"),
  { id: "pump-small", questId: "big-pumpkins", ...spot("lab-of-elements", 40, 20), source: "pumpkin", itemId: "pumpkin-small", size: "small" as const },
  ...nodeRow("pinecones", "lab-of-elements", "pine", "pinecone"),
  ...nodeRow("town-berries", "safe-haven", "bush", "berries"),
  ...nodeRow("market-honey", "market-of-coin", "hive", "honey"),
  ...nodeRow("clock-stars", "archive-of-ages", "oak", "paper-star"),
  ...nodeRow("workshop-wood", "forge-of-code", "wood pile", "wood"),
];

function nodeRow(questId: string, placeId: string, source: string, itemId: string, color?: string, size?: "big"): GatherNode[] {
  return [0, 1, 2].map((index) => ({
    id: `${questId}-${index}`,
    questId,
    ...spot(placeId, -30 + index * 36, 20 + index * 14),
    source,
    itemId,
    color,
    size,
  }));
}

export function gatherQuest(id: string): GatherQuest | undefined {
  return GATHER_QUESTS.find((quest) => quest.id === id);
}
