import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import Database from "better-sqlite3";

export interface AccountDb {
  createUser(username: string, passHash: string, parentPinHash?: string | null, email?: string | null): number | null;
  findUser(username: string): { id: number; passHash: string; parentPin: string | null } | null;
  createSession(userId: number): string;
  createParentSession(userId: number): string;
  userForToken(token: string): number | null;
  userForParentToken(token: string): number | null;
  setParentPin(userId: number, pinHash: string): void;
  listCharacters(userId: number): Array<Record<string, unknown> & { id: string; realmId: string; name: string }>;
  saveCharacter(userId: number, character: { id: string; realmId: string; name: string }): void;
  deleteCharacter(userId: number, id: string): void;
  getSettings(userId: number): unknown;
  saveSettings(userId: number, settings: unknown): void;
  wallet(userId: number): { coins: number; owned: string[]; equipped: unknown; home: unknown[] };
  addCoins(userId: number, amount: number): number;
  setWallet(userId: number, patch: { owned?: string[]; equipped?: unknown; home?: unknown[]; coins?: number }): void;
  questRow(userId: number, characterId: string, questId: string): { correct: number; status: string };
  saveQuestRow(userId: number, characterId: string, questId: string, correct: number, status: string): void;
  seenAnswer(userId: number, characterId: string, questionId: string): boolean;
  markAnswer(userId: number, characterId: string, questionId: string): void;
  userIdForCharacter(characterId: string): number | null;
  badgeProgress(userId: number, characterId: string): unknown;
  saveBadgeProgress(userId: number, characterId: string, data: unknown): void;
  addPlay(userId: number, day: string, seconds: number): void;
  listPlay(userId: number): { day: string; seconds: number }[];
  addSkill(userId: number, skill: string, correct: boolean, firstTry: boolean, day: string): void;
  listSkills(userId: number): { skill: string; correct: number; first_try: number; day: string }[];
  addFeeling(userId: number, day: string, feeling: string, tool: string | null): void;
  listFeelings(userId: number): { day: string; feeling: string; tool: string | null }[];
  linkKin(userId: number, kinId: number): void;
  listKin(userId: number): number[];
  saveFamilyQuest(row: { id: string; fromUser: number; childId: string; questKey: string; coins: number; xp: number; message: string; status: string }): void;
  listFamilyQuests(userId: number): { id: string; from_user: number; child_id: string; quest_key: string; coins: number; xp: number; message: string; status: string }[];
  listIncomingQuests(childId: string): { id: string; from_user: number; child_id: string; quest_key: string; coins: number; xp: number; message: string; status: string }[];
  setFamilyQuestStatus(id: string, status: string): void;
}

