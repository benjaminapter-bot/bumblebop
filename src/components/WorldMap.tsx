import { useGame } from "../game/context";
import { SUBJECT_COLOR, SUBJECT_LABEL } from "../data/subjects";
import { ZONES } from "../data/zones";
import { getQuest, QUESTS } from "../data/quests";
import { masteryRank, questStatus } from "../game/logic";

export function WorldMap() {
  const { character, setScreen, openHelp } = useGame();
  if (!character) return null;

  return (
    <div className="map-screen">
      <div className="map-head">
        <div>
          <h1>The Known Realm</h1>
          <p>Gold ! means a new lesson. Silver ? means one you already accepted. Stars mark a finished chain.</p>
        </div>
        <button className="btn ghost" type="button" onClick={openHelp}>
          How to travel
        </button>
      </div>
      <div className="map-scroll">
        <div className="map-wrap">
          <svg className="map-art" viewBox="0 0 1000 680" aria-hidden="true">
            <rect width="1000" height="680" fill="#1a2830" />
            <path d="M70 40c80 30 90 120 40 180c-40 50-20 120 30 170c40 40 20 90-30 140c90 40 220 20 300-20c140-20 200 40 320 20c80-80 140-40 180-120c20-120-40-200-20-300c-40-80-120-90-200-70c-80-80-180-90-280-40c-90-40-220-20-340 40z" fill="#3e4a32" />
            <path d="M180 80l40 70 50-20 30 60 70-30-10 50 60 20-40 40-80-10-30 40-70-30-40 20-30-60z" fill="#6e7888" opacity="0.9" />
            <path d="M210 150l30 40M250 120l20 50M300 140l10 40" stroke="#edf2f7" strokeWidth="6" />
            <path d="M120 360c80 40 140-20 220 10c80 30 120-10 200 20c90 30 140 10 220-20" fill="none" stroke="#3d7e9a" strokeWidth="14" />
            <path d="M500 120v160M500 280L180 270M500 280L820 200M180 270L200 470M500 280L500 480M820 200L800 450M200 470L500 480L800 450" fill="none" stroke="#e4c78a" strokeWidth="3" strokeDasharray="8 8" opacity="0.7" />
            <g transform="translate(860 80)" fill="none" stroke="#e4c78a">
              <circle r="28" />
              <path d="M0-36v72M-36 0h72" />
              <path d="M0-18l6 10h-12z" fill="#e4c78a" />
            </g>
            <text x="40" y="40" fill="#e4c78a" fontSize="18" fontFamily="Georgia, serif">The Known Realm</text>
          </svg>
          {ZONES.map((zone) => {
            const quests = QUESTS.filter((quest) => quest.zoneId === zone.id);
            const available = quests.some((quest) => questStatus(character, quest) === "available");
            const active = quests.some((quest) => questStatus(character, quest) === "active");
            const done = quests.every((quest) => questStatus(character, quest) === "complete");
            const rank = masteryRank(character.mastery[zone.subject]);
            return (
              <button
                key={zone.id}
                type="button"
                className="map-node"
                data-testid={`zone-${zone.id}`}
                style={{ left: `${zone.map.x}%`, top: `${zone.map.y}%`, borderColor: SUBJECT_COLOR[zone.subject] }}
                onClick={() => setScreen({ name: "world" })}
              >
                {available && <b className="bang">!</b>}
                {!available && active && <b className="mark-q">?</b>}
                {done && <b className="mark-star">★</b>}
                <strong>{zone.name}</strong>
                <small>{SUBJECT_LABEL[zone.subject]}</small>
                <em>{rank === "Untried" ? `Lv ${zone.recommendedLevel}+` : rank}</em>
              </button>
            );
          })}
        </div>
      </div>
      <div className="zone-index">
        {ZONES.map((zone) => {
          const next = QUESTS.find((quest) => quest.zoneId === zone.id && questStatus(character, quest) === "available");
          return (
            <button key={zone.id} type="button" className="panel zone-chip" onClick={() => setScreen({ name: "world" })}>
              <strong>{zone.name}</strong>
              <span>{zone.tagline}</span>
              <em>{next ? `Next: ${getQuest(next.id)?.title}` : "Enter"}</em>
            </button>
          );
        })}
      </div>
    </div>
  );
}
