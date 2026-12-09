import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";
import { allowMessage, filterChat } from "../src/sim/chat";
import { actorMark, nearestMarked } from "../src/sim/turnin";
import { allowEmote, canonicalPhrase, emoteFromChat } from "../src/sim/emotes";
import { hazardHits, hazardsAt } from "../src/sim/hazards";
import { integrate } from "../src/sim/move";
import { replay3, step3, type Pose3 } from "../src/sim/move3d";
import { bossDefeated, encourage, helpUp, missBoss, strikeBoss, type PartyFight } from "../src/sim/party";
import { openDb } from "./db";
import { applyBadgeEvent, BADGES, chooseFavorite, emptyBadgeProgress, isBadgeEvent } from "../src/sim/badges";
import { itemsMissingUse, knownItemIds, COSMETIC_EXCEPTIONS, shareFood, npcGift } from "../src/data/itemUses";
import { heartsAfterWrongAnswer, loseHeart, noteFailure, persistenceBadge, SLEEPY_LINE } from "../src/sim/hearts";
import { GATHER_QUESTS } from "../src/data/gathers";
import { afterPickup, partyBasket, tryGather, turnInGather } from "../src/sim/gather";
import { PLACES } from "../src/world/places";
import { GAME_NAME } from "../src/brand";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const blocked = (x: number, y: number) => x < 0 || y < 0 || x > 200 || y > 200;
const moved = integrate({ x: 20, y: 20 }, { up: false, down: false, left: false, right: true }, 0.1, blocked);
assert(moved.x > 20 && moved.x < 40, "movement walks right within speed");
const stuck = integrate({ x: 4, y: 20 }, { up: false, down: false, left: true, right: false }, 0.2, blocked);
assert(stuck.x === 4, "movement cannot pass a wall");

const fight: PartyFight = {
  bossHp: 50,
  bossMax: 50,
  fighters: {
    a: { hp: 100, calm: 40, downed: false },
    b: { hp: 30, calm: 10, downed: true },
  },
  vulnerableUntil: {},
};
const first = strikeBoss(fight, "a", 20, 0);
const second = strikeBoss(first, "b", 20, 0);
assert(second.bossHp === 10, "party damage stacks");
const missed = missBoss(second, "a", 15);
assert(missed.bossHp === 10 && missed.fighters.a.hp === 85, "a miss hurts only that scholar");
const helped = helpUp(missed, "b");
assert(!helped.fighters.b.downed && helped.fighters.b.calm >= 48, "help up restores a friend");
const cheered = encourage(helped, "a", 10);
assert(cheered.fighters.b.calm > helped.fighters.b.calm, "encouragement raises an ally");
assert(bossDefeated(strikeBoss(cheered, "a", 100, 0)), "the storm can be soothed");

assert(filterChat("you are stupid").includes("···"), "profanity is masked");
assert(!allowMessage([0, 10, 20, 30], 40, 4, 8000), "chat rate limit holds");
assert(allowMessage([0], 9000, 4, 8000), "old chat stamps expire");
assert(emoteFromChat("/Dance") === "dance", "chat /dance starts the dance emote");
assert(emoteFromChat("Wave") === "wave", "a wave word starts the wave");
assert(emoteFromChat("hello there") === null, "ordinary chat is not an emote");
assert(!allowEmote([0, 1000, 2000, 3000, 4000], 4500), "five emotes in ten seconds wait");
assert(allowEmote([0], 1000), "an emote can follow after a short breath");
assert(canonicalPhrase("  hello! ") === "Hello!", "a menu phrase is kept word for word");
assert(canonicalPhrase("meet me at the park") === null, "raw chat text is rejected");
assert(actorMark({ ready: true, offer: true }) === "?", "a finished lesson shows a question mark");
assert(actorMark({ ready: false, offer: true }) === "!", "a new lesson shows an exclamation");
assert(nearestMarked(0, 0, [{ id: "a", x: 5, y: 0, kind: "!" }, { id: "b", x: 9, y: 0, kind: "?" }])?.id === "b", "the trail prefers a turn-in");

