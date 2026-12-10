import * as THREE from "three";
import { TILE } from "./map";
import { groundAt } from "./terrain";
import townData from "./brighton.json";
import { joinJunction, placeShopLots } from "./shopLots";
import { findCrossings, isMainRoad, streetSignName } from "./streets";
import { mountFootprints } from "./footprints";

const WORLD_SCALE = 0.125;
const WALLS = ["#f7e7c6", "#f3d2e4", "#e4d7f7", "#d7efe4", "#fde8c8", "#f7d7cf", "#e7eefc"];
const ROOFS = ["#c47b6a", "#b989c4", "#7aa0c4", "#d2a24a", "#e08a9a", "#8a6b4a", "#6aa88a"];

export const OSM_CREDIT = townData.credit;
export const CABIN_DOOR = { x: townData.cabin.x * TILE, y: townData.cabin.y * TILE + 28 };

export function townShops() {
  return townData.shops;
}

export function townLabels() {
  return townData.labels;
}

function worldOf(x: number, y: number, lift = 0) {
  const px = x * TILE;
  const py = y * TILE;
  return new THREE.Vector3(px * WORLD_SCALE, groundAt(px, py) + lift, py * WORLD_SCALE);
}

function box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  mesh.position.set(x, y, z);
  return mesh;
}

function pushRibbon(bucket: { positions: number[]; indices: number[] }, points: number[][], half: number, lift: number) {
  if (points.length < 2) return;
  const base = bucket.positions.length / 3;
  for (let i = 0; i < points.length; i += 1) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const point = worldOf(points[i][0], points[i][1], lift);
    const ox = -dy * half;
    const oz = dx * half;
    bucket.positions.push(point.x + ox, point.y, point.z + oz, point.x - ox, point.y, point.z - oz);
  }
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = base + i * 2;
    bucket.indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
}

function offsetLine(points: number[][], shift: number): number[][] {
  return points.map((point, index) => {
    const prev = points[Math.max(0, index - 1)];
    const next = points[Math.min(points.length - 1, index + 1)];
    let dx = next[0] - prev[0];
    let dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    return [point[0] + -dy * shift, point[1] + dx * shift];
  });
}

function addRoads(scene: THREE.Scene) {
  const layers = {
    walk: { positions: [] as number[], indices: [] as number[] },
    curb: { positions: [] as number[], indices: [] as number[] },
    asphalt: { positions: [] as number[], indices: [] as number[] },
    white: { positions: [] as number[], indices: [] as number[] },
    yellow: { positions: [] as number[], indices: [] as number[] },
    trail: { positions: [] as number[], indices: [] as number[] },
  };
  const roads = joinJunction(townData.roads, townData.center);
  for (const road of roads) {
    if (!road.n || road.p.length < 2) continue;
    if (road.r === 3) {
      pushRibbon(layers.trail, road.p, 0.28 * TILE * WORLD_SCALE, 0.05);
      continue;
    }
    const main = isMainRoad(road.n, road.r);
    const half = (main ? 0.9 : 0.42) * TILE * WORLD_SCALE;
    const walk = half + (main ? 0.28 : 0.16);
    pushRibbon(layers.walk, road.p, walk, 0.12);
    pushRibbon(layers.curb, road.p, half + 0.06, 0.16);
    pushRibbon(layers.asphalt, road.p, half, 0.2);
    const edge = (half - 0.08) / (TILE * WORLD_SCALE);
    pushRibbon(layers.white, offsetLine(road.p, edge), 0.035, 0.24);
    pushRibbon(layers.white, offsetLine(road.p, -edge), 0.035, 0.24);
    if (main) pushRibbon(layers.yellow, road.p, 0.16, 0.28);
  }
  const paint: [keyof typeof layers, string][] = [
    ["walk", "#e7e2d4"],
    ["curb", "#b7b1a4"],
    ["asphalt", "#2c3138"],
    ["white", "#f7f7f4"],
    ["yellow", "#f2c14b"],
    ["trail", "#c4a06a"],
  ];
  for (const [key, color] of paint) {
    const bucket = layers[key];
    if (!bucket.indices.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(bucket.positions, 3));
    geometry.setIndex(bucket.indices);
    const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    scene.add(new THREE.Mesh(geometry, material));
  }
  addCrossings(scene, roads);
}

const signTextures = new Map<string, THREE.CanvasTexture>();

