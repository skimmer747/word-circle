import { describe, expect, it } from 'vitest';
import words from '../src/data/guess-words.json';
import { GuessGame, firstVisibleGuess, markGuess, yellowCorners } from '../src/guess/rules';
import { acceptedChecker } from '../src/guess/words';

const ACCEPTED = new Set(['stare', 'crane', 'pious', 'eerie', 'slate', 'slave', 'tales', 'house']);
const game = (answer = 'slate', guesses: string[] = [], hinted: number[] = []) =>
  new GuessGame(answer, guesses, hinted, (word) => ACCEPTED.has(word));
const letters = (g: GuessGame) => g.row.map((square) => square.letter || '_').join('');
const typeWord = (g: GuessGame, word: string) => [...word].forEach((letter) => g.type(letter));

describe('coloring a guess', () => {
  it('marks right, wrong-spot and missing letters', () => {
    expect(markGuess('stare', 'slate')).toEqual(['right', 'present', 'right', 'absent', 'right']);
  });

  it('marks every letter right for the answer', () => {
    expect(markGuess('slate', 'slate')).toEqual(['right', 'right', 'right', 'right', 'right']);
  });

  it('colors only as many copies of a letter as the answer has', () => {
    expect(markGuess('eerie', 'crane')).toEqual(['absent', 'absent', 'present', 'absent', 'right']);
    expect(markGuess('speed', 'abide')).toEqual(['absent', 'absent', 'present', 'absent', 'present']);
  });

  it('marks right spots before wrong spots', () => {
    expect(markGuess('lolly', 'hello')).toEqual(['absent', 'present', 'right', 'right', 'absent']);
  });
});

describe('typing', () => {
  it('fills the row left to right and stops when it is full', () => {
    const g = game();
    typeWord(g, 'sta');
    expect(letters(g)).toBe('sta__');
    expect(g.nextSquare()).toBe(3);
    typeWord(g, 're');
    expect(g.type('x')).toBe(-1);
    expect(letters(g)).toBe('stare');
    expect(g.nextSquare()).toBe(-1);
  });

  it('Back removes the last letter she typed', () => {
    const g = game();
    typeWord(g, 'st');
    expect(g.back()).toBe(true);
    expect(letters(g)).toBe('s____');
    expect(g.back()).toBe(true);
    expect(g.back()).toBe(false);
  });
});

describe('checking a row', () => {
  it('says the row is incomplete when it is not full, and keeps her letters', () => {
    const g = game();
    typeWord(g, 'sta');
    expect(g.enter()).toBe('incomplete');
    expect(letters(g)).toBe('sta__');
  });

  it('keeps her letters when the word is not on the list', () => {
    const g = game();
    typeWord(g, 'staxe');
    expect(g.enter()).toBe('notAWord');
    expect(letters(g)).toBe('staxe');
    expect(g.guesses).toEqual([]);
  });

  it('makes an accepted word a guess and starts the next row with right-spot letters locked', () => {
    const g = game();
    typeWord(g, 'stare');
    expect(g.enter()).toBe('guessed');
    expect(g.guesses).toEqual(['stare']);
    expect(letters(g)).toBe('s_a_e');
    expect(g.row.map((square) => square.locked)).toEqual([true, false, true, false, true]);
  });

  it('types and erases around locked letters', () => {
    const g = game('slate', ['stare']);
    typeWord(g, 'lt');
    expect(letters(g)).toBe('slate');
    g.back();
    expect(letters(g)).toBe('sla_e');
    g.back();
    expect(letters(g)).toBe('s_a_e');
    expect(g.back()).toBe(false);
  });

  it('is solved when she types the answer', () => {
    const g = game('slate', ['stare']);
    typeWord(g, 'lt');
    expect(g.enter()).toBe('solved');
    expect(g.solved).toBe(true);
    expect(g.solvedByGuess).toBe(true);
  });

  it('accepts the answer even if it is not on the list', () => {
    const g = game('zesty');
    typeWord(g, 'zesty');
    expect(g.enter()).toBe('solved');
  });
});

