export interface EmoteDef {
  id: string;
  label: string;
  bubble: string;
  loop: boolean;
  ms: number;
}

export const EMOTES: EmoteDef[] = [
  { id: "dance", label: "Dance", bubble: "💃", loop: true, ms: 0 },
  { id: "chicken", label: "Chicken", bubble: "🐔", loop: true, ms: 0 },
  { id: "noodle", label: "Noodle", bubble: "〰️", loop: true, ms: 0 },
  { id: "wave", label: "Wave", bubble: "👋", loop: false, ms: 1600 },
  { id: "flex", label: "Flex", bubble: "💪", loop: true, ms: 0 },
  { id: "spin", label: "Spin", bubble: "🌀", loop: false, ms: 1400 },
  { id: "bow", label: "Bow", bubble: "🙇", loop: false, ms: 1400 },
  { id: "laugh", label: "Laugh", bubble: "ha ha", loop: false, ms: 1600 },
  { id: "cheer", label: "Cheer", bubble: "🎉", loop: false, ms: 1500 },
  { id: "sit", label: "Sit", bubble: "🪑", loop: true, ms: 0 },
];

export const EMOTE_BY_ID: Record<string, EmoteDef> = Object.fromEntries(EMOTES.map((emote) => [emote.id, emote]));

export const QUICK_PHRASES = [
  "Hello!",
  "I can help!",
  "Your turn!",
  "Want to play?",
  "Nice try!",
  "I need a breath.",
  "Follow me!",
  "Thank you!",
];

export function emoteFromChat(text: string): string | null {
  const clean = text.trim().toLowerCase().replace(/^\//, "");
  const hit = EMOTES.find((emote) => emote.id === clean || emote.label.toLowerCase() === clean);
  return hit?.id ?? null;
}

export function canonicalPhrase(text: string): string | null {
  const clean = text.trim().toLowerCase();
  return QUICK_PHRASES.find((phrase) => phrase.toLowerCase() === clean) ?? null;
}

export function isPresetPhrase(text: string): boolean {
  return canonicalPhrase(text) !== null;
}

/** At most one emote every 0.8s, and five in ten seconds. */
export function allowEmote(stamps: number[], now: number): boolean {
  const recent = stamps.filter((stamp) => now - stamp < 10000);
  if (recent.length >= 5) return false;
  const last = recent[recent.length - 1];
  return last === undefined || now - last >= 800;
}
