import * as THREE from "three";
import { MAP_H, MAP_W, TILE, TILES, type Tile } from "./map";

const WORLD_SCALE = 0.125;
const GROUND_Y = 0.4;

const FLAT = new Set<Tile>(["path", "bridge", "haven", "grove", "snow", "book", "lab", "market", "forge", "gallery", "flower", "road", "park", "yard"]);
const HEIGHTS = new Float32Array((MAP_W + 1) * (MAP_H + 1));

function fade(t: number) {
  return t * t * (3 - 2 * t);
}

function hash2(ix: number, iy: number) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = fade(x - x0);
  const fy = fade(y - y0);
  const a = hash2(x0, y0);
  const b = hash2(x0 + 1, y0);
  const c = hash2(x0, y0 + 1);
  const d = hash2(x0 + 1, y0 + 1);
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}

function fbm(x: number, y: number) {
  return noise(x, y) * 0.55 + noise(x * 2.05 + 4, y * 2.05) * 0.3 + noise(x * 4.1, y * 4.1) * 0.15;
}

function tileFlat(tx: number, ty: number) {
  const x = Math.max(0, Math.min(MAP_W - 1, Math.floor(tx)));
  const y = Math.max(0, Math.min(MAP_H - 1, Math.floor(ty)));
  return FLAT.has(TILES[y * MAP_W + x]);
}

function flatMask(tx: number, ty: number) {
  let mask = 0;
  for (let oy = -4; oy <= 4; oy += 1) {
    for (let ox = -4; ox <= 4; ox += 1) {
      if (!tileFlat(tx + ox, ty + oy)) continue;
      const fall = 1 - Math.hypot(ox, oy) / 4.2;
      if (fall > mask) mask = fall;
    }
  }
  return Math.max(0, Math.min(1, mask));
}

function rawHeight(tx: number, ty: number) {
  const flat = flatMask(tx, ty);
  const wild = 1 - flat;
  const roll = Math.pow(Math.max(0, fbm(tx * 0.07, ty * 0.07) - 0.28), 1.05) * 9;
  const swell = Math.max(0, Math.sin(tx * 0.16) * Math.cos(ty * 0.12)) * 4.2;
  let height = (roll + swell) * wild;
  const edge = Math.min(tx, ty, MAP_W - tx, MAP_H - ty);
  if (edge < 9) {
    const ridge = Math.sin((Math.max(0, edge) / 9) * Math.PI) * 9.2;
    height = Math.max(height, ridge * (1 - flat * 0.92));
  }
  return height;
}

function decorate() {
  for (let y = 3; y < MAP_H - 3; y += 1) {
    for (let x = 3; x < MAP_W - 3; x += 1) {
      const index = y * MAP_W + x;
      if (TILES[index] !== "grass") continue;
      const height = rawHeight(x + 0.5, y + 0.5);
      const grove = fbm(x * 0.12 + 9, y * 0.12);
      const flat = flatMask(x + 0.5, y + 0.5);
      if (grove > 0.58 && height > 0.65 && flat < 0.25) TILES[index] = "tree";
      else if (height > 5.5 && hash2(x, y) > 0.72) TILES[index] = "rock";
    }
  }
  for (let y = 1; y < MAP_H - 1; y += 1) {
    for (let x = 1; x < MAP_W - 1; x += 1) {
      const index = y * MAP_W + x;
      if (TILES[index] !== "grass") continue;
      const here = rawHeight(x, y);
      let cliff = false;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (here - rawHeight(x + ox, y + oy) > 2.3) cliff = true;
      }
      if (cliff) TILES[index] = "rock";
    }
  }
  for (let y = 0; y <= MAP_H; y += 1) {
    for (let x = 0; x <= MAP_W; x += 1) HEIGHTS[y * (MAP_W + 1) + x] = rawHeight(x, y);
  }
}

decorate();

export function groundAt(px: number, py: number) {
  const tx = Math.max(0, Math.min(MAP_W - 0.001, px / TILE));
  const ty = Math.max(0, Math.min(MAP_H - 0.001, py / TILE));
  const x0 = Math.floor(tx);
  const y0 = Math.floor(ty);
  const fx = tx - x0;
  const fy = ty - y0;
  const row = MAP_W + 1;
  const h00 = HEIGHTS[y0 * row + x0];
  const h10 = HEIGHTS[y0 * row + x0 + 1];
  const h01 = HEIGHTS[(y0 + 1) * row + x0];
  const h11 = HEIGHTS[(y0 + 1) * row + x0 + 1];
  const height = h00 * (1 - fx) * (1 - fy) + h10 * fx * (1 - fy) + h01 * (1 - fx) * fy + h11 * fx * fy;
  return GROUND_Y + height;
}

export function buildTerrainMesh() {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const stride = MAP_W + 1;
  const grass = new THREE.Color("#3e8a4c");
  const dirt = new THREE.Color("#8a6844");
  const rock = new THREE.Color("#8d8a84");
  const snow = new THREE.Color("#e7eef2");
  const path = new THREE.Color("#c4a06a");
  const shore = new THREE.Color("#c2b48a");
  for (let y = 0; y <= MAP_H; y += 1) {
    for (let x = 0; x <= MAP_W; x += 1) {
      const height = HEIGHTS[y * stride + x];
      positions.push(x * TILE * WORLD_SCALE, GROUND_Y + height, y * TILE * WORLD_SCALE);
      const tile = TILES[Math.min(MAP_H - 1, y) * MAP_W + Math.min(MAP_W - 1, x)];
      const slope = Math.max(
        Math.abs(HEIGHTS[y * stride + x] - HEIGHTS[Math.max(0, y - 1) * stride + x]),
        Math.abs(HEIGHTS[y * stride + x] - HEIGHTS[y * stride + Math.max(0, x - 1)]),
      );
      const color = tile === "snow" ? snow : tile === "road" ? new THREE.Color("#7d8188") : tile === "path" || tile === "bridge" ? path : tile === "park" || tile === "yard" ? new THREE.Color("#7fbf6a") : tile === "water" ? shore : slope > 1.35 || height > 5.2 ? rock : slope > 0.7 || height > 2.6 ? dirt : grass;
      const wobble = 0.9 + hash2(x, y) * 0.18;
      colors.push(color.r * wobble, color.g * wobble, color.b * wobble);
    }
  }
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const a = y * stride + x;
      indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function waterTiles() {
  const spots: { x: number; z: number }[] = [];
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      if (TILES[y * MAP_W + x] === "water") spots.push({ x: (x + 0.5) * TILE * WORLD_SCALE, z: (y + 0.5) * TILE * WORLD_SCALE });
    }
  }
  return spots;
}

export function bridgeTiles() {
  const spots: { x: number; y: number }[] = [];
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      if (TILES[y * MAP_W + x] === "bridge") spots.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
    }
  }
  return spots;
}
