import town from "./world/brighton.json";
import { footprintsOverlap, joinJunction, placeShopLots } from "./world/shopLots";
import { findCrossings, streetSignName } from "./world/streets";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

assert(streetSignName("Monroe Avenue") === "MONROE AVE", "Monroe uses a real street-sign abbreviation");
assert(streetSignName("Elmwood Avenue") === "ELMWOOD AVE", "Elmwood uses a real street-sign abbreviation");
assert(streetSignName("South Winton Road") === "SOUTH WINTON RD", "Winton uses a real street-sign abbreviation");

const roads = joinJunction(town.roads, town.center);
const crossings = findCrossings(roads);
const twelve = crossings.find((crossing) => Math.hypot(crossing.x - town.center.x, crossing.y - town.center.y) < 3);
assert(twelve, "Twelve Corners is an intersection");
const names = new Set(twelve?.roads.map((road) => streetSignName(road.name)));
assert(names.has("MONROE AVE") && names.has("ELMWOOD AVE") && names.has("SOUTH WINTON RD"), "the junction signs name Monroe, Elmwood, and South Winton");
assert(crossings.length > 8, "other intersections get street signs too");
const lots = placeShopLots(town.shops, town.roads);
assert(!footprintsOverlap(lots), "shop footprints overlap");

console.log(`street sign tests passed (${crossings.length} crossings)`);
