const BANNED = [
  "damn",
  "hell",
  "crap",
  "stupid",
  "idiot",
  "hate you",
  "shut up",
  "dumb",
];

export function filterChat(text: string): string {
  let clean = text.replace(/\s+/g, " ").trim().slice(0, 180);
  for (const word of BANNED) {
    const pattern = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    clean = clean.replace(pattern, "···");
  }
  return clean;
}

export function allowMessage(stamps: number[], now: number, limit = 4, windowMs = 8000): boolean {
  const recent = stamps.filter((stamp) => now - stamp < windowMs);
  return recent.length < limit;
}
