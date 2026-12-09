import { useState } from "react";
import { CLASS_BY_ID } from "../data/classes";
import { SUBJECT_COLOR, SUBJECT_LABEL, TREE_LABEL } from "../data/subjects";
import { describeTalent, TALENTS } from "../data/talents";
import { useGame } from "../game/context";
import { canLearnTalent, effectiveRank, pointsInTree, respecCost, unspentPoints } from "../game/logic";
import type { SubjectId, Talent } from "../types";
import { SUBJECTS } from "../types";

export function Talents() {
  const { character, spendTalent, respec } = useGame();
  const [tree, setTree] = useState<SubjectId>(character?.classId ? CLASS_BY_ID[character.classId].subject : "math");
  const [selected, setSelected] = useState<string | null>(null);
  if (!character) return null;
  const study = CLASS_BY_ID[character.classId];
  const points = unspentPoints(character);
  const inTree = TALENTS.filter((talent) => talent.tree === tree);
  const current = inTree.find((talent) => talent.id === selected) ?? inTree[0];
  const owned = current ? character.talents[current.id] ?? 0 : 0;
  const effective = current ? effectiveRank(owned, current.tree, study.subject) : 0;
  const check = current ? canLearnTalent(character, current, TALENTS) : { ok: false, reason: "" };
  const cost = respecCost(character.level);

  return (
    <div className="talent-screen">
      <header>
        <h1>Talent trees</h1>
        <p>
          Unspent points: <strong>{points}</strong>. Your calling, {study.name}, empowers the {SUBJECT_LABEL[study.subject]} tree.
          A rank you buy there counts as one rank higher, even past the printed maximum.
        </p>
      </header>
      <div className="tree-tabs">
        {SUBJECTS.map((subject) => (
          <button
            key={subject}
            type="button"
            className={tree === subject ? "on" : ""}
            style={{ borderColor: SUBJECT_COLOR[subject] }}
            onClick={() => {
              setTree(subject);
              setSelected(null);
            }}
          >
            <span>{TREE_LABEL[subject]}</span>
            <small>{pointsInTree(character, TALENTS, subject)} pts</small>
          </button>
        ))}
      </div>
      <div className="talent-layout">
        <div className="talent-grid" data-testid="talent-grid">
          {[1, 2, 3, 4].map((tier) => (
            <div key={tier} className="talent-row">
              <span className="tier-label">
                {["I", "II", "III", "IV"][tier - 1]}
                {tier > 1 && <small>{tier === 2 ? 5 : tier === 3 ? 10 : 15} pts</small>}
              </span>
              {inTree
                .filter((talent) => talent.tier === tier)
                .sort((a, b) => a.col - b.col)
                .map((talent) => (
                  <TalentNode
                    key={talent.id}
                    talent={talent}
                    owned={character.talents[talent.id] ?? 0}
                    effective={effectiveRank(character.talents[talent.id] ?? 0, talent.tree, study.subject)}
                    selected={current?.id === talent.id}
                    sealed={pointsInTree(character, TALENTS, tree) < talent.requires}
                    onSelect={() => setSelected(talent.id)}
                  />
                ))}
            </div>
          ))}
        </div>
        {current && (
          <aside className="panel inspector" data-testid="talent-inspector">
            <p className="eyebrow" style={{ color: SUBJECT_COLOR[current.tree] }}>{TREE_LABEL[current.tree]}</p>
            <h2>{current.name}</h2>
            <p className="muted">{current.flavor}</p>
            <p>
              Purchased rank {owned} / {current.maxRank}
              {effective > owned && <strong> · Empowered rank {effective}</strong>}
            </p>
            <p>{describeTalent(current, Math.max(effective, 1))}</p>
            {owned < current.maxRank && <p className="next-rank">Next rank: {describeTalent(current, owned + 1 + (current.tree === study.subject && owned + 1 > 0 ? 1 : 0))}</p>}
            {!check.ok && <p className="warn">{check.reason}</p>}
            <button className="btn primary" type="button" data-testid="learn-talent" disabled={!check.ok} onClick={() => spendTalent(current.id)}>
              Learn rank {owned + 1}
            </button>
          </aside>
        )}
      </div>
      <button className="btn ghost" type="button" onClick={respec}>
        Respec for {cost} gold
      </button>
    </div>
  );
}

function TalentNode({
  talent,
  owned,
  effective,
  selected,
  sealed,
  onSelect,
}: {
  talent: Talent;
  owned: number;
  effective: number;
  selected: boolean;
  sealed: boolean;
  onSelect: () => void;
}) {
  const summary = describeTalent(talent, Math.max(effective, 1));
  return (
    <button
      type="button"
      data-testid={`talent-${talent.id}`}
      className={`talent ${selected ? "selected" : ""} ${owned > 0 ? "owned" : ""} ${sealed ? "sealed" : ""}`}
      style={{ gridColumn: talent.col + 2 }}
      onClick={onSelect}
    >
      <span className="talent-face" style={{ borderColor: SUBJECT_COLOR[talent.tree] }}>
        {glyph(talent.id)}
      </span>
      <strong>{talent.name}</strong>
      <small>
        {owned}/{talent.maxRank}
        {effective > owned ? `+` : ""}
      </small>
      <span className="talent-hover" role="tooltip">
        <b>{talent.name}</b>
        <em>{summary}</em>
      </span>
    </button>
  );
}

function glyph(id: string): string {
  if (id.endsWith("-xp")) return "XP";
  if (id.endsWith("-eye")) return "Cut";
  if (id.endsWith("-hint")) return "Hint";
  if (id.endsWith("-retry")) return "Redo";
  if (id.endsWith("-gold")) return "Gold";
  if (id.endsWith("-mercy")) return "Ward";
  if (id.endsWith("-hp")) return "HP";
  if (id.endsWith("-strike")) return "Hit";
  if (id.endsWith("-mastery")) return "Mast";
  return "★";
}
