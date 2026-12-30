import { reviewButtonIn, type FrameLayout, type Rect } from '../frame/layout';

/** Wordle's keyboard rows, each with how far in it starts, in keys. Enter and Back have a row of their own under them. */
const KEY_ROWS: ReadonlyArray<readonly [letters: string, indent: number]> = [
  ['qwertyuiop', 0],
  ['asdfghjkl', 0.5],
  ['zxcvbnm', 1.5],
];
const KEY_GAP = 8;
/** Less space between the rows of letters, and more above Enter and Back. */
const KEY_ROW_GAP = 6;
const WIDE_ROW_GAP = 12;
/** Space between Enter and Back, so one is never tapped for the other. */
const WIDE_GAP = 24;
const KEY_MIN_HEIGHT = 64;
const KEY_MAX_HEIGHT = 84;
/** Keys are at most this share of the screen height, within the limits above. */
const KEY_HEIGHT_SHARE = 0.085;
const WIDE_HEIGHT_SHARE = 0.09;
/** Space between the board and the keyboard. */
const BOARD_GAP = 16;
const SQUARE_GAP = 6;
const SQUARE_MAX = 110;
/** Every square and key has a thin black edge, and a checked letter has a thick colored band inside it. */
const EDGE = 3;
const SQUARE_BAND_SCALE = 0.08;
const KEY_BAND_SCALE = 0.07;
const BAND_MIN = 5;
/** Letters are as big as they can be with a W (the widest: 0.88 of its font size) still inside the band. */
const WIDEST_LETTER = 0.89;
/** Keys are wider than they're tall, so this share of the font size has to fit in their height. */
const KEY_LETTER_HEIGHT = 0.8;
/** "Enter" and "Back" are as tall as fits; there's always room for them across. */
const WIDE_FONT_SCALE = 0.78;
/** Yellow letters in a square's corners: four little squares that just fit inside the orange border of her next square. */
const CURSOR_BORDER = 6;
const CORNER_INSET = 1;
/** Space between the left column (Hint, All letters, Yellow help, Share) and the board. */
const COLUMN_GAP = 24;
/** Space between the board and the top-right buttons. */
const CORNER_CLEARANCE = 16;
/** Space between the left column's buttons, or less where four of them wouldn't fit beside the board. */
const BUTTON_GAP = 16;
/** The sign right of the board: the space around it, and its border and padding. */
const SIGN_GAP = 20;
const SIGN_TOP_GAP = 16;
/** Clear of the real Wordle's black frame around the screen. */
const SIGN_EDGE_GAP = 26;
const SIGN_PADDING = 24;
const SIGN_PADDING_Y = 16;
/** Its longest big line ("Today's") and small line ("today's Wordle"), as shares of their font sizes... */
const SIGN_BIG_WIDTH = 3.55;
const SIGN_SMALL_WIDTH = 7.2;
/** ...and the height of three big lines, and of two small ones with a gap above them. */
const SIGN_BIG_HEIGHT = 3.1;
const SIGN_SMALL_HEIGHT = 2.75;
/**
 * The message on the sign when a word isn't accepted: three lines saying why ("That word" is the longest), then "Tap
 * Back" over two lines this much bigger. Its height is in the smaller lines' font size.
 */
const MESSAGE_WIDTH = 4.75;
const MESSAGE_BIG_SCALE = 1.4;
const MESSAGE_HEIGHT = 3 * 1.15 + 0.3 + 2 * 1.02 * MESSAGE_BIG_SCALE;

export interface Key {
  /** "key:a" … "key:z", "key:enter" or "key:back". */
  id: string;
  rect: Rect;
}

export interface GuessLayout {
  frame: FrameLayout;
  /** The six board rows, top to bottom. */
  rows: Rect[];
  squareSize: number;
  squareGap: number;
  squareFont: number;
  /** The colored band inside a checked square's edge. */
  squareBand: number;
  /** The yellow letters in the corners of the row she's typing: their size, their little squares, and the space around them. */
  cornerFont: number;
  cornerSize: number;
  cornerInset: number;
  keys: Key[];
  keyFont: number;
  keyBand: number;
  /** "Enter" and "Back". */
  wideKeyFont: number;
  hintButton: Rect;
  allLettersButton: Rect;
  /** Turns the yellow letters in the corners on and off. */
  yellowHelpButton: Rect;
  /** Share today's Wordle. */
  shareButton: Rect;
  /**
   * The sign saying which word this is. It fills the space right of the board, thumb zone included, as there's nothing
   * on it to tap.
   */
  sign: Rect;
  signPadding: number;
  signPaddingY: number;
  signFont: number;
  signSmallFont: number;
  messageFont: number;
  messageBigFont: number;
  /** Next, over the keyboard, while she looks back at a finished word. */
  reviewButton: Rect;
}

