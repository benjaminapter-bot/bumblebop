export interface BadgeDef {
  id: string;
  name: string;
  category: string;
  emoji: string;
  how: string;
  /** A fun extra that appears when the badge is earned. Not sold. */
  unlock?: string;
}

export const BADGES: BadgeDef[] = [
  { id: "counting-champ", name: "Counting Champ", category: "Learning", emoji: "🔢", how: "Answer a counting question." },
  { id: "shape-spotter", name: "Shape Spotter", category: "Learning", emoji: "🔺", how: "Answer a shape question." },
  { id: "letter-star", name: "Letter Sound Star", category: "Learning", emoji: "🔤", how: "Answer a letter-sound question." },
  { id: "rhyme-time", name: "Rhyme Time", category: "Learning", emoji: "🎵", how: "Answer a rhyming question." },
  { id: "time-teller", name: "Time Teller", category: "Learning", emoji: "🕐", how: "Answer a clock question." },
  { id: "pattern-pro", name: "Pattern Pro", category: "Learning", emoji: "🔁", how: "Answer a pattern question." },
  { id: "super-reader", name: "Super Reader", category: "Learning", emoji: "📖", how: "Read three questions on your own." },
  { id: "first-try-streak", name: "First Try Streak", category: "Learning", emoji: "⭐", how: "Get five answers right on the first try in a row.", unlock: "streak-star" },
  { id: "never-give-up", name: "Never Give Up", category: "Growth", emoji: "💪", how: "Win a lesson after a retry." },
  { id: "brave-try", name: "Brave Try", category: "Growth", emoji: "🦁", how: "Attempt a harder question." },
  { id: "mistake-master", name: "Mistake Master", category: "Growth", emoji: "🛠️", how: "Use a hint, then answer correctly." },
  { id: "kind-friend", name: "Kind Friend", category: "Kindness", emoji: "💛", how: "Say Nice job or Thank you three times.", unlock: "kind-cap" },
  { id: "gift-giver", name: "Gift Giver", category: "Kindness", emoji: "🎁", how: "Give a friend or an NPC a gift." },
  { id: "helper", name: "Helper", category: "Kindness", emoji: "🤝", how: "Help a sleepy friend up." },
  { id: "team-player", name: "Team Player", category: "Kindness", emoji: "👥", how: "Finish a group quest." },
  { id: "welcome-wagon", name: "Welcome Wagon", category: "Kindness", emoji: "👋", how: "Greet a new player." },
  { id: "turn-taker", name: "Turn Taker", category: "Kindness", emoji: "🎶", how: "Play your note on a musical bridge." },
  { id: "calm-breather", name: "Calm Breather", category: "Calm", emoji: "🫧", how: "Finish a bubble breath." },
  { id: "feelings-explorer", name: "Feelings Explorer", category: "Calm", emoji: "🙂", how: "Name five different feelings." },
  { id: "wisp-whisperer", name: "Worry Wisp Whisperer", category: "Calm", emoji: "🌫️", how: "Calm a worry wisp." },
  { id: "cozy-corner", name: "Cozy Corner", category: "Calm", emoji: "🛏️", how: "Rest at home or on a bench." },
  { id: "village-visitor", name: "Village Visitor", category: "Explorer", emoji: "🏡", how: "Visit each village." },
  { id: "town-crier", name: "Town Crier", category: "Explorer", emoji: "🏘️", how: "Visit the town." },
  { id: "city-lights", name: "City Lights", category: "Explorer", emoji: "🏙️", how: "Visit both cities." },
  { id: "balloon-rider", name: "Balloon Rider", category: "Explorer", emoji: "🎈", how: "Ride the balloon once." },
  { id: "secret-finder", name: "Secret Finder", category: "Explorer", emoji: "🔎", how: "Find a hidden spot." },
  { id: "green-thumb", name: "Green Thumb", category: "Professions", emoji: "🌱", how: "Grow your first tomato." },
  { id: "little-chef", name: "Little Chef", category: "Professions", emoji: "🍞", how: "Bake something in the kitchen." },
  { id: "master-builder", name: "Master Builder", category: "Professions", emoji: "🪵", how: "Build a piece of furniture." },
  { id: "robot-coder", name: "Robot Coder", category: "Professions", emoji: "🤖", how: "Program the toy robot." },
  { id: "nature-detective", name: "Nature Detective", category: "Professions", emoji: "🦊", how: "Study an animal or a fish." },
  { id: "color-mixer", name: "Color Mixer", category: "Professions", emoji: "🎨", how: "Mix a color." },
  { id: "profession-spark", name: "Practice Spark", category: "Professions", emoji: "✨", how: "Practice any profession twice." },
  { id: "piggy-bank", name: "Piggy Bank", category: "Saver", emoji: "🐷", how: "Fill a savings jar you chose." },
  { id: "decorator", name: "Decorator", category: "Home", emoji: "🖼️", how: "Place 10 things in your house." },
  { id: "fashionista", name: "Fashionista", category: "Home", emoji: "🎩", how: "Wear 5 different hats." },
  { id: "fog-1", name: "Fog Lifter", category: "Story", emoji: "🌤️", how: "Finish the first story chapter." },
  { id: "fog-2", name: "Path Remembered", category: "Story", emoji: "🗺️", how: "Finish the second story chapter." },
  { id: "fog-3", name: "Kindness Returns", category: "Story", emoji: "💖", how: "Finish the third story chapter." },
  { id: "hive-hero", name: "Hive Hero", category: "Story", emoji: "🐝", how: "Bring every buzz-note home to the Bumblebop Hive." },
  { id: "came-back", name: "Came Back", category: "Habit", emoji: "📅", how: "Play on three different days. Missing a day is okay." },
  { id: "family-adventure", name: "Family Adventure", category: "Family", emoji: "👨‍👩‍👧", how: "Play in a party with your family." },
  { id: "quest-from-home", name: "Quest from Home", category: "Family", emoji: "🏡", how: "Finish a mini quest your grown-up sent." },
  { id: "c-calm", name: "Calm", category: "Heart Light", emoji: "🫧", how: "Use a slow breath with a feeling." },
  { id: "c-curious", name: "Curious", category: "Heart Light", emoji: "🔎", how: "Ask a feeling what it is worried about." },
  { id: "c-caring", name: "Caring", category: "Heart Light", emoji: "💛", how: "Thank a feeling for trying to help." },
  { id: "c-confident", name: "Confident", category: "Heart Light", emoji: "⭐", how: "Answer a question on the first try." },
  { id: "c-brave", name: "Brave", category: "Heart Light", emoji: "🦁", how: "Try again after a miss." },
  { id: "c-clear", name: "Clear", category: "Heart Light", emoji: "💎", how: "Use a hint, then see what is true." },
  { id: "c-creative", name: "Creative", category: "Heart Light", emoji: "🎨", how: "Make or mix something new." },
  { id: "c-connected", name: "Connected", category: "Heart Light", emoji: "🤝", how: "Help or thank a friend." },
  { id: "heart-shining", name: "Heart Light Shining", category: "Heart Light", emoji: "💖", how: "Show all eight kind qualities." },
];

