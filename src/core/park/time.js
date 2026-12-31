/** @file The sun that is let go, the evening and the next morning. */
import { AREAS, VERSION_AREAS } from '../../shared/catalog/index.js';
import { WATER_DAY } from '../../shared/first-days.js';
import { boatsAnew } from './afloat.js';
import { openArea } from './areas.js';
import { MOST_RIDES } from './build.js';
import { liftGrown } from './edit.js';
import { balance } from './friends.js';
import { giveGift } from './gifts.js';
import { giveNewcomer } from './newcomers.js';
import { carryPaths } from './paths.js';
import { liveRides, nextId } from './stays.js';

/** From this day on the chest of rails is there (docs/onboarding.md). */
const COASTER_DAY = 2;

/**
 * The sun was let go at `u`: everything put down today is there from u on at the latest, and what was taken away
 * today is gone from u on (docs/design.md section 3). What then never was there goes.
 * @returns {{ list: any[], changed: boolean }}
 */
function carry(list, u) {
  let changed = false;
  const carried = [];
  /** What never was there, and what it was before. @type {Map<number, number|undefined>} */
  const never = new Map();
  for (const stay of list) {
    if (stay.opens <= u && !(stay.until > u)) {
      carried.push(stay);
      continue;
    }
    changed = true;
    const moved = { ...stay, opens: Math.min(stay.opens, u) };
    if (stay.until !== undefined) moved.until = Math.min(stay.until, u);
    if (moved.until === undefined || moved.until > moved.opens) carried.push(moved);
    else never.set(moved.id, moved.was);
  }
  // Who came out of one of those came out of what that one came from.
  for (const [i, stay] of carried.entries()) {
    let { was } = stay;
    while (never.has(was)) was = never.get(was);
    if (was !== stay.was) carried[i] = { ...stay, was };
  }
  return { list: carried, changed };
}

/** Changes rides, things and paths of a state, or of a step that can be undone. @returns {boolean} whether it did */
export function carryAll(state, u) {
  const rides = carry(state.rides, u);
  const things = carry(state.things, u);
  state.rides = rides.list;
  state.things = things.list;
  let trains = false;
  if (state.trains) {
    const carried = carry(state.trains, u);
    state.trains = carried.list;
    trains = carried.changed;
  }
  const paths = carryPaths(state.paths, u);
  let water = false;
  if (state.water) {
    water = carryPaths(state.water, u);
    if (!state.water.size) delete state.water;
  }
  return rides.changed || things.changed || trains || paths || water;
}

/** The first area of this version that the hearts are enough for, and that is still under clouds. */
const dueArea = (state) => (state.island !== 'home' ? null
  : AREAS.find((area) => VERSION_AREAS.includes(area.name) && !state.open.includes(area.name) && state.hearts >= area.hearts)?.name ?? null);

/** The hearts of the evening. The best version of a day counts, and hearts never go away. */
export function evening(state, score) {
  const added = Math.max(0, score.hearts - state.counted);
  state.hearts += added;
  state.counted = Math.max(state.counted, score.hearts);
  return { hearts: added, opens: dueArea(state) };
}

/** A new day: everything that stands there stands there from the start, and the cart is filled, up to forty rides. */
export function morning(state, world, kind, crowd) {
  state.day += 1;
  state.kind = kind;
  if (crowd === undefined) delete state.crowd;
  else state.crowd = crowd;
  state.counted = 0;
  // The bits of path that grew for what has gone are swept away before the gate opens.
  for (const stay of [...state.rides, ...state.things]) if (stay.until !== undefined) liftGrown(state, world, { ...stay, opens: 0 }, 0);
  const fresh = (list) => list.filter((stay) => stay.until === undefined).map(({ was: _was, ...stay }) => ({ ...stay, opens: 0 }));
  state.rides = fresh(state.rides);
  state.things = fresh(state.things);
  if (state.trains) state.trains = fresh(state.trains);
  if (!state.trains?.length) delete state.trains;
  const still = (stretches) => new Map([...stretches].filter(([, stay]) => stay.until === undefined).map(([tile]) => [tile, { opens: 0 }]));
  state.paths = still(state.paths);
  if (state.water) state.water = still(state.water);
  if (!state.water?.size) delete state.water;
  // What this version did not understand of the weather is over with that day.
  if (state.kept) state.kept = state.kept.filter((text) => JSON.parse(text)[1] !== 'kind');
  // Water and rails are what they are for the whole morning: the boats look where they can go.
  boatsAnew(state, world, 0);
  if (state.island !== 'home') return;
  // With forty rides, on the island and on the cart together, the cart brings no more.
  state.cart = Math.max(state.cart, Math.min(state.cart + 2, MOST_RIDES - liveRides(state).length));
  const had = state.known.length;
  if (state.day >= COASTER_DAY && !state.known.includes('coaster')) state.known.push('coaster');
  // The lily boats come with the water.
  if (state.day >= WATER_DAY && !state.known.includes('lily-boats')) state.known.push('lily-boats');
  giveGift(state, state.open);
  // The app opens an area in the evening; should it not have, it opens now.
  const area = dueArea(state);
  if (area) {
    openArea(state, world, area, 0, nextId(state));
    boatsAnew(state, world, 0);
  }
  giveNewcomer(state, state.known.length > had || Boolean(area));
  balance(state, 0);
}
