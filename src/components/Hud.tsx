import { useGame } from "../game/context";
import { xpToNext } from "../game/logic";
import type { Screen } from "../types";
import { Avatar } from "./Avatar";
import { CallingIcon } from "./CallingIcon";

const LINKS: { name: Screen["name"]; label: string }[] = [
  { name: "world", label: "World" },
  { name: "sheet", label: "Hero" },
  { name: "log", label: "Log" },
  { name: "achievements", label: "Feats" },
  { name: "inventory", label: "Pack" },
];

export function Hud() {
  const { character, screen, setScreen, toggleSound, backToTitle } = useGame();
  if (!character || screen.name === "title" || screen.name === "create") return null;
  const pct = Math.min(100, Math.round((character.xp / xpToNext(character.level)) * 100));
  const equippedRobe = character.equipment.robe;

  return (
    <>
      <header className="hud">
        <button className="portrait-btn" type="button" onClick={() => setScreen({ name: "sheet" })}>
          <Avatar appearance={character.appearance} size={54} robeTint={equippedRobe ? undefined : undefined} />
        </button>
        <div className="hud-id">
          <strong>{character.name}</strong>
          <span>
            {character.activeTitle ? `${character.activeTitle} · ` : ""}
            <CallingIcon id={character.classId} size={28} /> Lv {character.level}
          </span>
          <div className="xp-bar" aria-label="Experience">
            <div style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="gold" title="Gold">
          <i />
          {character.gold}
        </div>
        <nav className="hud-nav">
          {LINKS.map((link) => (
            <button
              key={link.name}
              type="button"
              className={screen.name === link.name ? "nav-btn on" : "nav-btn"}
              onClick={() => setScreen({ name: link.name } as Screen)}
            >
              {link.label}
            </button>
          ))}
        </nav>
        <button className="nav-btn" type="button" onClick={toggleSound} aria-label="Toggle sound">
          {character.soundOn ? "Sound" : "Muted"}
        </button>
        <button className="nav-btn" type="button" onClick={backToTitle}>
          Journals
        </button>
      </header>
      <nav className="tabbar">
        {LINKS.map((link) => (
          <button
            key={link.name}
            type="button"
            className={screen.name === link.name ? "on" : ""}
            onClick={() => setScreen({ name: link.name } as Screen)}
          >
            {link.label}
          </button>
        ))}
      </nav>
    </>
  );
}
