import { useState } from "react";
import { CLASS_BY_ID } from "../data/classes";
import { SUBJECT_COLOR, TREE_LABEL } from "../data/subjects";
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
        <h1>Powers</h1>
        <p>
          Stars left: <strong>{points}</strong>. Your job is {study.name}.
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
            <small>{pointsInTree(character, TALENTS, subject)} learned</small>
          </button>
        ))}
      </div>
      <div className="talent-layout">
        <div className="talent-grid" data-testid="talent-grid">
          {[1, 2, 3, 4].map((tier) => (
            <div key={tier} className="talent-row">
              <span className="tier-label">
                {tier === 1 ? "Start" : `Need ${tier === 2 ? 5 : tier === 3 ? 10 : 15}`}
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
              Learned {owned} / {current.maxRank}
              {effective > owned && <strong> · Job bonus</strong>}
            </p>
            <p>{describeTalent(current, Math.max(effective, 1))}</p>
            {!check.ok && <p className="warn">{check.reason}</p>}
            <button className="btn primary" type="button" data-testid="learn-talent" disabled={!check.ok} onClick={() => spendTalent(current.id)}>
              Get this power
            </button>
          </aside>
        )}
      </div>
      <button className="btn ghost" type="button" onClick={respec}>
        Reset powers ({cost} coins)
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
  if (id.endsWith("-xp")) return "★";
  if (id.endsWith("-eye")) return "✕";
  if (id.endsWith("-hint")) return "?";
  if (id.endsWith("-retry")) return "↻";
  if (id.endsWith("-gold")) return "●";
  if (id.endsWith("-mercy")) return "♥";
  if (id.endsWith("-hp")) return "♥";
  if (id.endsWith("-strike")) return "✦";
  if (id.endsWith("-mastery")) return "+";
  return "★";
}
