/**
 * @file A painter that draws nothing and remembers everything. The ride along shows the whole park in 3D: it lets a
 * park view of its own tell this painter what stands where, and draws that from the shapes. So the ride has the same
 * visitors, rides, lamps and weather as the park, at the same place, without a second set of rules.
 *
 * Pictures are numbered by the real painter, which has them loaded already. This one only notes which model and which
 * frame every number stands for.
 */

/** @typedef {import('../../contracts.js').Painter} Painter */

/** Numbers of one item of `still` and `put`: id, x, height, y, front, how, paint. */
export const ITEM = 7;
/** Far above any number of a picture. */
const SIDE = 1 << 20;

/** A list of numbers that grows and is filled again each frame. */
function createRows() {
  let data = new Float32Array(1024);
  let length = 0;
  return {
    get data() { return data; },
    get count() { return length / ITEM; },
    clear() { length = 0; },
    add(id, x, height, y, front, how, paint) {
      if (length + ITEM > data.length) {
        const next = new Float32Array(data.length * 2);
        next.set(data);
        data = next;
      }
      data[length++] = id;
      data[length++] = x;
      data[length++] = height;
      data[length++] = y;
      data[length++] = front;
      data[length++] = how;
      data[length++] = paint;
    },
  };
}

/** A copy of the parts of one `live` call: the caller fills its own list again at once. */
function createLiveList() {
  const calls = [];
  let used = 0;
  return {
    calls,
    get count() { return used; },
    clear() { used = 0; },
    add(x, y, how, paint, parts, count) {
      const call = (calls[used++] ??= { x: 0, y: 0, how: 0, paint: 0, count: 0, parts: [] });
      Object.assign(call, { x, y, how, paint, count });
      for (let i = 0; i < count; i++) {
        const from = parts[i];
        const to = (call.parts[i] ??= {});
        to.model = from.model;
        to.frame = from.frame;
        to.x = from.x;
        to.y = from.y;
        to.height = from.height;
        to.turn = from.turn;
        to.pitch = from.pitch;
        to.roll = from.roll;
        to.paint = from.paint;
        to.on = from.on;
      }
    },
  };
}

/** @param {Painter} real the painter that has the sheets */
export function createRecorder(real) {
  /** id → [model, frame, face] */
  const names = new Map();
  /** For each block of 16 by 16 tiles what stands there, and a number that rises when it changes. */
  const blocks = Array.from({ length: 16 }, () => ({ data: new Float32Array(0), count: 0, version: 0 }));
  const puts = createRows();
  const live = createLiveList();
  /** name → triangles (12 numbers a corner), and the names that changed since they were last taken. */
  const lines = new Map();
  const newLines = new Set();
  /** row → colours, and the rows that changed. */
  const colours = new Map();
  const newColours = new Set();
  const map = { ground: /** @type {Uint8Array|null} */ (null), paint: /** @type {Uint8Array|null} */ (null), version: 0 };
  const frame = { light: null, seconds: 0, extra: /** @type {any} */ (null) };

  /** @type {Painter} */
  const painter = /** @type {any} */ ({
    gl: real.gl,
    load: (set) => real.load(set),
    drop: () => {},
    has: (set) => real.has(set),
    id(model, shot, face = 0) {
      // The shape is turned here, so the real painter need not make a picture of this side: its number for the front one,
      // with the side above it, says both.
      const front = real.id(model, shot);
      const id = front && front + face * SIDE;
      if (id && !names.has(id)) names.set(id, [model, shot ?? 'e', face]);
      return id;
    },
    facts: (model) => real.facts?.(model) ?? null,
    headOf: (model, shape) => real.headOf?.(model, shape) ?? null,
    still(block, items, count) {
      const own = blocks[block];
      own.data = new Float32Array(items.subarray(0, count * ITEM));
      own.count = count;
      own.version++;
    },
    put: (id, x, height, y, front, how, paint) => puts.add(id, x, height, y, front, how, paint),
    live: (x, y, how, paint, parts, count) => live.add(x, y, how, paint, parts, count),
    lines(name, triangles) {
      if (triangles?.length) lines.set(name, triangles);
      else lines.delete(name);
      newLines.add(name);
    },
    turn: () => {},
    colours(row, own) {
      colours.set(row, { ...colours.get(row), ...own });
      newColours.add(row);
    },
    map(ground, paint) {
      map.ground = new Uint8Array(ground);
      map.paint = paint ? new Uint8Array(paint) : null;
      map.version++;
    },
    frame(_camera, light, seconds, extra) {
      Object.assign(frame, { light, seconds, extra });
    },
    toScreen: (x, y, height) => real.toScreen(x, y, height),
    toTile: (sx, sy) => real.toTile(sx, sy),
    resize: () => {},
    setQuality: () => {},
    get stats() { return real.stats; },
    lose: () => {},
    dispose: () => {},
  });

  return {
    painter,
    names,
    blocks,
    puts,
    live,
    lines,
    newLines,
    colours,
    newColours,
    map,
    frame,
    /** Before the park view draws the next frame. */
    begin() {
      puts.clear();
      live.clear();
    },
  };
}

/** @typedef {ReturnType<typeof createRecorder>} Recorder */
