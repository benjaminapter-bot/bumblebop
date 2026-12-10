import * as THREE from "three";
import { createFigure, paintFigure } from "./figure";
import { dressMeadow } from "./nature";

/** Pixel map coordinates are scaled into a world where a person is about 1.6 units tall. */
export const WORLD_SCALE = 0.125;
export const GROUND_Y = 0.4;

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
  const narrow = Math.min(canvas.clientWidth || window.innerWidth, window.innerWidth) < 820;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !narrow, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, narrow ? 1.25 : 1.5));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  renderer.shadowMap.enabled = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  const scene = new THREE.Scene();
  scene.fog = null;
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 220);
  scene.userData.viewCamera = camera;
  scene.add(new THREE.HemisphereLight("#cfe8ff", "#b7e6a8", 1.65));
  scene.add(new THREE.AmbientLight("#fff6e8", 0.55));
  dressMeadow(scene, true, WORLD_SCALE, GROUND_Y);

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

export function paintPerson(group: THREE.Group, robe: string, hair: string, skin: string, accent: string, body?: "girl" | "boy") {
  paintFigure(group, robe, hair, skin, accent, body);
}

export { person };
