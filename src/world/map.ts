import { QUEST_BY_ID } from "../data/quests";
import { ZONES } from "../data/zones";
import townData from "./brighton.json";

export const TILE = 16;
export const MAP_W = 110;
export const MAP_H = 78;

export type Tile =
  | "grass"
  | "path"
  | "water"
  | "snow"
  | "rock"
  | "tree"
  | "book"
  | "lab"
  | "market"
  | "forge"
  | "grove"
  | "haven"
  | "gallery"
  | "flower"
  | "bridge"
  | "road"
  | "park"
  | "yard";

const SOLID = new Set<Tile>(["water", "tree", "rock"]);

export interface RegionBox {
  id: string;
  name: string;
  floor: Tile;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const REGIONS: RegionBox[] = [
  { id: "safe-haven", name: "Safe Haven", floor: "haven", x: 46, y: 32, w: 18, h: 14 },
  { id: "grove-of-hearts", name: "Grove of Hearts", floor: "grove", x: 22, y: 30, w: 20, h: 16 },
  { id: "number-peaks", name: "Number Peaks", floor: "snow", x: 44, y: 6, w: 22, h: 18 },
  { id: "library-of-tongues", name: "Library of Tongues", floor: "book", x: 6, y: 14, w: 18, h: 14 },
  { id: "archive-of-ages", name: "Archive of Ages", floor: "path", x: 70, y: 30, w: 18, h: 14 },
  { id: "lab-of-elements", name: "Lab of Elements", floor: "lab", x: 78, y: 8, w: 20, h: 16 },
  { id: "gallery-of-hues", name: "Gallery of Hues", floor: "gallery", x: 8, y: 52, w: 18, h: 14 },
  { id: "market-of-coin", name: "Market of Coin", floor: "market", x: 44, y: 56, w: 20, h: 14 },
  { id: "forge-of-code", name: "Forge of Code", floor: "forge", x: 74, y: 54, w: 20, h: 14 },
];

export const SPAWN = { x: townData.center.x * TILE + 8, y: townData.center.y * TILE + 8 };

function hash(x: number, y: number): number {
  return Math.abs((x * 73 + y * 151 + 19) % 97);
}

function paintRect(tiles: Tile[], box: RegionBox) {
  for (let y = box.y; y < box.y + box.h; y += 1) {
    for (let x = box.x; x < box.x + box.w; x += 1) {
      tiles[y * MAP_W + x] = box.floor;
    }
  }
}

function carve(tiles: Tile[], x0: number, y0: number, x1: number, y1: number) {
  let x = x0;
  let y = y0;
  const step = (a: number, b: number) => (a === b ? 0 : a < b ? 1 : -1);
  while (x !== x1 || y !== y1) {
    if (x >= 2 && y >= 2 && x < MAP_W - 2 && y < MAP_H - 2) tiles[y * MAP_W + x] = "path";
    if (x !== x1) x += step(x, x1);
    else y += step(y, y1);
  }
}

function build(): Tile[] {
  const tiles = Array.from({ length: MAP_W * MAP_H }, () => "grass" as Tile);
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      if (x < 2 || y < 2 || x >= MAP_W - 2 || y >= MAP_H - 2) tiles[y * MAP_W + x] = "water";
    }
  }
  for (const region of REGIONS) paintRect(tiles, region);
  const haven = REGIONS[0];
  const center = (box: RegionBox) => ({ x: box.x + Math.floor(box.w / 2), y: box.y + Math.floor(box.h / 2) });
  const h = center(haven);
  for (const region of REGIONS) {
    if (region.id === "safe-haven") continue;
    const c = center(region);
    carve(tiles, h.x, h.y, c.x, c.y);
  }
  carve(tiles, center(REGIONS[2]).x, center(REGIONS[2]).y, center(REGIONS[5]).x, center(REGIONS[5]).y);
  for (let y = 3; y < MAP_H - 3; y += 1) {
    for (let x = 3; x < MAP_W - 3; x += 1) {
      const tile = tiles[y * MAP_W + x];
      if (tile === "snow" && hash(x, y) % 11 === 0) tiles[y * MAP_W + x] = "rock";
      if (tile === "grove" && hash(x, y) % 7 === 0) tiles[y * MAP_W + x] = "flower";
    }
  }
  paintTown(tiles);
  return tiles;
}

function stamp(tiles: Tile[], x: number, y: number, radius: number, tile: Tile) {
  const r2 = radius * radius;
  for (let iy = Math.max(2, Math.floor(y - radius)); iy < Math.min(MAP_H - 2, Math.ceil(y + radius)); iy += 1) {
    for (let ix = Math.max(2, Math.floor(x - radius)); ix < Math.min(MAP_W - 2, Math.ceil(x + radius)); ix += 1) {
      if ((ix + 0.5 - x) ** 2 + (iy + 0.5 - y) ** 2 > r2) continue;
      const index = iy * MAP_W + ix;
      if (tile === "road" && tiles[index] === "water") tiles[index] = "bridge";
      else if (tiles[index] !== "water" || tile === "water") tiles[index] = tile;
    }
  }
}

