export type WearSlot = "hat" | "cape" | "shirt" | "glasses" | "pack" | "pet";

export interface ShopItem {
  id: string;
  name: string;
  kind: "wear" | "home";
  slot?: WearSlot;
  price: number;
  blurb: string;
  color?: string;
  /** Crafted from a profession. Not sold. */
  craft?: boolean;
  /** Level required before this gift can be bought. */
  level?: number;
}

export const SHOP: ShopItem[] = [
  { id: "shirt-red", name: "Red shirt", kind: "wear", slot: "shirt", price: 6, blurb: "A bright red top.", color: "#c44b4b" },
  { id: "shirt-blue", name: "Blue shirt", kind: "wear", slot: "shirt", price: 6, blurb: "A calm blue top.", color: "#3d6fbf" },
  { id: "shirt-sun", name: "Sunny shirt", kind: "wear", slot: "shirt", price: 6, blurb: "Yellow like a dandelion.", color: "#e2b143" },
  { id: "glasses", name: "Round glasses", kind: "wear", slot: "glasses", price: 8, blurb: "For looking closely." },
  { id: "cap-prop", name: "Propeller cap", kind: "wear", slot: "hat", price: 10, blurb: "The propeller spins when you walk." },
  { id: "ears-bunny", name: "Bunny ears", kind: "wear", slot: "hat", price: 12, blurb: "Soft ears. No hopping required." },
  { id: "hat-wizard", name: "Wizard hat", kind: "wear", slot: "hat", price: 14, blurb: "A tall friendly hat." },
  { id: "cape", name: "Star cape", kind: "wear", slot: "cape", price: 12, blurb: "It swishes behind you." },
  { id: "pack", name: "Backpack", kind: "wear", slot: "pack", price: 10, blurb: "Room for a snack and a book." },
  { id: "crown", name: "Kind crown", kind: "wear", slot: "hat", price: 18, blurb: "For sharing, not for bossing.", level: 4 },
  { id: "pet-pup", name: "Puppy", kind: "wear", slot: "pet", price: 16, blurb: "A puppy who follows your heels." },
  { id: "pet-kit", name: "Kitten", kind: "wear", slot: "pet", price: 16, blurb: "A kitten who follows you." },
  { id: "pet-dragon", name: "Baby dragon", kind: "wear", slot: "pet", price: 20, blurb: "A tiny dragon. It only giggles.", level: 5 },
  { id: "craft-tomato", name: "Tomato basket", kind: "home", price: 0, craft: true, blurb: "Tomatoes you grew." },
  { id: "craft-bread", name: "Bread loaf", kind: "home", price: 0, craft: true, blurb: "Bread you baked." },
  { id: "craft-stool", name: "Small stool", kind: "home", price: 0, craft: true, blurb: "A stool you measured and built." },
  { id: "craft-robot", name: "Toy robot", kind: "home", price: 0, craft: true, blurb: "A robot you programmed." },
  { id: "craft-fish", name: "Clay fish", kind: "home", price: 0, craft: true, blurb: "A fish you studied." },
  { id: "craft-paint", name: "Paint card", kind: "home", price: 0, craft: true, blurb: "Colors you mixed." },
  { id: "rug", name: "Round rug", kind: "home", price: 4, blurb: "Soft under your feet." },
  { id: "poster", name: "Star poster", kind: "home", price: 6, blurb: "A picture for the wall." },
  { id: "plant", name: "Potted plant", kind: "home", price: 6, blurb: "A leafy friend." },
  { id: "lamp", name: "Cozy lamp", kind: "home", price: 8, blurb: "A warm little light." },
  { id: "chest", name: "Toy chest", kind: "home", price: 10, blurb: "Blocks live in here." },
  { id: "shelf", name: "Trophy shelf", kind: "home", price: 10, blurb: "A shelf for tiny prizes." },
  { id: "garden", name: "Tomato patch", kind: "home", price: 10, blurb: "Three red tomatoes." },
  { id: "bed", name: "Little bed", kind: "home", price: 12, blurb: "A place to pretend to nap." },
  { id: "pet-bed", name: "Pet bed", kind: "home", price: 8, blurb: "A soft bed for a puppy, kitten, or tiny dragon." },
  { id: "tank", name: "Fish tank", kind: "home", price: 14, blurb: "One orange fish swims inside." },
  { id: "kind-cap", name: "Kindness cap", kind: "wear", slot: "hat", price: 0, craft: true, blurb: "A soft cap from the Kind Friend badge." },
  { id: "streak-star", name: "Streak star", kind: "wear", slot: "hat", price: 0, craft: true, blurb: "A little star from five brave first tries." },
];

