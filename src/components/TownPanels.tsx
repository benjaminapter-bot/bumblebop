import { useEffect, useState } from "react";
import { useGame } from "../game/context";
import { reportBadge, useBadges } from "../game/badgeBook";
import { buyItem, loadHome, saveHomeLayout, useWallet, wearItem } from "../game/wallet";
import { SHOP, SHOP_BY_ID, type PlacedItem } from "../shop/catalog";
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

export function HomeRoom({ onClose, visitId }: { onClose: () => void; visitId?: string }) {
  const wallet = useWallet();
  const badges = useBadges();
  const { character } = useGame();
  const [visit, setVisit] = useState<{ ownerName: string; home: PlacedItem[]; badges: string[] } | null>(null);
  useEffect(() => {
    if (!visitId) return;
    void loadHome(visitId).then((body) => {
      if (body) setVisit({ ownerName: body.ownerName, home: body.home, badges: body.badges ?? [] });
    });
  }, [visitId]);
  const editing = !visitId;
  const items = visitId ? visit?.home ?? [] : wallet.home;
  const earned = new Set(visitId ? visit?.badges ?? [] : badges.progress.earned);
  const homeOwned = wallet.owned.filter((id) => SHOP_BY_ID[id]?.kind === "home");
  const nextItem = homeOwned.find((id) => !items.some((placed) => placed.itemId === id));
  return (
    <div className="panel calm-card" data-testid="home-room">
      <h2>{visit?.ownerName ? `${visit.ownerName}'s house` : "My house"}</h2>
      <p>{editing ? "Tap an empty spot to put something down." : "You are visiting. Look, don't move the furniture."}</p>
      <div className="home-grid">
        {Array.from({ length: 12 }, (_, index) => {
          const placed = items[index];
          const shop = placed ? SHOP_BY_ID[placed.itemId] : undefined;
          return (
            <button key={index} className="home-spot" type="button" disabled={!editing} onClick={() => {
              if (!editing || !nextItem || !character) return;
              const x = 60 + (index % 4) * 32;
              const z = 60 + Math.floor(index / 4) * 36;
              const next = [...items, { id: `${nextItem}-${index}`, itemId: nextItem, x, z, rot: 0 }];
              void saveHomeLayout(next);
              void reportBadge(character.id, { type: "decor", count: next.length });
            }}>{shop?.name ?? (editing && nextItem ? "+" : "")}</button>
          );
        })}
      </div>
      <h3>Badge wall</h3>
      <div className="badge-pegs" data-testid="home-badge-wall">
        {BADGES.filter((badge) => earned.has(badge.id)).map((badge) => <span key={badge.id}>{badge.emoji} {badge.name}</span>)}
        {earned.size === 0 && <span>The badge wall is ready for the first one.</span>}
      </div>
      <button className="btn ghost" type="button" onClick={onClose}>Step outside</button>
    </div>
  );
}
