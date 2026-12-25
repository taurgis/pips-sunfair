/** @file Parks for tests: the meadow and the garden of the sketch, and parks thrown together. */
import assert from 'node:assert/strict';
import { createPark, newState, packPark } from '../../../src/core/park/index.js';
import { turnOnSpot } from '../../../src/core/park/stays.js';
import { RIDES, THINGS } from '../../../src/shared/catalog/index.js';
import { rnd } from '../../../src/core/world/noise.js';

const RIDES_OF_SKETCH = [
  ['carousel', 28, 52], ['caterpillar-train', 39, 52], ['teacups', 24, 58], ['swan-pond', 41, 41], ['giraffe-slide', 50, 53],
  ['sunflower-wheel', 25, 37], ['carousel', 25, 23], ['teacups', 40, 37], ['swan-pond', 50, 41],
];
const THINGS_OF_SKETCH = [
  ['icecream', 19, 45], ['drinks', 18, 45], ['chips', 26, 62], ['drinks', 28, 60], ['drinks', 38, 36], ['chips', 38, 40],
  ['chips', 42, 53], ['toilet', 41, 44], ['chips', 22, 46], ['drinks', 44, 42], ['icecream', 28, 39], ['toilet', 28, 59],
  ['bin', 28, 54], ['bin', 37, 39], ['bin', 40, 54], ['bench', 30, 45], ['parasol', 34, 48], ['shelter', 29, 41],
  ['lamp', 34, 52], ['tree', 27, 47], ['pink', 36, 30], ['tulip', 35, 46], ['flag', 30, 57], ['fence', 29, 57],
];

/** A new park of the game in which the garden is open and the cart is full. */
export function richState() {
  const park = createPark();
  park.evening({ visitors: 100, rode: 100, happy: 100, hearts: 500, wishes: [] });
  park.ask({ do: 'open', area: 'garden' }, 0);
  return { ...park.state, cart: 60, known: [...new Set([...park.state.known, 'coaster'])] };
}

/** The meadow and the garden of the park that the owner played. */
export function sketchPark() {
  const park = createPark(richState());
  for (const [kind, x, y] of RIDES_OF_SKETCH) park.ask({ do: 'ride', kind, x, y }, 0);
  for (const [kind, x, y] of THINGS_OF_SKETCH) park.ask({ do: 'thing', kind, x, y }, 0);
  return park;
}

/** Where the low track of `lowTrackState` runs: a row of free grass beside its station, clear of the avenue. */
export const LOW = [25, 26, 27, 28, 29, 30, 34, 35, 36].map((x) => 43 * 64 + x);

/** A rich park with a coaster whose track is low outside its station. The stand-in for CO draws none, so it is added. */
export function lowTrackState() {
  const park = createPark(richState());
  park.ask({ do: 'track', line: Array.from({ length: 12 }, (_, i) => [25 + i, 45]) }, 0);
  const rides = park.state.rides.map((ride) => (ride.kind === 'coaster' ? { ...ride, track: { ...ride.track, low: [...LOW] } } : ride));
  return { ...park.state, rides };
}

const KINDS = Object.keys(THINGS);
const RIDE_KINDS = Object.keys(RIDES).filter((kind) => !RIDES[kind].giant && kind !== 'coaster');

/**
 * What the steps back and forward of a park must hold, kept beside it as texts. For parks whose sun only goes on.
 * @param {import('../../../src/contracts.js').Park} park
 */
export function stepsOf(park) {
  const back = [];
  const forward = [];
  return {
    get ahead() { return forward.length; },
    /** The park was changed; `before` is how it was. After some steps back, those are kept as steps back too. */
    changed(before) {
      if (forward.length) back.push(before, ...forward.splice(0).reverse());
      back.push(before);
    },
    /** One step back or forward, checked. @param {'undo'|'redo'} way @returns {boolean} false when there was none */
    take(way, where) {
      const [from, to] = way === 'undo' ? [back, forward] : [forward, back];
      const text = packPark(park.state);
      assert.equal(way === 'undo' ? park.canUndo : park.canRedo, from.length > 0, `${where}: can ${way}`);
      if (!park[way]()) return false;
      to.push(text);
      assert.equal(packPark(park.state), from.pop(), `${where}: ${way}`);
      return true;
    },
  };
}

/** A source of numbers that is the same every time. */
export function chance(seed) {
  let n = 0;
  return (below) => Math.floor(rnd(seed, n++, 99) * below);
}

/** Something that a child could ask, much of it on or near what is there. */
export function randomAsk(park, pick) {
  const { rides, things, paths } = park.state;
  const stays = [...rides, ...things];
  const some = (list) => list[pick(list.length)];
  const id = stays.length && pick(8) ? some(stays).id : pick(50);
  const [x, y] = pick(10) ? [18 + pick(30) + pick(10) / 10, 24 + pick(38) + pick(10) / 10] : [pick(70) - 3, pick(70) - 3];
  const tile = () => Math.max(0, Math.min(4095, Math.floor(y) * 64 + Math.floor(x)));
  const line = () => {
    const [from, step] = [tile(), some([1, -1, 64, -64])];
    return Array.from({ length: 1 + pick(12) }, (_, i) => from + i * step).filter((t) => t >= 0 && t < 4096);
  };
  const drawn = () => Array.from({ length: 6 + pick(8) }, (_, i) => /** @type {[number, number]} */ ([x + i, y + (i % 3)]));
  /** Half of what is put down or moved is asked to look some way. */
  const facing = () => (pick(2) ? { face: /** @type {0|1|2|3} */ (pick(4)) } : {});
  /** A turn where something stands. */
  const turn = () => {
    const stay = stays.find((other) => other.id === id);
    if (!stay) return { do: 'move', id, x, y };
    const face = /** @type {0|1|2|3} */ (((stay.face ?? 0) + 1 + pick(3)) % 4);
    const [px, py] = turnOnSpot(stay, face);
    return { do: 'move', id, x: px, y: py, face };
  };
  switch (pick(16)) {
    case 0: case 1: case 2: return { do: 'ride', kind: some(RIDE_KINDS), x, y, ...facing() };
    case 3: case 4: case 5: return { do: 'thing', kind: some(KINDS), x, y, ...facing(), ...(pick(2) && things.length ? { from: some(things).id } : {}) };
    case 6: return pick(2) ? { do: 'move', id, x, y, ...facing() } : turn();
    case 7: case 8: return { do: 'remove', id };
    case 9: return { do: 'path', tiles: line() };
    case 10: return { do: 'unpath', tiles: paths.size && pick(4) ? [some([...paths.keys()])] : line() };
    case 11: return { do: 'paint', id, paint: pick(12) };
    case 12: return { do: 'theme', theme: pick(3) ? 'winter' : null, ...(pick(3) ? { id } : pick(2) ? { area: some(['meadow', 'garden']) } : {}) };
    case 13: return { do: 'track', line: drawn() };
    default: return { do: 'thing', kind: some(KINDS), x, y };
  }
}

export { newState };
