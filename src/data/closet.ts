export type ClosetSlot = "hat" | "top" | "bottom" | "shoes" | "cape" | "glasses";

export interface ClosetItem {
  id: string;
  slot: ClosetSlot;
  name: string;
  color: string;
  level: number;
}

const row = (slot: ClosetSlot, items: [string, string, string, number][]): ClosetItem[] =>
  items.map(([id, name, color, level]) => ({ id, slot, name, color, level }));

export const CLOSET: ClosetItem[] = [
  ...row("hat", [
    ["flower-crown", "Flower crown", "#e07a8a", 1],
    ["sun-hat", "Sun hat", "#ffe08a", 1],
    ["bow", "Big bow", "#f3b6d0", 1],
    ["bunny-ears", "Bunny ears", "#f7c6d8", 2],
    ["star-clip", "Star clip", "#e2b143", 2],
    ["beret", "Beret", "#c9dff8", 3],
    ["party-hat", "Party hat", "#e7c6f5", 4],
  ]),
  ...row("top", [
    ["pink-tee", "Pink top", "#f3b6d0", 1],
    ["lavender-tee", "Lavender top", "#e7c6f5", 1],
    ["mint-tee", "Mint top", "#b7ead4", 1],
    ["sunny-tee", "Sunny top", "#ffe08a", 1],
    ["sky-tee", "Sky top", "#c9dff8", 2],
    ["coral-tee", "Coral top", "#f7c6b0", 2],
    ["star-tee", "Star top", "#fff7ef", 3],
  ]),
  ...row("bottom", [
    ["tutu", "Tutu", "#f7c6d8", 1],
    ["skirt", "Skirt", "#e7c6f5", 1],
    ["shorts", "Shorts", "#b7ead4", 1],
    ["pants", "Pants", "#7aa0c4", 1],
    ["overalls", "Overalls", "#6aa88a", 2],
    ["dress", "Dress", "#f3b6d0", 2],
    ["rainbow-skirt", "Rainbow skirt", "#ffe08a", 4],
  ]),
  ...row("shoes", [
    ["sneakers", "Sneakers", "#f7f4ee", 1],
    ["boots", "Boots", "#8a5a32", 1],
    ["sandals", "Sandals", "#e2b143", 1],
    ["mary-janes", "Mary Janes", "#e07a8a", 2],
    ["rain-boots", "Rain boots", "#7ec4d8", 2],
    ["ballet", "Ballet shoes", "#f3b6d0", 3],
  ]),
  ...row("cape", [
    ["fairy-wings", "Fairy wings", "#e7c6f5", 1],
    ["cape-pink", "Pink cape", "#f3b6d0", 1],
    ["cape-sky", "Sky cape", "#c9dff8", 2],
    ["cape-mint", "Mint cape", "#b7ead4", 2],
    ["butterfly", "Butterfly wings", "#ffe08a", 3],
    ["star-cape", "Star cape", "#d7a0e8", 4],
  ]),
  ...row("glasses", [
    ["round-glasses", "Round glasses", "#4a3560", 1],
    ["star-glasses", "Star glasses", "#e2b143", 1],
    ["sun-shades", "Sun shades", "#f7c6b0", 2],
    ["heart-frames", "Heart frames", "#e07a8a", 2],
    ["blue-frames", "Blue frames", "#7aa0c4", 3],
    ["flower-frames", "Flower frames", "#b7ead4", 3],
  ]),
];

export const CLOSET_BY_ID = Object.fromEntries(CLOSET.map((item) => [item.id, item]));
