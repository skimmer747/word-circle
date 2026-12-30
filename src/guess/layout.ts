import { reviewButtonIn, type FrameLayout, type Rect } from '../frame/layout';

/** Wordle's keyboard rows. Enter and Back go either side of the bottom row. */
const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const KEY_GAP = 8;
const KEY_MIN_HEIGHT = 64;
const KEY_MAX_HEIGHT = 84;
/** Keys are this share of the screen height, within the limits above. */
const KEY_HEIGHT_SHARE = 0.09;
const WIDE_KEY = 1.5;
/** Space between the board and the keyboard. */
const BOARD_GAP = 24;
const SQUARE_GAP = 8;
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
/** "Enter" is 2.55 times its font size wide; the space either side of it on its key. */
const ENTER_WIDTH = 2.6;
const WIDE_KEY_PADDING = 11;
/** Yellow letters in a square's corners: four little squares that just fit inside the orange border of her next square. */
const CURSOR_BORDER = 6;
const CORNER_INSET = 1;
/** Space between the left column (Hint, All letters, Yellow help, Share) and the board. */
const COLUMN_GAP = 24;
/** Space between the board and the top-right buttons. */
const CORNER_CLEARANCE = 16;
const BUTTON_GAP = 16;
const SHARE_MAX_HEIGHT = 180;
/** The sign right of the board: the space around it, and its border and padding. */
const SIGN_GAP = 20;
const SIGN_TOP_GAP = 16;
/** Clear of the real Wordle's black frame around the screen. */
const SIGN_EDGE_GAP = 26;
const SIGN_PADDING = 24;
/** Its longest big line ("Today's") and small line ("today's Wordle"), as shares of their font sizes... */
const SIGN_BIG_WIDTH = 3.55;
const SIGN_SMALL_WIDTH = 7.2;
/** ...and the height of three big lines, and of two small ones with a gap above them. */
const SIGN_BIG_HEIGHT = 3.3;
const SIGN_SMALL_HEIGHT = 3.3;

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
  signFont: number;
  signSmallFont: number;
  /** Next, over the keyboard, while she looks back at a finished word. */
  reviewButton: Rect;
}

export function computeGuessLayout(frame: FrameLayout): GuessLayout {
  const { play } = frame;
  const keyH = Math.round(Math.min(KEY_MAX_HEIGHT, Math.max(KEY_MIN_HEIGHT, frame.height * KEY_HEIGHT_SHARE)));
  const keyW = (play.w - 9 * KEY_GAP) / 10;
  const keyboardTop = play.y + play.h - (3 * keyH + 2 * KEY_GAP);
  const keys: Key[] = [];
  const addRow = (letters: string, left: number, y: number) =>
    [...letters].forEach((letter, i) => keys.push({ id: `key:${letter}`, rect: { x: left + i * (keyW + KEY_GAP), y, w: keyW, h: keyH } }));
  addRow(KEY_ROWS[0], play.x, keyboardTop);
  addRow(KEY_ROWS[1], play.x + (keyW + KEY_GAP) / 2, keyboardTop + keyH + KEY_GAP);
  const bottomY = keyboardTop + 2 * (keyH + KEY_GAP);
  const wideW = keyW * WIDE_KEY + KEY_GAP / 2;
  keys.push({ id: 'key:enter', rect: { x: play.x, y: bottomY, w: wideW, h: keyH } });
  addRow(KEY_ROWS[2], play.x + wideW + KEY_GAP, bottomY);
  keys.push({ id: 'key:back', rect: { x: play.x + play.w - wideW, y: bottomY, w: wideW, h: keyH } });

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

  const allLettersButton: Rect = { ...hintButton, y: hintButton.y + hintButton.h + BUTTON_GAP };
  const yellowHelpButton: Rect = { ...hintButton, y: allLettersButton.y + allLettersButton.h + BUTTON_GAP };
  const shareY = yellowHelpButton.y + yellowHelpButton.h + BUTTON_GAP;
  const shareButton: Rect = { x: hintButton.x, y: shareY, w: hintButton.w, h: Math.min(SHARE_MAX_HEIGHT, boardBottom - shareY) };

  const signX = boardX + boardW + SIGN_GAP;
  const signY = frame.corner.y + frame.corner.h + SIGN_TOP_GAP;
  const sign: Rect = { x: signX, y: signY, w: frame.width - SIGN_EDGE_GAP - signX, h: boardY + boardH - signY };
  const signWidth = sign.w - 2 * SIGN_PADDING;
  const bigByWidth = signWidth / SIGN_BIG_WIDTH;
  const smallByWidth = signWidth / SIGN_SMALL_WIDTH;
  const signScale = Math.min(1, (sign.h - 2 * SIGN_PADDING) / (bigByWidth * SIGN_BIG_HEIGHT + smallByWidth * SIGN_SMALL_HEIGHT));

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
    wideKeyFont: Math.floor((wideW - 2 * WIDE_KEY_PADDING) / ENTER_WIDTH),
    hintButton,
    allLettersButton,
    yellowHelpButton,
    shareButton,
    sign,
    signPadding: SIGN_PADDING,
    signFont: Math.floor(bigByWidth * signScale),
    signSmallFont: Math.floor(smallByWidth * signScale),
    reviewButton: reviewButtonIn({ x: play.x, y: keyboardTop, w: play.w, h: bottomY + keyH - keyboardTop }),
  };
}
