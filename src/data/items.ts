import type { Item } from "../types";

export const ITEMS: Item[] = [
  { id: "pebble-abacus", name: "Pebble Abacus", slot: "trinket", rarity: "common", subject: "math", look: "gem", description: "River stones drilled and strung so you can slide a sum with your thumb." },
  { id: "half-cloak", name: "Cloak of Halves", slot: "robe", rarity: "uncommon", subject: "math", look: "cloak", tint: "#243f6b", description: "The hem is cut in equal parts, a walking lesson in fair shares." },
  { id: "ratio-compass", name: "Ratio Compass", slot: "trinket", rarity: "uncommon", subject: "math", look: "gem", description: "Its two arms remember a scale even when the map is folded." },
  { id: "variable-circlet", name: "Circlet of Variables", slot: "head", rarity: "rare", subject: "math", look: "circlet", description: "A thin band etched with an x that only sits still when the equation balances." },
  { id: "summit-cuffs", name: "Summit Cuffs", slot: "hands", rarity: "rare", subject: "math", look: "cuffs", description: "Leather cuffs marked with right angles, warm even on the high ridge." },
  { id: "prime-fang", name: "Fang of Primes", slot: "trinket", rarity: "epic", subject: "math", look: "gem", description: "A crystal tooth that refuses to shatter into smaller matching pieces." },

  { id: "mist-vial", name: "Vial of Mist", slot: "trinket", rarity: "common", subject: "science", look: "gem", description: "Stoppered fog that beads into droplets when the room cools." },
  { id: "proton-goggles", name: "Proton Goggles", slot: "head", rarity: "uncommon", subject: "science", look: "goggles", description: "Brass lenses that make you want to count what sits in the nucleus." },
  { id: "inertia-band", name: "Band of Inertia", slot: "trinket", rarity: "uncommon", subject: "science", look: "gem", description: "A heavy ring that would rather keep doing whatever it is already doing." },
  { id: "leaf-cloak", name: "Chlorophyll Cloak", slot: "robe", rarity: "rare", subject: "science", look: "cloak", tint: "#1d4a38", description: "A green cloak that smells faintly of rain and cut stems." },
  { id: "kinetic-charm", name: "Kinetic Charm", slot: "trinket", rarity: "rare", subject: "science", look: "gem", description: "A marble that never quite stops rolling inside its cage." },
  { id: "chimera-heart", name: "Chimera Heart", slot: "trinket", rarity: "epic", subject: "science", look: "gem", description: "A glass heart swirling with solid, liquid, gas, and a spark of light." },

  { id: "reed-stylus", name: "Reed Stylus", slot: "trinket", rarity: "common", subject: "history", look: "book", description: "A cut reed still stained with the first wet marks of a river scribe." },
  { id: "citizen-laurel", name: "Citizen's Laurel", slot: "head", rarity: "uncommon", subject: "history", look: "laurel", description: "A bronze wreath recalling assemblies where only some voices were counted." },
  { id: "manor-cloak", name: "Manor Cloak", slot: "robe", rarity: "uncommon", subject: "history", look: "cloak", tint: "#6b3a2a", description: "Wool the color of turned earth, mended the way a village mends a roof." },
  { id: "brass-astrolabe", name: "Pocket Astrolabe", slot: "trinket", rarity: "rare", subject: "history", look: "gem", description: "A palm-sized brass disk for finding your place under a moving sky." },
  { id: "spark-cuffs", name: "Cuffs of the Works", slot: "hands", rarity: "rare", subject: "history", look: "cuffs", description: "Soot-dark cuffs from a mill where hands met machines." },
  { id: "chrono-lens", name: "Chrono Lens", slot: "head", rarity: "epic", subject: "history", look: "helm", description: "A single lens that makes old ink look freshly wet." },

  { id: "grammar-ribbon", name: "Grammar Ribbon", slot: "head", rarity: "common", subject: "language", look: "ribbon", description: "A red ribbon that likes to sit where a sentence truly begins." },
  { id: "clause-book", name: "Pocket of Clauses", slot: "trinket", rarity: "uncommon", subject: "language", look: "book", description: "A slim book whose pages refuse to be fragments." },
  { id: "metaphor-lantern", name: "Metaphor Lantern", slot: "trinket", rarity: "uncommon", subject: "language", look: "gem", description: "It does not hold fire. It holds the idea of fire, which is almost as warm." },
  { id: "reader-cloak", name: "Reader's Cloak", slot: "robe", rarity: "rare", subject: "language", look: "cloak", tint: "#4a3b74", description: "Deep purple cloth with a hood deep enough for a paragraph." },
  { id: "stanza-laurel", name: "Stanza Laurel", slot: "head", rarity: "rare", subject: "language", look: "laurel", description: "Leaves pressed flat, arranged in lines that almost rhyme." },
  { id: "griffin-inkwell", name: "Griffin Inkwell", slot: "trinket", rarity: "epic", subject: "language", look: "book", description: "An inkwell shaped like a small patient griffin, full of black-gold ink." },

  { id: "scarce-purse", name: "Scarcity Purse", slot: "trinket", rarity: "common", subject: "economics", look: "gem", description: "It is never quite large enough, which is the point." },
  { id: "market-scales", name: "Market Scales", slot: "trinket", rarity: "uncommon", subject: "economics", look: "gem", description: "Tiny scales that tip when too many buyers reach for too few apples." },
  { id: "two-path-coin", name: "Two-Path Coin", slot: "trinket", rarity: "uncommon", subject: "economics", look: "gem", description: "One coin, two faces, and the nagging sense you could have spent it otherwise." },
  { id: "steady-coin", name: "Steady Coin", slot: "trinket", rarity: "rare", subject: "economics", look: "gem", description: "A coin stamped with a loaf of bread, to remember what money is for." },
  { id: "ledger-cuffs", name: "Ledger Cuffs", slot: "hands", rarity: "rare", subject: "economics", look: "cuffs", description: "Ink-lined cuffs for scholars who add the column twice." },
  { id: "gilded-signet", name: "Gilded Signet", slot: "trinket", rarity: "epic", subject: "economics", look: "gem", description: "A heavy ring that seals a fair contract — or reveals a greedy one." },

  { id: "gear-of-steps", name: "Gear of Steps", slot: "trinket", rarity: "common", subject: "computing", look: "gem", description: "A cog that only turns if you nudge it in the right order." },
  { id: "bit-goggles", name: "Bit Goggles", slot: "head", rarity: "uncommon", subject: "computing", look: "goggles", description: "Lenses etched with ones and zeros, surprisingly useful in dim forges." },
  { id: "loop-band", name: "Loop Band", slot: "trinket", rarity: "uncommon", subject: "computing", look: "gem", description: "A bracelet with no clasp. You decide when it gets to stop." },
  { id: "bug-lens", name: "Bug Lens", slot: "head", rarity: "rare", subject: "computing", look: "circlet", description: "A circlet lens that makes tiny errors look as large as they feel." },
  { id: "packet-cloak", name: "Packet Cloak", slot: "robe", rarity: "rare", subject: "computing", look: "cloak", tint: "#1c4e58", description: "Teal cloth stitched like folded letters traveling a long road." },
  { id: "golem-core", name: "Golem Core", slot: "trinket", rarity: "epic", subject: "computing", look: "gem", description: "A warm stone heart that idles until it receives clear instructions." },

  { id: "pigment-pouch", name: "Pigment Pouch", slot: "trinket", rarity: "common", subject: "art", look: "gem", description: "Three pockets: red, yellow, and blue, ready to become everything else." },
  { id: "charcoal-cuffs", name: "Charcoal Cuffs", slot: "hands", rarity: "uncommon", subject: "art", look: "cuffs", description: "Soft black cuffs that leave honest fingerprints on the page." },
  { id: "vanishing-circlet", name: "Vanishing Circlet", slot: "head", rarity: "uncommon", subject: "art", look: "circlet", description: "A silver ring that seems to narrow toward a point just past your brow." },
  { id: "plein-cloak", name: "Plein-Air Cloak", slot: "robe", rarity: "rare", subject: "art", look: "cloak", tint: "#7a4e2a", description: "A light cloak for painting outside while the light is still telling the truth." },
  { id: "contrast-brooch", name: "Contrast Brooch", slot: "trinket", rarity: "rare", subject: "art", look: "gem", description: "Half polished silver, half matte charcoal. Your eye goes to the seam." },
  { id: "living-brush", name: "Living Brush", slot: "trinket", rarity: "epic", subject: "art", look: "book", description: "A brush that quivers when a composition is almost, but not quite, balanced." },
  { id: "feeling-ribbon", name: "Ribbon of Names", slot: "head", rarity: "common", subject: "heart", look: "ribbon", description: "A soft ribbon stitched with words for weather inside the chest." },
  { id: "breath-charm", name: "Box-Breath Charm", slot: "trinket", rarity: "uncommon", subject: "heart", look: "gem", description: "A square bead you can count on: in, hold, out, hold." },
  { id: "empathy-cloak", name: "Cloak of the Second Lantern", slot: "robe", rarity: "uncommon", subject: "heart", look: "cloak", tint: "#8d3d4a", description: "Warm cloth for standing beside someone without taking over their story." },
  { id: "mend-cuffs", name: "Cuffs of Repair", slot: "hands", rarity: "rare", subject: "heart", look: "cuffs", description: "Plain cuffs that remind you an apology can name a next step." },
  { id: "choice-compass", name: "Compass of Small Steps", slot: "trinket", rarity: "rare", subject: "heart", look: "gem", description: "It does not point north. It points at the next kind thing you can actually do." },
  { id: "storm-lantern", name: "Storm Lantern", slot: "trinket", rarity: "epic", subject: "heart", look: "gem", description: "A lantern that burns steadier when the wind is loud." },
];

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((item) => [item.id, item]));
