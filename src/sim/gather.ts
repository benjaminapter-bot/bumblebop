import type { GatherNode, GatherQuest } from "../data/gathers";

export const GATHER_RESPAWN_MS = 8000;

export function tryGather(node: GatherNode, quest: GatherQuest, now: number, readyAt: number): { ok: boolean; note: string; readyAt: number } {
  if (now < readyAt) return { ok: false, note: "This one needs a moment. It will sparkle again.", readyAt };
  if (quest.acceptColor && node.color && node.color !== quest.acceptColor) {
    return { ok: false, note: `That one is ${node.color}. We need ${quest.acceptColor}.`, readyAt };
  }
  if (quest.acceptSize === "big" && node.size === "small") {
    return { ok: false, note: "That pumpkin is smaller. Look for a bigger one.", readyAt };
  }
  return { ok: true, note: `A ${quest.itemLabel.slice(0, -1) || quest.itemLabel} pops out.`, readyAt: now + GATHER_RESPAWN_MS };
}

export function afterPickup(have: number, quest: GatherQuest): { have: number; ready: boolean; speak: string; halfway: string | null } {
  const next = have + 1;
  const halfwayAt = Math.ceil(quest.need / 2);
  const halfway = next === halfwayAt ? `You have ${next}. You need ${quest.need}. How many more? ${quest.need - next}.` : null;
  const ready = next >= quest.need;
  const speak = ready ? `${quest.need} of ${quest.need} ${quest.itemLabel}. Go back to ${quest.giverName}.` : `${next} of ${quest.need} ${quest.itemLabel}.`;
  return { have: next, ready, speak, halfway };
}

export function partyBasket(counts: number[]): number {
  return counts.reduce((sum, count) => sum + count, 0);
}

export function turnInGather(have: number, quest: GatherQuest, near: boolean): { ok: boolean; coins: number; error?: string } {
  if (!near) return { ok: false, coins: 0, error: "Walk up to the person with the golden question mark." };
  if (have < quest.need) return { ok: false, coins: 0, error: `You have ${have} of ${quest.need}.` };
  return { ok: true, coins: quest.coins };
}
