/** Every safe zone is at least about an inch wide... */
export const SAFE_ZONE_MIN = 130;
/** ...and the side a thumb rests on grows to about 1.5 inches where there's room. */
export const SAFE_ZONE_THUMB = 200;

/** Which side a thumb rests on while she plays (set on the settings page). */
export const THUMBS = ['left', 'right', 'none'] as const;
export type Thumb = (typeof THUMBS)[number];
/** Play-area width needed for a Hard Word Circle puzzle at the smallest allowed tile and slot sizes. */
const MIN_PLAY_WIDTH = 760;
/** Space between the play area and the safe zones and screen edges. */
export const MARGIN = 16;

/** The Games and Clock buttons: this tall, which every game has clear at the top right... */
const CORNER_HEIGHT = 84;
/** Space between them. */
const CORNER_GAP = 12;
/** ...and together as wide as Word Circle, the tightest there, can spare beside its Extra words. */
const CORNER_SHARE = 0.55;
const CORNER_KEEP = 216;
/** Their words' widest font, and the words' widths in font sizes. "Games" is the longer, so its button is wider. */
const CORNER_FONT_MAX = 40;
const GAMES_WIDTH = 3.25;
const TIME_WIDTH = 2.38;
/**
 * A corner button's 3 px borders and the air at the sides (blurred, a word any closer to its border runs into it), with
 * up to this much more where there's room; and the borders and air above and below, with the icon's gap.
 */
const CORNER_EDGES = 18;
const CORNER_AIR_MAX = 8;
const CORNER_EDGES_Y = 12;
const CORNER_ICON_MAX = 40;
const NEXT_WIDTH = 420;
const NEXT_HEIGHT = 100;
const CARD_PADDING = 24;
const CLOSE_WIDTH = 360;
const CLOSE_HEIGHT = 100;
const SHARE_WIDTH = 290;
const NEXT_WORD_WIDTH = 400;
const PAIR_GAP = 24;
/** The card's Back to puzzle and Your stats buttons sit in a smaller row above Next. */
const BACK_WIDTH = 340;
const CARD_STATS_WIDTH = 260;
const SMALL_HEIGHT = 84;
const ROW_GAP = 16;
/** The Games pop-up's cards sit two by two. */
const GAME_COLUMNS = 2;
const GAME_CARD_GAP = 20;
/** From a game card's outer edge to what's on it: its border (10 px on the one she's in) and a little air. */
const GAME_CARD_EDGE = 20;
const GAME_CARD_EDGE_Y = 14;
/** Between a game's picture and its name; half that above "Today's Wordle". */
const GAME_PICTURE_GAP = 14;
/** The name's font size as a share of the card's inside width: big, and still leaves about a third for the picture. */
const GAME_NAME_SHARE = 0.219;
/** Widths in font sizes: "Guess", the widest word of the two-line names, and "Today's Wordle" with its padding. */
const GAME_NAME_WIDTH = 2.91;
const GAME_NOTE_WIDTH = 7.95;
const GAME_NOTE_BORDERS = 10;
/** On a short screen the name gives way so "Today's Wordle" is at least this share of its size. */
const GAME_NOTE_SHARE = 0.45;
/** Every game's Hint button sits in the top-left corner of the play area, at this size... */
const HINT_WIDTH = 130;
const HINT_HEIGHT = 96;
/** The help bubble under Hint: two lines of 28 px with room for its padding, and the gap its arrow points through. */
const HELP_WIDTH = 460;
const HELP_HEIGHT = 120;
const HELP_GAP = 18;
/** ...and every game with levels has Easy, Medium and Hard in a row at the bottom left. Three fit beside Word
 * Circle's letter circle on the narrowest iPad. */
const LEVEL_WIDTH = 100;
const LEVEL_HEIGHT = 64;
const LEVEL_GAP = 8;
const LEVEL_COUNT = 3;
/** The Games pop-up's cards start below its title, this far down the card. */
const GAME_CARDS_TOP = 0.13;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What every game shares: the safe zones, the play area, the top-right buttons and the pop-up cards. */
export interface FrameLayout {
  width: number;
  height: number;
  safeZoneLeft: number;
  safeZoneRight: number;
  /** The space between the safe zones, inside the margins. Games draw only in here. */
  play: Rect;
  gamesButton: Rect;
  clockButton: Rect;
  /** Everything in the top-right corner; games keep clear of it. */
  corner: Rect;
  /** The font size of "Games" and "Time", and the size of the icons above them. */
  cornerFont: number;
  cornerIcon: number;
  /** Hint, in the same place in every game. */
  hintButton: Rect;
  /** The help bubble that points up at Hint after a quiet minute, in the same place in every game. */
  helpBubble: Rect;
  /** Easy, Medium and Hard, in the same place in every game that has levels. */
  levelButtons: Rect[];
  /** The "Well done!" card and the pop-ups fill almost the whole screen so their text can be as big as possible. */
  card: Rect;
  /** A card's single button (Next puzzle). */
  nextButton: Rect;
  /** A card's Share and Next word buttons, side by side. */
  shareButton: Rect;
  nextWordButton: Rect;
  /** The card's Back to puzzle and Your stats buttons, side by side above Next. */
  backButton: Rect;
  cardStatsButton: Rect;
  /** The pop-ups' Close button. */
  closeButton: Rect;
  /** One big card per game in the Games pop-up, two by two. */
  gameCards: Rect[];
  /** What's on those cards. */
  gameCardSizes: GameCardSizes;
}

