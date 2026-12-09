import { ACTORS } from "./world/map";
import { cleanHouseStyle, moveHomeItem } from "./shop/catalog";
import { rideUnlocked, RIDES } from "./sim/rides";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

assert(!ACTORS.some((actor) => actor.id === "home-door"), "My House is a cabin, not an NPC");
const moved = moveHomeItem([{ id: "rug-1", itemId: "rug", x: 1, z: 1, rot: 0 }], "rug-1", 60, 96);
assert(moved[0].x === 60 && moved[0].z === 96, "furniture can move to a new spot");
assert(cleanHouseStyle({ wall: "#ffe4f2", floor: "nope" }).floor === "#f3d2a8", "a bad floor color falls back");
const dragon = RIDES.find((ride) => ride.id === "dragon");
assert(dragon && !rideUnlocked(dragon, 1, ["part:worry"]) && rideUnlocked(dragon, 8, []), "the dragon is not stuck behind a removed story");
assert(!JSON.stringify(ACTORS).toLowerCase().includes("upcoming"), "no actor is labeled upcoming");
assert(!JSON.stringify(ACTORS).toLowerCase().includes("coming soon"), "no actor is labeled coming soon");

console.log("house tests passed");
