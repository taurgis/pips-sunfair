/**
 * @file What `track` puts in the picture: the rails and supports of every coaster of the park (geometry.js), laid
 * piece by piece when the coaster is new, and its lamps in the evening. The station and the train are a ride
 * (render/rides/coaster.js). A track is one set of triangles under its own name, sent again only when it changes.
 */
import { makeField, readTrack, supportsOf } from '../../core/coaster/index.js';
import { siteOf } from '../../core/coaster/site.js';
import { lasting } from '../../shared/clock.js';
import { lampGlow } from '../sky/index.js';
import { coloursOf } from './colours.js';
import { layTrack } from './geometry.js';
import { layGhost } from './ghost.js';

/** Seconds in which a new track is laid before the child's eyes. */
export const LAYING = 2.5;
/** A lamp of a track: how far its light reaches, and how strong it is. */
const LAMP = [0.55, 0.75];
const NONE = new Float32Array(0);

const nameOf = (id) => `coaster-${id}`;
/** Not `ghost…`: the painter would draw it half away. */
const DRAWN = 'drawn-coaster';

/** @param {import('../../contracts.js').Painter} painter */
export function createTrack(painter) {
  /** id → one track with all that is known of it */
  const all = new Map();
  let park = null;
  let shine = NONE;
  let lit = 0;
  let drawing = null;

  function drop(id) {
    painter.lines(nameOf(id), null);
    all.delete(id);
  }

  /** The triangles of the coaster of `ride`, as the park is now; what was drawn already stays when nothing differs. */
  function build(ride, fresh) {
    const track = readTrack(ride.track.points);
    const others = park.state.rides.filter((other) => other.id !== ride.id);
    const without = /** @type {import('../../contracts.js').Park} */ ({ state: { ...park.state, rides: others }, world: park.world });
    const ground = makeField(siteOf(without));
    ground.setHome(track.station);
    const posts = supportsOf(track, ground);
    const colours = coloursOf(park, ride);
    const key = JSON.stringify([ride.track.points, posts, colours]);
    const before = all.get(ride.id);
    if (before?.key === key) {
      before.ride = ride;
      return;
    }
    /* Nothing that stands there is crossed by a brace. */
    const clear = (x, y, height) => ground.site.solid.every((box) => Math.abs(x - box.x) > box.w + 0.05
      || Math.abs(y - box.y) > box.h + 0.05 || height > box.top + 0.1);
    const laid = layTrack(track, posts, colours, { clear });
    all.set(ride.id, {
      ride, key, ...laid,
      // How many numbers of `data` are drawn, -1 to draw again; `born`: when the laying began, -1: not yet.
      drawn: -1, born: -1, laying: before ? before.laying : fresh,
    });
  }

  /** @param {import('../../contracts.js').Park|null} next @param {boolean} fresh whether what is new is laid slowly */
  function look(next, fresh) {
    park = next;
    const coasters = (park?.state.rides ?? []).filter((ride) => ride.kind === 'coaster' && ride.track);
    for (const id of [...all.keys()]) if (!coasters.some((ride) => ride.id === id)) drop(id);
    for (const ride of coasters) build(ride, fresh);
  }

  /** Whether the coaster of `ride` stands at t, as its station does. */
  function there(plan, ride, t) {
    const known = plan.stands && plan.input.rides.some((other) => other.id === ride.id) ? plan.stands(ride.id) : null;
    return t >= (known?.[0] ?? ride.opens) && t < lasting(known?.[1] ?? ride.until);
  }

  return {
    /** The coaster under the finger, or none. @param {import('../../contracts.js').Track|null} track */
    ghost(track) {
      if (track === drawing) return;
      drawing = track;
      painter.lines(DRAWN, track && park ? layGhost(track, coloursOf(park, { id: 0 })) : null);
    },
    setPark(next) {
      for (const id of [...all.keys()]) drop(id);
      look(next, false);
    },
    changed(next) {
      look(next, true);
    },
    /**
     * @param {import('../../contracts.js').DayPlan} plan @param {number} t
     * @param {{ calm: boolean, seconds: number }} manner
     */
    put(plan, t, manner) {
      lit = 0;
      for (const [id, entry] of all) {
        let drawn = 0;
        if (there(plan, entry.ride, t)) {
          drawn = entry.data.length;
          if (entry.laying) {
            if (entry.born < 0) entry.born = manner.seconds;
            const part = manner.calm ? 1 : (manner.seconds - entry.born) / LAYING;
            if (part >= 1) entry.laying = false;
            else drawn = entry.ends[Math.floor(part * entry.ends.length)];
          }
        }
        if (drawn !== entry.drawn) {
          entry.drawn = drawn;
          painter.lines(nameOf(id), drawn ? entry.data.subarray(0, drawn) : null);
        }
        if (drawn === entry.data.length) lit += entry.lamps.length;
      }
    },
    /**
     * The lights of the evening: `others`, and the lamps of every track that is there.
     * @param {Float32Array} others @param {number} t
     */
    glows(others, t) {
      if (!lit) return others;
      if (shine.length !== others.length + lit * 5) shine = new Float32Array(others.length + lit * 5);
      shine.set(others);
      let at = others.length;
      for (const entry of all.values()) {
        if (entry.drawn !== entry.data.length) continue;
        for (const { x, h, y } of entry.lamps) {
          shine.set([x, h, y, LAMP[0], LAMP[1] * lampGlow(x, y, t)], at);
          at += 5;
        }
      }
      return shine;
    },
    dispose() {
      this.ghost(null);
      for (const id of [...all.keys()]) drop(id);
      park = null;
    },
  };
}
