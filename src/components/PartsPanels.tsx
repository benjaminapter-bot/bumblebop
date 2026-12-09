import { useState } from "react";
import { speak } from "../speech";
import { CARING_REPLIES, FOG_FINALE, HEART_QUALITIES, INSIDE_TEAM, ROCK_STEPS, WISP_WORRIES, heartLight } from "../data/parts";
import { useGame } from "../game/context";

export function WispVisit({ onClose }: { onClose: () => void }) {
  const game = useGame();
  const [worry, setWorry] = useState<string | null>(null);
  const [reply, setReply] = useState<string | null>(null);
  const [rock, setRock] = useState(0);
  const [tool, setTool] = useState<string | null>(null);
  return (
    <div className="panel calm-card" data-testid="wisp-worry">
      <h2>A Worry Wisp</h2>
      <p>This feeling is a part trying to help. There are no bad parts.</p>
      {!worry && (
        <button className="btn primary" type="button" onClick={() => { setWorry(WISP_WORRIES[0].text); game.meetPart("worry", "curious"); }}>
          Ask: What are you worried about?
        </button>
      )}
      {worry && <p data-testid="wisp-share"><b>Wisp:</b> {worry}</p>}
      {worry && !reply && (
        <div className="row-actions">
          {CARING_REPLIES.map((choice) => (
            <button key={choice.id} className="btn" type="button" onClick={() => { setReply(choice.text); game.meetPart("worry", choice.quality); }}>{choice.text}</button>
          ))}
          <button className="btn" type="button" onClick={() => setTool("Slow breath: in, out, in, out.")}>Breathe together</button>
          <button className="btn" type="button" onClick={() => setTool("Look around. Name one color you see.")}>Grounding</button>
        </div>
      )}
      {tool && <p>{tool}</p>}
      {reply && <p>The wisp relaxes and becomes a little sidekick. {reply}</p>}
      {reply && rock < ROCK_STEPS.length && (
        <button className="btn primary" type="button" onClick={() => setRock((step) => Math.min(ROCK_STEPS.length, step + 1))}>
          {rock === 0 ? "Help carry the heavy rock" : "Keep going"}
        </button>
      )}
      {rock > 0 && <p className={rock >= ROCK_STEPS.length ? "sparkle" : ""} data-testid="worry-rock">{ROCK_STEPS[Math.min(rock, ROCK_STEPS.length) - 1]}</p>}
      <button className="btn ghost" type="button" onClick={() => speak(worry ?? "This feeling is a part trying to help.")}>Read to me</button>
      <button className="btn ghost" type="button" onClick={onClose}>Walk on</button>
    </div>
  );
}

export function InsideTeamBook({ onClose }: { onClose: () => void }) {
  const { character } = useGame();
  const met = new Set((character?.storyFlags ?? []).filter((flag) => flag.startsWith("part:")).map((flag) => flag.slice(5)));
  const [page, setPage] = useState(INSIDE_TEAM[0]);
  return (
    <div className="panel calm-card" data-testid="inside-team">
      <h2>My Inside Team</h2>
      <p>Every feeling is a part trying to help you.</p>
      <div className="row-actions">
        {INSIDE_TEAM.map((part) => (
          <button key={part.id} className="btn" type="button" onClick={() => setPage(part)}>{part.emoji} {part.name}</button>
        ))}
      </div>
      <article>
        <h3>{page.emoji} {page.name} {met.has(page.id) ? "· met" : ""}</h3>
        <p>Feels like: {page.feels}</p>
        <p>Its job: {page.job}</p>
        <p>You can say: {page.kindWords}</p>
        <button className="btn" type="button" onClick={() => speak(`${page.name}. ${page.feels} ${page.job} ${page.kindWords}`)}>Read to me</button>
      </article>
      {met.size >= 1 && <p>{FOG_FINALE}</p>}
      <button className="btn ghost" type="button" onClick={onClose}>Close the book</button>
    </div>
  );
}

export function HeartLightMeter({ flags }: { flags: string[] }) {
  const qualities = flags.filter((flag) => flag.startsWith("c:")).map((flag) => flag.slice(2));
  const light = heartLight(qualities);
  return (
    <div className={`heart-light ${light.bright ? "bright" : ""}`} data-testid="heart-light" title="Heart Light">
      <span>💖</span>
      <small>{light.count}/8</small>
      <div className="heart-lights">
        {HEART_QUALITIES.map((quality) => (
          <i key={quality.id} className={qualities.includes(quality.id) ? "on" : ""} title={quality.word}>{quality.emoji}</i>
        ))}
      </div>
    </div>
  );
}