const hazards = hazardsAt(1000, 3);
assert(hazards.length > 0 && hazards.some((hazard) => hazard.phase === "hit" || hazard.phase === "warn"), "boss telegraphs hazards");
const hits = hazardHits(hazards[0].x, hazards[0].y, 8, hazards.map((hazard) => ({ ...hazard, phase: "hit" as const })), []);
assert(hits.includes(hazards[0].id), "standing in a live ring counts as a hit");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "realm-"));
const db = openDb(path.join(dir, "test.sqlite"));
const hash = bcrypt.hashSync("secret-pass", 8);
assert(hash !== "secret-pass", "password is hashed");
const id = db.createUser("Mira", hash);
assert(id, "user can register");
assert(db.createUser("Mira", hash) === null, "duplicate names are refused");
assert(db.findUser("Mira") && bcrypt.compareSync("secret-pass", db.findUser("Mira")!.passHash), "login hash matches");
assert(!bcrypt.compareSync("nope", hash), "wrong password fails");
const token = db.createSession(id!);
assert(db.userForToken(token) === id, "session token maps to the account");
db.saveCharacter(id!, { id: "hero", realmId: "adept", name: "Mira" });
assert(db.listCharacters(id!).length === 1, "character saves on the server");
db.deleteCharacter(id!, "hero");
assert(db.listCharacters(id!).length === 0, "character can be retired");

const open: Pose3 = { x: 10, z: 10, h: 0, vy: 0, yaw: 0, iframe: 0, dodgeCd: 0, dodgeT: 0 };
const walked = step3(open, { forward: 1, strafe: 0, jump: false, sprint: false, dodge: false, yaw: 0 }, 0.1, () => false);
assert(walked.z > open.z, "forward follows facing");
const blockedPose = step3(open, { forward: 1, strafe: 0, jump: false, sprint: false, dodge: false, yaw: 0 }, 0.1, (x) => x > 10);
assert(blockedPose.x === 10, "3D step respects collision");
const jumped = step3(open, { forward: 0, strafe: 0, jump: true, sprint: false, dodge: false, yaw: 0 }, 0.05, () => false);
assert(jumped.h > 0, "jump leaves the ground");
const rolled = step3(open, { forward: 1, strafe: 0, jump: false, sprint: false, dodge: true, yaw: 0 }, 0.05, () => false);
assert(rolled.iframe > 0 && rolled.dodgeCd > 0, "dodge grants i-frames and a cooldown");
const again = step3(rolled, { forward: 1, strafe: 0, jump: false, sprint: false, dodge: true, yaw: 0 }, 0.05, () => false);
assert(again.dodgeCd <= rolled.dodgeCd, "dodge does not reset cooldown while cooling down");
const replayed = replay3(open, [
  { dt: 0.05, cmd: { forward: 1, strafe: 0, jump: false, sprint: true, dodge: false, yaw: 0 } },
  { dt: 0.05, cmd: { forward: 1, strafe: 0, jump: false, sprint: true, dodge: false, yaw: 0 } },
], () => false);
assert(replayed.z > walked.z * 0.4, "replay reproduces later movement");