function signBoard(text: string, fill: string, ink: string) {
  const key = `${fill}|${ink}|${text}`;
  const cached = signTextures.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = ink;
    ctx.font = "bold 64px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 68);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  signTextures.set(key, texture);
  return texture;
}

function poleSign(scene: THREE.Scene, x: number, y: number, yaw: number, texture: THREE.Texture, wide: number, tall: number, height: number) {
  const spot = worldOf(x, y, 0);
  const group = new THREE.Group();
  group.position.copy(spot);
  group.rotation.y = yaw;
  group.add(box(0.08, height, 0.08, "#cfd4d8", 0, height / 2, 0));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map: texture }));
  board.position.y = height - 0.15;
  group.add(board);
  const back = board.clone();
  back.rotation.y = Math.PI;
  group.add(back);
  scene.add(group);
}

function addCrossings(scene: THREE.Scene, roads: { n: string; r: number; p: number[][] }[]) {
  const crossings = findCrossings(roads);
  for (const crossing of crossings) {
    const names = [...new Set(crossing.roads.map((road) => road.name))].slice(0, 2);
    const curb = crossing.roads[0];
    const ox = -curb.ty * 0.95;
    const oy = curb.tx * 0.95;
    names.forEach((name, index) => {
      const road = crossing.roads.find((entry) => entry.name === name) ?? curb;
      poleSign(
        scene,
        crossing.x + ox,
        crossing.y + oy,
        Math.atan2(road.tx, road.ty),
        signBoard(streetSignName(name), "#146b45", "#ffffff"),
        1.55,
        0.4,
        2.25 - index * 0.48,
      );
    });
    const mains = crossing.roads.filter((road) => isMainRoad(road.name, road.rank));
    const sides = crossing.roads.filter((road) => !isMainRoad(road.name, road.rank));
    if (mains.length && sides.length) {
      const side = sides[0];
      poleSign(
        scene,
        crossing.x + side.tx * 1.35,
        crossing.y + side.ty * 1.35,
        Math.atan2(side.tx, side.ty),
        signBoard("STOP", "#d23b3b", "#ffffff"),
        0.55,
        0.55,
        1.7,
      );
    }
    if (mains.length >= 2) {
      const spot = worldOf(crossing.x, crossing.y, 0);
      for (const [ox, oz] of [[0.9, 0.9], [-0.9, 0.9]] as const) {
        const light = new THREE.Group();
        light.position.set(spot.x + ox, spot.y, spot.z + oz);
        light.add(box(0.07, 1.7, 0.07, "#4a4038", 0, 0.85, 0));
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.16), new THREE.MeshBasicMaterial({ color: "#2a2a2a" }));
        lamp.position.y = 1.7;
        const red = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: "#e05a4a" }));
        red.position.y = 1.82;
        const green = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: "#67b36a" }));
        green.position.y = 1.58;
        light.add(lamp, red, green);
        scene.add(light);
      }
      for (let stripe = -2; stripe <= 2; stripe += 1) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.55), new THREE.MeshBasicMaterial({ color: "#f7f7f4" }));
        band.position.set(spot.x + stripe * 0.22, spot.y + 0.13, spot.z);
        scene.add(band);
      }
    }
  }
  for (const place of townData.places) {
    if (!/high school|middle school/i.test(place.n)) continue;
    poleSign(scene, place.x + 1.4, place.y, 0, signBoard("SCHOOL", "#d6e27a", "#2a1840"), 0.9, 0.7, 1.8);
    poleSign(scene, place.x - 1.4, place.y + 0.4, 0.4, signBoard("SPEED  30", "#ffffff", "#2a1840"), 0.7, 0.9, 1.8);
  }
}

function instances(geometry: THREE.BufferGeometry, color: string, count: number) {
  const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ color }), Math.max(1, count));
  mesh.count = 0;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function plant(mesh: THREE.InstancedMesh, dummy: THREE.Object3D) {
  dummy.updateMatrix();
  mesh.setMatrixAt(mesh.count, dummy.matrix);
  mesh.count += 1;
}

