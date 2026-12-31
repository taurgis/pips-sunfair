/**
 * @file Balloons, and help in three steps, one for each tap on Pip (design.md section 9): the balloon with the
 * largest group, then what helps and where, then Pip puts it down. A step that is offered can be done: before
 * Pip says anything, the park is asked whether it would go there.
 */
import { registerMessages } from '../i18n/index.js';
import { THINGS } from '../shared/catalog/index.js';
import { clampTick } from '../shared/clock.js';
import { coachLine } from '../ui/play/coach.js';
import { createFind } from './building-find.js';
import words from './help-words.js';

/** @typedef {import('./game.js').Desk} Desk */
/** @typedef {import('../contracts.js').Balloon} Balloon */
/** @typedef {{ balloon: Balloon, ask: any, lot: import('../contracts.js').Lot, moves: boolean }} Remedy */

registerMessages('pip', words);

/** The key under which an island keeps that its free island has welcomed. */
const FREE_WELCOME = 'book-free';
/** Round the balloon, in tiles, where a stall is tried too when nothing fits near it. */
const ROUND = [[0, 0], [6, 0], [0, 6], [-6, 0], [0, -6], [6, 6], [-6, 6], [6, -6], [-6, -6]];

/** What can be put down against a need: first what serves it, then what helps near it. */
export const remedies = (need) => [
  ...Object.values(THINGS).filter((spec) => spec.serves === need),
  ...Object.values(THINGS).filter((spec) => !spec.serves && spec.helps?.includes(need)),
];

/** @param {Desk} desk @param {() => Balloon[]} hanging the balloons on the screen, in their order (hanging.js) */
export function createHelp(desk, hanging) {
  const find = createFind(desk);
  let step = 0;
  let about = '';
  let later;

  /** Whether a stall or thing on this lot does something for the troubles of this balloon. */
  const reaches = (spec, lot, balloon) => Boolean(spec.friend)
    || Math.hypot(lot.x + 0.5 - balloon.x, lot.y + 0.5 - balloon.y) <= (spec.reach ?? 2);

  /** What can be done about one balloon. @param {Balloon} balloon @returns {Remedy|null} */
  function remedyFor(balloon) {
    const lender = find.lender();
    for (const spec of remedies(balloon.need)) {
      for (const [dx, dy] of spec.friend ? ROUND : ROUND.slice(0, 1)) {
        const moves = Boolean(spec.friend) && lender !== undefined;
        const ask = { do: 'thing', kind: spec.kind, x: balloon.x + dx, y: balloon.y + dy, ...(moves ? { from: lender } : {}) };
        const answer = /** @type {any} */ (desk.park.can(/** @type {any} */ (ask)));
        if (answer.ok && reaches(spec, answer.lot, balloon)) return { balloon, ask, lot: answer.lot, moves };
      }
    }
    return null;
  }

  /** The largest group that something can be done for, without a friend leaving a stall if that can be. */
  function choose() {
    let lending = null;
    for (const balloon of (desk.plan?.balloons(Infinity) ?? []).filter((one) => !one.help && one.first <= desk.seen)) {
      const remedy = remedyFor(balloon);
      if (remedy && !remedy.moves) return remedy;
      lending ??= remedy;
    }
    return lending;
  }

  function forget() {
    clearTimeout(later);
    step = 0;
    about = '';
  }

  /** The first step: the balloon in the middle of the screen, and Pip's hand on it. */
  function show({ balloon }) {
    desk.building.tab(null);
    // A balloon hangs there only once somebody has missed something.
    if (balloon.first > desk.t) desk.sun.turn(balloon.first);
    desk.camera.show(balloon.x, balloon.y);
    desk.say('balloon');
    clearTimeout(later);
    // The balloons move with the next picture, so the hand waits for that.
    later = setTimeout(() => {
      const n = hanging().findIndex((one) => one.need === balloon.need && one.x === balloon.x && one.y === balloon.y);
      if (step === 1 && n >= 0) desk.ui.say(coachLine('balloon'), { point: `balloon-${n}` });
    }, 150);
  }

  /** The second step: what helps, in the strip, and where it would come, lit in the park. */
  function point({ ask, lot }) {
    const stall = Boolean(THINGS[ask.kind].friend);
    desk.camera.show(lot.x + 0.5, lot.y + 0.5);
    desk.building.tab(stall ? 'stalls' : 'green');
    desk.view.ghost({ kind: ask.kind, x: lot.x, y: lot.y, fits: true, face: lot.face });
    const how = { point: `item-${ask.kind}` };
    if (stall) {
      desk.say('point');
      desk.ui.say(coachLine('point'), how);
      return;
    }
    const line = { key: 'pip.point' };
    desk.hush();
    desk.ui.say(line, how);
    desk.read(line);
  }

  /** The third step: Pip puts it down. A friend leaves a stall only on a yes. */
  function put({ balloon }) {
    desk.sun.turn(balloon.lead);
    desk.view.ghost(null);
    desk.building.tab(null);
    // Turning the sun brings along what was put down later today, so the place is asked again.
    const now = remedyFor(balloon);
    if (!now) {
      desk.say('nice');
      return;
    }
    desk.camera.show(now.lot.x + 0.5, now.lot.y + 0.5);
    if (!now.moves) {
      desk.building.ask(now.ask);
      return;
    }
    const lender = desk.park.state.things.find((thing) => thing.id === now.ask.from);
    desk.ui.say({ key: 'play.refuse.no-friend' }, {
      offer: {
        kind: lender.kind,
        onYes() {
          if (desk.building.ask(now.ask)) desk.hush();
        },
      },
    });
  }

  /** Words with Pip's hand on his backpack, where the book "How it works" is. @param {'lost'|'anything'} key */
  function book(key) {
    const line = { key: `pip.${key}` };
    desk.hush();
    desk.ui.say(line, { point: 'pack' });
    desk.read(line);
  }

  return {
    reset: forget,
    /** The first visit to a free island says once that everything may, and where to look. */
    welcomeFree() {
      const help = desk.state().save.islands[desk.island.n]?.help ?? {};
      if (!desk.island.free || help[FREE_WELCOME] === 9) return;
      book('anything');
      desk.keep({ help: { ...help, [FREE_WELCOME]: 9 } });
    },
    /** A tap on a balloon: the sun goes back to just before it, so there is time to help. */
    balloon(balloon) {
      desk.audio.sfx('balloonTap');
      desk.camera.show(balloon.x, balloon.y);
      desk.sun.turn(clampTick(balloon.lead));
    },
    /** A tap on Pip, the next step. Without anything to help with he names something nice. */
    tap() {
      // On the free island with its balloons off, Pip speaks of none.
      const quiet = desk.island?.free && desk.state().save.freeBalloons !== true;
      const remedy = quiet ? null : choose();
      if (!remedy) {
        forget();
        // With a balloon up there is nothing to add; without one, who tapped may be looking for something.
        if (!quiet && desk.plan?.balloons(Infinity).some((one) => !one.help && one.first <= desk.seen)) desk.say('nice');
        else book('lost');
        return;
      }
      const key = `${remedy.balloon.need} ${remedy.balloon.x} ${remedy.balloon.y}`;
      step = key === about ? (step % 3) + 1 : 1;
      about = key;
      clearTimeout(later);
      [show, point, put][step - 1](remedy);
    },
  };
}
