export interface RoadLine {
  n: string;
  r: number;
  p: number[][];
}

export interface ShopPoint {
  n: string;
  x: number;
  y: number;
}

export interface ShopLot {
  n: string;
  x: number;
  y: number;
  yaw: number;
}

const SETBACK = 0.55;
const RADIUS = 0.28;

function nearestRoad(x: number, y: number, roads: RoadLine[]) {
  let best = { dist: 99, x, y, tx: 1, ty: 0, side: 1 };
  for (const road of roads) {
    if (road.r === 3) continue;
    for (let i = 1; i < road.p.length; i += 1) {
      const [x1, y1] = road.p[i - 1];
      const [x2, y2] = road.p[i];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2));
      const px = x1 + dx * t;
      const py = y1 + dy * t;
      const dist = Math.hypot(x - px, y - py);
      if (dist < best.dist) {
        const len = Math.hypot(dx, dy) || 1;
        const cross = dx * (y - py) - dy * (x - px);
        best = { dist, x: px, y: py, tx: dx / len, ty: dy / len, side: cross >= 0 ? 1 : -1 };
      }
    }
  }
  return best;
}

export function footprintsOverlap(lots: { x: number; y: number }[], radius = RADIUS) {
  for (let i = 0; i < lots.length; i += 1) {
    for (let j = i + 1; j < lots.length; j += 1) {
      if (Math.hypot(lots[i].x - lots[j].x, lots[i].y - lots[j].y) < radius * 2) return true;
    }
  }
  return false;
}

/**
 * Keep each shop on its real spot. If the point sits in the roadway, step it
 * onto the sidewalk on that same side. Never slide it along the street.
 */
export function placeShopLots(shops: ShopPoint[], roads: RoadLine[]): ShopLot[] {
  const placed: ShopLot[] = [];
  for (const shop of shops) {
    const road = nearestRoad(shop.x, shop.y, roads);
    const nx = -road.ty * road.side;
    const ny = road.tx * road.side;
    let x = shop.x;
    let y = shop.y;
    if (road.dist < 0.4) {
      x = road.x + nx * SETBACK;
      y = road.y + ny * SETBACK;
    }
    let guard = 0;
    while (placed.some((other) => Math.hypot(other.x - x, other.y - y) < RADIUS * 2) && guard < 3) {
      x += nx * 0.22;
      y += ny * 0.22;
      guard += 1;
    }
    placed.push({ n: shop.n, x, y, yaw: Math.atan2(-nx, -ny) });
  }
  return placed;
}

/** Join the three Twelve Corners roads into one line each that passes through the junction. */
export function joinJunction(roads: RoadLine[], center: { x: number; y: number }): RoadLine[] {
  const names = new Set(["Monroe Avenue", "Elmwood Avenue", "South Winton Road"]);
  const rest = roads.filter((road) => !names.has(road.n));
  const joined: RoadLine[] = [];
  for (const name of names) {
    const parts = roads.filter((road) => road.n === name).map((road) => road.p.map((point) => [...point]));
    if (!parts.length) continue;
    parts.sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]);
    const chain = parts.shift()!;
    const unused = [...parts];
    let grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < unused.length; i += 1) {
        const part = unused[i];
        const start = chain[0];
        const end = chain[chain.length - 1];
        const head = part[0];
        const tail = part[part.length - 1];
        const gaps = [
          { gap: Math.hypot(end[0] - head[0], end[1] - head[1]), reverse: false, atStart: false },
          { gap: Math.hypot(end[0] - tail[0], end[1] - tail[1]), reverse: true, atStart: false },
          { gap: Math.hypot(start[0] - tail[0], start[1] - tail[1]), reverse: false, atStart: true },
          { gap: Math.hypot(start[0] - head[0], start[1] - head[1]), reverse: true, atStart: true },
        ].sort((a, b) => a.gap - b.gap)[0];
        if (gaps.gap > 1.6) continue;
        const chosen = unused.splice(i, 1)[0];
        const ordered = gaps.reverse ? [...chosen].reverse() : chosen;
        if (gaps.atStart) chain.unshift(...ordered.slice(0, -1));
        else chain.push(...ordered.slice(1));
        grew = true;
        break;
      }
    }
    let closest = 99;
    let at = 0;
    for (let i = 1; i < chain.length; i += 1) {
      const [x1, y1] = chain[i - 1];
      const [x2, y2] = chain[i];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((center.x - x1) * dx + (center.y - y1) * dy) / len2));
      const gap = Math.hypot(center.x - (x1 + dx * t), center.y - (y1 + dy * t));
      if (gap < closest) {
        closest = gap;
        at = i;
      }
    }
    if (closest < 2.2 && closest > 0.05) chain.splice(at, 0, [center.x, center.y]);
    const rank = name === "South Winton Road" ? 1 : 2;
    joined.push({ n: name, r: rank, p: chain });
    for (const part of unused) joined.push({ n: name, r: rank, p: part });
  }
  return [...joined, ...rest];
}
