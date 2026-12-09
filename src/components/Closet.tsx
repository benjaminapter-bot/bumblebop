import { CLOSET, CLOSET_BY_ID, type ClosetSlot } from "../data/closet";
import { useGame } from "../game/context";
import { Avatar } from "./Avatar";

const SLOTS: { id: ClosetSlot; label: string }[] = [
  { id: "hat", label: "Hat" },
  { id: "top", label: "Top" },
  { id: "bottom", label: "Bottom" },
  { id: "shoes", label: "Shoes" },
  { id: "cape", label: "Cape" },
  { id: "glasses", label: "Glasses" },
];

export function Closet({ onClose }: { onClose: () => void }) {
  const { character, dress } = useGame();
  if (!character) return null;
  const worn = character.appearance.worn ?? {};
  return (
    <div className="sheet closet" data-testid="closet">
      <section className="panel preview-col">
        <Avatar appearance={character.appearance} size={220} />
        <h2>{character.appearance.body === "girl" ? "Girl" : "Boy"}</h2>
        <div className="style-row">
          <button className={character.appearance.body === "girl" ? "chip on" : "chip"} type="button" onClick={() => dress({ body: "girl" })}>Girl</button>
          <button className={character.appearance.body === "boy" ? "chip on" : "chip"} type="button" onClick={() => dress({ body: "boy" })}>Boy</button>
        </div>
      </section>
      <section className="panel">
        <h1>Closet</h1>
        {SLOTS.map((slot) => (
          <div key={slot.id}>
            <p className="section-label">{slot.label}</p>
            <div className="shop-grid">
              {CLOSET.filter((item) => item.slot === slot.id).map((item) => {
                const locked = character.level < item.level;
                const on = worn[slot.id] === item.id;
                return (
                  <button
                    key={item.id}
                    className={on ? "btn on" : "btn"}
                    type="button"
                    disabled={locked}
                    title={item.name}
                    onClick={() => {
                      const next = { ...worn, [slot.id]: on ? undefined : item.id };
                      const robe = slot.id === "top" && !on ? item.color : character.appearance.robe;
                      const accent = slot.id === "shoes" && !on ? item.color : character.appearance.accent;
                      dress({ worn: next, robe, accent });
                    }}
                  >
                    <i className="swatch" style={{ background: item.color }} />
                    {item.name}
                    {locked ? <span>Level {item.level}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <button className="btn ghost" type="button" onClick={onClose}>Back</button>
      </section>
    </div>
  );
}

export function wornColor(id: string | undefined, fallback: string) {
  return (id && CLOSET_BY_ID[id]?.color) || fallback;
}
