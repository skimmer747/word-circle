import { describe, expect, it } from 'vitest';
import { computeFrameLayout } from '../src/frame/layout';
import { computeGuessLayout } from '../src/guess/layout';
import { SCREENS_AND_THUMBS, inPlayArea, overlaps } from './screens';

describe.each(SCREENS_AND_THUMBS)('Word Guess layout on a %i×%i screen, thumb %s', (width, height, thumb) => {
  const layout = computeGuessLayout(computeFrameLayout(width, height, 3, thumb));
  const { frame, rows, keys } = layout;
  const left = [layout.hintButton, layout.allLettersButton, layout.yellowHelpButton, layout.shareButton];
  const keyRects = keys.map((key) => key.rect);
  const key = (id: string) => keys.find((k) => k.id === id)!.rect;

  it('keeps everything out of the safe zones and on screen', () => {
    for (const rect of [...rows, ...keyRects, ...left]) expect(inPlayArea(rect, frame), JSON.stringify(rect)).toBe(true);
  });

  it('puts Next over the keyboard when she looks back, clear of the board', () => {
    const next = layout.reviewButton;
    expect(inPlayArea(next, frame)).toBe(true);
    expect(next).toMatchObject({ w: 420, h: 100 });
    for (const row of rows) expect(overlaps(next, row)).toBe(false);
  });

  it("has the 26 letters plus Enter and Back, in Wordle's three rows", () => {
    expect(keys.map((k) => k.id.slice('key:'.length)).join(' ')).toBe(
      'q w e r t y u i o p a s d f g h j k l enter z x c v b n m back',
    );
  });

  it('makes keys big: at least 64 px tall and 60 px wide, with Enter and Back one and a half keys wide', () => {
    expect(key('key:q').h).toBeGreaterThanOrEqual(64);
    expect(key('key:q').w).toBeGreaterThanOrEqual(60);
    expect(key('key:enter').w).toBeGreaterThan(key('key:q').w * 1.4);
    expect(key('key:back').w).toBeGreaterThan(key('key:q').w * 1.4);
  });

  it('spreads the keyboard across the bottom of the play area without overlaps', () => {
    const { play } = frame;
    expect(key('key:q').x).toBeCloseTo(play.x, 5);
    expect(key('key:p').x + key('key:p').w).toBeCloseTo(play.x + play.w, 5);
    expect(key('key:back').x + key('key:back').w).toBeCloseTo(play.x + play.w, 5);
    expect(key('key:m').y + key('key:m').h).toBeCloseTo(play.y + play.h, 5);
    keyRects.forEach((a, i) => keyRects.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)));
  });

  it('makes six rows of five squares between 70 and 110 px', () => {
    expect(rows).toHaveLength(6);
    expect(layout.squareSize).toBeGreaterThanOrEqual(70);
    expect(layout.squareSize).toBeLessThanOrEqual(110);
    for (const row of rows) {
      expect(row.w).toBeCloseTo(5 * layout.squareSize + 4 * layout.squareGap, 5);
      expect(row.h).toBe(layout.squareSize);
    }
  });

  it('makes the yellow corner letters at least 24 px, with four fitting inside a square', () => {
    expect(layout.cornerFont).toBeGreaterThanOrEqual(24);
    expect(layout.cornerSize).toBeGreaterThan(layout.cornerFont);
    // Two across, with the inset either side and a gap between, inside the orange border of her next square.
    expect(2 * layout.cornerSize + 3 * layout.cornerInset).toBeLessThanOrEqual(layout.squareSize - 2 * 6);
  });

  it('makes the letters as big as their squares and keys allow, inside the colored bands', () => {
    // A W, the widest letter, is 0.88 of its font size wide; a capital is 0.67 tall.
    const fits = (font: number, w: number, h: number, band: number) => {
      const edge = 2 * (3 + band);
      expect(font * 0.88).toBeLessThanOrEqual(w - edge);
      expect(font * 0.67).toBeLessThanOrEqual(h - edge);
    };
    fits(layout.squareFont, layout.squareSize, layout.squareSize, layout.squareBand);
    fits(layout.keyFont, key('key:q').w, key('key:q').h, layout.keyBand);
    expect(layout.squareFont).toBeGreaterThanOrEqual(layout.squareSize * 0.8);
    expect(layout.keyFont).toBeGreaterThanOrEqual(50);
    expect(layout.squareBand).toBeGreaterThanOrEqual(5);
    expect(layout.keyBand).toBeGreaterThanOrEqual(5);
  });

  it('puts a sign at least 270 px wide right of the board, under the top-right buttons and above the keyboard', () => {
    const { sign } = layout;
    expect(sign.w).toBeGreaterThanOrEqual(270);
    expect(sign.h).toBeGreaterThanOrEqual(330);
    expect(sign.x + sign.w).toBeLessThanOrEqual(width - 16);
    for (const rect of [...rows, ...keyRects, ...left, frame.corner]) expect(overlaps(sign, rect), JSON.stringify(rect)).toBe(false);
    // Its longest words ("Today's" and "today's Wordle") fit across, and three big lines and two small ones down.
    const inside = { w: sign.w - 2 * layout.signPadding, h: sign.h - 2 * layout.signPadding };
    expect(layout.signFont * 3.53).toBeLessThanOrEqual(inside.w);
    expect(layout.signSmallFont * 7.05).toBeLessThanOrEqual(inside.w);
    expect(3 * layout.signFont * 1.1 + 2.7 * layout.signSmallFont * 1.2).toBeLessThanOrEqual(inside.h);
    expect(layout.signFont).toBeGreaterThanOrEqual(60);
  });

  it('keeps the board above the keyboard and clear of the left buttons and the top-right buttons', () => {
    const board = { x: rows[0].x, y: rows[0].y, w: rows[0].w, h: rows[5].y + rows[5].h - rows[0].y };
    for (const rect of [...keyRects, ...left, frame.corner]) expect(overlaps(board, rect), JSON.stringify(rect)).toBe(false);
    expect(board.y + board.h).toBeLessThanOrEqual(Math.min(...keyRects.map((r) => r.y)) - 16);
  });

  it('stacks Hint, All letters, Yellow help and Share in a left column at least 110 px wide', () => {
    for (const button of left) {
      expect(button.w).toBeGreaterThanOrEqual(110);
      expect(button.h).toBeGreaterThanOrEqual(90);
      expect(button.x).toBe(frame.play.x);
      for (const k of keyRects) expect(overlaps(button, k)).toBe(false);
    }
    expect(layout.allLettersButton.y).toBeGreaterThanOrEqual(layout.hintButton.y + layout.hintButton.h);
    expect(layout.yellowHelpButton.y).toBeGreaterThanOrEqual(layout.allLettersButton.y + layout.allLettersButton.h);
    expect(layout.shareButton.y).toBeGreaterThanOrEqual(layout.yellowHelpButton.y + layout.yellowHelpButton.h);
  });

  it('puts Hint in the same top-left place as every game, with the other buttons the same width below it', () => {
    expect(layout.hintButton).toEqual(frame.hintButton);
    for (const button of [layout.allLettersButton, layout.yellowHelpButton, layout.shareButton]) expect(button.w).toBe(frame.hintButton.w);
    expect(layout.allLettersButton.h).toBe(frame.hintButton.h);
    expect(layout.yellowHelpButton.h).toBe(frame.hintButton.h);
  });
});
