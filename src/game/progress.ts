/** Modest curve. Level 2 arrives after a couple of first-try answers. Cap is 20. */
export function levelForXp(xp: number): number {
  let level = 1;
  let left = Math.max(0, Math.floor(xp));
  let need = 30;
  while (level < 20 && left >= need) {
    left -= need;
    level += 1;
    need += 12;
  }
  return level;
}

export function xpToNextLevel(xp: number): { have: number; need: number } {
  let level = 1;
  let left = Math.max(0, Math.floor(xp));
  let need = 30;
  while (level < 20 && left >= need) {
    left -= need;
    level += 1;
    need += 12;
  }
  if (level >= 20) return { have: need, need };
  return { have: left, need };
}

export function xpForAnswer(firstTry: boolean): number {
  return firstTry ? 25 : 12;
}

export const XP_QUEST = 40;
export const XP_PRACTICE = 15;
