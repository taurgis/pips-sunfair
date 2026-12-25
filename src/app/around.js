/**
 * @file What is heard where the child looks (MU): how near each ride, stall and giant is and whether it turns,
 * which area's tune plays, how many animals, how much sea and drawn water are near, and whether the sun is being dragged.
 */
import { SHOWS } from '../render/rides/index.js';
import { THINGS, specOf } from '../shared/catalog/index.js';
import { inIsland, tileOf, xyOf } from '../shared/iso.js';
import { waterNow } from '../core/park/water.js';
import { createRailVoices } from './rails-noises.js';

/** @typedef {import('../contracts.js').Camera} Camera */
/** @typedef {import('../contracts.js').Park} Park */
/** @typedef {import('../contracts.js').DayPlan} DayPlan */

/** How often the park is listened to, and how often its visitors are counted. */
const EVERY_MS = 150;
const COUNT_EVERY_MS = 600;
/** The tune of another area, or of the evening, starts only when it has been in the middle this long. */
export const DWELL_MS = 2000;
/** The lamps come on (render/sky/light.js). */
export const EVENING_TICK = 1050;
/** Faster than this the sun does not run by itself: a finger has it. It stays soft a moment after. */
const DRAG_TICKS_PER_S = 8;
const DRAG_HOLD_MS = 600;
/** After a silence this long, as on the start screen, everything is heard anew. */
const AWAY_MS = 1000;
/** How far one hears, in tiles, at zoom 1; farther when the picture shows more. */
const REACH = 9;
/** Pixels from the middle of the screen at which a sound is wholly on one side. */
const SIDE_PX = 400;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const reachOf = (camera) => clamp(REACH / (camera.zoom || 1), 7, 30);
const there = (stay, t) => stay.opens <= t && (stay.until === undefined || stay.until > t);

/** The places of a ride from which it is heard: its middle, and along its track. */
function spotsOf(ride) {
  const spec = specOf(ride);
  const spots = [[ride.x + (spec?.cx ?? 1.5), ride.y + (spec?.cy ?? 1.5)]];
  const points = ride.track?.points ?? [];
  for (let i = 0; i + 1 < points.length; i += 12) spots.push([points[i] / 16, points[i + 1] / 16]);
  return spots;
}

/**
 * @param {{ audio: import('../contracts.js').Audio, park: () => Park|null, plan: () => DayPlan|null, now?: () => number,
 *   seen?: (x: number, y: number) => number[] }} deps `seen`: where a place lies in a turned view, for left and right
 */