/** Font and picture sizes on the Games pop-up's cards, so everything is as big as fits. */
export interface GameCardSizes {
  /** From a card's outer edge to what's on it, at the sides and at the top and bottom. */
  edge: number;
  edgeY: number;
  /** Between the picture and the name. */
  gap: number;
  /** Two-word names go over two lines. */
  nameFont: number;
  /** "Today's Wordle", under the name. */
  noteFont: number;
  /** The width (and height) of a picture beside a two-word name... */
  picture: number;
  /** ...and the width of one above a one-word name (Jigsaw), 4 wide to 3 tall. */
  tallPicture: number;
}

export function computeFrameLayout(width: number, height: number, gameCount = 2, thumb: Thumb = 'left'): FrameLayout {
  const wide = Math.min(SAFE_ZONE_THUMB, Math.max(SAFE_ZONE_MIN, width - SAFE_ZONE_MIN - MIN_PLAY_WIDTH));
  const safeZoneLeft = thumb === 'left' ? wide : SAFE_ZONE_MIN;
  const safeZoneRight = thumb === 'right' ? wide : SAFE_ZONE_MIN;
  const play: Rect = {
    x: safeZoneLeft + MARGIN,
    y: MARGIN,
    w: width - safeZoneLeft - safeZoneRight - 2 * MARGIN,
    h: height - 2 * MARGIN,
  };
  const cornerWords = play.w * CORNER_SHARE - CORNER_KEEP - CORNER_GAP - 2 * CORNER_EDGES;
  const cornerFont = Math.floor(Math.min(CORNER_FONT_MAX, cornerWords / (GAMES_WIDTH + TIME_WIDTH)));
  const cornerIcon = Math.floor(Math.min(CORNER_ICON_MAX, CORNER_HEIGHT - CORNER_EDGES_Y - cornerFont * 1.05));
  const cornerAir = Math.min(CORNER_AIR_MAX, Math.floor((cornerWords - cornerFont * (GAMES_WIDTH + TIME_WIDTH)) / 2));
  const clockWidth = Math.floor(cornerFont * TIME_WIDTH) + CORNER_EDGES + cornerAir;
  const gamesWidth = Math.floor(cornerFont * GAMES_WIDTH) + CORNER_EDGES + cornerAir;
  const clockButton: Rect = { x: play.x + play.w - clockWidth, y: MARGIN, w: clockWidth, h: CORNER_HEIGHT };
  const gamesButton: Rect = { x: clockButton.x - CORNER_GAP - gamesWidth, y: MARGIN, w: gamesWidth, h: CORNER_HEIGHT };
  const corner: Rect = { x: gamesButton.x, y: MARGIN, w: clockButton.x + clockButton.w - gamesButton.x, h: CORNER_HEIGHT };
  const hintButton: Rect = { x: play.x, y: play.y, w: HINT_WIDTH, h: HINT_HEIGHT };
  const helpBubble: Rect = { x: play.x, y: hintButton.y + hintButton.h + HELP_GAP, w: Math.min(HELP_WIDTH, play.w), h: HELP_HEIGHT };
  const levelButtons: Rect[] = Array.from({ length: LEVEL_COUNT }, (_, i) => ({
    x: play.x + i * (LEVEL_WIDTH + LEVEL_GAP),
    y: play.y + play.h - LEVEL_HEIGHT,
    w: LEVEL_WIDTH,
    h: LEVEL_HEIGHT,
  }));
  const card: Rect = { x: MARGIN, y: MARGIN, w: width - 2 * MARGIN, h: height - 2 * MARGIN };
  const playCenter = play.x + play.w / 2;
  const nextButton: Rect = {
    x: width / 2 - NEXT_WIDTH / 2,
    y: card.y + card.h - CARD_PADDING - NEXT_HEIGHT,
    w: NEXT_WIDTH,
    h: NEXT_HEIGHT,
  };
  const pairLeft = playCenter - (SHARE_WIDTH + PAIR_GAP + NEXT_WORD_WIDTH) / 2;
  const shareButton: Rect = { x: pairLeft, y: nextButton.y, w: SHARE_WIDTH, h: NEXT_HEIGHT };
  const nextWordButton: Rect = { x: pairLeft + SHARE_WIDTH + PAIR_GAP, y: nextButton.y, w: NEXT_WORD_WIDTH, h: NEXT_HEIGHT };
  const smallLeft = playCenter - (BACK_WIDTH + PAIR_GAP + CARD_STATS_WIDTH) / 2;
  const smallY = nextButton.y - ROW_GAP - SMALL_HEIGHT;
  const backButton: Rect = { x: smallLeft, y: smallY, w: BACK_WIDTH, h: SMALL_HEIGHT };
  const cardStatsButton: Rect = { x: smallLeft + BACK_WIDTH + PAIR_GAP, y: smallY, w: CARD_STATS_WIDTH, h: SMALL_HEIGHT };
  const closeButton: Rect = {
    x: width / 2 - CLOSE_WIDTH / 2,
    y: card.y + card.h - CARD_PADDING - CLOSE_HEIGHT,
    w: CLOSE_WIDTH,
    h: CLOSE_HEIGHT,
  };
  const { gameCards, gameCardSizes } = computeGameCards(play, card.y + card.h * GAME_CARDS_TOP, shareButton.y - ROW_GAP, gameCount);
  return {
    width,
    height,
    safeZoneLeft,
    safeZoneRight,
    play,
    gamesButton,
    clockButton,
    corner,
    cornerFont,
    cornerIcon,
    hintButton,
    helpBubble,
    levelButtons,
    card,
    nextButton,
    shareButton,
    nextWordButton,
    backButton,
    cardStatsButton,
    closeButton,
    gameCards,
    gameCardSizes,
  };
}

