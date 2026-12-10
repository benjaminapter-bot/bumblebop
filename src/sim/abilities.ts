export const ABILITIES = [
  { id: "strike", name: "Strike", icon: "💥" },
  { id: "spark", name: "Spark", icon: "✨" },
  { id: "cheer", name: "Cheer", icon: "🙌" },
  { id: "help", name: "Help Up", icon: "🫶" },
  { id: "dodge", name: "Dodge", icon: "💨" },
  { id: "talk", name: "Talk", icon: "💬" },
  { id: "wave", name: "Wave", icon: "👋" },
  { id: "map", name: "Map", icon: "🗺️" },
  { id: "sheet", name: "Hero", icon: "🧒" },
] as const;

export type AbilityEffect =
  | { effect: "spark"; amount: number; speak: string; cooldown: number }
  | { effect: "cue"; speak: string; icon: string; cooldown: number }
  | { effect: "emote"; emote: string; speak?: string; cooldown: number }
  | { effect: "talk"; cooldown: number }
  | { effect: "dodge"; cooldown: number }
  | { effect: "open-map"; cooldown: number }
  | { effect: "open-sheet"; cooldown: number }
  | { effect: "none" };

export function castAbility(slot: number, targetDist: number | null, nearestDist: number | null, range = 48): AbilityEffect {
  const ability = ABILITIES[slot];
  if (!ability) return { effect: "none" };
  if (ability.id === "map") return { effect: "open-map", cooldown: 400 };
  if (ability.id === "sheet") return { effect: "open-sheet", cooldown: 400 };
  if (ability.id === "dodge") return { effect: "dodge", cooldown: 1100 };
  if (ability.id === "talk") return { effect: "talk", cooldown: 300 };
  if (ability.id === "wave") return { effect: "emote", emote: "wave", cooldown: 400 };
  if (ability.id === "cheer") return { effect: "emote", emote: "cheer", speak: "Yay!", cooldown: 700 };
  const dist = targetDist ?? nearestDist;
  const inRange = dist !== null && dist <= range;
  if (!inRange) return { effect: "cue", speak: "Get closer!", icon: "👟", cooldown: 450 };
  if (ability.id === "help") return { effect: "emote", emote: "cheer", speak: "Up you go!", cooldown: 700 };
  return { effect: "spark", amount: ability.id === "strike" ? 3 : 1, speak: "Spark!", cooldown: 900 };
}