export const BADGE_BY_ID: Record<string, BadgeDef> = Object.fromEntries(BADGES.map((badge) => [badge.id, badge]));

const VILLAGES = ["grove-of-hearts", "number-peaks", "gallery-of-hues", "library-of-tongues", "lab-of-elements"];
const CITIES = ["archive-of-ages", "forge-of-code"];
const FEELINGS = ["happy", "sad", "worried", "proud", "calm", "excited", "tired", "mad"];
const TOPICS = ["count", "shape", "letter", "rhyme", "time", "pattern"] as const;
const TOPIC_BADGE: Record<(typeof TOPICS)[number], string> = {
  count: "counting-champ",
  shape: "shape-spotter",
  letter: "letter-star",
  rhyme: "rhyme-time",
  time: "time-teller",
  pattern: "pattern-pro",
};
const CRAFT_BADGE: Record<string, string> = {
  gardener: "green-thumb",
  baker: "little-chef",
  builder: "master-builder",
  tinkerer: "robot-coder",
  naturalist: "nature-detective",
  artist: "color-mixer",
};

export interface BadgeProgress {
  earned: string[];
  favorite?: string;
  streak: number;
  kindWords: number;
  feelings: string[];
  places: string[];
  days: string[];
  soloReads: number;
  crafts: number;
  decor: number;
  hats: string[];
  story: number;
}

export function emptyBadgeProgress(): BadgeProgress {
  return { earned: [], streak: 0, kindWords: 0, feelings: [], places: [], days: [], soloReads: 0, crafts: 0, decor: 0, hats: [], story: 0 };
}

export type BadgeEvent =
  | { type: "answer"; topic?: string; firstTry: boolean; correct: boolean; hard?: boolean; usedHint?: boolean }
  | { type: "retryWin" }
  | { type: "phrase"; id: string }
  | { type: "gift" }
  | { type: "help" }
  | { type: "group" }
  | { type: "breathe" }
  | { type: "feeling"; name: string }
  | { type: "wisp" }
  | { type: "rest" }
  | { type: "place"; id: string }
  | { type: "balloon" }
  | { type: "secret" }
  | { type: "craft"; profession: string }
  | { type: "saveGoal" }
  | { type: "decor"; count: number }
  | { type: "hat"; id: string }
  | { type: "story"; chapter: number }
  | { type: "read"; solo: boolean }
  | { type: "turn" }
  | { type: "day"; day: string }
  | { type: "family" }
  | { type: "homeQuest" }
  | { type: "quality"; id: string }
  | { type: "hive" };

