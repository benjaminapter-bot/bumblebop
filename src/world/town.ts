import * as THREE from "three";
import { TILE } from "./map";
import { groundAt } from "./terrain";
import townData from "./brighton.json";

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

function addRoads(scene: THREE.Scene) {
  const buckets = [
    { positions: [] as number[], indices: [] as number[], color: "#6e7278", lift: 0.08 },
    { positions: [] as number[], indices: [] as number[], color: "#8a8478", lift: 0.07 },
    { positions: [] as number[], indices: [] as number[], color: "#c4a06a", lift: 0.05 },
  ];
  for (const road of townData.roads) {
    const bucket = road.r >= 2 ? buckets[0] : road.r === 3 ? buckets[2] : buckets[1];
    const half = (road.r === 2 ? 0.85 : road.r === 1 ? 0.6 : road.r === 3 ? 0.28 : 0.4) * TILE * WORLD_SCALE;
    const base = bucket.positions.length / 3;
    for (let i = 0; i < road.p.length; i += 1) {
      const prev = road.p[Math.max(0, i - 1)];
      const next = road.p[Math.min(road.p.length - 1, i + 1)];
      let dx = next[0] - prev[0];
      let dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const point = worldOf(road.p[i][0], road.p[i][1], bucket.lift);
      const ox = -dy * half;
      const oz = dx * half;
      bucket.positions.push(point.x + ox, point.y, point.z + oz, point.x - ox, point.y, point.z - oz);
    }
    for (let i = 0; i < road.p.length - 1; i += 1) {
      const a = base + i * 2;
      bucket.indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  for (const bucket of buckets) {
    if (!bucket.indices.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(bucket.positions, 3));
    geometry.setIndex(bucket.indices);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: bucket.color }));
    scene.add(mesh);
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
  for (const lot of townData.houses) {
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

function addShops(scene: THREE.Scene) {
  const dummy = new THREE.Object3D();
  const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1.35, 1.15, 1.05), new THREE.MeshLambertMaterial({ color: "#ffffff" }), townData.shops.length);
  body.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(townData.shops.length * 3), 3);
  body.castShadow = false;
  const awning = instances(new THREE.BoxGeometry(1.4, 0.08, 0.35), "#f7f1e4", townData.shops.length);
  townData.shops.forEach((shop, index) => {
    const spot = worldOf(shop.x, shop.y, 0);
    const tint = new THREE.Color(WALLS[hashName(shop.n) % WALLS.length]);
    dummy.position.set(spot.x, spot.y + 0.6, spot.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    body.setMatrixAt(index, dummy.matrix);
    body.setColorAt(index, tint);
    dummy.position.set(spot.x, spot.y + 1.15, spot.z + 0.45);
    plant(awning, dummy);
  });
  body.count = townData.shops.length;
  body.instanceMatrix.needsUpdate = true;
  if (body.instanceColor) body.instanceColor.needsUpdate = true;
  awning.instanceMatrix.needsUpdate = true;
  scene.add(body, awning);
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
  addRoads(scene);
  addHomes(scene);
  addCabins(scene);
  addShops(scene);
  addLandmarks(scene);
  addPlayerCabin(scene);
  addFarm(scene);
}
