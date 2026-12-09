# Bumblebop

Bumblebop is an original, browser-based learning RPG. You make a scholar, walk a map of subject regions, and finish short lessons that end in quizzes. Experience, gold, relics, and titles come from correct answers. Talent trees — one for each field of study — change how quizzes and boss fights work.

The questions, names, and art are original. Nothing here is taken from another learning site or from a commercial game's assets.

## Run it

`npm run dev` starts the web client and the game server together.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). The client proxies `/api` and `/ws` to the server on port 8787.

Guest play works if you skip the account: pick a realm, make a scholar, and walk. Progress stays in this browser. An account (name and password, stored hashed) keeps characters on the server so the same realm can be opened from another device. Each realm is its own world: Apprentice, Adept, Master, or Legendary. You choose it when you create a character. Parties, chat, and bosses stay inside that realm.

To build and serve the client from the same process:

```bash
npm run build
npm start
```

Then open `http://localhost:8787`. The server listens on `PORT` (default `8787`).

Behind an HTTPS tunnel or reverse proxy, serve this one process at the site root. The page calls `/api` on the same origin, and the socket is `ws:` or `wss:` on `location.host`, so the browser follows whatever host and scheme the tunnel presents. Proxy both HTTP and WebSocket upgrades for `/ws`.

### Docker

```bash
docker build -t scholars-realm .
docker run --rm -p 8787:8787 -v scholars-data:/app scholars-realm
```

The SQLite file is `scholars.sqlite` in the working directory. Mount a volume if you want accounts to survive a new container.

### Realms and questions

Existing lessons stay the Adept (middle school) set. Apprentice, Master, and Legendary each have their own question bank, at least four questions for every quest. `npm run validate` checks that coverage. Harder realms pay more experience and gold. There is no difficulty toggle after a character is created.

To build static files for any host:

```bash
npm run build
npm run preview
```

The built site is in `dist/`. `vite.config.ts` sets `base: "./"` so the folder can be served from a subpath.

Checks:

```bash
npm test          # game-rule tests
npm run validate  # quest, item, and talent data
npm run check     # types, tests, and content
```

## How to play

1. Create a scholar: name, look, and a calling. The calling sets your starting stats and empowers that subject's talent tree.
2. You enter a third-person world. Walk up to a person and press E (or right-click them) to talk, then open their next lesson.
3. Read the lesson, then answer the trial. You need at least half the answers correct to pass. Every answer includes an explanation. Number keys 1–4 pick a multiple-choice answer.
4. Each level gives one talent point. Spend it on any tree. In your class tree, each rank you buy counts as one rank higher.
5. The last quest in a region is an elite fight. Right answers deal damage. Wrong answers hurt you. Win to advance that subject's mastery.
6. Progress is stored in this browser under `scholars-realm-save-v2`. An account also keeps that scholar on the server. Up to three scholars can stand on each realm. Retire one from the hero sheet.

## Desktop controls

The world is a low-poly third-person view. Hold the right mouse button to steer yourself and the camera (the pointer locks until you release). Hold the left button to orbit the camera only. Scroll to zoom. Hold both buttons to run forward. W and S move forward and back. A and D strafe. Q and E strafe as well, and E talks when you are next to someone. In the keybinding panel you can switch A and D to turn instead of strafe whenever the right mouse button is up.

Space jumps. Shift sprints. V, or a double-tap of a direction, dodge-rolls. The roll has a short invulnerable window and a cooldown, which is how you cross the rings in an elite fight. Tab cycles nearby targets. Click a character to select them. Keys 1–9 use the action bar (a charged strike after a correct answer, Breathe, Encourage, Help Up, and the roll).

Enter opens chat. `/party invite Name` and `/wave` work there. M opens the menu, C the character sheet, N or T talents, L the quest log, B bags. Esc closes a window or opens the menu, where key bindings, mouse sensitivity, invert Y, and camera distance are saved for the account.

Mastery for each subject:

