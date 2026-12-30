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

  it("has the 26 letters in Wordle's three rows, then Enter and Back in a row of their own", () => {
    expect(keys.map((k) => k.id.slice('key:'.length)).join(' ')).toBe(
      'q w e r t y u i o p a s d f g h j k l z x c v b n m enter back',
    );
    expect(key('key:enter').y).toBeGreaterThanOrEqual(key('key:m').y + key('key:m').h + 10);
    expect(key('key:back').y).toBe(key('key:enter').y);
  });

  it('makes letter keys big: at least 64 px tall and 60 px wide', () => {
    expect(key('key:q').h).toBeGreaterThanOrEqual(64);
    expect(key('key:q').w).toBeGreaterThanOrEqual(60);
  });

  it('makes Enter and Back as big as they go: half the keyboard each, Enter on the left, well apart', () => {
    const [enter, back] = [key('key:enter'), key('key:back')];
    expect(enter.w).toBeGreaterThanOrEqual(350);
    expect(enter.h).toBeGreaterThanOrEqual(64);
    expect(back).toMatchObject({ w: enter.w, h: enter.h });
    expect(back.x - (enter.x + enter.w)).toBeGreaterThanOrEqual(24);
    // "Enter" is 2.55 times its font size wide; its capital is 0.67 tall.
    expect(layout.wideKeyFont).toBeGreaterThanOrEqual(50);
    expect(layout.wideKeyFont * 2.55).toBeLessThanOrEqual(enter.w - 2 * 20);
    expect(layout.wideKeyFont).toBeLessThanOrEqual(enter.h - 2 * 6);
  });

  it('spreads the keyboard across the bottom of the play area without overlaps', () => {
    const { play } = frame;
    expect(key('key:q').x).toBeCloseTo(play.x, 5);
    expect(key('key:p').x + key('key:p').w).toBeCloseTo(play.x + play.w, 5);
    expect(key('key:z').x - play.x).toBeCloseTo(play.x + play.w - (key('key:m').x + key('key:m').w), 5);
    expect(key('key:enter').x).toBeCloseTo(play.x, 5);
    expect(key('key:back').x + key('key:back').w).toBeCloseTo(play.x + play.w, 5);
    expect(key('key:enter').y + key('key:enter').h).toBeCloseTo(play.y + play.h, 5);
    keyRects.forEach((a, i) => keyRects.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)));
  });

  it('makes six rows of five squares between 63 and 110 px, and at least 72 px on an iPad Pro', () => {
    expect(rows).toHaveLength(6);
    expect(layout.squareSize).toBeGreaterThanOrEqual(width >= 1194 ? 72 : 63);
    expect(layout.squareSize).toBeLessThanOrEqual(110);
    for (const row of rows) {
      expect(row.w).toBeCloseTo(5 * layout.squareSize + 4 * layout.squareGap, 5);
      expect(row.h).toBe(layout.squareSize);
    }
  });

  it('makes the yellow corner letters at least 24 px (22 on the iPad mini, the shortest), with four fitting inside a square', () => {
    expect(layout.cornerFont).toBeGreaterThanOrEqual(height < 768 ? 22 : 24);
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
    expect(sign.h).toBeGreaterThanOrEqual(300);
    expect(sign.x + sign.w).toBeLessThanOrEqual(width - 16);
    for (const rect of [...rows, ...keyRects, ...left, frame.corner]) expect(overlaps(sign, rect), JSON.stringify(rect)).toBe(false);
    // Its longest words ("Today's" and "today's Wordle") fit across, and three big lines and two small ones down.
    const inside = { w: sign.w - 2 * layout.signPadding, h: sign.h - 2 * layout.signPaddingY };
    expect(layout.signFont * 3.53).toBeLessThanOrEqual(inside.w);
    expect(layout.signSmallFont * 7.05).toBeLessThanOrEqual(inside.w);
    expect(3 * layout.signFont * 1.02 + (2 * 1.15 + 0.4) * layout.signSmallFont).toBeLessThanOrEqual(inside.h);
    expect(layout.signFont).toBeGreaterThanOrEqual(60);
  });

  it("fits the message about a word that isn't accepted on the sign, in letters at least 40 px", () => {
    const { sign, messageFont, messageBigFont } = layout;
    const inside = { w: sign.w - 2 * layout.signPadding, h: sign.h - 2 * layout.signPaddingY };
    // "That word" is 4.7 times its font size wide, "Back" 2.26. Three lines, a gap, then two big ones.
    expect(messageFont * 4.7).toBeLessThanOrEqual(inside.w);
    expect(messageBigFont * 2.26).toBeLessThanOrEqual(inside.w);
    expect((3 * 1.15 + 0.3) * messageFont + 2 * 1.02 * messageBigFont).toBeLessThanOrEqual(inside.h);
    expect(messageFont).toBeGreaterThanOrEqual(width >= 1194 ? 50 : 40);
    expect(messageBigFont).toBeGreaterThan(messageFont * 1.3);
  });

  it('keeps the board above the keyboard and clear of the left buttons and the top-right buttons', () => {
    const board = { x: rows[0].x, y: rows[0].y, w: rows[0].w, h: rows[5].y + rows[5].h - rows[0].y };
    for (const rect of [...keyRects, ...left, frame.corner]) expect(overlaps(board, rect), JSON.stringify(rect)).toBe(false);
    expect(board.y + board.h).toBeLessThanOrEqual(Math.min(...keyRects.map((r) => r.y)) - 16 + 0.001);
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

  it('puts Hint in the same top-left place as every game, with the other buttons the same size below it', () => {
    expect(layout.hintButton).toEqual(frame.hintButton);
    for (const button of [layout.allLettersButton, layout.yellowHelpButton, layout.shareButton]) expect(button).toMatchObject({ w: frame.hintButton.w, h: frame.hintButton.h });
  });
});
