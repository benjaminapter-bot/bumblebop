const VOICE_HINTS = [/natural/i, /neural/i, /google/i, /samantha/i, /aria/i, /jenny/i, /microsoft/i, /premium/i];

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const english = voices.filter((voice) => /^en/i.test(voice.lang));
  const pool = english.length ? english : voices;
  for (const hint of VOICE_HINTS) {
    const match = pool.find((voice) => hint.test(voice.name));
    if (match) return match;
  }
  return pool.find((voice) => /female|woman/i.test(voice.name)) ?? pool[0] ?? null;
}

function chunksOf(text: string): string[] {
  const clean = text.replace(/\p{Extended_Pictographic}/gu, " ").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const parts = clean.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean);
  return parts.length ? parts : [clean];
}

export function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const chunks = chunksOf(text);
  if (!chunks.length) return;
  window.speechSynthesis.cancel();
  let started = false;
  const play = () => {
    if (started) return;
    started = true;
    const voice = pickVoice();
    let index = 0;
    const next = () => {
      const piece = chunks[index];
      if (!piece) return;
      const utter = new SpeechSynthesisUtterance(piece);
      if (voice) utter.voice = voice;
      utter.lang = voice?.lang || "en-US";
      utter.rate = 0.9;
      utter.pitch = 1.02;
      utter.onend = () => {
        index += 1;
        if (index < chunks.length) window.setTimeout(next, 220);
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