function addHomes(scene: THREE.Scene) {
  if (!townData.houses.length) return;
  const dummy = new THREE.Object3D();
  const body = instances(new THREE.BoxGeometry(1, 1, 1), "#fff", townData.houses.length);
  body.material = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  body.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(townData.houses.length * 3), 3);
  const roof = instances(new THREE.ConeGeometry(0.82, 0.62, 4), "#8a5a4a", townData.houses.length);
  const windowGlow = instances(new THREE.BoxGeometry(0.22, 0.22, 0.06), "#ffe1a0", townData.houses.length);
  const lawn = instances(new THREE.BoxGeometry(1.6, 0.05, 1.5), "#8ed07a", townData.houses.length);
  const drive = instances(new THREE.BoxGeometry(0.35, 0.04, 0.9), "#b7b2a8", townData.houses.length);
  const fence = instances(new THREE.BoxGeometry(1.3, 0.28, 0.06), "#f4efe4", townData.houses.length);
  const mail = instances(new THREE.BoxGeometry(0.12, 0.1, 0.16), "#6ea0d8", townData.houses.length);
  for (const lot of townData.houses as number[][]) {
    const [x, y, yaw, style, color] = lot;
    const spot = worldOf(x, y, 0);
    const wall = new THREE.Color(WALLS[color % WALLS.length]);
    const height = style === 2 ? 0.85 : style === 1 ? 1.15 : 1.45;
    const wide = style === 2 ? 1.55 : 1.2;
    dummy.position.set(spot.x, spot.y + height * 0.5, spot.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(wide, height, 1.05);
    plant(body, dummy);
    body.setColorAt(body.count - 1, wall);
    dummy.position.set(spot.x, spot.y + height + 0.2, spot.z);
    dummy.scale.set(wide * 1.05, 0.7, 1.15);
    dummy.rotation.set(0, yaw + Math.PI / 4, 0);
    plant(roof, dummy);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    const glow = worldOf(x, y, height * 0.62);
    dummy.position.set(glow.x + Math.sin(yaw) * 0.55, glow.y, glow.z + Math.cos(yaw) * 0.55);
    plant(windowGlow, dummy);
    dummy.position.set(spot.x, spot.y + 0.03, spot.z);
    dummy.scale.set(1, 1, 1);
    plant(lawn, dummy);
    dummy.position.set(spot.x - Math.sin(yaw) * 0.7, spot.y + 0.04, spot.z - Math.cos(yaw) * 0.7);
    plant(drive, dummy);
    if (color % 2 === 0) {
      dummy.position.set(spot.x + Math.cos(yaw) * 0.85, spot.y + 0.16, spot.z - Math.sin(yaw) * 0.85);
      dummy.scale.set(1, 1, 1);
      plant(fence, dummy);
    }
    dummy.position.set(spot.x - Math.sin(yaw) * 1.05, spot.y + 0.28, spot.z - Math.cos(yaw) * 1.05);
    dummy.scale.set(1, 1, 1);
    plant(mail, dummy);
    dummy.scale.set(1, 1, 1);
  }
  body.instanceColor.needsUpdate = true;
  for (const mesh of [body, roof, windowGlow, lawn, drive, fence, mail]) {
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  }
}

function addCabins(scene: THREE.Scene) {
  const dummy = new THREE.Object3D();
  const count = townData.cabins.length + townData.barns.length;
  if (!count) return;
  const body = instances(new THREE.BoxGeometry(1.1, 0.9, 0.9), "#8d5a32", count);
  const roof = instances(new THREE.ConeGeometry(0.85, 0.5, 4), "#6b3a28", count);
  for (const lot of [...townData.cabins, ...townData.barns]) {
    const spot = worldOf(lot[0], lot[1], 0);
    dummy.position.set(spot.x, spot.y + 0.45, spot.z);
    dummy.rotation.set(0, lot[2], 0);
    dummy.scale.set(1, 1, 1);
    plant(body, dummy);
    dummy.position.set(spot.x, spot.y + 1.05, spot.z);
    dummy.rotation.set(0, lot[2] + Math.PI / 4, 0);
    plant(roof, dummy);
  }
  body.instanceMatrix.needsUpdate = true;
  roof.instanceMatrix.needsUpdate = true;
  scene.add(body, roof);
}

const AWNINGS = ["#e07a8a", "#7eb6e8", "#ffe08a", "#b7ead4", "#e7c6f5", "#f7c6b0"];

