export interface PracticeStep {
  prompt: string;
  choices: string[];
  answer: number;
  hint: string;
  fact: string;
}

export interface Profession {
  id: string;
  name: string;
  icon: string;
  trainer: string;
  craft: string;
  blurb: string;
  steps: PracticeStep[];
}

export const PROFESSIONS: Profession[] = [
  {
    id: "gardener",
    name: "Gardener",
    icon: "🌱",
    trainer: "Farmer Nia",
    craft: "craft-tomato",
    blurb: "Plants need sun, water, and soil.",
    steps: [
      { prompt: "What does a seed need to grow?", choices: ["Sun, water, and soil", "Only darkness", "Shoes"], answer: 0, hint: "Three helpers.", fact: "Most plants need light, water, and soil to grow." },
      { prompt: "Which order is right?", choices: ["Seed, sprout, plant", "Plant, seed, sprout", "Sprout, plant, seed"], answer: 0, hint: "Start small.", fact: "A seed sprouts, and the sprout becomes a plant." },
      { prompt: "When tomatoes are red and soft, you can…", choices: ["Harvest them", "Plant the red ones back as shoes", "Hide them from the sun forever"], answer: 0, hint: "Red means ready.", fact: "Ripe tomatoes are picked so people can eat them." },
      { prompt: "A plant looks droopy and the soil is dry. What helps?", choices: ["Water", "More rocks on the leaves", "A hat on the pot"], answer: 0, hint: "Dry soil is thirsty.", fact: "Roots drink water from the soil." },
    ],
  },
  {
    id: "baker",
    name: "Baker",
    icon: "🍞",
    trainer: "Baker Oto",
    craft: "craft-bread",
    blurb: "Measure, count, and keep the kitchen safe.",
    steps: [
      { prompt: "The recipe says 2 cups of flour. You add…", choices: ["2 cups", "2 spoons and hope", "The whole bag"], answer: 0, hint: "Match the number.", fact: "Measuring cups help you add the amount a recipe asks for." },
      { prompt: "Which tool is a spoon for small amounts?", choices: ["A measuring spoon", "A broom", "A ruler"], answer: 0, hint: "Small and scoop-shaped.", fact: "Measuring spoons are for small amounts like salt." },
      { prompt: "The oven is hot. What is safe?", choices: ["Ask a grown-up and keep hands back", "Touch the inside", "Run with a knife"], answer: 0, hint: "Hot things need a grown-up.", fact: "Ovens and knives are for grown-ups to handle with you." },
      { prompt: "Steps in a recipe should be followed…", choices: ["In order", "Backwards for fun", "Skipping the mixing"], answer: 0, hint: "First, next, last.", fact: "Bread is mixed, shaped, and baked in that order." },
    ],
  },
  {
    id: "builder",
    name: "Builder",
    icon: "🪵",
    trainer: "Carpenter Ren",
    craft: "craft-stool",
    blurb: "Shapes, rulers, and what tools do.",
    steps: [
      { prompt: "A ruler measures…", choices: ["How long something is", "How loud a song is", "How sleepy you are"], answer: 0, hint: "Numbers in a line.", fact: "A ruler measures length in units such as inches or centimeters." },
      { prompt: "The block is 4 units long. Which number matches?", choices: ["4", "1", "9"], answer: 0, hint: "Count the units.", fact: "If you count 4 unit spaces, the length is 4." },
      { prompt: "A hammer is for…", choices: ["Hitting nails", "Stirring soup", "Painting the sky"], answer: 0, hint: "Nails.", fact: "A hammer drives nails. A saw cuts wood. A screwdriver turns screws." },
      { prompt: "A stool needs a flat top. Which shape is a good seat?", choices: ["A square", "A thin string", "A puddle"], answer: 0, hint: "Flat and sturdy.", fact: "A square or rectangle can be a steady seat." },
    ],
  },
  {
    id: "tinkerer",
    name: "Tinkerer",
    icon: "🤖",
    trainer: "Coder Bea",
    craft: "craft-robot",
    blurb: "Arrow steps, repeats, and finding a mistake.",
    steps: [
      { prompt: "The robot must move right, right, up. Which steps match?", choices: ["→ → ↑", "↑ → ↓", "← ←"], answer: 0, hint: "Read left to right.", fact: "A sequence is steps in order. The robot does the first arrow first." },
      { prompt: "Repeat 3 times: clap. How many claps?", choices: ["3", "1", "6"], answer: 0, hint: "A loop counts.", fact: "Repeat 3 times means do the step three times. That is a loop." },
      { prompt: "The path is → → ↑ but the card says → ← ↑. What is wrong?", choices: ["The second arrow points the wrong way", "Nothing", "The color of the card"], answer: 0, hint: "Compare each step.", fact: "Debugging means finding the step that does not match." },
      { prompt: "Which list gets the robot to a star that is one step up?", choices: ["↑", "↓ ↓", "←"], answer: 0, hint: "Up is the arrow pointing up.", fact: "One instruction can be enough when the goal is one step away." },
    ],
  },
  {
    id: "naturalist",
    name: "Naturalist",
    icon: "🦊",
    trainer: "Ranger Sol",
    craft: "craft-fish",
    blurb: "Homes, food, and weather.",
    steps: [
      { prompt: "Where do fish live?", choices: ["Water", "In a bird nest", "In a book"], answer: 0, hint: "They swim.", fact: "Fish live in water. Birds often live in trees or nests." },
      { prompt: "Rabbits mostly eat…", choices: ["Plants", "Rocks", "Bicycles"], answer: 0, hint: "Leaves and greens.", fact: "Rabbits are plant-eaters. Foxes eat small animals." },
      { prompt: "Clouds can bring…", choices: ["Rain", "Sandwiches", "Chairs"], answer: 0, hint: "Wet weather.", fact: "Rain falls from clouds. Sunnier weather has fewer rain clouds." },
      { prompt: "A bird's home in a tree is often a…", choices: ["Nest", "Fish tank", "Boot"], answer: 0, hint: "Twigs.", fact: "Many birds build nests as a safe place for eggs." },
    ],
  },
  {
    id: "artist",
    name: "Artist",
    icon: "🎨",
    trainer: "Painter Saffron",
    craft: "craft-paint",
    blurb: "Mix colors, repeat patterns, match both sides.",
    steps: [
      { prompt: "Red and yellow mix to make…", choices: ["Orange", "Blue", "Black only"], answer: 0, hint: "A warm mix.", fact: "Red and yellow make orange. Blue and yellow make green. Red and blue make purple." },
      { prompt: "Red, blue, yellow are…", choices: ["Primary colors", "Only animal names", "Tools"], answer: 0, hint: "The starter colors.", fact: "Primary colors are red, blue, and yellow. Mixes of them are secondary colors." },
      { prompt: "🔴🔵🔴🔵 What comes next in the pattern?", choices: ["🔴", "🟢", "⬛"], answer: 0, hint: "It takes turns.", fact: "A pattern repeats. After blue comes red again." },
      { prompt: "A butterfly's wings often match on both sides. That is…", choices: ["Symmetry", "A puddle", "A spoon"], answer: 0, hint: "Same on both sides.", fact: "Symmetry means one side matches the other, like butterfly wings." },
    ],
  },
];

export const PROFESSION_BY_ID = Object.fromEntries(PROFESSIONS.map((job) => [job.id, job]));
