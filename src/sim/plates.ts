export interface Plate {
  id: string;
  x: number;
  y: number;
}

export function groupPress(input: {
  playerOn: boolean;
  friendsOn: number;
  plates: number;
}): { buddies: number; ready: boolean } {
  if (!input.playerOn || input.plates < 2) return { buddies: 0, ready: false };
  const buddies = Math.max(0, input.plates - 1 - input.friendsOn);
  return { buddies, ready: true };
}
