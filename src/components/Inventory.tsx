import { ITEM_BY_ID, ITEMS } from "../data/items";
import { SUBJECT_LABEL } from "../data/subjects";
import { useGame } from "../game/context";

export function Inventory() {
  const { character, equip } = useGame();
  if (!character) return null;
  const owned = ITEMS.filter((item) => character.inventory.includes(item.id));
  return (
    <div className="pack-screen">
      <h1>Pack</h1>
      <p className="muted">Gear is cosmetic, and it still shows. Click a piece to equip it.</p>
      {owned.length === 0 && <p>Your pack is empty. Quests leave relics behind.</p>}
      <div className="item-grid">
        {owned.map((item) => {
          const worn = character.equipment[item.slot] === item.id;
          return (
            <button key={item.id} type="button" className={`panel item-card ${item.rarity} ${worn ? "worn" : ""}`} onClick={() => equip(item.id)}>
              <strong>{item.name}</strong>
              <em>
                {item.rarity} · {item.slot} · {SUBJECT_LABEL[item.subject]}
              </em>
              <p>{item.description}</p>
              {worn && <span>Equipped</span>}
            </button>
          );
        })}
      </div>
      {owned.length > 0 && character.equipment.head && (
        <p className="muted">Wearing {ITEM_BY_ID[character.equipment.head]?.name}.</p>
      )}
    </div>
  );
}
