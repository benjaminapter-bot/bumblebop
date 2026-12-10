import * as THREE from "three";
import { EMOTE_BY_ID } from "../sim/emotes";

export type Locomotion = "idle" | "walk" | "run" | "jump" | "dodge";

export function locomotionOf(input: { moving: boolean; sprint: boolean; airborne: boolean; dodging: boolean }): Locomotion {
  if (input.dodging) return "dodge";
  if (input.airborne) return "jump";
  if (!input.moving) return "idle";
  return input.sprint ? "run" : "walk";
}

interface Bones {
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  robe: THREE.MeshLambertMaterial;
  skin: THREE.MeshLambertMaterial;
  hair: THREE.MeshLambertMaterial;
  accent: THREE.MeshLambertMaterial;
}

function hang(width: number, height: number, depth: number, material: THREE.Material, drop: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.y = -drop;
  mesh.castShadow = true;
  return mesh;
}

export function createFigure(robe: string, hair: string, skin: string, accent: string): THREE.Group {
  const robeMat = new THREE.MeshLambertMaterial({ color: robe });
  const skinMat = new THREE.MeshLambertMaterial({ color: skin });
  const hairMat = new THREE.MeshLambertMaterial({ color: hair });
  const accentMat = new THREE.MeshLambertMaterial({ color: accent });
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.78;
  const torso = new THREE.Group();
  torso.position.y = 0.28;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.28), robeMat);
  body.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.3), accentMat);
  trim.position.y = 0.16;
  const armL = new THREE.Group();
  armL.position.set(-0.32, 0.16, 0);
  armL.add(hang(0.12, 0.42, 0.12, robeMat, 0.2));
  const armR = new THREE.Group();
  armR.position.set(0.32, 0.16, 0);
  armR.add(hang(0.12, 0.42, 0.12, robeMat, 0.2));
  const head = new THREE.Group();
  head.position.y = 0.42;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skinMat);
  skull.castShadow = true;
  const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), hairMat);
  hairMesh.position.y = 0.1;
  hairMesh.scale.y = 0.65;
  head.add(skull, hairMesh);
  torso.add(body, trim, armL, armR, head);
  const legL = new THREE.Group();
  legL.position.x = -0.12;
  legL.add(hang(0.14, 0.46, 0.14, robeMat, 0.22));
  const legR = new THREE.Group();
  legR.position.x = 0.12;
  legR.add(hang(0.14, 0.46, 0.14, robeMat, 0.22));
  hips.add(legL, legR, torso);
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.46, 8), robeMat);
  skirt.position.y = 0.42;
  skirt.visible = false;
  hips.add(skirt);
  root.add(hips);
  root.userData.skirt = skirt;
  const bones: Bones = { hips, torso, head, armL, armR, legL, legR, robe: robeMat, skin: skinMat, hair: hairMat, accent: accentMat };
  root.userData.bones = bones;
  return root;
}

export function paintFigure(group: THREE.Group, robe: string, hair: string, skin: string, accent: string, body?: "girl" | "boy") {
  const bones = group.userData.bones as Bones | undefined;
  if (!bones) return;
  bones.robe.color.set(robe);
  bones.hair.color.set(hair);
  bones.skin.color.set(skin);
  bones.accent.color.set(accent);
  const skirt = group.userData.skirt as THREE.Mesh | undefined;
  if (skirt) skirt.visible = body === "girl";
}

export function poseFigure(
  group: THREE.Group,
  state: { locomotion: Locomotion; emote?: string | null; time: number; phase: number },
) {
  const bones = group.userData.bones as Bones | undefined;
  if (!bones) return;
  bones.hips.position.set(0, 0.78, 0);
  bones.hips.rotation.set(0, 0, 0);
  bones.torso.rotation.set(0, 0, 0);
  bones.head.rotation.set(0, 0, 0);
  bones.armL.rotation.set(0, 0, 0);
  bones.armR.rotation.set(0, 0, 0);
  bones.legL.rotation.set(0, 0, 0);
  bones.legR.rotation.set(0, 0, 0);
  const emote = state.emote ? EMOTE_BY_ID[state.emote] : undefined;
  if (emote && applyEmote(bones, emote.id, state.time)) return;
  const t = state.time;
  if (state.locomotion === "dodge") {
    bones.torso.rotation.x = 0.7;
    bones.armL.rotation.x = -1.3;
    bones.armR.rotation.x = -1.3;
    bones.legL.rotation.x = -1.15;
    bones.legR.rotation.x = -1.15;
    bones.head.rotation.x = 0.4;
    return;
  }
  if (state.locomotion === "jump") {
    bones.hips.position.y = 0.86;
    bones.armL.rotation.x = -2.3;
    bones.armR.rotation.x = -2.3;
    bones.legL.rotation.x = -0.7;
    bones.legR.rotation.x = -0.45;
    return;
  }
  if (state.locomotion === "walk" || state.locomotion === "run") {
    const amp = state.locomotion === "run" ? 1.05 : 0.7;
    const swing = Math.sin(state.phase) * amp;
    bones.legL.rotation.x = swing;
    bones.legR.rotation.x = -swing;
    bones.armL.rotation.x = -swing;
    bones.armR.rotation.x = swing;
    bones.hips.position.y = 0.78 + Math.abs(Math.sin(state.phase * 2)) * (state.locomotion === "run" ? 0.08 : 0.05);
    bones.torso.rotation.y = swing * 0.15;
    return;
  }
  bones.hips.position.y = 0.78 + Math.sin(t * 2.2) * 0.025;
  bones.torso.rotation.x = Math.sin(t * 2.2) * 0.04;
  bones.armL.rotation.x = Math.sin(t * 1.6) * 0.08;
  bones.armR.rotation.x = Math.sin(t * 1.6 + 1) * 0.08;
}

