export interface Line {
  id: string;
  speaker: string;
  portrait: string;
  text: string;
  next?: string;
  choices?: { label: string; next: string; flag?: string }[];
}

const lines: Line[] = [
  { id: "ivo-1", speaker: "Archivist Ivo", portrait: "ivo", text: "Hi. I am Ivo. Buzz-notes blew out of the Bumblebop Hive. Flowers are sleepy until the notes come home.", next: "ivo-2" },
  { id: "ivo-2", speaker: "Archivist Ivo", portrait: "ivo", text: "Lost sprites dropped the notes in the grass. Finish a job and a note hums back.", next: "ivo-3" },
  { id: "ivo-3", speaker: "Archivist Ivo", portrait: "ivo", text: "The town square is safe. The forest is west. The apple farm is north.", choices: [
    { label: "I will go to the forest.", next: "ivo-grove", flag: "met-ivo" },
    { label: "I will go to the apples.", next: "ivo-peaks", flag: "met-ivo" },
  ] },
  { id: "ivo-grove", speaker: "Archivist Ivo", portrait: "ivo", text: "Keeper Lumen has a lost sprite nearby. Walk up and press F.", next: "ivo-end" },
  { id: "ivo-peaks", speaker: "Archivist Ivo", portrait: "ivo", text: "Farmer Nia needs red apples. Dot lost them.", next: "ivo-end" },
  { id: "ivo-end", speaker: "Archivist Ivo", portrait: "ivo", text: "Press F when you stand next to someone. Your game stays on this device until a grown-up saves it." },
  { id: "lumen-1", speaker: "Keeper Lumen", portrait: "lumen", text: "You found the trees. Petal lost the blue flowers.", next: "lumen-2" },
  { id: "lumen-2", speaker: "Keeper Lumen", portrait: "lumen", text: "Pick the flowers and bring them back. A buzz-note comes with them.", choices: [
    { label: "Show me the job.", next: "lumen-quest", flag: "met-lumen" },
    { label: "I will look around first.", next: "lumen-quiet", flag: "met-lumen" },
  ] },
  { id: "lumen-quest", speaker: "Keeper Lumen", portrait: "lumen", text: "Blue flowers, then acorns. The sprites stay by the path." },
  { id: "lumen-quiet", speaker: "Keeper Lumen", portrait: "lumen", text: "The bench in town puts hearts back. Press F when you want the job." },
  { id: "sol-1", speaker: "Guide Sol", portrait: "sol", text: "The big wind boss throws rings. Step out of the red circle, then answer.", next: "sol-2" },
  { id: "sol-2", speaker: "Guide Sol", portrait: "sol", text: "A friend on the other plate makes the door open faster." },
  { id: "bramble-1", speaker: "Warden Bramble", portrait: "bramble", text: "I count stones so I do not lose the path. You can do the counting jobs with me.", next: "bramble-2" },
  { id: "bramble-2", speaker: "Warden Bramble", portrait: "bramble", text: "Sage Quillan has a bigger number job up the hill. There is a lantern puzzle on the low path.", choices: [
    { label: "I want a counting job.", next: "bramble-ready", flag: "met-bramble" },
    { label: "Why do the numbers matter?", next: "bramble-why", flag: "met-bramble" },
  ] },
  { id: "bramble-why", speaker: "Warden Bramble", portrait: "bramble", text: "A missed count can make a bridge too short. We count, then we build." },
  { id: "bramble-ready", speaker: "Warden Bramble", portrait: "bramble", text: "We start with stones you can hold." },
  { id: "quillan-1", speaker: "Sage Quillan", portrait: "quillan", text: "The number boss makes rings. Dodge, then pick the right answer. A right answer hits.", next: "quillan-2" },
  { id: "quillan-2", speaker: "Sage Quillan", portrait: "quillan", text: "A miss does not take your coins. Try the next one." },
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
    text: `${name} points at a yellow mark. "I have a job. Press the button when you want it."`,
  };
}
