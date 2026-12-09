export interface Jar {
  goal: number;
  saved: number;
}

export const JAR_GOALS = [5, 10, 20] as const;
export const BAG_SLOTS = 20;

export function stackBag(items: string[]): { id: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const id of items) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts.entries()].map(([id, count]) => ({ id, count }));
}

export function addToBag(items: string[], id: string, cap = 40): { items: string[]; ok: boolean } {
  if (!/^[a-z0-9-]{1,32}$/.test(id) || items.length >= cap) return { items, ok: false };
  return { items: [...items, id], ok: true };
}

export function takeFromBag(items: string[], id: string): { items: string[]; ok: boolean } {
  const index = items.indexOf(id);
  if (index < 0) return { items, ok: false };
  return { items: items.filter((_, i) => i !== index), ok: true };
}

export function chooseGoal(goal: number): Jar | null {
  if (!(JAR_GOALS as readonly number[]).includes(goal)) return null;
  return { goal, saved: 0 };
}

export function depositJar(coins: number, jar: Jar, amount = 1): { ok: boolean; coins: number; jar: Jar; filled: boolean; error?: string } {
  if (jar.goal <= 0) return { ok: false, coins, jar, filled: false, error: "Pick a jar goal first." };
  if (jar.saved >= jar.goal) return { ok: false, coins, jar, filled: true, error: "The jar is full!" };
  const put = Math.min(Math.max(0, amount), coins, jar.goal - jar.saved);
  if (put <= 0) return { ok: false, coins, jar, filled: false, error: "You need a coin to drop in." };
  const saved = jar.saved + put;
  return { ok: true, coins: coins - put, jar: { ...jar, saved }, filled: saved >= jar.goal };
}

export function emptyJar(coins: number, jar: Jar): { coins: number; jar: Jar } {
  return { coins: coins + jar.saved, jar: { goal: 0, saved: 0 } };
}
