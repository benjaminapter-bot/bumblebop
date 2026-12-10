import { readFileSync } from "node:fs";
import town from "./world/brighton.json";
import { ACTORS } from "./world/map";
import { CABIN_DOOR } from "./world/town";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const streets = new Set(town.roads.map((road) => road.n));
for (const name of ["Monroe Avenue", "Elmwood Avenue", "South Winton Road", "Westfall Road"]) {
  assert(streets.has(name), `${name} is on the map`);
}
assert(town.labels.some((label) => label.n === "Twelve Corners"), "Twelve Corners is labeled");
assert(town.places.some((place) => place.n === "Brighton Memorial Library"), "the library is a real place");
assert(town.places.some((place) => place.n === "Brighton High School"), "Brighton High School is in the core");
assert(town.shops.some((shop) => shop.n === "Bagel Land"), "Bagel Land is a real shop from OpenStreetMap");
assert(town.buildings.length > 400, "real building footprints are baked in");
assert(town.scaleMetersPerTile === 22, "the town uses one scale for the whole layout");
assert(town.bbox.west < town.bbox.east && town.bbox.south < town.bbox.north, "the data bbox is set");
const joes = town.shops.find((shop) => shop.n === "Joe's Brooklyn Pizza");
const cvs = town.shops.find((shop) => shop.n === "CVS Pharmacy");
assert(joes?.addr === "1918 Monroe Avenue", "Joe's keeps its real address");
assert(joes && cvs && Math.hypot(joes.x - cvs.x, joes.y - cvs.y) > 12, "Joe's is not next to CVS");
assert(town.shops.some((shop) => shop.n === "Abbott's Frozen Custard"), "Abbott's is a real shop from OpenStreetMap");
assert(!town.shops.some((shop) => /liquor|tattoo|cbd/i.test(shop.n)), "kids do not get liquor, tattoo, or CBD shops");
assert(!JSON.stringify(town.houses).includes("number"), "houses have no street numbers");
assert(!ACTORS.some((actor) => actor.id === "home-door"), "My House is not an NPC");
assert(CABIN_DOOR.x > 0 && CABIN_DOOR.y > 0, "the player's cabin has a door");
const credits = readFileSync(new URL("../CREDITS.md", import.meta.url), "utf8");
assert(credits.includes("© OpenStreetMap contributors (ODbL)"), "the credit line is in CREDITS.md");
assert(town.credit === "© OpenStreetMap contributors (ODbL)", "the town data carries the credit");

console.log("brighton tests passed");
