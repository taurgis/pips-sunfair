/** @file The evening: the card with how it went, and the letter for tomorrow. */
import { packPark } from '../core/park/index.js';
import { clampTick } from '../shared/clock.js';
import { LETTERS_FROM } from '../shared/first-days.js';

/** @typedef {import('./game.js').Desk} Desk */

/**
 * @param {Desk} desk
 * @param {{ dayDone(): 'limit'|'break'|null, onLimit(): void, onCard?(): void }} hooks a day is never stopped halfway.
 *   `onCard`: the card is about to show, and nothing else may lie over it
 */
export function createEvening(desk, { dayDone, onLimit, onCard = () => {} }) {
  /** @type {import('../contracts.js').EveningCard|null} */
  let card = null;

  function hide() {
    if (!card) return;
    card = null;
    desk.ui.evening(null);
  }

  return {
    get showing() { return Boolean(card); },
    hide,
    reach() {
      if (!desk.plan) return;
      // On the first day the sun stands still until the first ride is there.
      const { day, island, rides } = desk.park.state;
      if (day === 1 && island === 'home' && !rides.length) {
        desk.sun.turn(0);
        return;
      }
      const score = desk.plan.score();
      const result = desk.park.evening(score);
      desk.keep();
      const { state, world } = desk.park;
      const next = world.areas.find((area) => area.hearts > state.hearts);
      card = {
        happy: score.happy,
        visitors: score.visitors,
        hearts: result.hearts,
        next: next ? { area: next.name, left: next.hearts - state.hearts } : null,
        opens: result.opens,
        letters: state.day >= LETTERS_FROM ? ['plain', 'warm', 'rain'] : ['plain'],
      };
      desk.hush();
      onCard();
      desk.ui.evening(card);
      desk.say(card.letters.length > 1 ? 'letters' : 'evening');
      desk.audio.sfx('evening');
      if (result.hearts) desk.audio.sfx('heart', { count: result.hearts });
    },
    /** @param {import('../contracts.js').DayKind} kind */
    letter(kind) {
      // What the park of the game falls back on. A morning on the free island leaves it alone.
      const before = desk.island.free ? {} : { yesterday: packPark(desk.park.state) };
      desk.park.morning(kind);
      desk.audio.sfx('letter');
      desk.audio.sfx('morning');
      hide();
      desk.sun.restart();
      desk.view.changed();
      desk.keep(before);
      desk.building.close();
      desk.replan();
      const rest = dayDone();
      if (rest === 'limit') onLimit();
      else if (rest === 'break') desk.say('rest');
    },
    /** @param {string} area the cloud over it blows away */
    open(area) {
      const what = { do: /** @type {const} */ ('open'), area: /** @type {import('../contracts.js').AreaName} */ (area) };
      if (desk.park.ask(what, clampTick(desk.t)).ok === false) return;
      desk.view.blow(area);
      desk.say('wake');
      desk.audio.sfx('cloud');
      desk.keep();
    },
  };
}
