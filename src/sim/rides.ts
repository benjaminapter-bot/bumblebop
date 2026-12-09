export interface RideDef {
  id: string;
  name: string;
  level: number;
  speed: number;
  how: string;
}

export const RIDES: RideDef[] = [
  { id: "turtle", name: "Turtle", level: 3, speed: 1.28, how: "A calm turtle from the fair, or from level 3." },
  { id: "llama", name: "Llama", level: 5, speed: 1.4, how: "Unlocks at level 5." },
  { id: "cloud", name: "Fluffy Cloud", level: 10, speed: 1.55, how: "Unlocks at level 10." },
  { id: "dragon", name: "Baby Dragon", level: 1, speed: 1.5, how: "From the story, after you help the fog feel safe." },
  { id: "kart", name: "Friendship Kart", level: 1, speed: 1.35, how: "From a group quest at the town fair." },
];

export function rideUnlocked(ride: RideDef, level: number, flags: string[]): boolean {
  if (ride.id === "turtle") return level >= 3 || flags.includes("caught-fish") || flags.includes("fair-visit");
  if (ride.id === "dragon") return flags.includes("part:worry") || flags.includes("fog-helped");
  if (ride.id === "kart") return flags.includes("group-quest") || flags.includes("fair-visit");
  return level >= ride.level;
}

export function rideSpeed(id: string | null): number {
  return RIDES.find((ride) => ride.id === id)?.speed ?? 1;
}
