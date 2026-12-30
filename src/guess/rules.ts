/** Every Word Guess word has five letters. */
export const WORD_LENGTH = 5;
/** The board always shows six rows, like Wordle. */
export const VISIBLE_ROWS = 6;

/** Wordle's colors: right letter in the right spot, right letter in the wrong spot, not in the word. */
export type Mark = 'right' | 'present' | 'absent';
/** What a keyboard key shows: the best mark its letter has earned, or nothing yet. */
export type KeyState = Mark | 'unused';

/** One square of the row she's typing. Locked squares hold letters she already knows (carried down or hinted). */
export interface Square {
  letter: string;
  locked: boolean;
}

/**
 * A letter she found in the wrong spot and hasn't placed yet, with the squares it could still go in. Sure when it has
 * no square to spare: it must go in every one of them.
 */
export interface YellowLetter {
  letter: string;
  spots: number[];
  sure: boolean;
}

/** A yellow letter in a square's corner, or null for an empty corner. */
export type Corner = { letter: string; sure: boolean } | null;

export type EnterResult = 'incomplete' | 'notAWord' | 'guessed' | 'solved';

/** A letter she typed and the square it's in. It may have been there already: a green letter she typed again. */
interface TypedLetter {
  letter: string;
  at: number;
  alreadyThere: boolean;
}

const RANK: Record<KeyState, number> = { unused: 0, absent: 1, present: 2, right: 3 };

/**
 * Wordle's colors for a guess: right spots first, then wrong spots, but only as many times as the answer has
 * that letter; extra copies are absent.
 */
export function markGuess(guess: string, answer: string): Mark[] {
  const marks: Mark[] = Array.from({ length: guess.length }, (): Mark => 'absent');
  const unmatched = new Map<string, number>();
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === answer[i]) marks[i] = 'right';
    else unmatched.set(answer[i], (unmatched.get(answer[i]) ?? 0) + 1);
  }
  for (let i = 0; i < guess.length; i++) {
    const left = unmatched.get(guess[i]) ?? 0;
    if (marks[i] === 'right' || left === 0) continue;
    marks[i] = 'present';
    unmatched.set(guess[i], left - 1);
  }
  return marks;
}

/** A square has four corners for yellow letters. */
const CORNERS = 4;

/**
 * The yellow letters in each square's corners (top left, top right, bottom left, bottom right). Each letter keeps one
 * corner across the row; with more than four letters, each square fills its corners in turn.
 */
export function yellowCorners(yellow: readonly YellowLetter[]): Corner[][] {
  return Array.from({ length: WORD_LENGTH }, (_, i) => {
    const corners: Corner[] = Array.from({ length: CORNERS }, () => null);
    const here = yellow.filter(({ spots }) => spots.includes(i));
    const corner = ({ letter, sure }: YellowLetter): Corner => ({ letter, sure });
    if (yellow.length <= CORNERS) {
      for (const item of here) corners[yellow.indexOf(item)] = corner(item);
    } else {
      here.slice(0, CORNERS).forEach((item, c) => (corners[c] = corner(item)));
    }
    return corners;
  });
}

/** The first checked guess the board shows: it shows the last five guesses and the row she's typing. */
export function firstVisibleGuess(guessCount: number): number {
  return Math.max(0, guessCount - (VISIBLE_ROWS - 1));
}

/** One word of Word Guess: her checked guesses, hinted squares and the row she's typing. No screen code. */
export class GuessGame {
  private readonly checked: string[];
  private hints: number[];
  private current: Square[] = [];
  /** The letters she typed in this row, left to right: `settled` ones stay where they are, then those in `typed`. */
  private placed: TypedLetter[] = [];
  private settled: TypedLetter[] = [];
  private typed = '';

  constructor(
    readonly answer: string,
    guesses: readonly string[],
    hinted: readonly number[],
    private readonly isAccepted: (word: string) => boolean,
  ) {
    this.checked = [...guesses];
    this.hints = [...new Set(hinted)].filter((i) => i >= 0 && i < WORD_LENGTH).sort((a, b) => a - b);
    this.settle([]);
  }

