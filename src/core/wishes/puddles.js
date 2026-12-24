/**
 * @file Where water stands after rain: the tiles on which a puddle may grow. The land draws them there
 * (render/land/ground.js and the shader in render/gl/), and the mouse jumps in them (core/day/guests.js).
 */
import { rnd } from '../world/noise.js';

const low = (x, y) => rnd(x + 3, y + 3, 21) < 0.2;

/** May a puddle grow on this tile, when it is path or yard? */
export const puddleTile = (x, y) => low(x, y) && !low(x - 1, y) && !low(x, y - 1) && !low(x - 1, y - 1) && !low(x + 1, y - 1);