describe('what she knows', () => {
  it('knows right-spot letters from every guess, and hinted squares', () => {
    expect(game('slate', ['stare', 'tales'], [1]).known()).toEqual([0, 1, 2, 4]);
  });

  it('gives each key the best color it has earned', () => {
    const keys = game('slate', ['pious', 'stare']).keyStates();
    expect(keys.get('s')).toBe('right');
    expect(keys.get('t')).toBe('present');
    expect(keys.get('r')).toBe('absent');
    expect(keys.get('p')).toBe('absent');
    expect(keys.get('l')).toBeUndefined();
  });

  it('counts hinted letters as right', () => {
    expect(game('slate', [], [1]).keyStates().get('l')).toBe('right');
  });

  it('never marks a letter in the word as missing', () => {
    expect(game('crane', ['eerie']).keyStates().get('e')).toBe('right');
  });

  it('is untouched until she types, guesses or takes a hint', () => {
    expect(game().untouched).toBe(true);
    const typed = game();
    typed.type('s');
    expect(typed.untouched).toBe(false);
    expect(game('slate', ['stare']).untouched).toBe(false);
    expect(game('slate', [], [0]).untouched).toBe(false);
  });
});

describe('where her yellow letters can go', () => {
  it('lists each wrong-spot letter with the squares she does not know and has not tried it in', () => {
    expect(game('house', ['pious']).yellowLetters()[0]).toEqual({ letter: 'o', spots: [0, 1, 3, 4], sure: false });
  });

  it('keeps the order she found them in', () => {
    expect(game('house', ['pious']).yellowLetters()).toEqual([
      { letter: 'o', spots: [0, 1, 3, 4], sure: false },
      { letter: 'u', spots: [0, 1, 2, 4], sure: false },
      { letter: 's', spots: [0, 1, 2, 3], sure: false },
    ]);
  });

  it('is sure of a letter with only one square left', () => {
    expect(game('slate', ['stare']).yellowLetters()).toEqual([{ letter: 't', spots: [3], sure: true }]);
  });

  it("keeps the other letters out of a sure letter's square, which can make them sure too", () => {
    expect(game('slate', ['stare', 'tales']).yellowLetters()).toEqual([
      { letter: 't', spots: [3], sure: true },
      { letter: 'l', spots: [1], sure: true },
    ]);
  });

  it('drops a letter once she knows its square, and keeps the others out of that square', () => {
    expect(game('house', ['pious'], [1]).yellowLetters()).toEqual([
      { letter: 'u', spots: [0, 2, 4], sure: false },
      { letter: 's', spots: [0, 2, 3], sure: false },
    ]);
  });

  it('leaves out squares where a copy was not in the word', () => {
    expect(game('abide', ['speed']).yellowLetters()).toEqual([
      { letter: 'e', spots: [0, 1, 4], sure: false },
      { letter: 'd', spots: [0, 1, 2, 3], sure: false },
    ]);
  });

  it('keeps a letter with a second copy to place after she finds the first', () => {
    expect(game('eerie', ['heeds']).yellowLetters()).toEqual([{ letter: 'e', spots: [0, 3, 4], sure: false }]);
  });

  it('has none before she finds a wrong-spot letter', () => {
    expect(game().yellowLetters()).toEqual([]);
    expect(game('slate', ['crane']).yellowLetters()).toEqual([]);
  });
});

