/**
 * @file Riding along in 3D (`Along` in contracts/picture.js). The park is shown from the front car of a coaster, in the
 * same pixels as the pixel park, with everything that moves there. One camera goes from the slanted picture to the seat
 * without a cut, and back at any moment (docs/design.md section 7, docs/architecture.md section 6).
 */
import { readTrack } from '../../core/coaster/index.js';
import { levelOf } from '../gl/view.js';
import { movingOf } from '../rides/form.js';
import { LAYING } from '../track/index.js';
import { between, flightSeconds, isoHalf, seatFov } from './camera.js';
import { boxesOf, createFigure, PIECES } from './figure.js';
import { createGather } from './gather.js';
import { createPipMoves, moment } from './pip.js';
import { createScene } from './scene.js';
import { createSeat, inCar, SEATS } from './seat.js';
import { createWorld, sightsOf } from './world.js';

/** Seconds that it takes to get on and to get off, where the picture has not far to turn. */
const IN = 3.4;
const OUT = 2.4;
/** With calm motion the child is shown so many views from the track, each still, and no flight. */
const VIEWS = 7;
/** A round that begins no later than so many ticks from now is waited for; else the train does a round of its own. */
const SOON = 120;
const TAU = Math.PI * 2;
/** The animals that may sit in the front car, whose seats are Pip's and the child's now. */
const VISITORS = new Set(['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck']);

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const next = () => new Promise((done) => {
  window.requestAnimationFrame(() => done(undefined));
});

/**
 * @param {import('../../contracts.js').Painter} painter
 * @returns {import('../../contracts.js').Along}
 */
