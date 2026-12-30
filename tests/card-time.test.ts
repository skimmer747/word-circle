import { describe, expect, it } from 'vitest';
import { CARD_MS, cardTimeLeft } from '../src/frame/card-time';

const MINUTE = 60_000;
const evening = new Date(2026, 11, 30, 21, 0);
const after = (date: Date, ms: number) => new Date(date.getTime() + ms);

describe('how long the "Well done!" card stays up', () => {
  it('stays for minutes, not seconds, so there is time to read it', () => {
    expect(CARD_MS).toBeGreaterThanOrEqual(5 * MINUTE);
  });

  it('is still up when she comes back a moment later, for the rest of its time', () => {
    expect(cardTimeLeft(evening, evening, after(evening, 2 * MINUTE))).toBe(CARD_MS - 2 * MINUTE);
  });

  it('is over when she comes back after its time ran out while the iPad slept', () => {
    expect(cardTimeLeft(evening, evening, after(evening, CARD_MS))).toBe(0);
    expect(cardTimeLeft(evening, evening, after(evening, 3 * 60 * MINUTE))).toBe(0);
  });

  it('counts from when its time last started (after sharing or her stats), not from when it appeared', () => {
    const since = after(evening, 4 * MINUTE);
    expect(cardTimeLeft(evening, since, after(evening, 6 * MINUTE))).toBe(CARD_MS - 2 * MINUTE);
  });

  it("is over the next day, however little time has passed, as today's Wordle is yesterday's by then", () => {
    const late = new Date(2026, 11, 30, 23, 59);
    expect(cardTimeLeft(late, late, new Date(2026, 11, 31, 0, 1))).toBe(0);
    expect(cardTimeLeft(late, new Date(2026, 11, 31, 0, 0, 30), new Date(2026, 11, 31, 0, 1))).toBe(0);
  });

  it('never gets longer if the clock is set back', () => {
    expect(cardTimeLeft(evening, evening, after(evening, -30 * MINUTE))).toBe(CARD_MS);
  });
});
