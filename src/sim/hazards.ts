export interface Hazard {
  id: number;
  x: number;
  y: number;
  r: number;
  phase: "warn" | "hit";
}

function rand(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export function hazardsAt(elapsedMs: number, seed: number, pace = 1): Hazard[] {
  const step = Math.round(1700 * pace);
  const latest = Math.floor(elapsedMs / step);
  const hazards: Hazard[] = [];
  for (let i = Math.max(0, latest - 3); i <= latest; i += 1) {
    const age = elapsedMs - i * step;
    if (age < 0 || age > 1500 * pace) continue;
    const roll = rand(seed + i * 17);
    const roll2 = rand(seed + i * 29 + 3);
    hazards.push({
      id: i,
      x: 70 + roll * 300,
      y: 60 + roll2 * 200,
      r: (26 + roll * 16) * (pace > 1 ? 1.55 : 1),
      phase: age < 900 * pace ? "warn" : "hit",
    });
  }
  return hazards;
}

export function hazardHits(x: number, y: number, radius: number, hazards: Hazard[], already: number[]): number[] {
  const fresh: number[] = [];
  for (const hazard of hazards) {
    if (hazard.phase !== "hit" || already.includes(hazard.id)) continue;
    const dx = x - hazard.x;
    const dy = y - hazard.y;
    if (Math.hypot(dx, dy) < hazard.r + radius) fresh.push(hazard.id);
  }
  return fresh;
}
