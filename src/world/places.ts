import { REGIONS } from "./map";

export type PlaceKind = "village" | "town" | "city";

export interface Place {
  id: string;
  name: string;
  kind: PlaceKind;
  icon: string;
  level: number;
  blurb: string;
  x: number;
  y: number;
}

/** Kid-facing names for the connected map. Quest ids stay on the old regions. */
const ROLE: Record<string, Omit<Place, "id" | "x" | "y">> = {
  "safe-haven": { name: "Meadow Town", kind: "town", icon: "🏠", level: 1, blurb: "Shop, trainers, and the town square." },
  "grove-of-hearts": { name: "Forest Village", kind: "village", icon: "🌲", level: 1, blurb: "Tall trees, paths, and lost sprites." },
  "number-peaks": { name: "Apple Farm", kind: "village", icon: "🍎", level: 2, blurb: "Counting, seeds, and big red apples." },
  "gallery-of-hues": { name: "Color Village", kind: "village", icon: "🎨", level: 2, blurb: "Paint, patterns, and mixing colors." },
  "library-of-tongues": { name: "Harbor Village", kind: "village", icon: "🐟", level: 3, blurb: "Letters, boats, and fish." },
  "lab-of-elements": { name: "Weather Village", kind: "village", icon: "🌤️", level: 3, blurb: "Sun, rain, plants, and animals." },
  "market-of-coin": { name: "Market Street", kind: "town", icon: "🧺", level: 2, blurb: "Sharing, turns, and more or less." },
  "archive-of-ages": { name: "Clock City", kind: "city", icon: "🏛️", level: 4, blurb: "A library, clocks, and busy streets." },
  "forge-of-code": { name: "Workshop City", kind: "city", icon: "🔧", level: 5, blurb: "Tools, robots, and building." },
};

export const PLACES: Place[] = REGIONS.map((region) => {
  const role = ROLE[region.id];
  const tile = 16;
  return {
    id: region.id,
    name: role?.name ?? region.name,
    kind: role?.kind ?? "village",
    icon: role?.icon ?? "📍",
    level: role?.level ?? 1,
    blurb: role?.blurb ?? region.name,
    x: (region.x + region.w / 2) * tile,
    y: (region.y + region.h / 2) * tile,
  };
});

export function placeAt(x: number, y: number): Place | undefined {
  const tile = 16;
  const region = REGIONS.find((box) => x >= box.x * tile && y >= box.y * tile && x < (box.x + box.w) * tile && y < (box.y + box.h) * tile);
  return region ? PLACES.find((place) => place.id === region.id) : undefined;
}
