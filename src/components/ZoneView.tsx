import { useState } from "react";
import { getQuest, QUEST_BY_ID } from "../data/quests";
import { SUBJECT_COLOR, SUBJECT_LABEL } from "../data/subjects";
import { ZONE_BY_ID } from "../data/zones";
import { useGame } from "../game/context";
import { questStatus } from "../game/logic";
import type { Npc, Quest } from "../types";

export function ZoneView({ zoneId }: { zoneId: string }) {
  const zone = ZONE_BY_ID[zoneId];
  const { character, setScreen, acceptQuest, beginStudy, abandonQuest } = useGame();
  const [npcId, setNpcId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  if (!zone || !character) return null;
  const npc = zone.npcs.find((entry) => entry.id === npcId) ?? null;
  const low = character.level + 1 < zone.recommendedLevel;

  return (
    <div className="zone-screen">
      <button className="btn ghost slim" type="button" onClick={() => setScreen({ name: "world" })}>
        World map
      </button>
      <header className="zone-banner" style={{ borderColor: SUBJECT_COLOR[zone.subject] }}>
        <p className="eyebrow">{SUBJECT_LABEL[zone.subject]} · recommended level {zone.recommendedLevel}</p>
        <h1>{zone.name}</h1>
        <p>{zone.description}</p>
        {low && <p className="warn">This region is meant for higher-level scholars. You may still enter.</p>}
      </header>
      <div className="npc-grid">
        {zone.npcs.map((entry) => {
          const marker = markerFor(character, entry);
          return (
            <button
              key={entry.id}
              type="button"
              data-testid={`npc-${entry.id}`}
              className="npc-card panel"
              onClick={() => {
                setNpcId(entry.id);
                setPicked(null);
              }}
            >
              <span className="npc-face" style={{ background: entry.hue }} aria-hidden="true" />
              {marker === "!" && <b className="bang">!</b>}
              {marker === "?" && <b className="mark-q">?</b>}
              {marker === "star" && <b className="mark-star">★</b>}
              <strong>{entry.name}</strong>
              <em>{entry.role}</em>
            </button>
          );
        })}
      </div>
      {npc && (
        <div className="panel dialog" role="dialog">
          <button className="btn ghost slim close-x" type="button" onClick={() => setNpcId(null)}>
            Close
          </button>
          <h2>{npc.name}</h2>
          <p className="muted">{npc.role}</p>
          <NpcBody
            npc={npc}
            picked={picked}
            setPicked={setPicked}
            onAccept={acceptQuest}
            onBegin={beginStudy}
            onAbandon={abandonQuest}
          />
        </div>
      )}
    </div>
  );
}

function markerFor(character: NonNullable<ReturnType<typeof useGame>["character"]>, npc: Npc): "!" | "?" | "star" | null {
  const quests = npc.quests.map((id) => QUEST_BY_ID[id]).filter(Boolean);
  if (quests.some((quest) => questStatus(character, quest) === "available")) return "!";
  if (quests.some((quest) => questStatus(character, quest) === "active")) return "?";
  if (quests.length > 0 && quests.every((quest) => questStatus(character, quest) === "complete")) return "star";
  return null;
}

function NpcBody({
  npc,
  picked,
  setPicked,
  onAccept,
  onBegin,
  onAbandon,
}: {
  npc: Npc;
  picked: string | null;
  setPicked: (id: string) => void;
  onAccept: (id: string) => void;
  onBegin: (id: string) => void;
  onAbandon: (id: string) => void;
}) {
  const { character } = useGame();
  if (!character) return null;
  const quests = npc.quests.map((id) => getQuest(id)).filter((quest): quest is Quest => Boolean(quest));
  const focus =
    (picked ? getQuest(picked) : undefined) ||
    quests.find((quest) => questStatus(character, quest) === "active") ||
    quests.find((quest) => questStatus(character, quest) === "available") ||
    [...quests].reverse().find((quest) => questStatus(character, quest) === "complete");
  if (!focus) return <p>{npc.greeting}</p>;
  const status = questStatus(character, focus);
  return (
    <div>
      <p>{status === "complete" ? npc.doneLine : npc.greeting}</p>
      <h3>{focus.title}</h3>
      <p>{focus.summary}</p>
      <p className="muted">
        Recommended level {focus.recommendedLevel}
        {focus.elite ? " · Elite" : ""} · {focus.xp} XP · {focus.gold} gold
      </p>
      {status === "locked" && focus.requires && (
        <p className="warn">Sealed until you finish {QUEST_BY_ID[focus.requires]?.title ?? "the previous lesson"}.</p>
      )}
      {status === "available" && (
        <button className="btn primary" type="button" data-testid="accept-quest" onClick={() => onAccept(focus.id)}>
          Accept
        </button>
      )}
      {(status === "active" || status === "complete") && (
        <button className="btn primary" type="button" data-testid="begin-quest" onClick={() => onBegin(focus.id)}>
          {status === "complete" ? "Practice again" : "Begin the lesson"}
        </button>
      )}
      {status === "active" && (
        <button className="btn ghost" type="button" onClick={() => onAbandon(focus.id)}>
          Set aside
        </button>
      )}
      <ul className="quest-picks">
        {quests.map((quest) => (
          <li key={quest.id}>
            <button type="button" className={quest.id === focus.id ? "on" : ""} onClick={() => setPicked(quest.id)}>
              {questStatus(character, quest) === "available" ? "! " : questStatus(character, quest) === "active" ? "? " : questStatus(character, quest) === "complete" ? "★ " : "· "}
              {quest.title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
