/**
 * @file The park on the screen (`ParkView` in contracts/picture.js): loads the pictures, and on every frame puts the
 * rides, everybody, and what the other parts of the picture add, at the exact time of that frame.
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { xyOf } from '../../shared/iso.js';
import { benchFrame } from '../crowd/friends.js';
import { createCrowd } from '../crowd/index.js';
import { lasting, tickOf } from '../../shared/clock.js';
import { createGiants } from '../giants/index.js';
import { createLand } from '../land/index.js';
import { createPip } from '../pip/index.js';
import { createSecrets } from '../secrets/index.js';
import { createSky, lightAt } from '../sky/index.js';
import { LAYING, createTrack } from '../track/index.js';
import { TRAIN_MODELS, createTrains } from '../trains/index.js';
import { createBlocks } from './blocks.js';
import { createDust } from './dust.js';
import { createHit } from './hit.js';
import { createModels } from './models.js';
import { createRideDrawing } from './rides.js';
import { createStalls } from './stalls.js';
import { createInView } from './view.js';

/** @typedef {import('../../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../../contracts.js').Park} Park */

const ALWAYS = ['booth-friend', 'balloons', 'carried', 'stall-light', 'icecream-cone', 'pip', 'rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
/** Bits of `how`: a ghost. */
const GHOST = 16;
const PICKED = 2;
const NO_SHADOW = 8;
/** The bit of `how` for what moves a little in the wind, and the versions of a thing (`BakedModel.frames`). */
const SWAYS = 128;
const VERSIONS = Object.freeze(['e', 'e1', 'e2']);
/** In front of somebody who is walked along with, this many tiles each way make room: what stands there may hide them. */
const ROOM = 3;
/** How far above the ground of an animal the top of its ears is, in tiles; and of the bubble over its head. */
const EARS = 0.85;
const BUBBLE = 1.5;
/** The hour in whose light the picture of a park is taken when it is left. */
const MIDDAY = tickOf(12);

/** The bytes of a `data:` address as a file. */
function fileOf(address) {
  const bytes = Uint8Array.from(atob(address.slice(address.indexOf(',') + 1)), (byte) => byte.charCodeAt(0));
  return new Blob([bytes], { type: 'image/png' });
}

/** How much of the screen a photo keeps of somebody who is followed, so that the picture is of them. */
const CLOSE = 0.6;
/** A portrait is so many tiles high, standing or lying, and has this height over the ground in its middle. */
const PORTRAIT = { upright: 1.8, wide: 1.5, middle: 0.4 };

/**
 * The part of a canvas around `at` that is `high` pixels of it high, at another size, as a picture file. Its pixels stay
 * sharp.
 */
function portrait(from, width, height, at, high) {
  const h = Math.min(from.height, high);
  const w = Math.min(from.width, (h * width) / height);
  const to = document.createElement('canvas');
  to.width = width;
  to.height = height;
  const pen = to.getContext('2d');
  if (pen) pen.imageSmoothingEnabled = false;
  const inside = (middle, side, all) => Math.max(0, Math.min(all - side, middle - side / 2));
  pen?.drawImage(from, inside(at[0], w, from.width), inside(at[1], h, from.height), w, h, 0, 0, width, height);
  return Promise.resolve(fileOf(to.toDataURL('image/png')));
}

/**
 * The middle of what is on a canvas, or the part around `at` (in its own pixels), at another size, as a picture file.
 * Made at once: `toBlob` waits for a quiet moment, on a slow device more than a second, and a game that is closed
 * meanwhile has no picture.
 */
function snapshot(from, width, height, at = null) {
  const to = document.createElement('canvas');
  to.width = width || from.width;
  to.height = height || from.height;
  const scale = Math.max(to.width / from.width, to.height / from.height);
  const [w, h] = [to.width / scale, to.height / scale].map((side) => side * (at ? CLOSE : 1));
  const [cx, cy] = at ?? [from.width / 2, from.height / 2];
  const inside = (middle, side, all) => Math.max(0, Math.min(all - side, middle - side / 2));
  to.getContext('2d')?.drawImage(from, inside(cx, w, from.width), inside(cy, h, from.height), w, h, 0, 0, to.width, to.height);
  return Promise.resolve(fileOf(to.toDataURL('image/png')));
}

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {{ sound?: (name: string) => void }} [own] `sound` plays an effect
 * @returns {import('../../contracts.js').ParkView}
 */
export function createParkView(painter, { sound } = {}) {
  const models = createModels(painter);
  const land = createLand(painter);
  const sky = createSky(painter);
  const crowd = createCrowd(painter, sky);
  const rides = createRideDrawing(painter, models);
  const trains = createTrains(painter);
  const giants = createGiants(painter, { sound });
  const track = createTrack(painter);
  const extras = [giants, createPip(painter), track];
  const stalls = createStalls(painter, sound);
  /** How the extras are asked to draw; one object for every frame. `ghost`: the tile that a finger holds something over. */
  const manner = { how: 0, calm: false, seconds: 0, ghost: /** @type {{ x: number, y: number }|null} */ (null) };
  const blocks = createBlocks(painter);
  const dust = createDust();
  const inView = createInView();
  const seen = { park: /** @type {Park|null} */ (null), plan: /** @type {DayPlan|null} */ (null), t: 0, land };
  const hit = createHit(painter, seen, trains);
  const secrets = createSecrets(painter, seen);
  extras.push(secrets);
  const where = /** @type {import('../../contracts.js').Whereabouts} */ ({});
  const camera = { x: 32, y: 40, zoom: 0.5 };
  // What the sky is given each frame: the same two objects, filled anew.
  const seenNow = { x: 0, y: 0, zoom: 1, width: 0, height: 0 };
  const more = { sparks: /** @type {Float32Array|undefined} */ (undefined), glows: /** @type {Float32Array|undefined} */ (undefined) };
  const size = { width: 0, height: 0, ratio: 0 };
  let ghost = /** @type {any} */ (null);
  let calmNow = false;
  /** Who is walked along with. */
  let followed = /** @type {number|null} */ (null);
  /** Is told after each picture where the head of the followed one is on the screen. */
  let marked = /** @type {((top: [number, number]|null) => void)|null} */ (null);
  /** The child's stalls and the things that give shade or keep dry: they are high enough to hide somebody. */
  let canopies = /** @type {import('./blocks.js').Item[]} */ ([]);
  /** While a picture is taken in the light of midday. */
  let noon = false;
  let seconds = 0;
  /** The light changes slowly: it is made again only for another quarter of a tick. */
  let light = null;
  let lightKey = '';
  let lightTick = -1;

  function fit() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = window.devicePixelRatio || 1;
    if (width === size.width && height === size.height && ratio === size.ratio) return;
    Object.assign(size, { width, height, ratio });
    painter.resize(width, height, ratio);
  }

  /** Everything that stands still today: stalls and things. */
  function standing() {
    const { park, plan } = seen;
    const items = [];
    canopies = [];
    stalls.clear();
    for (const thing of park?.state.things ?? []) {
      const spec = THINGS[thing.kind];
      if (!spec) continue;
      const known = plan?.stands && plan.input.things.some((other) => other.id === thing.id) ? plan.stands(thing.id) : null;
      const [from, to] = [known?.[0] ?? thing.opens, lasting(known?.[1] ?? thing.until)];
      stalls.add(thing, from, to);
      // A bin chews: it is drawn anew on every frame (stalls.js).
      if (thing.kind === 'bin') continue;
      const [x, y] = xyOf(thing.tile);
      const item = {
        // Neighbours differ: a kind that has other versions takes one by its tile. A bench turns to its path.
        model: thing.kind,
        frame: thing.kind === 'bench' ? benchFrame(thing) : VERSIONS[(thing.tile * 7 + (thing.tile >> 6)) % VERSIONS.length],
        x: x + 0.5, y: y + 0.5, height: 0, how: spec.sways ? SWAYS : 0, paint: thing.paint ?? 0, from, to,
      };
      items.push(item);
      if (spec.serves || spec.helps?.some((need) => need === 'hot' || need === 'wet')) canopies.push(item);
    }
    blocks.set(items);
  }

  /** The pictures that this park needs, then everything that hangs on their numbers. */
  async function pictures() {
    const park = /** @type {Park} */ (seen.park);
    const names = [...ALWAYS, ...park.state.rides.map((ride) => ride.kind),
      ...park.state.things.map((thing) => thing.kind), ...park.state.known, ...(park.state.trains?.length ? TRAIN_MODELS : [])];
    await models.need(names);
    rides.forget();
    rides.show(park, seen.plan);
    blocks.touch(0xffff);
    land.changed();
  }

  const rider = (at, t, who) => {
    const seated = trains.rider(at, who);
    return seated === undefined ? rides.rider(at, t, calmNow, who) : seated;
  };

  /**
   * Where somebody is at the tick `t`, and how high. The followed one is where they were drawn, on a seat too.
   * @returns {[number, number, number]|null}
   */
  function spot(n, t) {
    const last = n === followed ? crowd.drawn() : null;
    if (last && Math.abs(last.t - t) < 1) return [last.x, last.y, last.height];
    return seen.plan?.where(n, t, where) ? [where.x, where.y, where.height ?? 0] : null;
  }

  /** Whether an item stands in the lot in front of somebody, at `front`. It stands in the middle of its tile. */
  const before = (item, front) => item.x > front.x && item.x < front.x + ROOM && item.y > front.y && item.y < front.y + ROOM;
  const lot = (at) => ({ x: Math.floor(at[0]), y: Math.floor(at[1]), w: ROOM, h: ROOM });

  /** Draws with nothing of the child's between the one at `at` and who looks: for a portrait. */
  function clear(at, draw) {
    const hidden = canopies.filter((item) => before(item, lot(at))).map((item) => ({ item, to: item.to }));
    for (const one of hidden) one.item.to = -1;
    if (hidden.length) blocks.touch(0xffff);
    draw();
    for (const one of hidden) one.item.to = one.to;
    if (hidden.length) blocks.touch(0xffff);
  }

  /** What grows steps aside, for the ghost or in front of whoever is walked along with; a tree or stall of the child's is half away. */
  function aside() {
    const at = followed === null ? null : spot(followed, seen.t);
    const front = at && lot(at);
    let changed = false;
    for (const item of canopies) {
      const how = front !== null && before(item, front) ? item.how | GHOST : item.how & ~GHOST;
      changed ||= how !== item.how;
      item.how = how;
    }
    if (changed) blocks.touch(0xffff);
    if (!ghost || !('kind' in ghost)) return /** @type {any} */ (land).aside?.(front);
    const ride = RIDES[ghost.kind];
    const deep = THINGS[ghost.kind]?.serves ? 2 : 1;
    return /** @type {any} */ (land).aside?.({ x: ghost.x, y: ghost.y, w: ride?.w ?? 1, h: ride?.h ?? deep });
  }

  function drawGhost() {
    if (!ghost || !('kind' in ghost)) return;
    // Where it fits it is there for sure: whole, picked out and without a shadow. Where not, half away.
    const how = ghost.fits ? PICKED | NO_SHADOW : GHOST;
    if (rides.hold(ghost.kind, ghost.x, ghost.y, how, calmNow)) return;
    const id = painter.id(ghost.kind, 'e');
    if (id) painter.put(id, ghost.x + 0.5, 0, ghost.y + 0.5, 0.5, how, 0);
  }

  let together = new Float32Array(0);
  /** The soft lights of the land and of the rides in one list, made anew only when their number changes. */
  function both(first, second) {
    if (together.length !== first.length + second.length) together = new Float32Array(first.length + second.length);
    together.set(first);
    together.set(second, first.length);
    return together;
  }

  function lightOf(t) {
    const kind = seen.park?.state.kind ?? 'plain';
    const tick = Math.round(t * 4);
    if (tick !== lightTick || kind !== lightKey) {
      lightTick = tick;
      lightKey = kind;
      light = lightAt(tick / 4, kind, seen.plan ? sky.weather(tick / 4) : undefined);
    }
    return light;
  }

  /** @type {import('../../contracts.js').ParkView} */
  const view = {
    async setPark(park) {
      seen.park = park;
      seen.plan = null;
      stalls.show(null);
      sky.forget();
      rides.rest();
      lightTick = -1;
      dust.reset(park);
      await land.setPark(park);
      standing();
      trains.setPark(park);
      track.setPark(park);
      await pictures();
    },
    changed() {
      dust.changed(/** @type {Park} */ (seen.park), seconds);
      standing();
      rides.show(/** @type {Park} */ (seen.park), seen.plan);
      trains.changed(seen.park);
      track.changed(seen.park);
      land.changed();
      // Something new may be of a set that was not needed yet.
      pictures().catch((error) => console.warn('Some pictures did not come', error));
    },
    show(plan) {
      seen.plan = plan;
      standing();
      rides.show(/** @type {Park} */ (seen.park), plan);
      crowd.show(plan);
      lightTick = -1;
      stalls.show(plan);
      land.changed();
    },
    draw(t, next, time, calm) {
      const { park, plan } = seen;
      if (!park) return;
      fit();
      Object.assign(camera, next);
      inView.aim(camera, size);
      seen.t = t;
      seconds = time;
      calmNow = calm;
      if (followed !== null) aside();
      blocks.touch(land.frame(t, seconds, calm));
      blocks.update(t, land.standing);
      manner.calm = calm;
      manner.seconds = seconds;
      // A giant who is getting up is not also in her ride.
      rides.put(t, calm, undefined, giants.waking(), inView, seconds);
      if (plan) trains.put(plan, t, seconds, calm);
      seenNow.x = camera.x;
      seenNow.y = camera.y;
      seenNow.zoom = camera.zoom;
      seenNow.width = size.width;
      seenNow.height = size.height;
      sky.frame(plan, t, seconds, calm, seenNow);
      crowd.put(t, rider, sky.raining, calm, inView);
      sky.finish(land.lamps());
      rides.flush();
      trains.flush();
      stalls.put(t, seconds, calm, sky.raining, inView);
      for (const part of extras) if (plan) part.put(plan, t, manner);
      drawGhost();
      const own = land.extra();
      more.sparks = dust.specks(seconds, calm, secrets.sparks(own.sparks));
      more.glows = both(own.glows, track.glows(trains.glows(rides.glows()), t));
      const air = sky.extra(more);
      painter.frame(camera, lightOf(noon ? MIDDAY : t), seconds, air);
      const last = followed === null ? null : crowd.drawn();
      marked?.(last ? painter.toScreen(last.x, last.y, last.height + (last.bubble ? BUBBLE : EARS)) : null);
    },
    ghost(what) {
      ghost = what;
      manner.ghost = what && 'kind' in what ? { x: what.x, y: what.y } : null;
      dust.line(what && 'line' in what ? what.line : null, Boolean(what && 'busy' in what && what.busy));
      trains.ghost(what && 'train' in what ? what.train : null);
      track.ghost(what && 'coaster' in what ? what.coaster : null);
      aside();
    },
    hit(sx, sy) {
      secrets.poke(sx, sy);
      return hit(sx, sy);
    },
    lap(id) {
      const ride = seen.park?.state.rides.find((one) => one.id === id && one.track);
      if (ride) return rides.lap(ride, calmNow ? 0 : LAYING);
      const seconds = trains.lap(id);
      secrets.lap(id, seconds);
      return seconds;
    },
    spotOf: spot,
    follow(n) {
      followed = n;
      crowd.follow(n);
      aside();
    },
    mark(drawn) {
      marked = drawn;
    },
    blow(area) {
      land.blow(area);
    },
    picture(width, height, midday = false, of = undefined) {
      // The drawn frame is gone after it was shown: draw it again and take it at once.
      noon = midday;
      const sitter = of === undefined ? null : spot(of, seen.t);
      const draw = () => view.draw(seen.t, camera, seconds, calmNow);
      crowd.plain(of !== undefined);
      if (sitter) clear(sitter, draw);
      else draw();
      crowd.plain(false);
      noon = false;
      const canvas = /** @type {HTMLCanvasElement} */ (painter.gl.canvas);
      const sharp = canvas.width / (canvas.clientWidth || canvas.width);
      if (sitter) {
        const [x, y, up = 0] = sitter;
        const at = (above) => painter.toScreen(x, y, up + above);
        const tile = Math.abs(at(1)[1] - at(0)[1]) * sharp;
        const middle = at(PORTRAIT.middle);
        return portrait(canvas, width, height, [middle[0] * sharp, middle[1] * sharp], tile * (height > width ? PORTRAIT.upright : PORTRAIT.wide));
      }
      // The picture of the park that the start screen shows stays the whole view.
      const one = midday || followed === null ? null : crowd.drawn();
      const friend = one && painter.toScreen(one.x, one.y, one.height + EARS / 2);
      const ratio = canvas.width / (canvas.clientWidth || canvas.width);
      return snapshot(canvas, width, height, friend && [friend[0] * ratio, friend[1] * ratio]);
    },
    stir() {},
    dispose() {
      crowd.dispose();
      trains.dispose();
      rides.forget();
      land.dispose();
      for (const part of extras) part.dispose();
    },
  };
  return view;
}
