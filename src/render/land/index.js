/**
 * @file The island itself on the screen: the map of the ground (paths that grow, water that runs in, yards, puddles, the
 * colours), the bridges, what grows, the wonders, the lamps beside the paths and in the water, the sleeping giants and the
 * clouds over the areas that are closed, with the moment they blow away. The park view (render/park/) calls it and gives
 * its standing items to `painter.still`.
 */
import { AREAS, VERSION_AREAS } from '../../shared/catalog/index.js';
import { standingWild } from '../../core/park/wild.js';
import { TILES } from '../../shared/iso.js';
import { createBlow } from './blow.js';
import { createBridges } from './bridges.js';
import { SHAPES, SIZES, clearView, cloudsOf, makeRoom } from './clouds.js';
import { changesOf, fillGround, goalsAt, pathsAt, sailedAt, waterAt, wearOf, yardsAt } from './ground.js';
import { setWater } from '../sky/spray.js';
import { CLOUD, MIST, duskOf, sendCloud, sendMist } from './mist.js';
import { lampGlow, lampPaint, lampStep, lightAt } from '../sky/index.js';
import { lampsInWater } from './mirrors.js';
import { createRipples, waterUnder } from './ripples.js';
import { BLOCKS, blocksOf, createBlocks, giantPlace, growsAt, howOf, inLot, lampsAlong, paintOf, pictureOf } from './scenery.js';

/** Seconds between one tile of a new path and the next, and of water that runs in, which takes a second at most. */
const GROW = 0.07;
const POUR = 0.04;
const POURING = 1;
const ALL = (1 << BLOCKS) - 1;

