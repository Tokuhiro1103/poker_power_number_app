/** 8max positions from the back: index = number of players acting after (SB/BB included). */
const FROM_BACK = ["BB", "SB", "BTN", "CO", "HJ", "LJ", "UTG+1", "UTG"];

export const MAX_SEATS = 8;

export type Seat = { name: string; behind: number };

/** Seats (earliest to act first) for `n` seated players, 2..8. */
export function seatsFor(n: number): Seat[] {
  if (n === 2) return [{ name: "BTN/SB", behind: 1 }, { name: "BB", behind: 0 }];
  return FROM_BACK.slice(0, n)
    .map((name, behind) => ({ name, behind }))
    .reverse();
}

export function mValue(stackBb: number, ante: boolean): number {
  return Math.floor(stackBb / (ante ? 2.5 : 1.5));
}

/** true = all-in. Ties go to all-in. */
export function shouldShove(m: number, behind: number, power: number): boolean {
  return m * behind <= power;
}