| Rank | Requirement |
| --- | --- |
| Familiar | At least 5 answers and 50% accuracy |
| Proficient | At least 12 answers and 70% accuracy |
| Mastered | At least 20 answers, 85% accuracy, and that region's boss defeated |

## Regions

| Zone | Subject | Calling |
| --- | --- | --- |
| Number Peaks | Mathematics | Arcanist of Numbers |
| Library of Tongues | Language Arts | Bard |
| Gallery of Hues | Art | Illuminator |
| Lab of Elements | Science | Alchemist |
| Archive of Ages | History | Chronicler |
| Market of Coin | Economics | Merchant |
| Forge of Code | Computing | Artificer |

Each region has six quests in one chain. The sixth is the elite.

## Add a quest

Quest content lives in `src/data/quests/`, one file per subject. Add an object to that array:

```ts
{
  id: "math-angles",
  zoneId: "number-peaks",
  title: "Angle Gates",
  giverId: "quillan",
  summary: "One sentence for the quest log.",
  recommendedLevel: 4,
  difficulty: "hard",
  requires: "math-algebra",
  xp: 200,
  gold: 35,
  loot: "summit-cuffs",
  lesson: [
    "Paragraph one. Teach the idea with a worked example.",
    "Paragraph two. Use different numbers from the quiz.",
    "Paragraph three. Say the rule plainly.",
  ],
  questions: [
    {
      id: "math-angles-q1",
      type: "mc",
      prompt: "Two angles of a triangle are 40° and 60°. What is the third?",
      choices: ["60°", "80°", "90°", "100°"],
      answer: 1,
      hint: "A triangle's angles add up to 180°.",
      explanation: "40 + 60 = 100, and 180 − 100 = 80.",
    },
    {
      id: "math-angles-q2",
      type: "short",
      prompt: "What is the perimeter of a square with side 9?",
      answers: ["36"],
      hint: "A square has four equal sides.",
      explanation: "9 × 4 = 36.",
    },
  ],
}
```

Then:

1. Put the quest id on an NPC in `src/data/zones.ts`. Chains should have one start (no `requires`) and each later quest should `requires` the previous id in the same zone.
2. If you set `loot`, add that item in `src/data/items.ts`.
3. Keep 3 to 5 questions, and 2 to 4 lesson paragraphs. Mark the regional finale with `elite: true` and a `boss` name. Give it a `titleReward` if it should grant a title.
4. Run `npm run validate`.

Multiple-choice `answer` is the index into `choices`. Short answers are matched without case, extra spaces, or trailing periods. `7` and `7.0` count as the same number. Put every accepted form in `answers` (`"1/2"` is not the same as `"0.5"` unless you list both).

Do not copy lesson text from another course. Write a short explanation, then ask with new numbers.

## Add a subject

1. Add the id to `SUBJECTS` in `src/types.ts`.
2. Add a label and color in `src/data/subjects.ts`.
3. Add a calling in `src/data/classes.ts` if students should be able to start as that scholar. Its `bonus` should add up to 10 across Logic, Insight, Memory, and Eloquence.
4. Add a zone in `src/data/zones.ts` and a flavor block in `TREES` inside `src/data/talents.ts`. The tree generator builds the same perk shape for every subject, plus your capstone effects.
5. Add `src/data/quests/your-subject.ts` and include it in `src/data/quests/index.ts`.

`npm run validate` checks that every subject has a zone, a class, a chain of at least five quests, and one elite at the end.

## Project map

```
src/data/quests/     lessons and questions
src/data/talents.ts  one tree per subject
src/data/items.ts    cosmetic gear
src/game/logic.ts    XP, combat, perks, mastery
src/game/storage.ts  localStorage slots
src/components/      screens
```

Talent perks are real rules, not flavor text. A purchased "dismiss a false answer" talent removes a wrong choice during a quiz. Class affinity increases the effective rank. Boss health is fixed from a base hit of 26, so extra Logic or strike talents can finish a fight in fewer correct answers. Perk charges are chosen when a trial begins.
