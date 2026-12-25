/**
 * The parks in which the game itself is measured (game.js): a first day, the fullest island (game-full-park.js), and an island with room in it
 * on which the rails are laid. All are made and read by the game's own rules.
 */
import { createPark, newState, readPark } from '../src/core/park/index.js';
import { N } from '../src/shared/iso.js';
import { FULL_PARK } from './game-full-park.js';

/** Rides and things near the avenue, as a child might put them on the first day. */
const FIRST = [['ride', 'carousel', 28, 44], ['ride', 'teacups', 36, 44], ['thing', 'icecream', 30, 39], ['thing', 'toilet', 35, 39],
  ['thing', 'bench', 30, 47], ['thing', 'tulip', 34, 47], ['thing', 'tree', 27, 40]];

/** Where each ride is asked for on the island with room; the park moves it to the nearest spot where it fits. */
const RIDES_AT = [['moonflower', 32, 40], ['sun-clock', 32, 40], ['carousel', 32, 42], ['teacups', 33, 42], ['swan-pond', 32, 44],
  ['sunflower-wheel', 36, 40], ['caterpillar-train', 35, 36], ['giraffe-slide', 36, 41], ['carousel', 29, 44], ['teacups', 26, 40],
  ['swan-pond', 32, 47], ['sunflower-wheel', 36, 46], ['caterpillar-train', 32, 32], ['giraffe-slide', 26, 44], ['carousel', 32, 32],
  ['teacups', 25, 34], ['swan-pond', 30, 28], ['sunflower-wheel', 32, 48], ['caterpillar-train', 32, 27], ['giraffe-slide', 34, 31],
  ['carousel', 32, 27], ['teacups', 32, 54], ['swan-pond', 33, 54], ['sunflower-wheel', 30, 48], ['caterpillar-train', 28, 54],
  ['giraffe-slide', 21, 49], ['carousel', 37, 54], ['teacups', 24, 54]];

export function quietPark() {
  const park = createPark(newState('home'));
  for (const [what, kind, x, y] of FIRST) park.ask({ do: what, kind, x, y }, 0);
  return park;
}

export const fullPark = () => createPark(readPark(FULL_PARK));

/** Many rides and no stalls: on the fullest island there is no room left for another coaster. */
export function layingPark() {
  const park = createPark(newState('free'));
  // Everything looks south, so that the strokes below find the same island on every device and in every version.
  for (const [kind, x, y] of RIDES_AT) park.ask({ do: 'ride', kind, x, y, face: 0 }, 0);
  return park;
}

/** A day of this park, without friends who come by name. */
export const dayOf = (park) => ({ ...park.dayInput(), guests: [] });

const straight = (x, y) => Array.from({ length: 28 }, (_, i) => [x + 0.5 + i / 2, y + 0.5]);
const oval = ([cx, cy, rx, ry]) => Array.from({ length: 49 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2;
  return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
});

/** Strokes to try for a coaster and then for a train on the island with room: the first one that the park takes is used. */
export const COASTER_LINES = [[6, 34], [44, 34], [8, 8]].map(([x, y]) => straight(x, y));
export const TRAIN_LINES = [[46, 46, 8, 6], [46, 52, 8, 6], [40, 58, 8, 6]].map(oval);

/**
 * A lake that fills the screen, with lamps on its banks and two bridges over it (docs/water.md): is the water light
 * enough on an old iPad? `middle`: where the camera looks.
 */
export function lakePark() {
  const park = createPark(newState('free'));
  const [left, top, wide, deep] = [34, 38, 10, 14];
  const tiles = (w, h, at) => Array.from({ length: w * h }, (_, i) => (at[1] + Math.floor(i / w)) * N + at[0] + (i % w));
  park.ask({ do: 'water', tiles: tiles(wide, deep, [left, top]) }, 0);
  for (const y of [top + 4, top + 9]) park.ask({ do: 'path', tiles: tiles(wide + 2, 1, [left - 1, y]) }, 0);
  for (let y = top; y < top + deep; y += 3) for (const x of [left - 1, left + wide]) park.ask({ do: 'thing', kind: 'lamp', x, y }, 0);
  return { park, middle: [left + wide / 2, top + deep / 2], water: park.state.water?.size ?? 0 };
}
