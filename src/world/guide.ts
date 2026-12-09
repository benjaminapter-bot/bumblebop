import * as THREE from "three";

export type GuideLook = "amber" | "snow" | "berry" | "bee";

const COLORS: Record<GuideLook, { body: string; ear: string; glow: string }> = {
  amber: { body: "#e08a2e", ear: "#f2c48a", glow: "#ffd27a" },
  snow: { body: "#f4f7fb", ear: "#d7e4f2", glow: "#d7f4ff" },
  berry: { body: "#c45b78", ear: "#f2b3c4", glow: "#ffc1d4" },
  bee: { body: "#f2c14b", ear: "#2a1a0c", glow: "#ffe08a" },
};

export function createGuide(look: GuideLook = "amber"): THREE.Group {
  const palette = COLORS[look] ?? COLORS.amber;
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 4, 8), new THREE.MeshLambertMaterial({ color: palette.body }));
  body.position.y = 0.32;
  body.rotation.z = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshLambertMaterial({ color: palette.body }));
  head.position.set(0.22, 0.4, 0);
  const earMat = new THREE.MeshLambertMaterial({ color: palette.ear });
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), earMat);
  earL.position.set(0.18, 0.56, 0.06);
  const earR = earL.clone();
  earR.position.z = -0.06;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 5), new THREE.MeshLambertMaterial({ color: palette.ear }));
  tail.position.set(-0.28, 0.36, 0);
  tail.rotation.z = Math.PI / 2;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshBasicMaterial({ color: palette.glow, transparent: true, opacity: 0.28 }));
  glow.position.y = 0.36;
  group.add(body, head, earL, earR, tail, glow);
  group.userData.glow = glow;
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) child.castShadow = true;
  });
  return group;
}

export function poseGuide(group: THREE.Group, time: number, cheer: boolean, groundY: number) {
  const hop = cheer ? Math.abs(Math.sin(time * 10)) * 0.16 : Math.sin(time * 3) * 0.04;
  group.position.y = groundY + hop;
  group.rotation.z = Math.sin(time * (cheer ? 12 : 6)) * (cheer ? 0.25 : 0.06);
  const glow = group.userData.glow as THREE.Mesh | undefined;
  if (glow) {
    const material = glow.material as THREE.MeshBasicMaterial;
    material.opacity = cheer ? 0.55 : 0.25 + Math.sin(time * 4) * 0.08;
  }
}
