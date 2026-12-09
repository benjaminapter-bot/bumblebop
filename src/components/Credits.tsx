import { OSM_CREDIT } from "../world/town";

export function Credits({ onClose }: { onClose: () => void }) {
  return (
    <div className="panel calm-card credits-card" data-testid="credits">
      <h2>Credits</h2>
      <p>Streets, parks, schools, the library, the canal, and shop names come from OpenStreetMap.</p>
      <p>{OSM_CREDIT}</p>
      <p>Shop names are plain words on made-up storefronts. This game does not use their logos, brand fonts, or brand colors.</p>
      <p>Houses are made-up models on real streets. They are not copies of real homes, and they show no house numbers or neighbors' names.</p>
      <button className="btn" type="button" onClick={onClose}>Back</button>
    </div>
  );
}
