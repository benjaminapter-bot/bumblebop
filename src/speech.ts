/** Kid read-aloud. Browser voices only. Pitch stays under 1.3 so it does not sound squeaky. */

const CHILD = /child|kid|young/i;
const BRIGHT = [
  [/google/i, /us english|en-us|english.*us/i],
  [/samantha/i, /.*/i],
  [/\bana\b/i, /.*/i],
  [/aria/i, /.*/i],
  [/jenny/i, /.*/i],
] as const;

export const SPEAK_RATE = 0.92;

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

export function wordsOf(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

/** Same words as the text on screen, with a bright stop so karaoke stays aligned. */
export function spokenLine(text: string): string {
  const words = wordsOf(text);
  if (!words.length) return "";
  const line = words.join(" ");
  return /[.!?]$/.test(line) ? line : `${line}!`;
}

/** Milliseconds for one word at the kid speaking rate. Used when boundary events never arrive. */
export function wordDurationMs(word: string, rate = SPEAK_RATE): number {
  const chars = Math.max(1, word.replace(/[^\p{L}\p{N}]/gu, "").length);
  return Math.max(180, (chars / (12 * rate)) * 1000);
}

export function wordIndexAt(text: string, charIndex: number): number {
  const spans: { end: number }[] = [];
  const pattern = /\S+/g;
  let match = pattern.exec(text);
  while (match) {
    spans.push({ end: match.index + match[0].length });
    match = pattern.exec(text);
  }
  if (!spans.length) return 0;
  for (let i = 0; i < spans.length; i += 1) {
    if (charIndex < spans[i].end) return i;
  }
  return spans.length - 1;
}

export type SpeechCursor = { text: string; words: string[]; index: number; token: number };

type Status = { cursor: SpeechCursor | null; finished: number };

let status: Status = { cursor: null, finished: 0 };
let token = 0;
const listeners = new Set<() => void>();
let timers: number[] = [];

function publish() {
  for (const listener of listeners) listener();
}

export function getSpeechStatus(): Status {
  return status;
}

export function subscribeSpeech(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function clearTimers() {
  if (typeof window === "undefined") return;
  for (const id of timers) window.clearTimeout(id);
  timers = [];
}

function setCursor(cursor: SpeechCursor | null, finished = status.finished) {
  status = { cursor, finished };
  publish();
}

export function cancelSpeech() {
  token += 1;
  clearTimers();
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
  setCursor(null, token);
}

export function speakLines(lines: string[], who?: string): number {
  const jobs = lines.map((line) => line.trim()).filter(Boolean).map((text) => ({ text, words: wordsOf(text) }));
  token += 1;
  const mine = token;
  clearTimers();
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
  if (!jobs.length) {
    setCursor(null, mine);
    return mine;
  }
  playJob(jobs, 0, mine, who);
  return mine;
}

export function speak(text: string, who?: string): number {
  return speakLines([text], who);
}

function playJob(jobs: { text: string; words: string[] }[], index: number, mine: number, who?: string) {
  if (mine !== token) return;
  const job = jobs[index];
  if (!job || !job.words.length) {
    setCursor(null, mine);
    return;
  }
  setCursor({ text: job.text, words: job.words, index: 0, token: mine });
  let boundaries = 0;
  let elapsed = 0;
  const advance = () => {
    if (mine !== token) return;
    if (index + 1 >= jobs.length) setCursor(null, mine);
    else playJob(jobs, index + 1, mine, who);
  };
  job.words.forEach((word, wordIndex) => {
    elapsed += wordDurationMs(word);
    if (typeof window === "undefined") return;
    timers.push(window.setTimeout(() => {
      if (mine !== token || boundaries > 0) return;
      setCursor({ text: job.text, words: job.words, index: wordIndex, token: mine });
    }, elapsed));
  });
  if (typeof window !== "undefined") {
    timers.push(window.setTimeout(() => {
      if (mine !== token || boundaries > 0) return;
      advance();
    }, elapsed + 90));
  }
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const utter = new SpeechSynthesisUtterance(spokenLine(job.text));
  const voice = pickVoice(window.speechSynthesis.getVoices());
  if (voice) utter.voice = voice;
  utter.lang = voice?.lang || "en-US";
  utter.rate = SPEAK_RATE;
  utter.pitch = pitchFor(who);
  utter.onboundary = (event) => {
    if (mine !== token) return;
    if (event.name && event.name !== "word") return;
    boundaries += 1;
    const at = wordIndexAt(utter.text, event.charIndex ?? 0);
    setCursor({ text: job.text, words: job.words, index: Math.min(at, job.words.length - 1), token: mine });
  };
  utter.onend = () => {
    if (typeof window === "undefined") return;
    window.setTimeout(advance, 80);
  };
  const start = () => {
    if (mine !== token) return;
    window.speechSynthesis.speak(utter);
  };
  if (window.speechSynthesis.getVoices().length === 0 && index === 0) {
    window.speechSynthesis.addEventListener("voiceschanged", start, { once: true });
    window.speechSynthesis.getVoices();
    window.setTimeout(start, 300);
    return;
  }
  start();
}