assert(BADGES.length >= 30 && BADGES.length <= 60, "about 30 badges to start, plus heart qualities");
const counted = applyBadgeEvent(emptyBadgeProgress(), { type: "answer", topic: "count", firstTry: true, correct: true });
assert(counted.earned.includes("counting-champ"), "counting badge is earned by a counting answer");
let streak = emptyBadgeProgress();
for (let i = 0; i < 5; i += 1) streak = applyBadgeEvent(streak, { type: "answer", firstTry: true, correct: true }).progress;
assert(streak.earned.includes("first-try-streak"), "five first tries earn the streak");
const reset = applyBadgeEvent(streak, { type: "answer", firstTry: true, correct: false }).progress;
assert(reset.streak === 0, "a miss resets the first-try streak");
const oneDay = applyBadgeEvent(emptyBadgeProgress(), { type: "day", day: "2026-01-01" }).progress;
const sameDay = applyBadgeEvent(oneDay, { type: "day", day: "2026-01-01" }).progress;
assert(!sameDay.earned.includes("came-back"), "the same day does not count twice");
let days = sameDay;
for (const day of ["2026-01-02", "2026-01-04"]) days = applyBadgeEvent(days, { type: "day", day }).progress;
assert(days.earned.includes("came-back"), "three different days earn Came Back");
assert(!isBadgeEvent({ type: "answer", grant: "piggy-bank" }), "a client cannot grant a badge by name");
assert(!isBadgeEvent({ type: "phrase", text: "meet me at http://secret" }), "raw chat text is not a badge event");
const pinned = chooseFavorite(counted.progress, "counting-champ");
assert(pinned.favorite === "counting-champ", "an earned badge can be the favorite");
assert(chooseFavorite(emptyBadgeProgress(), "counting-champ").favorite === undefined, "an unearned badge cannot be pinned");

assert(itemsMissingUse(knownItemIds()).length === 0, "every item has a use");
assert(itemsMissingUse(["vendor-trash"]).join() === "vendor-trash", "junk items fail the use check");
assert(COSMETIC_EXCEPTIONS.length <= 3, "cosmetic exceptions stay few");
assert(shareFood("berry-tart", ["pal"])?.who.includes("pal"), "food can be shared");
assert(npcGift("lumen", "wild-flower")?.xp === 8, "a loved gift gives a little xp");
assert(heartsAfterWrongAnswer(4) === 4, "a wrong answer does not remove a heart");
const doze = loseHeart(1, false);
assert(doze.sleepy && doze.hearts === 0, "the last heart makes you sleepy");
const kept = noteFailure({ coins: 12, xp: 40, level: 2, items: ["seeds"], hearts: 0, tries: 1 });
assert(kept.coins === 12 && kept.xp === 40 && kept.level === 2 && kept.items.length === 1, "failing keeps coins, xp, level, and items");
assert(persistenceBadge(1, true), "a win after a retry earns Never Give Up");
assert(SLEEPY_LINE.includes("try again"), "the sleepy line is encouraging");

for (const place of PLACES.filter((entry) => entry.kind === "village")) {
  const count = GATHER_QUESTS.filter((quest) => quest.placeId === place.id).length;
  assert(count >= 2 && count <= 3, `${place.name} has 2 or 3 gather quests`);
}
assert(PLACES.filter((entry) => entry.kind !== "village").every((place) => GATHER_QUESTS.some((quest) => quest.placeId === place.id)), "towns and cities have gather quests");
const apples = GATHER_QUESTS.find((quest) => quest.id === "red-apples");
assert(apples, "apple quest exists");
const green = { id: "g", questId: "red-apples", x: 0, y: 0, source: "tree", itemId: "green-apple", color: "green" as const };
assert(!tryGather(green, apples!, 10, 0).ok, "green apples do not count");
const red = { ...green, itemId: "red-apple", color: "red" as const };
assert(tryGather(red, apples!, 10, 0).ok, "red apples count");
assert(!tryGather(red, apples!, 10, 20_000).ok, "a node waits to respawn");
const mid = afterPickup(2, apples!);
assert(mid.have === 3 && mid.halfway?.includes("2"), "halfway asks how many more");
assert(turnInGather(4, apples!, true).coins === 0, "coins wait until the basket is full");
assert(turnInGather(5, apples!, true).coins === apples!.coins, "coins are paid at the turn-in");
assert(turnInGather(5, apples!, false).ok === false, "turn-in must be in person");
assert(partyBasket([4, 6]) === 10, "a party fills one basket together");
assert(GAME_NAME === "Bumblebop", "the user-facing name is Bumblebop");
const readme = fs.readFileSync(new URL("../README.md", import.meta.url), "utf8");
const page = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert(readme.includes(GAME_NAME), "the README uses the game name");
assert(page.includes("%GAME_NAME%"), "the page title comes from the brand constant");
assert(!page.includes("Scholar's Realm"), "the page title is not the old name");

console.log("server tests passed");
