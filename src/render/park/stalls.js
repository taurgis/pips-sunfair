/**
 * @file The stalls and the small things that are alive: the friends and everything of a stall that moves
 * (render/crowd/friends.js), bins that chew and shelters that drip. Their still pictures are with the other things
 * (blocks.js), except the bin's, which changes by itself.
 */
import { binFrame, createStallShow, shelterDrips } from '../crowd/friends.js';
import { xyOf } from '../../shared/iso.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../../contracts.js').Thing} Thing */

const paintOf = (thing) => thing.paint ?? 0;

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {(name: string) => void} [sound] plays an effect
 */
export function createStalls(painter, sound) {
  /** @type {ReturnType<typeof createStallShow>|null} */
  let show = null;
  /** The bins and shelters that stand today, with the ticks between which they do. */
  let bins = [];
  let shelters = [];
  /** How the show is asked to draw; one object for every frame. */
  const how = {
    seconds: 0, calm: false, sfx: sound ?? null, inView: /** @type {import('./view.js').InView|null} */ (null),
    lift: /** @type {((x: number, y: number) => number)|null} */ (null),
  };

  const small = (thing, from, to) => {
    const [x, y] = xyOf(thing.tile);
    return { x: x + 0.5, y: y + 0.5, tile: thing.tile, paint: paintOf(thing), from, to };
  };

  return {
    /** @param {DayPlan|null} plan */
    show(plan) {
      show = plan ? createStallShow(plan, paintOf) : null;
    },
    /** Forgets the small things of before. */
    clear() {
      bins = [];
      shelters = [];
    },
    /** @param {Thing} thing something that stands today, from a tick to a tick */
    add(thing, from, to) {
      if (thing.kind === 'bin') bins.push(small(thing, from, to));
      else if (thing.kind === 'shelter') shelters.push(small(thing, from, to));
    },
    /**
     * @param {number} t @param {number} seconds @param {boolean} calm @param {boolean} rain
     * @param {import('./view.js').InView} [inView] without it everything is drawn
     * @param {(x: number, y: number) => number} [lift] how high a friend on the way stands on a bridge
     */
    put(t, seconds, calm, rain, inView, lift) {
      for (const bin of bins) {
        if (t < bin.from || t >= bin.to) continue;
        const id = painter.id('bin', binFrame(seconds, calm, bin.tile)) || painter.id('bin', 'e');
        if (id) painter.put(id, bin.x, 0, bin.y, 0, 0, bin.paint);
      }
      const drips = rain && shelters.length ? painter.id('shelter', shelterDrips(seconds, calm)) : 0;
      if (drips) {
        for (const shelter of shelters) {
          if (t >= shelter.from && t < shelter.to) painter.put(drips, shelter.x, 0, shelter.y, 0.1, 0, shelter.paint);
        }
      }
      how.seconds = seconds;
      how.calm = calm;
      how.inView = inView ?? null;
      how.lift = lift ?? null;
      show?.draw(painter, t, how);
    },
  };
}
