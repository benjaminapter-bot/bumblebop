import { useEffect, useState } from "react";
import { useGame } from "../game/context";
import { reportBadge, useBadges } from "../game/badgeBook";
import { buyItem, loadHome, saveHomeLayout, useWallet, wearItem } from "../game/wallet";
import { FLOOR_COLORS, moveHomeItem, SHOP, SHOP_BY_ID, WALL_COLORS, type PlacedItem } from "../shop/catalog";
import { BADGES } from "../sim/badges";

export function GiftShop({ onClose }: { onClose: () => void }) {
  const wallet = useWallet();
  const { character } = useGame();
  const [note, setNote] = useState("");
  const goods = SHOP.filter((item) => !item.craft && item.price > 0);
  return (
    <div className="panel calm-card" data-testid="gift-shop">
      <h2>Gift shop</h2>
      <p>You have {wallet.coins} coins.</p>
      {note && <p>{note}</p>}
      <div className="shop-grid">
        {goods.map((item) => {
          const owned = wallet.owned.includes(item.id);
          return (
            <button key={item.id} className="btn" type="button" onClick={() => {
              void (async () => {
                if (!owned) {
                  const result = await buyItem(item.id);
                  setNote(result.ok ? `You got ${item.name}.` : result.error ?? "Not today.");
                  return;
                }
                if (item.kind === "wear" && item.slot) {
                  await wearItem(item.slot, item.id);
                  if (item.slot === "hat" && character) void reportBadge(character.id, { type: "hat", id: item.id });
                  setNote(`You put on ${item.name}.`);
                }
              })();
            }}>
              <b>{item.name}</b>
              <span>{owned ? (item.kind === "wear" ? "Wear" : "Yours") : `${item.price} coins`}</span>
            </button>
          );
        })}
      </div>
      <button className="btn ghost" type="button" onClick={onClose}>Leave the shop</button>
    </div>
  );
}

const FURNITURE: Record<string, string> = {
  rug: "🟠",
  bed: "🛏️",
  lamp: "💡",
  plant: "🪴",
  poster: "🖼️",
  chest: "📦",
  shelf: "📚",
  garden: "🍅",
  tank: "🐟",
  "pet-bed": "🐾",
  "craft-tomato": "🍅",
  "craft-bread": "🍞",
  "craft-stool": "🪑",
  "craft-robot": "🤖",
  "craft-fish": "🐟",
  "craft-paint": "🎨",
};

function spotAt(index: number) {
  return { x: 60 + (index % 4) * 32, z: 60 + Math.floor(index / 4) * 36 };
}

