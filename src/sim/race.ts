export interface Racer {
  id: string;
  name: string;
  bot: boolean;
  progress: number;
  lap: number;
  boost: number;
  slow: number;
  finished: boolean;
  place: number;
}

export const RACE_LAPS = 2;

const BOTS = [
  { id: "bot-pip", name: "Pip" },
  { id: "bot-nib", name: "Nibble" },
  { id: "bot-dot", name: "Dot" },
  { id: "bot-moss", name: "Moss" },
  { id: "bot-bell", name: "Bell" },
];

export function fillRace(player: { id: string; name: string }, friends: { id: string; name: string }[] = []): Racer[] {
  const people = [player, ...friends].slice(0, 6);
  const racers: Racer[] = people.map((person) => blank(person.id, person.name, false));
  let index = 0;
  while (racers.length < 3 && index < BOTS.length) {
    racers.push(blank(BOTS[index].id, BOTS[index].name, true));
    index += 1;
  }
  return racers;
}

function blank(id: string, name: string, bot: boolean): Racer {
  return { id, name, bot, progress: 0, lap: 1, boost: 0, slow: 0, finished: false, place: 0 };
}

export function stepRace(racers: Racer[], dt: number, input: Record<string, { gas?: boolean; answer?: string; power?: string }>, gate: string): Racer[] {
  const next = racers.map((racer) => ({ ...racer }));
  for (const racer of next) {
    if (racer.finished) continue;
    const command = input[racer.id] ?? {};
    const gas = racer.bot ? true : Boolean(command.gas);
    let speed = gas ? 0.22 : 0.08;
    if (racer.bot) speed = 0.16 + (racer.name.length % 3) * 0.02;
    if (racer.boost > 0) speed *= 1.45;
    if (racer.slow > 0) speed *= 0.62;
    racer.boost = Math.max(0, racer.boost - dt);
    racer.slow = Math.max(0, racer.slow - dt);
    const before = racer.progress;
    racer.progress += speed * dt;
    if (before < 0.5 && racer.progress >= 0.5 && command.answer === gate) racer.boost = 1.2;
    if (before < 0.72 && racer.progress >= 0.72) racer.boost = Math.max(racer.boost, 0.6);
    if (command.power === "snail" && !racer.bot) {
      const leader = [...next].filter((other) => !other.finished).sort((a, b) => b.lap - a.lap || b.progress - a.progress)[0];
      if (leader && leader.id !== racer.id) leader.slow = 1.1;
    }
    if (command.power === "shoes") racer.boost = Math.max(racer.boost, 1);
    if (racer.progress >= 1) {
      racer.progress = 0;
      racer.lap += 1;
      if (racer.lap > RACE_LAPS) {
        racer.finished = true;
        racer.progress = 1;
        racer.place = next.filter((other) => other.finished).length + 1;
      }
    }
  }
  return next;
}

export function podium(racers: Racer[]): Racer[] {
  return [...racers].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.lap !== b.lap) return b.lap - a.lap;
    return b.progress - a.progress;
  });
}

export function raceRewards(): { coins: number; sticker: string } {
  return { coins: 0, sticker: "Sunny Speedway sticker" };
}
