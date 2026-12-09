import http from "node:http";
import path from "node:path";
import express from "express";
import bcrypt from "bcryptjs";
import { WebSocketServer, type WebSocket } from "ws";
import { questionsFor } from "../src/data/quests/access";
import { QUEST_BY_ID } from "../src/data/quests";
import { blockedPixel, SPAWN } from "../src/world/map";
import "../src/world/terrain";
import { allowMessage } from "../src/sim/chat";
import { EMOTE_BY_ID, allowEmote, canonicalPhrase, emoteFromChat } from "../src/sim/emotes";
import { hazardHits, hazardsAt } from "../src/sim/hazards";
import { integrate, type InputState } from "../src/sim/move";
import { step3, type MoveCmd, type Pose3 } from "../src/sim/move3d";
import { rideSpeed } from "../src/sim/rides";
import { bossDefeated, encourage, helpUp, missBoss, strikeBoss, type PartyFight } from "../src/sim/party";
import { REALMS, type Character, type TierId } from "../src/types";
import { openDb } from "./db";
import { mountEconomy } from "./economy";
import { mountFamily } from "./family";
import { GAME_NAME } from "../src/brand";

const PORT = Number(process.env.PORT ?? 8787);
const db = openDb(process.env.DB_PATH ?? path.join(process.cwd(), "scholars.sqlite"));

interface NetPlayer {
  id: string;
  name: string;
  classId: string;
  realm: TierId;
  x: number;
  y: number;
  calm: number;
  appearance: { robe: string; hair: string; skin: string; accent: string };
  input: InputState;
  cmd: MoveCmd;
  ride: string | null;
  pose: Pose3;
  ackSeq: number;
  chatStamps: number[];
  emoteStamps: number[];
  emote?: string;
  emoteUntil?: number;
  chatOn: boolean;
  blocked: Set<string>;
  partyId?: string;
  ws: WebSocket;
  homeOwner?: string | null;
  arena?: { x: number; y: number; hp: number; hits: number[] };
}

interface Party {
  id: string;
  realm: TierId;
  memberIds: string[];
  fight?: PartyFight & { questId: string; seed: number; started: number; questions: Record<string, number> };
}

const players = new Map<string, NetPlayer>();
const parties = new Map<string, Party>();

function realmCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const realm of REALMS) counts[realm.id] = 0;
  for (const player of players.values()) counts[player.realm] = (counts[player.realm] ?? 0) + 1;
  return counts;
}

function send(ws: WebSocket, payload: unknown) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(payload));
}

function broadcast(realm: TierId, payload: unknown, except?: string) {
  for (const player of players.values()) {
    if (player.realm === realm && player.id !== except) send(player.ws, payload);
  }
}

function snapshot(realm: TierId) {
  const list = [...players.values()]
    .filter((player) => player.realm === realm)
    .map((player) => ({
      id: player.id,
      name: player.name,
      classId: player.classId,
      x: player.x,
      y: player.y,
      h: player.pose?.h ?? 0,
      yaw: player.pose?.yaw ?? 0,
      calm: player.calm,
      inArena: Boolean(player.arena),
      appearance: player.appearance,
      emote: player.emoteUntil && player.emoteUntil > Date.now() ? player.emote ?? null : null,
    }));
  broadcast(realm, { t: "snap", now: Date.now(), players: list });
}

function emptyInput(): InputState {
  return { up: false, down: false, left: false, right: false };
}

const app = express();
app.use(express.json({ limit: "1mb" }));
mountEconomy(app, db, (characterId) => {
  const player = players.get(characterId);
  if (!player || player.homeOwner) return null;
  return { x: player.x, y: player.y };
});
mountFamily(app, db, (characterId) => {
  const player = players.get(characterId);
  return player ? { x: player.x, y: player.y, name: player.name } : null;
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/realms", (_req, res) => {
  const counts = realmCounts();
  res.json(REALMS.map((realm) => ({ ...realm, online: counts[realm.id] ?? 0 })));
});

