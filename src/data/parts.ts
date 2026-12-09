/** Boss lines shown after a fight. Short adventure words. */

export interface Protector {
  questId: string;
  name: string;
  fear: string;
  thanks: string;
}

export const PROTECTORS: Protector[] = [
  { questId: "math-boss", name: "Veyra", fear: "The numbers got mixed up.", thanks: "You put them in order. I can rest." },
  { questId: "lang-boss", name: "Sable", fear: "The words spilled everywhere.", thanks: "You lined the words back up." },
  { questId: "art-boss", name: "The Living Canvas", fear: "The pictures would not sit still.", thanks: "You looked. The room holds still." },
  { questId: "sci-boss", name: "The Chimera", fear: "I kept changing shape.", thanks: "You named the change. I can settle." },
  { questId: "hist-boss", name: "The Date Keeper", fear: "The years got shuffled.", thanks: "You put the stories back." },
  { questId: "econ-boss", name: "The Hoarder", fear: "I grabbed every coin.", thanks: "You showed me sharing works." },
  { questId: "code-boss", name: "The Logic Golem", fear: "I got stuck on a step.", thanks: "Clear steps help. Thank you." },
  { questId: "heart-boss", name: "The Wind Boss", fear: "I blew the notes off the path.", thanks: "You stepped out of the rings. The wind drops." },
];

export function protectorFor(questId: string): Protector | undefined {
  return PROTECTORS.find((protector) => protector.questId === questId);
}
