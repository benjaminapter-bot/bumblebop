import * as THREE from "three";

function box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

export function createCottage(): THREE.Group {
  const house = new THREE.Group();
  house.add(box(2.2, 1.3, 1.6, "#fff4e4", 0, 0.7, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 0.9, 4), new THREE.MeshLambertMaterial({ color: "#e07a8a" }));
  roof.position.y = 1.7;
  roof.rotation.y = Math.PI / 4;
  const door = box(0.42, 0.7, 0.08, "#8a5a32", 0, 0.4, 0.8);
  const windowL = box(0.28, 0.28, 0.06, "#9fd4f0", -0.55, 0.85, 0.8);
  const windowR = box(0.28, 0.28, 0.06, "#9fd4f0", 0.55, 0.85, 0.8);
  house.add(roof, door, windowL, windowR);
  return house;
}

export function buildProp(itemId: string): THREE.Group {
  const group = new THREE.Group();
  if (itemId === "rug") {
    const rug = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), new THREE.MeshLambertMaterial({ color: "#c46b4a" }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.05;
    group.add(rug);
  } else if (itemId === "bed") {
    group.add(box(1.2, 0.3, 0.7, "#8d5a3c", 0, 0.2, 0), box(1.1, 0.12, 0.6, "#f2efe6", 0, 0.38, 0), box(1.15, 0.28, 0.08, "#6b422c", 0, 0.45, -0.34));
  } else if (itemId === "lamp") {
    group.add(box(0.16, 0.45, 0.16, "#6b5344", 0, 0.28, 0));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 8), new THREE.MeshLambertMaterial({ color: "#f0d48a" }));
    shade.position.y = 0.6;
    group.add(shade);
  } else if (itemId === "plant") {
    group.add(box(0.28, 0.22, 0.28, "#a15a32", 0, 0.14, 0));
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshLambertMaterial({ color: "#3e8f45" }));
    leaf.position.y = 0.46;
    group.add(leaf);
  } else if (itemId === "poster") {
    group.add(box(0.7, 0.9, 0.04, "#f6ecd4", 0, 0.7, 0), box(0.2, 0.2, 0.05, "#e2b143", 0, 0.85, 0.03));
  } else if (itemId === "chest") {
    group.add(box(0.7, 0.4, 0.45, "#8d4d2e", 0, 0.24, 0), box(0.72, 0.08, 0.47, "#c47b4a", 0, 0.46, 0));
  } else if (itemId === "shelf") {
    group.add(box(0.9, 0.08, 0.28, "#a67c52", 0, 0.45, 0), box(0.08, 0.45, 0.28, "#a67c52", -0.4, 0.24, 0), box(0.08, 0.45, 0.28, "#a67c52", 0.4, 0.24, 0));
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 6), new THREE.MeshLambertMaterial({ color: "#e2b143" }));
    cup.position.set(0, 0.58, 0);
    group.add(cup);
  } else if (itemId === "garden") {
    group.add(box(0.9, 0.12, 0.7, "#6b442c", 0, 0.08, 0));
    for (const x of [-0.22, 0, 0.22]) {
      const tomato = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshLambertMaterial({ color: "#d24b3a" }));
      tomato.position.set(x, 0.28, 0);
      group.add(tomato);
    }
  } else if (itemId === "tank") {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.4), new THREE.MeshLambertMaterial({ color: "#8ecae6", transparent: true, opacity: 0.55 }));
    glass.position.y = 0.35;
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshLambertMaterial({ color: "#e07a3a" }));
    fish.position.set(0.1, 0.35, 0);
    group.add(glass, fish);
  } else {
    group.add(box(0.4, 0.4, 0.4, "#888", 0, 0.2, 0));
  }
  return group;
}
