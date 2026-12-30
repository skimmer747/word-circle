import { GAME_TITLES, type FrameHost, type GameScreen, type GameSummary, type GameTargets } from '../frame/games';
import type { FrameLayout } from '../frame/layout';
import type { CelebrationCard, NoticeCard } from '../frame/view';
import { NOTHING_AVOIDED, type AvoidCheck } from '../shared/avoid';
import { dayKey } from '../shared/days';
import type { KeyValueStore } from '../shared/store';
import { PlayTimer } from '../shared/timer';
import { guessRecord } from '../stats/records';
import { guessLines } from './celebration';
import { canShareToday, cachedDailyWords, dailyFor, finishWord, isTodaysWordle, markShared, refreshDailyWords, swapInDaily, type DailyWord } from './daily';
import { computeGuessLayout, type GuessLayout } from './layout';
import { firstVisibleGuess, GuessGame, VISIBLE_ROWS, yellowCorners } from './rules';
import { shareText } from './share';
import { loadSavedGuess, recordGuessSolve, saveSavedGuess, type SavedGuess } from './storage';
import { HINT_ICON } from '../ui/icons';
import { signFor } from './sign';
import { GuessView, type NextKey, type SquareView } from './view';
import { acceptedChecker, type GuessWords } from './words';

/** The "Well done!" card moves on by itself after this long... */
const CELEBRATION_MS = 15_000;
/** ...or this long on today's Wordle, to leave time for sharing. */
const DAILY_CELEBRATION_MS = 60_000;
/** How often to check for a new daily Wordle word. */
const DAILY_REFRESH_MS = 5 * 60_000;
/** A word she hasn't touched for this long can be set aside for today's Wordle while the app stays open. */
const LEFT_ALONE_MS = 10 * 60_000;
/** Shown before she starts today's Wordle. It waits for her: the word can arrive while nobody is looking. */
const REAL_WORDLE: NoticeCard = {
  title: "Today's REAL\nWordle",
  lines: ['The same word everyone is playing today.'],
  closeLabel: 'Start',
  stays: true,
  wordle: true,
};
/** What Hint says on today's Wordle, where there are no hints. */
const NO_HINTS: NoticeCard = {
  icon: HINT_ICON,
  title: "No hints on today's Wordle",
  lines: [
    'This is the real Wordle, the same word everyone is playing today.',
    "A hint would give the answer away, so they're off for this word.",
    'Hints are back with your practice words.',
  ],
};

export interface GuessOptions {
  /** Fetches daily-word.txt. */
  fetchDaily: () => Promise<string>;
  /** Opens the iPad's share sheet with the text (straight from her tap), true if she sent it; null if there is none. */
  share: ((text: string) => Promise<boolean>) | null;
  /** Words she should never see: never an answer (not even today's Wordle) and not accepted as guesses. */
  avoided?: AvoidCheck;
  /** The current time; tests can pass a fixed one. */
  now?: () => Date;
}

const emptyRow = (): SquareView[] => Array.from({ length: 5 }, () => ({ letter: '', look: 'empty' as const }));

/** Word Guess: Wordle in big print, with no losing, and the real daily Wordle word once a day. */
export class GuessScreen implements GameScreen {
  readonly id = 'guess';
  readonly title = GAME_TITLES.guess;
  /** True while a guess is coloring in, the rows are sliding, or she's celebrating. */
  busy = false;
  private host!: FrameHost;
  private saved!: SavedGuess;
  private game!: GuessGame;
  private view: GuessView | null = null;
  private layout: GuessLayout | null = null;
  private dailyWords: DailyWord[] = [];
  private allLetters = false;
  /** While the hint star flies: the word and square it's flying to (hidden until it lands), and how many guesses she had. */
  private hiddenHint: { game: GuessGame; guesses: number; position: number } | null = null;
  /** The last word Enter refused, so she's shown Back instead of Enter until she changes it. */
  private refused = '';
  private shown = false;
  /** When she last typed or used a hint; 0 once she has been away. */
  private lastPlayed = 0;
  /** Whether the page on screen is the real Wordle's, and the last day she was shown its card. */
  private realPage = false;
  private announced: string | null = null;
  private timer = new PlayTimer();
  private readonly isAccepted: (word: string) => boolean;
  private readonly avoided: AvoidCheck;
  private readonly now: () => Date;

  constructor(
    private readonly words: GuessWords,
    private readonly store: KeyValueStore,
    private readonly options: GuessOptions,
  ) {
    this.avoided = options.avoided ?? NOTHING_AVOIDED;
    const accepted = acceptedChecker(words);
    this.isAccepted = (word) => accepted(word) && !this.avoided(word);
    this.now = options.now ?? (() => new Date());
  }

