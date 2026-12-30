import { describe, expect, it } from 'vitest';
import { signFor } from '../src/guess/sign';
import { emptyGuessStats, type SavedGuess } from '../src/guess/storage';

const NOW = new Date(2026, 11, 30, 9, 0);
const PRACTICE: SavedGuess = { index: 0, word: 'crane', daily: null, guesses: [], hinted: [], dailyDone: null, stats: emptyGuessStats() };

describe('the sign beside the board', () => {
  it("says it's today's real Wordle, with the date", () => {
    expect(signFor({ ...PRACTICE, daily: { date: '2026-12-30', number: 2020 } }, '2026-12-30', NOW)).toEqual({
      real: true,
      big: ["Today's", 'REAL', 'Wordle'],
      small: ['Wednesday', 'December 30'],
    });
  });

  it('says every other word is practice, even an old Wordle after its day', () => {
    const practice = { real: false, big: ['Practice', 'word'], small: [] };
    expect(signFor(PRACTICE, '2026-12-30', NOW)).toEqual(practice);
    expect(signFor({ ...PRACTICE, daily: { date: '2026-12-29', number: 2019 } }, '2026-12-30', NOW)).toEqual(practice);
  });

  it("says she has finished today's Wordle, on the day only", () => {
    const done = { ...PRACTICE, dailyDone: { date: '2026-12-30', share: 'x' } };
    expect(signFor(done, '2026-12-30', NOW).small).toEqual(['You finished', "today's Wordle"]);
    expect(signFor(done, '2026-12-31', NOW).small).toEqual([]);
  });
});
