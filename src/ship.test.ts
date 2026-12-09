import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { axesFromKeys, screenStep, step3, type Pose3 } from "./sim/move3d";
import { petHover } from "./world/outfit";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const still = { x: 0, z: 0, h: 0, vy: 0, yaw: 0, iframe: 0, dodgeCd: 0, dodgeT: 0 } satisfies Pose3;
const open = () => false;
const step = (forward: number, strafe: number) => step3(still, { forward, strafe, jump: false, sprint: true, dodge: false, yaw: 0 }, 0.05, open);
assert(step(1, 0).z > still.z, "W moves forward");
assert(step(-1, 0).z < still.z, "S moves back");
assert(screenStep(0, 0, -1).x > 0, "A moves toward screen-left");
assert(screenStep(0, 0, 1).x < 0, "D moves toward screen-right");
const keys = axesFromKeys({ KeyW: true }, true);
assert(keys.forward > 0 && keys.turn === 0, "W is forward");
assert(axesFromKeys({ KeyS: true, ArrowDown: true }, true).forward < 0, "S and down walk back");
assert(axesFromKeys({ KeyA: true }, true).turn > 0, "A turns left");
assert(axesFromKeys({ KeyD: true }, true).turn < 0, "D turns right");
assert(axesFromKeys({ KeyA: true, ArrowLeft: true }, false).strafe < 0, "A strafes left while steering");
let lowest = 1;
for (let i = 0; i < 20; i += 1) lowest = Math.min(lowest, petHover(i * 0.2));
assert(lowest > 0.15, "the pet stays above the ground");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === "node_modules" || name === "dist") return [];
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}
const root = new URL("..", import.meta.url).pathname;
const banned = ["Inside", "Team"].join(" ");
const shipped = files(join(root, "src")).concat(files(join(root, "server")));
const inside = shipped.filter((path) => !path.endsWith("ship.test.ts") && readFileSync(path, "utf8").includes(banned));
assert(inside.length === 0, `removed feature still ships in ${inside.join(", ")}`);
const hud = readFileSync(join(root, "src/components/Hud.tsx"), "utf8");
const app = readFileSync(join(root, "src/App.tsx"), "utf8");
assert(!hud.includes("Talents") && !app.includes("<Talents"), "the Talents screen is not in the UI");

console.log("ship tests passed");
