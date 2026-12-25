/**
 * @file On the Sun Clock the animal of the hour shows itself to the front of the house, and the child sits to the side:
 * on the ride it turns its head to them while it shows itself, as far as its neck goes. Only what is drawn for the ride:
 * the park's day is as before. Pure.
 */
import { turnDir } from '../../shared/catalog/index.js';
import { OUT, outFrom, poseAt } from '../rides/sun-clock-hours.js';
import { fromHouse } from '../rides/sun-clock-shape.js';

const TAU = Math.PI * 2;
/** So far a neck turns, radians; an owl's goes further than any other. */
const NECK = 1.3;
const OWL = 3;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** @param {{ middle: [number, number], face: number }} of */
export function createLookBack({ middle, face }) {
  const place = (across, front) => turnDir(/** @type {[number, number]} */ (fromHouse(across, front)), face);
  const ahead = place(0, 1);
  const front = Math.atan2(ahead[0], ahead[1]);
  let wanted = 0;
  return {
    /** @param {number} tick @param {{ x: number, y: number }} child where their seat is */
    frame(tick, child) {
      const since = tick - outFrom(clamp(Math.round((tick + 17) / 100), 0, 12));
      wanted = 0;
      if (since < 0 || since > OUT) return;
      const pose = poseAt(since);
      const [x, y] = place(pose.across, pose.front);
      const to = Math.atan2(child.x - middle[0] - x, child.y - middle[1] - y);
      wanted = wrap(to - front - pose.heading * TAU) * pose.show;
    },
    /** @returns {number} how much further this part is turned, in turns */
    turn(model, shape) {
      if (!model.startsWith('hour-') || (shape !== 'head' && shape !== 'lids')) return 0;
      const most = model === 'hour-owl' ? OWL : NECK;
      return clamp(wanted, -most, most) / TAU;
    },
  };
}
