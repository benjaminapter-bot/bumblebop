/** Feelings as helpers. Original wording for children. Not a therapy program. */

export interface InsidePart {
  id: string;
  name: string;
  emoji: string;
  feels: string;
  job: string;
  kindWords: string;
}

export const INSIDE_TEAM: InsidePart[] = [
  { id: "worry", name: "Worry", emoji: "🌫️", feels: "A flutter in your tummy before something new.", job: "It tries to keep you safe from getting hurt.", kindWords: "Thank you for looking out for me." },
  { id: "mad", name: "Mad", emoji: "🔥", feels: "Hot cheeks and a wish to stomp.", job: "It tries to protect what feels unfair.", kindWords: "I hear you. We can be strong and kind." },
  { id: "shy", name: "Shy", emoji: "🌷", feels: "A wish to hide behind a friend.", job: "It tries to go slowly so you feel safe.", kindWords: "We can take one small step together." },
  { id: "sad", name: "Sad", emoji: "🌧️", feels: "Heavy eyes and a quiet voice.", job: "It shows you what you love and miss.", kindWords: "I can sit with you. You matter." },
  { id: "silly", name: "Silly", emoji: "🎈", feels: "Giggles that want to wiggle out.", job: "It brings play when things feel too tight.", kindWords: "Thank you for the laugh." },
  { id: "proud", name: "Proud", emoji: "🌟", feels: "A warm stand-up-tall feeling.", job: "It remembers what you tried.", kindWords: "I see the work you did." },
  { id: "jealous", name: "Jealous", emoji: "🍋", feels: "A squeeze when someone else has a turn.", job: "It wants you to have good things too.", kindWords: "Your turn will come. You still belong." },
  { id: "bossy", name: "Bossy Helper", emoji: "📋", feels: "A loud plan that wants everything just so.", job: "It tries to keep the day from falling apart.", kindWords: "Thanks for helping. We can share the plan." },
];

export const WISP_WORRIES = [
  { id: "hurt", text: "I don't want you to get hurt!" },
  { id: "alone", text: "I'm scared nobody will play with me." },
] as const;

export const CARING_REPLIES = [
  { id: "thanks", quality: "caring", text: "Thank you for helping me." },
  { id: "here", quality: "caring", text: "I'm here with you." },
  { id: "breathe", quality: "calm", text: "Let's breathe together." },
] as const;

export const HEART_QUALITIES = [
  { id: "calm", word: "Calm", kid: "A quiet body", emoji: "🫧" },
  { id: "curious", word: "Curious", kid: "Wanting to ask", emoji: "🔎" },
  { id: "caring", word: "Caring", kid: "Being kind", emoji: "💛" },
  { id: "confident", word: "Confident", kid: "I can try", emoji: "⭐" },
  { id: "brave", word: "Brave", kid: "Trying again", emoji: "🦁" },
  { id: "clear", word: "Clear", kid: "Seeing what is true", emoji: "💎" },
  { id: "creative", word: "Creative", kid: "Making something new", emoji: "🎨" },
  { id: "connected", word: "Connected", kid: "With a friend", emoji: "🤝" },
] as const;

export interface Protector {
  questId: string;
  name: string;
  fear: string;
  thanks: string;
}

export const PROTECTORS: Protector[] = [
  { questId: "math-boss", name: "Veyra", fear: "I flap and coil because I am scared a wrong number will make you fall.", thanks: "You showed me you are OK. I can rest my coils." },
  { questId: "lang-boss", name: "Sable", fear: "I splash ink because I am scared mixed-up words will leave you alone.", thanks: "Thank you for listening. I do not need to spill." },
  { questId: "art-boss", name: "The Living Canvas", fear: "I move the room because I am scared you will not be seen.", thanks: "You saw me. I can hold still." },
  { questId: "sci-boss", name: "The Chimera", fear: "I change fast because I am scared of being stuck and unsafe.", thanks: "You named my changes kindly. I can settle." },
  { questId: "hist-boss", name: "The Date Keeper", fear: "I mix up years because I am scared sad stories will be forgotten wrong.", thanks: "You helped me put the stories back gently." },
  { questId: "econ-boss", name: "The Hoarder", fear: "I grab everything because I am scared there will not be enough.", thanks: "You showed me sharing can be safe." },
  { questId: "code-boss", name: "The Logic Golem", fear: "I freeze because I am scared a wrong step will hurt someone.", thanks: "Clear steps help me. Thank you." },
  { questId: "heart-boss", name: "The Storm Heart", fear: "I am loud because I am scared the worry will last forever.", thanks: "You stayed with me. The sun can come back." },
];

export const FOG_FINALE = "The fog was a giant helper. It hid sad memories so nobody would hurt. When we thanked it, it felt safe enough to let the sunshine back.";

export const ROCK_STEPS = [
  "Worry is holding a heavy rock. It is trying to help.",
  "You help carry the rock to a sunny hill.",
  "Worry sets the rock down. It feels light and happy.",
] as const;

export function caringReply(id: string) {
  return CARING_REPLIES.find((reply) => reply.id === id) ?? null;
}

export function heartLight(qualities: string[]): { count: number; bright: boolean } {
  const known = new Set(HEART_QUALITIES.map((quality) => quality.id));
  const count = new Set(qualities.filter((id) => known.has(id as (typeof HEART_QUALITIES)[number]["id"]))).size;
  return { count, bright: count >= 3 };
}

export function protectorFor(questId: string): Protector | undefined {
  return PROTECTORS.find((protector) => protector.questId === questId);
}

export function rockOutcome(step: number): { done: boolean; line: string } {
  const line = ROCK_STEPS[Math.min(step, ROCK_STEPS.length - 1)];
  return { done: step >= ROCK_STEPS.length - 1, line };
}

export function partsNoteForParents(): string {
  return "In this game, every feeling is a part trying to help. There are no bad parts. Meeting a part means the child got curious and kind, not that a feeling was defeated. This is a story for practice. It is not therapy.";
}
