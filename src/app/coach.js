/**
 * @file When Pip speaks and when his hand shows something (docs/onboarding.md). The words are ui/play/coach.js, what
 * there is to learn is coach-lessons.js, the first balloon coach-balloon.js. One line and one hand at a time.
 *
 * What a child has learnt is kept for each island in `help`: 9 means done, and it is never shown again.
 */
import { isEvening } from '../shared/clock.js';
import { buttonsOn, newThingsOn } from '../shared/first-days.js';
import { isCalm } from '../ui/base/calm.js';
import { createGlad, createRing } from '../ui/play/coach-glad.js';
import { createHand } from '../ui/play/coach-hand.js';
import { coachLine } from '../ui/play/coach.js';
import { askAgain, createAgain } from './coach-again.js';
import { createBack } from './coach-back.js';
import { createDresser } from './coach-dress.js';
import { createGestures } from './coach-gestures.js';
import { createLessons, rides } from './coach-lessons.js';
import { createNotes, NEW_NEEDS } from './coach-notice.js';
import { createQuiet } from './coach-quiet.js';
import { createStory } from './coach-story.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {Parameters<typeof coachLine>[0]} Event */
/** @typedef {import('../ui/play/coach-hand.js').Gesture} Gesture */

/** A line stays this long, and at least so long before the next one of Pip's own takes its place. */
const SECONDS = 6;
const AT_LEAST = 3;
/** Without a touch for this long, the hand comes once more; after that no more today. */
const IDLE = 20;
const DONE = 9;
/** Said at most once a day, whoever asks. */
const ONCE = new Set(['evening', 'letters', 'wake', 'rest']);