function signTexture(name: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);
  ctx.fillStyle = "#fffaf6";
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = "#3d2154";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = "#2a1840";
  ctx.font = "bold 22px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = name.length > 18 ? `${name.slice(0, 16)}…` : name;
  ctx.fillText(label, 128, 34);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addStorefront(scene: THREE.Scene, name: string, x: number, y: number, yaw: number) {
  const spot = worldOf(x, y, 0);
  const shop = new THREE.Group();
  shop.position.copy(spot);
  shop.rotation.y = yaw;
  const wall = ["#a15a45", "#8d4e3a", "#c47b5a", "#d7c4a8", "#b co".includes("x") ? "#b56a4a" : "#b56a4a", "#e4d2b0"][hashName(name) % 5];
  const awning = AWNINGS[hashName(name) % AWNINGS.length];
  shop.add(box(1.7, 2.15, 1.25, wall, 0, 1.08, 0));
  shop.add(box(1.85, 0.16, 1.4, "#f7f1e4", 0, 2.2, 0));
  shop.add(box(1.55, 0.16, 0.42, awning, 0, 1.55, 0.72));
  shop.add(box(0.42, 0.85, 0.08, "#6b3a28", 0, 0.48, 0.66));
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.06), new THREE.MeshBasicMaterial({ color: "#fff1c4" }));
  pane.position.set(-0.42, 1.15, 0.64);
  const pane2 = pane.clone();
  pane2.position.x = 0.42;
  shop.add(pane, pane2);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.32), new THREE.MeshBasicMaterial({ map: signTexture(name) }));
  board.position.set(0, 1.85, 0.66);
  shop.add(board);
  scene.add(shop);
}

function addShops(scene: THREE.Scene) {
  if (townData.buildings.length) return;
  const lots = placeShopLots(townData.shops, joinJunction(townData.roads, townData.center));
  const near = lots.filter((shop) => Math.hypot(shop.x - townData.center.x, shop.y - townData.center.y) < 16);
  const far = lots.filter((shop) => Math.hypot(shop.x - townData.center.x, shop.y - townData.center.y) >= 16);
  for (const shop of near) addStorefront(scene, shop.n, shop.x, shop.y, shop.yaw);
  if (!far.length) return;
  const dummy = new THREE.Object3D();
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 1.8, 1.1), new THREE.MeshLambertMaterial({ color: "#ffffff" }), far.length);
  body.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(far.length * 3), 3);
  body.castShadow = false;
  far.forEach((shop, index) => {
    const spot = worldOf(shop.x, shop.y, 0);
    dummy.position.set(spot.x, spot.y + 0.9, spot.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    body.setMatrixAt(index, dummy.matrix);
    body.setColorAt(index, new THREE.Color(WALLS[hashName(shop.n) % WALLS.length]));
  });
  body.count = far.length;
  body.instanceMatrix.needsUpdate = true;
  if (body.instanceColor) body.instanceColor.needsUpdate = true;
  scene.add(body);
}

function addSidewalks(scene: THREE.Scene) {
  const positions: number[] = [];
  const indices: number[] = [];
  const trees: THREE.Object3D[] = [];
  const dummy = new THREE.Object3D();
  for (const road of joinJunction(townData.roads, townData.center)) {
    if (road.r < 1 || road.r === 3) continue;
    const close = road.p.some((point) => Math.hypot(point[0] - townData.center.x, point[1] - townData.center.y) < 18);
    if (!close) continue;
    const half = (road.r === 2 ? 1.05 : 0.85) * TILE * WORLD_SCALE;
    const base = positions.length / 3;
    for (let i = 0; i < road.p.length; i += 1) {
      const prev = road.p[Math.max(0, i - 1)];
      const next = road.p[Math.min(road.p.length - 1, i + 1)];
      let dx = next[0] - prev[0];
      let dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const point = worldOf(road.p[i][0], road.p[i][1], 0.03);
      positions.push(point.x + -dy * half, point.y, point.z + dx * half, point.x - -dy * half, point.y, point.z - dx * half);
      if (i % 2 === 0) {
        dummy.position.set(point.x + -dy * half * 0.92, point.y, point.z + dx * half * 0.92);
        dummy.rotation.set(0, i, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        trees.push(dummy.clone());
      }
    }
    for (let i = 0; i < road.p.length - 1; i += 1) {
      const a = base + i * 2;
      indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  if (indices.length) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    scene.add(new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: "#f4efe6" })));
  }
  if (!trees.length) return;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 5), new THREE.MeshLambertMaterial({ color: "#6b4428" }), trees.length);
  const bloom = new THREE.InstancedMesh(new THREE.SphereGeometry(0.38, 7, 5), new THREE.MeshLambertMaterial({ color: "#f3b6d0" }), trees.length);
  const petals = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 6, 5), new THREE.MeshLambertMaterial({ color: "#ffe08a" }), trees.length);
  trees.forEach((tree, index) => {
    const base = tree.matrix.clone();
    trunk.setMatrixAt(index, base);
    tree.position.y += 0.7;
    tree.updateMatrix();
    bloom.setMatrixAt(index, tree.matrix);
    tree.position.y -= 0.62;
    tree.position.x += 0.35;
    tree.updateMatrix();
    petals.setMatrixAt(index, tree.matrix);
  });
  trunk.instanceMatrix.needsUpdate = true;
  bloom.instanceMatrix.needsUpdate = true;
  petals.instanceMatrix.needsUpdate = true;
  scene.add(trunk, bloom, petals);
}

