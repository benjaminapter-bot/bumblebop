export interface Fighter {
  hp: number;
  calm: number;
  downed: boolean;
}

export interface PartyFight {
  bossHp: number;
  bossMax: number;
  fighters: Record<string, Fighter>;
  vulnerableUntil: Record<string, number>;
}

export function strikeBoss(fight: PartyFight, playerId: string, damage: number, now: number): PartyFight {
  const bonus = now < (fight.vulnerableUntil[playerId] ?? 0) ? Math.round(damage * 0.5) : 0;
  const next = structuredClone(fight);
  next.bossHp = Math.max(0, next.bossHp - damage - bonus);
  next.vulnerableUntil[playerId] = now + 3500;
  return next;
}

export function missBoss(fight: PartyFight, playerId: string, harm: number): PartyFight {
  const next = structuredClone(fight);
  const fighter = next.fighters[playerId];
  if (!fighter) return next;
  fighter.hp = Math.max(0, fighter.hp - harm);
  fighter.calm = Math.max(0, fighter.calm - 6);
  fighter.downed = fighter.hp <= 0;
  return next;
}

export function helpUp(fight: PartyFight, targetId: string): PartyFight {
  const next = structuredClone(fight);
  const fighter = next.fighters[targetId];
  if (!fighter) return next;
  fighter.downed = false;
  fighter.hp = Math.max(fighter.hp, 40);
  fighter.calm = Math.max(fighter.calm, 48);
  return next;
}

export function encourage(fight: PartyFight, fromId: string, amount = 10): PartyFight {
  const next = structuredClone(fight);
  for (const [id, fighter] of Object.entries(next.fighters)) {
    if (id === fromId) continue;
    fighter.calm = Math.min(100, fighter.calm + amount);
    if (fighter.calm > 20 && fighter.hp > 0) fighter.downed = false;
  }
  return next;
}

export function bossDefeated(fight: PartyFight): boolean {
  return fight.bossHp <= 0;
}
