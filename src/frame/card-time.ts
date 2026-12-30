import { dayKey } from '../shared/days';

/** The "Well done!" card, and looking back at the puzzle from it, moves on by itself after this long. */
export const CARD_MS = 5 * 60_000;

/**
 * How much of that is left, for when she comes back: timers stop while the iPad sleeps, so a card could outlast its time.
 * It never outlasts its day either, or "You got today's REAL Wordle!" would be about yesterday's.
 *
 * @param shown when the card appeared
 * @param since when its time last started (it starts again after sharing, her stats and Back to puzzle)
 */
export function cardTimeLeft(shown: Date, since: Date, now: Date): number {
  if (dayKey(shown) !== dayKey(now)) return 0;
  return Math.min(CARD_MS, Math.max(0, CARD_MS - (now.getTime() - since.getTime())));
}
