/**
 * @file From the gate to a seat of the coaster and back: along the ground to the stairs, up tread by tread, along
 * the front platform to the row, and with a hop over the side of the car. The way out is walked the same from its
 * end to its start. Places are tiles from the middle of the station's lot. A row that lies back past the top of the
 * stairs is reached at a trot: then whoever still climbs below has not got high enough to be in the way.
 */
import RIDE from '../../shared/catalog/rides/coaster.js';
import { angleOf, lotOf, turn01 } from './form.js';
import { STATION } from '../../core/coaster/shape.js';

const { platform, walk, climb, steps, up, down } = STATION;
const LOT = lotOf(RIDE);
const TREAD = platform / steps;
/** How long a piece at a trot counts, of one that is walked. */
const TROT = 0.5;
/** How high the hop into a car goes above the straight line, and how long it counts as, in tiles of walking. */
const HOP = 0.34;
const HOP_LONG = 0.5;

const smooth = (u) => u * u * (3 - 2 * u);
const clamp01 = (u) => Math.max(0, Math.min(1, u));

/** The height on the stairs after the share `u` of them: always on the tread or above it, never in it. */
export function stairHeight(u) {
  if (u <= 0) return 0;
  const v = clamp01(u) * steps;
  const i = Math.floor(v);
  return Math.min(platform, TREAD * (i + 1 + smooth(clamp01((v - i - 0.6) / 0.4))));
}

/** One piece of the way, straight along the ground plan from `a` to `b`, each [x, y]. */
function piece(a, b, height, long = Math.hypot(b[0] - a[0], b[1] - a[1])) {
  return { a, b, height, long, turn: angleOf(b[0] - a[0], b[1] - a[1]) };
}

/**
 * The way from a gate to `seat`: [x, y, height, turn]. `side` 'in': from the entrance; 'out': from the exit.
 * @param {'in'|'out'} side
 * @param {number[]} seat
 * @returns {{ length: number, at(u: number, out: number[]): number[] }} as `walk` of the form of a ride
 */
export function wayTo(side, seat) {
  const gate = side === 'in' ? LOT.door : LOT.exit;
  const stairs = side === 'in' ? up : down;
  const [x, y, high, turn] = seat;
  const ground = () => 0;
  const deck = () => platform;
  const pieces = [
    piece(gate, [stairs.ground, climb], ground),
    piece([stairs.ground, climb], [stairs.top, climb], stairHeight),
    piece([stairs.top, climb], [stairs.top, walk], deck),
    piece([stairs.top, walk], [x, walk], deck, Math.abs(x - stairs.top) * ((x - stairs.top) * (stairs.ground - stairs.top) > 0 ? TROT : 1)),
  ];
  const last = pieces.length;
  pieces.push(piece([x, walk], [x, y], (s) => platform + (high - platform) * s + Math.sin(s * Math.PI) * HOP,
    Math.abs(walk - y) * 0.5 + HOP_LONG));
  const length = pieces.reduce((sum, p) => sum + p.long, 0);
  return {
    length,
    at(u, out) {
      let far = clamp01(u) * length;
      let n = 0;
      while (n < last && far > pieces[n].long) far -= pieces[n++].long;
      const p = pieces[n];
      const s = p.long ? far / p.long : 1;
      out[0] = p.a[0] + (p.b[0] - p.a[0]) * s;
      out[1] = p.a[1] + (p.b[1] - p.a[1]) * s;
      out[2] = p.height(s);
      out[3] = n === last && s > 0.55 ? turn01(turn) : p.turn;
      return out;
    },
  };
}