/** The Games pop-up's cards, two by two between `top` and `bottom`: the same size however many games there are. */
function computeGameCards(play: Rect, top: number, bottom: number, count: number): Pick<FrameLayout, 'gameCards' | 'gameCardSizes'> {
  const w = (play.w - (GAME_COLUMNS - 1) * GAME_CARD_GAP) / GAME_COLUMNS;
  const h = (bottom - top - GAME_CARD_GAP) / 2;
  const rows = Math.ceil(count / GAME_COLUMNS);
  const firstY = top + (bottom - top - rows * h - (rows - 1) * GAME_CARD_GAP) / 2;
  const gameCards = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / GAME_COLUMNS);
    // A card with a row to itself sits in the middle of it.
    const alone = i === count - 1 && i % GAME_COLUMNS === 0;
    const x = alone ? play.x + (play.w - w) / 2 : play.x + (i % GAME_COLUMNS) * (w + GAME_CARD_GAP);
    return { x, y: firstY + row * (h + GAME_CARD_GAP), w, h };
  });

  const inside = { w: w - 2 * GAME_CARD_EDGE, h: h - 2 * GAME_CARD_EDGE_Y };
  const gap = GAME_PICTURE_GAP;
  const nameByHeight = (inside.h - gap / 2 - GAME_NOTE_BORDERS) / (2 + 1.2 * GAME_NOTE_SHARE);
  const nameFont = Math.floor(Math.min(inside.w * GAME_NAME_SHARE, nameByHeight));
  const noteByWidth = (inside.w - GAME_NOTE_BORDERS) / GAME_NOTE_WIDTH;
  const noteByHeight = (inside.h - 2 * nameFont - gap / 2 - GAME_NOTE_BORDERS) / 1.2;
  return {
    gameCards,
    gameCardSizes: {
      edge: GAME_CARD_EDGE,
      edgeY: GAME_CARD_EDGE_Y,
      gap,
      nameFont,
      noteFont: Math.floor(Math.min(noteByWidth, noteByHeight)),
      picture: Math.floor(Math.min(inside.w - gap - nameFont * GAME_NAME_WIDTH, 2 * nameFont)),
      tallPicture: Math.floor(Math.min(inside.w, ((inside.h - nameFont * 1.1 - gap / 2) * 4) / 3)),
    },
  };
}

/**
 * Where Next goes while she looks back at a finished puzzle: as big as the card's Next button, centered over `area`
 * (the part of the game she no longer needs, like the letters she played with), and no bigger than it.
 */
export function reviewButtonIn(area: Rect): Rect {
  const w = Math.min(NEXT_WIDTH, area.w);
  const h = Math.min(NEXT_HEIGHT, area.h);
  return { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h };
}
