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

/** Friends on the other plates open the door faster than buddies alone. */
export function plateWait(friendsOn: number): number {
  if (friendsOn >= 2) return 0.25;
  if (friendsOn === 1) return 0.55;
  return 1.15;
}

/** A catch after a miss scores one extra. A miss itself does not scold. */
export function retryCatch(missed: boolean, caught: number): number {
  if (caught <= 0) return caught;
  return missed ? caught + 1 : caught;
}