function applyEmote(bones: Bones, id: string, time: number): boolean {
  const hop = Math.abs(Math.sin(time * 8));
  if (id === "dance") {
    bones.hips.position.y = 0.78 + hop * 0.08;
    bones.hips.rotation.y = Math.sin(time * 6) * 0.55;
    bones.armL.rotation.x = -1.2 + Math.sin(time * 8) * 0.5;
    bones.armR.rotation.x = -1.2 + Math.sin(time * 8 + 2) * 0.5;
    bones.legL.rotation.x = Math.sin(time * 6) * 0.35;
    bones.legR.rotation.x = -Math.sin(time * 6) * 0.35;
    return true;
  }
  if (id === "chicken") {
    bones.hips.position.y = 0.78 + hop * 0.16;
    bones.armL.rotation.z = 0.6 + Math.sin(time * 16) * 0.9;
    bones.armR.rotation.z = -0.6 - Math.sin(time * 16) * 0.9;
    bones.legL.rotation.x = hop * 0.4;
    bones.head.rotation.x = Math.sin(time * 16) * 0.2;
    return true;
  }
  if (id === "noodle") {
    bones.armL.rotation.x = Math.sin(time * 7) * 1.3;
    bones.armL.rotation.z = Math.sin(time * 5) * 0.8;
    bones.armR.rotation.x = Math.sin(time * 6 + 1) * 1.3;
    bones.armR.rotation.z = Math.sin(time * 9) * 0.8;
    bones.head.rotation.z = Math.sin(time * 4) * 0.25;
    return true;
  }
  if (id === "wave") {
    bones.armR.rotation.x = -2.6;
    bones.armR.rotation.z = Math.sin(time * 9) * 0.85;
    bones.armR.rotation.y = Math.sin(time * 9) * 0.35;
    return true;
  }
  if (id === "wiggle") {
    bones.hips.position.y = 0.78 + hop * 0.12;
    bones.hips.rotation.z = Math.sin(time * 8) * 0.35;
    bones.torso.rotation.z = Math.sin(time * 8) * 0.45;
    bones.armL.rotation.z = 0.8 + Math.sin(time * 8) * 0.6;
    bones.armR.rotation.z = -0.8 + Math.sin(time * 8) * 0.6;
    return true;
  }
  if (id === "robot") {
    const step = Math.sin(time * 4) > 0 ? 1 : -1;
    bones.torso.rotation.y = step * 0.45;
    bones.armL.rotation.x = step > 0 ? -1.4 : -0.2;
    bones.armR.rotation.x = step > 0 ? -0.2 : -1.4;
    bones.armL.rotation.z = 0.4;
    bones.armR.rotation.z = -0.4;
    bones.legL.rotation.x = step * 0.4;
    bones.legR.rotation.x = -step * 0.4;
    return true;
  }
  if (id === "swing") {
    const swing = Math.sin(time * 6);
    bones.armL.rotation.x = -0.4 + swing * 1.3;
    bones.armR.rotation.x = -0.4 - swing * 1.3;
    bones.hips.rotation.y = swing * 0.35;
    return true;
  }
  if (id === "flex") {
    bones.armL.rotation.z = 1.35;
    bones.armR.rotation.z = -1.35;
    bones.armL.rotation.x = -0.4;
    bones.armR.rotation.x = -0.4;
    bones.torso.rotation.y = Math.sin(time * 3) * 0.15;
    return true;
  }
  if (id === "spin") {
    bones.hips.rotation.y = time * 8;
    bones.armL.rotation.z = 1.1;
    bones.armR.rotation.z = -1.1;
    return true;
  }
  if (id === "bow") {
    bones.torso.rotation.x = 0.95;
    bones.head.rotation.x = 0.3;
    bones.armL.rotation.x = 0.4;
    bones.armR.rotation.x = 0.4;
    return true;
  }
  if (id === "laugh") {
    bones.hips.position.y = 0.78 + hop * 0.1;
    bones.head.rotation.z = Math.sin(time * 14) * 0.2;
    bones.armL.rotation.x = -0.6;
    bones.armR.rotation.x = -0.6;
    return true;
  }
  if (id === "cheer") {
    bones.hips.position.y = 0.78 + hop * 0.32;
    bones.armL.rotation.x = -2.85;
    bones.armR.rotation.x = -2.85;
    bones.armL.rotation.z = 0.25;
    bones.armR.rotation.z = -0.25;
    return true;
  }
  if (id === "sit") {
    bones.hips.position.y = 0.42;
    bones.legL.rotation.x = -1.35;
    bones.legR.rotation.x = -1.35;
    bones.torso.rotation.x = -0.15;
    bones.armL.rotation.x = 0.3;
    bones.armR.rotation.x = 0.3;
    return true;
  }
  return false;
}

export function propMarker(kind: string): THREE.Group {
  const group = new THREE.Group();
  const color = kind === "wisp" ? "#d7e7ff" : kind === "breath" ? "#8fd0e8" : kind === "journal" ? "#c4a574" : kind === "sign" ? "#e4c78a" : "#6e8f78";
  const mesh = new THREE.Mesh(
    kind === "breath" ? new THREE.SphereGeometry(0.35, 10, 8) : new THREE.BoxGeometry(0.5, kind === "sign" ? 0.9 : 0.45, 0.4),
    new THREE.MeshLambertMaterial({ color }),
  );
  mesh.position.y = 0.4;
  mesh.castShadow = true;
  group.add(mesh);
  return group;
}
