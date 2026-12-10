/** Kid read-aloud. Browser voices only. Pitch stays under 1.3 so it does not sound squeaky. */

const CHILD = /child|kid|young/i;
const BRIGHT = [
  [/google/i, /us english|en-us|english.*us/i],
  [/samantha/i, /.*/i],
  [/\bana\b/i, /.*/i],
  [/aria/i, /.*/i],
  [/jenny/i, /.*/i],
] as const;

export function voiceScore(name: string, lang: string): number {
  const english = /^en/i.test(lang) ? 30 : 0;
  let score = english;
  if (CHILD.test(name)) score += 80;
  for (let i = 0; i < BRIGHT.length; i += 1) {
    const [who, place] = BRIGHT[i];
    if (who.test(name) && (place.test(name) || place.test(lang) || String(place) === "/.*/i")) score += 40 - i * 3;
  }
  if (/natural|neural|premium/i.test(name)) score += 14;
  if (/female|woman|girl/i.test(name)) score += 10;
  if (/\bmale\b|david|daniel|guy\b/i.test(name)) score -= 20;
  return score;
}

export function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const ranked = [...voices].sort((a, b) => voiceScore(b.name, b.lang) - voiceScore(a.name, a.lang));
  return ranked[0] && voiceScore(ranked[0].name, ranked[0].lang) > 0 ? ranked[0] : voices[0];
}

export function pitchFor(who?: string): number {
  const name = (who ?? "").toLowerCase();
  if (name.includes("bumble")) return 1.28;
  if (/nia|lumen|lark|saffron|nessa|penny/.test(name)) return 1.26;
  if (/ivo|sol|oto|bramble|quillan/.test(name)) return 1.18;
  return 1.24;
}

/** Spoken form: short beats, exclamation points, and a small cheer on good news. */
export function kidSpeakText(text: string): string {
  let clean = text.replace(/\p{Extended_Pictographic}/gu, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  clean = clean.replace(/,\s+(and|then)\s+/gi, "! ");
  if (!/[.!?]$/.test(clean)) clean += "!";
  clean = clean.replace(/\.(\s|$)/g, "!$1");
  clean = clean.replace(/\?!/g, "?");
  const lower = clean.toLowerCase();
  if (/^(yay|ooh|wow)\b/i.test(clean)) return clean;
  if (/thank|coin|buzz|grew|caught|hum|pie|spark/.test(lower)) return `Yay! ${clean}`;
  if (/look|lost|found|hive|flower|apple|bee/.test(lower)) return `Ooh! ${clean}`;
  return clean;
}

function chunksOf(text: string): string[] {
  const clean = kidSpeakText(text);
  if (!clean) return [];
  const parts = clean.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean);
  return parts.length ? parts : [clean];
}

export function speakLines(lines: string[], who?: string) {
  const text = lines.map((line) => line.trim()).filter(Boolean).join(". ");
  speak(text, who);
}

export function speak(text: string, who?: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const chunks = chunksOf(text);
  if (!chunks.length) return;
  window.speechSynthesis.cancel();
  let started = false;
  const play = () => {
    if (started) return;
    started = true;
    const voice = pickVoice(window.speechSynthesis.getVoices());
    const pitch = pitchFor(who);
    let index = 0;
    const next = () => {
      const piece = chunks[index];
      if (!piece) return;
      const utter = new SpeechSynthesisUtterance(piece);
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || "en-US";
      utter.rate = 0.92;
      utter.pitch = pitch;
      utter.onend = () => {
        index += 1;
        if (index < chunks.length) window.setTimeout(next, 200);
      };
      window.speechSynthesis.speak(utter);
    };
    next();
  };
  if (window.speechSynthesis.getVoices().length === 0) {
    window.speechSynthesis.addEventListener("voiceschanged", play, { once: true });
    window.speechSynthesis.getVoices();
    window.setTimeout(play, 300);
    return;
  }
  play();
}
