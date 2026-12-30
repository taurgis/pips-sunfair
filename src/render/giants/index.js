/**
 * @file What `giants` puts in the picture: a giant who sleeps under her cloud and wakes when her area opens, drawn
 * live from her shapes so that nothing jumps. Awake, she is a ride (render/rides/). It reads from the day plan which
 * areas are open, so the park view only calls `put` in every frame and leaves the ride of a giant out while `waking`
 * names it. Without `Painter.live` it draws nothing, and render/land/ shows her asleep from her pictures.
 */
import { RIDES } from '../../shared/catalog/index.js';
import { GIANTS } from '../../shared/catalog/land.js';
import { allShown, deedAt, setDeeds } from '../../shared/elephant/park.js';
import { rig } from '../../shared/elephant/rig.js';
import { WAKING, sleeping, waking } from '../../shared/elephant/wake.js';

/** Pictures that did not come are asked for again after this long. */
const AGAIN_MS = 30_000;
/** When in her waking each sound of hers is heard, in seconds. */
const SOUNDS = /** @type {[number, string][]} */ ([[4.6, 'yawn'], [14.6, 'trumpet']]);
const lair = GIANTS.find((giant) => giant.kind === 'elephant');
/** Where the middle of her ride is: there she lies too. */
const PLACE = [lair.x + RIDES.elephant.cx, lair.y + RIDES.elephant.cy];

/**
 * Is this the park of the last look, gone on: the same kind of island, a day on at most, and every ride that was not
 * taken away still there? A garden that is open in it opened while we looked. Another park that has it open did not.
 * @param {import('../../contracts.js').DayInput} was @param {import('../../contracts.js').DayInput} now
 */
function goesOn(was, now) {
  return was.island === now.island && (now.day === was.day || now.day === was.day + 1)
    && was.rides.every((ride) => ride.until !== undefined || now.rides.some((other) => other.id === ride.id && other.kind === ride.kind));
}

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {{ sound?: (name: string) => void, clock?: () => number }} [own] `sound` plays an effect; `clock` in seconds.
 */
export function createGiants(painter, { sound = () => {}, clock = () => performance.now() / 1000 } = {}) {
  /** Was her area closed at the last look? null before the first. */
  let closed = null;
  /** What the day of the last look was planned from. */
  let before = null;
  /** Since when she wakes, and how many of her sounds were heard. */
  let rising = null;
  let loaded = false;
  let sprayed = -1;
  const parts = Array.from({ length: 40 }, () => ({}));

  function draw(posture, how) {
    const placed = rig(posture).parts;
    const made = allShown(parts, placed);
    painter.live(PLACE[0], PLACE[1], how, 0, made, made.length);
  }

  function her(how, calm) {
    if (!painter.live) return;
    const now = clock();
    /* Her shapes are in the set of the sleeping giant: asleep she needs nothing else, and her ride draws with them too. */
    if (!loaded) {
      loaded = true;
      // Asked for again after a while.
      painter.load('elephant-asleep').catch(() => window.setTimeout(() => { loaded = false; }, AGAIN_MS));
    }
    if (closed) {
      draw(sleeping(now, calm), how);
      return;
    }
    if (!rising) return;
    const since = now - rising.from;
    while (rising.heard < SOUNDS.length && since >= SOUNDS[rising.heard][0]) sound(SOUNDS[rising.heard++][1]);
    /* The park view has asked `waking` before this: the frame that ends it still shows her, or she would be gone. */
    draw(waking(Math.min(since, WAKING - 0.001), calm), how);
    if (since >= WAKING) rising = null;
  }

  return {
    /**
     * The kind whose ride the park view leaves out, or null: she sleeps (and has none) or wakes. Named while she still
     * sleeps, so that in the frame in which her area opens she is not there twice.
     */
    waking: () => ((closed || rising) && painter.live ? 'elephant' : null),
    /**
     * In every frame.
     * @param {import('../../contracts.js').DayPlan} plan @param {number} t
     * @param {{ how?: number, calm?: boolean }} [view] `how` as for `Painter.put`; `calm` motion
     */
    put(plan, t, { how = 0, calm = false } = {}) {
      const input = plan?.input;
      if (!input) return;
      setDeeds(input.deeds ?? []);
      const trick = deedAt(t);
      if (trick && sprayed !== trick.at) sound('spray');
      sprayed = trick ? trick.at : -1;
      const shut = !input.open.includes(/** @type {import('../../contracts.js').AreaName} */ (lair.area));
      /* Opened while we looked, not a park that was saved with her awake: now she wakes. */
      const same = Boolean(before) && goesOn(before, input);
      before = input;
      if (shut || !same) rising = null;
      if (closed && !shut && same) rising = { from: clock(), heard: 0 };
      closed = shut;
      her(how, calm);
    },
    changed() {},
    dispose() {
      closed = rising = before = null;
      setDeeds([]);
    },
  };
}
