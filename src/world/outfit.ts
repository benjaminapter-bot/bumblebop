import * as THREE from "three";
import type { Outfit } from "../shop/catalog";
import { SHOP_BY_ID } from "../shop/catalog";

function mat(color: string) {
  return new THREE.MeshLambertMaterial({ color });
}

export function syncOutfit(group: THREE.Group, outfit: Outfit) {
  const key = JSON.stringify(outfit);
  if (group.userData.outfitKey === key) return;
  group.userData.outfitKey = key;
  const previous = group.userData.outfitNodes as THREE.Object3D[] | undefined;
  previous?.forEach((node) => node.parent?.remove(node));
  const bones = group.userData.bones as { head: THREE.Group; torso: THREE.Group } | undefined;
  if (!bones) return;
  const nodes: THREE.Object3D[] = [];
  const add = (parent: THREE.Object3D, node: THREE.Object3D) => {
    parent.add(node);
    nodes.push(node);
  };
  if (outfit.shirt) {
    const color = SHOP_BY_ID[outfit.shirt]?.color ?? "#c44b4b";
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.32), mat(color));
    shirt.position.y = -0.02;
    add(bones.torso, shirt);
  }
  if (outfit.cape) {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.06), mat("#5b3d8a"));
    cape.position.set(0, -0.05, -0.18);
    add(bones.torso, cape);
  }
  if (outfit.pack) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.16), mat("#8a5a32"));
    pack.position.set(0, 0.02, -0.22);
    add(bones.torso, pack);
  }
  if (outfit.glasses) {
    const glasses = new THREE.Group();
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 10), mat("#222"));
    lens.position.x = -0.07;
    const lens2 = lens.clone();
    lens2.position.x = 0.07;
    glasses.add(lens, lens2);
    glasses.position.set(0, 0.02, 0.16);
    add(bones.head, glasses);
  }
  if (outfit.hat === "crown") {
    const crown = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), mat("#e2b143"));
      spike.position.set((i - 1.5) * 0.09, 0.28, 0);
      crown.add(spike);
    }
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.2), mat("#e2b143"));
    band.position.y = 0.2;
    crown.add(band);
    add(bones.head, crown);
  } else if (outfit.hat === "hat-wizard") {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), mat("#3d4a9a"));
    hat.position.y = 0.38;
    add(bones.head, hat);
  } else if (outfit.hat === "cap-prop") {
    const cap = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat("#d24b4b"));
    dome.scale.y = 0.55;
    dome.position.y = 0.22;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.06), mat("#f4f4f4"));
    blade.position.y = 0.34;
    cap.add(dome, blade);
    group.userData.propeller = blade;
    add(bones.head, cap);
  } else if (outfit.hat === "ears-bunny") {
    const ears = new THREE.Group();
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.22, 2, 6), mat("#f2c2d0"));
    ear.position.set(-0.08, 0.36, 0);
    const ear2 = ear.clone();
    ear2.position.x = 0.08;
    ears.add(ear, ear2);
    add(bones.head, ears);
  } else {
    group.userData.propeller = undefined;
  }
  if (outfit.pet) {
    const pet = new THREE.Group();
    const color = outfit.pet === "pet-dragon" ? "#6dbf6a" : outfit.pet === "pet-kit" ? "#e8d7b0" : "#c48a4a";
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.4), mat(color));
    body.position.y = 0.16;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), mat(color));
    head.position.set(0, 0.26, 0.18);
    pet.add(body, head);
    if (outfit.pet === "pet-dragon") {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.12), mat("#8fd18c"));
      wing.position.set(0.18, 0.24, 0);
      pet.add(wing);
    }
    pet.position.set(0.15, 0.22, -0.85);
    add(group, pet);
    group.userData.pet = pet;
  } else {
    group.userData.pet = undefined;
  }
  group.userData.outfitNodes = nodes;
}

export function petHover(time: number) {
  return 0.22 + Math.sin(time * 7) * 0.04;
}

const PET_DANCES = new Set(["wiggle", "robot", "chicken", "spin", "swing", "noodle", "dance", "cheer"]);

export function tickOutfit(group: THREE.Group, time: number, emote?: string | null) {
  const blade = group.userData.propeller as THREE.Object3D | undefined;
  if (blade) blade.rotation.y = time * 14;
  const pet = group.userData.pet as THREE.Object3D | undefined;
  if (!pet) return;
  const dancing = Boolean(emote && PET_DANCES.has(emote));
  pet.position.y = petHover(time) + (dancing ? 0.1 : 0);
  pet.rotation.z = dancing ? Math.sin(time * 8) * 0.6 : 0;
  pet.rotation.y = emote === "spin" ? time * 6 : 0;
}
