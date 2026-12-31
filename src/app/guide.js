/**
 * @file "How it works" in a park (docs/explaining.md section 5): opens Pip's book with the topics of this day, holds the
 * sun while it is open, and after "Show me" lets Pip's hand show the thing in the child's own park. Fetched when it is
 * first opened. While the book or the hand is out, the coach says and shows nothing (`desk.showingHow`).
 */
import { isCalm } from '../ui/base/calm.js';
import { createBook, lineOf, linesOf } from '../ui/guide/index.js';
import { TOPICS, topicsOn } from '../ui/guide/topics.js';
import { createHand } from '../ui/play/coach-hand.js';
import { picture } from '../ui/play/pictures/index.js';
import { createSpeaker } from '../ui/play/speaker.js';
import { wayTo } from '../ui/play/tray-way.js';
import { DAY_TICKS } from '../shared/clock.js';
import { createGestures } from './coach-gestures.js';
import { createShows } from './guide-show.js';

/** @typedef {import('./game.js').Desk} Desk */

/** So long after the first of two lines the second comes, in seconds. */
const SECOND = 3;
const DONE = 9;
/** The key under which an island keeps that a topic was opened. */
export const openedKey = (id) => `book-${id}`;

/**
 * @param {Desk} desk
 * @param {{
 *   follow: { readonly who: number|null, follow(n: number|null): void }, dressing: { readonly open: boolean, close(): void },
 *   onLayer: (kind: string, onBack: () => void) => () => void, speaker?: import('../contracts.js').Speaker,
 *   onRead?: (line: import('../contracts.js').Line) => void,
 * }} parts
 */
export function createGuide(desk, { follow, dressing, onLayer, speaker, onRead }) {
  const root = () => desk.ui?.root ?? null;
  const hand = createHand(root, { calm: isCalm, of: 'guide' });
  /** What the strip holds, seen on the way to the play screen. */
  let strip = { tab: /** @type {string|null} */ (null), picked: /** @type {string|null} */ (null) };
  const show = desk.ui.strip;
  desk.ui.strip = (tab, items, picked, folded) => {
    strip = { tab, picked };
    show.call(desk.ui, tab, items, picked, folded);
  };
  const help = () => desk.state().save.islands[desk.island.n]?.help ?? {};
  const showOf = createShows(desk, { follow, dressing, gestures: createGestures(desk), root, tray: () => strip, help });

  /**
   * What Pip is showing now. `phase`: of the step that the hand points at. `more`: the second line, still to come.
   * @type {{ steps: import('./guide-show.js').Show, phase: string, hand: any, age: number, more: import('../contracts.js').Line|null }|null}
   */
  let current = null;
  /** The sun ran when the book opened. */
  let ran = false;

  function say(line) {
    desk.ui.say(line);
    desk.read(line);
  }

  function stop() {
    if (!current) return;
    current = null;
    hand.hide();
    desk.showingHow = false;
  }

  /** The book is shut: the day goes on as before. */
  function shut() {
    desk.showingHow = Boolean(current);
    if (ran) desk.sun.run(true);
    ran = false;
  }

  /** "Show me": from a clean screen, one step at a time. */
  function begin(id) {
    const { free } = desk.island;
    const topic = TOPICS.find((one) => one.id === id);
    // Nothing of what was out stays in the way of the hand.
    follow.follow(null);
    dressing.close();
    desk.building.close();
    desk.sun.arrive();
    desk.hush();
    const steps = showOf(id);
    if (!steps) return;
    const two = linesOf(topic, free) === 2;
    current = { steps, phase: '', hand: null, age: 0, more: two ? lineOf(topic, free, 'more') : null };
    desk.showingHow = true;
    say(lineOf(topic, free, two ? 'first' : undefined));
    step(0);
  }

  const book = createBook({
    onLayer, onRead, onClose: shut, onShow: begin, picture,
    speaker: (redraw) => createSpeaker(/** @type {any} */ ({ speaker, onRead }), redraw),
    onOpened: (id) => desk.keep({ help: { ...help(), [openedKey(id)]: DONE } }),
  });

  /** @param {number} dt seconds */
  function step(dt) {
    if (!current) return;
    const next = desk.t >= DAY_TICKS && current.steps.last !== 'tab-rides' ? null : current.steps.now();
    if (!next) {
      stop();
      return;
    }
    if (next.phase !== current.phase) {
      current.phase = next.phase;
      current.hand = next.hand;
      hand.show(next.hand);
    }
    hand.step(dt);
    current.age += dt;
    if (current.more && current.age >= SECOND) {
      say(current.more);
      current.more = null;
    }
    // The hand goes by itself after a while, and the show with it.
    if (!hand.shown) stop();
  }

  /** Whether a finger here goes along with what the hand shows. @param {any} target */
  function along(target) {
    // Hearing the line again is part of the explanation.
    if (target?.closest?.('.play-say')) return true;
    const gesture = current.hand;
    if (gesture && 'key' in gesture) {
      const to = wayTo(root(), gesture.key);
      return Boolean(to) && target?.closest?.('button') === to;
    }
    if (current.phase === 'drag') return Boolean(target?.closest?.('.play-arc, .play-arc-touch'));
    return target?.id === 'scene';
  }

  // Every explanation can be skipped by a tap, and that tap also does what it does.
  globalThis.window?.addEventListener?.('pointerdown', (event) => {
    if (!current) return;
    if (along(event.target)) {
      // Whoever follows the hand gets its whole time again for the next step.
      hand.show(current.hand);
    } else stop();
  }, true);
  globalThis.window?.addEventListener?.('click', (event) => {
    const { last } = current?.steps ?? {};
    if (last && /** @type {any} */ (event.target)?.closest?.(`[data-key="${last}"]`)) stop();
  }, true);
  globalThis.window?.addEventListener?.('keydown', (event) => {
    if (/** @type {KeyboardEvent} */ (event).key === 'Escape') stop();
  }, true);

  return {
    get busy() { return book.open || Boolean(current); },
    open() {
      stop();
      const { free } = desk.island;
      const opened = help();
      if (!book.open) ran = desk.sun.running;
      desk.sun.run(false);
      desk.hush();
      desk.showingHow = true;
      // Which of them can be shown is asked when its card opens: the park may have changed by then.
      book.show({
        free,
        topics: topicsOn(desk.park.state.day, free).map((topic) => ({ ...topic, fresh: opened[openedKey(topic.id)] !== DONE })),
        canShow: (id) => Boolean(showOf(id)),
      });
    },
    step,
    /** Another park, or the park is put away. */
    close() {
      ran = false;
      book.close();
      stop();
      desk.showingHow = false;
    },
  };
}
