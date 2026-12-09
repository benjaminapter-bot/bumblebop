import { ACTORS } from "../world/map";
import type { Quest } from "../types";
import { questCoinReward } from "../shop/catalog";

export function turnInNpcId(quest: Quest): string {
  return quest.giverId;
}

export function turnInSpot(quest: Quest): { id: string; name: string; x: number; y: number } | undefined {
  const id = turnInNpcId(quest);
  return ACTORS.find((actor) => actor.id === id);
}

export function nearNpc(px: number, py: number, nx: number, ny: number, range = 56): boolean {
  return Math.hypot(px - nx, py - ny) <= range;
}

export function noteProgress(correctSoFar: number, addedCorrect: boolean, needed: number, status: string, finish = false): { correct: number; status: string } {
  if (status === "done") return { correct: correctSoFar, status };
  const correct = correctSoFar + (addedCorrect ? 1 : 0);
  if (status === "ready" || (finish && correct >= needed)) return { correct, status: "ready" };
  return { correct, status: "active" };
}

export function evaluateTurnIn(input: { status: string; near: boolean; reward: number }): { ok: boolean; gained: number; error?: string } {
  if (input.status === "done") return { ok: true, gained: 0 };
  if (input.status !== "ready") return { ok: false, gained: 0, error: "Finish the lesson first." };
  if (!input.near) return { ok: false, gained: 0, error: "Walk closer to the person with the golden question mark." };
  return { ok: true, gained: input.reward };
}

export function coinsForQuest(quest: Quest): number {
  return questCoinReward(!!quest.elite);
}

export type NpcMark = "!" | "?";

export function actorMark(input: { ready: boolean; offer: boolean }): NpcMark | "" {
  if (input.ready) return "?";
  if (input.offer) return "!";
  return "";
}

export function nearestMarked(
  px: number,
  py: number,
  points: { id: string; x: number; y: number; kind: NpcMark }[],
): { id: string; x: number; y: number; kind: NpcMark } | null {
  const questions = points.filter((point) => point.kind === "?");
  const pool = questions.length ? questions : points.filter((point) => point.kind === "!");
  let best: (typeof pool)[number] | null = null;
  let dist = Infinity;
  for (const point of pool) {
    const gap = Math.hypot(point.x - px, point.y - py);
    if (gap < dist) {
      dist = gap;
      best = point;
    }
  }
  return best;
}
