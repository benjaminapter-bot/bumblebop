export interface Line {
  id: string;
  speaker: string;
  portrait: string;
  text: string;
  next?: string;
  choices?: { label: string; next: string; flag?: string }[];
}

const lines: Line[] = [
  { id: "ivo-1", speaker: "Archivist Ivo", portrait: "ivo", text: "Welcome, scholar. I am Ivo. A Fog of Forgetting has been drifting over the realm, dimming names, numbers, and kindness.", next: "ivo-2" },
  { id: "ivo-2", speaker: "Archivist Ivo", portrait: "ivo", text: "It is not a monster you must hate. It is weather that feeds on rushed answers and unspoken feelings. We answer it by learning, and by staying gentle.", next: "ivo-3" },
  { id: "ivo-3", speaker: "Archivist Ivo", portrait: "ivo", text: "The Safe Haven behind me never storms. Rest, breathe, or write a feeling there whenever you need. The Grove of Hearts is west. The Number Peaks rise north.", choices: [
    { label: "I will start in the Grove.", next: "ivo-grove", flag: "met-ivo" },
    { label: "I will climb toward the Peaks.", next: "ivo-peaks", flag: "met-ivo" },
  ] },
  { id: "ivo-grove", speaker: "Archivist Ivo", portrait: "ivo", text: "Keeper Lumen will not rush you. A Worry Wisp there can be calmed, never fought.", next: "ivo-end" },
  { id: "ivo-peaks", speaker: "Archivist Ivo", portrait: "ivo", text: "Warden Bramble counts stones when the fog makes him nervous. He will be glad of company.", next: "ivo-end" },
  { id: "ivo-end", speaker: "Archivist Ivo", portrait: "ivo", text: "Walk with the keys or the stick. Press E, or the Talk button, when you stand beside someone. This practice is not a replacement for a counselor. If life feels too heavy, tell a trusted adult." },
  { id: "lumen-1", speaker: "Keeper Lumen", portrait: "lumen", text: "You made it through the grass. However you feel right now is allowed here.", next: "lumen-2" },
  { id: "lumen-2", speaker: "Keeper Lumen", portrait: "lumen", text: "The fog steals words for feelings first. If we can name them, and breathe, the rest of the realm gets easier to remember.", choices: [
    { label: "Show me the first lesson.", next: "lumen-quest", flag: "met-lumen" },
    { label: "I need a quieter minute.", next: "lumen-quiet", flag: "met-lumen" },
  ] },
  { id: "lumen-quest", speaker: "Keeper Lumen", portrait: "lumen", text: "Then let us name the weather inside. After that, the box breath, and then how to hear a friend." },
  { id: "lumen-quiet", speaker: "Keeper Lumen", portrait: "lumen", text: "The breathing stone in the Haven will wait. So will I. Come back when you want a lesson, not a test of toughness." },
  { id: "sol-1", speaker: "Guide Sol", portrait: "sol", text: "The Storm Heart is loud because it is scared it will last forever. We do not shout it down. We dodge its gusts and answer kindly.", next: "sol-2", },
  { id: "sol-2", speaker: "Guide Sol", portrait: "sol", text: "If you fall, a friend can help you up. If you are alone, breathe. Neither one is failing." },
  { id: "bramble-1", speaker: "Warden Bramble", portrait: "bramble", text: "Fog on the counts again. I tap stones so I remember which step is next. You can walk the lessons with me.", next: "bramble-2" },
  { id: "bramble-2", speaker: "Warden Bramble", portrait: "bramble", text: "Up the ridge, Sage Quillan keeps the wyrm. She asks harder questions, but she never mocks a wrong step. There are lanterns on the lower path if you want a small puzzle first.", choices: [
    { label: "I am ready for a lesson.", next: "bramble-ready", flag: "met-bramble" },
    { label: "Tell me why the fog cares about numbers.", next: "bramble-why", flag: "met-bramble" },
  ] },
  { id: "bramble-why", speaker: "Warden Bramble", portrait: "bramble", text: "Because a forgotten measure becomes a broken bridge. Ratios, shapes, the size of a fair share — people live inside those ideas." },
  { id: "bramble-ready", speaker: "Warden Bramble", portrait: "bramble", text: "Good. We will start with stones you can hold." },
  { id: "quillan-1", speaker: "Sage Quillan", portrait: "quillan", text: "The Prime Wyrm coils where proofs fray. Dodge her rings. A true answer opens a quiet heartbeat where your strike can land.", next: "quillan-2" },
  { id: "quillan-2", speaker: "Sage Quillan", portrait: "quillan", text: "I used to snap at wrong answers. The fog grew every time I did. So now we try again, without shame." },
];

const byId = Object.fromEntries(lines.map((line) => [line.id, line]));

export function lineById(id: string): Line | undefined {
  return byId[id];
}

export function openingFor(actorId: string, flags: string[]): string | null {
  if (actorId === "ivo") return flags.includes("met-ivo") ? "ivo-end" : "ivo-1";
  if (actorId === "lumen") return flags.includes("met-lumen") ? "lumen-quest" : "lumen-1";
  if (actorId === "sol") return "sol-1";
  if (actorId === "bramble") return flags.includes("met-bramble") ? "bramble-ready" : "bramble-1";
  if (actorId === "quillan") return "quillan-1";
  return null;
}

export function genericFogLine(name: string): Line {
  return {
    id: `${name}-fog`,
    speaker: name,
    portrait: name.toLowerCase().split(" ").pop() ?? "ivo",
    text: `${name} looks toward the pale drift. "The Fog of Forgetting is thinning where people still practice. I can teach you, if you want the next lesson."`,
  };
}
