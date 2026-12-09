import type { Express, Request } from "express";
import { questionsFor } from "../src/data/quests/access";
import { QUEST_BY_ID } from "../src/data/quests";
import { neededToPass } from "../src/game/logic";
import { coinsForQuest, evaluateTurnIn, nearNpc, noteProgress, turnInSpot } from "../src/sim/turnin";
import { applyBadgeEvent, chooseFavorite, emptyBadgeProgress, isBadgeEvent, type BadgeProgress } from "../src/sim/badges";
import { skillForQuest } from "../src/sim/parentDash";
import { cleanHouseStyle, equipOwned, sanitizeHome, tryPurchase, SHOP_BY_ID, type Outfit, type PlacedItem, type WearSlot } from "../src/shop/catalog";
import type { TierId } from "../src/types";
import type { AccountDb } from "./db";

export function mountEconomy(
  app: Express,
  db: AccountDb,
  live: (characterId: string) => { x: number; y: number } | null,
) {
  function userId(req: Request): number | null {
    const header = req.header("authorization") ?? "";
    const token = header.replace(/^Bearer\s+/i, "");
    return token ? db.userForToken(token) : null;
  }

  function carry(id: number) {
    const settings = (db.getSettings(id) as { bag?: unknown; jar?: { goal?: number; saved?: number }; houseStyle?: unknown } | null) ?? {};
    const bag = Array.isArray(settings.bag) ? settings.bag.filter((item) => typeof item === "string").slice(0, 40) : [];
    const jar = { goal: Number(settings.jar?.goal) || 0, saved: Number(settings.jar?.saved) || 0 };
    const houseStyle = cleanHouseStyle(settings.houseStyle);
    return { bag, jar, houseStyle };
  }

  app.get("/api/wallet", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    res.json({ ...db.wallet(id), ...carry(id) });
  });

  app.post("/api/wallet/import", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const add = Math.max(0, Math.min(5000, Math.floor(Number(req.body?.coins) || 0)));
    const extraOwned = Array.isArray(req.body?.owned)
      ? req.body.owned.map(String).filter((item: string) => /^[a-z0-9-]{1,40}$/.test(item)).slice(0, 80)
      : [];
    const current = db.wallet(id);
    const owned = [...new Set([...current.owned, ...extraOwned])];
    const guestEquip = req.body?.equipped;
    let equipped = { ...(current.equipped as Outfit) };
    if (guestEquip && typeof guestEquip === "object") {
      for (const slot of ["hat", "cape", "shirt", "glasses", "pack", "pet"] as WearSlot[]) {
        const itemId = (guestEquip as Record<string, unknown>)[slot];
        if (typeof itemId === "string" && owned.includes(itemId)) equipped = equipOwned(equipped, owned, slot, itemId);
      }
    }
    const home = sanitizeHome(Array.isArray(req.body?.home) ? (req.body.home as PlacedItem[]) : (current.home as PlacedItem[]), owned);
    db.setWallet(id, { coins: current.coins + add, owned, equipped, home });
    const settings = (db.getSettings(id) as Record<string, unknown> | null) ?? {};
    const guestBag = Array.isArray(req.body?.bag) ? req.body.bag.map(String).filter((item: string) => /^[a-z0-9-]{1,40}$/.test(item)).slice(0, 40) : [];
    const bag = [...new Set([...(Array.isArray(settings.bag) ? settings.bag.map(String) : []), ...guestBag])].slice(0, 40);
    const guestJar = req.body?.jar as { goal?: number; saved?: number } | undefined;
    const goal = [5, 10, 20].includes(Number(guestJar?.goal)) ? Number(guestJar?.goal) : Number((settings.jar as { goal?: number } | undefined)?.goal) || 0;
    const saved = Math.max(Number((settings.jar as { saved?: number } | undefined)?.saved) || 0, Math.max(0, Math.min(goal || 20, Math.floor(Number(guestJar?.saved) || 0))));
    db.saveSettings(id, { ...settings, bag, jar: { goal, saved } });
    res.json({ ok: true, coins: current.coins + add, owned, bag });
  });

  app.put("/api/bag", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const bag = Array.isArray(req.body?.bag) ? req.body.bag.map(String).filter((item: string) => /^[a-z0-9-]{1,32}$/.test(item)).slice(0, 40) : [];
    const current = (db.getSettings(id) as Record<string, unknown> | null) ?? {};
    db.saveSettings(id, { ...current, bag });
    res.json({ ok: true, bag });
  });

  app.post("/api/bank", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const current = (db.getSettings(id) as Record<string, unknown> | null) ?? {};
    let jar = { goal: Number((current.jar as { goal?: number } | undefined)?.goal) || 0, saved: Number((current.jar as { saved?: number } | undefined)?.saved) || 0 };
    let coins = db.wallet(id).coins;
    if (req.body?.empty) {
      coins = db.addCoins(id, jar.saved);
      jar = { goal: 0, saved: 0 };
    } else if (req.body?.goal) {
      const goal = Number(req.body.goal);
      if (![5, 10, 20].includes(goal)) return res.status(400).json({ error: "Pick 5, 10, or 20." });
      jar = { goal, saved: 0 };
    } else {
      const put = Math.min(1, coins, Math.max(0, jar.goal - jar.saved));
      if (jar.goal <= 0) return res.status(400).json({ error: "Pick a jar goal first." });
      if (put <= 0) return res.status(400).json({ error: jar.saved >= jar.goal ? "The jar is full!" : "You need a coin to drop in." });
      coins = db.addCoins(id, -put);
      jar = { ...jar, saved: jar.saved + put };
    }
    db.saveSettings(id, { ...current, jar });
    res.json({ ok: true, coins, jar, filled: jar.goal > 0 && jar.saved >= jar.goal });
  });

  app.post("/api/quests/progress", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const characterId = String(req.body?.characterId ?? "");
    const questId = String(req.body?.questId ?? "");
    const questionId = String(req.body?.questionId ?? "");
    const character = db.listCharacters(id).find((entry) => entry.id === characterId);
    const quest = QUEST_BY_ID[questId];
    if (!character || !quest) return res.status(400).json({ error: "Missing quest." });
    const bank = questionsFor(quest, character.realmId as TierId);
    const question = bank.find((entry) => entry.id === questionId);
    if (!question || question.type !== "mc") return res.status(400).json({ error: "Missing question." });
    const correct = Number(req.body?.choice) === question.answer;
    const row = db.questRow(id, characterId, questId);
    const fresh = correct && !db.seenAnswer(id, characterId, questionId);
    if (fresh) db.markAnswer(id, characterId, questionId);
    const next = noteProgress(row.correct, fresh, neededToPass(quest, character.realmId as TierId), row.status, Boolean(req.body?.finish));
    db.saveQuestRow(id, characterId, questId, next.correct, next.status);
    db.addSkill(id, skillForQuest(questId) ?? "counting", correct, correct && !db.seenAnswer(id, characterId, questionId), new Date().toISOString().slice(0, 10));
    res.json({ ok: true, ready: next.status === "ready", correct: next.correct });
  });

  app.post("/api/quests/turnin", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const characterId = String(req.body?.characterId ?? "");
    const questId = String(req.body?.questId ?? "");
    const character = db.listCharacters(id).find((entry) => entry.id === characterId);
    const quest = QUEST_BY_ID[questId];
    if (!character || !quest) return res.status(400).json({ error: "Missing quest." });
    const spot = turnInSpot(quest);
    const where = live(characterId);
    const near = Boolean(spot && where && nearNpc(where.x, where.y, spot.x, spot.y));
    const row = db.questRow(id, characterId, questId);
    const decision = evaluateTurnIn({ status: row.status, near, reward: coinsForQuest(quest) });
    if (!decision.ok) return res.status(400).json({ ok: false, gained: 0, coins: db.wallet(id).coins, error: decision.error });
    if (decision.gained > 0) db.saveQuestRow(id, characterId, questId, row.correct, "done");
    const coins = decision.gained > 0 ? db.addCoins(id, decision.gained) : db.wallet(id).coins;
    res.json({ ok: true, gained: decision.gained, coins });
  });

  app.post("/api/craft", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const itemId = String(req.body?.itemId ?? "");
    const item = SHOP_BY_ID[itemId];
    if (!item?.craft) return res.status(400).json({ error: "That is not something you can make." });
    const wallet = db.wallet(id);
    if (wallet.owned.includes(itemId)) return res.json({ ok: true, owned: wallet.owned });
    const owned = [...wallet.owned, itemId];
    db.setWallet(id, { owned });
    res.json({ ok: true, owned });
  });

  app.post("/api/shop/buy", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const itemId = String(req.body?.itemId ?? "");
    const wallet = db.wallet(id);
    const result = tryPurchase(wallet.coins, wallet.owned, itemId);
    if (!result.ok) return res.status(400).json(result);
    db.setWallet(id, { coins: result.coins, owned: [...wallet.owned, itemId] });
    res.json({ ok: true, coins: result.coins, owned: [...wallet.owned, itemId] });
  });

  app.post("/api/wardrobe", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const wallet = db.wallet(id);
    const slot = String(req.body?.slot ?? "") as WearSlot;
    const itemId = req.body?.itemId ? String(req.body.itemId) : null;
    const equipped = equipOwned(wallet.equipped as Outfit, wallet.owned, slot, itemId);
    db.setWallet(id, { equipped });
    res.json({ ok: true, equipped });
  });

  app.get("/api/home/:characterId", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const owner = db.userIdForCharacter(req.params.characterId);
    if (!owner) return res.status(404).json({ error: "No house here." });
    const chars = db.listCharacters(owner);
    const character = chars.find((entry) => entry.id === req.params.characterId);
    const wallet = db.wallet(owner);
    const badges = (db.badgeProgress(owner, req.params.characterId) as BadgeProgress | null) ?? emptyBadgeProgress();
    res.json({ ownerName: character?.name ?? "Friend", home: wallet.home, badges: badges.earned, favorite: badges.favorite ?? null });
  });

  app.put("/api/home", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const wallet = db.wallet(id);
    const home = sanitizeHome((req.body?.items ?? []) as PlacedItem[], wallet.owned);
    const houseStyle = cleanHouseStyle({ wall: req.body?.wall, floor: req.body?.floor });
    const settings = (db.getSettings(id) as Record<string, unknown> | null) ?? {};
    db.setWallet(id, { home });
    db.saveSettings(id, { ...settings, houseStyle });
    res.json({ ok: true, home, houseStyle });
  });

  app.get("/api/shop", (_req, res) => {
    res.json({ items: Object.values(SHOP_BY_ID) });
  });

  app.get("/api/badges/:characterId", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const owner = db.userIdForCharacter(req.params.characterId);
    if (!owner) return res.status(404).json({ error: "No scholar here." });
    const progress = (db.badgeProgress(owner, req.params.characterId) as BadgeProgress | null) ?? emptyBadgeProgress();
    res.json({ earned: progress.earned, favorite: progress.favorite ?? null });
  });

  app.post("/api/badges/event", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const characterId = String(req.body?.characterId ?? "");
    if (!db.listCharacters(id).some((entry) => entry.id === characterId)) return res.status(400).json({ error: "That is not your scholar." });
    if (req.body?.grant !== undefined || req.body?.badgeId !== undefined || req.body?.text !== undefined) {
      return res.status(400).json({ error: "Badges are earned, not typed." });
    }
    const event = req.body?.event;
    if (!isBadgeEvent(event)) return res.status(400).json({ error: "That is not a badge action." });
    if (event.type === "day") event.day = new Date().toISOString().slice(0, 10);
    const current = (db.badgeProgress(id, characterId) as BadgeProgress | null) ?? emptyBadgeProgress();
    const result = applyBadgeEvent(current, event);
    db.saveBadgeProgress(id, characterId, result.progress);
    const unlocks = result.earned
      .map((badgeId) => ({ "first-try-streak": "streak-star", "kind-friend": "kind-cap" }[badgeId]))
      .filter((item): item is string => Boolean(item));
    if (unlocks.length) {
      const wallet = db.wallet(id);
      db.setWallet(id, { owned: [...new Set([...wallet.owned, ...unlocks])] });
    }
    res.json({ ok: true, earned: result.earned, all: result.progress.earned, favorite: result.progress.favorite ?? null });
  });

  app.post("/api/badges/favorite", (req, res) => {
    const id = userId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const characterId = String(req.body?.characterId ?? "");
    if (!db.listCharacters(id).some((entry) => entry.id === characterId)) return res.status(400).json({ error: "That is not your scholar." });
    const current = (db.badgeProgress(id, characterId) as BadgeProgress | null) ?? emptyBadgeProgress();
    const badgeId = req.body?.badgeId == null ? null : String(req.body.badgeId);
    const next = chooseFavorite(current, badgeId);
    if (badgeId && next.favorite !== badgeId) return res.status(400).json({ error: "Earn that badge first." });
    db.saveBadgeProgress(id, characterId, next);
    res.json({ ok: true, favorite: next.favorite ?? null });
  });
}