export function createAlong(painter) {
  const gl = painter.gl;
  let world = null;
  let scene = null;
  let gather = null;
  let ride = null;
  let park = null;
  let plan = null;
  let seat = null;
  let pip = null;
  let figure = null;
  let enteredAt = 0;
  let course = /** @type {{ from: number, to: number }|null} */ (null);
  /** The second of the screen at which the train set off by itself, null before. */
  let left = /** @type {number|null} */ (null);
  /** Which of the calm views is shown, null in the ride that moves. */
  let still = /** @type {number|null} */ (null);
  let stills = /** @type {{ sec: number, round: any }[]} */ ([]);
  const shownSize = { width: 0, height: 0, ratio: 0 };
  let calmNow = false;
  /** How long this way to the seat or back takes, in seconds; 0 until its first frame. */
  let long = 0;
  /** The way in, the ride, or the way out. */
  let phase = /** @type {'out'|'in'|'ride'|'gone'} */ ('gone');
  let since = 0;
  let from = 0;
  let camera = { x: 32, y: 40, zoom: 0.5, side: 0 };
  let done = /** @type {(() => void)|null} */ (null);
  const looking = { across: 0, up: 0, touched: -10 };
  const eye = { x: 0, h: 0, y: 0, yaw: 0, pitch: 0, axes: null };
  const car = [0, 0, 0, 0, 0, 0];
  const pipCar = new Float32Array(12);
  const pipPoses = new Float32Array(PIECES * 12);
  const pipMoment = moment();
  const spot = { x: 0, h: 0, y: 0 };
  const behind = [0, 0, 0, 0, 0, 0];
  const seats = Array.from({ length: 6 }, () => ({ x: 0, h: 0, y: 0 }));
  const size = { width: 1, height: 1 };
  let last = 0;
  let lastTick = 0;

  /** Who sits in the front car is not drawn there: Pip and the child have those seats. */
  function hidden(model, x, h, y) {
    if (!VISITORS.has(model)) return false;
    return seats.some((at) => Math.hypot(x - at.x, y - at.y) < 0.24 && Math.abs(h - at.h) < 0.35);
  }

  /**
   * The round of the day that the child rides in: the one that begins next. The ticks at which its train leaves and
   * comes back, or null when none comes soon: then the train goes empty but for the two of them, as after being laid.
   */
  function courseAt(t) {
    const found = plan.rounds(ride.id).map((round) => movingOf(round)).find(([start]) => start >= t - 2);
    return found && found[0] - t <= SOON ? { from: found[0], to: found[1] } : null;
  }

  /** Seconds of the train's way at tick `t` and at second `now` of the screen. */
  function secondsAt(t, now) {
    if (still !== null) return stills[still].sec;
    if (course) return clamp((t - course.from) / Math.max(1, course.to - course.from), 0, 1) * seat.seconds;
    return left === null ? 0 : clamp(now - left - LAYING, 0, seat.seconds);
  }

  function addPip(sec, now) {
    const entry = world.shapes.find('pip', 'friend');
    if (!entry) return;
    figure ??= createFigure(boxesOf(entry));
    seat.car(sec, car);
    inCar(car, SEATS.pip, SEATS.up, SEATS.ahead, spot);
    const turn = car[3] * TAU, pitch = car[4] * TAU, roll = car[5] * TAU;
    const ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
    pipCar.set([ct * cr + st * sp * sr, -ct * sr + st * sp * cr, st * cp, spot.x, cp * sr, cp * cr, -sp, spot.h,
      -st * cr + ct * sp * sr, st * sr + ct * sp * cr, ct * cp, spot.y]);
    pip.at(sec, pipMoment);
    figure.pose(pipMoment, pipCar, now, pipPoses);
    const one = gather.moving.next();
    Object.assign(one, { entry, x: spot.x, h: spot.h, y: spot.y, paint: 0, how: 0, poses: PIECES, matrices: pipPoses, model: 'pip' });
  }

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
    if (!seat || phase === 'gone') return;
    const now = seconds ?? window.performance.now() / 1000;
    if (!since) since = now;
    const step = clamp(now - last, 0, 0.1);
    last = now;
    lastTick = t;
    const sec = secondsAt(t, now);
    seat.car(sec, car);
    const { innerWidth: wide, innerHeight: high } = window;
    // On the way back the eyes stay as they were when the child got off: the train goes on without them.
    if (phase !== 'out') {
      seat.eye(sec, eye, clamp((high / wide - 1) / 0.6, 0, 1), (Math.tan(seatFov(wide, high) / 2) * wide) / high, looking.across, looking.up);
      // Calm: nobody goes upside down. The looping is seen from beside it.
      if (still !== null && stills[still].round) seat.beside(stills[still].round, eye);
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

    inCar(car, SEATS.pip, SEATS.up, SEATS.ahead, seats[0]);
    inCar(car, SEATS.child, SEATS.up, SEATS.ahead, seats[1]);
    // The car behind is under the eyes: who sits there is not drawn either.
    seat.car(sec, behind, 1);
    inCar(behind, SEATS.pip, SEATS.up, SEATS.ahead, seats[2]);
    inCar(behind, SEATS.child, SEATS.up, SEATS.ahead, seats[3]);
    // On top of a looping the heads come together: there those of the third car would be in the way as well.
    if (eye.axes) seat.car(sec, behind, 2);
    inCar(behind, SEATS.pip, SEATS.up, SEATS.ahead, seats[4]);
    inCar(behind, SEATS.child, SEATS.up, SEATS.ahead, seats[5]);
    // A train that goes by itself is placed by the clock of the screen: for a calm view that clock stands.
    world.record(t, still !== null && !course ? (left ?? now) + secondsAt(t, now) : now, calmNow);
    world.keepUp();
    const changed = gather.take();
    addPip(sec, now);

    // Looking round, and slowly back again when the finger has gone.
    if (now - looking.touched > 2.5) {
      const back = Math.exp(-step * 1.4);
      looking.across *= back;
      looking.up *= back;
    }
    const { width, height, soft } = measure();
    const view = between(e, camera, isoHalf(height, camera.zoom), eye, seatFov(width, height));
    scene.draw({
      recorder: world.recorder, gather, changed, view, light: world.recorder.frame.light ?? light, seconds: now,
      size, soft, haze: e * e, strict: e > 0.6,
    });
    if (phase === 'out' && e <= 0) {
      phase = 'gone';
      done?.();
      done = null;
    }
  }

  /**
   * The first picture from the seat, drawn out of sight with one program a frame: what a driver does at the first use of
   * each is done before the ride, while the park is still on the screen.
   */
  async function warm(t) {
    const { innerWidth: wide, innerHeight: high } = window;
    seat.eye(0, eye, 0, (Math.tan(seatFov(wide, high) / 2) * wide) / high);
    const view = between(1, camera, 1, eye, seatFov(wide, high));
    for (const only of scene.programs) {
      await next();
      if (!scene) return;
      world.record(t, window.performance.now() / 1000, false);
      const changed = gather.take();
      scene.draw({
        recorder: world.recorder, gather, changed, view, light: /** @type {any} */ (world.recorder.frame.light), seconds: 0,
        size: { width: 64, height: 64 }, soft: 1, haze: 1, strict: true, only,
      });
    }
  }

  return /** @type {any} */ ({
    /**
     * Everything is prepared while the train is followed. @param {number} id of the ride
     * @param {{ park: any, plan: any, t: number }} of the park that is shown
     */
    async ready(id, of) {
      park = of?.park;
      plan = of?.plan;
      ride = park?.state.rides.find((one) => one.id === id && one.track);
      if (!ride || !plan) return false;
      world = createWorld(painter);
      await world.prepare(park, plan, of.t);
      scene = createScene(gl, world.shapes);
      while (scene.build()) await next();
      seat = createSeat(readTrack(ride.track));
      stills = seat.stills(VIEWS);
      gather = createGather(world.recorder, world.shapes, (x, h, y, model) => hidden(model, x, h, y));
      await warm(of.t);
      return true;
    },
    /** @param {number} _id @param {number} t @param {{ x: number, y: number, zoom: number }} at @param {boolean} calm */
    enter(_id, t, at, calm) {
      camera = { ...at, side: painter.side ?? 0 };
      long = 0;
      calmNow = calm;
      enteredAt = t;
      course = courseAt(t);
      left = null;
      still = null;
      pip = createPipMoves(seat, sightsOf(park, ride), calm);
      phase = 'in';
      since = 0;
      looking.across = looking.up = 0;
      return new Promise((resolve) => {
        done = () => resolve(undefined);
      });
    },
    draw,
    /** The ticks between which the child's train is on its way, null when it goes by itself. */
    get course() { return course; },
    /** How long the way takes, in seconds. */
    get seconds() { return seat ? seat.seconds + (course ? 0 : LAYING) : 0; },
    /** The child sits: a train that waits for no round sets off. */
    go() {
      if (course || left !== null) return;
      left = window.performance.now() / 1000;
      world.lap(ride.id);
      world.record(enteredAt, left, false);
    },
    /** How the child's train goes now, null while it stands, is not ridden yet or is left. */
    get motion() {
      if (phase !== 'ride' || calmNow) return null;
      const sec = secondsAt(lastTick, last);
      return sec > 0 && sec < seat.seconds ? seat.motion(sec) : null;
    },
    /** With calm motion: shows view `k` of `VIEWS`, and gives the share of the way that lies behind it. @param {number} k */
    view(k) {
      still = k;
      return stills[k].sec / seat.seconds;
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
      phase = 'gone';
      scene?.free();
      world?.dispose();
      scene = world = seat = gather = null;
      figure = null;
    },
    get stats() {
      return scene?.stats ?? { calls: 0, triangles: 0, bytes: 0 };
    },
  });
}
