import { useEffect, useState } from "react";

const PHASES = [
  { label: "Breathe in", scale: 1.35 },
  { label: "Hold", scale: 1.35 },
  { label: "Breathe out", scale: 0.72 },
  { label: "Hold", scale: 0.72 },
];

export function BreathingGame({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setStep((value) => value + 1), 4000);
    return () => window.clearInterval(timer);
  }, []);
  const phase = PHASES[step % 4];
  const finished = step >= 4;
  return (
    <div className="calm-card panel" data-testid="breathing">
      <p className="eyebrow">Box breathing</p>
      <h2>{finished ? "One quiet box" : phase.label}</h2>
      <div className="breath-circle" style={{ transform: `scale(${phase.scale})` }} />
      <p>Follow the circle. Four counts in, hold, out, and hold. Stop if it feels bad. Shorter breaths are allowed in real life.</p>
      {finished ? (
        <button className="btn primary" type="button" onClick={onDone}>
          That helped
        </button>
      ) : (
        <button className="btn ghost" type="button" onClick={onClose}>
          Not now
        </button>
      )}
    </div>
  );
}

export function GroundingGame({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const steps = [5, 4, 3, 2, 1];
  const labels = ["see", "hear", "touch", "smell", "taste in memory"];
  const [index, setIndex] = useState(0);
  const [tapped, setTapped] = useState(0);
  const goal = steps[index];
  const finished = index >= steps.length;
  return (
    <div className="calm-card panel" data-testid="grounding">
      <p className="eyebrow">5-4-3-2-1</p>
      <h2>{finished ? "You are here" : `${goal} things you can ${labels[index]}`}</h2>
      {!finished && (
        <div className="mote-row">
          {Array.from({ length: goal }, (_, mote) => (
            <button key={mote} className={mote < tapped ? "mote on" : "mote"} type="button" onClick={() => setTapped((value) => Math.min(goal, value + 1))}>
              {mote + 1}
            </button>
          ))}
        </div>
      )}
      {!finished && tapped >= goal && (
        <button className="btn" type="button" onClick={() => { setIndex((value) => value + 1); setTapped(0); }}>
          Next sense
        </button>
      )}
      {finished && (
        <button className="btn primary" type="button" onClick={onDone}>
          I feel a little more here
        </button>
      )}
      <button className="btn ghost slim" type="button" onClick={onClose}>Close</button>
    </div>
  );
}

export function ReframeGame({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const choices = [
    "I stumbled, so I am a failure at everything.",
    "I stumbled, and I can try the next small step.",
    "Feelings are not allowed in the realm.",
  ];
  return (
    <div className="calm-card panel" data-testid="reframe">
      <p className="eyebrow">A balanced thought</p>
      <h2>Which thought leaves room to continue?</h2>
      {choices.map((choice, index) => (
        <button key={choice} className={picked === index ? "choice on" : "choice"} type="button" onClick={() => setPicked(index)}>
          {choice}
        </button>
      ))}
      {picked === 1 && <p>That one keeps the mistake small enough to learn from. The others slam the door.</p>}
      {picked !== null && picked !== 1 && <p>That thought is harsher than the moment. You can pick a kinder one. This is practice, not a grade.</p>}
      <button className="btn primary" type="button" disabled={picked !== 1} onClick={onDone}>Keep this thought</button>
      <button className="btn ghost slim" type="button" onClick={onClose}>Close</button>
    </div>
  );
}
