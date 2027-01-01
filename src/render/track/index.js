/**
 * @file What `track` puts in the picture: the rails and supports of every coaster of the park (geometry.js), laid
 * piece by piece when the coaster is new, and its lamps in the evening. The station and the train are a ride
 * (render/rides/coaster.js).
 * The Moon ferry's track is one of these, with its moon and mole (boathouse.js). A track is one set of triangles
 * under its own name, sent again only when it changes.
 */
import { makeField, supportsOf } from '../../core/coaster/index.js';
import { readSteps } from '../../core/coaster/track.js';
import { siteOf } from '../../core/coaster/site.js';
import { lasting } from '../../shared/clock.js';
import { lampGlow } from '../sky/index.js';
import { stirring } from '../../shared/stirring.js';
import { coloursOf } from './colours.js';
import { PIECE, laying } from './geometry.js';
import { dressing } from './tunnel.js';
import { layGhost } from './ghost.js';

/** Seconds in which a new track is laid before the child's eyes. */
export const LAYING = 2.5;
/** Of each picture, the time that goes to the triangles of a track that is new or changed, in ms. */
const SLICE = 6;
/** A lamp of a track: how far its light reaches, and how strong it is. */
const LAMP = [0.55, 0.75];
const NONE = new Float32Array(0);

const nameOf = (id) => `coaster-${id}`;
/** A track that goes is drawn half away (`ghost…`) until whoever rides it has had their round. */
const fadedOf = (id) => `ghost-coaster-${id}`;
/** The one under the finger. Not `ghost…`: the painter would draw it half away. */
const DRAWN = 'drawn-coaster';
/** The rails of one that does not fit where it is; the crosses on the ground say it too. */
const WRONG = { rail: '#d8362c', railInk: '#6f110d', spine: '#ef6a5f', spineInk: '#6f110d', postInk: '#6f110d' };

