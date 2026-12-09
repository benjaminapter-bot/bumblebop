import { getQuest, QUESTS } from "../data/quests";
import { ZONE_BY_ID, ZONES } from "../data/zones";
import { useGame } from "../game/context";
import { questStatus } from "../game/logic";

export function QuestLog() {
  const { character, setScreen, beginStudy } = useGame();
  if (!character) return null;
  const groups = [
    { title: "In progress", items: QUESTS.filter((quest) => questStatus(character, quest) === "active") },
    { title: "Available", items: QUESTS.filter((quest) => questStatus(character, quest) === "available") },
    { title: "Completed", items: QUESTS.filter((quest) => questStatus(character, quest) === "complete") },
  ];
  return (
    <div className="log-screen">
      <h1>Quest log</h1>
      {groups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          {group.items.length === 0 && <p className="muted">None.</p>}
          <ul className="log-list">
            {group.items.map((quest) => {
              const zone = ZONE_BY_ID[quest.zoneId];
              return (
                <li key={quest.id} className="panel">
                  <div>
                    <strong>{quest.title}</strong>
                    <p>{quest.summary}</p>
                    <p className="muted">
                      {zone.name}
                      {quest.elite ? " · Elite" : ""} · best {character.questRecords[quest.id]?.bestCorrect ?? 0}/
                      {quest.questions.length}
                    </p>
                  </div>
                  {group.title === "In progress" && (
                    <button className="btn primary" type="button" onClick={() => beginStudy(quest.id)}>
                      Resume
                    </button>
                  )}
                  {group.title !== "In progress" && (
                    <button className="btn" type="button" onClick={() => setScreen({ name: "world" })}>
                      Travel
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="muted">Chains run through each region. Finish the lesson before the next seal opens. {ZONES.length} regions are on the map.</p>
      <p className="muted">Looking for a giver? {getQuest("math-stones") ? "Warden Bramble keeps the first trail." : ""}</p>
    </div>
  );
}
