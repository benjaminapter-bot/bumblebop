import { useState } from "react";
import { CLASS_BY_ID } from "../data/classes";
import { ITEM_BY_ID } from "../data/items";
import { SUBJECT_LABEL } from "../data/subjects";
import { useGame } from "../game/context";
import { getStats, masteryAccuracy, masteryRank, statBlurb, xpToNext } from "../game/logic";
import type { EquipSlot } from "../types";
import { SUBJECTS } from "../types";
import { Avatar } from "./Avatar";
import { Closet } from "./Closet";

const SLOTS: EquipSlot[] = ["head", "robe", "hands", "trinket"];

export function CharacterSheet() {
  const { character, setScreen, unequip, setTitle, deleteCharacter } = useGame();
  const [confirm, setConfirm] = useState(false);
  const [closet, setCloset] = useState(false);
  if (!character) return null;
  const study = CLASS_BY_ID[character.classId];
  const stats = getStats(character.level, study.bonus);
  const blurbs = statBlurb(stats);
  const pct = Math.min(100, (character.xp / xpToNext(character.level)) * 100);
  const robe = character.equipment.robe ? ITEM_BY_ID[character.equipment.robe] : undefined;
  const head = character.equipment.head ? ITEM_BY_ID[character.equipment.head] : undefined;

  if (closet) return <Closet onClose={() => setCloset(false)} />;
  return (
    <div className="sheet">
      <section className="panel identity">
        <div className="avatar-frame">
          <Avatar appearance={character.appearance} size={180} robeTint={robe?.tint} headLook={head?.look} />
        </div>
        <h1>{character.name}</h1>
        <label className="field">
          Title
          <select value={character.activeTitle ?? ""} onChange={(event) => setTitle(event.target.value || undefined)}>
            <option value="">None</option>
            {character.titles.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <p>{study.name}</p>
        <p className="muted">Level {character.level}</p>
        <div className="xp-bar big">
          <div style={{ width: `${pct}%` }} />
        </div>
        <p className="muted">
          {character.xp} / {xpToNext(character.level)} XP
        </p>
        <p className="gold">
          <i />
          {character.gold}
        </p>
        <div className="stat-list">
          {(Object.keys(stats) as (keyof typeof stats)[]).map((key) => (
            <div key={key} className="stat" title={blurbs[key]}>
              <span>{key}</span>
              <strong>{stats[key]}</strong>
              <small>{blurbs[key]}</small>
            </div>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Mastery</h2>
        {SUBJECTS.map((subject) => {
          const record = character.mastery[subject];
          const rank = masteryRank(record);
          const acc = Math.round(masteryAccuracy(record) * 100);
          return (
            <div key={subject} className="mastery-row">
              <div>
                <strong>{SUBJECT_LABEL[subject]}</strong>
                <em>{rank}</em>
              </div>
              <div className="xp-bar">
                <div style={{ width: `${record.attempted ? acc : 0}%` }} />
              </div>
              <small>
                {record.attempted ? `${acc}% of ${record.attempted}` : "No answers yet"}
                {record.bossDefeated ? " · boss defeated" : ""}
              </small>
            </div>
          );
        })}
        <p className="muted">Familiar takes steady accuracy. Proficient needs more proof. Mastered needs a defeated boss, 20 answers, and 85% accuracy.</p>
      </section>
      <section className="panel">
        <h2>Equipped</h2>
        {SLOTS.map((slot) => {
          const id = character.equipment[slot];
          const item = id ? ITEM_BY_ID[id] : undefined;
          return (
            <div key={slot} className="equip-row">
              <span>{slot}</span>
              <strong>{item ? item.name : "Empty"}</strong>
              {item && (
                <button className="btn ghost slim" type="button" onClick={() => unequip(slot)}>
                  Unequip
                </button>
              )}
            </div>
          );
        })}
        <div className="row-actions">
          <button className="btn" type="button" onClick={() => setScreen({ name: "inventory" })}>
            Open pack
          </button>
          <button className="btn" type="button" data-testid="open-closet" onClick={() => setCloset(true)}>
            Closet
          </button>
        </div>
        {confirm ? (
          <button className="btn danger" type="button" onClick={() => deleteCharacter(character.id)}>
            Confirm: retire this scholar
          </button>
        ) : (
          <button className="btn ghost" type="button" onClick={() => setConfirm(true)}>
            Retire scholar
          </button>
        )}
      </section>
    </div>
  );
}
