import * as THREE from "three";
import { createFigure, paintFigure } from "./figure";
import { MAP_H, MAP_W, TILE, TILES, type Tile } from "./map";

/** Pixel map coordinates are scaled into a world where a person is about 1.6 units tall. */
export const WORLD_SCALE = 0.125;
export const GROUND_Y = 0.4;

const COLORS: Record<Tile, string> = {
  grass: "#2f6a40",
  path: "#8d6b45",
  water: "#1d5c78",
  snow: "#e7eef5",
  rock: "#8b97a3",
  tree: "#2f6a40",
  book: "#4a3568",
  lab: "#1f6d74",
  market: "#a85a32",
  forge: "#5a342c",
  grove: "#3e7a55",
  haven: "#3f8f62",
  gallery: "#6a3d78",
  flower: "#3e7a55",
  bridge: "#a68448",
};

export interface SceneHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  player: THREE.Group;
  remotes: Map<string, THREE.Group>;
  rings: THREE.Group;
  setTarget: (id: string | null) => void;
  resize: () => void;
  dispose: () => void;
}

function person(robe: string, hair: string, skin: string, accent: string): THREE.Group {
  return createFigure(robe, hair, skin, accent);
}

export function mountScene(canvas: HTMLCanvasElement): SceneHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#9ec4e0");
  scene.fog = new THREE.Fog("#b7cfe0", 28, 78);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight("#f4f7ff", "#3d5a40", 1.15));
  const sun = new THREE.DirectionalLight("#fff4d8", 1.25);
  sun.position.set(40, 60, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 140;
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  scene.add(sun);

  const ground = new Map<string, THREE.Vector3[]>();
  const trunks: THREE.Vector3[] = [];
  const crowns: THREE.Vector3[] = [];
  const rocks: THREE.Vector3[] = [];
  const blooms: THREE.Vector3[] = [];
  const spot = (x: number, y: number, lift: number) => new THREE.Vector3((x + 0.5) * TILE * WORLD_SCALE, lift, (y + 0.5) * TILE * WORLD_SCALE);
  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const tile = TILES[y * MAP_W + x];
      if (tile === "water") continue;
      const list = ground.get(COLORS[tile]) ?? [];
      list.push(spot(x, y, tile === "path" || tile === "bridge" ? 0.12 : 0.2));
      ground.set(COLORS[tile], list);
      if (tile === "tree") {
        trunks.push(spot(x, y, GROUND_Y + 0.55));
        crowns.push(spot(x, y, GROUND_Y + 1.7));
      } else if (tile === "rock") rocks.push(spot(x, y, GROUND_Y + 0.35));
      else if (tile === "flower") blooms.push(spot(x, y, GROUND_Y + 0.16));
    }
  }
  const plant = (geometry: THREE.BufferGeometry, color: string, positions: THREE.Vector3[], cast = false) => {
    if (!positions.length) return;
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ color }), positions.length);
    const dummy = new THREE.Object3D();
    positions.forEach((position, index) => {
      dummy.position.copy(position);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  for (const [color, positions] of ground) {
    const height = color === COLORS.path || color === COLORS.bridge ? 0.24 : 0.4;
    plant(new THREE.BoxGeometry(TILE * WORLD_SCALE, height, TILE * WORLD_SCALE), color, positions);
  }
  plant(new THREE.CylinderGeometry(0.16, 0.22, 1.1, 5), "#5a3a24", trunks, true);
  plant(new THREE.ConeGeometry(0.72, 1.7, 6), "#1f6b34", crowns, true);
  plant(new THREE.DodecahedronGeometry(0.42), "#9aa6b0", rocks, true);
  plant(new THREE.SphereGeometry(0.16, 6, 5), "#e07a8a", blooms);
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_W * TILE * WORLD_SCALE, MAP_H * TILE * WORLD_SCALE),
    new THREE.MeshLambertMaterial({ color: "#1d5c78", transparent: true, opacity: 0.92 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set((MAP_W * TILE * WORLD_SCALE) / 2, 0.02, (MAP_H * TILE * WORLD_SCALE) / 2);
  scene.add(water);

  const player = person("#1e3a5f", "#a15c2e", "#f0c9a0", "#e3c27a");
  scene.add(player);
  const rings = new THREE.Group();
  scene.add(rings);
  const remotes = new Map<string, THREE.Group>();

  function resize() {
    const w = canvas.clientWidth || 960;
    const h = canvas.clientHeight || 540;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  return {
    renderer,
    scene,
    camera,
    player,
    remotes,
    rings,
    setTarget() {},
    resize,
    dispose() {
      renderer.dispose();
    },
  };
}

export function paintPerson(group: THREE.Group, robe: string, hair: string, skin: string, accent: string) {
  paintFigure(group, robe, hair, skin, accent);
}

export { person };