describe("the yellow letters in each square's corners", () => {
  /** A corner as text: its letter, in capitals when it's sure, or '' for none. */
  const shown = (corners: ReturnType<typeof yellowCorners>) =>
    corners.map((square) => square.map((corner) => (corner ? (corner.sure ? corner.letter.toUpperCase() : corner.letter) : '')));
  const blank = ['', '', '', ''];
  const maybe = (letter: string, spots: number[]) => ({ letter, spots, sure: false });

  it('gives each letter the same corner in every square it can go in', () => {
    expect(shown(yellowCorners(game('house', ['pious']).yellowLetters()))).toEqual([
      ['o', 'u', 's', ''],
      ['o', 'u', 's', ''],
      ['', 'u', 's', ''],
      ['o', '', 's', ''],
      ['o', 'u', '', ''],
    ]);
  });

  it('marks a sure letter in its one square', () => {
    expect(shown(yellowCorners(game('slate', ['stare', 'tales']).yellowLetters()))).toEqual([blank, ['', 'L', '', ''], blank, ['T', '', '', ''], blank]);
  });

  it('leaves every corner empty with no yellow letters', () => {
    expect(shown(yellowCorners([]))).toEqual([blank, blank, blank, blank, blank]);
  });

  it('fills the corners in turn when there are more than four letters', () => {
    const yellow = [maybe('a', [0, 1]), maybe('b', [1]), maybe('c', [0, 1]), maybe('d', [1]), maybe('e', [0, 1])];
    expect(shown(yellowCorners(yellow)).slice(0, 2)).toEqual([
      ['a', 'c', 'e', ''],
      ['a', 'b', 'c', 'd'],
    ]);
  });
});

describe('hints', () => {
  it('fills the highlighted square, and locks it', () => {
    const g = game('slate', ['stare']);
    expect(g.hint()).toEqual({ position: 1, solved: false });
    expect(letters(g)).toBe('sla_e');
    expect(g.row[1].locked).toBe(true);
    expect(g.hinted).toEqual([1]);
  });

  it('fills the highlighted square after letters she typed, keeping them', () => {
    const g = game('slate');
    typeWord(g, 'xy');
    expect(g.hint()).toEqual({ position: 2, solved: false });
    expect(letters(g)).toBe('xya__');
    expect(g.hinted).toEqual([2]);
  });

  it('skips past locked squares to the highlighted one', () => {
    const g = game('slate', ['stare']);
    typeWord(g, 'x');
    expect(g.hint()).toEqual({ position: 3, solved: false });
    expect(letters(g)).toBe('sxate');
  });

  it('when the row is full, replaces her letter in the leftmost square she does not know and keeps her others', () => {
    const g = game('slate', ['stare']);
    typeWord(g, 'xy');
    expect(letters(g)).toBe('sxaye');
    g.hint();
    expect(letters(g)).toBe('slaye');
  });

  it('carries hinted letters down to the next row', () => {
    const g = game('slate', ['stare']);
    g.hint();
    typeWord(g, 'v');
    expect(g.enter()).toBe('guessed');
    expect(letters(g)).toBe('sla_e');
  });

  it('solves the word when the last unknown letter is hinted', () => {
    const g = game('slate', ['stare'], [1]);
    expect(g.hint()).toEqual({ position: 3, solved: true });
    expect(g.solved).toBe(true);
    expect(g.solvedByGuess).toBe(false);
  });

  it('has nothing to give once the word is solved', () => {
    expect(game('slate', ['slate']).hint()).toBeNull();
  });
});

describe("the board's six rows", () => {
  it('shows from the first guess until she has more than five', () => {
    expect([0, 1, 5].map(firstVisibleGuess)).toEqual([0, 0, 0]);
    expect([6, 9].map(firstVisibleGuess)).toEqual([1, 4]);
  });
});

describe('a full row', () => {
  it('is full once every square has a letter, and not after Back', () => {
    const game = new GuessGame('crane', [], [], () => true);
    for (const letter of 'star') game.type(letter);
    expect(game.full).toBe(false);
    game.type('e');
    expect(game.full).toBe(true);
    game.back();
    expect(game.full).toBe(false);
  });
});

