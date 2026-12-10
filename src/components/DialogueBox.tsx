import { useEffect, useState } from "react";
import { portrait } from "../world/art";
import type { Line } from "../story/lines";
import { speak } from "../speech";
import { iconFor } from "../game/icons";
import { Spoken } from "./Spoken";

export function DialogueBox({
  line,
  onAdvance,
  onChoice,
}: {
  line: Line;
  onAdvance: (next?: string) => void;
  onChoice: (choice: { label: string; next: string; flag?: string }) => void;
}) {
  const [count, setCount] = useState(0);
  const done = count >= line.text.length;
  useEffect(() => {
    setCount(0);
    speak(line.text);
  }, [line.id]);
  useEffect(() => {
    if (done) return;
    const timer = window.setInterval(() => setCount((value) => value + 1), 16);
    return () => window.clearInterval(timer);
  }, [done, line.id]);
  const face = portrait(hueFor(line.portrait), "#4a3428");
  return (
    <div className="dialogue-box panel" role="dialog" data-testid="dialogue">
      <img src={face.toDataURL()} alt="" className="portrait" />
      <div>
        <p className="eyebrow">{line.speaker}</p>
        <p className="type"><Spoken text={line.text} /></p>
        {done && line.choices && (
          <div className="choices">
            {line.choices.map((choice) => (
              <button key={choice.label} className="choice" type="button" title={choice.label} onMouseEnter={() => speak(choice.label)} onClick={() => onChoice(choice)}>
                <span className="choice-icon" aria-hidden="true">{iconFor(choice.label)}</span>
                <span className="choice-words">{choice.label}</span>
              </button>
            ))}
          </div>
        )}
        {done && !line.choices && (
          <button className="btn primary" type="button" onClick={() => onAdvance(line.next)}>
            {line.next ? "Continue" : "Close"}
          </button>
        )}
        {!done && (
          <button className="btn ghost slim" type="button" onClick={() => setCount(line.text.length)}>
            Skip
          </button>
        )}
      </div>
    </div>
  );
}

function hueFor(id: string): string {
  const hues: Record<string, string> = {
    ivo: "#d2a15c",
    lumen: "#e09098",
    sol: "#f0c070",
    bramble: "#c47b4a",
    quillan: "#7f93c9",
  };
  return hues[id] ?? "#e4c78a";
}
