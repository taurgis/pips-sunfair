/** @file What the child has just done and what a new morning brings: the lines that follow, and what counts as learnt. */
import { RIDES, THINGS } from '../shared/catalog/index.js';
import { rides } from './coach-lessons.js';

/** @typedef {import('./game.js').Desk} Desk */

/** What somebody misses for the first time, and the line that goes with it (coach.js). */
export const NEW_NEEDS = ['thirsty', 'paper', 'toilet'];

/**
 * @param {Desk} desk
 * @param {{ learnt(name: string): boolean, mark(name: string): void, tell(event: any, how?: { still?: () => boolean }): void,
 *   tab(): (string|null) }} pip
 */
export function createNotes(desk, { learnt, mark, tell, tab }) {
  let open = 0;
  let count = 0;
  let trains = 0;
  /** How many tiles are wet, and in which park they were counted. */
  let wet = 0;
  let counted = null;
  const wetted = () => desk.park.state.water?.size ?? 0;
  const running = () => (desk.park.state.trains ?? []).filter((train) => train.until === undefined).length;

  /** What stands in the park now is no news. */
  function look() {
    open = desk.park.state.open.length;
    count = rides(desk).length;
    trains = running();
    wet = wetted();
    counted = desk.park;
  }

  return {
    look,
    /** Another park is put on the screen. */
    forget() {
      open = 0;
    },
    morning() {
      const { state } = desk.park;
      if (state.open.length > open && open) tell('wake');
      look();
      const gift = state.known.find((kind) => RIDES[kind]?.once && !rides(desk).some((ride) => ride.kind === kind));
      if (gift && !learnt('gift')) tell('gift', { still: () => !learnt('gift') });
    },
    /** What the child has done since the last picture, whatever the hand was showing. @param {number} day */
    step(day) {
      const { state } = desk.park;
      const now = rides(desk);
      if (now.length > count && day === 1) {
        if (count === 0) tell('coming', { still: () => rides(desk).length > 0 });
        if (now.length >= 3 && state.cart === 0) {
          tell('all');
          if (tab() === 'rides') desk.building.tab(null);
        }
      }
      count = now.length;
      if (running() > trains && !learnt('train')) {
        tell('toot');
        mark('train');
      }
      trains = running();
      // Water that the child drew: a park that came with water counts for nothing.
      if (desk.park === counted && wetted() > wet && !learnt('water')) mark('water');
      wet = wetted();
      counted = desk.park;
      if (now.some((ride) => ride.kind === 'coaster')) mark('track');
      if (now.some((ride) => RIDES[ride.kind]?.once)) mark('gift');
      // Who put down what helps before anybody missed it has understood it: that line is skipped (onboarding.md 5).
      for (const thing of state.things) {
        const { serves, helps = [] } = thing.until === undefined ? THINGS[thing.kind] ?? {} : {};
        for (const need of [serves, ...helps]) if (need && NEW_NEEDS.includes(need) && !learnt(need)) mark(need);
      }
      const kind = state.kind === 'warm' ? 'tree' : 'parasol';
      if (state.kind !== 'plain' && state.things.some((thing) => thing.kind === kind && thing.since === state.day)) mark(state.kind);
      if (state.open.length > open) {
        tell('wake');
        open = state.open.length;
      }
      if (desk.plan?.input.guests?.length && !learnt('guest')) {
        tell('guest');
        mark('guest');
      }
    },
  };
}
