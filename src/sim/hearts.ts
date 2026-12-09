export const MAX_HEARTS = 4;
export const HEART_REGEN_MS = 8000;

export const SLEEPY_LINE = "Oops! Everybody gets tired sometimes. Let's take a deep breath and try again!";

export interface AttemptBag {
  coins: number;
  xp: number;
  level: number;
  items: string[];
  hearts: number;
  tries: number;
}

/** A hazard or boss telegraph. Wrong quiz answers must not call this. */
export function loseHeart(hearts: number, protectedNow: boolean): { hearts: number; sleepy: boolean } {
  if (protectedNow) return { hearts, sleepy: false };
  const next = Math.max(0, hearts - 1);
  return { hearts: next, sleepy: next === 0 };
}

export function heartsAfterWrongAnswer(hearts: number): number {
  return hearts;
}

export function wakeUp(): { hearts: number; line: string } {
  return { hearts: MAX_HEARTS, line: SLEEPY_LINE };
}

export function regenHeart(hearts: number, calmMs: number): { hearts: number; resetClock: boolean } {
  if (hearts >= MAX_HEARTS || calmMs < HEART_REGEN_MS) return { hearts, resetClock: false };
  return { hearts: hearts + 1, resetClock: true };
}

export function eatOrRest(hearts: number, amount = 1): number {
  return Math.min(MAX_HEARTS, hearts + amount);
}

/** Losing only adds a try. Coins, items, XP, and level stay. */
export function noteFailure(attempt: AttemptBag): AttemptBag {
  return { ...attempt, tries: attempt.tries + 1, hearts: MAX_HEARTS };
}

export function persistenceBadge(tries: number, won: boolean): boolean {
  return won && tries >= 1;
}

export function challengeFailed(elapsedMs: number, limitMs: number, finished: boolean): boolean {
  return !finished && elapsedMs > limitMs;
}
