export type SoundName = "click" | "correct" | "wrong" | "level" | "fanfare" | "hit" | "spell" | "hum";

let context: AudioContext | null = null;

function audioContext(): AudioContext | null {
  try {
    if (!context) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      context = new Ctx();
    }
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}

export function playSound(name: SoundName, enabled: boolean): void {
  if (!enabled) return;
  const ctx = audioContext();
  if (!ctx) return;
  const sequences: Record<SoundName, { freq: number; dur: number; type?: OscillatorType }[]> = {
    click: [{ freq: 520, dur: 0.05 }],
    correct: [
      { freq: 523, dur: 0.09 },
      { freq: 659, dur: 0.09 },
      { freq: 784, dur: 0.14 },
    ],
    wrong: [
      { freq: 196, dur: 0.12, type: "triangle" },
      { freq: 155, dur: 0.16, type: "triangle" },
    ],
    level: [
      { freq: 392, dur: 0.1 },
      { freq: 523, dur: 0.1 },
      { freq: 659, dur: 0.1 },
      { freq: 784, dur: 0.18 },
    ],
    fanfare: [
      { freq: 523, dur: 0.1 },
      { freq: 659, dur: 0.1 },
      { freq: 784, dur: 0.1 },
      { freq: 1046, dur: 0.22 },
    ],
    hit: [{ freq: 140, dur: 0.12, type: "sawtooth" }],
    spell: [
      { freq: 660, dur: 0.06 },
      { freq: 880, dur: 0.1 },
    ],
    hum: [
      { freq: 392, dur: 0.12, type: "sine" },
      { freq: 494, dur: 0.2, type: "sine" },
    ],
  };
  let when = ctx.currentTime;
  for (const note of sequences[name]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.type ?? "sine";
    osc.frequency.value = note.freq;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.06, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + note.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(when);
    osc.stop(when + note.dur + 0.02);
    when += note.dur;
  }
}

let ambience: { ctx: AudioContext; nodes: AudioNode[] } | null = null;

export function startAmbience(enabled: boolean): void {
  if (!enabled) {
    stopAmbience();
    return;
  }
  if (ambience) return;
  const ctx = audioContext();
  if (!ctx) return;
  const nodes: AudioNode[] = [];
  for (const freq of [196, 247, 294]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = 0.012;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    nodes.push(osc, gain);
  }
  ambience = { ctx, nodes };
}

export function stopAmbience(): void {
  if (!ambience) return;
  for (const node of ambience.nodes) {
    if (node instanceof OscillatorNode) node.stop();
  }
  ambience = null;
}
