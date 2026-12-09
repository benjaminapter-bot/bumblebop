import { useEffect, useState } from "react";
import { HIVE_STORY } from "../sim/hive";
import { speak } from "../speech";

function CardArt({ art }: { art: (typeof HIVE_STORY)[number]["art"] }) {
  if (art === "bee") {
    return (
      <svg viewBox="0 0 160 90" className="story-art" role="img" aria-label="Bumble beside a quiet hive">
        <rect x="78" y="28" width="46" height="40" rx="8" fill="#c48a3a" stroke="#2a1a0c" />
        <polygon points="74,30 128,30 101,8" fill="#6b3e16" />
        <ellipse cx="40" cy="52" rx="18" ry="12" fill="#f2c14b" stroke="#2a1a0c" />
        <circle cx="56" cy="46" r="8" fill="#f2c14b" stroke="#2a1a0c" />
      </svg>
    );
  }
  if (art === "notes") {
    return (
      <svg viewBox="0 0 160 90" className="story-art" role="img" aria-label="Buzz notes over flowers">
        <text x="30" y="40" fontSize="28">♪</text>
        <text x="70" y="30" fontSize="22">♫</text>
        <circle cx="40" cy="68" r="10" fill="#e07a8a" />
        <circle cx="90" cy="70" r="12" fill="#f2c14b" />
        <circle cx="124" cy="66" r="9" fill="#d7a0e8" />
      </svg>
    );
  }
  if (art === "wisps") {
    return (
      <svg viewBox="0 0 160 90" className="story-art" role="img" aria-label="Lost sprites holding notes">
        <ellipse cx="40" cy="48" rx="22" ry="16" fill="#d7e7ff" stroke="#2a1a0c" />
        <ellipse cx="100" cy="42" rx="26" ry="18" fill="#eef6ff" stroke="#2a1a0c" />
        <text x="34" y="54" fontSize="18">♪</text>
        <text x="92" y="48" fontSize="18">♪</text>
      </svg>
    );
  }
  if (art === "flowers") {
    return (
      <svg viewBox="0 0 160 90" className="story-art" role="img" aria-label="Sleepy drooping flowers">
        <line x1="40" y1="78" x2="48" y2="40" stroke="#2f6a40" strokeWidth="4" />
        <circle cx="50" cy="36" r="10" fill="#7dcea0" />
        <line x1="100" y1="78" x2="92" y2="46" stroke="#2f6a40" strokeWidth="4" />
        <circle cx="90" cy="42" r="10" fill="#9ad0a8" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 90" className="story-art" role="img" aria-label="A glowing hive and helper bees">
      <rect x="62" y="30" width="40" height="36" rx="8" fill="#e2b143" stroke="#2a1a0c" />
      <text x="20" y="36" fontSize="20">🐝</text>
      <text x="118" y="32" fontSize="20">🐝</text>
      <text x="40" y="78" fontSize="18">Bumble-BOP!</text>
    </svg>
  );
}

export function HiveStory({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const card = HIVE_STORY[index];
  useEffect(() => {
    speak(`${card.title}. ${card.text}`, "Bumble");
  }, [card]);
  const last = index >= HIVE_STORY.length - 1;
  return (
    <div className="panel calm-card story-card" data-testid="hive-story">
      <p className="eyebrow">Bumble's story</p>
      <CardArt art={card.art} />
      <h2>{card.title}</h2>
      <p>{card.text}</p>
      <div className="row-actions">
        <button className="btn" type="button" onClick={() => speak(`${card.title}. ${card.text}`, "Bumble")}>Read to me</button>
        {last ? (
          <button className="btn primary" type="button" onClick={onClose}>Let's find notes</button>
        ) : (
          <button className="btn primary" type="button" onClick={() => setIndex(index + 1)}>Next</button>
        )}
        <button className="btn ghost" type="button" onClick={onClose}>Skip</button>
      </div>
    </div>
  );
}