function hashName(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 33 + name.charCodeAt(i)) % 997;
  return hash;
}

function addLandmarks(scene: THREE.Scene) {
  for (const place of townData.places) {
    const spot = worldOf(place.x, place.y, 0);
    const group = new THREE.Group();
    group.position.copy(spot);
    if (place.k === "library") {
      group.add(box(2.4, 1.5, 1.6, "#f6efe2", 0, 0.75, 0));
      group.add(box(2.6, 0.2, 1.8, "#c47b6a", 0, 1.6, 0));
      group.add(box(0.28, 0.7, 0.08, "#6b422c", 0, 0.4, 0.82));
    } else if (place.k === "townhall") {
      group.add(box(2.2, 1.6, 1.5, "#f7f1e6", 0, 0.8, 0));
      group.add(box(0.2, 1.3, 0.2, "#f4efe4", -0.7, 0.7, 0.8), box(0.2, 1.3, 0.2, "#f4efe4", 0.7, 0.7, 0.8));
    } else {
      group.add(box(2.8, 1.3, 1.8, "#f3ead7", 0, 0.7, 0));
      group.add(box(3, 0.18, 2, ROOFS[hashName(place.n) % ROOFS.length], 0, 1.45, 0));
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshLambertMaterial({ color: "#e2b143" }));
      bell.position.y = 1.7;
      group.add(bell);
    }
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.06), new THREE.MeshBasicMaterial({ color: "#ffe1a0" }));
    glow.position.set(0.6, 0.9, 0.92);
    group.add(glow);
    scene.add(group);
  }
  const corner = worldOf(townData.center.x, townData.center.y, 0);
  for (const [ox, oz] of [[1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]] as const) {
    const light = new THREE.Group();
    light.add(box(0.08, 1.6, 0.08, "#4a4038", 0, 0.8, 0));
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.22), new THREE.MeshBasicMaterial({ color: "#3a3a3a" }));
    lamp.position.y = 1.65;
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: "#e05a4a" }));
    red.position.y = 1.78;
    const green = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), new THREE.MeshBasicMaterial({ color: "#67b36a" }));
    green.position.y = 1.52;
    light.add(lamp, red, green);
    light.position.set(corner.x + ox, corner.y, corner.z + oz);
    scene.add(light);
  }
  for (let stripe = -2; stripe <= 2; stripe += 1) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.7), new THREE.MeshBasicMaterial({ color: "#f7f4ee" }));
    band.position.set(corner.x + stripe * 0.28, corner.y + 0.12, corner.z);
    scene.add(band);
    const band2 = band.clone();
    band2.rotation.y = Math.PI / 2;
    band2.position.set(corner.x, corner.y + 0.12, corner.z + stripe * 0.28);
    scene.add(band2);
  }
}

