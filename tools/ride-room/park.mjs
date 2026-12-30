/**
 * The park as the ride along sees it, without a screen: the ride's own recorder is told what stands where by a park view
 * of its own, and its own gatherer makes things with shapes of that. The baked files are read where they lie. A park
 * that wears a feast is dressed as the ride dresses it (render/along/feast.js).
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dressRide } from '../../src/render/along/feast.js';
import { createGather } from '../../src/render/along/gather.js';
import { createRecorder } from '../../src/render/along/record.js';
import { poseOf } from '../../src/render/gl/live-poses.js';
import { readShape } from '../../src/render/gl/shapes.js';
import { createParkView } from '../../src/render/park/index.js';

const FROM = 'art/baked';

/** model → its set, what the bake says of it, and its shapes. */
function readBaked() {
  const models = new Map();
  for (const set of readdirSync(FROM).filter((name) => statSync(`${FROM}/${name}`).isDirectory())) {
    for (const file of readdirSync(`${FROM}/${set}`).filter((name) => name.endsWith('.json'))) {
      const json = JSON.parse(readFileSync(`${FROM}/${set}/${file}`, 'utf8'));
      const shape = `${FROM}/${set}/${file.replace(/json$/, 'shape.bin')}`;
      models.set(json.name, { set, json, shape: existsSync(shape) ? readShape(new Uint8Array(readFileSync(shape))) : null });
    }
  }
  return models;
}

export const MODELS = readBaked();

/** The park view asks the server for its sheets; here they are read from what was baked. */
function serve() {
  const sheets = new Map();
  for (const [name, { set, json }] of MODELS) {
    if (!sheets.has(set)) sheets.set(set, { set, models: {} });
    sheets.get(set).models[name] = json;
  }
  const index = Object.fromEntries([...sheets].map(([set, sheet]) => [set, { models: Object.keys(sheet.models) }]));
  Object.assign(globalThis, { window: { setTimeout }, document: { baseURI: 'http://ride-room/' } });
  globalThis.fetch = /** @type {any} */ (async (url) => {
    const name = String(url).split('/sheets/')[1]?.replace(/\.json$/, '');
    const body = name === 'index' ? index : sheets.get(name);
    return { ok: Boolean(body), status: body ? 200 : 404, json: async () => structuredClone(body) };
  });
}

/** A painter that only numbers the pictures. */
function painter() {
  const numbers = new Map();
  return /** @type {any} */ ({
    gl: null,
    load: async () => {},
    has: () => true,
    id(model, shot) {
      const frames = Object.keys(MODELS.get(model)?.json.frames ?? {});
      const name = shot ?? (frames.includes('e') ? 'e' : frames[0]);
      if (!frames.includes(name)) return 0;
      const key = `${model} ${name}`;
      if (!numbers.has(key)) numbers.set(key, numbers.size + 1);
      return numbers.get(key);
    },
    facts: (model) => MODELS.get(model)?.json ?? null,
    headOf: () => null,
    toScreen: () => [0, 0],
    toTile: () => [0, 0],
    stats: {},
  });
}

const entries = new Map();

/** A shape of a model, as the gatherer asks for it. */
function find(model, name) {
  const key = `${model} ${name}`;
  if (!entries.has(key)) {
    const file = MODELS.get(model)?.shape;
    const entry = file?.head.shapes[name];
    entries.set(key, entry ? { ...entry, data: file.data } : null);
  }
  return entries.get(key);
}

export const shapes = { find };

const soft = () => new Promise((done) => setTimeout(done, 0));

/** The whole island is taken for seen. */
const WHERE = { x: 32, y: 32, zoom: 0.2 };

/**
 * @param {any} park @param {any} plan @param {boolean} [dressed] whether the park may wear a feast
 * @returns what stands and moves at tick `t` and second `seconds`; `feast` when dressed
 */
export async function createScenery(park, plan, dressed = false) {
  serve();
  const recorder = createRecorder(painter());
  const feast = dressed ? dressRide(recorder) : null;
  const view = feast ? feast.view(createParkView(feast.painter)) : createParkView(recorder.painter);
  await view.setPark(park);
  view.show(plan);
  const gather = createGather(recorder, shapes);
  return {
    recorder,
    feast,
    async at(t, seconds) {
      recorder.begin();
      view.draw(t, WHERE, seconds, false);
      await soft();
      feast?.build(shapes);
      gather.take();
      return { still: gather.still.list.slice(0, gather.still.count), moving: gather.moving.list.slice(0, gather.moving.count) };
    },
    rideAlong: (id) => view.rideAlong?.(id),
    dispose: () => view.dispose(),
  };
}

const pose = new Float32Array(32);
const spot = { turn: 0, pitch: 0, roll: 0, x: 0, height: 0, y: 0 };

/**
 * The corners of the triangles of a thing in the park, nine numbers a triangle: x, height, y.
 * @param {{ entry: any, x: number, h: number, y: number, turn: number, pitch: number, roll: number, low: number,
 *   matrices?: Float32Array|null }} thing with `matrices` when its pieces each have a pose of their own
 * @param {number} lod @param {(triangle: number[], piece: number) => void} take
 */
export function trianglesOf(thing, lod, take) {
  const { entry } = thing;
  const [at, count, cornersAt, used] = entry.lods[Math.min(lod, entry.lods.length - 1)];
  Object.assign(spot, { turn: thing.turn, pitch: thing.pitch, roll: thing.roll, x: thing.x, height: thing.h, y: thing.y });
  poseOf(pose, 0, spot);
  if (thing.low !== 1) for (let k = 0; k < 3; k++) pose[4 + k] *= thing.low;
  const view = new DataView(entry.data.buffer, entry.data.byteOffset);
  const places = new Float64Array(count * 3);
  const from = thing.matrices ?? pose;
  for (let i = 0; i < count; i++) {
    const [x, h, y] = [0, 1, 2].map((k) => view.getInt16(at + i * 12 + k * 2, true) / 2000);
    const m = thing.matrices ? view.getUint8(at + i * 12 + 6) * 12 : 0;
    for (let r = 0; r < 3; r++) places[i * 3 + r] = from[m + r * 4] * x + from[m + r * 4 + 1] * h + from[m + r * 4 + 2] * y + from[m + r * 4 + 3];
  }
  for (let t = 0; t + 2 < used; t += 3) {
    const three = [];
    for (let c = 0; c < 3; c++) {
      const i = view.getUint16(cornersAt + (t + c) * 2, true);
      three.push(places[i * 3], places[i * 3 + 1], places[i * 3 + 2]);
    }
    take(three, view.getUint8(at + view.getUint16(cornersAt + t * 2, true) * 12 + 6));
  }
}
