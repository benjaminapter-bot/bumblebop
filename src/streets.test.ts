import town from "./world/brighton.json";
import { joinJunction, placeShopLots } from "./world/shopLots";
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
for (const shop of town.shops) {
  const lot = lots.find((row) => row.n === shop.n && Math.hypot(row.x - shop.x, row.y - shop.y) < 1.4);
  assert(lot, `${shop.n} stayed on its real spot`);
}
const joe = lots.find((row) => row.n === "Joe's Brooklyn Pizza");
const cvs = lots.find((row) => row.n === "CVS Pharmacy");
assert(joe && cvs && Math.hypot(joe.x - cvs.x, joe.y - cvs.y) > 12, "placing shops does not pull Joe's next to CVS");

console.log(`street sign tests passed (${crossings.length} crossings)`);
