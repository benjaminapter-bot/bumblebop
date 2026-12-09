import { useState } from "react";
import { PROFESSIONS } from "../data/professions";
import { reportBadge } from "../game/badgeBook";
import { useGame } from "../game/context";
import { grantCraft } from "../game/wallet";
import { speak } from "../speech";

export function PracticeGame({ professionId, onClose }: { professionId: "gardener" | "baker"; onClose: () => void }) {
  const job = PROFESSIONS.find((entry) => entry.id === professionId);
  const { character, grantXp } = useGame();
  const [step, setStep] = useState(0);
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  if (!job || !character) return null;
  const current = job.steps[step];
  return (
    <div className="panel calm-card" data-testid={`practice-${professionId}`}>
      <h2>{job.icon} {job.name}</h2>
      <p>{job.trainer} says: {job.blurb}</p>
      {done ? (
        <>
          <p>You made it! {job.craft === "craft-tomato" ? "A basket of tomatoes" : "A loaf of bread"} is yours.</p>
          <button className="btn primary" type="button" onClick={onClose}>Yay!</button>
        </>
      ) : (
        <>
          <p>{current.prompt}</p>
          {note && <p>{note}</p>}
          <div className="feel-grid">
            {current.choices.map((choice, index) => (
              <button key={choice} className="btn" type="button" onClick={() => {
                if (index !== current.answer) {
                  setNote("Good try. Listen again, then pick another.");
                  speak(`${current.hint} ${current.fact}`);
                  return;
                }
                speak(current.fact);
                if (step + 1 >= job.steps.length) {
                  grantCraft(job.craft);
                  grantXp(20);
                  void reportBadge(character.id, { type: "craft", profession: professionId === "baker" ? "baker" : "gardener" });
                  setDone(true);
                  setNote("");
                  return;
                }
                setNote(current.fact);
                setStep(step + 1);
              }}>{choice}</button>
            ))}
          </div>
          <button className="btn ghost" type="button" onClick={() => speak(current.prompt)}>Read to me</button>
          <button className="btn ghost" type="button" onClick={onClose}>Not now</button>
        </>
      )}
    </div>
  );
}
