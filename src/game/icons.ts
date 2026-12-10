const RULES: [RegExp, string][] = [
  [/coin|money|price|pay|cost|shop|buy|sell|trade/i, "🪙"],
  [/apple/i, "🍎"],
  [/tree|leaf|plant|flower|garden|nature/i, "🌳"],
  [/bee|hive|buzz/i, "🐝"],
  [/water|river|pond|canal|rain/i, "💧"],
  [/sun|day|light|bright/i, "☀️"],
  [/star|spark/i, "⭐"],
  [/number|count|add|plus|math|\d/i, "🔢"],
  [/book|read|word|letter|story/i, "📖"],
  [/map|road|street|path/i, "🗺️"],
  [/house|home|cabin|room/i, "🏠"],
  [/friend|help|share|team/i, "🤝"],
  [/eat|food|bread|apple|hungry/i, "🍞"],
  [/animal|dog|cat|pet|bird|fish/i, "🐾"],
  [/color|paint|art|draw/i, "🎨"],
  [/science|test|mix/i, "🧪"],
  [/time|clock|day|night/i, "⏰"],
  [/yes|right|correct|true/i, "✅"],
  [/no|wrong|false|not/i, "❌"],
  [/run|walk|move|closer/i, "👟"],
  [/heart|love|kind/i, "💗"],
];

const FALLBACK = ["⭐", "📘", "🔢", "🧪", "🎨", "⏰", "💬", "🐾", "🍎", "🪙"];

/** A picture for a question or an answer. Always returns an icon. */
export function iconFor(text: string): string {
  const clean = text.trim();
  if (!clean) return "";
  for (const [rule, icon] of RULES) {
    if (rule.test(clean)) return icon;
  }
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) hash = (hash + clean.charCodeAt(i)) % FALLBACK.length;
  return FALLBACK[hash] ?? "⭐";
}