app.post("/api/register", (req, res) => {
  const username = String(req.body?.username ?? "").trim();
  const password = String(req.body?.password ?? "");
  const email = String(req.body?.email ?? "").trim();
  if (!/^[A-Za-z][A-Za-z0-9_]{2,15}$/.test(username)) {
    res.status(400).json({ error: "Use 3 to 16 letters or numbers." });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Use at least 6 letters." });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: "Add a grown-up's email. We only use it to save the game." });
    return;
  }
  const created = db.createUser(username, bcrypt.hashSync(password, 10), null, email);
  if (!created) {
    res.status(409).json({ error: "That name is already taken." });
    return;
  }
  const token = db.createSession(created);
  res.json({ token, username });
});

app.post("/api/login", (req, res) => {
  const username = String(req.body?.username ?? "").trim();
  const password = String(req.body?.password ?? "");
  const user = db.findUser(username);
  if (!user || !bcrypt.compareSync(password, user.passHash)) {
    res.status(401).json({ error: "Those details do not match." });
    return;
  }
  res.json({ token: db.createSession(user.id), username });
});

function userId(req: express.Request): number | null {
  const header = req.header("authorization") ?? "";
  const token = header.replace(/^Bearer\s+/i, "");
  return token ? db.userForToken(token) : null;
}

app.get("/api/characters", (req, res) => {
  const id = userId(req);
  if (!id) {
    res.status(401).json({ error: "Log in again." });
    return;
  }
  res.json({ characters: db.listCharacters(id) });
});

app.post("/api/characters", (req, res) => {
  const id = userId(req);
  if (!id) {
    res.status(401).json({ error: "Log in again." });
    return;
  }
  const character = req.body?.character;
  if (!character?.id || !character?.realmId || !character?.name) {
    res.status(400).json({ error: "Character is incomplete." });
    return;
  }
  db.saveCharacter(id, character);
  res.json({ ok: true });
});

app.put("/api/characters/:id", (req, res) => {
  const id = userId(req);
  if (!id) {
    res.status(401).json({ error: "Log in again." });
    return;
  }
  const character = req.body?.character;
  if (!character || character.id !== req.params.id) {
    res.status(400).json({ error: "Character mismatch." });
    return;
  }
  db.saveCharacter(id, character);
  res.json({ ok: true });
});

app.get("/api/settings", (req, res) => {
  const id = userId(req);
  if (!id) {
    res.status(401).json({ error: "Log in again." });
    return;
  }
  res.json({ settings: db.getSettings(id) });
});

app.put("/api/settings", (req, res) => {
  const id = userId(req);
  if (!id) {
    res.status(401).json({ error: "Log in again." });
    return;
  }
  db.saveSettings(id, req.body?.settings ?? {});
  res.json({ ok: true });
});

app.delete("/api/characters/:id", (req, res) => {
  const id = userId(req);
  if (!id) {
    res.status(401).json({ error: "Log in again." });
    return;
  }
  db.deleteCharacter(id, req.params.id);
  res.json({ ok: true });
});

