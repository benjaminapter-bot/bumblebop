const PHRASES: [RegExp, string][] = [
  [/cannot have everything|everything we want|scarcity/i, "🧺"],
  [/everything is free|\bfor free\b/i, "🎁"],
  [/never change|prices never|price never/i, "🏷️"],
  [/no one chooses|nobody chooses/i, "🤷"],
  [/limited|run out|not enough/i, "📦"],
];

const RULES: [RegExp, string][] = [
  [/\bcoins?\b|\bmoney\b|\bprice\b|\bprices\b|\bpay\b|\bcost\b|\bshop\b|\bbuy\b|\bsell\b|\btrade\b/i, "🪙"],
  [/\bapple\b|\bapples\b/i, "🍎"],
  [/\btree\b|\bleaf\b|\bplant\b|\bflower\b|\bgarden\b|\bnature\b/i, "🌳"],
  [/\bbee\b|\bhive\b|\bbuzz\b/i, "🐝"],
  [/\bwater\b|\briver\b|\bpond\b|\bcanal\b|\brain\b/i, "💧"],
  [/\bsun\b|\bdaylight\b|\bbright\b/i, "☀️"],
  [/\bstar\b|\bspark\b/i, "⭐"],
  [/\bnumber\b|\bcount\b|\badd\b|\bplus\b|\bmath\b|\d/i, "🔢"],
  [/\bbook\b|\bread\b|\bword\b|\bletter\b|\bstory\b/i, "📖"],
  [/\bmap\b|\broad\b|\bstreet\b|\bpath\b/i, "🗺️"],
  [/\bhouse\b|\bhome\b|\bcabin\b|\broom\b/i, "🏠"],
  [/\bfriend\b|\bhelp\b|\bshare\b|\bteam\b/i, "🤝"],
  [/\beat\b|\bfood\b|\bbread\b|\bhungry\b/i, "🍞"],
  [/\banimal\b|\bdog\b|\bcat\b|\bpet\b|\bbird\b|\bfish\b/i, "🐾"],
  [/\bcolor\b|\bpaint\b|\bart\b|\bdraw\b/i, "🎨"],
  [/\bscience\b|\btest\b|\bmix\b/i, "🧪"],
  [/\btime\b|\bclock\b|\bnight\b/i, "⏰"],
  [/\brun\b|\bwalk\b|\bmove\b|\bcloser\b/i, "👟"],
  [/\bheart\b|\bkind\b/i, "💗"],
  [/\bchoose\b|\bchoice\b|\bpick\b/i, "👉"],
  [/\bwant\b|\bwants\b/i, "💭"],
  [/\bfree\b/i, "🎁"],
  [/\bchange\b/i, "🔄"],
  [/\bpeople\b|\bperson\b/i, "🙂"],
];

const FALLBACK = ["⭐", "📘", "🔢", "🧪", "🎨", "⏰", "💬", "🐾", "🍎", "🪙", "🧺", "🎁", "🏷️", "🌳", "🏠"];

const BANNED_ICON = /❌|✅|✔️|✖️|❎|☑️|🚫|⛔/;

/** A picture for a question or an answer. Never a check mark or a red X. */
export function iconFor(text: string): string {
  const clean = text.trim();
  if (!clean) return "";
  for (const [rule, icon] of PHRASES) {
    if (rule.test(clean)) return icon;
  }
  for (const [rule, icon] of RULES) {
    if (rule.test(clean)) return icon;
  }
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) hash = (hash + clean.charCodeAt(i)) % FALLBACK.length;
  const icon = FALLBACK[hash] ?? "⭐";
  return BANNED_ICON.test(icon) ? "⭐" : icon;
}

export function iconIsNeutral(icon: string): boolean {
  return icon.length > 0 && !BANNED_ICON.test(icon);
}

const BUTTON_RULES: [RegExp, string][] = [
  [/read to me|hear it|hear /i, "🔊"],
  [/^skip$/i, "⏭"],
  [/next|continue|lock in|begin|start the|open the lesson/i, "➡️"],
  [/back|retreat/i, "⬅️"],
  [/close|done$|log out|step outside/i, "🚪"],
  [/retry|try again/i, "🔁"],
  [/play now|^play$|^enter$|^create$|^ready$|^yay!?$/i, "▶️"],
  [/menu|^buttons$|journal/i, "☰"],
  [/credit/i, "📜"],
  [/talk/i, "💬"],
  [/map/i, "🗺️"],
  [/closet/i, "👗"],
  [/hint/i, "💡"],
  [/notes/i, "📝"],
  [/^stay$/i, "🫶"],
  [/hum/i, "🎵"],
  [/^world$/i, "🌍"],
  [/hero|character/i, "🧒"],
  [/^log$/i, "📒"],
  [/feat/i, "⭐"],
  [/pack|bag|inventory/i, "🎒"],
  [/sound|^muted$/i, "🔈"],
  [/parent|caregiver|\bpin\b/i, "👪"],
  [/account|save on/i, "💾"],
  [/cook/i, "🍳"],
  [/garden/i, "🌱"],
  [/fish/i, "🐟"],
  [/tomato/i, "🍅"],
  [/race|speedway|\bgo\b/i, "🏎️"],
  [/^left$/i, "⬅️"],
  [/^right$/i, "➡️"],
  [/^move$/i, "✋"],
  [/^turn$/i, "🔄"],
  [/put away/i, "📦"],
  [/eat|food/i, "🍎"],
  [/coin|jar/i, "🪙"],
  [/gift|give /i, "🎁"],
  [/visit|go inside|home/i, "🏠"],
  [/report/i, "🚩"],
  [/learn|lesson|find notes/i, "📘"],
  [/resume/i, "▶️"],
  [/delete/i, "🗑️"],
  [/surprise/i, "🎲"],
  [/reload/i, "🔄"],
  [/bridge/i, "🌉"],
  [/walk on|leave the|leave world/i, "🚶"],
  [/shop/i, "🏪"],
  [/practice/i, "🌟"],
];

/** A large picture for a button a child can use without reading. */
export function buttonIcon(label: string): string {
  const clean = label.replace(/\s+/g, " ").trim();
  if (!clean) return "⭐";
  for (const [rule, icon] of BUTTON_RULES) {
    if (rule.test(clean)) return icon;
  }
  return "⭐";
}