describe('typing a letter that is already filled in', () => {
  const isAccepted = acceptedChecker(words);
  /** `known` is the squares already green, e.g. '__a__' for the A in GRAIN. */
  const start = (answer: string, known: string) =>
    new GuessGame(answer, [], [...known].flatMap((letter, i) => (letter === '_' ? [] : [i])), isAccepted);
  /** What the row shows after each letter. */
  const steps = (g: GuessGame, typed: string) => [...typed].map((letter) => (g.type(letter), letters(g)));

  it("doesn't double a green letter when she types the whole word", () => {
    expect(steps(start('grain', '__a__'), 'grain')).toEqual(['g_a__', 'gra__', 'gra__', 'grai_', 'grain']);
    expect(steps(start('crane', 'c_a_e'), 'crane')).toEqual(['c_a_e', 'cra_e', 'cra_e', 'crane', 'crane']);
  });

  it('works when she starts at the orange square and then types the rest of the word', () => {
    expect(steps(start('crane', 'c_a__'), 'rane').at(-1)).toBe('crane');
  });

  it('says where the letter went, or where it already was', () => {
    const g = start('grain', '__a__');
    expect([...'grain'].map((letter) => g.type(letter))).toEqual([0, 1, 2, 3, 4]);
    expect(g.type('s')).toBe(-1);
  });

  it('still puts in a real double letter, whether she types it once or twice', () => {
    expect(steps(start('hello', '__l__'), 'hello').at(-1)).toBe('hello');
    expect(steps(start('hello', '__l__'), 'helo').at(-1)).toBe('hello');
    expect(steps(start('guess', '___s_'), 'gues').at(-1)).toBe('guess');
    expect(steps(start('guess', '___s_'), 'guess').at(-1)).toBe('guess');
  });

  it('changes a double letter it guessed at when she goes on to spell another word', () => {
    expect(steps(start('guest', '___s_'), 'guest')).toEqual(['g__s_', 'gu_s_', 'gues_', 'guess', 'guest']);
  });

  it('keeps a finished word when an extra letter is tapped by mistake', () => {
    expect(steps(start('guess', '___s_'), 'guesq').at(-1)).toBe('guess');
    expect(steps(start('grain', '__a__'), 'grinx').at(-1)).toBe('grain');
  });

  it('Back takes away one letter she can see each time, and typing carries on from there', () => {
    const g = start('grain', '__a__');
    steps(g, 'grai');
    expect([g.back(), letters(g)]).toEqual([true, 'gra__']);
    expect(steps(g, 'in')).toEqual(['grai_', 'grain']);
    g.back();
    g.back();
    expect([g.back(), letters(g)]).toEqual([true, 'g_a__']);
    expect(steps(g, 'rain').at(-1)).toBe('grain');
  });

  it('Back undoes a double letter it guessed at, one letter at a time', () => {
    const g = start('hello', '__l__');
    steps(g, 'helo');
    g.back();
    expect(letters(g)).toBe('hell_');
    g.back();
    expect(letters(g)).toBe('hel__');
  });

  it("doesn't double a letter she has just been given by Hint", () => {
    const g = start('grain', '_____');
    steps(g, 'gr');
    g.hint();
    expect(steps(g, 'ain')).toEqual(['gra__', 'grai_', 'grain']);
  });

  it('gets every answer right, whichever letters are green, typed whole or only the missing letters', () => {
    const wrong: string[] = [];
    for (const answer of words.answers) {
      for (let pattern = 1; pattern < 31; pattern++) {
        const green = [0, 1, 2, 3, 4].filter((i) => pattern & (1 << i));
        for (const typed of [answer, [...answer].filter((_, i) => !green.includes(i)).join('')]) {
          const g = new GuessGame(answer, [], green, isAccepted);
          typeWord(g, typed);
          if (letters(g) !== answer) wrong.push(`${answer} with ${green} green, typing ${typed}: ${letters(g)}`);
        }
      }
    }
    expect(wrong.slice(0, 5)).toEqual([]);
  });
});