if (process.env.NODE_ENV === "production") {
  const dist = path.join(process.cwd(), "dist");
  app.use(express.static(dist));
  app.get(/^(?!\/api|\/ws).*/, (_req, res) => {
    res.sendFile(path.join(dist, "index.html"));
  });
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

wss.on("connection", (ws, req) => {
  const url = new URL(req.url ?? "", "http://localhost");
  const token = url.searchParams.get("token") ?? "";
  const characterId = url.searchParams.get("character") ?? "";
  const user = db.userForToken(token);
  const character = user ? (db.listCharacters(user) as unknown as Character[]).find((entry) => entry.id === characterId) : null;
  if (!user || !character) {
    send(ws, { t: "note", text: "Log in before joining a realm." });
    ws.close();
    return;
  }
  const realm = character.realmId as TierId;
  const player: NetPlayer = {
    id: character.id,
    name: character.name,
    classId: character.classId,
    realm,
    x: Number(character.x) || SPAWN.x,
    y: Number(character.y) || SPAWN.y,
    calm: Number(character.calm ?? 72),
    appearance: {
      robe: character.appearance?.robe ?? "#1e3a5f",
      hair: character.appearance?.hair ?? "#a15c2e",
      skin: character.appearance?.skin ?? "#f0c9a0",
      accent: character.appearance?.accent ?? "#e3c27a",
    },
    input: emptyInput(),
    cmd: { forward: 0, strafe: 0, jump: false, sprint: false, dodge: false, yaw: 0 },
    ride: null,
    pose: { x: Number(character.x) || SPAWN.x, z: Number(character.y) || SPAWN.y, h: 0, vy: 0, yaw: 0, iframe: 0, dodgeCd: 0, dodgeT: 0 },
    ackSeq: 0,
    chatStamps: [],
    emoteStamps: [],
    chatOn: ((db.getSettings(user) as { parent?: { chatBubbles?: boolean } } | null)?.parent?.chatBubbles) !== false,
    blocked: new Set<string>(),
    ws,
  };
  players.set(player.id, player);
  send(ws, { t: "welcome", id: player.id, realm, online: realmCounts()[realm] ?? 1 });
  snapshot(realm);

  ws.on("message", (raw) => {
    let msg: { t?: string; [key: string]: unknown };
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (msg.t === "input") {
      player.input = {
        up: Boolean(msg.forward ?? msg.up),
        down: false,
        left: Boolean(msg.left),
        right: Boolean(msg.right),
      };
      const forward = Number(msg.forward ?? (msg.up ? 1 : 0));
      const strafe = Number(msg.strafe ?? 0);
      const yaw = Number(msg.yaw);
      player.cmd = {
        forward: Number.isFinite(forward) ? Math.max(-1, Math.min(1, forward)) : 0,
        strafe: Number.isFinite(strafe) ? Math.max(-1, Math.min(1, strafe)) : 0,
        jump: Boolean(msg.jump),
        sprint: Boolean(msg.sprint),
        dodge: Boolean(msg.dodge),
        yaw: Number.isFinite(yaw) ? yaw : player.pose.yaw,
      };
      player.ackSeq = Number(msg.seq ?? player.ackSeq) || player.ackSeq;
      const ride = String(msg.ride ?? "");
      player.ride = ride === "turtle" || ride === "llama" || ride === "cloud" || ride === "dragon" || ride === "kart" ? ride : null;
    } else if (msg.t === "emote" || (msg.t === "chat" && emoteFromChat(String(msg.text ?? "")))) {
      const now = Date.now();
      const id = msg.t === "emote" ? emoteFromChat(String(msg.id ?? "")) : emoteFromChat(String(msg.text ?? ""));
      if (!id || !EMOTE_BY_ID[id]) {
        send(ws, { t: "note", text: "Pick a dance from the wheel." });
        return;
      }
      if (!allowEmote(player.emoteStamps, now)) {
        send(ws, { t: "note", text: "Easy — give the dance a breath." });
        return;
      }
      const def = EMOTE_BY_ID[id];
      player.emoteStamps = [...player.emoteStamps, now].filter((stamp) => now - stamp < 10000);
      player.emote = id;
      player.emoteUntil = now + (def.loop ? 8000 : def.ms);
      broadcast(realm, { t: "emote", id, from: player.id, name: player.name, bubble: def.bubble });
    } else if (msg.t === "chat") {
      const now = Date.now();
      if (!allowMessage(player.chatStamps, now)) {
        send(ws, { t: "note", text: "Easy — give the chat a breath." });
        return;
      }
      if (!player.chatOn) {
        send(ws, { t: "note", text: "Chat is resting. A grown-up turned phrases off." });
        return;
      }
      const text = canonicalPhrase(String(msg.text ?? ""));
      if (!text) {
        send(ws, { t: "note", text: "Pick a phrase from the menu." });
        return;
      }
      player.chatStamps = [...player.chatStamps, now].slice(-8);
      for (const other of players.values()) {
        if (other.realm !== realm || other.blocked.has(player.id)) continue;
        send(other.ws, { t: "chat", from: player.name, fromId: player.id, text });
      }
    } else if (msg.t === "gift") {
      const other = players.get(String(msg.id ?? ""));
      if (!other || other.realm !== realm || other.id === player.id) return;
      send(other.ws, { t: "note", text: `${player.name} gave you a gift!` });
      send(ws, { t: "note", text: "You gave a gift!" });
    } else if (msg.t === "block") {
      const id = String(msg.id ?? "");
      if (!id || id === player.id) return;
      player.blocked.add(id);
      send(ws, { t: "note", text: "You will not see that friend's words." });
    } else if (msg.t === "report") {
      const id = String(msg.id ?? "");
      if (!id || id === player.id) return;
      send(ws, { t: "note", text: "Thank you. A grown-up will look." });
    } else if (msg.t === "invite") {
      const other = players.get(String(msg.id ?? ""));
      if (!other || other.realm !== realm) return;
      send(other.ws, { t: "invite", fromId: player.id, from: player.name });
    } else if (msg.t === "accept") {
      const leader = players.get(String(msg.id ?? ""));
      if (!leader || leader.realm !== realm) return;
      const party: Party = {
        id: `party-${leader.id}`,
        realm,
        memberIds: [...new Set([leader.id, player.id])],
      };
      parties.set(party.id, party);
      leader.partyId = party.id;
      player.partyId = party.id;
      for (const id of party.memberIds) {
        const member = players.get(id);
        if (member) send(member.ws, { t: "party", ids: party.memberIds });
      }
    } else if (msg.t === "encourage" && player.partyId) {
      const party = parties.get(player.partyId);
      if (!party?.fight) {
        for (const id of party?.memberIds ?? []) {
          const member = players.get(id);
          if (member && member.id !== player.id) member.calm = Math.min(100, member.calm + 8);
        }
        broadcast(realm, { t: "note", text: `${player.name} encourages the party.` });
        return;
      }
      party.fight = { ...encourage(party.fight, player.id, 8), questId: party.fight.questId, seed: party.fight.seed, started: party.fight.started, questions: party.fight.questions };
      broadcast(realm, { t: "note", text: `${player.name} steadies the party.` });
    } else if (msg.t === "help" && player.partyId) {
      const party = parties.get(player.partyId);
      const target = players.get(String(msg.id ?? ""));
      if (!party?.fight || !target) return;
      party.fight = { ...helpUp(party.fight, target.id), questId: party.fight.questId, seed: party.fight.seed, started: party.fight.started, questions: party.fight.questions };
      target.calm = Math.max(target.calm, 48);
      if (target.arena) target.arena.hp = Math.max(target.arena.hp, 40);
      send(target.ws, { t: "note", text: `${player.name} helps you up.` });
    } else if (msg.t === "bossStart") {
      const quest = QUEST_BY_ID[String(msg.questId ?? "")];
      if (!quest?.elite) return;
      const party = player.partyId ? parties.get(player.partyId) : undefined;
      const memberIds = party?.memberIds ?? [player.id];
      const questions = questionsFor(quest, realm);
      const fight: PartyFight = {
        bossHp: 26 * Math.max(1, questions.length - 1),
        bossMax: 26 * Math.max(1, questions.length - 1),
        fighters: {},
        vulnerableUntil: {},
      };
      const index: Record<string, number> = {};
      for (const id of memberIds) {
        const member = players.get(id);
        if (!member) continue;
        fight.fighters[id] = { hp: 100, calm: member.calm, downed: false };
        index[id] = 0;
        member.arena = { x: 120 + Object.keys(index).length * 40, y: 220, hp: 100, hits: [] };
      }
      const record = { ...fight, questId: quest.id, seed: Date.now() % 10000, started: Date.now(), questions: index };
      if (party) party.fight = record;
      else parties.set(`solo-${player.id}`, { id: `solo-${player.id}`, realm, memberIds, fight: record });
      if (!player.partyId) player.partyId = `solo-${player.id}`;
      for (const id of memberIds) {
        const member = players.get(id);
        const q = questions[0];
        if (member && q && q.type === "mc") {
          send(member.ws, { t: "boss", questId: quest.id, bossHp: fight.bossHp, bossMax: fight.bossMax, prompt: q.prompt, choices: q.choices, index: 0, total: questions.length });
        }
      }
    } else if (msg.t === "bossAnswer") {
      const party = player.partyId ? parties.get(player.partyId) : undefined;
      const fight = party?.fight;
      const quest = fight ? QUEST_BY_ID[fight.questId] : undefined;
      if (!fight || !quest) return;
      const questions = questionsFor(quest, realm);
      const index = fight.questions[player.id] ?? 0;
      const question = questions[index];
      if (!question || question.type !== "mc") return;
      const correct = Number(msg.choice) === question.answer;
      const graded = correct ? strikeBoss(fight, player.id, 26, Date.now()) : missBoss(fight, player.id, 18);
      const next = { ...graded, questId: fight.questId, seed: fight.seed, started: fight.started, questions: { ...fight.questions } };
      if (correct) next.questions[player.id] = Math.min(questions.length - 1, index + 1);
      party!.fight = next;
      if (player.arena) player.arena.hp = next.fighters[player.id]?.hp ?? player.arena.hp;
      const upcoming = questions[next.questions[player.id] ?? 0];
      send(ws, {
        t: "graded",
        correct,
        explanation: question.explanation,
        bossHp: next.bossHp,
        defeated: bossDefeated(next),
        prompt: upcoming && upcoming.type === "mc" ? upcoming.prompt : question.prompt,
        choices: upcoming && upcoming.type === "mc" ? upcoming.choices : [],
      });
      broadcast(realm, { t: "bossHp", bossHp: next.bossHp, bossMax: next.bossMax, questId: quest.id });
    }
  });

  ws.on("close", () => {
    if (players.get(player.id)?.ws === ws) players.delete(player.id);
    snapshot(realm);
  });
});

setInterval(() => {
  const dt = 0.05;
  for (const player of players.values()) {
    if (player.arena) {
      const moved = integrate(player.arena, player.input, dt, (x, y) => x < 20 || y < 20 || x > 420 || y > 300);
      player.arena.x = moved.x;
      player.arena.y = moved.y;
      const party = player.partyId ? parties.get(player.partyId) : undefined;
      if (party?.fight) {
        const hazards = hazardsAt(Date.now() - party.fight.started, party.fight.seed);
        const hits = hazardHits(player.arena.x, player.arena.y, 10, hazards, player.arena.hits);
        if (hits.length && player.pose.iframe <= 0) {
          player.arena.hits.push(...hits);
          player.arena.hp = Math.max(0, player.arena.hp - 8 * hits.length);
          player.calm = Math.max(0, player.calm - 4);
          send(player.ws, { t: "gust", hp: player.arena.hp, calm: player.calm });
        }
        send(player.ws, { t: "hazards", hazards, ax: player.arena.x, ay: player.arena.y });
      }
    } else {
      player.pose.x = player.x;
      player.pose.z = player.y;
      player.pose = step3(player.pose, player.cmd, dt, (x, z) => blockedPixel(x, z), rideSpeed(player.ride));
      player.cmd.dodge = false;
      player.x = player.pose.x;
      player.y = player.pose.z;
      send(player.ws, { t: "ack", seq: player.ackSeq, x: player.x, y: player.y, h: player.pose.h, yaw: player.pose.yaw });
    }
  }
  for (const realm of REALMS) snapshot(realm.id);
}, 50);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`${GAME_NAME} server on ${PORT}`);
});