export function createAround({ audio, park, plan, now = () => performance.now(), seen = (x, y) => [x, y] }) {
  let calledAt = -Infinity;
  let listenedAt = -Infinity;
  let countedAt = -Infinity;
  let lastT = 0;
  let draggedUntil = -Infinity;
  let wasDragged = false;
  /** The area under the middle, as far as it is open, and what the music was last told. */
  let area = /** @type {import('../contracts.js').AreaName} */ ('meadow');
  let playing = null;
  let waiting = null;
  let waitingSince = 0;
  let animals = /** @type {Record<string, number>} */ ({});
  /** ride id -> its rounds, and visitor -> animal, of one plan. */
  let known = /** @type {DayPlan|null} */ (null);
  let rounds = new Map();
  let kinds = [];
  const railVoices = createRailVoices();

  function forget(next) {
    known = next;
    rounds = new Map();
    kinds = [];
    countedAt = -Infinity;
  }

  /** The round of a ride that runs now, if it turns. */
  function roundAt(ride, t) {
    if (!known || !there(ride, t)) return undefined;
    let list = rounds.get(ride.id);
    if (!list) rounds.set(ride.id, list = known.rounds(ride.id));
    return list.find((round) => round.from <= t && t < round.to);
  }

  /** How near and on which side the nearest of these places is. */
  function hear(camera, spots) {
    const reach = reachOf(camera);
    let [best, side] = [Infinity, 0];
    const [mx, my] = seen(camera.x, camera.y);
    for (const [x, y] of spots) {
      const distance = Math.hypot(x - camera.x, y - camera.y);
      if (distance >= best) continue;
      best = distance;
      const [u, v] = seen(x, y);
      side = clamp(((u - v) - (mx - my)) * 32 * camera.zoom / SIDE_PX, -1, 1);
    }
    return { near: clamp((reach - best) / (reach * 0.7), 0, 1), side };
  }

  function voicesAt(camera, t) {
    const { state, world } = park();
    const voices = [];
    const add = (kind, spots, on, show) => {
      const { near, side } = hear(camera, spots);
      if (near > 0) voices.push({ kind, near, side, playing: on, ...(show >= 0 && { show }) });
    };
    for (const ride of state.rides) {
      const round = roundAt(ride, t);
      add(ride.kind, spotsOf(ride), Boolean(round), round && SHOWS[ride.kind]?.tune?.(round, t));
    }
    for (const voice of railVoices(park(), known, t)) add(voice.kind, voice.spots, voice.on);
    for (const thing of state.things) {
      const spec = THINGS[thing.kind];
      if (!spec?.serves && !spec?.friend) continue;
      const [x, y] = xyOf(thing.tile);
      add(thing.kind, [[x + 0.5, y + 0.5]], there(thing, t));
    }
    // A giant is awake once her area is open.
    for (const giant of world.giants) {
      if (state.open.includes(giant.area)) add(giant.kind, [[giant.x, giant.y]], true);
    }
    return voices;
  }

  /** The animals within reach, and how much of what is round the middle is sea. */
  function count(camera, t) {
    const reach = reachOf(camera);
    const found = /** @type {Record<string, number>} */ ({});
    const out = /** @type {any} */ ({});
    for (let n = 0; n < (known?.count ?? 0); n++) {
      const at = known.where(n, t, out);
      if (!at || Math.hypot(at.x - camera.x, at.y - camera.y) > reach) continue;
      kinds[n] ??= known.visitor(n).animal;
      found[kinds[n]] = (found[kinds[n]] ?? 0) + 1;
    }
    return found;
  }

  function seaAt(camera) {
    const { ground } = park().world;
    const reach = reachOf(camera);
    let wet = 0;
    for (let i = 0; i < 24; i++) {
      const angle = (i / 12) * Math.PI;
      const far = reach * (i < 12 ? 0.5 : 1);
      const [x, y] = [camera.x + Math.cos(angle) * far, camera.y + Math.sin(angle) * far];
      if (!inIsland(x, y) || ground[tileOf(x, y)] === 0) wet += 1;
    }
    return Math.min(1, wet / 12);
  }

  /** How much of what is near the middle is water that was drawn: a small pond close by is heard well. */
  function waterAt(camera) {
    const wet = waterNow(park().state);
    const reach = reachOf(camera);
    let near = 0;
    for (let i = 0; i < 24; i++) {
      const angle = (i / 8) * Math.PI;
      const far = reach * (i < 8 ? 0.15 : i < 16 ? 0.35 : 0.6);
      const [x, y] = [camera.x + Math.cos(angle) * far, camera.y + Math.sin(angle) * far];
      if (inIsland(x, y) && wet[tileOf(x, y)]) near += 1;
    }
    return Math.min(1, near / 8);
  }

  /** The area under the middle. Over the sea or under the clouds the last one goes on. */
  function areaAt(camera) {
    const { state, world } = park();
    if (inIsland(camera.x, camera.y) && world.ground[tileOf(camera.x, camera.y)] !== 0) {
      const name = world.areas[world.area[tileOf(camera.x, camera.y)]]?.name;
      if (name && state.open.includes(name)) area = name;
    }
    return area;
  }

  /** The tune that plays: another one only after it has been wanted for a while. */
  function settle(wanted, at) {
    if (playing === null || wanted === playing) {
      playing = wanted;
      waiting = null;
    } else if (wanted !== waiting) {
      waiting = wanted;
      waitingSince = at;
    } else if (at - waitingSince >= DWELL_MS) {
      playing = wanted;
      waiting = null;
    }
    return playing;
  }

  return {
    /** Once a frame while a park is open. @param {Camera} camera @param {number} t */
    update(camera, t) {
      const at = now();
      const gap = at - calledAt;
      calledAt = at;
      if (gap > AWAY_MS) {
        playing = null;
        draggedUntil = -Infinity;
        listenedAt = -Infinity;
      } else if (gap > 0 && Math.abs(t - lastT) * 1000 > DRAG_TICKS_PER_S * Math.max(gap, 16)) {
        draggedUntil = at + DRAG_HOLD_MS;
      }
      lastT = t;
      const dragged = at < draggedUntil;
      if (dragged === wasDragged && at - listenedAt < EVERY_MS) return;
      wasDragged = dragged;
      listenedAt = at;
      if (!park()) {
        audio.around([]);
        return;
      }
      const next = plan();
      if (next !== known) forget(next);
      if (at - countedAt >= COUNT_EVERY_MS) {
        countedAt = at;
        animals = count(camera, t);
      }
      const under = areaAt(camera);
      const tune = settle(t >= EVENING_TICK ? 'evening' : under, at);
      const evening = tune === 'evening';
      const heard = evening ? under : /** @type {import('../contracts.js').AreaName} */ (tune);
      const { state } = park();
      const dressed = state.themes?.[heard] ?? state.theme;
      const feast = dressed === 'plain' ? undefined : dressed;
      audio.around(voicesAt(camera, t), { animals, sea: seaAt(camera), water: waterAt(camera), area: heard, evening, dragged, ...(feast && { feast }) });
    },
  };
}
