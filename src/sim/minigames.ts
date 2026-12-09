export function fishingBite(meter: number): boolean {
  return meter >= 0.42 && meter <= 0.58;
}

export function fishCaught(kind: number): { name: string; fact: string; material: string } {
  const fish = [
    { name: "One sunfish", fact: "A sunfish likes warm, calm water.", material: "fish" },
    { name: "Two minnows", fact: "Count them: one, two. Minnows swim in groups.", material: "fish" },
    { name: "A turtle friend", fact: "Turtles breathe air and live near water.", material: "fish" },
  ];
  return fish[Math.abs(kind) % fish.length];
}

export function tomatoCatch(basket: number, tomato: number, rotten: boolean): number {
  const caught = Math.abs(basket - tomato) < 0.18;
  if (!caught) return 0;
  return rotten ? -1 : 1;
}

export function popMatch(target: string, choice: string): boolean {
  return target === choice;
}

export function memoryPair(a: string, b: string): boolean {
  return a.length > 0 && a === b;
}

export function miniReward(): { coins: number; xp: number } {
  return { coins: 0, xp: 12 };
}
