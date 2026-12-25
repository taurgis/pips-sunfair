/**
 * @file The park on the screen (`ParkView` in contracts/picture.js): loads the pictures, and on every frame puts the
 * rides, everybody, and what the other parts of the picture add, at the exact time of that frame.
 */
import { nearly } from '../../core/park/newcomers.js';
import { WATER_DAY } from '../../shared/first-days.js';
import { RIDES, THINGS, turnPoint, turnSize } from '../../shared/catalog/index.js';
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
import { createPortraits, snapshot } from './photo.js';
import { createModels } from './models.js';
import { LATER_RIDE_SETS } from '../../shared/later-sets.js';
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
/** The way towards who looks, over the tiles, from each side. */
const AHEAD = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
/** How far above the ground of an animal the top of its ears is, in tiles; and of the bubble over its head. */
const EARS = 0.85;
const BUBBLE = 1.5;
/** The hour in whose light the picture of a park is taken when it is left. */
const MIDDAY = tickOf(12);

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
  const rides = createRideDrawing(painter, models, (x, y) => land.lift(x, y));
  const trains = createTrains(painter);
  const giants = createGiants(painter, { sound });
  const track = createTrack(painter);
  const pip = createPip(painter);
  const extras = /** @type {any[]} */ ([giants, pip, track]);
  const stalls = createStalls(painter, sound);
  /** How the extras are asked to draw; one object for every frame. `ghost`: the tile that a finger holds something over. */
  const manner = { how: 0, calm: false, seconds: 0, ghost: /** @type {{ x: number, y: number }|null} */ (null), lift: (x, y) => land.lift(x, y) };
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
  const more = {
    sparks: /** @type {Float32Array|undefined} */ (undefined), glows: /** @type {Float32Array|undefined} */ (undefined),
    mirrors: /** @type {Float32Array|undefined} */ (undefined), calm: false,
  };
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
  /** While a portrait is drawn: the part of the screen that is kept, which is what the sky keeps to. */
  let framed = /** @type {{ width: number, height: number }|null} */ (null);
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
        // Only a stall looks another way.
        face: spec.friend ? thing.face ?? 0 : 0,
      };
      items.push(item);
      if (spec.serves || spec.helps?.some((need) => need === 'hot' || need === 'wet')) canopies.push(item);
    }
    blocks.set(items);
  }

  /** Brings the sets of these models, then everything that hangs on their numbers. */
  async function bring(names) {
    if (!await models.need(names)) window.addEventListener('online', () => pictures(), { once: true });
    rides.forget();
    rides.show(/** @type {Park} */ (seen.park), seen.plan);
    blocks.touch(0xffff);
    land.changed();
  }

  /**
   * The pictures that this park needs. A later set of which no ride stands yet, one that is known or will soon be given,
   * comes after the park is shown, so that no child waits for it.
   */
  async function pictures() {
    const { rides: stood, things, known, trains, hearts, day } = /** @type {Park} */ (seen.park).state;
    await bring([...ALWAYS, ...stood.map((ride) => ride.kind), ...things.map((thing) => thing.kind),
      ...known.filter((kind) => !LATER_RIDE_SETS.includes(kind)), ...(trains?.length ? TRAIN_MODELS : [])]);
    const ahead = [...known.filter((kind) => LATER_RIDE_SETS.includes(kind)), ...nearly(hearts), ...(day >= WATER_DAY - 1 ? ['lily-boats'] : [])];
    const missing = ahead.filter((kind) => !models.of(kind));
    if (missing.length) bring(missing).catch((error) => console.warn('Some pictures did not come', error));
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
    return seen.plan?.where(n, t, where) ? [where.x, where.y, (where.height ?? 0) + land.lift(where.x, where.y)] : null;
  }

  /** Whether an item stands in the lot in front of somebody, at `front`. It stands in the middle of its tile. */
  const before = (item, front) => item.x > front.x && item.x < front.x + ROOM && item.y > front.y && item.y < front.y + ROOM;
  const lot = (at) => {
    // In front is towards who looks, which way that is in the park depends on the side that is seen.
    const [dx, dy] = AHEAD[painter.side ?? 0];
    return { x: Math.floor(at[0]) - (dx < 0 ? ROOM - 1 : 0), y: Math.floor(at[1]) - (dy < 0 ? ROOM - 1 : 0), w: ROOM, h: ROOM };
  };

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
    const [w, h] = turnSize(ride?.w ?? 1, ride?.h ?? (THINGS[ghost.kind]?.serves ? 2 : 1), ghost.face);
    return /** @type {any} */ (land).aside?.({ x: ghost.x, y: ghost.y, w, h });
  }

  function drawGhost() {
    if (!ghost || !('kind' in ghost)) return;
    // Where it fits it is there for sure: whole, picked out and without a shadow. Where not, half away.
    const how = ghost.fits ? PICKED | NO_SHADOW : GHOST;
    const face = ghost.face ?? 0;
    if (rides.hold(ghost.kind, ghost.x, ghost.y, how, calmNow, face)) return;
    const id = painter.id(ghost.kind, 'e', face);
    // Its first tile is that of the lot; the stall itself stands on another one when it looks north or west.
    const [dx, dy] = turnPoint([0.5, 0.5], 1, THINGS[ghost.kind]?.friend ? 2 : 1, face);
    if (id) painter.put(id, ghost.x + dx, 0, ghost.y + dy, 0.5, how, 0);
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

  /* The camera as it was before a portrait. */
  let was = /** @type {import('../../contracts.js').Camera|null} */ (null);
  const portraits = createPortraits(painter, crowd, (n) => spot(n, seen.t), (at, next, screen) => {
    was ??= { ...camera };
    framed = screen;
    const draw = () => view.draw(seen.t, next ?? /** @type {import('../../contracts.js').Camera} */ (was), seconds, calmNow);
    if (screen) clear(at, draw);
    else draw();
    if (!next) was = null;
  });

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
      inView.aim(camera, size, painter.seen);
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
      seenNow.width = framed?.width ?? size.width;
      seenNow.height = framed?.height ?? size.height;
      seenNow.under = framed ? 0 : undefined;
      seenNow.buttons = framed ? 0 : undefined;
      sky.frame(plan, t, seconds, calm, seenNow);
      crowd.put(t, rider, sky.raining, calm, inView, land.lift);
      sky.finish(land.lamps());
      rides.flush();
      trains.flush();
      stalls.put(t, seconds, calm, sky.raining, inView, land.lift);
      for (const part of extras) if (plan) part.put(plan, t, manner);
      drawGhost();
      const own = land.extra();
      dust.facing(painter);
      more.sparks = dust.specks(seconds, calm, secrets.sparks(own.sparks));
      more.glows = both(own.glows, track.glows(trains.glows(rides.glows()), t));
      more.mirrors = own.mirrors;
      more.calm = calm;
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
    rideAlong: (id) => rides.rideAlong(id),
    nod: rides.nod,
    there: rides.there,
    lap(id) {
      const ride = seen.park?.state.rides.find((one) => one.id === id && one.track);
      if (ride) return rides.lap(ride, calmNow || RIDES[ride.kind]?.tales ? 0 : LAYING);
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
      const portrait = of === undefined ? null : portraits.take(of, width, height);
      if (portrait) return Promise.resolve(portrait);
      // The drawn frame is gone after it was shown: draw it again and take it at once.
      noon = midday;
      view.draw(seen.t, camera, seconds, calmNow);
      noon = false;
      const canvas = /** @type {HTMLCanvasElement} */ (painter.gl.canvas);
      // The picture of the park that the start screen shows stays the whole view.
      const one = midday || followed === null ? null : crowd.drawn();
      const friend = one && painter.toScreen(one.x, one.y, one.height + EARS / 2);
      const ratio = canvas.width / (canvas.clientWidth || canvas.width);
      return snapshot(canvas, width, height, friend && [friend[0] * ratio, friend[1] * ratio]);
    },
    pose: (n, width, height) => portraits.pose(n, width, height),
    pipGo: (way) => { pip.go(way); rides.seeThrough(way?.ride ?? -1); },
    pipOnWay: () => pip.onWay,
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
