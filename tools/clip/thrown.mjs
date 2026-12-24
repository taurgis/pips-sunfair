/**
 * @file Parks thrown together: asked of the park itself, at random, and then changed at random moments of the
 * day, as a child would who drags the sun and puts down, moves and takes away.
 */
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { N } from '../../src/shared/iso.js';
import { rnd } from '../../src/core/day/rnd.js';
import { createPark, newState } from '../../src/core/park/index.js';
import { sizeOf } from '../../src/core/park/stays.js';

const RIDE_KINDS = Object.keys(RIDES);
const THING_KINDS = Object.keys(THINGS);
/** Stalls, bins and benches come up more often than the rest, or nobody would use them. */
const OFTEN = ['icecream', 'drinks', 'toilet', 'chips', 'bin', 'bench'].filter((kind) => THINGS[kind]);

export function throwPark(seed) {
  const park = createPark(newState('free'));
  let turn = 0;
  const next = (below) => (rnd(seed, turn++, 77) * below) | 0;
  const pick = (list) => list[next(list.length)];
  const here = () => ({ x: 17 + next(30), y: 26 + next(30) });

  function add(at) {
    const what = next(10);
    if (what < 4) park.ask({ do: 'ride', kind: pick(RIDE_KINDS), ...here() }, at);
    else if (what < 9) park.ask({ do: 'thing', kind: what < 7 ? pick(OFTEN) : pick(THING_KINDS), ...here() }, at);
    else {
      const { x, y } = here();
      const across = next(2);
      park.ask({ do: 'path', tiles: Array.from({ length: 3 + next(8) }, (_, i) => (y + (across ? 0 : i)) * N + x + (across ? i : 0)) }, at);
    }
  }

  function change(at) {
    const what = next(10);
    const { rides, things, paths } = park.state;
    const stays = [...rides, ...things];
    if (what < 4 || !stays.length) add(at);
    else if (what < 6) park.ask({ do: 'remove', id: pick(stays).id }, at);
    else if (what < 8) {
      const one = pick(stays);
      const [w, h] = sizeOf(one);
      const [x, y] = one.tile === undefined ? [one.x, one.y] : [one.tile % N, Math.floor(one.tile / N)];
      // Every second time it is turned where it stands.
      if (next(2)) park.ask({ do: 'move', id: one.id, x: x + w / 2, y: y + h / 2, face: one.face ? 0 : 1 }, at);
      else park.ask({ do: 'move', id: one.id, ...here() }, at);
    }
    else {
      const tiles = [...paths.keys()];
      if (tiles.length) park.ask({ do: 'unpath', tiles: [pick(tiles), pick(tiles)] }, at);
    }
  }

  const asks = 10 + next(50);
  for (let i = 0; i < asks; i++) add(0);
  /** The park as it is at eight, and after each of some moments of the day. */
  const days = [{ at: 0, input: { ...park.dayInput(), day: 8, kind: ['plain', 'plain', 'warm', 'rain'][seed % 4] } }];
  let at = 0;
  for (let moment = 0; moment < 3; moment++) {
    at += 60 + next(320);
    for (let i = 1 + next(4); i > 0; i--) change(at);
    days.push({ at, input: { ...park.dayInput(), day: 8, kind: days[0].input.kind } });
  }
  return days;
}
