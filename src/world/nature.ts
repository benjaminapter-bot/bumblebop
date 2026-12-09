import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MAP_H, MAP_W, TILE, TILES } from "./map";
import { bridgeTiles, buildTerrainMesh, groundAt, waterTiles } from "./terrain";
import { addTown } from "./town";

const windTime = { value: 0 };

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
  const ground = new THREE.Mesh(buildTerrainMesh(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);
  const water = new THREE.Mesh(waterSheet(), waterMaterial());
  scene.add(water);
  for (const spot of bridgeTiles()) {
    const deck = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.5), new THREE.MeshLambertMaterial({ color: "#a56b3a" }));
    board.position.y = 0.35;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.12), new THREE.MeshLambertMaterial({ color: "#5a3a24" }));
    postL.position.set(-0.9, 0.55, -0.6);
    const postR = postL.clone();
    postR.position.z = 0.6;
    const railL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: "#6b4428" }));
    railL.position.set(0, 0.85, -0.6);
    const railR = railL.clone();
    railR.position.z = 0.55;
    deck.add(board, postL, postR, railL, railR);
    deck.position.set(spot.x * worldScale, groundAt(spot.x, spot.y), spot.y * worldScale);
    scene.add(deck);
  }
  addLife(scene, worldScale);
  addTown(scene);

  const kinds = makeKinds();
  const tufts: THREE.Matrix4[] = [];
  const bushes: THREE.Matrix4[] = [];
  const rocks: THREE.Matrix4[] = [];
  const flowers: THREE.Matrix4[][] = [[], [], [], []];
  const blossoms: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let y = 0; y < MAP_H; y += 1) {
    for (let x = 0; x < MAP_W; x += 1) {
      const tile = TILES[y * MAP_W + x];
      const px = (x + 0.5) * TILE;
      const py = (y + 0.5) * TILE;
      const wx = px * worldScale;
      const wz = py * worldScale;
      const gy = groundAt(px, py);
      const spin = hash(x, y);
      if (tile === "tree") {
        const kind = kinds[spin % kinds.length];
        const scale = 0.82 + (spin % 7) * 0.08;
        dummy.position.set(wx + ((spin % 5) - 2) * 0.12, gy, wz + ((spin % 3) - 1) * 0.12);
        dummy.rotation.set(0, (spin % 19) * 0.33, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        kind.places.push(dummy.matrix.clone());
        tint.set(kinds.indexOf(kind) === 2 ? "#f4efe4" : "#c48a5a");
        tint.offsetHSL(0, 0, ((spin % 5) - 2) * 0.03);
        kind.colors.push(tint.clone());
      } else if (tile === "rock" || (tile === "grass" && spin % 19 === 4)) {
        dummy.position.set(wx, gy + 0.12, wz);
        dummy.rotation.set(spin, spin * 0.5, 0);
        dummy.scale.set(0.55 + (spin % 4) * 0.15, 0.35 + (spin % 3) * 0.1, 0.5 + (spin % 5) * 0.1);
        dummy.updateMatrix();
        rocks.push(dummy.matrix.clone());
      } else if ((tile === "grass" || tile === "grove" || tile === "flower" || tile === "haven") && spin % 3 === 0) {
        dummy.position.set(wx + ((spin % 5) - 2) * 0.2, gy, wz);
        dummy.rotation.set(0, spin, 0);
        dummy.scale.setScalar(0.7 + (spin % 4) * 0.15);
        dummy.updateMatrix();
        tufts.push(dummy.matrix.clone());
      }
      if ((tile === "grass" || tile === "grove") && spin % 8 === 1) {
        dummy.position.set(wx, gy, wz);
        dummy.rotation.set(0, spin * 0.2, 0);
        dummy.scale.setScalar(0.45 + (spin % 3) * 0.08);
        dummy.updateMatrix();
        bushes.push(dummy.matrix.clone());
      }
      if ((tile === "grass" || tile === "flower" || tile === "grove" || tile === "haven" || tile === "park" || tile === "yard") && (tile === "park" || tile === "yard" ? spin % 2 === 0 : spin % 6 === 2)) {
        dummy.position.set(wx, gy + 0.08, wz);
        dummy.rotation.set(0, spin, 0);
        dummy.scale.setScalar(0.7);
        dummy.updateMatrix();
        flowers[spin % 4].push(dummy.matrix.clone());
        if (tile === "park" || tile === "yard") {
          dummy.position.x += 0.28;
          dummy.updateMatrix();
          flowers[(spin + 1) % 4].push(dummy.matrix.clone());
          dummy.position.z += 0.22;
          dummy.updateMatrix();
          flowers[(spin + 2) % 4].push(dummy.matrix.clone());
        }
        if ((tile === "park" || tile === "yard") && spin % 5 === 1 && blossoms.length < 90) {
          dummy.position.set(wx, gy, wz);
          dummy.scale.setScalar(0.85 + (spin % 3) * 0.15);
          dummy.updateMatrix();
          blossoms.push(dummy.matrix.clone());
        }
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
      dummy.position.set(matrix.elements[12], matrix.elements[13] + 0.03, matrix.elements[14]);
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

  if (blossoms.length) {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.08, 0.8, 5), new THREE.MeshLambertMaterial({ color: "#7a4e30" }), blossoms.length);
    const crown = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 7, 5), new THREE.MeshLambertMaterial({ color: "#f7b6d2" }), blossoms.length);
    const white = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 5), new THREE.MeshLambertMaterial({ color: "#fffaf6" }), blossoms.length);
    blossoms.forEach((matrix, index) => {
      trunk.setMatrixAt(index, matrix);
      const lifted = matrix.clone();
      lifted.elements[13] += 0.85;
      crown.setMatrixAt(index, lifted);
      const puff = lifted.clone();
      puff.elements[13] += 0.15;
      white.setMatrixAt(index, puff);
    });
    scene.add(trunk, crown, white);
  }

  ["#e07a8a", "#f2d56a", "#f7f4ea", "#d7a0e8"].forEach((color, index) => {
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
    const life = scene.userData.life as { clouds: THREE.Mesh[]; birds: THREE.Mesh[]; butterflies: THREE.Mesh[]; leaves: THREE.Mesh[] } | undefined;
    if (!life) return;
    const time = windTime.value;
    life.clouds.forEach((cloud, index) => {
      cloud.position.x = ((time * 2.4 + index * 38) % 260) - 30;
    });
    life.birds.forEach((bird, index) => {
      const angle = time * 0.35 + index;
      bird.position.set(90 + Math.cos(angle) * 28, 16 + Math.sin(time + index) * 1.2, 70 + Math.sin(angle) * 22);
      bird.rotation.y = -angle;
    });
    life.butterflies.forEach((bug, index) => {
      const angle = time * 1.4 + index;
      bug.position.x += Math.cos(angle) * 0.01;
      bug.position.y = bug.userData.baseY + Math.sin(time * 6 + index) * 0.18;
      bug.rotation.y = angle;
    });
    life.leaves.forEach((leaf, index) => {
      leaf.position.y -= 0.01;
      leaf.rotation.z += 0.02;
      leaf.position.x += Math.sin(time + index) * 0.005;
      if (leaf.position.y < 0.4) {
        leaf.position.y = 8 + (index % 5);
        leaf.position.x = 20 + (index * 13) % 160;
      }
    });
  };
}

function waterMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: windTime },
    vertexShader: `uniform float uTime; varying vec3 vPos;
      void main(){ vec3 p = position; p.y += sin(position.x * 1.7 + uTime * 1.6) * 0.045; vPos = p;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uTime; varying vec3 vPos;
      void main(){
        float band = sin(vPos.x * 0.55 + vPos.z * 0.22 + uTime * 1.3);
        vec3 deep = vec3(0.08, 0.34, 0.5);
        vec3 shine = vec3(0.78, 0.92, 0.96);
        float spark = smoothstep(0.55, 0.95, band);
        gl_FragColor = vec4(mix(deep, shine, spark * 0.55), 0.88);
      }`,
  });
}

function waterSheet() {
  const spots = waterTiles();
  const positions: number[] = [];
  const indices: number[] = [];
  const y = 0.55;
  const half = TILE * 0.125 * 0.52;
  spots.forEach((spot, index) => {
    const start = index * 4;
    positions.push(
      spot.x - half, y, spot.z - half,
      spot.x + half, y, spot.z - half,
      spot.x + half, y, spot.z + half,
      spot.x - half, y, spot.z + half,
    );
    indices.push(start, start + 2, start + 1, start, start + 3, start + 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addLife(scene: THREE.Scene, worldScale: number) {
  const clouds: THREE.Mesh[] = [];
  const birds: THREE.Mesh[] = [];
  const butterflies: THREE.Mesh[] = [];
  const leaves: THREE.Mesh[] = [];
  for (let index = 0; index < 6; index += 1) {
    const cloud = new THREE.Mesh(new THREE.SphereGeometry(4.5 + (index % 3), 8, 6), new THREE.MeshBasicMaterial({ color: "#f7f4ee", transparent: true, opacity: 0.72, depthWrite: false }));
    cloud.scale.set(2.4, 0.45, 1.2);
    cloud.position.set(index * 30, 22, 20 + (index % 4) * 28);
    scene.add(cloud);
    clouds.push(cloud);
  }
  for (let index = 0; index < 8; index += 1) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(10 + (index % 3) * 4, 16 + (index % 4) * 3, 5), new THREE.MeshLambertMaterial({ color: index % 2 ? "#8e8a86" : "#6d8f78" }));
    const edge = index < 4;
    peak.position.set(edge ? -8 : MAP_W * TILE * worldScale + 8, 4, (index % 4) * 40);
    scene.add(peak);
  }
  for (let index = 0; index < 7; index += 1) {
    const bird = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 4), new THREE.MeshLambertMaterial({ color: "#2a241c" }));
    bird.rotation.z = Math.PI / 2;
    scene.add(bird);
    birds.push(bird);
  }
  for (let index = 0; index < 12; index += 1) {
    const bug = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ color: index % 2 ? "#f2c14b" : "#e07a8a", side: THREE.DoubleSide }));
    bug.position.set(40 + (index * 17) % 120, 2.2, 30 + (index * 11) % 80);
    bug.userData.baseY = 2.2 + (index % 3) * 0.3;
    scene.add(bug);
    butterflies.push(bug);
  }
  for (let index = 0; index < 24; index += 1) {
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshLambertMaterial({ color: index % 2 ? "#c45a32" : "#d7a24a", side: THREE.DoubleSide }));
    leaf.position.set(20 + (index * 13) % 160, 6 + (index % 5), 16 + (index * 9) % 120);
    scene.add(leaf);
    leaves.push(leaf);
  }
  scene.userData.life = { clouds, birds, butterflies, leaves };
}
