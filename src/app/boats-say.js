/**
 * @file Why boats are in the way, shown without words (docs/water.md section 4): their quay wiggles, and where a new quay
 * would have a round of its own, its picture blinks.
 */
import { RIDES } from '../shared/catalog/index.js';
import { N } from '../shared/iso.js';

/**
 * @param {import('./game.js').Desk} desk
 * @param {any} what what was asked for and refused because of boats
 * @param {[number, number, number?]} [where] a point on the water that was in the way
 */
export function showBoats(desk, what, where) {
  const quays = desk.park.state.rides.filter((ride) => RIDES[ride.kind]?.boats && ride.until === undefined);
  const tile = where ? Math.floor(where[1]) * N + Math.floor(where[0]) : -1;
  const under = quays.filter((ride) => ride.boats?.way.includes(tile));
  desk.view.nod?.((under.length ? under : quays).map((ride) => ride.id));
  const moving = what.do === 'move' ? quays.find((ride) => ride.id === what.id) : undefined;
  const kind = what.do === 'ride' ? what.kind : moving?.kind;
  if (!kind || !RIDES[kind]?.boats) return;
  const spot = desk.park.quayFor?.(kind, what.x, what.y, moving?.id);
  desk.view.there?.(spot ? { kind, ...spot } : null);
}
