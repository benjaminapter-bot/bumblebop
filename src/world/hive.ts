import * as THREE from "three";
import { bloomStage } from "../sim/hive";
import { createGuide } from "./guide";

export function createHive(): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: "#c48a3a" });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 1.7, 8), wood);
  body.position.y = 1.15;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.18, 8), new THREE.MeshLambertMaterial({ color: "#8a5a22" }));
  band.position.y = 1.15;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.95, 8), new THREE.MeshLambertMaterial({ color: "#6b3e16" }));
  roof.position.y = 2.35;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.08), new THREE.MeshLambertMaterial({ color: "#2a1a0c" }));
  door.position.set(0, 0.55, 1.2);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10), new THREE.MeshBasicMaterial({ color: "#ffd24a", transparent: true, opacity: 0.12 }));
  glow.position.y = 1.4;
  group.add(body, band, roof, door, glow);
  const bees: THREE.Group[] = [];
  for (let index = 0; index < 8; index += 1) {
    const bee = createGuide("bee");
    bee.scale.setScalar(0.42);
    bee.visible = false;
    group.add(bee);
    bees.push(bee);
  }
  group.userData.glow = glow;
  group.userData.bees = bees;
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) child.castShadow = true;
  });
  return group;
}

export function poseHive(group: THREE.Group, time: number, notes: number) {
  const glow = group.userData.glow as THREE.Mesh;
  const material = glow.material as THREE.MeshBasicMaterial;
  material.opacity = 0.08 + (notes / 20) * 0.62;
  const stage = bloomStage(notes);
  const shown = stage === 0 ? 1 : Math.min(8, stage * 2);
  const bees = group.userData.bees as THREE.Group[];
  bees.forEach((bee, index) => {
    bee.visible = index < shown;
    const angle = time * 0.7 + index * 0.8;
    const radius = 1.7 + (index % 3) * 0.35;
    bee.position.set(Math.cos(angle) * radius, 1.3 + Math.sin(angle * 2) * 0.35, Math.sin(angle) * radius);
  });
}

export function createWisp(): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshLambertMaterial({ color: "#d7e7ff", transparent: true, opacity: 0.88 }),
  );
  body.position.y = 0.35;
  group.add(body);
  return group;
}

const PETAL = ["#e07a8a", "#f2c14b", "#d7a0e8", "#f4f7fb"];

export function createMeadowFlowers(): THREE.Group {
  const group = new THREE.Group();
  for (let index = 0; index < 16; index += 1) {
    const flower = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 5), new THREE.MeshLambertMaterial({ color: "#2f6a40" }));
    stem.position.y = 0.22;
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshLambertMaterial({ color: "#7dcea0" }));
    bud.position.y = 0.48;
    const petals = new THREE.Group();
    for (let petal = 0; petal < 5; petal += 1) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 6), new THREE.MeshLambertMaterial({ color: PETAL[index % PETAL.length] }));
      const angle = (petal / 5) * Math.PI * 2;
      mesh.position.set(Math.cos(angle) * 0.16, 0.5, Math.sin(angle) * 0.16);
      petals.add(mesh);
    }
    petals.visible = false;
    flower.add(stem, bud, petals);
    const angle = (index / 16) * Math.PI * 2;
    const radius = 3.2 + (index % 4) * 0.85;
    flower.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    flower.userData.petals = petals;
    flower.userData.bud = bud;
    group.add(flower);
  }
  return group;
}

export function poseBlooms(group: THREE.Group, notes: number) {
  const stage = bloomStage(notes);
  group.children.forEach((flower) => {
    const petals = flower.userData.petals as THREE.Group;
    const bud = flower.userData.bud as THREE.Mesh;
    petals.visible = stage >= 1;
    const open = stage === 0 ? 0.35 : 0.55 + stage * 0.18;
    petals.scale.setScalar(open);
    bud.scale.setScalar(stage >= 3 ? 0.4 : 1);
    flower.scale.setScalar(0.7 + stage * 0.18);
  });
}