  start(host: FrameHost): void {
    this.host = host;
    this.saved = loadSavedGuess(this.store, this.words, this.avoided);
    this.dailyWords = cachedDailyWords(this.store);
    this.saved = swapInDaily(this.saved, this.today()) ?? this.saved;
    this.loadWord();
    this.save();
    void this.refreshDaily();
    window.setInterval(() => {
      if (!document.hidden) void this.refreshDaily();
    }, DAILY_REFRESH_MS);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) void this.refreshDaily();
    });
  }

  render(layer: HTMLElement, frame: FrameLayout, animateIn: boolean): GameTargets {
    if (!this.view) this.view = new GuessView(layer);
    this.layout = computeGuessLayout(frame);
    const sign = signFor(this.saved, dayKey(this.now()), this.now());
    this.realPage = sign.real;
    this.view.render(
      this.layout,
      {
        rows: this.boardRows(),
        keys: this.game.keyStates(),
        allLetters: this.allLetters,
        yellowHelp: this.yellowHelp,
        nextKey: this.nextKey(),
        share: this.shareOffered(),
        sign,
      },
      animateIn,
    );
    return this.targets();
  }

  buttonTapped(id: string): void {
    if (this.busy) return;
    if (id.startsWith('key:') || id === 'hint') this.lastPlayed = Date.now();
    if (id.startsWith('key:')) this.key(id.slice('key:'.length));
    else if (id === 'hint') void this.hint();
    else if (id === 'all-letters') this.toggleAllLetters();
    else if (id === 'yellow-help') this.toggleYellowHelp();
    else if (id === 'share-today') this.shareToday();
  }

  buttonPressed(id: string): void {
    if (id.startsWith('key:')) this.view?.setPressed(id, true);
  }

  buttonReleased(id: string): void {
    if (id.startsWith('key:')) this.view?.setPressed(id, false);
  }

  pause(): void {
    this.timer.pause();
    this.shown = false;
    this.save();
  }

  resume(): void {
    this.timer.resume(performance.now());
    this.shown = true;
    if (this.busy) return;
    // She's back from another game, or has just opened the app: today's Wordle comes first, whatever she was on.
    this.lastPlayed = 0;
    if (this.bringInDaily()) this.host.redraw(true);
    // Yesterday's Wordle isn't today's any more.
    else if (this.realPage !== this.todaysWordle()) this.host.redraw(false);
    this.announceDaily();
  }

  activity(): void {
    this.timer.activity(performance.now());
  }

  /** For the frame's help bubble after a quiet minute. */
  help(): string | null {
    return this.busy || this.todaysWordle() ? null : 'Guess the word.';
  }

  setHintPulse(on: boolean): void {
    this.view?.setHintPulse(on);
  }

  summary(): GameSummary {
    return { solved: this.saved.stats.totalSolved };
  }

  /** "Today's Wordle is ready" in the Games pop-up until she has finished it. */
  note(): string | null {
    const today = this.today();
    return today && this.saved.dailyDone?.date !== today.date ? "Today's Wordle is ready" : null;
  }

  /** Today's Wordle, unless it's a word she should never see (then she gets list words, as with the blocklist). */
  private today(): DailyWord | null {
    const today = dailyFor(this.dailyWords, dayKey(this.now()));
    return today && !this.avoided(today.word) ? today : null;
  }

  private loadWord(): void {
    this.refused = '';
    this.game = new GuessGame(this.saved.word, this.saved.guesses, this.saved.hinted, this.isAccepted);
    this.allLetters = false;
    this.timer = new PlayTimer(this.saved.elapsedMs ?? 0);
    if (document.hidden) this.timer.pause();
    else this.timer.activity(performance.now());
  }

  private save(): void {
    this.saved = { ...this.saved, guesses: [...this.game.guesses], hinted: [...this.game.hinted], elapsedMs: this.timer.elapsedMs };
    saveSavedGuess(this.store, this.saved);
  }

  /** Puts today's Wordle ahead of her word, which is set aside if she has started it. False if there's nothing to bring in. */
  private bringInDaily(): boolean {
    this.save();
    const swapped = swapInDaily(this.saved, this.today());
    if (!swapped) return false;
    this.saved = swapped;
    this.loadWord();
    this.save();
    return true;
  }

  /** The card that says this is the real Wordle: once a day, before her first guess. */
  private announceDaily(): void {
    const day = dayKey(this.now());
    if (!this.shown || this.announced === day || !this.todaysWordle() || this.game.guesses.length > 0) return;
    if (this.host.notice(REAL_WORDLE)) this.announced = day;
  }

  /** Picks up a new daily word. It never takes a word away while she's playing it. */
  private async refreshDaily(): Promise<void> {
    const list = await refreshDailyWords(this.options.fetchDaily, this.store);
    if (!list) return;
    this.dailyWords = list;
    const playing = !this.game.untouched && Date.now() - this.lastPlayed < LEFT_ALONE_MS;
    if (this.busy || playing || !this.bringInDaily() || !this.shown) return;
    this.host.redraw(true);
    this.announceDaily();
  }

  private todaysWordle(): boolean {
    return isTodaysWordle(this.saved, dayKey(this.now()));
  }

  private shareOffered(): boolean {
    return this.options.share !== null && !this.todaysWordle() && canShareToday(this.saved, dayKey(this.now()));
  }

  private targets(): GameTargets {
    const layout = this.layout;
    if (!layout) return { tiles: [], buttons: [] };
    const states = this.game.keyStates();
    const keys = layout.keys.filter(({ id }) => this.allLetters || states.get(id.slice('key:'.length)) !== 'absent');
    const buttons = [
      ...keys.map(({ id, rect }) => ({ id, ...rect })),
      { id: 'hint', ...layout.hintButton },
      { id: 'all-letters', ...layout.allLettersButton },
      { id: 'yellow-help', ...layout.yellowHelpButton },
    ];
    if (this.shareOffered()) buttons.push({ id: 'share-today', ...layout.shareButton });
    return { tiles: [], buttons, reviewButton: layout.reviewButton };
  }

  /** The six rows on the board: the last checked guesses, the row she's typing, then empty rows. */
  private boardRows(): SquareView[][] {
    const { guesses } = this.game;
    const rows = guesses.slice(firstVisibleGuess(guesses.length)).map((guess) => this.guessRow(guess));
    if (!this.game.solved) rows.push(this.currentRow());
    while (rows.length < VISIBLE_ROWS) rows.push(emptyRow());
    return rows;
  }

  private guessRow(guess: string): SquareView[] {
    const marks = this.game.marks(guess);
    return [...guess].map((letter, i) => ({ letter, look: marks[i] }));
  }

  /** The row she's typing. With Yellow help on, squares she hasn't filled show the yellow letters that could go there in their corners. */
  private currentRow(): SquareView[] {
    const next = this.game.nextSquare();
    const hidden =
      this.hiddenHint?.game === this.game && this.hiddenHint.guesses === this.game.guesses.length ? this.hiddenHint.position : -1;
    const corners = this.yellowHelp ? yellowCorners(this.game.yellowLetters()) : [];
    return this.game.row.map((square, i) => {
      if (i === hidden) return { letter: '', look: 'empty' };
      if (square.letter) return { letter: square.letter, look: square.locked ? 'right' : 'typed' };
      return { letter: '', look: i === next ? 'cursor' : 'empty', corners: corners[i] };
    });
  }

  /** Once her row is full: Enter, or Back if Enter has just refused the word. */
  private nextKey(): NextKey {
    if (this.busy || this.game.solved || !this.game.full) return null;
    return this.typedWord() === this.refused ? 'back' : 'enter';
  }

  private typedWord(): string {
    return this.game.row.map((square) => square.letter).join('');
  }

  /** Redraws the row she's typing, and which key comes next. */
  private showRow(): void {
    this.view?.setRow(this.currentRowIndex(), this.currentRow());
    this.view?.setNextKey(this.nextKey());
  }

  /** Where the row she's typing sits on the board. */
  private currentRowIndex(): number {
    const count = this.game.guesses.length;
    return count - firstVisibleGuess(count);
  }

  private key(key: string): void {
    if (key === 'enter') {
      void this.enter();
      return;
    }
    if (key === 'back') {
      if (this.game.back()) this.showRow();
      return;
    }
    // A green letter she types again pops where it is, so she can see it's already there.
    const square = this.game.type(key);
    if (square < 0) return;
    this.showRow();
    this.view?.popSquare(this.currentRowIndex(), square);
  }

  private async enter(): Promise<void> {
    const row = this.currentRowIndex();
    const result = this.game.enter();
    if (result === 'incomplete' || result === 'notAWord') {
      if (result === 'notAWord') this.refused = this.typedWord();
      this.view?.setNextKey(this.nextKey());
      this.view?.wiggleRow(row);
      return;
    }
    this.busy = true;
    this.view?.setNextKey(null);
    this.save();
    const guess = this.game.guesses[this.game.guesses.length - 1];
    await this.view?.reveal(row, this.guessRow(guess));
    this.refreshKeys();
    if (result === 'solved') {
      await this.finish();
      return;
    }
    if (this.game.guesses.length >= VISIBLE_ROWS) await this.view?.slideUp(this.boardRows());
    else this.view?.setRow(row + 1, this.currentRow());
    this.busy = false;
  }

  private async hint(): Promise<void> {
    if (this.todaysWordle()) {
      this.host.notice(NO_HINTS);
      return;
    }
    // One star at a time, so a double tap doesn't use two hints.
    if (this.hiddenHint) return;
    const result = this.game.hint();
    if (!result) return;
    this.save();
    // A hint that finishes the word: nothing more to do until "Well done!".
    if (result.solved) this.busy = true;
    const game = this.game;
    const guesses = game.guesses.length;
    const row = this.currentRowIndex();
    this.hiddenHint = { game, guesses, position: result.position };
    this.showRow();
    await this.view?.flyStar(row, result.position);
    this.hiddenHint = null;
    // Only the colors change: a hint never changes which keys can be tapped.
    this.view?.setKeys(this.game.keyStates(), this.allLetters);
    // She checked a guess (or a new word came up) while the star flew: nothing to redraw.
    if (this.game !== game || this.game.guesses.length !== guesses) return;
    this.showRow();
    this.view?.landSquare(row, result.position);
    if (result.solved) void this.finish();
  }

  /** Yellow help shows the yellow letters in the corners of the squares they can go in. On unless she turned it off. */
  private get yellowHelp(): boolean {
    return this.saved.yellowHelp !== false;
  }

  /** Her choice is kept from word to word. */
  private toggleYellowHelp(): void {
    this.saved = { ...this.saved, yellowHelp: this.yellowHelp ? false : undefined };
    this.save();
    this.view?.setYellowHelp(this.yellowHelp);
    if (!this.game.solved) this.showRow();
  }

  private toggleAllLetters(): void {
    this.allLetters = !this.allLetters;
    this.view?.setAllLetters(this.allLetters);
    this.refreshKeys();
  }

  /** Recolors the keys and tells the touch tracker which keys can be tapped. */
  private refreshKeys(): void {
    this.view?.setKeys(this.game.keyStates(), this.allLetters);
    this.host.updateTargets(this.targets());
  }

  /** Called straight from her tap, so the iPad allows the share sheet. */
  private shareToday(): void {
    const day = dayKey(this.now());
    const shareSheet = this.options.share;
    const text = this.saved.dailyDone?.share;
    if (!canShareToday(this.saved, day) || !shareSheet || !text) return;
    void shareSheet(text).then((sent) => {
      if (sent) this.sharedToday(day);
    });
  }

  /** She sent today's Wordle: Share goes away until the next day's, so she sends it once. */
  private sharedToday(day: string): void {
    this.saved = markShared(this.saved, day);
    this.save();
    // While she's celebrating, the redraw after the card puts the button right.
    if (!this.shown || this.busy) return;
    this.view?.setShare(this.shareOffered());
    this.host.updateTargets(this.targets());
  }

  private async finish(): Promise<void> {
    this.busy = true;
    this.timer.activity(performance.now());
    const day = dayKey(this.now());
    const { answer, guesses, solvedByGuess } = this.game;
    const daily = this.saved.daily?.date === day ? this.saved.daily : null;
    const share = daily ? shareText(daily.number, answer, guesses, !solvedByGuess) : '';
    this.saved = { ...this.saved, stats: recordGuessSolve(this.saved.stats, day) };
    const streakDays = this.host.recordPlayDay();
    this.host.logPlay(
      guessRecord({
        answer,
        guesses,
        hinted: this.game.hinted,
        typed: solvedByGuess,
        daily: daily !== null,
        ms: this.timer.elapsedMs,
        now: this.now(),
      }),
    );
    // Save the next word as her place now, so closing the app mid-celebration loses nothing.
    this.saved = finishWord(this.saved, this.words, day, share, this.today(), this.avoided);
    this.loadWord();
    this.timer.pause();
    this.save();
    const card: CelebrationCard = {
      word: answer,
      lines: guessLines({
        tries: guesses.length,
        typed: solvedByGuess,
        daily: daily !== null,
        streakDays,
        todaySolved: this.saved.stats.todaySolved,
        wordNumber: this.saved.stats.totalSolved,
      }),
      nextLabel: this.todaysWordle() ? "Today's Wordle" : daily ? 'Practice word' : 'Next word',
      ...(daily ? { title: "You got today's\nREAL Wordle!", wordle: true } : {}),
      timeoutMs: daily ? DAILY_CELEBRATION_MS : CELEBRATION_MS,
    };
    const shareSheet = this.options.share;
    if (daily && shareSheet) {
      card.share = async () => {
        const sent = await shareSheet(share);
        if (sent) this.sharedToday(day);
        return sent;
      };
    }
    await this.host.celebrate(card);
    this.timer.resume(performance.now());
    this.busy = false;
    this.host.redraw(true);
    this.announceDaily();
  }
}
