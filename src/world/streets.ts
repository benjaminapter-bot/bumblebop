import type { RoadLine } from "./shopLots";

export function streetSignName(name: string): string {
  return name
    .replace(/\bAvenue\b/gi, "AVE")
    .replace(/\bBoulevard\b/gi, "BLVD")
    .replace(/\bParkway\b/gi, "PKWY")
    .replace(/\bCircle\b/gi, "CIR")
    .replace(/\bStreet\b/gi, "ST")
    .replace(/\bRoad\b/gi, "RD")
    .replace(/\bDrive\b/gi, "DR")
    .replace(/\bLane\b/gi, "LN")
    .replace(/\bCourt\b/gi, "CT")
    .replace(/\bPlace\b/gi, "PL")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

export function isMainRoad(name: string, rank: number): boolean {
  return rank >= 1 || /monroe|elmwood|winton/i.test(name);
}

export interface CrossingRoad {
  name: string;
  rank: number;
  tx: number;
  ty: number;
}

export interface Crossing {
  x: number;
  y: number;
  roads: CrossingRoad[];
}

/** Where two differently named streets meet. */
export function findCrossings(roads: RoadLine[]): Crossing[] {
  const named = roads.filter((road) => road.n && road.r !== 3);
  const hits: { x: number; y: number; roads: CrossingRoad[] }[] = [];
  for (let a = 0; a < named.length; a += 1) {
    for (let b = a + 1; b < named.length; b += 1) {
      if (named[a].n === named[b].n) continue;
      let best = 1.15;
      let point: { x: number; y: number; at: number[]; bt: number[] } | null = null;
      for (let i = 1; i < named[a].p.length; i += 1) {
        for (let j = 1; j < named[b].p.length; j += 1) {
          const [ax, ay] = named[a].p[i];
          const [bx, by] = named[b].p[j];
          const gap = Math.hypot(ax - bx, ay - by);
          if (gap < best) {
            best = gap;
            point = { x: (ax + bx) / 2, y: (ay + by) / 2, at: named[a].p[i - 1], bt: named[b].p[j - 1] };
          }
        }
      }
      if (!point) continue;
      const adx = point.x - point.at[0];
      const ady = point.y - point.at[1];
      const al = Math.hypot(adx, ady) || 1;
      const bdx = point.x - point.bt[0];
      const bdy = point.y - point.bt[1];
      const bl = Math.hypot(bdx, bdy) || 1;
      hits.push({
        x: point.x,
        y: point.y,
        roads: [
          { name: named[a].n, rank: named[a].r, tx: adx / al, ty: ady / al },
          { name: named[b].n, rank: named[b].r, tx: bdx / bl, ty: bdy / bl },
        ],
      });
    }
  }
  const clusters: Crossing[] = [];
  for (const hit of hits) {
    const cluster = clusters.find((entry) => Math.hypot(entry.x - hit.x, entry.y - hit.y) < 1.9);
    if (!cluster) {
      clusters.push({ x: hit.x, y: hit.y, roads: [...hit.roads] });
      continue;
    }
    cluster.x = (cluster.x + hit.x) / 2;
    cluster.y = (cluster.y + hit.y) / 2;
    for (const road of hit.roads) {
      if (!cluster.roads.some((have) => have.name === road.name)) cluster.roads.push(road);
    }
  }
  return clusters;
}
