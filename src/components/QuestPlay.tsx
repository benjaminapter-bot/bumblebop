import { useEffect, useRef, useState, type ReactNode } from "react";
import { ITEM_BY_ID } from "../data/items";
import { getQuest } from "../data/quests";
import { ZONE_BY_ID } from "../data/zones";
import { useGame } from "../game/context";
import { neededToPass, sessionQuestions, strikesNeeded } from "../game/logic";
import { hazardsAt } from "../sim/hazards";
import { Avatar } from "./Avatar";
import { protectorFor } from "../data/parts";
import { speak, speakLines } from "../speech";
import { iconFor } from "../game/icons";
import { Spoken } from "./Spoken";

export function QuestPlay({ questId }: { questId: string }) {
  const game = useGame();
  const { character } = game;
  const quest = getQuest(questId);
  const session = character?.quiz?.questId === questId ? character.quiz : undefined;
  const [choice, setChoice] = useState<number | undefined>();
  const [text, setText] = useState("");
  const [notes, setNotes] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    setChoice(undefined);
    setText("");
  }, [session?.questionIndex, session?.phase]);

  useEffect(() => {
    if (!session || !quest) return;
    if (session.phase === "lesson") speakLines([quest.title, quest.lesson[0] ?? "Listen, then pick a picture."]);
    if ((session.phase === "quiz" || session.phase === "retry") && questionList[session.questionIndex]) {
      const asked = questionList[session.questionIndex];
      const lines = [asked.prompt];
      if (asked.type === "mc") asked.choices.forEach((choiceText) => lines.push(choiceText));
      speakLines(lines);
    }
    if (session.phase === "feedback" && session.feedback) {
      speakLines([session.feedback.correct ? "Yes!" : "Try again!", session.feedback.explanation]);
    }
  }, [session?.phase, session?.questionIndex, session?.feedback?.explanation, quest?.id]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!session || (session.phase !== "quiz" && session.phase !== "retry")) return;
      const question = quest ? sessionQuestions(quest, session)[session.questionIndex] : undefined;
      if (!question) return;
      if (question.type === "mc" && event.key >= "1" && event.key <= String(question.choices.length)) {
        const index = Number(event.key) - 1;
        if (!(session.eliminated[question.id] ?? []).includes(index)) setChoice(index);
      }
      if (event.key === "Enter") {
        event.preventDefault();
        lockIn();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!character || !quest) return null;
  const zone = ZONE_BY_ID[quest.zoneId];

  function lockIn() {
    if (!session || !quest) return;
    const question = sessionQuestions(quest, session)[session.questionIndex];
    if (!question || (session.phase !== "quiz" && session.phase !== "retry")) return;
    if (question.type === "mc") game.submitAnswer({ choice });
    else game.submitAnswer({ text });
  }

  if (!session) {
    return (
      <div className="quest-screen">
        <button className="btn ghost slim" type="button" onClick={() => game.setScreen({ name: "world" })}>
          Back to {zone.name}
        </button>
        <article className="panel">
          <h1>{quest.title}</h1>
          <p>{quest.summary}</p>
          <button className="btn primary" type="button" onClick={() => game.beginStudy(quest.id)}>
            Open the lesson
          </button>
        </article>
      </div>
    );
  }

  const questionList = sessionQuestions(quest, session);
  const question = questionList[session.questionIndex];
  const asking = session.phase === "quiz" || session.phase === "retry";

  return (
    <div className={`quest-screen ${quest.elite ? "elite" : ""}`}>
      <div className="quest-top">
        <button className="btn ghost slim" type="button" onClick={() => setConfirmLeave(true)}>
          Retreat
        </button>
        <p className="eyebrow">
          {zone.name} · {quest.title}
        </p>
      </div>
      {confirmLeave && (
        <div className="panel warn-box">
          <p>Leave this attempt? Answers already given stay in your mastery record. This attempt&apos;s place in the quiz will reset.</p>
          <button className="btn danger" type="button" onClick={game.retreat}>
            Retreat
          </button>
          <button className="btn ghost" type="button" onClick={() => setConfirmLeave(false)}>
            Stay
          </button>
        </div>
      )}
      {quest.elite && session.phase !== "done" && <DodgeField seed={quest.id.length * 17} />}
      {quest.elite && session.phase !== "done" && (
        <div className="combat">
          <Unit
            name={character.name}
            detail={character.activeTitle}
            hp={session.playerHp}
            max={session.playerMaxHp}
            hurt={Boolean(session.feedback && !session.feedback.correct && !session.feedback.mercy)}
            floated={!session.feedback?.correct && !session.feedback?.mercy && session.feedback ? `-${session.wrongDamage}` : undefined}
          >
            <Avatar appearance={character.appearance} size={72} robeTint={character.equipment.robe ? itemTint(character.equipment.robe) : undefined} headLook={headLook(character.equipment.head)} />
          </Unit>
          <Unit
            name={quest.boss?.name ?? "Elite foe"}
            detail={quest.boss?.epithet}
            hp={session.bossHp}
            max={session.bossMaxHp}
            boss
            hurt={Boolean(session.feedback?.correct)}
            floated={session.feedback?.correct ? `-${session.hitDamage}` : undefined}
          >
            <BossMark subject={zone.subject} />
          </Unit>
        </div>
      )}
      {session.phase === "lesson" && (
        <article className="panel lesson">
          <h1>{quest.title}</h1>
          {quest.lesson.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
          {quest.elite ? (
            <ProtectorCard questId={quest.id} taunt={quest.boss?.taunt ?? ""} />
          ) : (
            <p className="combat-note">
              Pass this trial with at least {neededToPass(quest, session.tier)} of {questionList.length} correct. This realm's questions match its road. You will see an explanation after every answer.
            </p>
          )}
          <button className="btn primary" type="button" data-testid="start-quiz" onClick={game.startQuestions}>
            Begin the trial
          </button>
        </article>
      )}
      {asking && question && (
        <article className="panel question-card">
          <div className="q-meta">
            <span>
              Question {session.questionIndex + 1} of {questionList.length}
            </span>
            {!quest.elite && (
              <span>
                Correct {session.correctCount} · need {neededToPass(quest, session.tier)}
              </span>
            )}
            {quest.elite && <span>About {strikesNeeded(session)} more true answers</span>}
          </div>
          {session.phase === "retry" && <p className="retry-banner">Second chance — this miss is not final. Try once more.</p>}
          <h2><span className="choice-icon" aria-hidden="true">{iconFor(question.prompt)}</span> <Spoken text={question.prompt} /></h2>
          <button className="btn" type="button" onClick={() => {
            const lines = [question.prompt];
            if (question.type === "mc") question.choices.forEach((choiceText, index) => lines.push(`Number ${index + 1}. ${choiceText}`));
            speakLines(lines);
          }}>🔊 Hear it again</button>
          {question.type === "mc" ? (
            <div className="choices picture-choices">
              {question.choices.map((label, index) => {
                const gone = (session.eliminated[question.id] ?? []).includes(index);
                return (
                  <button
                    key={`${question.id}-${index}`}
                    type="button"
                    data-testid={`choice-${index}`}
                    className={choice === index ? "choice on" : "choice"}
                    disabled={gone}
                    onClick={() => setChoice(index)}
                  >
                    <span className="choice-icon" aria-hidden="true">{gone ? "🚫" : iconFor(label)}</span>
                    <span className="choice-words">{gone ? "Not this one" : <Spoken text={label} />}</span>
                    <span className="mini-speaker" role="button" aria-label={`Hear ${label}`} onClick={(event) => { event.stopPropagation(); speak(label); }}>🔊</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <input
              className="short-answer"
              data-testid="short-answer"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Type your answer"
              aria-label="Answer"
            />
          )}
          {session.hintsRevealed.includes(question.id) && <p className="hint-scroll">{question.hint}</p>}
          <div className="perk-row">
            <button className="btn ghost" type="button" disabled={session.eliminateLeft <= 0 || question.type !== "mc"} onClick={game.useEliminate}>
              Dismiss a false answer ({session.eliminateLeft})
            </button>
            <button className="btn ghost" type="button" disabled={session.hintsLeft <= 0 || session.hintsRevealed.includes(question.id)} onClick={game.useHint}>
              Unfurl hint ({session.hintsLeft})
            </button>
            <span className="muted">Second chances left: {session.retriesLeft}</span>
          </div>
          {!quest.elite && (
            <button className="btn ghost slim" type="button" onClick={() => setNotes((open) => !open)}>
              {notes ? "Hide notes" : "Review notes"}
            </button>
          )}
          {notes && !quest.elite && quest.lesson.map((paragraph) => <p key={paragraph.slice(0, 18)} className="note">{paragraph}</p>)}
          <button className="btn primary" type="button" data-testid="lock-answer" onClick={lockIn}>
            Lock in answer
          </button>
        </article>
      )}
      {session.phase === "feedback" && session.feedback && (
        <article className={`panel feedback ${session.feedback.correct ? "good" : "bad"}`}>
          <h2>{session.feedback.title}</h2>
          <p>{session.feedback.explanation}</p>
          <button className="btn primary" type="button" data-testid="continue-quiz" onClick={game.continueAfterFeedback}>
            Continue
          </button>
        </article>
      )}
      {session.phase === "done" && (
        <article className={`panel result ${session.outcome === "victory" ? "good" : "bad"}`}>
          <h1>{session.outcome === "victory" ? "Trial complete" : "The lesson holds"}</h1>
          {session.feedback && (
            <p>
              <strong>{session.feedback.title}. </strong>
              {session.feedback.explanation}
            </p>
          )}
          <p>
            You answered {session.correctCount} of {session.attemptedCount} correctly.
          </p>
          {session.outcome === "defeat" && <p>{session.defeatReason}</p>}
          {session.outcome === "victory" && session.reward && (
            <>
              <p>
                {session.reward.first ? "Reward" : "Practice reward"}: {session.reward.xp} XP and {session.reward.gold} gold.
              </p>
              {session.reward.lootId && ITEM_BY_ID[session.reward.lootId] && (
                <p>Loot: {ITEM_BY_ID[session.reward.lootId].name}. {ITEM_BY_ID[session.reward.lootId].description}</p>
              )}
              {session.reward.title && <p>New title: {session.reward.title}</p>}
              {session.levelUp && (
                <p className="level-banner">
                  Level {session.levelUp.to}! You got {session.levelUp.points * 8} coins, and a new look is in the closet.
                </p>
              )}
            </>
          )}
          {quest.elite && session.log.length > 0 && (
            <ul className="combat-log">
              {session.log.map((line, index) => (
                <li key={`${line}-${index}`}>{line}</li>
              ))}
            </ul>
          )}
          <div className="row-actions">
            {session.outcome === "victory" ? (
              <button className="btn primary" type="button" data-testid="finish-quest" onClick={game.dismissResult}>
                Onward
              </button>
            ) : (
              <button className="btn primary" type="button" onClick={game.retryQuest}>
                Study again
              </button>
            )}
            {session.outcome === "defeat" && (
              <button className="btn ghost" type="button" onClick={game.dismissResult}>
                Leave
              </button>
            )}
          </div>
        </article>
      )}
    </div>
  );
}

function DodgeField({ seed }: { seed: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pos = useRef({ x: 180, y: 120 });
  const keys = useRef({ left: false, right: false, up: false, down: false });
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    let last = performance.now();
    const start = performance.now();
    const onKey = (event: KeyboardEvent, down: boolean) => {
      if (event.key === "ArrowLeft" || event.key === "a") keys.current.left = down;
      if (event.key === "ArrowRight" || event.key === "d") keys.current.right = down;
      if (event.key === "ArrowUp" || event.key === "w") keys.current.up = down;
      if (event.key === "ArrowDown" || event.key === "s") keys.current.down = down;
    };
    const down = (event: KeyboardEvent) => onKey(event, true);
    const up = (event: KeyboardEvent) => onKey(event, false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pos.current.x = Math.max(16, Math.min(400, pos.current.x + ((keys.current.right ? 1 : 0) - (keys.current.left ? 1 : 0)) * 140 * dt));
      pos.current.y = Math.max(16, Math.min(200, pos.current.y + ((keys.current.down ? 1 : 0) - (keys.current.up ? 1 : 0)) * 140 * dt));
      const hazards = hazardsAt(now - start, seed);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#140e0b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const hazard of hazards) {
        ctx.beginPath();
        ctx.strokeStyle = hazard.phase === "warn" ? "#e4c78a" : "#d45448";
        ctx.fillStyle = hazard.phase === "warn" ? "rgba(228,199,138,0.15)" : "rgba(212,84,72,0.45)";
        ctx.arc(hazard.x, hazard.y * 0.7, hazard.r * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#7dcea0";
      ctx.fillRect(pos.current.x - 6, pos.current.y - 8, 12, 16);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [seed]);
  return (
    <div className="dodge-wrap">
      <p className="muted">Dodge the telegraphed rings with WASD or arrows. A correct answer opens a window of force against the foe.</p>
      <canvas ref={ref} width={440} height={220} className="dodge-canvas" data-testid="dodge-boss" />
    </div>
  );
}

function itemTint(id: string | undefined): string | undefined {
  if (!id) return undefined;
  return ITEM_BY_ID[id]?.tint;
}

function headLook(id: string | undefined) {
  if (!id) return undefined;
  return ITEM_BY_ID[id]?.look;
}

function Unit({
  name,
  detail,
  hp,
  max,
  boss,
  hurt,
  floated,
  children,
}: {
  name: string;
  detail?: string;
  hp: number;
  max: number;
  boss?: boolean;
  hurt?: boolean;
  floated?: string;
  children: ReactNode;
}) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(100, (hp / max) * 100));
  return (
    <div className={`unit ${boss ? "boss" : "player"} ${hurt ? "hurt" : ""}`}>
      {children}
      <div>
        <strong>{name}</strong>
        {detail && <small>{detail}</small>}
        <div className={`hp-bar ${boss ? "foe" : ""}`}>
          <div style={{ width: `${pct}%` }} />
          <i />
        </div>
        <span>
          {hp} / {max}
        </span>
        {floated && <b className="floater">{floated}</b>}
      </div>
    </div>
  );
}

function ProtectorCard({ questId, taunt }: { questId: string; taunt: string }) {
  const protector = protectorFor(questId);
  return (
    <div className="panel" data-testid="protector-reveal">
      <h2>{protector?.name ?? "A big helper"}</h2>
      <p>{taunt}</p>
      {protector && <p>{protector.fear}</p>}
      {protector && <p>{protector.thanks}</p>}
      <button className="btn" type="button" onClick={() => speak(protector ? `${protector.fear} ${protector.thanks}` : taunt, protector?.name)}>Read to me</button>
    </div>
  );
}

function BossMark({ subject }: { subject: string }) {
  return (
    <svg className="boss-mark" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="34" fill={subject === "math" ? "#24365c" : "#3a2218"} stroke="#e4c78a" strokeWidth="3" />
      <path d="M20 48c8-20 32-20 40 0c-8 8-32 8-40 0z" fill="#e4c78a" />
      <circle cx="30" cy="32" r="4" fill="#f6ecd7" />
      <circle cx="50" cy="32" r="4" fill="#f6ecd7" />
    </svg>
  );
}
