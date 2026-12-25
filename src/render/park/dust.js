/**
 * @file A cloud of dust where something was put down, moved or taken away, so that it never just flashes into being;
 * and the dots of a line that a finger draws.
 */
import { lotOf } from '../../core/park/stays.js';
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { HEIGHT_PX } from '../../shared/iso.js';
import { screenRight } from '../sky/specks.js';

/** Numbers of one speck in `painter.frame`'s sparks. */
const SPECK = 8;
const MOST = 4000;
/** The line of a finger: specks so close that they are one line, a white middle in a dark edge. In tiles and pixels. */
const CLOSE = 0.11;
const EDGE = 9;
const CORE = 5;
const INK = [0.16, 0.17, 0.27];
/** A speck hangs right and down from its place: the middle is moved so much to lie in the middle of its edge. */
const IN = (EDGE - CORE) / 2;
/** Seconds that a cloud of dust lasts. */
const LASTS = 0.9;
const SAND = [0.93, 0.84, 0.62];
const GOLD = [1, 0.8, 0.24];
/** Sparks on a line that is being worked at: so many specks of each gap, running so many specks a second. */
const GAP = 36;
const SPARK = 5;
const RUN = 50;

/** Where each ride and thing stands now: id → x, y, width, depth. */
function lotsOf(park) {
  const lots = new Map();
  for (const ride of park.state.rides) if (RIDES[ride.kind]) lots.set(ride.id, { ...lotOf(ride), until: ride.until });
  for (const thing of park.state.things) if (THINGS[thing.kind]) lots.set(thing.id, { ...lotOf(thing), until: thing.until });
  return lots;
}

const same = (a, b) => a.x === b.x && a.y === b.y && a.face === b.face && a.until === b.until;

export function createDust() {
  let lots = new Map();
  let puffs = [];
  let line = null;
  let busy = false;
  const data = new Float32Array(MOST * SPECK);
  let count = 0;
  let right = screenRight();

  function speck(x, height, y, size, colour, much) {
    if (count >= MOST) return;
    const i = count++ * SPECK;
    data[i] = x;
    data[i + 1] = height;
    data[i + 2] = y;
    data[i + 3] = size;
    data[i + 4] = colour[0];
    data[i + 5] = colour[1];
    data[i + 6] = colour[2];
    data[i + 7] = much;
  }

  const WHITE = [1, 1, 1];

  /**
   * How far apart the specks of the line are: so close that they join, and for a line too long for the room that is
   * left, so far apart that its end is still there. Each place takes two specks.
   */
  function spacing() {
    let long = 0;
    for (let i = 1; i < line.length; i++) long += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    return Math.max(CLOSE, long / Math.max(1, Math.floor((MOST - count) / 2) - line.length));
  }

  /** Calls `put` at places `apart` tiles from each other along the line. */
  function walk(apart, put) {
    for (let i = 0; i < line.length; i++) {
      const [x, y] = line[i];
      const [u, v] = line[i + 1] ?? line[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / apart));
      for (let k = 0; k < steps; k++) put(x + ((u - x) * k) / steps, y + ((v - y) * k) / steps);
    }
  }

  /** A line that is being worked at: golden, with sparks that run along it; calm, its gold breathes and nothing runs. */
  function glowing(apart, seconds, calm) {
    const breath = 0.5 + 0.5 * Math.sin(seconds * 4);
    const gold = calm ? [1, 0.78 + 0.18 * breath, 0.2 + 0.5 * breath] : GOLD;
    const first = calm ? 0 : Math.floor(seconds * RUN);
    let n = 0;
    walk(apart, (x, y) => {
      const spark = !calm && (((n++ - first) % GAP) + GAP) % GAP < SPARK;
      speck(x + (IN * right[0]) / 64, 0.1 - IN / HEIGHT_PX, y + (IN * right[1]) / 64, spark ? CORE * 1.7 : CORE, spark ? WHITE : gold, 1);
    });
  }

  return {
    /** A new park: nothing was put down. */
    reset(park) {
      lots = lotsOf(park);
      puffs = [];
      line = null;
    },
    /** Something was put down, moved or taken away. @param {number} seconds the clock of the screen */
    changed(park, seconds) {
      const next = lotsOf(park);
      for (const [id, lot] of next) {
        const old = lots.get(id);
        if (!old || !same(old, lot)) puffs.push({ ...lot, born: seconds });
        if (old && !same(old, lot) && (old.x !== lot.x || old.y !== lot.y)) puffs.push({ ...old, born: seconds });
      }
      for (const [id, lot] of lots) if (!next.has(id)) puffs.push({ ...lot, born: seconds });
      lots = next;
    },
    /** How the view lies now. @param {Parameters<typeof screenRight>[0]} painter */
    facing(painter) {
      right = screenRight(painter);
    },
    /** @param {[number, number][]|null} points @param {boolean} [working] the finger let go: it glows until done */
    line(points, working = false) {
      line = points;
      busy = working;
    },
    /**
     * The specks of this moment behind those of the land, for `painter.frame`.
     * @param {number} seconds @param {boolean} calm @param {Float32Array} [others]
     */
    specks(seconds, calm, others) {
      count = 0;
      if (others?.length) {
        const room = Math.min(others.length, MOST * SPECK);
        for (let i = 0; i < room; i++) data[i] = others[i];
        count = room / SPECK;
      }
      for (let p = puffs.length - 1; p >= 0; p--) {
        const puff = puffs[p];
        const age = (seconds - puff.born) / LASTS;
        if (age >= 1 || age < 0) {
          puffs.splice(p, 1);
          continue;
        }
        // In calm motion nothing flies up: a few specks lie there and fade.
        const rise = calm ? 0.15 : 0.1 + age * 0.55;
        const many = Math.min(60, 10 * (puff.w + puff.h));
        for (let i = 0; i < many; i++) {
          const along = (i / many) * 2 * (puff.w + puff.h);
          const out = calm ? 0 : age * 0.35;
          const onX = along < puff.w * 2;
          const x = onX ? puff.x + (along % puff.w) : puff.x + (along < puff.w * 2 + puff.h ? -out : puff.w + out);
          const y = onX ? puff.y + (along < puff.w ? -out : puff.h + out) : puff.y + ((along - puff.w * 2) % puff.h);
          speck(x, rise * (0.5 + ((i * 7) % 10) / 10), y, 4.5 - age * 2.5, SAND, 1 - age);
        }
      }
      if (line) {
        const apart = spacing();
        // All edges first, so that no edge lies over the white middle of the speck before.
        walk(apart, (x, y) => speck(x, 0.1, y, EDGE, INK, 1));
        if (busy) glowing(apart, seconds, calm);
        else walk(apart, (x, y) => speck(x + (IN * right[0]) / 64, 0.1 - IN / HEIGHT_PX, y + (IN * right[1]) / 64, CORE, WHITE, 1));
      }
      return data.subarray(0, count * SPECK);
    },
  };
}