export function openDb(file: string): AccountDb {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      pass_hash TEXT NOT NULL,
      parent_pin TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS parent_sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS play_time (
      user_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      seconds INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, day)
    );
    CREATE TABLE IF NOT EXISTS skill_log (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      skill TEXT NOT NULL,
      correct INTEGER NOT NULL,
      first_try INTEGER NOT NULL,
      day TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS feelings_log (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      day TEXT NOT NULL,
      feeling TEXT NOT NULL,
      tool TEXT
    );
    CREATE TABLE IF NOT EXISTS family_links (
      user_id INTEGER NOT NULL,
      kin_id INTEGER NOT NULL,
      PRIMARY KEY (user_id, kin_id)
    );
    CREATE TABLE IF NOT EXISTS family_quests (
      id TEXT PRIMARY KEY,
      from_user INTEGER NOT NULL,
      child_id TEXT NOT NULL,
      quest_key TEXT NOT NULL,
      coins INTEGER NOT NULL,
      xp INTEGER NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      realm TEXT NOT NULL,
      name TEXT NOT NULL,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      user_id INTEGER PRIMARY KEY,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS wallets (
      user_id INTEGER PRIMARY KEY,
      coins INTEGER NOT NULL DEFAULT 0,
      owned TEXT NOT NULL DEFAULT '[]',
      equipped TEXT NOT NULL DEFAULT '{}',
      home TEXT NOT NULL DEFAULT '[]'
    );
    CREATE TABLE IF NOT EXISTS quest_progress (
      user_id INTEGER NOT NULL,
      character_id TEXT NOT NULL,
      quest_id TEXT NOT NULL,
      correct INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      PRIMARY KEY (user_id, character_id, quest_id)
    );
    CREATE TABLE IF NOT EXISTS badge_progress (
      user_id INTEGER NOT NULL,
      character_id TEXT NOT NULL,
      data TEXT NOT NULL,
      PRIMARY KEY (user_id, character_id)
    );
    CREATE TABLE IF NOT EXISTS quest_answers (
      user_id INTEGER NOT NULL,
      character_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      PRIMARY KEY (user_id, character_id, question_id)
    );
  `);
  try { db.exec("ALTER TABLE users ADD COLUMN parent_pin TEXT"); } catch { /* column already exists */ }
  try { db.exec("ALTER TABLE users ADD COLUMN email TEXT"); } catch { /* column already exists */ }
  return {
    createUser(username, passHash, parentPinHash = null, email = null) {
      try {
        const info = db.prepare("INSERT INTO users (username, pass_hash, parent_pin, email) VALUES (?, ?, ?, ?)").run(username, passHash, parentPinHash, email);
        return Number(info.lastInsertRowid);
      } catch {
        return null;
      }
    },
    findUser(username) {
      const row = db.prepare("SELECT id, pass_hash, parent_pin FROM users WHERE username = ?").get(username) as
        | { id: number; pass_hash: string; parent_pin: string | null }
        | undefined;
      return row ? { id: row.id, passHash: row.pass_hash, parentPin: row.parent_pin } : null;
    },
    createSession(userId) {
      const token = crypto.randomBytes(24).toString("hex");
      db.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").run(token, userId);
      return token;
    },
    createParentSession(userId) {
      const token = crypto.randomBytes(24).toString("hex");
      db.prepare("INSERT INTO parent_sessions (token, user_id) VALUES (?, ?)").run(token, userId);
      return token;
    },
    userForToken(token) {
      const row = db.prepare("SELECT user_id FROM sessions WHERE token = ?").get(token) as { user_id: number } | undefined;
      return row?.user_id ?? null;
    },
    setParentPin(userId, pinHash) {
      db.prepare("UPDATE users SET parent_pin = ? WHERE id = ?").run(pinHash, userId);
    },
    userForParentToken(token) {
      const row = db.prepare("SELECT user_id FROM parent_sessions WHERE token = ?").get(token) as { user_id: number } | undefined;
      return row?.user_id ?? null;
    },
    listCharacters(userId) {
      const rows = db.prepare("SELECT data FROM characters WHERE user_id = ?").all(userId) as { data: string }[];
      return rows.map((row) => JSON.parse(row.data));
    },
    saveCharacter(userId, character) {
      db.prepare(
        `INSERT INTO characters (id, user_id, realm, name, data) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET data = excluded.data, name = excluded.name, realm = excluded.realm`,
      ).run(character.id, userId, character.realmId, character.name, JSON.stringify(character));
    },
    deleteCharacter(userId, id) {
      db.prepare("DELETE FROM characters WHERE user_id = ? AND id = ?").run(userId, id);
    },
    getSettings(userId) {
      const row = db.prepare("SELECT data FROM settings WHERE user_id = ?").get(userId) as { data: string } | undefined;
      return row ? JSON.parse(row.data) : null;
    },
    saveSettings(userId, settings) {
      db.prepare(
        `INSERT INTO settings (user_id, data) VALUES (?, ?)
         ON CONFLICT(user_id) DO UPDATE SET data = excluded.data`,
      ).run(userId, JSON.stringify(settings));
    },
    wallet(userId) {
      const row = db.prepare("SELECT coins, owned, equipped, home FROM wallets WHERE user_id = ?").get(userId) as
        | { coins: number; owned: string; equipped: string; home: string }
        | undefined;
      if (!row) return { coins: 0, owned: [], equipped: {}, home: [] };
      return { coins: row.coins, owned: JSON.parse(row.owned), equipped: JSON.parse(row.equipped), home: JSON.parse(row.home) };
    },
    addCoins(userId, amount) {
      const current = this.wallet(userId);
      const coins = Math.max(0, current.coins + amount);
      this.setWallet(userId, { coins });
      return coins;
    },
    setWallet(userId, patch) {
      const current = db.prepare("SELECT coins, owned, equipped, home FROM wallets WHERE user_id = ?").get(userId) as
        | { coins: number; owned: string; equipped: string; home: string }
        | undefined;
      const coins = patch.coins ?? current?.coins ?? 0;
      const owned = JSON.stringify(patch.owned ?? (current ? JSON.parse(current.owned) : []));
      const equipped = JSON.stringify(patch.equipped ?? (current ? JSON.parse(current.equipped) : {}));
      const home = JSON.stringify(patch.home ?? (current ? JSON.parse(current.home) : []));
      db.prepare(
        `INSERT INTO wallets (user_id, coins, owned, equipped, home) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET coins = excluded.coins, owned = excluded.owned, equipped = excluded.equipped, home = excluded.home`,
      ).run(userId, coins, owned, equipped, home);
    },
    questRow(userId, characterId, questId) {
      const row = db.prepare("SELECT correct, status FROM quest_progress WHERE user_id = ? AND character_id = ? AND quest_id = ?").get(userId, characterId, questId) as
        | { correct: number; status: string }
        | undefined;
      return row ?? { correct: 0, status: "active" };
    },
    saveQuestRow(userId, characterId, questId, correct, status) {
      db.prepare(
        `INSERT INTO quest_progress (user_id, character_id, quest_id, correct, status) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(user_id, character_id, quest_id) DO UPDATE SET correct = excluded.correct, status = excluded.status`,
      ).run(userId, characterId, questId, correct, status);
    },
    seenAnswer(userId, characterId, questionId) {
      const row = db.prepare("SELECT question_id FROM quest_answers WHERE user_id = ? AND character_id = ? AND question_id = ?").get(userId, characterId, questionId);
      return Boolean(row);
    },
    markAnswer(userId, characterId, questionId) {
      db.prepare("INSERT OR IGNORE INTO quest_answers (user_id, character_id, question_id) VALUES (?, ?, ?)").run(userId, characterId, questionId);
    },
    userIdForCharacter(characterId) {
      const row = db.prepare("SELECT user_id FROM characters WHERE id = ?").get(characterId) as { user_id: number } | undefined;
      return row?.user_id ?? null;
    },
    badgeProgress(userId, characterId) {
      const row = db.prepare("SELECT data FROM badge_progress WHERE user_id = ? AND character_id = ?").get(userId, characterId) as { data: string } | undefined;
      return row ? JSON.parse(row.data) : null;
    },
    saveBadgeProgress(userId, characterId, data) {
      db.prepare(
        `INSERT INTO badge_progress (user_id, character_id, data) VALUES (?, ?, ?)
         ON CONFLICT(user_id, character_id) DO UPDATE SET data = excluded.data`,
      ).run(userId, characterId, JSON.stringify(data));
    },
    addPlay(userId, day, seconds) {
      db.prepare(
        `INSERT INTO play_time (user_id, day, seconds) VALUES (?, ?, ?)
         ON CONFLICT(user_id, day) DO UPDATE SET seconds = seconds + excluded.seconds`,
      ).run(userId, day, seconds);
    },
    listPlay(userId) {
      return db.prepare("SELECT day, seconds FROM play_time WHERE user_id = ?").all(userId) as { day: string; seconds: number }[];
    },
    addSkill(userId, skill, correct, firstTry, day) {
      db.prepare("INSERT INTO skill_log (user_id, skill, correct, first_try, day) VALUES (?, ?, ?, ?, ?)").run(userId, skill, correct ? 1 : 0, firstTry ? 1 : 0, day);
    },
    listSkills(userId) {
      return db.prepare("SELECT skill, correct, first_try, day FROM skill_log WHERE user_id = ?").all(userId) as { skill: string; correct: number; first_try: number; day: string }[];
    },
    addFeeling(userId, day, feeling, tool) {
      db.prepare("INSERT INTO feelings_log (user_id, day, feeling, tool) VALUES (?, ?, ?, ?)").run(userId, day, feeling, tool);
    },
    listFeelings(userId) {
      return db.prepare("SELECT day, feeling, tool FROM feelings_log WHERE user_id = ? ORDER BY id DESC LIMIT 60").all(userId) as { day: string; feeling: string; tool: string | null }[];
    },
    linkKin(userId, kinId) {
      db.prepare("INSERT OR IGNORE INTO family_links (user_id, kin_id) VALUES (?, ?)").run(userId, kinId);
      db.prepare("INSERT OR IGNORE INTO family_links (user_id, kin_id) VALUES (?, ?)").run(kinId, userId);
    },
    listKin(userId) {
      return (db.prepare("SELECT kin_id FROM family_links WHERE user_id = ?").all(userId) as { kin_id: number }[]).map((row) => row.kin_id);
    },
    saveFamilyQuest(row) {
      db.prepare("INSERT INTO family_quests (id, from_user, child_id, quest_key, coins, xp, message, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(row.id, row.fromUser, row.childId, row.questKey, row.coins, row.xp, row.message, row.status);
    },
    listFamilyQuests(userId) {
      return db.prepare("SELECT id, from_user, child_id, quest_key, coins, xp, message, status FROM family_quests WHERE from_user = ?").all(userId) as { id: string; from_user: number; child_id: string; quest_key: string; coins: number; xp: number; message: string; status: string }[];
    },
    listIncomingQuests(childId) {
      return db.prepare("SELECT id, from_user, child_id, quest_key, coins, xp, message, status FROM family_quests WHERE child_id = ?").all(childId) as { id: string; from_user: number; child_id: string; quest_key: string; coins: number; xp: number; message: string; status: string }[];
    },
    setFamilyQuestStatus(id, status) {
      db.prepare("UPDATE family_quests SET status = ? WHERE id = ?").run(status, id);
    },
  };
}
