/**
 * @file The park of the ride, made while the train is followed: a park view of its own that tells the recorder what
 * stands where, and the shapes of everything it names. Slow things are spread over frames.
 */
import { createParkView } from '../park/index.js';
import { RIDES } from '../../shared/catalog/index.js';
import { createShapes } from '../gl/shapes.js';
import { webSource } from '../gl/sheets.js';
import { giantPlace } from '../land/scenery.js';
import { dressRide } from './feast.js';
import { createRecorder } from './record.js';
import { FINER } from './who.js';

/** A zoom at which the park view takes the whole island for seen. */
const ALL = 0.2;

/** What every ride shows, whatever the park holds: brought while the park is made. */
const STOCK = [
  'pip', 'coaster-car', 'coaster-gate', 'coaster', 'visitors', 'rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck',
  ...FINER.values(),
];

/** A turn of its own, so that getting ready is not one long step. */
const next = () => new Promise((done) => {
  window.setTimeout(done, 0);
});

/** Does `one` for each, a few at a go: after some milliseconds the page has its turn. */
async function inSlices(list, one) {
  let from = window.performance.now();
  for (const item of list) {
    await one(item);
    if (window.performance.now() - from > 4) {
      await next();
      from = window.performance.now();
    }
  }
}

/** The things worth a look from a car: giants first, then large rides (docs/rides/pip-in-the-car.md). */
export function sightsOf(park, ride) {
  const sights = park.world.giants.map((giant) => {
    const [x, y] = giantPlace(giant);
    return { x, y, rank: 0 };
  });
  for (const other of park.state.rides) {
    const spec = RIDES[other.kind];
    if (other.id === ride.id || !spec) continue;
    sights.push({ x: other.x + spec.cx, y: other.y + spec.cy, rank: spec.w * spec.h >= 9 ? 1 : 2 });
  }
  return sights;
}

/** @param {import('../../contracts.js').Painter} painter */
export function createWorld(painter) {
  const base = new URL('sheets/', document.baseURI).href;
  const source = webSource(base);
  const recorder = createRecorder(painter);
  const feast = dressRide(recorder);
  const view = feast.view(createParkView(feast.painter));
  const shapes = createShapes(painter.gl, source);
  /** model → its set, and of each set that was asked for when its shapes are known */
  const sets = new Map();
  const known = new Map();

  async function readIndex() {
    const answer = await fetch(`${base}index.json`);
    if (!answer.ok) throw new Error(`no index of sheets: ${answer.status}`);
    for (const [set, entry] of Object.entries(await answer.json())) for (const model of entry.models) sets.set(model, set);
  }

  /**
   * Brings the shapes of these models, all at once: one after another, each would wait until the park has drawn a
   * picture in between.
   * @param {Iterable<string>} models
   */
  async function bring(models) {
    const wanted = [...models].filter((model) => sets.has(model));
    await Promise.all([...new Set(wanted.map((model) => sets.get(model)))].map((set) => {
      if (!known.has(set)) known.set(set, source.sheet(set).then((sheet) => shapes.register(sheet.shapes)));
      return known.get(set);
    }));
    // One of each set first, all at once, which brings the files; then the others are only read, each in its turn.
    const files = new Map(wanted.map((model) => [sets.get(model), model]));
    await Promise.all([...files.values()].map((model) => shapes.request(model)));
    await inSlices(wanted, (model) => shapes.request(model));
  }

  /** The models that the last recorded frame names. */
  function named() {
    const models = new Set(STOCK);
    for (const [model] of recorder.names.values()) models.add(model);
    for (let c = 0; c < recorder.live.count; c++) {
      const call = recorder.live.calls[c];
      for (let i = 0; i < call.count; i++) models.add(call.parts[i].model);
    }
    return models;
  }

  const where = { x: 32, y: 32, zoom: ALL };
  /** Given back: what is still being made ready is left as it is. */
  let gone = false;

  /** Lets the park view tell the recorder about tick `t`. */
  function record(t, seconds, calm) {
    recorder.begin();
    view.draw(t, where, seconds, calm);
  }

  return {
    recorder,
    shapes,
    feast,
    record,
    /** @param {any} park @param {any} plan @param {number} t */
    async prepare(park, plan, t) {
      await readIndex();
      if (gone) return;
      const stock = bring(STOCK);
      // Waited for below: said there when it fails.
      stock.catch(() => {});
      await view.setPark(park);
      await next();
      if (gone) return;
      view.show(plan);
      // The land and the lamps follow a change one frame later each, and a feast goes over one block a frame.
      await feast.settle((i) => { if (!gone) record(t, i / 30, false); }, next);
      if (!gone) await Promise.all([stock, bring(named())]);
      if (!gone) feast.build(shapes);
    },
    /** Somebody rides along on this ride, as the next records show it. @param {number} id */
    rideAlong: (id) => view.rideAlong?.(id),
    /** The very function that the view draws with: a show is made once for both. */
    lift: view.lift,
    /** The train of this ride does a round of its own, which the next records show. @param {number} id */
    lap: (id) => view.lap?.(id) ?? 0,
    /** What appears later, such as a giant who gets up. */
    keepUp() {
      const late = [...named()].filter((model) => sets.has(model) && !known.has(sets.get(model)));
      if (late.length) bring(late).catch((error) => console.warn('A shape did not come', error));
      feast.build(shapes);
    },
    dispose() {
      gone = true;
      view.dispose();
      shapes.free();
    },
  };
}
