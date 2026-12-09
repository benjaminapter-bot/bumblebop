import { Component, type ReactNode } from "react";
import { AchievementsPanel } from "./components/AchievementsPanel";
import { CharacterSheet } from "./components/CharacterSheet";
import { CreateCharacter } from "./components/CreateCharacter";
import { Hud } from "./components/Hud";
import { Inventory } from "./components/Inventory";
import { QuestLog } from "./components/QuestLog";
import { QuestPlay } from "./components/QuestPlay";
import { Talents } from "./components/Talents";
import { TitleScreen } from "./components/TitleScreen";
import { ParentsPage } from "./components/ParentsPage";
import { WorldView } from "./components/WorldView";
import { GameProvider, useGame } from "./game/context";
import { GAME_NAME } from "./brand";

export function App() {
  return (
    <GameProvider>
      <Boundary>
        <Shell />
      </Boundary>
    </GameProvider>
  );
}

function Shell() {
  const { screen, character, toast, helpOpen, dismissIntro, setScreen } = useGame();
  const showHelp = Boolean(character && (helpOpen || (!character.seenIntro && screen.name !== "title" && screen.name !== "create")));
  return (
    <div className="app">
      <Hud />
      <main className="stage">
        {screen.name === "title" && <TitleScreen />}
        {screen.name === "parents" && <ParentsPage onBack={() => setScreen({ name: "title" })} />}
        {screen.name === "create" && <CreateCharacter realm={screen.realm} />}
        {(screen.name === "world" || screen.name === "quest" || screen.name === "sheet" || screen.name === "talents" || screen.name === "log" || screen.name === "inventory" || screen.name === "achievements") && <WorldView />}
        {screen.name === "quest" && <div className="quest-layer"><QuestPlay questId={screen.questId} /></div>}
        {screen.name === "sheet" && <div className="quest-layer"><CharacterSheet /></div>}
        {screen.name === "talents" && <div className="quest-layer"><Talents /></div>}
        {screen.name === "log" && <div className="quest-layer"><QuestLog /></div>}
        {screen.name === "achievements" && <div className="quest-layer"><AchievementsPanel /></div>}
        {screen.name === "inventory" && <div className="quest-layer"><Inventory /></div>}
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
      {showHelp && (
        <div className="modal-back">
          <div className="panel modal" role="dialog" aria-labelledby="help-title">
            <h2 id="help-title">Welcome to {GAME_NAME}</h2>
            <p>Walk with W. Press E to talk. A yellow ! is a job.</p>
            <p>Finish a job and a buzz-note hums home. Your game stays in this browser.</p>
            <button className="btn primary" type="button" onClick={dismissIntro}>
              Play
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

class Boundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null as string | null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    if (this.state.message) {
      return (
        <div className="panel" style={{ margin: "2rem" }}>
          <h1>The page tore</h1>
          <p>{this.state.message}</p>
          <button className="btn" type="button" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