/** @param {Desk} desk */
export function createCoach(desk) {
  const root = () => desk.ui?.root ?? null;
  const hand = createHand(root, { calm: isCalm });
  const glad = createGlad(root);
  const ring = createRing(root);
  const gestures = createGestures(desk);
  const quiet = createQuiet(desk);

  /** An own park of the game is open, so there is something to teach. */
  let active = false;
  let left = 0;
  let age = 0;
  let idle = 0;
  /** A finger lies on the park. */
  let down = false;
  let day = 0;
  let tab = null;
  /** What the next line draws among the rails, and on the path tab. */
  let [rail, ground] = ['coaster', 'path'];
  /** @type {Set<string>} */
  let said = new Set();
  /** @type {Set<string>} */
  const offered = new Set();
  /** How often each step of a lesson was shown today. @type {Map<string, number>} */
  const shows = new Map();
  /** @type {{ event: Event, hand?: Gesture, still?: () => boolean }[]} */
  const queue = [];
  let lesson = null;
  let lessonKey = '';
  /** How long the hand has shown the lesson that is over after that, in seconds. */
  let shownFor = 0;
  let lit = '';
  let ran = false;
  /** The sun was dragged and has not gone on since. */
  let dragged = false;
  let early = false;
  /** What was said on each day of each island: going home and coming back does not say it again. @type {Map<string, Set<string>>} */
  const heard = new Map();

  const saved = () => desk.state().save.islands[desk.island?.n]?.help ?? {};
  const learnt = (name) => saved()[name] === DONE;
  function mark(name) {
    if (active && !learnt(name)) desk.keep({ help: { ...saved(), [name]: DONE } });
  }

  /** Put a line in the bubble now. @param {Event} event @param {string} [why] */
  function speak(event, why) {
    const line = coachLine(event, why);
    left = SECONDS;
    age = 0;
    said.add(event);
    desk.ui.say(line);
    desk.read(line);
  }

  function hush() {
    back.clear();
    left = 0;
    desk.ui.say(null);
    hand.hide();
  }

  /** A line of Pip's own, when the bubble is free. It is said once a day. @param {Event} event */
  function tell(event, how = {}) {
    if (said.has(event)) return;
    const n = queue.findIndex((other) => other.event === event);
    queue.splice(n < 0 ? queue.length : n, 1, { event, ...how });
  }

  function flush() {
    if (!queue.length || (left > 0 && age < AT_LEAST)) return;
    const next = queue.shift();
    if (next.still && !next.still()) return;
    speak(next.event);
    if (next.hand) hand.show(next.hand);
  }

  const story = createStory(desk, {
    learnt, mark, tell, speak, hand, glad, ring, free: quiet.free,
    walking: () => Boolean(/** @type {HTMLElement|null} */ (root()?.querySelector?.('[data-key="follow"]'))?.getBoundingClientRect?.().width),
  });
  const lessons = createLessons(desk, {
    learnt, gestures, first: story.first, root, tab: () => tab, rail: () => rail, ground: () => ground, idle: () => idle, tapped: () => story.tapped,
    busy: () => story.running || story.touring, started: (id) => offered.has(id),
  });
  const notes = createNotes(desk, { learnt, mark, tell, tab: () => tab });
  const back = createBack(desk, { say: (event) => {
    queue.length = 0;
    speak(event);
    // Until a tap.
    left = Infinity;
  }, hush, root });
  const again = createAgain(desk, {
    wanted: (name) => saved()[name] === 1, done: mark, gestures, root, tab: () => tab, rail: () => rail, ground: () => ground, idle: () => idle,
  });
  const dresser = createDresser(desk, {
    learnt,
    onStrip(next, chosen) {
      tab = next;
      if (next === 'track') rail = chosen;
      else if (next === 'path') ground = chosen ?? 'path';
    },
    onGuest() {
      mark('follow');
      mark('again-follow');
    },
  });

  /** What was said in the park that is on the screen. */
  function recall() {
    const key = `${desk.island.n} ${desk.island.free} ${desk.park.state.day}`;
    said = heard.get(key) ?? new Set();
    heard.set(key, said);
  }

  /** What was going on is forgotten. */
  function forget() {
    back.clear();
    for (const set of [offered, shows]) set.clear();
    dresser.forget();
    queue.length = 0;
    lesson = null;
    lessonKey = '';
    ran = false;
    dragged = false;
    idle = 0;
    story.reset();
    hand.hide();
    glad.hide();
  }

  /** A new day, or another park. */
  function newDay() {
    forget();
    recall();
    day = desk.park.state.day;
    notes.morning();
  }

  /** The sun runs by itself once there is something to see, and after the stall stands. */
  function run() {
    // Dragged on day one, by who may not know the button yet: a little later it goes on by itself.
    if (desk.sun.dragging) {
      dragged = true;
      idle = 0;
    } else if (dragged && day === 1 && idle >= AT_LEAST) {
      dragged = false;
      ran = false;
    }
    if (ran || !desk.plan || !rides(desk).length || desk.building.chosen || isEvening(desk.t)) return;
    if (story.waiting) return;
    ran = true;
    desk.sun.run(true);
  }

  function teach() {
    // No hand while the sun is dragged, nor while a child looks at who wakes (after day one the view only goes there).
    const now = desk.sun.dragging || (day > 1 && story.touring) ? null : lessons.now(day) ?? again.now();
    const key = now ? `${now.id}:${now.phase ?? ''}` : '';
    if (key !== lessonKey) {
      // Its hand goes with the lesson that showed it.
      if (lessonKey) hand.hide();
      lesson = now;
      lessonKey = key;
      shownFor = 0;
      if (lit && !now?.ghost) {
        desk.view.ghost(null);
        lit = '';
      }
      if (!now) return;
      offered.add(now.id);
      if (now.ghost && lit !== key) {
        desk.view.ghost(now.ghost);
        lit = key;
      }
      // The words come in turn; the hand with them, or at once when they were said before.
      const show = !shows.get(key);
      if (show) shows.set(key, 1);
      // Some lessons are only shown, without words.
      if (now.say && !said.has(now.say)) tell(/** @type {Event} */ (now.say), show && now.hand ? { hand: now.hand, still: () => lessonKey === key } : {});
      else if (show && now.hand) hand.show(now.hand);
      return;
    }
    // Nothing touched for a while: once more, and then no more today.
    if (now?.hand && idle >= IDLE && shows.get(key) === 1 && !hand.shown) {
      shows.set(key, 2);
      hand.show(now.hand);
      idle = 0;
    }
  }

  /** What is new today wiggles once; on the first morning the carousel does. */
  function wiggle() {
    for (const kind of day === 1 && !rides(desk).length ? ['carousel'] : newThingsOn(day)) dresser.wiggleNew(`item-${kind}`);
    // The button of the themes, once it is there (package TH1).
    if (!learnt('theme') && dresser.wiggleOnce('feast')) {
      mark('theme');
      tell('theme', { hand: { key: 'feast' } });
    }
  }

  /* -------------------------------------------------------------- the fingers, seen from here */

  function touched(event) {
    idle = 0;
    const target = /** @type {any} */ (event?.target);
    down = target?.id === 'scene';
    quiet.down(event);
    // A tap puts the welcome away, but not one to hear it, or one on the photo, which does it itself.
    if (target && !target.closest?.('.play-say, .play-back')) back.end();
    if (!active || !target) return;
    story.touched();
    if (target.closest?.('[data-key="along"], [data-key="along-it"]')) mark('along');
    if (target.closest?.('[data-key="sun"]')) dragged = true;
    // The child looks somewhere else: the view stays where it is put.
    if (target.id === 'scene') {
      // A finger that puts something down is not looking elsewhere.
      if (!desk.building.chosen) story.letGo();
      // A tap on nothing brings the hand back; a finger that draws sees its own line, not the hand.
      if (tab === 'track' || tab === 'path') hand.hide();
      else if (lesson?.hand && !desk.building.chosen && !hand.shown) hand.show(lesson.hand);
    }
  }

  const lifted = (event) => {
    quiet.up(event);
    down = false;
    idle = 0;
  };
  window.addEventListener?.('pointerdown', touched, true);
  window.addEventListener?.('pointerup', lifted, true);
  window.addEventListener?.('pointercancel', lifted, true);
  window.addEventListener?.('keydown', (event) => {
    quiet.key();
    idle = 0;
    if (/** @type {KeyboardEvent} */ (event)?.key !== 'Tab' && !/** @type {any} */ (event?.target)?.closest?.('.play-say, .play-back')) back.end();
  }, true);

  return {
    hush, learnt,
    /** Words that the game asks for now: help, a refusal, the evening. @param {Event} event @param {string} [why] */
    say(event, why) {
      if (ONCE.has(event) && said.has(event)) return;
      back.clear();
      queue.length = 0;
      if (event !== 'refused') hand.hide();
      // Too short for rails: words alone do not say how long, the hand draws one that is long enough.
      else if (why === 'too-short' && active && tab === 'track') hand.show(rail === 'train' ? gestures.round() : gestures.track());
      // Water or a wall of rides in the way of the little train: what helps is a round.
      speak(event, why === 'no-room' && tab === 'track' && rail === 'train' ? 'train-room' : why);
    },
    /** @param {number} dt seconds */
    step(dt) {
      quiet.step(dt);
      dresser.paint();
      // The words go by themselves (ui/play/say.js); this is how long Pip does not start on something else.
      if (left > 0) {
        left -= dt;
        age += dt;
      }
      if (!active) return;
      again.step();
      // Pip says one thing while the child is welcomed back; the park waits for the tap.
      if (back.showing) return;
      idle += dt;
      hand.step(dt);
      glad.step(dt);
      if (desk.park.state.day !== day) newDay();
      if (desk.sun.dragging || dragged) {
        mark('sun');
        mark('again-sun');
      }
      notes.step(day);
      if (isEvening(desk.t)) {
        hand.hide();
        story.rest();
        return;
      }
      if (day === 1) {
        const running = story.running;
        story.step(dt);
        // Quiet is counted from when the animal has eaten.
        if (running && !story.running) idle = 0;
      } else story.view(dt);
      run();
      // The hand waits until the park is there to point in.
      if (desk.plan) teach();
      if (lesson?.once && hand.shown && (shownFor += dt) >= lesson.once) mark(lesson.id);
      flush();
      // While a line is being drawn no hand comes; it waits until nothing happens for a while.
      if (down && (tab === 'track' || tab === 'path')) {
        hand.hide();
        idle = 0;
      }
      wiggle();
      // Green and the camera come in the afternoon of the first day, also without a stall.
      const now = buttonsOn(['photo'], { day, island: desk.island.free ? 'free' : 'home', t: desk.t, stall: learnt('stall') }).length === 0;
      if (now !== early) {
        early = now;
        desk.buttons();
      }
    },
    /** What the play screen shows, cut to what belongs to today. */
    dress: dresser.dress,
    /**
     * A park of the child's own is on the screen.
     * @param {{ quiet?: boolean, away?: boolean }} [how] quiet: it was open already. away: not played for a week or more
     */
    open({ quiet = false, away = false } = {}) {
      // The free island knows everything from the start: Pip shows nothing there.
      active = !desk.island.free;
      day = desk.park.state.day;
      notes.look();
      const count = rides(desk).length;
      early = day === 1 && !learnt('stall');
      if (quiet) return;
      if (active && count) notes.morning();
      if (away && count) {
        hand.hide();
        if (active) desk.keep({ help: { ...saved(), ...askAgain(learnt) } });
        back.start();
        return;
      }
      if (!active) hush();
      else if (day === 1 && !count) {
        desk.building.tab('rides');
        if (!said.has('welcome')) speak('welcome');
      } else hush();
    },
    /** Another park is put on the screen. */
    reset() {
      recall();
      active = false;
      tab = null;
      day = 0;
      notes.forget();
      lit = '';
      forget();
    },
    /** The balloons that hang now: on the first day exactly one, the one of the story. */
    balloons(list, quiet) {
      if (!active) return list;
      if (day === 1) return story.balloons(list, quiet);
      for (const need of NEW_NEEDS) {
        const n = learnt(need) ? -1 : list.findIndex((balloon) => balloon.need === need);
        if (n >= 0) {
          mark(need);
          tell(/** @type {Event} */ (need), { hand: { key: `balloon-${n}` } });
        }
      }
      return list;
    },
    /** A tap on a balloon; the sun has gone back already. @param {import('../contracts.js').Balloon} balloon */
    tapped(balloon) {
      mark('again-balloon');
      // The sun runs again as soon as what it asks for stands.
      if (active && day === 1 && story.tap(balloon)) ran = false;
    },
    wake: (/** @type {Parameters<typeof story.wake>[0]} */ giant) => story.wake(giant),
    /** Pip is tapped. @returns {boolean} false when the ordinary help has to do it */
    help: () => active && day === 1 && story.help(),
  };
}