/** @param {import('../../contracts.js').Painter} painter */
export function createLand(painter) {
  /** @type {any} */
  let park = null;
  let world = null;
  let clouds = [];
  let wild = [];
  let ticks = new Int32Array(0);
  /** How many changes of the ground lie before the tick that is drawn, or -1 to build it again. */
  let step = -1;
  let changed = false;
  /** True while `wild` and `ticks` are of before the last change. */
  let stale = false;
  let now = 0;
  let calm = false;
  let lastTick = 0;
  /** `lampStep` of the lamps as they were placed. */
  let lit = 0;
  let ready = false;
  /** The side that the clouds were hung for. */
  let side = 0;
  const blocks = createBlocks();
  const ground = new Uint8Array(TILES);
  const rows = new Uint8Array(TILES);
  const paths = new Uint8Array(TILES);
  const yards = new Uint8Array(TILES);
  const water = new Uint8Array(TILES);
  const sailed = new Uint8Array(TILES);
  const bridges = createBridges(painter);
  const ripples = createRipples();
  const bare = (tile) => bridges.ramps[tile] === 1;
  let mirrors = /** @type {Float32Array} */ (new Float32Array(0));
  let wear = new Uint8Array(TILES);
  /** tile → the second at which a new path or new water reaches it. */
  const growing = new Map();
  /** @type {{ blow: ReturnType<typeof createBlow>, from: number }[]} */
  let blows = [];
  let lamps = [];
  let glows = new Float32Array(0);
  const sparks = new Float32Array(8 * 2000);
  let sparkCount = 0;
  let asleep = [];
  /** Where something is being held over the park: what grows there is left out. */
  let lot = null;
  /** The step of dusk that the colours of the clouds were sent for, and the tick that was looked at for it. */
  let dusk = -1;
  let dusked = -1;
  /** The blocks whose list has to be made again for it. */
  let moved = 0;
  /** True when the ground is new and what stands on it follows in the next frame. */
  let pending = false;
  /** 1 for an open area, looked up once: it is asked for every tile. */
  const opened = new Uint8Array(AREAS.length);
  const had = new Uint8Array(TILES);
  const poured = new Uint8Array(TILES);

  function look() {
    const names = park.state.open;
    for (let i = 0; i < AREAS.length; i++) opened[i] = names.includes(AREAS[i].name) ? 1 : 0;
  }
  const areaOpen = (i) => opened[i] === 1;
  const blowing = (i) => (blows.length ? blows.find((entry) => entry.blow.area === i)?.blow : undefined);
  /** Is a tile without cloud, for what grows and stands there? */
  const open = (tile) => areaOpen(world.area[tile]) && (blowing(world.area[tile])?.shows(tile) ?? true);

  function sendMap() {
    for (let tile = 0; tile < TILES; tile++) {
      const area = world.area[tile];
      rows[tile] = world.ground[tile] ? blowing(area)?.row(tile) ?? (areaOpen(area) ? 0 : MIST) : 0;
    }
    ground.set(world.ground);
    fillGround(ground, { world, paths, yards, wear, water, bare, hidden: growing.size ? (tile) => growing.has(tile) : undefined });
    painter.map(ground, rows);
  }

  /** What grows and when the ground changes, of the park as it is now. */
  function read() {
    wild = standingWild(world, park.state);
    ticks = changesOf(park.state);
    stale = false;
  }

  /** The new tiles in waves, from those beside `from`, or else from the first one. @returns {number[][]} */
  function waves(fresh, from) {
    const waiting = new Set(fresh);
    let edge = fresh.filter((tile) => [-64, -1, 1, 64].some((way) => from[tile + way]));
    const all = [];
    while (edge.length || waiting.size) {
      if (!edge.length) edge = [waiting.values().next().value];
      for (const tile of edge) waiting.delete(tile);
      all.push(edge);
      edge = edge.flatMap((tile) => [-64, -1, 1, 64].map((way) => tile + way)).filter((tile) => waiting.delete(tile));
    }
    return all;
  }

  /** New paths and new water come one tile after the other, from where there already was some. */
  function grow() {
    if (calm) return;
    const come = (list, step) => list.forEach((wave, depth) => wave.forEach((tile) => growing.set(tile, now + (depth + 1) * step)));
    const [fresh, wet] = [[], []];
    for (let tile = 0; tile < TILES; tile++) {
      // A path that is new over water is a bridge: the water under it stays.
      if ((paths[tile] || yards[tile]) && !had[tile] && !water[tile]) fresh.push(tile);
      if (water[tile] && !poured[tile]) wet.push(tile);
    }
    if (fresh.length <= 120) come(waves(fresh, had), GROW);
    const list = waves(wet, poured);
    come(list, Math.min(POUR, POURING / list.length));
  }

  /**
   * The ground anew, and what stands on it. After a change in a running park, that follows one frame later, so that no
   * frame does both.
   * @returns {number} the blocks that changed
   */
  function rebuild(t) {
    const later = changed;
    changed = false;
    if (later) {
      for (let tile = 0; tile < TILES; tile++) had[tile] = paths[tile] || yards[tile] ? 1 : 0;
      poured.set(water);
    }
    look();
    const state = park.state;
    pathsAt(world, state, t, paths);
    yardsAt(state, t, yards);
    waterAt(state, t, water);
    bridges.lay(paths, water, sailedAt(state, t, sailed));
    setWater(water, paths, sailed);
    wear = wearOf(paths, world.gates, goalsAt(state, t));
    growing.clear();
    if (later) grow();
    sendMap();
    pending = later;
    if (later) return 0;
    standing(t);
    return ALL;
  }

  /**
   * The clouds as they hang now: none covers open land, and from the front the giants keep their heads free. `but`: an area
   * that is not counted as open, for the clouds that are about to blow away from it.
   */
  function hung(but = -1) {
    const free = (x, y) => {
      const tile = y * 64 + x;
      return world.ground[tile] > 0 && world.area[tile] !== but && open(tile);
    };
    const clear = clearView(clouds, free, side);
    return side ? clear : makeRoom(clear, asleep);
  }

  function standing(t) {
    const state = park.state;
    blocks.clear();
    const glow = [];
    for (const grows of wild) {
      if (blowing(world.area[grows.tile]) || !growsAt(grows, t, open) || inLot(lot, grows.x, grows.y)) continue;
      blocks.add(pictureOf(painter, grows), grows.x, 0, grows.y, 0, howOf(grows, calm), paintOf(grows.tile, open));
    }
    for (const wonder of world.wonders) {
      // The mountain has no baked shadow, and may not throw its own picture over as a small thing does.
      blocks.add(painter.id(wonder.kind), wonder.x, 0, wonder.y, 0, wonder.kind === 'mountain' ? 8 : 0);
      if (areaOpen(world.area[Math.floor(wonder.y) * 64 + Math.floor(wonder.x)])) {
        glow.push(wonder.x, 1, wonder.y, wonder.kind === 'lighthouse' ? 7 : 4, 0.8);
      }
    }
    for (const giant of asleep) {
      if (giant.kind === 'elephant' || areaOpen(giant.area)) continue;
      blocks.add(painter.id(`${giant.kind}-asleep`), giant.x, 0, giant.y);
    }
    lamps = lampsAlong(world, paths, yards, wild.filter((grows) => growsAt(grows, t, open)), state, open);
    for (const [x, y] of lamps) {
      if (inLot(lot, x, y)) continue;
      blocks.add(painter.id('lamp'), x, 0, y, 0, 0, lampPaint(x, y, t));
      const much = lampGlow(x, y, t);
      if (much > 0) glow.push(x + 0.18, 0.4, y + 0.18, 2.5, much);
    }
    for (const cloud of hung()) {
      if (areaOpen(cloud.area) || blowing(cloud.area)) continue;
      blocks.add(painter.id(SHAPES[cloud.shape], SIZES[cloud.size]), cloud.x, cloud.h, cloud.y, -0.8, 8, CLOUD);
    }
    glows = new Float32Array(glow);
    mirrors = lampsInWater(water, lamps, state, t);
  }

  /** Paths that are growing. @returns {boolean} true when the map changed */
  function reachGrowing() {
    let reached = false;
    for (const [tile, due] of growing) {
      if (due <= now) {
        growing.delete(tile);
        reached = true;
      }
    }
    return reached;
  }

  function blowOn() {
    sparkCount = 0;
    if (!blows.length) return false;
    let map = false;
    let done = false;
    for (const entry of blows) {
      const time = now - entry.from;
      if (entry.blow.step(time)) map = true;
      if (time >= entry.blow.seconds) done = true;
      entry.blow.put(time, painter);
      for (const grows of entry.blow.grows) {
        if (!growsAt(grows, lastTick, open)) continue;
        painter.put(pictureOf(painter, grows), grows.x, 0, grows.y, 0, howOf(grows, calm), paintOf(grows.tile, open));
      }
      sparkCount = entry.blow.specks(time, sparks, sparkCount);
    }
    if (map) sendMap();
    if (done) blows = blows.filter((entry) => now - entry.from < entry.blow.seconds);
    return done;
  }

  /** The park goes on without a sleeping giant whose pictures did not come. */
  const bringAsleep = ({ kind }) => painter.load(`${kind}-asleep`).catch((error) => console.warn(`No sleeping ${kind}`, error));

  const land = {
    /** Loads what the land needs and takes over a park. @param {any} next a `Park` */
    async setPark(next) {
      ready = false;
      park = next;
      world = park.world;
      look();
      asleep = world.giants.map((giant) => {
        const [x, y] = giantPlace(giant);
        return { kind: giant.kind, area: AREAS.findIndex((area) => area.name === giant.area), x, y };
      });
      // The sleeping elephant is drawn live, by render/giants/.
      const pictured = asleep.filter((giant) => giant.kind !== 'elephant'
        && (!areaOpen(giant.area) || VERSION_AREAS.includes(AREAS[giant.area].name)));
      await Promise.all([painter.load('common'), painter.load('land'), ...pictured.map(bringAsleep)]);
      sendMist(painter);
      dusk = -1;
      dusked = -1;
      clouds = cloudsOf(world);
      blows = [];
      pending = false;
      growing.clear();
      paths.fill(0);
      yards.fill(0);
      water.fill(0);
      ripples.clear();
      bridges.forget();
      ready = true;
      land.changed();
      read();
      changed = false;
    },
    /** Something was put down, moved or taken away, an area opened or a new day began. */
    changed() {
      if (!ready) return;
      stale = true;
      step = -1;
      changed = true;
    },
    /**
     * Before `painter.frame`: brings the ground to tick t, and puts what moves.
     * @param {number} t @param {number} seconds the clock of the screen @param {boolean} [still] calm motion
     * @returns {number} a bit for each block whose list in `standing` changed
     */
    frame(t, seconds, still = false) {
      if (!ready) return 0;
      now = seconds;
      const turned = calm !== still;
      calm = still;
      lastTick = t;
      if (t !== dusked) {
        dusked = t;
        const level = duskOf(lightAt(t));
        if (level !== dusk) sendCloud(painter, (dusk = level));
      }
      let dirty = 0;
      if ((painter.side ?? 0) !== side) {
        side = painter.side ?? 0;
        standing(t);
        dirty = ALL;
      }
      if (pending) {
        pending = false;
        standing(t);
        dirty = ALL;
      }
      // After a change, one frame reads the park, the next draws the ground and the one after places what stands on it.
      if (stale) read();
      else {
        let low = 0;
        while (low < ticks.length && ticks[low] <= t) low++;
        if (low !== step) {
          step = low;
          dirty |= rebuild(t);
        } else if (growing.size && reachGrowing()) sendMap();
      }
      const blown = blowOn();
      // The lamps come on one after the other at dusk.
      if (lampStep(t) !== lit) {
        lit = lampStep(t);
        for (const [x, y] of lamps) moved |= blocksOf({ x: Math.floor(x), y: Math.floor(y), w: 1, h: 1 });
      }
      if (blown || turned || moved) {
        standing(t);
        dirty |= blown || turned ? ALL : moved;
        moved = 0;
      }
      return dirty;
    },
    /**
     * What grows makes way while something is held over it: `next` is its lot in tiles, or null.
     * @param {{ x: number, y: number, w: number, h: number } | null} next
     */
    aside(next) {
      if (next?.x === lot?.x && next?.y === lot?.y && next?.w === lot?.w && next?.h === lot?.h) return;
      moved |= blocksOf(lot) | blocksOf(next);
      lot = next ? { ...next } : null;
    },
    /** The seven numbers of `painter.still` for one block. @param {number} block */
    standing: (block) => blocks.take(block),
    /** How high somebody at (x, y) stands on a bridge. */
    lift: (x, y) => bridges.lift(x, y),
    /** Where the posts of the path lamps stand, for who walks past with an umbrella. */
    lamps: () => lamps,
    /** The specks of this frame, the soft light beside the paths and the lamps beside water, for `painter.frame`. */
    extra: () => ({ sparks: sparks.subarray(0, sparkCount), glows, mirrors, taps: ripples.at(now, calm), calm }),
    /** A finger tapped at (x, y): on water, rings spread from it. @returns {boolean} whether there was water */
    splash(x, y) {
      const wet = ready && waterUnder(world.ground, water, paths, x, y);
      if (wet) ripples.add(x, y, now);
      return wet;
    },
    /** The clouds of an area blow away. @param {string} name */
    blow(name) {
      const area = AREAS.findIndex((other) => other.name === name);
      if (!ready || area < 0 || blowing(area)) return;
      if (stale) read();
      look();
      const giant = asleep.find((other) => other.area === area);
      const blow = createBlow({
        world, area, calm, middle: giant ? [giant.x, giant.y] : AREAS[area].middle,
        clouds: hung(area).filter((cloud) => cloud.area === area),
        grows: wild.filter((grows) => world.area[grows.tile] === area),
      });
      blows.push({ blow, from: now });
      standing(lastTick);
      step = -1;
    },
    /** Is this spot still under a cloud? @param {number} x @param {number} y */
    clouded(x, y) {
      if (!ready || x < 0 || y < 0 || x >= 64 || y >= 64) return false;
      return !open(Math.floor(y) * 64 + Math.floor(x));
    },
    dispose() {
      ready = false;
      blows = [];
    },
  };
  return land;
}
