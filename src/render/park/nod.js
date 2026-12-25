/**
 * @file What shows without a word why boats are in the way (docs/water.md section 4): their quay wiggles and lights up, and
 * where a new quay would have a round of its own, its picture blinks for a while.
 */
import { specOf } from '../../shared/catalog/index.js';

/** Bits of `how`. */
const PICKED = 2;
const NO_SHADOW = 8;
const GHOST = 16;
/** Seconds that a quay wiggles and that the place for one is shown; so far the quay goes aside, in tiles. */
const WIGGLE = 0.9;
const SHOWN = 4;
const ASIDE = 0.14;

export function createNod() {
  /** ride id → the second at which it began, -1 before its first picture */
  const nods = new Map();
  /** @type {{ kind: string, x: number, y: number, face?: 0|1|2|3, born: number }|null} */
  let place = null;

  return {
    /** @param {number[]} ids */
    nod(ids) {
      for (const id of ids) nods.set(id, -1);
    },
    /** @param {{ kind: string, x: number, y: number, face?: 0|1|2|3 }|null} spot the corner of the place */
    there(spot) {
      place = spot && { ...spot, born: -1 };
    },
    /** @returns {number|null} how far to the side of the screen ride `id` is now, in tiles; null when it does not nod */
    of(id, seconds, calm) {
      let born = nods.get(id);
      if (born === undefined) return null;
      if (born < 0) nods.set(id, (born = seconds));
      const k = (seconds - born) / WIGGLE;
      if (k >= 1) {
        nods.delete(id);
        return null;
      }
      return calm ? 0 : ASIDE * Math.sin(k * Math.PI * 6) * (1 - k);
    },
    /** The quay where it could stand: lit and faint by turns, lit all along in calm motion. */
    put(painter, seconds, calm) {
      if (!place) return;
      if (place.born < 0) place.born = seconds;
      const since = seconds - place.born;
      const spec = specOf(place);
      const picture = painter.id(place.kind, 'e', place.face ?? 0);
      if (since >= SHOWN || !spec) place = null;
      else if (picture) {
        const how = calm || (since * 2) % 1 < 0.6 ? PICKED | NO_SHADOW : GHOST;
        painter.put(picture, place.x + spec.cx, 0, place.y + spec.cy, 0.5, how, 0);
      }
    },
  };
}
