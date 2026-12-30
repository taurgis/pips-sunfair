/**
 * @file Riding along in 3D (`Along` in contracts/picture.js). The park is shown from the front car of a coaster or from
 * a seat of another ride, in the same pixels as the pixel park, with everything that moves there. One camera goes from
 * the slanted picture to the seat without a cut, and back at any moment (docs/design.md section 7,
 * docs/architecture.md section 6).
 */
import { levelOf } from '../gl/view.js';
import { watching } from '../sky/spray.js';
import { between, flightSeconds, isoHalf, seatFov } from './camera.js';
import { boardingOf, coasterRide } from './coaster-ride.js';
import { createRideFireworks } from './fireworks.js';
import { createGather } from './gather.js';
import { createScene } from './scene.js';
import { seatedRide } from './seated-ride.js';
import { trainRide } from './train-ride.js';
import { CLOSE, FINER } from './who.js';
import { createWorld } from './world.js';

/**
 * A way there is to ride: a coaster, a ride with seats, or a train. `length`: seconds that it moves, which `at` and
 * `eye` count in; `seconds`: that the child is under way. `course`: the ticks between which it is on its way, null when
 * it goes by itself (`go`). `frame`: before the park is taken, where its own seats are, for `hidden`; `add`: what it
 * draws besides the park. `ahead`: the steps of what `enter` needs and takes long to work out.
 * @typedef {{
 *   course: { from: number, to: number }|null, seconds: number, length: number,
 *   enter(t: number, calm: boolean): void, at(t: number, now: number): number,
 *   clock(sec: number, now: number, still: boolean): number,
 *   eye(sec: number, out: import('./camera.js').Eye, tall: number, open: number, across: number, lift: number): unknown,
 *   still?(k: number, views: number): number,
 *   frame(sec: number): void, hidden(model: string, x: number, h: number, y: number): boolean,
 *   add(gather: ReturnType<typeof createGather>, sec: number, now: number): void,
 *   go?(now: number): void, motion(sec: number): any, ahead?(t: number, calm: boolean): Generator,
 *   own?: number, glance?(model: string, shape: string): number, sitsIn?(model: string, x: number, y: number): boolean
 * }} Vehicle
 */

/** Seconds that it takes to get on and to get off, where the picture has not far to turn. */
const IN = 3.4;
const OUT = 2.4;
/** With calm motion the child is shown so many views from the way, each still, and no flight. */
const VIEWS = 7;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const next = () => new Promise((done) => {
  window.requestAnimationFrame(() => done(undefined));
});

/** Does these steps a few milliseconds at a time, one share a turn beside a frame of the park. @param {Generator} steps */
async function slowly(steps) {
  let from = window.performance.now();
  while (!steps.next().done) {
    if (window.performance.now() - from < 20) continue;
    await next();
    from = window.performance.now();
  }
}

/**
 * @param {import('../../contracts.js').Painter} painter
 * @returns {import('../../contracts.js').Along}
 */