/** @param {import('../../contracts.js').Painter} painter */
export function createTrack(painter) {
  /** id → one track with all that is known of it */
  const all = new Map();
  let park = null;
  let shine = NONE;
  let lit = 0;
  let drawing = null;
  let red = false;

  function drop(id) {
    painter.lines(all.get(id)?.faded ? fadedOf(id) : nameOf(id), null);
    all.delete(id);
  }

  /**
   * The triangles of the coaster of `ride`, as the park is now, in steps: what follows from its saved points, then
   * the rails piece by piece. What was drawn already stays when nothing differs.
   * @param {any} entry @param {boolean} seen whether a new track is seen as it comes
   * @yields {void}
   */
  function* making(entry, seen) {
    const { ride } = entry;
    const track = yield* readSteps(ride.track);
    // One that was put down when this one went never stood beside it: a coaster that was moved or pulled keeps its posts.
    const gone = ride.until ?? Infinity;
    const others = park.state.rides.filter((other) => other.id !== ride.id && other.opens < gone);
    const without = /** @type {import('../../contracts.js').Park} */ ({ state: { ...park.state, rides: others }, world: park.world });
    const site = siteOf(without);
    yield;
    const ground = makeField(site);
    ground.setHome(track.station);
    const posts = supportsOf(track, ground);
    const colours = coloursOf(park, ride);
    const key = JSON.stringify([ride.track.points, ride.track.pieces ?? [], posts, colours]);
    if (entry.key === key) return;
    entry.key = '';
    yield;
    /* Nothing that stands there is crossed by a brace. */
    const clear = (x, y, height) => ground.site.solid.every((box) => Math.abs(x - box.x) > box.w + 0.05
      || Math.abs(y - box.y) > box.h + 0.05 || height > box.top + 0.1);
    entry.pieces = Math.ceil(track.length / PIECE);
    // What was there stays in the picture until the new is whole; what was not is seen as it comes.
    const partly = seen && !entry.data.length;
    let step;
    const work = laying(track, posts, colours, { clear });
    for (step = work.next(); !step.done; step = work.next()) {
      if (partly) show(entry, step.value);
      yield;
    }
    show(entry, step.value);
    entry.dressing = dressing(track);
    entry.key = key;
  }

  function show(entry, { tris, ends, lamps }) {
    Object.assign(entry, { data: tris.data(), ends, lamps, drawn: -1 });
  }

  /** A coaster that comes with its park is there at once; one that is new or changed is made a piece in each picture. */
  function build(ride, fresh, again) {
    const entry = all.get(ride.id) ?? {
      data: NONE, ends: [], lamps: [], key: '', pieces: 0,
      // How many numbers of `data` are drawn, -1 to draw again; `born`: when the laying began, -1: not yet.
      drawn: -1, born: -1, laying: fresh && !again, faded: false,
    };
    all.set(ride.id, entry);
    entry.ride = ride;
    entry.work = making(entry, fresh && !again);
    if (fresh) return;
    while (!entry.work.next().done);
    entry.work = null;
  }

  /** Goes on with the triangles of `entry` for one slice. */
  function make(entry) {
    const until = performance.now() + SLICE;
    let done;
    do done = entry.work.next().done; while (!done && performance.now() < until);
    if (done) entry.work = null;
  }

  /** @param {import('../../contracts.js').Park|null} next @param {boolean} fresh whether what is new is laid slowly */
  function look(next, fresh) {
    park = next;
    const coasters = (park?.state.rides ?? []).filter((ride) => ride.track);
    // A coaster that was pulled or moved on its spot was there already: it is not laid again from nothing.
    const stood = new Set([...all.values()].map(({ ride }) => `${ride.x},${ride.y}`));
    for (const id of [...all.keys()]) if (!coasters.some((ride) => ride.id === id)) drop(id);
    for (const ride of coasters) build(ride, fresh, !all.has(ride.id) && stood.has(`${ride.x},${ride.y}`));
  }

  /** Whether the coaster of `ride` stands at t, as its station does. */
  function there(plan, ride, t) {
    const known = plan.stands && plan.input.rides.some((other) => other.id === ride.id) ? plan.stands(ride.id) : null;
    return t >= (known?.[0] ?? ride.opens) && t < lasting(known?.[1] ?? ride.until);
  }

  return {
    /**
     * The coaster under the finger, or none; red where it does not fit.
     * @param {import('../../contracts.js').Track|import('../../contracts.js').Track[]|null} track @param {boolean} [wrong]
     */
    ghost(track, wrong = false) {
      if (track === drawing && wrong === red) return;
      [drawing, red] = [track, wrong];
      const colours = track && park ? coloursOf(park, { id: 0 }) : null;
      painter.lines(DRAWN, colours && layGhost(track, wrong ? { ...colours, ...WRONG } : colours));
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
        if (entry.work) make(entry);
        let drawn = 0;
        if (there(plan, entry.ride, t)) {
          drawn = entry.data.length;
          if (entry.laying && drawn) {
            if (entry.born < 0) entry.born = manner.seconds;
            const part = manner.calm ? 1 : (manner.seconds - entry.born) / LAYING;
            if (part >= 1 && !entry.work) entry.laying = false;
            else drawn = entry.ends[Math.floor(part * entry.pieces)] ?? drawn;
          }
        }
        const faded = t >= (entry.ride.until ?? Infinity);
        if (drawn !== entry.drawn || faded !== entry.faded) {
          if (faded !== entry.faded) painter.lines(entry.faded ? fadedOf(id) : nameOf(id), null);
          Object.assign(entry, { drawn, faded });
          painter.lines(faded ? fadedOf(id) : nameOf(id), drawn ? entry.data.subarray(0, drawn) : null);
        }
        if (drawn && drawn === entry.data.length) {
          lit += entry.lamps.length;
          const stirs = stirring.get(entry.ride.track);
          for (const d of entry.dressing ?? []) {
            painter.put(painter.id(d.model, d.wakes && stirs?.[d.wakes] ? d.awake : d.frame), d.x, d.height, d.y, 0, 0, 0);
          }
        }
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
        if (!entry.drawn || entry.drawn !== entry.data.length) continue;
        for (const { x, h, y, size = LAMP[0] } of entry.lamps) {
          shine.set([x, h, y, size, LAMP[1] * lampGlow(x, y, t)], at);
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
