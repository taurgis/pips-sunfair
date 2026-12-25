/**
 * @file Parks thrown together: asked of the park itself, at random, and then changed at random moments of the
 * day, as a child would who drags the sun and puts down, turns, moves and takes away. Half of what is put down is asked
 * to look some way, and half of the moves are turns where something stands. In every other park water is drawn too.
 */
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { N } from '../../src/shared/iso.js';
import { rnd } from '../../src/core/day/rnd.js';
import { createPark, newState } from '../../src/core/park/index.js';
import { turnOnSpot } from '../../src/core/park/stays.js';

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
  const facing = () => (next(2) ? { face: /** @type {0|1|2|3} */ (next(4)) } : {});

  /** A round that fills, or grass over a part of one. */
  function splash(at) {
    const { x, y } = here();
    const [w, h] = [4 + next(5), 3 + next(4)];
    const tiles = [];
    for (let i = 0; i < w; i++) tiles.push(y * N + x + i, (y + h - 1) * N + x + i);
    for (let j = 1; j < h - 1; j++) tiles.push((y + j) * N + x, (y + j) * N + x + w - 1);
    park.ask({ do: next(4) ? 'water' : 'dry', tiles }, at);
  }

  function add(at) {
    if (seed % 2 && !next(6)) splash(at);
    const what = next(10);
    if (what < 4) park.ask({ do: 'ride', kind: pick(RIDE_KINDS), ...here(), ...facing() }, at);
    else if (what < 9) park.ask({ do: 'thing', kind: what < 7 ? pick(OFTEN) : pick(THING_KINDS), ...here(), ...facing() }, at);
    else {
      const { x, y } = here();
      const across = next(2);
      park.ask({ do: 'path', tiles: Array.from({ length: 3 + next(8) }, (_, i) => (y + (across ? 0 : i)) * N + x + (across ? i : 0)) }, at);
    }
  }

  /** Somewhere else, or turned where it stands. */
  function move(stay, at) {
    if (next(2)) park.ask({ do: 'move', id: stay.id, ...here() }, at);
    else {
      const face = /** @type {0|1|2|3} */ (((stay.face ?? 0) + 1 + next(3)) % 4);
      const [x, y] = turnOnSpot(stay, face);
      park.ask({ do: 'move', id: stay.id, x, y, face }, at);
    }
  }

  function change(at) {
    const what = next(10);
    const { rides, things, paths } = park.state;
    const stays = [...rides, ...things];
    if (what < 4 || !stays.length) add(at);
    else if (what < 6) park.ask({ do: 'remove', id: pick(stays).id }, at);
    else if (what < 8) move(pick(stays), at);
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