  get guesses(): readonly string[] {
    return this.checked;
  }

  get hinted(): readonly number[] {
    return this.hints;
  }

  get row(): readonly Square[] {
    return this.current;
  }

  /** She typed the winning word herself. */
  get solvedByGuess(): boolean {
    return this.checked.length > 0 && this.checked[this.checked.length - 1] === this.answer;
  }

  /** Solved by typing the word, or by knowing every letter. */
  get solved(): boolean {
    return this.solvedByGuess || this.known().length === WORD_LENGTH;
  }

  /** Nothing guessed, hinted or typed yet. */
  get untouched(): boolean {
    return this.checked.length === 0 && this.hints.length === 0 && this.current.every((square) => square.letter === '');
  }

  /** Squares whose letter she knows: right-spot letters from any guess, and hinted squares. */
  known(): number[] {
    const known = new Set(this.hints);
    for (const guess of this.checked) {
      for (let i = 0; i < WORD_LENGTH; i++) if (guess[i] === this.answer[i]) known.add(i);
    }
    return [...known].sort((a, b) => a - b);
  }

  marks(guess: string): Mark[] {
    return markGuess(guess, this.answer);
  }

  /** The best each letter has earned (right over present over absent). Hinted letters count as right. */
  keyStates(): Map<string, KeyState> {
    const states = new Map<string, KeyState>();
    const raise = (letter: string, state: KeyState) => {
      if (RANK[state] > RANK[states.get(letter) ?? 'unused']) states.set(letter, state);
    };
    for (const guess of this.checked) markGuess(guess, this.answer).forEach((mark, i) => raise(guess[i], mark));
    for (const i of this.hints) raise(this.answer[i], 'right');
    return states;
  }

  /**
   * Letters she found in the wrong spot and hasn't placed yet, in the order she found them, each with the squares
   * it could still go in: not a square she knows, not one where she already tried it, and not one a sure letter must
   * go in (which can make another letter sure).
   */
  yellowLetters(): YellowLetter[] {
    const known = new Set(this.known());
    const found: string[] = [];
    /** The fewest copies of each letter the answer has, from her best guess. */
    const copies = new Map<string, number>();
    const tried = new Map<string, Set<number>>();
    for (const guess of this.checked) {
      const inWord = new Map<string, number>();
      markGuess(guess, this.answer).forEach((mark, i) => {
        const letter = guess[i];
        if (mark === 'present' && !found.includes(letter)) found.push(letter);
        if (mark !== 'absent') inWord.set(letter, (inWord.get(letter) ?? 0) + 1);
        if (mark !== 'right') tried.set(letter, (tried.get(letter) ?? new Set()).add(i));
      });
      for (const [letter, count] of inWord) copies.set(letter, Math.max(copies.get(letter) ?? 0, count));
    }
    const placed = (letter: string) => [...known].filter((i) => this.answer[i] === letter).length;
    const yellow = found
      .map((letter) => ({ letter, needed: (copies.get(letter) ?? 0) - placed(letter) }))
      .filter(({ needed }) => needed > 0)
      .map(({ letter, needed }) => ({
        letter,
        needed,
        spots: Array.from({ length: WORD_LENGTH }, (_, i) => i).filter((i) => !known.has(i) && !tried.get(letter)?.has(i)),
      }));
    const isSure = ({ spots, needed }: { spots: number[]; needed: number }) => spots.length <= needed;
    for (let changed = true; changed; ) {
      changed = false;
      const taken = new Set(yellow.filter(isSure).flatMap(({ spots }) => spots));
      for (const item of yellow) {
        if (isSure(item)) continue;
        const spots = item.spots.filter((i) => !taken.has(i));
        // Never down to nothing: her guesses always leave each letter somewhere to go.
        if (spots.length === item.spots.length || spots.length === 0) continue;
        item.spots = spots;
        changed = true;
      }
    }
    return yellow.map((item) => ({ letter: item.letter, spots: item.spots, sure: isSure(item) }));
  }

  /** The square her next letter goes in, or -1 if the row is full. */
  nextSquare(): number {
    return this.current.findIndex((square) => !square.locked && square.letter === '');
  }

