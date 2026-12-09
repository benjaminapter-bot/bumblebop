import { useState } from "react";
import { pinBadge, useBadges } from "../game/badgeBook";
import { useGame } from "../game/context";
import { BADGES } from "../sim/badges";

export function BadgeBook() {
  const { character } = useGame();
  const { progress, fresh } = useBadges();
  const [wall, setWall] = useState(false);
  if (!character) return null;
  const earned = new Set(progress.earned);
  const favorite = progress.favorite ? BADGES.find((badge) => badge.id === progress.favorite) : undefined;
  return (
    <div className={wall ? "badge-wall-screen" : "badge-book"} data-testid={wall ? "badge-wall" : "badge-book"}>
      <div className="row-actions">
        <button className="btn" type="button" onClick={() => setWall(false)}>Badge Book</button>
        <button className="btn" type="button" onClick={() => setWall(true)}>Home badge wall</button>
      </div>
      {fresh.length > 0 && (
        <div className="badge-pop" data-testid="badge-get">
          <p>Badge get!</p>
          <strong>{BADGES.find((badge) => badge.id === fresh[0])?.name}</strong>
        </div>
      )}
      {wall ? (
        <div className="house-wall">
          <p className="eyebrow">{character.name}&apos;s house</p>
          <h1>Badge wall</h1>
          <p>Earned badges hang here for friends who visit.</p>
          <div className="badge-pegs">
            {BADGES.filter((badge) => earned.has(badge.id)).map((badge) => (
              <div key={badge.id} className="peg">
                <span>{badge.emoji}</span>
                <b>{badge.name}</b>
              </div>
            ))}
            {earned.size === 0 && <p>Your wall is waiting for the first badge.</p>}
          </div>
        </div>
      ) : (
        <>
          <h1>Badge Book</h1>
          <p className="muted">{earned.size} of {BADGES.length}. A favorite shows under your name.</p>
          {favorite && <p>Favorite: {favorite.emoji} {favorite.name}</p>}
          <div className="badge-grid">
            {BADGES.map((badge) => (
              <article key={badge.id} className={earned.has(badge.id) ? "panel badge on" : "panel badge"}>
                <span>{badge.emoji}</span>
                <h2>{badge.name}</h2>
                <p>{badge.how}</p>
                <em>{badge.category}</em>
                {earned.has(badge.id) && (
                  <button className="btn slim" type="button" onClick={() => void pinBadge(character.id, badge.id)}>Show under my name</button>
                )}
                {badge.unlock && earned.has(badge.id) && <small>Unlocked {badge.unlock}</small>}
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
