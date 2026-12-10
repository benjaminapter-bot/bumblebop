import * as THREE from "three";
import townData from "./brighton.json";
import { TILE } from "./map";
import { groundAt } from "./terrain";

const WORLD_SCALE = 0.125;
const CHUNK = 8;
const HOUSE = ["#f4e4cf", "#f7d7e4", "#e4dcf7", "#d7efdf", "#fde7c4", "#f6d5cc"];
const SHOP = ["#c47b5a", "#a15a45", "#d7c4a8", "#8d4e3a", "#e4d2b0"];
const ROOF = ["#8a5a4a", "#6e4a62", "#5d6e86", "#a8843a", "#7a8f6a"];

type Ring = number[][];
type Building = { n: string; k: string; role: string; stories: number; p: Ring };

type ChunkView = {
  key: string;
  tx: number;
  tz: number;
  group: THREE.Group;
  near: THREE.Mesh;
  far: THREE.Mesh;
  windows: THREE.InstancedMesh | null;
};

const buildings = (townData.buildings ?? []) as Building[];
const buckets = new Map<string, Building[]>();
for (const building of buildings) {
  const center = centroid(building.p);
  const key = chunkKey(center.x, center.y);
  const list = buckets.get(key) ?? [];
  list.push(building);
  buckets.set(key, list);
}

const live = new Map<string, ChunkView>();
let root: THREE.Group | null = null;
const signTextures = new Map<string, THREE.CanvasTexture>();

function chunkKey(x: number, y: number) {
  return `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`;
}

function centroid(ring: Ring) {
  let x = 0;
  let y = 0;
  for (const point of ring) {
    x += point[0];
    y += point[1];
  }
  return { x: x / ring.length, y: y / ring.length };
}

function world(x: number, y: number) {
  return { x: x * TILE * WORLD_SCALE, z: y * TILE * WORLD_SCALE };
}

function colorAt(name: string, palette: string[]) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash + name.charCodeAt(i) * (i + 3)) % palette.length;
  return new THREE.Color(palette[hash] ?? palette[0]);
}

function cleanRing(ring: Ring) {
  const pts: { x: number; z: number }[] = [];
  for (const [tx, ty] of ring) {
    const point = world(tx, ty);
    const last = pts[pts.length - 1];
    if (last && Math.hypot(last.x - point.x, last.z - point.z) < 0.08) continue;
    pts.push(point);
  }
  if (pts.length >= 2 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].z - pts[pts.length - 1].z) < 0.08) pts.pop();
  if (pts.length < 3) return [];
  let area = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area += a.x * b.z - b.x * a.z;
  }
  if (area < 0) pts.reverse();
  return pts;
}

function pushTri(positions: number[], colors: number[], ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, color: THREE.Color) {
  positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  for (let i = 0; i < 3; i += 1) colors.push(color.r, color.g, color.b);
}

function extrude(positions: number[], colors: number[], ring: Ring, role: string, stories: number, roofsOnly: boolean) {
  const pts = cleanRing(ring);
  if (!pts.length) return;
  const middle = centroid(ring);
  const base = groundAt(middle.x * TILE, middle.y * TILE);
  const height = (role === "civic" ? 1.7 : role === "shop" ? 1.35 : 1.05) + Math.max(0, stories - 1) * 0.42;
  const wall = role === "shop" ? colorAt(ring.join(""), SHOP) : role === "civic" ? new THREE.Color("#e7e2d4") : colorAt(`${middle.x},${middle.y}`, HOUSE);
  const roof = colorAt(`${middle.y},${middle.x}`, ROOF);
  let cx = 0;
  let cz = 0;
  for (const point of pts) {
    cx += point.x;
    cz += point.z;
  }
  cx /= pts.length;
  cz /= pts.length;
  const peak = role === "house" ? 0.36 : 0.06;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if (!roofsOnly) {
      pushTri(positions, colors, a.x, base, a.z, b.x, base, b.z, b.x, base + height, b.z, wall);
      pushTri(positions, colors, a.x, base, a.z, b.x, base + height, b.z, a.x, base + height, a.z, wall);
    }
    pushTri(positions, colors, cx, base + height + peak, cz, a.x, base + height, a.z, b.x, base + height, b.z, roof);
  }
}

function meshFrom(positions: number[], colors: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

function signTexture(label: string) {
  const cached = signTextures.get(label);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fffaf6";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#2a1840";
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = "#2a1840";
    ctx.font = "bold 42px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label.length > 22 ? `${label.slice(0, 20)}…` : label, 256, 68);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  signTextures.set(label, texture);
  return texture;
}

function addSign(parent: THREE.Group, name: string, x: number, y: number, yaw: number, lift: number) {
  const spot = world(x, y);
  const base = groundAt(x * TILE, y * TILE);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.2), new THREE.MeshBasicMaterial({ map: signTexture(name), side: THREE.DoubleSide }));
  board.userData.tile = { x, y };
  board.position.set(spot.x, base + lift, spot.z);
  board.rotation.y = yaw;
  parent.add(board);
}