  /** Every square has a letter: time for Enter. */
  get full(): boolean {
    return this.current.every((square) => square.letter !== '');
  }

  /**
   * Types a letter: into the next empty square, or, if it's the green letter she has just reached, nowhere new, as she
   * is spelling the whole word. Gives the square it's in, or -1 if there's no room for it.
   *
   * A green letter's twin (the second L of HELLO) looks the same at first. If counting it as a letter of its own makes
   * a real word, that's what the row shows, until she types something that spells another one (GUESS, then GUEST).
   */
  type(letter: string): number {
    const typed = this.typed + letter;
    const ways = this.waysToType(this.settled, typed);
    const word = ways.find((way) => this.isWord(this.rowWith(way)));
    const way = word ?? ways[0];
    if (!way) return -1;
    // A stray extra letter never spoils a finished word.
    if (!word && this.isWord(this.current) && this.rowWith(way).every((square) => square.letter !== '')) return -1;
    this.typed = typed;
    this.show(way);
    return way[way.length - 1].at;
  }

  /** Removes the last letter she typed; never a locked one. False if there was none. */
  back(): boolean {
    let last = this.placed.length - 1;
    while (last >= 0 && this.placed[last].alreadyThere) last--;
    this.settle(this.placed.slice(0, Math.max(0, last)));
    return last >= 0;
  }

  /** Checks the row. An accepted word becomes a guess, and the next row starts with every known letter. */
  enter(): EnterResult {
    if (!this.full) return 'incomplete';
    if (!this.isWord(this.current)) return 'notAWord';
    const word = this.current.map((square) => square.letter).join('');
    this.checked.push(word);
    this.settle([]);
    return word === this.answer ? 'solved' : 'guessed';
  }

  /**
   * Puts the right letter in the highlighted square, or, when the row is full, in the leftmost square she doesn't
   * know yet. Null if she knows every letter.
   */
  hint(): { position: number; solved: boolean } | null {
    const known = new Set(this.known());
    let position = this.nextSquare();
    for (let i = 0; i < WORD_LENGTH && position < 0; i++) if (!known.has(i)) position = i;
    if (position < 0) return null;
    this.hints = [...this.hints, position].sort((a, b) => a - b);
    this.settle(this.placed.filter(({ at }) => at !== position));
    return { position, solved: this.known().length === WORD_LENGTH };
  }

  /** Every way to type `letters` after the ones in `placed`, best first: a green letter is taken as already there. */
  private waysToType(placed: TypedLetter[], letters: string): TypedLetter[][] {
    if (letters === '') return [placed];
    const [letter, rest] = [letters[0], letters.slice(1)];
    const known = new Set(this.known());
    const ways: TypedLetter[][] = [];
    const put = (at: number, alreadyThere: boolean) => ways.push(...this.waysToType([...placed, { letter, at, alreadyThere }], rest));
    let at = placed.length > 0 ? placed[placed.length - 1].at + 1 : 0;
    for (; at < WORD_LENGTH && known.has(at); at++) if (this.answer[at] === letter) put(at, true);
    if (at < WORD_LENGTH) put(at, false);
    return ways;
  }

  /** The letters she knows, already filled in, with these typed ones between them. */
  private rowWith(placed: readonly TypedLetter[]): Square[] {
    const known = new Set(this.known());
    return Array.from({ length: WORD_LENGTH }, (_, i) =>
      known.has(i)
        ? { letter: this.answer[i], locked: true }
        : { letter: placed.find(({ at }) => at === i)?.letter ?? '', locked: false },
    );
  }

  private show(placed: TypedLetter[]): void {
    this.placed = placed;
    this.current = this.rowWith(placed);
  }

  /** Shows these letters and keeps them where they are, whatever she types next. */
  private settle(placed: TypedLetter[]): void {
    this.settled = placed;
    this.typed = '';
    this.show(placed);
  }

  /** The row spells a word she may use. The answer always counts, even if it isn't on the list. */
  private isWord(row: readonly Square[]): boolean {
    const word = row.map((square) => square.letter).join('');
    return word === this.answer || (word.length === WORD_LENGTH && this.isAccepted(word));
  }
}
