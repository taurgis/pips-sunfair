/**
 * @file The fullest parks of the free island, built by the park's own rules, as a child could build them: rides,
 * trains, and stalls, green and decoration until nothing fits. Nothing overlaps and every path is grown by the park.
 * For measuring the budgets (tests, the browser, the painter).
 *
 * `everyArea` is the measure of the plan: 40 rides, 3 trains and 400 things. It needs all six areas, because on the
 * two areas of version 1 they do not fit together. `version1` is as full an island as a child can have now: thirty
 * rides with three trains (more rides fit with fewer trains).
 */
import { createPark, newState, packPark } from '../../src/core/park/index.js';
import { exportSave } from '../../src/platform/store.js';
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { N } from '../../src/shared/iso.js';

const AREA_NAMES = /** @type {const} */ (['meadow', 'garden', 'beach', 'forest', 'rocks', 'snow']);
const SMALL = ['carousel', 'teacups', 'giraffe-slide', 'sunflower-wheel'];
const STALLS = ['icecream', 'drinks', 'chips', 'toilet'];
/** Where a coaster is drawn, in the order in which it is tried: middle and half widths. */
const COASTERS = [[42, 46, 6, 4], [24, 46, 6, 4], [36, 24, 5, 5], [28, 22, 5, 4], [40, 34, 4, 4], [33, 50, 8, 5], [48, 44, 6, 5]];

/** The line of a finger that goes round an oval. */
const round = (cx, cy, rx, ry, steps) => Array.from({ length: steps }, (_, i) => {
  const a = (i / (steps - 1)) * Math.PI * 2.02;
  return /** @type {[number, number]} */ ([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
});

/** A free island and every place on its open land, in the order given. */
function island(all, order) {
  const state = newState('free');
  if (all) state.open = [...AREA_NAMES];
  const park = createPark(state);
  const { ground, area } = park.world;
  const spots = [];
  for (let tile = 0; tile < N * N; tile++) {
    if (ground[tile] && state.open.includes(AREA_NAMES[area[tile]])) spots.push([tile % N, Math.floor(tile / N)]);
  }
  spots.sort((a, b) => order(a) - order(b) || a[1] - b[1] || a[0] - b[0]);
  return { park, spots };
}

/** Put a ride on the first of the places where it fits. @param {import('../../src/contracts.js').Face} [face] */
const ride = (park, kind, places, face) => places.some(([x, y]) => park.ask({ do: 'ride', kind, x, y, face }, 0).ok);

/** Small rides in turns, until there are `most` or none fits. */
function fill(park, spots, kinds, most, face) {
  let failed = 0;
  for (let i = 0; park.state.rides.length < most && failed < kinds.length; i++) {
    failed = ride(park, kinds[i % kinds.length], spots, face) ? 0 : failed + 1;
  }
}

/** The gifts, a coaster from a drawn line, and one of every ride. */
function firsts(park, spots, at = {}, face = undefined) {
  ride(park, 'moonflower', at.moonflower ? [at.moonflower, ...spots] : spots, face);
  ride(park, 'sun-clock', at.clock ? [at.clock, ...spots] : spots, face);
  COASTERS.some(([cx, cy, rx, ry]) => park.ask({ do: 'track', line: round(cx, cy, rx, ry, 60) }, 0).ok);
  for (const kind of ['caterpillar-train', 'swan-pond', ...SMALL.slice().reverse()]) if (RIDES[kind]) ride(park, kind, spots, face);
}

/** A train along each of the lines where one can lie, at most three. */
function trains(park, lines, steps) {
  for (const [cx, cy, rx, ry] of lines) {
    if ((park.state.trains?.length ?? 0) >= 3) return;
    park.ask({ do: 'train', line: round(cx, cy, rx, ry, steps) }, 0);
  }
}

/** Stalls all over, then green and decoration until there are `most` things or the land is full. */
function things(park, spots, most) {
  const small = Object.keys(THINGS).filter((kind) => !THINGS[kind].friend);
  const step = Math.max(1, Math.floor(spots.length / 40));
  for (let s = 0, n = 0; s < spots.length && n < 40; s += step) {
    const [x, y] = spots[s];
    if (park.ask({ do: 'thing', kind: STALLS[n % STALLS.length], x, y }, 0).ok) n++;
  }
  for (let s = 0, n = 0; park.state.things.length < most && s < spots.length * 4; s++) {
    const [x, y] = spots[(s * 37) % spots.length];
    park.ask({ do: 'thing', kind: small[n++ % small.length], x, y }, 0);
  }
}

/** 40 rides, 3 trains and 400 things on all six areas. */
export function everyArea() {
  const { park, spots } = island(true, ([x, y]) => Math.abs(y - 44) * 3 + Math.abs(x - 32));
  const kinds = ['caterpillar-train', 'swan-pond', ...SMALL.slice().reverse()];
  firsts(park, spots);
  fill(park, spots, kinds, 30);
  trains(park, [[32, 45, 23, 17], [32, 30, 15, 12], [33, 51, 19, 9], [20, 48, 8, 8], [46, 44, 9, 9], [32, 40, 27, 22]], 90);
  fill(park, spots, kinds, 40);
  things(park, spots, 400);
  return park;
}

/** The fullest free island of version 1: meadow and garden, three trains, and whatever else fits. */
export function version1() {
  // From the south up: in this order the rides leave room for three trains.
  const { park, spots } = island(false, ([x, y]) => x - y * 100);
  // The rides look south: the lines of the trains were found so, and the paths of turned rides would cross them.
  firsts(park, spots, { moonflower: [14, 41], clock: [28, 33] }, 0);
  const small = [...SMALL.slice(1), SMALL[0]];
  // One train on the empty land, two more where the rides left a way.
  trains(park, [[41, 24, 11, 4]], 60);
  fill(park, spots, small, 30, 0);
  trains(park, [[34, 47, 8, 11], [24, 22, 7, 5]], 60);
  fill(park, spots, small, 40, 0);
  things(park, spots, 400);
  return park;
}

/**
 * The text of a save with this park as the free island of island 1, and a second day on its own island so that the
 * free one is offered: for `localStorage`, or to restore in the grown-ups corner.
 * @param {import('../../src/contracts.js').Park} park
 */
export function saveOf(park) {
  const home = { ...newState('home'), day: 2 };
  const first = { park: packPark(home), yesterday: packPark(home), free: packPark(park.state), album: [], help: {}, guests: {}, face: 0 };
  return exportSave({ islands: [first, null, null], last: 0, muted: true, soundChosen: true });
}