function buildChunk(key: string, list: Building[]): ChunkView {
  const [ix, iz] = key.split(",").map(Number);
  const nearPos: number[] = [];
  const nearCol: number[] = [];
  const farPos: number[] = [];
  const farCol: number[] = [];
  const windows = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.22, 0.05), new THREE.MeshBasicMaterial({ color: "#fff1c4" }), list.length);
  const dummy = new THREE.Object3D();
  let windowCount = 0;
  for (const building of list) {
    const role = building.k === "place_of_worship" ? "civic" : building.role;
    extrude(nearPos, nearCol, building.p, role, building.stories, false);
    extrude(farPos, farCol, building.p, role, 1, true);
    const pts = cleanRing(building.p);
    if (pts.length >= 2 && role === "house") {
      let longest = 0;
      let edge = 0;
      for (let i = 0; i < pts.length; i += 1) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const span = Math.hypot(b.x - a.x, b.z - a.z);
        if (span > longest) {
          longest = span;
          edge = i;
        }
      }
      const a = pts[edge];
      const b = pts[(edge + 1) % pts.length];
      const mid = centroid(building.p);
      const base = groundAt(mid.x * TILE, mid.y * TILE);
      dummy.position.set((a.x + b.x) / 2, base + 0.7, (a.z + b.z) / 2);
      dummy.lookAt((a.x + b.x) / 2 + (b.z - a.z), base + 0.7, (a.z + b.z) / 2 + (a.x - b.x));
      dummy.updateMatrix();
      windows.setMatrixAt(windowCount, dummy.matrix);
      windowCount += 1;
    }
  }
  windows.count = windowCount;
  windows.instanceMatrix.needsUpdate = true;
  const group = new THREE.Group();
  const near = meshFrom(nearPos, nearCol);
  const far = meshFrom(farPos, farCol);
  group.add(near, far);
  if (windowCount) group.add(windows);
  root?.add(group);
  return { key, tx: ix * CHUNK + CHUNK / 2, tz: iz * CHUNK + CHUNK / 2, group, near, far, windows: windowCount ? windows : null };
}

function shopYaw(x: number, y: number) {
  let best = { dist: 99, tx: 1, ty: 0 };
  for (const road of townData.roads) {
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
        best = { dist, tx: dx / len, ty: dy / len };
      }
    }
  }
  return Math.atan2(best.tx, best.ty);
}

/** Real building footprints, merged per chunk and shown only near the camera. */
export function mountFootprints(scene: THREE.Scene) {
  root = new THREE.Group();
  root.name = "brighton-footprints";
  scene.add(root);
  const signs = new THREE.Group();
  signs.name = "shop-signs";
  for (const shop of townData.shops) addSign(signs, shop.n, shop.x, shop.y, shopYaw(shop.x, shop.y), 1.55);
  for (const place of townData.places) addSign(signs, place.n, place.x, place.y, shopYaw(place.x, place.y), 2.05);
  root.add(signs);
  const spawn = townData.spawn ?? townData.center;
  updateTownChunks(spawn.x * TILE * WORLD_SCALE, spawn.y * TILE * WORLD_SCALE);
}

/** Stream chunks around the camera. Near chunks are full houses; far ones are roof-only. */
export function updateTownChunks(worldX: number, worldZ: number) {
  if (!root) return;
  const tx = worldX / (TILE * WORLD_SCALE);
  const tz = worldZ / (TILE * WORLD_SCALE);
  const cx = Math.floor(tx / CHUNK);
  const cz = Math.floor(tz / CHUNK);
  const keep = new Set<string>();
  for (let ix = cx - 3; ix <= cx + 3; ix += 1) {
    for (let iz = cz - 3; iz <= cz + 3; iz += 1) keep.add(`${ix},${iz}`);
  }
  for (const [key, view] of live) {
    if (keep.has(key)) continue;
    root.remove(view.group);
    view.near.geometry.dispose();
    view.far.geometry.dispose();
    live.delete(key);
  }
  for (const key of keep) {
    const list = buckets.get(key);
    if (!list) continue;
    const view = live.get(key) ?? buildChunk(key, list);
    live.set(key, view);
    const dist = Math.hypot(view.tx - tx, view.tz - tz);
    view.near.visible = dist < 18;
    view.far.visible = dist >= 18 && dist < 34;
    if (view.windows) view.windows.visible = dist < 16;
    view.group.visible = dist < 34;
  }
  const signs = root.getObjectByName("shop-signs");
  signs?.children.forEach((child) => {
    const tile = child.userData.tile as { x: number; y: number } | undefined;
    if (!tile) return;
    child.visible = Math.hypot(tile.x - tx, tile.y - tz) < 9;
  });
}

export const BUILDING_COUNT = buildings.length;
