/**
 * @file When Pip speaks and when his hand shows something (docs/onboarding.md). The words are ui/play/coach.js, his
 * bubble coach-voice.js, what there is to learn coach-lessons.js and coach-teach.js, the start coach-hello.js, the first
 * balloon coach-balloon.js. One line and one hand at a time.
 *
 * What a child has learnt is kept for each island in `help`: 9 means done, and it is never shown again.
 */
import { isEvening } from '../shared/clock.js';
import { buttonsOn, newThingsOn } from '../shared/first-days.js';
import { isCalm } from '../ui/base/calm.js';
import { createGlad, createRing } from '../ui/play/coach-glad.js';
import { createHand } from '../ui/play/coach-hand.js';
import { askAgain, createAgain } from './coach-again.js';
import { createBack } from './coach-back.js';
import { createDresser } from './coach-dress.js';
import { createGestures } from './coach-gestures.js';
import { createHello, fresh } from './coach-hello.js';
import { createLessons, rides } from './coach-lessons.js';
import { createNotes, NEW_NEEDS } from './coach-notice.js';
import { createQuiet } from './coach-quiet.js';
import { createStory } from './coach-story.js';
import { createTeach } from './coach-teach.js';
import { createVoice } from './coach-voice.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('./coach-voice.js').Event} Event */

