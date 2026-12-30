/**
 * @file The Moon ferry (docs/rides/moon-ferry.md): a ride on a drawn track like the coaster (coaster.js), with a boat
 * in two halves, four rows of two seats. While it is under way the mole of the boathouse waves their lantern as the
 * boat passes, and in the evening the moon at the top opens an eye when the boat comes up to it.
 */
import { STATION } from '../../core/coaster/rules.js';
import { SORTS } from '../../core/coaster/sorts.js';
import RIDE from '../../shared/catalog/rides/moon-ferry.js';
import { DUSK } from '../sky/index.js';
import { stirring } from '../../shared/stirring.js';
import { trackShow } from './coaster.js';

const { head, gap, ahead, cars } = SORTS.ferry;

export default trackShow({
  sort: SORTS.ferry,
  spec: RIDE,
  model: 'moon-boat',
  shapes: ['front', 'back'],
  gate: { model: 'moon-ferry-gate', long: 0.42 },
  // Where the rows are while the boat stands: from the middle of the station, along the rails.
  rows: Array.from({ length: cars }, (_, i) => ahead.map((row) => head - 2 - i * gap + row)).flat(),
  cue(data, { track, front, k, t, calm }) {
    const under = k > 0 && k < 1;
    let known = stirring.get(data);
    if (!known) stirring.set(data, (known = { moon: false, mole: false }));
    // The moon stays awake while the boat is near the top, the mole while it comes out of their house.
    known.moon = under && t >= DUSK && front > track.lift.to - 3 && front < track.lift.to + 2.5;
    known.mole = under && !calm && front > STATION + track.shed - 1.5 && front < STATION + track.shed + 1.5
      && Math.floor(k * track.seconds * 2) % 2 === 0;
  },
});
