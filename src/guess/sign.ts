import { isTodaysWordle } from './daily';
import type { SavedGuess } from './storage';

/** The sign beside the board, saying which word this is: a few big words, then smaller lines. */
export interface SignText {
  /** It's the real Wordle: the whole screen looks different too. */
  real: boolean;
  big: string[];
  small: string[];
}

/** What the sign says instead while a word she entered isn't accepted: why, then what to tap. */
export const NOT_ACCEPTED = { why: ['That word', "isn't on", 'our list'], next: ['Tap', 'Back'] };

/** "Today's REAL Wordle" and the date, or "Practice word" (and that she has finished today's Wordle, once she has). */
export function signFor(saved: SavedGuess, day: string, now: Date): SignText {
  if (isTodaysWordle(saved, day)) {
    return {
      real: true,
      big: ["Today's", 'REAL', 'Wordle'],
      small: [now.toLocaleDateString('en-US', { weekday: 'long' }), now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })],
    };
  }
  return { real: false, big: ['Practice', 'word'], small: saved.dailyDone?.date === day ? ['You finished', "today's Wordle"] : [] };
}
