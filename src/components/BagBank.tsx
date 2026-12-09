import { useState } from "react";
import { snackHearts, tooltipFor, npcGift } from "../data/itemUses";
import { reportBadge } from "../game/badgeBook";
import { useGame } from "../game/context";
import { crackJar, dropInJar, rememberBag, setJarGoal, useWallet } from "../game/wallet";
import { BAG_SLOTS, stackBag, takeFromBag } from "../sim/bag";
import { eatOrRest } from "../sim/hearts";
import { speak } from "../speech";

export function BagGrid({ onClose, onSelect, selected }: { onClose: () => void; onSelect: (id: string) => void; selected: string | null }) {
  const wallet = useWallet();
  const { character, applyHearts } = useGame();
  const stacks = stackBag(wallet.bag);
  return (
    <div className="panel calm-card" data-testid="bag-grid">
      <h2>Bag</h2>
      <p>Tap something, then give it to a friend.</p>
      <div className="bag-grid">
        {Array.from({ length: BAG_SLOTS }, (_, index) => {
          const slot = stacks[index];
          return (
            <button key={index} className={slot && slot.id === selected ? "bag-slot on" : "bag-slot"} type="button" onClick={() => slot && onSelect(slot.id)}>
              {slot ? `${slot.id.replace(/-/g, " ")} ×${slot.count}` : ""}
            </button>
          );
        })}
      </div>
      {selected && <p>{tooltipFor(selected)}</p>}
      {selected && snackHearts(selected) > 0 && (
        <button className="btn primary" type="button" data-testid="eat-food" onClick={() => {
          const taken = takeFromBag(wallet.bag, selected);
          if (!taken.ok || !character) return;
          rememberBag(taken.items);
          applyHearts(eatOrRest(character.hearts ?? 4, snackHearts(selected)), false);
          speak("Yum! A heart comes back.");
        }}>Eat</button>
      )}
      <button className="btn ghost" type="button" onClick={onClose}>Close the bag</button>
    </div>
  );
}

export function PiggyBank({ onClose }: { onClose: () => void }) {
  const wallet = useWallet();
  const { character } = useGame();
  const [note, setNote] = useState("");
  return (
    <div className="panel calm-card" data-testid="piggy-bank">
      <h2>Penny's jar</h2>
      <p>You have {wallet.coins} coins. The jar holds {wallet.jar.saved}{wallet.jar.goal ? ` of ${wallet.jar.goal}` : ""}.</p>
      {note && <p>{note}</p>}
      <div className="row-actions">
        {[5, 10, 20].map((goal) => (
          <button key={goal} className="btn" type="button" onClick={() => void setJarGoal(goal).then((error) => setNote(error ?? `The jar wants ${goal} coins.`))}>{goal}</button>
        ))}
      </div>
      <button className="btn primary" type="button" onClick={() => void dropInJar().then((result) => {
        if (result.error) setNote(result.error);
        else if (result.filled) {
          setNote("The jar is full! You did it.");
          if (character) void reportBadge(character.id, { type: "saveGoal" });
        } else setNote("Clink! In it goes.");
      })}>Drop one coin</button>
      <button className="btn" type="button" onClick={() => void crackJar().then(() => setNote("The coins come back to you."))}>Take the coins back</button>
      <button className="btn ghost" type="button" onClick={onClose}>Bye, Penny</button>
    </div>
  );
}

export function giveItem(items: string[], itemId: string, npcId: string | null): { items: string[]; line: string; xp: number } | null {
  const taken = takeFromBag(items, itemId);
  if (!taken.ok) return null;
  const loved = npcId ? npcGift(npcId, itemId) : null;
  return { items: taken.items, line: loved?.line ?? "Thank you for sharing!", xp: loved?.xp ?? 4 };
}