export function applyBadgeEvent(progress: BadgeProgress, event: BadgeEvent): { progress: BadgeProgress; earned: string[] } {
  const next: BadgeProgress = {
    ...progress,
    earned: [...progress.earned],
    feelings: [...progress.feelings],
    places: [...progress.places],
    days: [...progress.days],
    hats: [...progress.hats],
  };
  const grant = (id: string) => {
    if (!BADGE_BY_ID[id] || next.earned.includes(id)) return;
    next.earned.push(id);
  };
  if (event.type === "answer") {
    if (event.correct && event.firstTry) next.streak += 1;
    else next.streak = 0;
    if (next.streak >= 5) grant("first-try-streak");
    if (event.correct && event.topic && event.topic in TOPIC_BADGE) grant(TOPIC_BADGE[event.topic as keyof typeof TOPIC_BADGE]);
    if (event.hard) grant("brave-try");
    if (event.correct && event.usedHint) grant("mistake-master");
  } else if (event.type === "retryWin") grant("never-give-up");
  else if (event.type === "phrase" && (event.id === "thanks" || event.id === "nice-job")) {
    next.kindWords += 1;
    if (next.kindWords >= 3) grant("kind-friend");
  } else if (event.type === "phrase" && event.id === "hi") grant("welcome-wagon");
  else if (event.type === "gift") grant("gift-giver");
  else if (event.type === "help") grant("helper");
  else if (event.type === "group") grant("team-player");
  else if (event.type === "breathe") grant("calm-breather");
  else if (event.type === "feeling" && FEELINGS.includes(event.name) && !next.feelings.includes(event.name)) {
    next.feelings.push(event.name);
    if (next.feelings.length >= 5) grant("feelings-explorer");
  } else if (event.type === "wisp") grant("wisp-whisperer");
  else if (event.type === "rest") grant("cozy-corner");
  else if (event.type === "place" && !next.places.includes(event.id)) {
    next.places.push(event.id);
    if (VILLAGES.every((id) => next.places.includes(id))) grant("village-visitor");
    if (next.places.includes("safe-haven")) grant("town-crier");
    if (CITIES.every((id) => next.places.includes(id))) grant("city-lights");
  } else if (event.type === "balloon") grant("balloon-rider");
  else if (event.type === "secret") grant("secret-finder");
  else if (event.type === "craft") {
    next.crafts += 1;
    const badge = CRAFT_BADGE[event.profession];
    if (badge) grant(badge);
    if (next.crafts >= 2) grant("profession-spark");
  } else if (event.type === "saveGoal") grant("piggy-bank");
  else if (event.type === "decor") {
    next.decor = Math.max(next.decor, event.count);
    if (next.decor >= 10) grant("decorator");
  } else if (event.type === "hat" && !next.hats.includes(event.id)) {
    next.hats.push(event.id);
    if (next.hats.length >= 5) grant("fashionista");
  } else if (event.type === "story") {
    next.story = Math.max(next.story, Math.min(3, event.chapter));
    if (next.story >= 1) grant("fog-1");
    if (next.story >= 2) grant("fog-2");
    if (next.story >= 3) grant("fog-3");
  } else if (event.type === "read" && event.solo) {
    next.soloReads += 1;
    if (next.soloReads >= 3) grant("super-reader");
  } else if (event.type === "turn") grant("turn-taker");
  else if (event.type === "family") grant("family-adventure");
  else if (event.type === "homeQuest") grant("quest-from-home");
  else if (event.type === "quality") {
    const ids = ["calm", "curious", "caring", "confident", "brave", "clear", "creative", "connected"];
    if (ids.includes(event.id)) grant(`c-${event.id}`);
    if (ids.every((id) => next.earned.includes(`c-${id}`) || id === event.id)) grant("heart-shining");
  } else if (event.type === "hive") grant("hive-hero");
  else if (event.type === "day" && /^\d{4}-\d{2}-\d{2}$/.test(event.day) && !next.days.includes(event.day)) {
    next.days.push(event.day);
    if (next.days.length >= 3) grant("came-back");
  }
  const earned = next.earned.filter((id) => !progress.earned.includes(id));
  return { progress: next, earned };
}

export function chooseFavorite(progress: BadgeProgress, badgeId: string | null): BadgeProgress {
  if (badgeId === null) return { ...progress, favorite: undefined };
  if (!progress.earned.includes(badgeId) || !BADGE_BY_ID[badgeId]) return progress;
  return { ...progress, favorite: badgeId };
}

export function isBadgeEvent(value: unknown): value is BadgeEvent {
  if (!value || typeof value !== "object") return false;
  const event = value as { type?: string; grant?: unknown; text?: unknown };
  if (event.grant !== undefined || event.text !== undefined) return false;
  if (typeof event.type !== "string") return false;
  return [
    "answer", "retryWin", "phrase", "gift", "help", "group", "breathe", "feeling", "wisp", "rest",
    "place", "balloon", "secret", "craft", "saveGoal", "decor", "hat", "story", "read", "turn", "day", "family", "homeQuest", "quality", "hive",
  ].includes(event.type);
}
