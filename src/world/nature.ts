import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MAP_H, MAP_W, TILE, TILES, type Tile } from "./map";

const windTime = { value: 0 };

const BASE: Record<Tile, string> = {
  grass: "#3b7a45",
  path: "#b08958",
  water: "#1d6a86",
  snow: "#e7eef5",
  rock: "#8b97a3",
  tree: "#3b7a45",
  book: "#4a3568",
  lab: "#1f6d74",
  market: "#a85a32",
  forge: "#5a342c",
  grove: "#3e7a55",
  haven: "#3f8f62",
  gallery: "#6a3d78",
  flower: "#4e8a58",
  bridge: "#a68448",
};

function hash(x: number, y: number) {
  return Math.abs((x * 73 + y * 151 + 19) % 97);
}

function canvasTexture(canvas: HTMLCanvasElement, repeat = false) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  return texture;
}

function barkTexture(base: string, dark: string, light: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvasTexture(canvas, true);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 256);
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? dark : light;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    const x = (i * 19) % 128;
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 8, 70, x - 10, 150, x + 3, 256);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.ellipse(12 + ((i * 37) % 100), 20 + i * 28, 5, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return canvasTexture(canvas, true);
}

function grassBladeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvasTexture(canvas);
  ctx.clearRect(0, 0, 64, 64);
  for (let i = 0; i < 7; i += 1) {
    ctx.strokeStyle = i % 2 === 0 ? "#d7e7a4" : "#2c6a34";
    ctx.lineWidth = 3;
    ctx.beginPath();
    const x = 16 + i * 5;
    ctx.moveTo(x, 62);
    ctx.quadraticCurveTo(x + (i - 3) * 2, 28, x + (i - 3) * 7, 4);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function rgbOf(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function groundTexture() {
  const cell = 4;
  const width = MAP_W * cell;
  const height = MAP_H * cell;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvasTexture(canvas);
  const image = ctx.createImageData(width, height);
  const pixels = image.data;
  const lookup = new Map<Tile, [number, number, number]>(Object.entries(BASE).map(([tile, hex]) => [tile as Tile, rgbOf(hex)]));
  for (let y = 0; y < height; y += 1) {
    const tileY = Math.min(MAP_H - 1, Math.floor(y / cell));
    for (let x = 0; x < width; x += 1) {
      const tileX = Math.min(MAP_W - 1, Math.floor(x / cell));
      const tile = TILES[tileY * MAP_W + tileX];
      const base = lookup.get(tile) ?? [60, 120, 70];
      const wave = Math.sin(x * 0.17 + y * 0.11) * 14 + Math.sin(x * 0.05 - y * 0.04) * 10;
      const speckle = ((x * 17 + y * 29) % 9) - 4;
      const index = (y * width + x) * 4;
      pixels[index] = Math.max(0, Math.min(255, base[0] + wave * 0.55 + speckle));
      pixels[index + 1] = Math.max(0, Math.min(255, base[1] + wave + speckle));
      pixels[index + 2] = Math.max(0, Math.min(255, base[2] + wave * 0.35 + speckle));
      pixels[index + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const texture = canvasTexture(canvas);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

function windy(material: THREE.Material, strength: number) {
  material.customProgramCacheKey = () => `wind-${strength}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windTime;
    shader.uniforms.uWind = { value: strength };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uWind;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float gust = sin(uTime * 1.2 + position.x * 0.35 + position.z * 0.2);
        float lift = max(0.0, position.y);
        transformed.x += gust * uWind * lift;
        transformed.z += cos(uTime * 0.9 + position.z * 0.4) * uWind * lift * 0.65;`,
      );
  };
  return material;
}

function paintLeaves(geometry: THREE.BufferGeometry, tint: THREE.Color) {
  const position = geometry.attributes.position;
  const colors = new Float32Array(position.count * 3);
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < position.count; i += 1) {
    const y = position.getY(i);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const span = Math.max(0.001, maxY - minY);
  for (let i = 0; i < position.count; i += 1) {
    const light = (position.getY(i) - minY) / span;
    const color = tint.clone().multiplyScalar(0.62 + light * 0.55);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return geometry;
}

function leafBlob(radius: number, x: number, y: number, z: number) {
  const blob = new THREE.IcosahedronGeometry(radius, 1);
  blob.translate(x, y, z);
  return blob;
}

function branch(length: number, tilt: number, yaw: number, height: number) {
  const limb = new THREE.CylinderGeometry(0.035, 0.07, length, 5);
  limb.translate(0, length / 2, 0);
  limb.rotateZ(tilt);
  limb.rotateY(yaw);
  limb.translate(0, height, 0);
  return limb;
}

function broadleaf(tint: string, trunkHeight: number, spread: number) {
  const parts = [
    leafBlob(spread * 0.72, 0, trunkHeight + spread * 0.15, 0),
    leafBlob(spread * 0.5, spread * 0.55, trunkHeight - 0.05, 0.1),
    leafBlob(spread * 0.48, -spread * 0.5, trunkHeight, 0.15),
    leafBlob(spread * 0.42, 0.1, trunkHeight + 0.05, spread * 0.5),
    leafBlob(spread * 0.4, -0.05, trunkHeight + 0.08, -spread * 0.48),
    leafBlob(spread * 0.36, 0, trunkHeight + spread * 0.55, 0),
  ];
  return paintLeaves(mergeGeometries(parts) ?? parts[0], new THREE.Color(tint));
}

function pineCrown(trunkHeight: number) {
  const cones = [1.05, 0.78, 0.5].map((radius, index) => {
    const cone = new THREE.ConeGeometry(radius, 1.05, 7);
    cone.translate(0, trunkHeight + index * 0.62, 0);
    return cone;
  });
  return paintLeaves(mergeGeometries(cones) ?? cones[0], new THREE.Color("#1d5c30"));
}

function fruitCrown(tint: string, trunkHeight: number) {
  const leaves = broadleaf(tint, trunkHeight, 0.85);
  const fruits = [0, 1, 2, 3].map((index) => {
    const fruit = new THREE.IcosahedronGeometry(0.08, 0);
    const angle = index * 1.6;
    fruit.translate(Math.cos(angle) * 0.45, trunkHeight + 0.15, Math.sin(angle) * 0.45);
    const red = new Float32Array(fruit.attributes.position.count * 3);
    for (let i = 0; i < red.length; i += 3) {
      red[i] = 0.75;
      red[i + 1] = 0.18;
      red[i + 2] = 0.14;
    }
    fruit.setAttribute("color", new THREE.BufferAttribute(red, 3));
    return fruit;
  });
  return mergeGeometries([leaves, ...fruits]) ?? leaves;
}

function trunkOf(top: number, bottom: number, height: number, limbs: THREE.BufferGeometry[]) {
  const trunk = new THREE.CylinderGeometry(top, bottom, height, 7);
  trunk.translate(0, height / 2, 0);
  return mergeGeometries([trunk, ...limbs]) ?? trunk;
}

interface Kind {
  trunk: THREE.BufferGeometry;
  crown: THREE.BufferGeometry;
  bark: THREE.CanvasTexture | THREE.Texture;
  places: THREE.Matrix4[];
  colors: THREE.Color[];
}

function makeKinds(): Kind[] {
  const oak: Kind = {
    trunk: trunkOf(0.16, 0.32, 1.7, [branch(0.7, 0.8, 0.2, 1.05), branch(0.62, -0.7, 1.4, 1.15), branch(0.5, 0.55, 2.6, 1.25)]),
    crown: broadleaf("#2f7a3a", 1.45, 0.95),
    bark: barkTexture("#6b4428", "#3a2416", "#a56a3c"),
    places: [],
    colors: [],
  };
  const pine: Kind = {
    trunk: trunkOf(0.1, 0.2, 2.15, [branch(0.45, 0.9, 0.4, 0.9), branch(0.4, -0.85, 2.2, 1.15)]),
    crown: pineCrown(1.15),
    bark: barkTexture("#5a3a28", "#2c1c12", "#8a5a38"),
    places: [],
    colors: [],
  };
  const birch: Kind = {
    trunk: trunkOf(0.1, 0.16, 1.9, [branch(0.55, 0.6, 0.8, 1.2), branch(0.48, -0.65, 2.4, 1.35)]),
    crown: broadleaf("#7ea84a", 1.55, 0.72),
    bark: barkTexture("#efe6d4", "#2a2a28", "#f7f1e4"),
    places: [],
    colors: [],
  };
  const apple: Kind = {
    trunk: trunkOf(0.14, 0.26, 1.35, [branch(0.6, 0.85, 0.3, 0.85), branch(0.55, -0.75, 2.1, 0.95)]),
    crown: fruitCrown("#3d8a40", 1.15),
    bark: barkTexture("#7a4e30", "#3d2818", "#c48a52"),
    places: [],
    colors: [],
  };
  return [oak, pine, birch, apple];
}

function plant(kind: Kind, cast: boolean) {
  if (!kind.places.length) return [];
  const trunkMat = windy(new THREE.MeshLambertMaterial({ map: kind.bark }), 0.012);
  const crownMat = windy(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.04);
  const trunks = new THREE.InstancedMesh(kind.trunk, trunkMat, kind.places.length);
  const crowns = new THREE.InstancedMesh(kind.crown, crownMat, kind.places.length);
  kind.places.forEach((matrix, index) => {
    trunks.setMatrixAt(index, matrix);
    crowns.setMatrixAt(index, matrix);
    trunks.setColorAt(index, kind.colors[index]);
  });
  trunks.castShadow = cast;
  trunks.receiveShadow = true;
  crowns.receiveShadow = true;
  return [trunks, crowns];
}

export function dressMeadow(scene: THREE.Scene, castShadows: boolean, worldScale: number, groundY: number) {
  const spanX = MAP_W * TILE * worldScale;
  const spanZ = MAP_H * TILE * worldScale;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(spanX, spanZ),
    new THREE.MeshLambertMaterial({ map: groundTexture() }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(spanX / 2, groundY - 0.02, spanZ / 2);
  ground.receiveShadow = true;
  scene.add(ground);

  const kinds = makeKinds();
  const tufts: THREE.Matrix4[] = [];
  const bushes: THREE.Matrix4[] = [];
  const rocks: THREE.Matrix4[] = [];
  const flowers: THREE.Matrix4[][] = [[], [], []];
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const tile = TILES[y * MAP_W + x];
      const wx = (x + 0.5) * TILE * worldScale;
      const wz = (y + 0.5) * TILE * worldScale;
      const spin = hash(x, y);
      if (tile === "tree") {
        const kind = kinds[spin % kinds.length];
        const scale = 0.82 + (spin % 7) * 0.08;
        dummy.position.set(wx + ((spin % 5) - 2) * 0.12, groundY, wz + ((spin % 3) - 1) * 0.12);
        dummy.rotation.set(0, (spin % 19) * 0.33, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        kind.places.push(dummy.matrix.clone());
        tint.set(kinds.indexOf(kind) === 2 ? "#f4efe4" : "#c48a5a");
        tint.offsetHSL(0, 0, ((spin % 5) - 2) * 0.03);
        kind.colors.push(tint.clone());
      } else if (tile === "rock" || (tile === "grass" && spin % 19 === 4)) {
        dummy.position.set(wx, groundY + 0.12, wz);
        dummy.rotation.set(spin, spin * 0.5, 0);
        dummy.scale.set(0.55 + (spin % 4) * 0.15, 0.35 + (spin % 3) * 0.1, 0.5 + (spin % 5) * 0.1);
        dummy.updateMatrix();
        rocks.push(dummy.matrix.clone());
      } else if ((tile === "grass" || tile === "grove" || tile === "flower" || tile === "haven") && spin % 3 === 0) {
        dummy.position.set(wx + ((spin % 5) - 2) * 0.2, groundY, wz);
        dummy.rotation.set(0, spin, 0);
        dummy.scale.setScalar(0.7 + (spin % 4) * 0.15);
        dummy.updateMatrix();
        tufts.push(dummy.matrix.clone());
      }
      if ((tile === "grass" || tile === "grove") && spin % 8 === 1) {
        dummy.position.set(wx, groundY, wz);
        dummy.rotation.set(0, spin * 0.2, 0);
        dummy.scale.setScalar(0.45 + (spin % 3) * 0.08);
        dummy.updateMatrix();
        bushes.push(dummy.matrix.clone());
      }
      if ((tile === "grass" || tile === "flower" || tile === "grove" || tile === "haven") && spin % 6 === 2) {
        dummy.position.set(wx, groundY + 0.08, wz);
        dummy.rotation.set(0, spin, 0);
        dummy.scale.setScalar(0.7);
        dummy.updateMatrix();
        flowers[spin % 3].push(dummy.matrix.clone());
      }
    }
  }

  for (const mesh of kinds.flatMap((kind) => plant(kind, castShadows))) scene.add(mesh);

  const shade = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.95, 8),
    new THREE.MeshBasicMaterial({ color: "#16321c", transparent: true, opacity: 0.28, depthWrite: false }),
    kinds.reduce((sum, kind) => sum + kind.places.length, 0),
  );
  let shadeIndex = 0;
  for (const kind of kinds) {
    for (const matrix of kind.places) {
      dummy.position.set(matrix.elements[12], groundY + 0.03, matrix.elements[14]);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      const scale = Math.hypot(matrix.elements[0], matrix.elements[1], matrix.elements[2]);
      dummy.scale.set(scale, scale, 1);
      dummy.updateMatrix();
      shade.setMatrixAt(shadeIndex, dummy.matrix);
      shadeIndex += 1;
    }
  }
  scene.add(shade);

  if (tufts.length) {
    const blades = new THREE.InstancedMesh(
      mergeGeometries([
        (() => {
          const plane = new THREE.PlaneGeometry(0.55, 0.72);
          plane.translate(0, 0.36, 0);
          return plane;
        })(),
        (() => {
          const plane = new THREE.PlaneGeometry(0.55, 0.72);
          plane.translate(0, 0.36, 0);
          plane.rotateY(Math.PI / 2);
          return plane;
        })(),
      ]) ?? new THREE.PlaneGeometry(0.5, 0.7),
      windy(new THREE.MeshLambertMaterial({ map: grassBladeTexture(), alphaTest: 0.35, side: THREE.DoubleSide }), 0.12),
      tufts.length,
    );
    tufts.forEach((matrix, index) => blades.setMatrixAt(index, matrix));
    blades.receiveShadow = true;
    scene.add(blades);
  }

  if (bushes.length) {
    const bush = new THREE.InstancedMesh(
      broadleaf("#2a6b38", 0.25, 0.7),
      windy(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.03),
      bushes.length,
    );
    bushes.forEach((matrix, index) => bush.setMatrixAt(index, matrix));
    scene.add(bush);
  }

  if (rocks.length) {
    const rock = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      new THREE.MeshLambertMaterial({ color: "#8d877c" }),
      rocks.length,
    );
    rocks.forEach((matrix, index) => rock.setMatrixAt(index, matrix));
    rock.castShadow = castShadows;
    rock.receiveShadow = true;
    scene.add(rock);
  }

  ["#e07a8a", "#f2d56a", "#f7f4ea"].forEach((color, index) => {
    const bunch = flowers[index];
    if (!bunch.length) return;
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 5), new THREE.MeshLambertMaterial({ color }), bunch.length);
    bunch.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    scene.add(mesh);
  });

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(80, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: "varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `varying vec3 vPos;
        void main(){
          float h = normalize(vPos).y;
          vec3 zenith = vec3(0.42, 0.64, 0.90);
          vec3 horizon = vec3(0.80, 0.88, 0.78);
          vec3 warm = vec3(0.98, 0.86, 0.62);
          float lift = smoothstep(-0.08, 0.45, h);
          vec3 col = mix(horizon, zenith, lift);
          float sun = pow(max(0.0, dot(normalize(vPos), normalize(vec3(0.45, 0.32, 0.15)))), 36.0);
          col = mix(col, warm, sun);
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  scene.add(sky);

  const sun = new THREE.DirectionalLight("#fff1d2", 1.35);
  sun.castShadow = castShadows;
  sun.shadow.mapSize.set(castShadows && window.innerWidth >= 820 ? 1024 : 512, castShadows && window.innerWidth >= 820 ? 1024 : 512);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -16;
  sun.shadow.bias = -0.0004;
  const sunTarget = new THREE.Object3D();
  scene.add(sun, sunTarget);
  sun.target = sunTarget;

  scene.onBeforeRender = () => {
    windTime.value = performance.now() * 0.001;
    const camera = scene.userData.viewCamera as THREE.Camera | undefined;
    if (!camera) return;
    sky.position.copy(camera.position);
    sun.position.set(camera.position.x + 14, 26, camera.position.z + 6);
    sunTarget.position.set(camera.position.x, groundY, camera.position.z);
  };
}
