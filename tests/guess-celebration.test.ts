import { describe, expect, it } from 'vitest';
import { guessLines } from '../src/guess/celebration';

const BASE = { tries: 4, typed: true, daily: false, streakDays: 1, todaySolved: 1, wordNumber: 7 };
const texts = (result: typeof BASE) => guessLines(result).map((line) => line.text);

describe("Word Guess's good news", () => {
  it('shows tries, words today and the word number', () => {
    expect(texts(BASE)).toEqual(['Got it in 4 tries', '1 word today', 'Word number 7']);
  });

  it('says "1 try" for a single try', () => {
    expect(texts({ ...BASE, tries: 1 })[0]).toBe('Got it in 1 try');
  });

  it('leaves out tries after more than six, or when a hint finished the word', () => {
    expect(texts({ ...BASE, tries: 8 })).toEqual(['1 word today', 'Word number 7']);
    expect(texts({ ...BASE, typed: false })).toEqual(['1 word today', 'Word number 7']);
  });

  it("keeps today's Wordle to her tries and days in a row, as the title says the rest", () => {
    expect(texts({ ...BASE, daily: true })).toEqual(['In 4 tries']);
    expect(texts({ ...BASE, daily: true, tries: 1, streakDays: 5, todaySolved: 3 })).toEqual(['In 1 try', '5 days in a row']);
    expect(texts({ ...BASE, daily: true, tries: 9 })).toEqual([]);
  });

  it('shows days in a row from the second day, and never more than four lines', () => {
    expect(texts({ ...BASE, streakDays: 5, todaySolved: 3 })).toEqual(['Got it in 4 tries', '5 days in a row', '3 words today', 'Word number 7']);
  });

  it('highlights milestones', () => {
    const lines = guessLines({ ...BASE, wordNumber: 50 });
    expect(lines[lines.length - 1]).toMatchObject({ text: 'Word number 50!', highlight: true });
  });
});
