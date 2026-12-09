import crypto from "node:crypto";
import type { Express, Request } from "express";
import bcrypt from "bcryptjs";
import { FAMILY_NOTES, FAMILY_QUESTS, capFamilyReward, familyNote, playMinutes, skillForQuest, summarizeSkills, type SkillId } from "../src/sim/parentDash";
import { makeCharacter } from "../src/game/logic";
import { emptyBadgeProgress, type BadgeProgress } from "../src/sim/badges";
import type { AccountDb } from "./db";

const FEELINGS = new Set(["happy", "sad", "worried", "proud", "calm", "excited", "tired", "mad", "glad"]);

export function mountFamily(
  app: Express,
  db: AccountDb,
  live: (characterId: string) => { x: number; y: number; name: string } | null,
) {
  function parentId(req: Request): number | null {
    const header = req.header("authorization") ?? "";
    const token = header.replace(/^Bearer\s+/i, "");
    return token ? db.userForParentToken(token) : null;
  }
  function kidId(req: Request): number | null {
    const header = req.header("authorization") ?? "";
    const token = header.replace(/^Bearer\s+/i, "");
    return token ? db.userForToken(token) : null;
  }

  app.post("/api/parent/setup", (req, res) => {
    const username = String(req.body?.username ?? "").trim();
    const password = String(req.body?.password ?? "");
    const pin = String(req.body?.pin ?? "");
    if (!/^\d{4}$/.test(pin)) {
      res.status(400).json({ error: "Use a 4-digit PIN." });
      return;
    }
    const user = db.findUser(username);
    if (!user || !bcrypt.compareSync(password, user.passHash)) {
      res.status(401).json({ error: "That account did not match." });
      return;
    }
    db.setParentPin(user.id, bcrypt.hashSync(pin, 8));
    res.json({ token: db.createParentSession(user.id), username });
  });

  app.get("/api/safety", (req, res) => {
    const id = kidId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const settings = (db.getSettings(id) as { parent?: { chatBubbles?: boolean } } | null)?.parent;
    res.json({ chatBubbles: settings?.chatBubbles !== false });
  });

  app.post("/api/parent/login", (req, res) => {
    const username = String(req.body?.username ?? "").trim();
    const pin = String(req.body?.pin ?? "");
    const user = db.findUser(username);
    if (!user?.parentPin || !bcrypt.compareSync(pin, user.parentPin)) {
      res.status(401).json({ error: "That parent PIN does not match." });
      return;
    }
    if (pin === String(req.body?.password ?? "")) {
      res.status(401).json({ error: "Use the parent PIN, not the child's password." });
      return;
    }
    res.json({ token: db.createParentSession(user.id), username });
  });

  app.get("/api/parent/dashboard", (req, res) => {
    const id = parentId(req);
    if (!id) {
      res.status(401).json({ error: "Ask a grown-up to open this with the parent PIN." });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const characters = db.listCharacters(id);
    const wallet = db.wallet(id);
    const play = playMinutes(db.listPlay(id), today);
    const skills = summarizeSkills(db.listSkills(id).map((row) => ({
      skill: row.skill as SkillId,
      correct: Boolean(row.correct),
      firstTry: Boolean(row.first_try),
      day: row.day,
    })), today);
    const badges = characters.flatMap((character) => {
      const progress = (db.badgeProgress(id, character.id) as BadgeProgress | null) ?? emptyBadgeProgress();
      return progress.earned.map((badge) => ({ character: character.name, badge }));
    });
    const settings = (db.getSettings(id) as { parent?: Record<string, unknown> } | null)?.parent ?? {
      chatBubbles: true,
      multiplayer: true,
      houseVisits: true,
      emphasize: [],
    };
    res.json({
      play,
      children: characters.map((character) => ({
        id: character.id,
        name: character.name,
        role: (character as { role?: string }).role ?? "child",
        level: character.level ?? 1,
        xp: character.xp ?? 0,
        quests: (character.completedQuestIds as string[] | undefined)?.length ?? 0,
      })),
      coins: wallet.coins,
      badges,
      skills,
      feelings: db.listFeelings(id),
      familyQuests: db.listFamilyQuests(id),
      kin: db.listKin(id),
      settings,
      questIdeas: FAMILY_QUESTS,
      notes: FAMILY_NOTES,
    });
  });

  app.put("/api/parent/settings", (req, res) => {
    const id = parentId(req);
    if (!id) return res.status(401).json({ error: "Parent PIN required." });
    const current = (db.getSettings(id) as Record<string, unknown> | null) ?? {};
    const parent = {
      chatBubbles: req.body?.chatBubbles !== false,
      multiplayer: req.body?.multiplayer !== false,
      houseVisits: req.body?.houseVisits !== false,
      emphasize: Array.isArray(req.body?.emphasize) ? req.body.emphasize.map(String).slice(0, 4) : [],
    };
    db.saveSettings(id, { ...current, parent });
    res.json({ ok: true, parent });
  });

  app.post("/api/play/pulse", (req, res) => {
    const id = kidId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    db.addPlay(id, new Date().toISOString().slice(0, 10), 60);
    res.json({ ok: true });
  });

  app.post("/api/feelings", (req, res) => {
    const id = kidId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const feeling = String(req.body?.feeling ?? "");
    if (!FEELINGS.has(feeling)) return res.status(400).json({ error: "Pick a feeling from the list." });
    const tool = req.body?.tool ? String(req.body.tool).slice(0, 24) : null;
    db.addFeeling(id, new Date().toISOString().slice(0, 10), feeling, tool);
    res.json({ ok: true });
  });

  app.post("/api/family/link", (req, res) => {
    const id = parentId(req);
    if (!id) return res.status(401).json({ error: "Parent PIN required." });
    const kin = db.findUser(String(req.body?.username ?? ""));
    if (!kin || kin.id === id) return res.status(404).json({ error: "That family account was not found." });
    db.linkKin(id, kin.id);
    res.json({ ok: true });
  });

  app.post("/api/family/parent-character", (req, res) => {
    const id = parentId(req);
    if (!id) return res.status(401).json({ error: "Parent PIN required." });
    const character = {
      ...makeCharacter({
        name: "Gentle Owl",
        classId: "hearthwarden",
        realmId: "apprentice",
        appearance: { style: "scholar", robe: "#6b4a32", hair: "#4a3428", skin: "#f0c9a0", accent: "#e2b143" },
      }),
      role: "parent",
      seenIntro: true,
    };
    db.saveCharacter(id, character);
    res.json({ ok: true, character });
  });

  app.post("/api/family/quest", (req, res) => {
    const id = parentId(req);
    if (!id) return res.status(401).json({ error: "Parent PIN required." });
    const idea = FAMILY_QUESTS.find((quest) => quest.id === String(req.body?.questKey ?? ""));
    const reward = capFamilyReward(Number(req.body?.coins ?? idea?.coins), Number(req.body?.xp ?? idea?.xp));
    const note = familyNote(String(req.body?.message ?? "Proud of you!"));
    const childId = String(req.body?.childId ?? "");
    const child = db.listCharacters(id).find((entry) => entry.id === childId);
    if (!idea || !reward || !note || !child) return res.status(400).json({ error: "Choose a ready-made quest, a small reward, and your child." });
    const row = { id: crypto.randomUUID(), fromUser: id, childId, questKey: idea.id, coins: reward.coins, xp: reward.xp, message: note, status: "offered" };
    db.saveFamilyQuest(row);
    res.json({ ok: true, quest: row });
  });

  app.get("/api/family/mine", (req, res) => {
    const id = kidId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const characters = db.listCharacters(id);
    const kin = db.listKin(id);
    res.json({
      characters: characters.map((character) => ({ id: character.id, name: character.name, role: (character as { role?: string }).role ?? "child" })),
      quests: db.listCharacters(id).flatMap((character) => db.listIncomingQuests(character.id)),
      kin,
    });
  });

  app.post("/api/family/turnin", (req, res) => {
    const id = kidId(req);
    if (!id) return res.status(401).json({ error: "Log in again." });
    const quests = db.listFamilyQuests(id);
    const quest = quests.find((row) => row.id === String(req.body?.id ?? "") && row.status === "offered");
    const child = live(String(req.body?.childId ?? ""));
    const parent = live(String(req.body?.parentId ?? ""));
    if (!quest || !child || !parent) return res.status(400).json({ error: "Find your grown-up in the world first." });
    const near = Math.hypot(child.x - parent.x, child.y - parent.y) <= 80;
    if (!near) return res.status(400).json({ error: "Walk up to your grown-up to finish." });
    db.setFamilyQuestStatus(quest.id, "done");
    const coins = db.addCoins(id, quest.coins);
    res.json({ ok: true, coins, xp: quest.xp, message: quest.message });
  });

  app.post("/api/family/encourage", (req, res) => {
    const id = parentId(req);
    if (!id) return res.status(401).json({ error: "Parent PIN required." });
    const note = familyNote(String(req.body?.message ?? ""));
    if (!note) return res.status(400).json({ error: "Pick one of the set messages." });
    res.json({ ok: true, message: note });
  });
}

export function recordSkill(db: AccountDb, userId: number, questId: string, correct: boolean, firstTry: boolean) {
  const skill = skillForQuest(questId);
  if (!skill) return;
  db.addSkill(userId, skill, correct, firstTry, new Date().toISOString().slice(0, 10));
}
