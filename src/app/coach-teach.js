/**
 * @file The lesson of this moment on the screen: its line in Pip's bubble, his hand, the ghost in the park, and how long
 * it has stood. coach-lessons.js says which lesson it is; a hand that was not taken up comes once more.
 */

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('./coach-lessons.js').Lesson} Lesson */

/** Without a touch for this long, the hand comes once more; after that no more today. */
const IDLE = 20;

/**
 * @param {Desk} desk
 * @param {{
 *   hand: ReturnType<typeof import('../ui/play/coach-hand.js').createHand>,
 *   voice: ReturnType<typeof import('./coach-voice.js').createVoice>,
 *   mark(name: string): void, learnt(name: string): boolean, idle: () => number, rest(): void,
 * }} pip `rest`: the quiet is counted from now again
 */
export function createTeach(desk, { hand, voice, mark, learnt, idle, rest }) {
  /** How often each step of a lesson was shown today. @type {Map<string, number>} */
  const shows = new Map();
  /** A lesson that was offered today, and one that made way. @type {Set<string>} */
  const offered = new Set();
  /** @type {Set<string>} */
  const retired = new Set();
  /** How long each lesson has stood, in seconds. @type {Map<string, number>} */
  const stood = new Map();
  /** @type {Lesson|null} */
  let lesson = null;
  let key = '';
  /** How long the hand has shown the lesson that is over after that, in seconds. */
  let shownFor = 0;
  let lit = '';
  /** The lesson whose words ask the child to do something; not one that is over once its hand was seen. @type {Lesson|null} */
  let asked = null;

  function put(now) {
    // Its hand goes with the lesson that showed it.
    if (key) hand.hide();
    lesson = now;
    key = now ? `${now.id}:${now.phase ?? ''}` : '';
    shownFor = 0;
    if (lit && !now?.ghost) {
      desk.view.ghost(null);
      lit = '';
    }
    if (!now) return;
    offered.add(now.id);
    if (now.say && !now.once) asked = now;
    if (now.ghost && lit !== key) {
      desk.view.ghost(now.ghost);
      lit = key;
    }
    // The words come in turn; the hand with them (or with their second beat), or at once when they were said before.
    const show = !shows.get(key);
    if (show) shows.set(key, 1);
    // Some lessons are only shown, without words.
    if (now.say && !voice.said(now.say)) {
      // The words are dropped when the lesson is over before their turn, or has other words by then.
      const same = () => lesson?.id === now.id && lesson.say === now.say;
      voice.tell(/** @type {any} */ (now.say), { still: same, hand: show && now.hand ? () => (same() ? lesson.hand : null) : undefined });
    } else if (show && now.hand) hand.show(now.hand);
  }

  return {
    /** A lesson that was offered today. @param {string} id */
    started: (id) => offered.has(id),
    /** One that made way for the next. @param {string} id */
    retired: (id) => retired.has(id),
    get lesson() { return lesson; },
    /**
     * @param {Lesson|null} now the lesson of this moment
     * @param {number} dt seconds
     * @param {() => void} gaveUp what a suggestion does that nobody took up
     */
    step(now, dt, gaveUp) {
      // Done: its words go at once, however the child did it, also when the lesson made way first (the sun, under the finger).
      if (asked && learnt(asked.id)) {
        voice.done(/** @type {string} */ (asked.say));
        asked = null;
      }
      if ((now ? `${now.id}:${now.phase ?? ''}` : '') !== key) {
        put(now);
        return;
      }
      lesson = now;
      // Nothing touched for a while: once more, and then no more today.
      if (now?.hand && idle() >= IDLE && shows.get(key) === 1 && !hand.shown) {
        shows.set(key, 2);
        hand.show(now.hand);
        rest();
      }
      if (now?.once && hand.shown && (shownFor += dt) >= now.once) mark(now.id);
      if (now?.patience) {
        const long = (stood.get(now.id) ?? 0) + dt;
        stood.set(now.id, long);
        if (long >= now.patience) {
          retired.add(now.id);
          gaveUp();
        }
      }
    },
    /** What points at something in the park is put away, and comes again once the picture is there. */
    wait() {
      shows.delete(key);
      key = '';
    },
    forget() {
      for (const set of [offered, retired, shows, stood]) set.clear();
      lesson = null;
      asked = null;
      key = '';
      shownFor = 0;
    },
    /** Another park: what was lit there does not count. */
    reset() {
      lit = '';
    },
  };
}