function fillPoly(tiles: Tile[], pts: number[][], tile: Tile) {
  if (pts.length < 3) return;
  const ys = pts.map((point) => point[1]);
  const y0 = Math.max(2, Math.floor(Math.min(...ys)));
  const y1 = Math.min(MAP_H - 2, Math.ceil(Math.max(...ys)));
  for (let y = y0; y < y1; y += 1) {
    const spans: number[] = [];
    for (let i = 0; i < pts.length; i += 1) {
      const [x1, yy1] = pts[i];
      const [x2, yy2] = pts[(i + 1) % pts.length];
      if ((yy1 <= y && y < yy2) || (yy2 <= y && y < yy1)) {
        if (yy2 !== yy1) spans.push(x1 + ((y - yy1) * (x2 - x1)) / (yy2 - yy1));
      }
    }
    spans.sort((a, b) => a - b);
    for (let i = 0; i + 1 < spans.length; i += 2) {
      for (let x = Math.max(2, Math.floor(spans[i])); x < Math.min(MAP_W - 2, Math.ceil(spans[i + 1])); x += 1) {
        tiles[y * MAP_W + x] = tile;
      }
    }
  }
}

function paintTown(tiles: Tile[]) {
  for (const park of townData.parks) fillPoly(tiles, park.p, "park");
  for (const water of townData.water) {
    if (water.k === "canal" || water.k === "water") fillPoly(tiles, water.p, "water");
  }
  for (const road of townData.roads) {
    const radius = road.r === 2 ? 0.9 : road.r === 1 ? 0.65 : road.r === 3 ? 0.3 : 0.42;
    const tile: Tile = road.r === 3 ? "path" : "road";
    for (let i = 1; i < road.p.length; i += 1) {
      const [x1, y1] = road.p[i - 1];
      const [x2, y2] = road.p[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 3));
      for (let step = 0; step <= steps; step += 1) {
        const t = step / steps;
        stamp(tiles, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, radius, tile);
      }
    }
  }
  for (const lot of townData.houses) stamp(tiles, lot[0], lot[1], 0.45, "yard");
  for (const lot of townData.cabins) stamp(tiles, lot[0], lot[1], 0.45, "yard");
  stamp(tiles, townData.cabin.x, townData.cabin.y, 0.45, "yard");
}

export const TILES = build();

export function tileAtPixel(px: number, py: number): Tile {
  const x = Math.floor(px / TILE);
  const y = Math.floor(py / TILE);
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return "water";
  return TILES[y * MAP_W + x];
}

export function blockedPixel(px: number, py: number): boolean {
  return SOLID.has(tileAtPixel(px, py));
}

export interface ActorSpot {
  id: string;
  name: string;
  kind: "npc" | "boss" | "wisp" | "puzzle" | "breath" | "journal" | "sign";
  x: number;
  y: number;
  zoneId?: string;
  questId?: string;
}

function spot(box: RegionBox, col: number, row: number): { x: number; y: number } {
  return { x: (box.x + 3 + col * 4) * TILE + 8, y: (box.y + 4 + row * 3) * TILE + 8 };
}

export function worldActors(): ActorSpot[] {
  const actors: ActorSpot[] = [];
  const byId = Object.fromEntries(REGIONS.map((region) => [region.id, region]));
  for (const zone of ZONES) {
    const box = byId[zone.id];
    if (!box) continue;
    zone.npcs.forEach((npc, index) => {
      const pos = spot(box, index, 1);
      actors.push({ id: npc.id, name: npc.name, kind: "npc", x: pos.x, y: pos.y, zoneId: zone.id });
    });
    const bossQuest = zone.npcs.flatMap((npc) => npc.quests).find((id) => id.endsWith("boss"));
    const boss = bossQuest ? QUEST_BY_ID[bossQuest] : undefined;
    const bossPos = spot(box, 3, 0);
    actors.push({
      id: `${zone.id}-boss`,
      name: boss?.boss?.name ?? boss?.title ?? "Warden",
      kind: "boss",
      x: bossPos.x,
      y: bossPos.y,
      zoneId: zone.id,
      questId: bossQuest,
    });
  }
  const haven = byId["safe-haven"];
  actors.push({ id: "ivo", name: "Archivist Ivo", kind: "npc", x: spot(haven, 1, 1).x, y: spot(haven, 1, 1).y, zoneId: "safe-haven" });
  actors.push({ id: "farmer-nia", name: "Farmer Nia", kind: "npc", x: SPAWN.x + 40, y: SPAWN.y + 48, zoneId: "number-peaks" });
  actors.push({ id: "gift-shop", name: "Gift Shop", kind: "npc", x: SPAWN.x - 80, y: SPAWN.y + 24, zoneId: "safe-haven" });
  actors.push({ id: "banker-penny", name: "Penny the Pig", kind: "npc", x: SPAWN.x - 30, y: SPAWN.y - 36, zoneId: "safe-haven" });
  actors.push({ id: "baker-oto", name: "Baker Oto", kind: "npc", x: SPAWN.x + 20, y: SPAWN.y - 50, zoneId: "safe-haven" });
  actors.push({ id: "sunny-fair", name: "Sunny", kind: "npc", x: SPAWN.x + 70, y: SPAWN.y - 40, zoneId: "safe-haven" });
  actors.push({ id: "breath", name: "Rest stone", kind: "breath", ...spot(haven, 0, 2) });
  actors.push({ id: "journal", name: "Quiet bench", kind: "journal", ...spot(haven, 2, 2) });
  actors.push({ id: "sign", name: "For families", kind: "sign", ...spot(haven, 3, 1) });
  const grove = byId["grove-of-hearts"];
  actors.push({ id: "wisp", name: "Lost sprite", kind: "wisp", ...spot(grove, 1, 3) });
  const peaks = byId["number-peaks"];
  actors.push({ id: "ratio-puzzle", name: "Ratio lanterns", kind: "puzzle", ...spot(peaks, 0, 3) });
  return actors;
}

export const ACTORS = worldActors();