export function computeGuessLayout(frame: FrameLayout): GuessLayout {
  const { play } = frame;
  const keyW = (play.w - 9 * KEY_GAP) / 10;
  // No taller than their letters need, which leaves more room for the squares.
  const keyInset = 2 * (EDGE + BAND_MIN);
  const keyNeeds = ((keyW - keyInset) / WIDEST_LETTER) * KEY_LETTER_HEIGHT + keyInset;
  const keyH = Math.round(Math.min(KEY_MAX_HEIGHT, Math.max(KEY_MIN_HEIGHT, Math.min(keyNeeds, frame.height * KEY_HEIGHT_SHARE))));
  const wideH = Math.round(Math.min(KEY_MAX_HEIGHT, Math.max(KEY_MIN_HEIGHT, frame.height * WIDE_HEIGHT_SHARE)));
  const wideW = (play.w - WIDE_GAP) / 2;
  const wideY = play.y + play.h - wideH;
  const keyboardTop = wideY - WIDE_ROW_GAP - (3 * keyH + 2 * KEY_ROW_GAP);
  const keys: Key[] = KEY_ROWS.flatMap(([letters, indent], row) =>
    [...letters].map((letter, i) => ({
      id: `key:${letter}`,
      rect: { x: play.x + (indent + i) * (keyW + KEY_GAP), y: keyboardTop + row * (keyH + KEY_ROW_GAP), w: keyW, h: keyH },
    })),
  );
  keys.push({ id: 'key:enter', rect: { x: play.x, y: wideY, w: wideW, h: wideH } });
  keys.push({ id: 'key:back', rect: { x: play.x + play.w - wideW, y: wideY, w: wideW, h: wideH } });

  const boardBottom = keyboardTop - BOARD_GAP;
  // The left column is as wide as Hint, which sits in the same top-left place in every game.
  const { hintButton } = frame;
  const regionLeft = hintButton.x + hintButton.w + COLUMN_GAP;
  const regionRight = frame.corner.x - CORNER_CLEARANCE;
  const byHeight = (boardBottom - play.y - 5 * SQUARE_GAP) / 6;
  const byWidth = (regionRight - regionLeft - 4 * SQUARE_GAP) / 5;
  const squareSize = Math.floor(Math.min(SQUARE_MAX, byHeight, byWidth));
  const squareBand = Math.max(BAND_MIN, Math.round(squareSize * SQUARE_BAND_SCALE));
  const keyBand = Math.max(BAND_MIN, Math.round(keyH * KEY_BAND_SCALE));
  const keyEdge = 2 * (EDGE + keyBand);
  const cornerSize = Math.floor((squareSize - 2 * CURSOR_BORDER - 3 * CORNER_INSET) / 2);
  const boardW = 5 * squareSize + 4 * SQUARE_GAP;
  const boardH = 6 * squareSize + 5 * SQUARE_GAP;
  // As far left as it goes, to leave the most room for the sign.
  const boardX = regionLeft;
  const boardY = play.y + (boardBottom - play.y - boardH) / 2;
  const rows: Rect[] = Array.from({ length: 6 }, (_, i) => ({
    x: boardX,
    y: boardY + i * (squareSize + SQUARE_GAP),
    w: boardW,
    h: squareSize,
  }));

  const buttonStep = hintButton.h + Math.min(BUTTON_GAP, (boardBottom - hintButton.y - 4 * hintButton.h) / 3);
  const allLettersButton: Rect = { ...hintButton, y: hintButton.y + buttonStep };
  const yellowHelpButton: Rect = { ...hintButton, y: hintButton.y + 2 * buttonStep };
  const shareButton: Rect = { ...hintButton, y: hintButton.y + 3 * buttonStep };

  const signX = boardX + boardW + SIGN_GAP;
  const signY = frame.corner.y + frame.corner.h + SIGN_TOP_GAP;
  const sign: Rect = { x: signX, y: signY, w: frame.width - SIGN_EDGE_GAP - signX, h: boardY + boardH - signY };
  const signWidth = sign.w - 2 * SIGN_PADDING;
  const bigByWidth = signWidth / SIGN_BIG_WIDTH;
  const smallByWidth = signWidth / SIGN_SMALL_WIDTH;
  const messageFont = Math.floor(Math.min(signWidth / MESSAGE_WIDTH, (sign.h - 2 * SIGN_PADDING_Y) / MESSAGE_HEIGHT));
  const signScale = Math.min(1, (sign.h - 2 * SIGN_PADDING_Y) / (bigByWidth * SIGN_BIG_HEIGHT + smallByWidth * SIGN_SMALL_HEIGHT));

  return {
    frame,
    rows,
    squareSize,
    squareGap: SQUARE_GAP,
    squareFont: Math.floor((squareSize - 2 * (EDGE + squareBand)) / WIDEST_LETTER),
    squareBand,
    cornerFont: Math.min(cornerSize - 1, Math.floor((cornerSize - 4) / WIDEST_LETTER)),
    cornerSize,
    cornerInset: CORNER_INSET,
    keys,
    keyFont: Math.floor(Math.min((keyW - keyEdge) / WIDEST_LETTER, (keyH - keyEdge) / KEY_LETTER_HEIGHT)),
    keyBand,
    wideKeyFont: Math.floor(wideH * WIDE_FONT_SCALE),
    hintButton,
    allLettersButton,
    yellowHelpButton,
    shareButton,
    sign,
    signPadding: SIGN_PADDING,
    signPaddingY: SIGN_PADDING_Y,
    signFont: Math.floor(bigByWidth * signScale),
    signSmallFont: Math.floor(smallByWidth * signScale),
    messageFont,
    messageBigFont: Math.floor(messageFont * MESSAGE_BIG_SCALE),
    reviewButton: reviewButtonIn({ x: play.x, y: keyboardTop, w: play.w, h: wideY + wideH - keyboardTop }),
  };
}