export function createAlong(painter) {
  const gl = painter.gl;
  let world = null;
  let scene = null;
  let gather = null;
  let way = /** @type {Vehicle|null} */ (null);
  /** Which of the calm views is shown, null in the ride that moves, and the second of the way that it shows. */
  let still = /** @type {number|null} */ (null);
  let stillSec = 0;
  const shownSize = { width: 0, height: 0, ratio: 0 };
  let calmNow = false;
  /** How long this way to the seat or back takes, in seconds; 0 until its first frame. */
  let long = 0;
  /** So long the eyes wait before they set out, while the park's picture fades off the first one. */
  let wait = 0;
  /** The way in, the ride, or the way out. */
  let phase = /** @type {'out'|'in'|'ride'|'gone'} */ ('gone');
  let since = 0;
  let from = 0;
  let camera = { x: 32, y: 40, zoom: 0.5, side: 0 };
  let done = /** @type {(() => void)|null} */ (null);
  const looking = { across: 0, up: 0, touched: -10 };
  const eye = { x: 0, h: 0, y: 0, yaw: 0, pitch: 0 };
  const size = { width: 1, height: 1 };
  const fireworks = createRideFireworks();
  let last = 0;
  let lastTick = 0;
  /** What is made ready before the ride is known, once. */
  let made = /** @type {Promise<boolean>|null} */ (null);
  let gone = false;

  /** Seconds along the way at tick `t` and at second `now` of the screen. */
  const secondsAt = (t, now) => (still !== null ? stillSec : way.at(t, now));

  /** Who moves close to the eyes is drawn finer. */
  const finer = (model, x, h, y) => (Math.hypot(x - eye.x, h - eye.h, y - eye.y) < CLOSE ? FINER.get(model) : undefined);

  /** The picture of the ride is as large as the pixel park's was when the child got on. */
  function measure() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = window.devicePixelRatio || 1;
    // The park is not drawn meanwhile, so a turned device is seen to here.
    if (width !== shownSize.width || height !== shownSize.height || ratio !== shownSize.ratio) {
      Object.assign(shownSize, { width, height, ratio });
      painter.resize(width, height, ratio);
    }
    const scale = 1 / (1 << levelOf(camera.zoom, 'high'));
    const pixel = clamp(camera.zoom / scale, 1, 2);
    size.width = Math.ceil(width / pixel);
    size.height = Math.ceil(height / pixel);
    return { width, height, soft: Math.min(1, width / (gl.drawingBufferWidth * pixel)) };
  }

  function draw(t, light, seconds) {
    if (!way || phase === 'gone') return;
    const now = seconds ?? window.performance.now() / 1000;
    if (!since) since = now + wait;
    const step = clamp(now - last, 0, 0.1);
    last = now;
    lastTick = t;
    const sec = secondsAt(t, now);
    const { innerWidth: wide, innerHeight: high } = window;
    // On the way back the eyes stay as they were when the child got off: the train goes on without them.
    if (phase !== 'out') {
      way.eye(sec, eye, clamp((high / wide - 1) / 0.6, 0, 1), (Math.tan(seatFov(wide, high) / 2) * wide) / high, looking.across, looking.up);
    }
    let e = 1;
    if (calmNow) {
      if (phase === 'in') {
        phase = 'ride';
        done?.();
        done = null;
      }
    } else if (phase === 'in') {
      long ||= flightSeconds(IN, eye.yaw, camera.side);
      e = clamp((now - since) / long, 0, 1);
      if (e >= 1) {
        phase = 'ride';
        done?.();
        done = null;
      }
    } else if (phase === 'out') {
      long ||= flightSeconds(OUT, eye.yaw, camera.side);
      e = from * (1 - clamp((now - since) / long, 0, 1));
    }

    way.frame(sec);
    // The water of a splash is drawn otherwise for who sits in the train.
    watching(true);
    world.record(t, way.clock(sec, now, still !== null), calmNow);
    watching(false);
    world.keepUp();
    const changed = gather.take(eye, now, calmNow);
    way.add(gather, sec, now);

    // Looking round, and slowly back again when the finger has gone.
    if (now - looking.touched > 2.5) {
      const back = Math.exp(-step * 1.4);
      looking.across *= back;
      looking.up *= back;
    }
    if (phase !== 'out') {
      eye.yaw += looking.across * e;
      eye.pitch += looking.up * e;
    }
    const { width, height, soft } = measure();
    const view = between(e, camera, isoHalf(height, camera.zoom), eye, seatFov(width, height));
    scene.draw({
      recorder: world.recorder, gather, changed, view, light: world.recorder.frame.light ?? light, seconds: now,
      size, soft, haze: e * e, strict: e > 0.6, own: way.own,
      // The roof of a station is gone while the eyes come down where it is, and whole again in the seat.
      roof: e < 1 ? clamp((e - 0.36) / 0.2, 0, 1) : 0,
      fire: fireworks(t, view, shownSize, size.height, calmNow, /** @type {any} */ (painter).feast),
    });
    if (phase === 'out' && e <= 0) {
      phase = 'gone';
      done?.();
      done = null;
    }
  }

  /** What stands where at tick `t`, for a picture of which nothing is seen; whether what stands still is new. */
  function laid(t) {
    world.record(t, window.performance.now() / 1000, false);
    const changed = gather.take(eye, window.performance.now() / 1000, false);
    way?.add(gather, 0, 0);
    return changed;
  }

  /**
   * A small picture of which nothing is seen: what it needs is readied by the driver and brought to the chip.
   * @param {boolean} changed @param {import('./camera.js').View} view @param {string} only the one program that draws, '' none
   */
  function unseen(changed, view, only) {
    scene.draw({
      recorder: world.recorder, gather, changed, view, light: /** @type {any} */ (world.recorder.frame.light), seconds: 0,
      size: { width: 64, height: 64 }, soft: 1, haze: 1, strict: true, only, fire: new Float32Array(8),
    });
  }

  /**
   * The first picture of each of these programs, so that the driver readies it: as many a turn as it manages in a few
   * milliseconds, one on a slow one.
   * @param {number} t @param {import('./camera.js').View} view @param {string[]} names
   */
  async function first(t, view, names) {
    await next();
    if (gone) return;
    let changed = laid(t);
    let from = window.performance.now();
    for (const only of names) {
      if (window.performance.now() - from > 8) {
        await next();
        if (gone) return;
        from = window.performance.now();
      }
      unseen(changed, view, only);
      changed = false;
    }
  }

  /** How the screen is seen from the park's view (`e` 0) on the way to the seat (1). */
  const onWay = (e, at) => {
    const { innerWidth: wide, innerHeight: high } = window;
    return between(e, at, isoHalf(high, at.zoom), eye, seatFov(wide, high));
  };

  /**
   * All that does not hang on which ride it is, made in steps of which each is short: the park, the programs, the rails,
   * and the first use of each program, one a frame.
   * @returns {Promise<boolean>} false when it was given back meanwhile
   */
  async function makeReady(of) {
    world = createWorld(painter);
    scene = createScene(gl, world.shapes);
    // The programs are built while the park is made, one a frame beside it: neither waits for the other.
    const building = (async () => {
      while (!gone && scene.build()) await next();
    })();
    await world.prepare(of.park, of.plan, of.t);
    await building;
    if (gone) return false;
    gather = createGather(world.recorder, world.shapes);
    const at = { ...camera, ...of.at };
    // The rails are made round meanwhile; the program that draws them has its first picture when they are.
    const rails = scene.rods(world.recorder, next);
    await first(of.t, onWay(0, at), scene.programs.filter((name) => name !== 'lines'));
    await rails;
    if (!gone) await first(of.t, onWay(0, at), ['lines']);
    return !gone;
  }

  return /** @type {any} */ ({
    /**
     * Makes ready what it can before it is known which ride it will be, while somebody is followed.
     * @param {{ park: any, plan: any, t: number, at?: { x: number, y: number, zoom: number, side?: number } }} of
     */
    prepare(of) {
      made ??= makeReady(of);
      return made;
    },
    /** Where Pip gets into the front car of this coaster, null for another ride. */
    boarding: (id, { park, plan, t }) => boardingOf(park, plan, id, t),
    /**
     * Everything for this ride. @param {number} id of the ride, or of the train
     * @param {{ park: any, plan: any, t: number, train?: boolean, at?: any }} of the park that is shown
     */
    async ready(id, of) {
      if (!of?.park || !of.plan || !(await this.prepare(of)) || gone) return false;
      const on = { park: of.park, plan: of.plan, world };
      const coaster = !of.train && of.park.state.rides.some((one) => one.id === id && one.track);
      way = (of.train ? trainRide : coaster ? coasterRide : seatedRide)(on, id);
      if (!way) return false;
      gather = createGather(world.recorder, world.shapes, (x, h, y, model) => way.hidden(model, x, h, y), finer,
        (model, x, y) => Boolean(way.sitsIn?.(model, x, y)), (model, shape) => way.glance?.(model, shape) ?? 0);
      // What each place on the way shows is brought to the chip before it is flown past, a view a frame.
      const { innerWidth: wide, innerHeight: high } = window;
      // A seat's way is long to work out: in slices.
      if (way.ahead) await slowly(way.ahead(of.t, false));
      if (gone) return false;
      way.enter(of.t, false);
      // A dressed park: the room that the way takes is worked out before anything of a feast is asked about.
      await world.feast?.roomReady(next);
      if (gone) return false;
      way.eye(0, eye, 0, (Math.tan(seatFov(wide, high) / 2) * wide) / high, 0, 0);
      for (const e of [0, 0.4, 0.75, 1]) {
        await next();
        if (gone) return false;
        way.frame(0);
        unseen(laid(of.t), onWay(e, { ...camera, ...of.at }), '');
      }
      return true;
    },
    /** @param {number} _id @param {number} t @param {{ x: number, y: number, zoom: number }} at @param {boolean} calm */
    enter(_id, t, at, calm, hold = 0) {
      camera = { ...at, side: painter.side ?? 0 };
      wait = hold;
      long = 0;
      calmNow = calm;
      still = null;
      way.enter(t, calm);
      phase = 'in';
      since = 0;
      looking.across = looking.up = 0;
      return new Promise((resolve) => {
        done = () => resolve(undefined);
      });
    },
    draw,
    /** The ticks between which the child's ride is on its way, null when it goes by itself. */
    get course() { return way?.course ?? null; },
    /** How long the way takes, in seconds. */
    get seconds() { return way?.seconds ?? 0; },
    /** Where the eyes are, in tiles, once the ride is shown. */
    get spot() { return phase === 'gone' ? null : eye; },
    /** The child sits: a train that waits for no round sets off. */
    go() {
      way.go?.(window.performance.now() / 1000);
    },
    /** How the child's train goes now, null while it stands, is not ridden yet or is left. */
    get motion() {
      if (phase !== 'ride' || calmNow) return null;
      return way.motion(secondsAt(lastTick, last));
    },
    /** With calm motion: shows view `k` of `VIEWS`, and gives the share of the way that lies behind it. @param {number} k */
    view(k) {
      still = k;
      stillSec = way.still?.(k, VIEWS) ?? ((k + 0.5) / VIEWS) * way.length;
      return stillSec / way.length;
    },
    look(across, up) {
      looking.across = clamp(looking.across + across, -2.8, 2.8);
      looking.up = clamp(looking.up + up, -0.6, 0.6);
      looking.touched = last;
    },
    leave() {
      if (phase === 'gone') return Promise.resolve(camera);
      // Getting off in the middle of getting on starts from where one is.
      from = phase === 'in' ? clamp((last - since) / (long || IN), 0, 1) : 1;
      camera.side = painter.side ?? 0;
      long = 0;
      phase = calmNow ? 'gone' : 'out';
      since = last;
      // A calm ride ends at once, under the veil.
      if (calmNow) return Promise.resolve(camera);
      return new Promise((resolve) => {
        done = () => resolve(camera);
      });
    },
    dispose() {
      gone = true;
      phase = 'gone';
      scene?.free();
      world?.dispose();
      scene = world = way = gather = null;
    },
    get stats() {
      return scene?.stats ?? { calls: 0, triangles: 0, bytes: 0 };
    },
  });
}