export const SHOP_BY_ID: Record<string, ShopItem> = Object.fromEntries(SHOP.map((item) => [item.id, item]));

export interface Outfit {
  hat?: string;
  cape?: string;
  shirt?: string;
  glasses?: string;
  pack?: string;
  pet?: string;
}

export interface PlacedItem {
  id: string;
  itemId: string;
  x: number;
  z: number;
  rot: number;
}

export function questCoinReward(elite: boolean): number {
  return elite ? 16 : 10;
}

export function grantCoins(already: boolean, correct: boolean, amount: number): number {
  if (!correct || already) return 0;
  return amount;
}

export function tryPurchase(coins: number, owned: string[], itemId: string, level = 1): { ok: boolean; coins: number; error?: string } {
  const item = SHOP_BY_ID[itemId];
  if (!item || item.craft || item.price <= 0) return { ok: false, coins, error: "That gift is not for sale." };
  if (item.level && level < item.level) return { ok: false, coins, error: `This unlocks at level ${item.level}.` };
  if (owned.includes(itemId)) return { ok: false, coins, error: "You already have this." };
  if (coins < item.price) return { ok: false, coins, error: "Save a few more coins." };
  return { ok: true, coins: coins - item.price };
}

export const WALL_COLORS = ["#ffe4f2", "#e7fff4", "#fff4d6", "#efe4ff", "#e7f4ff", "#fff7ef"];
export const FLOOR_COLORS = ["#f3d2a8", "#d7ecc8", "#f7c6d8", "#d5e4f5", "#efe6ff"];

export interface HouseStyle {
  wall: string;
  floor: string;
}

export const DEFAULT_HOUSE: HouseStyle = { wall: "#fff7ef", floor: "#f3d2a8" };

export function cleanHouseStyle(value: unknown): HouseStyle {
  const raw = (value ?? {}) as Partial<HouseStyle>;
  return {
    wall: WALL_COLORS.includes(raw.wall ?? "") ? raw.wall! : DEFAULT_HOUSE.wall,
    floor: FLOOR_COLORS.includes(raw.floor ?? "") ? raw.floor! : DEFAULT_HOUSE.floor,
  };
}

export function moveHomeItem(items: PlacedItem[], id: string, x: number, z: number): PlacedItem[] {
  return items.map((item) => (item.id === id ? { ...item, x, z } : item));
}

export function sanitizeHome(items: PlacedItem[], owned: string[]): PlacedItem[] {
  const seen = new Set<string>();
  const clean: PlacedItem[] = [];
  for (const item of items) {
    if (!item || seen.has(item.id) || clean.length >= 24) continue;
    const shop = SHOP_BY_ID[item.itemId];
    if (!shop || shop.kind !== "home" || !owned.includes(item.itemId)) continue;
    if (!Number.isFinite(item.x) || !Number.isFinite(item.z)) continue;
    seen.add(item.id);
    clean.push({
      id: String(item.id).slice(0, 40),
      itemId: item.itemId,
      x: Math.max(48, Math.min(200, item.x)),
      z: Math.max(48, Math.min(168, item.z)),
      rot: ((Math.round(item.rot) % 4) + 4) % 4,
    });
  }
  return clean;
}

export function equipOwned(current: Outfit, owned: string[], slot: WearSlot, itemId: string | null): Outfit {
  const next = { ...current };
  if (!itemId) {
    delete next[slot];
    return next;
  }
  const item = SHOP_BY_ID[itemId];
  if (!item || item.kind !== "wear" || item.slot !== slot || !owned.includes(itemId)) return current;
  next[slot] = itemId;
  return next;
}
