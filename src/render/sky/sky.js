/**
 * @file The weather and the evening in the park. The park view calls `frame` first in every frame, then lets the
 * crowd call `outdoors` for everybody on foot, and last hands what `extra` gives to the painter. All of it
 * follows from the plan and the tick, apart from the drops, waves and hearts that move on the clock of the
 * screen; so the sun can go back.
 */
import { worldOf } from '../../core/world/index.js';
import { RIDES } from '../../shared/catalog/index.js';
import { TILES, xyOf } from '../../shared/iso.js';
import { createAwnings } from './awnings.js';
import { glints, shimmer } from './air.js';
import { clouds, sendCloudRow } from './clouds.js';
import { burstsBetween, fireworks } from './fireworks.js';
import { cloudToOpen, hearts } from './hearts.js';
import { rainbow, rainbowAt } from './rainbow.js';
import { sendLampRow } from './lamps.js';
import { puddleTile } from './puddles.js';
import { createSpecks } from './specks.js';
import { spray } from './spray.js';
import { createWalkers } from './walkers.js';
import { showerOf, weatherAt } from './weather.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */

/** Who looks, until the park view says. */
const HERE = { x: 32, y: 44, zoom: 0.8, width: 1024, height: 768 };

/** The paths of an island in its open areas, with the ticks between which they are there. */
function pathsOf(input) {
  const world = worldOf(input.island);
  const open = (tile) => input.open.includes(world.areas[world.area[tile]]?.name);
  const paths = [];
  for (let tile = 0; tile < TILES; tile++) if (world.road[tile] && open(tile)) paths.push([tile, 0, Infinity]);
  for (const [tile, from, to] of input.paths) if (open(tile)) paths.push([tile, from, to]);
  return paths.map(([tile, from, to]) => {
    const [x, y] = xyOf(tile);
    // The corner and the middle, made once: the lists below are filled with these again and again.
    return { from, to, corner: /** @type {[number, number]} */ ([x, y]), water: puddleTile(x, y) ? [x + 0.5, y + 0.5] : null };
  });
}

/** @param {import('../../contracts.js').Painter} painter */
export function createSky(painter) {
  const specks = createSpecks();
  const walkers = createWalkers(painter, specks);
  const awnings = createAwnings();
  sendLampRow(painter);
  sendCloudRow(painter);

  /** @type {DayPlan | null} */
  let plan = null;
  /** @type {[number, number] | null} */
  let shower = null;
  let paths = /** @type {ReturnType<typeof pathsOf>} */ ([]);
  let rides = /** @type {[number, number][]} */ ([]);
  let toCloud = /** @type {[number, number] | null} */ (null);
  let tick = 0;
  const weather = weatherAt(null, 0);
  const forLight = { rain: 0, wet: 0 };
  const dry = weatherAt(null, 0);
  const shimmering = /** @type {[number, number][]} */ ([]);
  const glinting = /** @type {number[][]} */ ([]);
  /** The ticks between which the two lists hold. */
  let since = 0;
  let until = 0;

  /** @param {DayPlan} next */
  function take(next) {
    plan = next;
    const { input } = next;
    shower = showerOf(input);
    paths = pathsOf(input);
    since = until = 0;
    rides = input.rides.filter((ride) => RIDES[ride.kind])
      .map((ride) => [ride.x + RIDES[ride.kind].cx, ride.y + RIDES[ride.kind].cy]);
    toCloud = input.island === 'free' ? null : cloudToOpen(input.open);
    awnings.take(input);
  }

  /** The path tiles that are there at tick t: all for the warm air, those with water to glint. Found anew when a path comes or goes. */
  function lying(t) {
    if (t >= since && t < until) return;
    since = -Infinity;
    until = Infinity;
    shimmering.length = 0;
    glinting.length = 0;
    for (const { from, to, corner, water } of paths) {
      for (const edge of [from, to]) {
        if (edge <= t) since = Math.max(since, edge);
        else until = Math.min(until, edge);
      }
      if (t < from || t >= to) continue;
      shimmering.push(corner);
      if (water) glinting.push(water);
    }
  }

  return {
    /**
     * Before anybody is put.
     * @param {DayPlan | null} next @param {number} t @param {number} seconds the clock of the screen @param {boolean} calm
     * @param {import('./fireworks.js').Seen} [seen] the camera and the screen
     */
    frame(next, t, seconds, calm, seen = HERE) {
      if (next && next !== plan) take(next);
      tick = t;
      specks.clear();
      specks.facing(painter);
      weatherAt(shower, t, weather);
      Object.assign(walkers.now, { shower, t, wet: weather.wet, seconds, calm });
      walkers.begin();
      spray(specks.add, calm);
      if (!plan) return;
      clouds(specks, painter, shower, t, seconds, calm);
      lying(t);
      if (plan.input.kind === 'warm' && !calm) shimmer(specks, shimmering, t, seconds);
      if (!calm) glints(specks, glinting, weather.wet, weather.rain, seconds);
      if (shower) rainbow(specks, rainbowAt(shower[1], t), seen);
      hearts(specks, t, seconds, rides, toCloud, calm);
      // A view without a screen, such as the ride along's recorder, has no sky of its own: it lays out its fireworks itself.
      if (seen.width > 0) fireworks(specks, t, seen, calm, /** @type {any} */ (painter.feast));
    },
    /**
     * The weather for the light (`lightAt`) at tick t: how grey the sky is and how wet the ground.
     * @param {number} t
     */
    weather(t) {
      weatherAt(shower, t, dry);
      forLight.rain = dry.cover;
      forLight.wet = dry.wet;
      return forLight;
    },
    /** Does a shower fall now? */
    get raining() {
      return weather.raining;
    },
    /** How hard it rains now, for the sound. */
    get rain() {
      return weather.rain;
    },
    /** How many rockets burst since the tick of the last call, for their sound. @param {number} from @param {number} to */
    bursts: (from, to) => burstsBetween(from, to),
    outdoors: walkers.outdoors,
    /**
     * After the last one on foot.
     * @param {[number, number][]} lamps where the posts of the path lamps stand
     */
    finish(lamps) {
      if (!walkers.now.shower) return;
      awnings.put(walkers.post, tick, lamps);
      walkers.finish();
    },
    /**
     * What `painter.frame` gets besides the camera and the light.
     * @param {{ sparks?: Float32Array, glows?: Float32Array, mirrors?: Float32Array, taps?: Float32Array, calm?: boolean }} others
     */
    extra: ({ sparks, glows, mirrors, taps, calm }) => ({ rain: weather.rain, sparks: specks.with(sparks), glows, mirrors, taps, calm }),
    /** Another park: everything is looked up again. */
    forget() {
      plan = null;
      shower = null;
      walkers.forget();
    },
    get tick() {
      return tick;
    },
  };
}