export function HomeRoom({ onClose, visitId }: { onClose: () => void; visitId?: string }) {
  const wallet = useWallet();
  const badges = useBadges();
  const { character } = useGame();
  const [visit, setVisit] = useState<{ ownerName: string; home: PlacedItem[]; badges: string[] } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!visitId) return;
    void loadHome(visitId).then((body) => {
      if (body) setVisit({ ownerName: body.ownerName, home: body.home, badges: body.badges ?? [] });
    });
  }, [visitId]);
  const editing = !visitId;
  const items = visitId ? visit?.home ?? [] : wallet.home;
  const style = wallet.houseStyle;
  const earned = new Set(visitId ? visit?.badges ?? [] : badges.progress.earned);
  const homeOwned = wallet.owned.filter((id) => SHOP_BY_ID[id]?.kind === "home");
  const forSale = SHOP.filter((item) => item.kind === "home" && item.price > 0);
  const pet = wallet.equipped.pet;
  const petName = pet === "pet-kit" ? "kitten" : pet === "pet-dragon" ? "tiny dragon" : pet === "pet-pup" ? "puppy" : "";

  function save(next: PlacedItem[], wall = style.wall, floor = style.floor) {
    void saveHomeLayout(next, { wall, floor });
    if (character) void reportBadge(character.id, { type: "decor", count: next.length });
  }

  function placeIn(index: number) {
    if (!editing) return;
    const spot = spotAt(index);
    const taken = items.find((item) => item.x === spot.x && item.z === spot.z);
    if (moving) {
      const next = moveHomeItem(items, moving, spot.x, spot.z);
      if (taken && taken.id !== moving) {
        const from = items.find((item) => item.id === moving);
        if (from) save(next.map((item) => (item.id === taken.id ? { ...item, x: from.x, z: from.z } : item)));
      } else save(next);
      setMoving(null);
      setNote("Moved.");
      return;
    }
    if (taken) {
      setPicked(taken.id);
      return;
    }
    if (!picked) {
      setNote("Pick something you own, then tap an empty spot.");
      return;
    }
    if (items.some((item) => item.itemId === picked || item.id === picked)) {
      setNote("That one is already in the room.");
      return;
    }
    const next = [...items, { id: `${picked}-${index}`, itemId: picked, ...spot, rot: 0 }];
    save(next);
    setPicked(null);
    setNote("Down it goes.");
  }

  return (
    <div className="panel calm-card" data-testid="home-room">
      <h2>{visit?.ownerName ? `${visit.ownerName}'s house` : "My house"}</h2>
      <p>{editing ? "Buy a thing, tap it, then tap a spot. Tap again to move it." : "You are visiting. Look, don't move the furniture."}</p>
      {note && <p>{note}</p>}
      <div className="cottage" data-testid="cottage" style={{ background: style.floor, borderColor: style.wall }}>
        <div className="cottage-wall" style={{ background: style.wall }} />
        <div className="home-grid">
          {Array.from({ length: 12 }, (_, index) => {
            const spot = spotAt(index);
            const placed = items.find((item) => item.x === spot.x && item.z === spot.z);
            const shop = placed ? SHOP_BY_ID[placed.itemId] : undefined;
            return (
              <button key={index} className={picked === placed?.id ? "home-spot on" : "home-spot"} type="button" disabled={!editing} onClick={() => placeIn(index)}>
                {placed ? `${FURNITURE[placed.itemId] ?? "✦"} ${shop?.name ?? "Thing"}` : "+"}
              </button>
            );
          })}
        </div>
        {petName && <p className="pet-hangout" data-testid="pet-hangout">Your {petName} is napping on the floor.</p>}
      </div>
      {editing && (
        <>
          <p className="section-label">Wall and floor</p>
          <div className="swatch-line">
            {WALL_COLORS.map((color) => (
              <button key={color} type="button" className={style.wall === color ? "swatch on" : "swatch"} style={{ background: color }} aria-label="Wall color" onClick={() => save(items, color, style.floor)} />
            ))}
          </div>
          <div className="swatch-line">
            {FLOOR_COLORS.map((color) => (
              <button key={color} type="button" className={style.floor === color ? "swatch on" : "swatch"} style={{ background: color }} aria-label="Floor color" onClick={() => save(items, style.wall, color)} />
            ))}
          </div>
          <p className="section-label">Yours</p>
          <div className="shop-grid">
            {homeOwned.map((id) => (
              <button key={id} className={picked === id ? "btn on" : "btn"} type="button" onClick={() => { setPicked(id); setMoving(null); }}>
                {FURNITURE[id] ?? "✦"} {SHOP_BY_ID[id]?.name}
              </button>
            ))}
            {homeOwned.length === 0 && <p>Buy a rug or a bed first.</p>}
          </div>
          {picked && items.some((item) => item.id === picked) && (
            <div className="row-actions">
              <button className="btn" type="button" onClick={() => setMoving(picked)}>Move</button>
              <button className="btn" type="button" onClick={() => save(items.map((item) => item.id === picked ? { ...item, rot: (item.rot + 1) % 4 } : item))}>Turn</button>
              <button className="btn" type="button" onClick={() => { save(items.filter((item) => item.id !== picked)); setPicked(null); }}>Put away</button>
            </div>
          )}
          <p className="section-label">Shop</p>
          <div className="shop-grid">
            {forSale.map((item) => (
              <button key={item.id} className="btn" type="button" disabled={wallet.owned.includes(item.id)} onClick={() => {
                void buyItem(item.id).then((result) => setNote(result.ok ? `You got ${item.name}.` : result.error ?? "Not today."));
              }}>
                {FURNITURE[item.id] ?? "✦"} {item.name}
                <span>{wallet.owned.includes(item.id) ? "Yours" : `${item.price} coins`}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <h3>Badge wall</h3>
      <div className="badge-pegs" data-testid="home-badge-wall">
        {BADGES.filter((badge) => earned.has(badge.id)).slice(0, 8).map((badge) => <span key={badge.id}>{badge.emoji} {badge.name}</span>)}
        {earned.size === 0 && <span>Win a badge and it hangs here.</span>}
      </div>
      <button className="btn ghost" type="button" onClick={onClose}>Step outside</button>
    </div>
  );
}
