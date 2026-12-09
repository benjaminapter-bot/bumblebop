import type { Tile } from "./map";

const palette = {
  grass: ["#1d3a28", "#245233", "#2f6a40", "#8fbf63"],
  snow: ["#d5e4ef", "#f4f7fb", "#9bb4c9", "#6e8798"],
  grove: ["#214232", "#3e7a55", "#e07a8a", "#f2d2a2"],
  haven: ["#24543c", "#67a56d", "#f0e2b0", "#8fd0c0"],
  book: ["#3a2a55", "#6a4a88", "#e6d7a8", "#c4556a"],
  lab: ["#16343a", "#2f7d86", "#d7f2ef", "#e0b15a"],
  market: ["#5a3a22", "#c4553a", "#f0d48a", "#6a8f4a"],
  forge: ["#2a2428", "#8a4030", "#f0a050", "#69c3c8"],
  gallery: ["#3a2450", "#c46ad0", "#f2c14e", "#6ec8e0"],
  path: ["#6b5340", "#8d6b45", "#c2a36a", "#3d2a1c"],
  water: ["#14344a", "#1d5c78", "#3a8fb0", "#d5f0f8"],
  tree: ["#14301c", "#2d6a34", "#1a140c", "#8fd18a"],
  rock: ["#66717c", "#9aa7b2", "#d5dde4", "#3e4650"],
  flower: ["#214232", "#e07a8a", "#f2e27a", "#f7f3ea"],
  bridge: ["#6b5340", "#c2a36a", "#3d2a1c", "#8d6b45"],
  road: ["#5c6168", "#8d929a", "#d9d4c8", "#3e444c"],
  park: ["#2f6a40", "#7fbf6a", "#d7e7a4", "#e07a8a"],
  yard: ["#3e8a4c", "#8ed07a", "#f7e7c6", "#c4a06a"],
};

function sheet(draw: (ctx: CanvasRenderingContext2D) => void, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  return canvas;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
}

export function tileSprite(tile: Tile, frame: number): HTMLCanvasElement {
  const key = `${tile}-${frame}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const colors = palette[tile] ?? palette.grass;
  const canvas = sheet((ctx) => {
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        const n = (x * 3 + y * 5 + frame) % 4;
        px(ctx, x, y, colors[n] ?? colors[0]);
      }
    }
    if (tile === "water") {
      ctx.fillStyle = colors[3];
      ctx.fillRect(0, 4 + (frame % 4), 16, 1);
      ctx.fillRect(0, 11 - (frame % 3), 16, 1);
    }
    if (tile === "tree") {
      ctx.clearRect(0, 0, 16, 16);
      ctx.fillStyle = colors[2];
      ctx.fillRect(7, 9, 2, 6);
      ctx.fillStyle = colors[1];
      ctx.beginPath();
      ctx.arc(8, 7, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tile === "flower") {
      px(ctx, 8, 8, colors[1]);
      px(ctx, 8, 6, colors[2]);
      px(ctx, 6, 8, colors[1]);
    }
    if (tile === "rock") {
      ctx.fillStyle = colors[0];
      ctx.fillRect(4, 6, 8, 6);
      ctx.fillStyle = colors[2];
      ctx.fillRect(5, 7, 3, 2);
    }
  }, 16, 16);
  cache.set(key, canvas);
  return canvas;
}

const cache = new Map<string, HTMLCanvasElement>();

export type Dir = "down" | "up" | "left" | "right";

export function actorSprite(opts: {
  robe: string;
  hair: string;
  skin: string;
  accent: string;
  dir: Dir;
  frame: number;
  classMark: string;
}): HTMLCanvasElement {
  const key = JSON.stringify(opts);
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = sheet((ctx) => {
    const { robe, hair, skin, accent, dir, frame } = opts;
    const bob = frame % 2 === 1 ? 1 : 0;
    const face = dir !== "up";
    ctx.fillStyle = robe;
    ctx.fillRect(4, 10 + bob, 8, 7);
    ctx.fillStyle = accent;
    ctx.fillRect(4, 10 + bob, 8, 1);
    ctx.fillStyle = skin;
    ctx.fillRect(5, 4 + bob, 6, 6);
    ctx.fillStyle = hair;
    if (dir === "up") ctx.fillRect(4, 3 + bob, 8, 5);
    else ctx.fillRect(4, 3 + bob, 8, 3);
    if (face) {
      ctx.fillStyle = "#1b140f";
      ctx.fillRect(6, 6 + bob, 1, 1);
      ctx.fillRect(9, 6 + bob, 1, 1);
    }
    ctx.fillStyle = robe;
    if (frame % 4 === 1) ctx.fillRect(4, 17, 2, 2);
    if (frame % 4 === 3) ctx.fillRect(10, 17, 2, 2);
    if (frame % 4 === 0 || frame % 4 === 2) {
      ctx.fillRect(5, 17, 2, 2);
      ctx.fillRect(9, 17, 2, 2);
    }
    ctx.fillStyle = accent;
    ctx.fillRect(7, 2 + bob, 2, 2);
  }, 16, 20);
  cache.set(key, canvas);
  return canvas;
}

export function portrait(hue: string, hair: string): HTMLCanvasElement {
  const key = `port-${hue}-${hair}`;
  const cached = cache.get(key);
  if (cached) return cached;
  return sheet((ctx) => {
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(0, 0, 48, 48);
    ctx.fillStyle = hue;
    ctx.fillRect(8, 28, 32, 16);
    ctx.fillStyle = "#f0c9a0";
    ctx.fillRect(14, 10, 20, 20);
    ctx.fillStyle = hair;
    ctx.fillRect(12, 6, 24, 8);
    ctx.fillStyle = "#1b140f";
    ctx.fillRect(18, 18, 3, 3);
    ctx.fillRect(27, 18, 3, 3);
    ctx.fillStyle = "#7a3b3b";
    ctx.fillRect(20, 24, 8, 2);
  }, 48, 48);
}

export function bossSprite(hue: string, frame: number): HTMLCanvasElement {
  const key = `boss-${hue}-${frame % 2}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = sheet((ctx) => {
    ctx.fillStyle = hue;
    ctx.beginPath();
    ctx.arc(16, 14 + (frame % 2), 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f6ecd7";
    ctx.fillRect(11, 12, 3, 3);
    ctx.fillRect(18, 12, 3, 3);
    ctx.fillStyle = "#1a120c";
    ctx.fillRect(12, 13, 1, 1);
    ctx.fillRect(19, 13, 1, 1);
  }, 32, 32);
  cache.set(key, canvas);
  return canvas;
}