const DONE = 9;
/** So long after the sun was dragged on day one it goes on by itself, in seconds. */
const GOES_ON = 3;
/** A drag of the sun of more than this many ticks teaches it. */
const DRAGGED = 100;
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
  const voice = createVoice(desk, hand);
  const { speak, tell } = voice;

  /** An own park of the game is open, so there is something to teach. */
  let active = false;
  let idle = 0;
  /** A finger lies on the park. */
  let down = false;
  let day = 0;
  let tab = null;
  /** What the next line draws among the rails, and on the path tab. */
  let [rail, ground] = ['coaster', 'path'];
  let ran = false;
  /** The sun was dragged and has not gone on since. */
  let dragged = false;
  /** Where the sun stood when a finger took it. @type {number|null} */
  let taken = null;
  let early = false;

  const saved = () => desk.state().save.islands[desk.island?.n]?.help ?? {};
  const learnt = (name) => saved()[name] === DONE;
  function mark(name) {
    if (active && !learnt(name)) desk.keep({ help: { ...saved(), [name]: DONE } });
  }

  function hush() {
    back.clear();
    voice.hush();
    hand.hide();
  }

  /** The card of somebody who is followed is open: the view is with them, and the tray is behind the card. */
  const walking = () => Boolean(/** @type {HTMLElement|null} */ (root()?.querySelector?.('[data-key="follow"]'))?.getBoundingClientRect?.().width);
  const story = createStory(desk, { learnt, mark, tell, speak, hand, glad, ring, free: quiet.free, walking });
  const hello = createHello(desk, { speak, voice, mark });
  const teach = createTeach(desk, { hand, voice, mark, learnt, idle: () => idle, rest: () => { idle = 0; } });
  const lessons = createLessons(desk, {
    learnt, gestures, first: story.first, root, tab: () => tab, rail: () => rail, ground: () => ground, idle: () => idle, tapped: () => story.tapped,
    busy: () => story.running || story.touring, walking, started: teach.started, retired: teach.retired, ate: () => story.ate, mark,
    wiggle: () => dresser.wiggleCart(),
  });
  const notes = createNotes(desk, { learnt, mark, tell, tab: () => tab });
  const back = createBack(desk, { say: (event) => {
    voice.drop();
    speak(event);
    // Until a tap.
    voice.hold();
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

  /** What points at something in the park is put away: the picture is on its way back and it is not there yet. */
  function wait() {
    hand.hide();
    glad.hide();
    ring.hide();
    teach.wait();
  }

  /** What was going on is forgotten. */
  function forget() {
    back.clear();
    teach.forget();
    hello.reset();
    dresser.forget();
    voice.drop();
    lessons.forget();
    ran = false;
    dragged = false;
    taken = null;
    idle = 0;
    story.reset();
    hand.hide();
    glad.hide();
  }

  /** A new day, or another park. */
  function newDay() {
    forget();
    voice.recall();
    day = desk.park.state.day;
    notes.morning();
  }

  /** The sun runs by itself once there is something to see, and after the stall stands. */
  function run() {
    // Dragged on day one, by who may not know the button yet: a little later it goes on by itself.
    if (desk.sun.dragging) {
      dragged = true;
      idle = 0;
    } else if (dragged && day === 1 && idle >= GOES_ON) {
      dragged = false;
      ran = false;
    }
    if (ran || !desk.plan || !rides(desk).length || desk.building.chosen || isEvening(desk.t)) return;
    if (story.waiting) return;
    ran = true;
    desk.sun.run(true);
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
    // A tap skips the start, and does what it does; one to hear it again does not.
    if (!target.closest?.('.play-say') && hello.skip()) voice.hush();
    story.touched();
    if (target.closest?.('[data-key="along"], [data-key="along-it"]')) mark('along');
    if (target.closest?.('[data-key="sun"]')) dragged = true;
    // The child looks somewhere else: the view stays where it is put.
    if (target.id === 'scene') {
      // A finger that puts something down is not looking elsewhere.
      if (!desk.building.chosen) story.letGo();
      // A tap on nothing brings the hand back; a finger that draws sees its own line, not the hand.
      if (tab === 'track' || tab === 'path') hand.hide();
      else if (teach.lesson?.hand && !desk.building.chosen && !hand.shown) hand.show(teach.lesson.hand);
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
    if (/** @type {KeyboardEvent} */ (event)?.key === 'Tab' || /** @type {any} */ (event?.target)?.closest?.('.play-say, .play-back')) return;
    if (hello.skip()) voice.hush();
    back.end();
  }, true);

  return {
    hush, learnt,
    /** Words that the game asks for now: help, a refusal, the evening. @param {Event} event @param {string} [why] */
    say(event, why) {
      if (ONCE.has(event) && voice.said(event)) return;
      back.clear();
      voice.drop();
      if (event !== 'refused') hand.hide();
      // Too short for rails: words alone do not say how long, the hand draws one that is long enough.
      else if (why === 'too-short' && active && tab === 'track') hand.show(rail === 'train' ? gestures.round() : gestures.track());
      // Water or a wall of rides in the way of the little train: what helps is a round.
      speak(event, why === 'no-room' && tab === 'track' && rail === 'train' ? 'train-room' : why);
      // The first evening says what the hearts are for.
      if (event === 'evening' && active && day === 1 && desk.park.state.counted > 0) voice.follow('clouds', { still: () => isEvening(desk.t) });
    },
    warn: voice.warn,
    get reading() { return voice.reading; },
    /** @param {number} dt seconds */
    step(dt) {
      quiet.step(dt);
      dresser.paint();
      voice.step(dt);
      // Pip's words are larger on the first day.
      root()?.classList?.toggle('play--first', active && desk.park.state.day === 1);
      if (!active) return;
      again.step();
      // Pip says one thing while the child is welcomed back; the park waits for the tap.
      if (back.showing) return;
      // Pip waits for the sun, and while the child reads how it works: no next line and no hand meanwhile.
      if (desk.sun.rolling || desk.showingHow) {
        wait();
        return;
      }
      idle += dt;
      hand.step(dt);
      glad.step(dt);
      if (desk.park.state.day !== day) newDay();
      if (hello.running) {
        hand.hide();
        // The quiet after which a hand comes again is counted from the end of the start.
        idle = 0;
        hello.step();
        return;
      }
      notes.step(day);
      if (isEvening(desk.t)) {
        hand.hide();
        story.rest();
        voice.beat();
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
      lessons.step(dt);
      // No hand while the sun is dragged, nor while a child looks at who wakes (after day one the view only goes there).
      if (desk.plan) teach.step(desk.sun.dragging || (day > 1 && story.touring) ? null : lessons.now(day) ?? again.now(), dt, lessons.suggested);
      voice.flush();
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
        // The very first time Pip says who he is before he asks anything.
        if (fresh(desk)) hello.start();
        else if (!voice.said('welcome')) speak('welcome');
      } else hush();
    },
    /** Another park is put on the screen. */
    reset() {
      voice.recall();
      active = false;
      tab = null;
      day = 0;
      notes.forget();
      teach.reset();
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
    /** The arrows were tapped: the child knows them. */
    sped() {
      mark('faster');
    },
    /**
     * A finger or a key on the sun. @param {'start'|'move'|'end'} phase @param {number} before where the sun stood
     */
    dragged(phase, before) {
      if (phase === 'start') taken = before;
      if (taken !== null && Math.abs(desk.t - taken) > DRAGGED) {
        mark('sun');
        mark('again-sun');
      }
      if (phase === 'end') taken = null;
    },
    /**
     * A tap on a balloon, before the sun goes back. The first one of all is shown by the story: it is seen to go.
     * @param {import('../contracts.js').Balloon} balloon @returns {boolean} false when the ordinary help turns the sun
     */
    back(balloon) {
      if (!active || day !== 1 || !story.isFirst(balloon)) return false;
      desk.audio.sfx('balloonTap');
      story.turnBack();
      return true;
    },
    /** A tap on a balloon; the sun has gone back already. @param {import('../contracts.js').Balloon} balloon */
    tapped(balloon) {
      mark('again-balloon');
      // "Tap the balloon" is done: it does not stay while the sun rolls back.
      if (desk.sun.rolling) voice.hush();
      // The sun runs again as soon as what it asks for stands.
      if (active && day === 1 && story.tap(balloon)) ran = false;
    },
    wake: (/** @type {Parameters<typeof story.wake>[0]} */ giant) => story.wake(giant),
    /** Pip is tapped. @returns {boolean} false when the ordinary help has to do it */
    help: () => active && day === 1 && story.help(),
  };
}