function addPlayerCabin(scene: THREE.Scene) {
  const spot = worldOf(townData.cabin.x, townData.cabin.y, 0);
  const cabin = new THREE.Group();
  cabin.position.copy(spot);
  const logs = new THREE.Group();
  for (let row = 0; row < 7; row += 1) {
    const shade = row % 2 ? "#8a5a32" : "#a56b3c";
    logs.add(box(6.4, 0.28, 4.4, shade, 0, 0.25 + row * 0.3, 0));
  }
  cabin.add(logs);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 1.8, 4), new THREE.MeshLambertMaterial({ color: "#6b3a28" }));
  roof.position.y = 2.9;
  roof.rotation.y = Math.PI / 4;
  cabin.add(roof);
  cabin.add(box(1.1, 1.5, 0.12, "#5c3a24", 0, 0.8, 2.22));
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.08), new THREE.MeshBasicMaterial({ color: "#ffd27a" }));
  left.position.set(-1.5, 1.3, 2.24);
  const right = left.clone();
  right.position.x = 1.5;
  cabin.add(left, right);
  cabin.add(box(2.4, 0.12, 1.4, "#c4a06a", 0, 0.12, 2.9));
  cabin.add(box(0.12, 1.1, 0.12, "#8a5a32", -1.1, 0.6, 3.4), box(0.12, 1.1, 0.12, "#8a5a32", 1.1, 0.6, 3.4));
  cabin.add(box(2.6, 0.1, 1.5, "#6b4428", 0, 1.15, 2.9));
  for (const flowerX of [-2.2, 2.2]) {
    cabin.add(box(0.7, 0.16, 0.28, "#f4efe4", flowerX, 1.15, 2.25));
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), new THREE.MeshLambertMaterial({ color: flowerX < 0 ? "#e07a8a" : "#f2c14b" }));
    bloom.position.set(flowerX, 1.32, 2.25);
    cabin.add(bloom);
  }
  for (let i = -3; i <= 3; i += 1) {
    cabin.add(box(0.08, 0.45, 0.08, "#f7f1e4", i * 0.7, 0.25, 3.8));
    cabin.add(box(0.08, 0.45, 0.08, "#f7f1e4", i * 0.7, 0.25, -2.6));
  }
  cabin.add(box(4.6, 0.08, 0.08, "#f7f1e4", 0, 0.42, 3.8));
  const chimney = new THREE.Group();
  for (let row = 0; row < 5; row += 1) chimney.add(box(0.7, 0.28, 0.7, row % 2 ? "#9a948c" : "#6e6a64", 2.1, 2.4 + row * 0.28, -0.4));
  cabin.add(chimney);
  const puffs = [0, 1, 2].map((index) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), new THREE.MeshBasicMaterial({ color: "#f7f4ee", transparent: true, opacity: 0.7, depthWrite: false }));
    puff.position.set(2.1, 3.8 + index * 0.35, -0.4);
    puff.userData.phase = index;
    cabin.add(puff);
    return puff;
  });
  cabin.onBeforeRender = () => {
    const time = performance.now() / 1000;
    for (const puff of puffs) {
      const phase = Number(puff.userData.phase);
      const cycle = (time * 0.35 + phase * 0.33) % 1;
      puff.position.y = 3.7 + cycle * 1.3;
      puff.scale.setScalar(0.6 + cycle);
      (puff.material as THREE.MeshBasicMaterial).opacity = 0.65 * (1 - cycle);
    }
  };
  const mailbox = new THREE.Group();
  mailbox.add(box(0.08, 0.7, 0.08, "#6b5344", 0, 0.35, 0));
  mailbox.add(box(0.28, 0.16, 0.18, "#7aa0c4", 0, 0.72, 0));
  mailbox.position.set(1.8, 0, 3.5);
  cabin.add(mailbox);
  scene.add(cabin);
}

function addFarm(scene: THREE.Scene) {
  const spot = townData.barns[0];
  if (!spot) return;
  const origin = worldOf(spot[0], spot[1], 0);
  for (const [ox, oz, wall] of [[3.2, 1.6, "#f7e7c6"], [-3.4, 1.2, "#ffe8f4"]] as const) {
    const house = new THREE.Group();
    house.add(box(2.4, 1.4, 1.7, wall, 0, 0.75, 0));
    house.add(box(2.6, 0.45, 1.9, "#c47b6a", 0, 1.6, 0));
    house.position.set(origin.x + ox, origin.y, origin.z + oz);
    scene.add(house);
  }
  const herd = [
    ["#f7f4ee", 1.4, -1.4, 0.8],
    ["#f7f4ee", 2.2, -0.5, 0.8],
    ["#eeeeee", -1.6, -1.1, 0.7],
    ["#f2c14b", 0.2, 1.5, 0.32],
    ["#f2c14b", -0.7, 1.9, 0.32],
    ["#e07a5a", 2.2, 1.3, 0.28],
  ] as const;
  for (const [color, ox, oz, size] of herd) {
    const animal = box(size, size * 0.6, size * 0.8, color, origin.x + ox, origin.y + size * 0.35, origin.z + oz);
    scene.add(animal);
  }
}

export function addTown(scene: THREE.Scene) {
  mountFootprints(scene);
  addSidewalks(scene);
  addRoads(scene);
  addHomes(scene);
  addCabins(scene);
  addShops(scene);
  addLandmarks(scene);
  addPlayerCabin(scene);
  addFarm(scene);
}
