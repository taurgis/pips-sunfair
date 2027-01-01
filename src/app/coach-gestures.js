/** @file Where Pip's hand goes: a free spot for a ride, a line on the grass, the sun's arc, somebody who walks. */
import { lies } from '../core/park/here.js';
import { worldOf } from '../core/world/index.js';
import { tilesAlong } from '../input/line.js';
import { clampTick } from '../shared/clock.js';
import { N, tileOf } from '../shared/iso.js';
import { pointOn } from '../ui/play/arc.js';

/** @typedef {import('./game.js').Desk} Desk */

/** Round the middle of the view, in tiles: where a first ride is looked for. */
const RINGS = [0, 3, 6, 9].flatMap((far) => (far ? [[-far, 0], [0, far], [far, 0], [0, -far], [-far, far], [far, -far]] : [[0, 0]]));

/** The half widths of a round for the train and for a coaster, in tiles, and how many are tried of each. */
const ROUNDS = { train: [[4, 3.5], [6, 5], [5, 4]], track: [[3, 3], [4, 3.5], [3, 2.5]] };
const TRIES = { train: 8, track: 5 };
/** Rails so near to the round are what the child sees come under the finger. */
const CLOSE = 3.5;
/** So long the search for it works on one frame, in milliseconds. */
const SLICE = 4;
/** A round of water for the hand: half as wide and deep, in tiles, and the points on its way. */
const POND = [2.5, 2];
const AROUND = 17;

/** @param {Desk} desk */
export function createGestures(desk) {
  /**
   * The rounds that were last looked for, for which park and view, and the search while it runs.
   * @typedef {{ key: string, tiles: [number, number][], search: Generator<void, [number, number][]>|null }} Looked
   * @type {{ train: Looked, track: Looked }}
   */
  const looked = { train: { key: '', tiles: [], search: null }, track: { key: '', tiles: [], search: null } };

  const seen = ([x, y]) => x > 30 && x < window.innerWidth - 30 && y > 80 && y < window.innerHeight * 0.72;

  /** No cloud lies there. @param {[number, number]} tile */
  const open = ([x, y]) => {
    const world = worldOf(desk.park.state.island);
    return desk.park.state.open.includes(world.areas[world.area[tileOf(x, y)]]?.name);
  };

  /** How far the rails of an answer lie from the round that was drawn, in tiles. */
  const astray = (way, tiles) => Math.max(...way.map((step) => {
    // A step of rails is its tile, then three bits of the way it drives.
    const [u, v] = [((step >> 3) % N) + 0.5, Math.floor((step >> 3) / N) + 0.5];
    return Math.min(...tiles.map(([x, y]) => Math.hypot(x - u, y - v)));
  }));

  /** How far what the park would make of a round is from it, in tiles; a coaster comes where it was drawn or not at all. */
  const farOf = {
    train: (answer, tiles) => (answer.ok && answer.train ? astray(answer.train.way, tiles) : Infinity),
    track: (answer, tiles) => (answer.ok && answer.coaster && lies(tiles, answer.coaster) ? 0 : Infinity),
  };

  /**
   * Rounds near the middle of the view, all of it in sight.
   * @param {'train'|'track'} what
   * @yields {[number, number][]}
   */
  function* roundsNear(what) {
    const { x, y } = desk.camera.value;
    // For a coaster the round of the screen is the first one looked at.
    if (what === 'track') yield onScreen().map(([sx, sy]) => desk.painter.toTile(sx, sy));
    for (const [rx, ry] of ROUNDS[what]) {
      for (const [dx, dy] of RINGS) {
        const tiles = Array.from({ length: 25 }, (_, i) => {
          const turn = (i / 24) * Math.PI * 2;
          return /** @type {[number, number]} */ ([x + dx + Math.sin(turn) * rx, y + dy - Math.cos(turn) * ry]);
        });
        if (tiles.every((tile) => open(tile) && seen(desk.painter.toScreen(...tile)))) yield tiles;
      }
    }
  }

  /**
   * A round in tiles that would give a railway or a coaster; empty when none. What takes long is done in small steps: every
   * `yield` gives the frame back.
   * @param {'train'|'track'} what @returns {Generator<void, [number, number][]>}
   * @yields {void}
   */
  function* lookForRound(what) {
    let asked = 0;
    let best = { far: Infinity, tiles: /** @type {[number, number][]} */ ([]) };
    for (const tiles of roundsNear(what)) {
      const work = desk.park.trying({ do: what, line: tiles });
      let got = work.next();
      while (!got.done) {
        yield;
        got = work.next();
      }
      const far = farOf[what](got.value, tiles);
      if (far <= CLOSE) return tiles;
      if (far < best.far) best = { far, tiles };
      // What works out rails takes its time: a few tries, then the best of them.
      if (++asked >= TRIES[what]) break;
    }
    return best.tiles;
  }

  /** A hand that draws a round that would really be laid, as it draws on the screen when none is found. @param {'train'|'track'} what */
  function laid(what) {
    const way = () => {
      // Without a park to ask, the hand just draws.
      if (!desk.park?.trying) return onScreen();
      const { x, y } = desk.camera.value;
      const { day, rides, things } = desk.park.state;
      const key = `${desk.island?.n} ${day} ${rides.length} ${things?.length} ${Math.round(x / 6)} ${Math.round(y / 6)}`;
      if (looked[what].key !== key) looked[what] = { key, tiles: [], search: lookForRound(what) };
      const now = looked[what];
      if (now.search) {
        const until = performance.now() + SLICE;
        let got = now.search.next();
        while (!got.done && performance.now() < until) got = now.search.next();
        if (!got.done) return [];
        now.tiles = got.value;
        now.search = null;
      }
      return now.tiles.length ? now.tiles.map((tile) => desk.painter.toScreen(...tile)) : onScreen();
    };
    return { way };
  }

  /** A spot on the screen for something of this kind, on grass where it fits, or null. @param {string} kind */
  function freeSpot(kind, what = 'ride') {
    const { x, y } = desk.camera.value;
    for (const [dx, dy] of RINGS) {
      const answer = desk.park.can(/** @type {any} */ ({ do: what, kind, x: x + dx, y: y + dy }));
      if (answer.ok && answer.lot) {
        const [u, v] = [answer.lot.x + answer.lot.w / 2, answer.lot.y + answer.lot.h / 2];
        return () => desk.painter.toScreen(u, v);
      }
    }
    return null;
  }

  /** A round line in the middle of the screen. @returns {[number, number][]} */
  function onScreen() {
    const [width, height] = [window.innerWidth, window.innerHeight];
    const [rx, ry] = [Math.min(width, height) * 0.24, Math.min(width, height) * 0.15];
    return Array.from({ length: 17 }, (_, i) => {
      const turn = (i / 16) * Math.PI * 2;
      return /** @type {[number, number]} */ ([width / 2 + Math.sin(turn) * rx, height * 0.46 - Math.cos(turn) * ry]);
    });
  }

  /** How a track is drawn. */
  const track = () => laid('track');

  /** The round that was last found for water, for which park and view. */
  let pool = { key: '', tiles: /** @type {[number, number][]} */ ([]) };

  /** Where a round near the middle of the view holds the most water: all of it in sight. */
  function lookForPond() {
    const { x, y } = desk.camera.value;
    let best = { much: 0, tiles: /** @type {[number, number][]} */ ([]) };
    for (const [dx, dy] of RINGS) {
      const tiles = Array.from({ length: AROUND }, (_, i) => {
        const turn = (i / (AROUND - 1)) * Math.PI * 2;
        return /** @type {[number, number]} */ ([x + dx + Math.sin(turn) * POND[0], y + dy - Math.cos(turn) * POND[1]]);
      });
      if (!tiles.every((tile) => open(tile) && seen(desk.painter.toScreen(...tile)))) continue;
      const answer = /** @type {any} */ (desk.park.can({ do: 'water', tiles: tilesAlong(tiles) }));
      const much = answer.ok ? answer.wet?.length ?? 0 : 0;
      if (much > best.much) best = { much, tiles };
    }
    return best.tiles;
  }

  /** The same round with a small curl at the top: how a looping is drawn. */
  function curl() {
    const round = track().way;
    const way = () => {
      // from the bottom of the round, over its top, with the curl there, and down again
      const points = round().slice(0, -1);
      if (!points.length) return [];
      const half = points.length / 2;
      const top = points[0];
      const far = Math.min(window.innerWidth, window.innerHeight) * 0.06;
      const small = Array.from({ length: 12 }, (_, i) => {
        const turn = ((i + 1) / 12) * Math.PI * 2;
        return /** @type {[number, number]} */ ([top[0] + Math.sin(turn) * far, top[1] - far + Math.cos(turn) * far]);
      });
      return [...points.slice(half), top, ...small, ...points.slice(1, half + 1)];
    };
    return { way };
  }

  return {
    curl,
    freeSpot,
    /** A round of water on a free piece of grass; drawn as for a track when no place is found. */
    pond() {
      const way = () => {
        const { x, y } = desk.camera.value;
        const key = `${desk.island?.n} ${desk.park.state.day} ${Math.round(x / 4)} ${Math.round(y / 4)}`;
        if (pool.key !== key) pool = { key, tiles: lookForPond() };
        return pool.tiles.length ? pool.tiles.map((tile) => desk.painter.toScreen(...tile)) : onScreen();
      };
      return { way };
    },
    /** A round for the little train, where it would really run. */
    round: () => laid('train'),
    /** The middle of a lot, on the screen. @param {{ x: number, y: number, w: number, h: number }} lot */
    lot: (lot) => () => desk.painter.toScreen(lot.x + lot.w / 2, lot.y + lot.h / 2),
    track,
    /**
     * The sun, taken where it stands, dragged and brought back. @param {() => (HTMLElement|null)} root
     * @param {(from: number) => number} [end] the tick the hand goes to from there; without it back over what has happened
     */
    sun(root, end = (from) => from - 600) {
      const way = () => {
        const arc = /** @type {HTMLElement|null} */ (root()?.querySelector?.('[data-key="sun"]') ?? null);
        const box = arc?.getBoundingClientRect?.();
        if (!box?.width) return [];
        const from = desk.t;
        const to = clampTick(end(from));
        const ticks = Array.from({ length: 9 }, (_, i) => from + ((to - from) * i) / 8);
        return /** @type {[number, number][]} */ ([...ticks, ...ticks.slice(0, -1).reverse()].map((t) => {
          const [x, y] = pointOn(t, box.width, box.height);
          return [box.left + x, box.top + y];
        }));
      };
      return { way };
    },
    /** Somebody who walks near the middle of the screen: the hand stays with them while they can be seen. */
    visitor() {
      let who = -1;
      const spot = /** @type {any} */ ({});
      // Not somebody who sits on a ride: a tap there takes the ride.
      const riding = (n) => desk.plan?.visitor(n).legs.some((leg) => leg.kind === 'ride' && leg.from <= desk.t && leg.to > desk.t);
      /** @returns {[number, number]|null} */
      const where = (n) => (desk.plan?.where(n, desk.t, spot) && !riding(n) ? desk.painter.toScreen(spot.x, spot.y, 0.4) : null);
      /** How far from the middle, or Infinity when that is too far to point at. */
      const far = (at) => {
        const [width, height] = [window.innerWidth, window.innerHeight];
        const off = at ? Math.hypot(at[0] - width / 2, at[1] - height / 2) : Infinity;
        return off < Math.min(width, height) * 0.4 ? off : Infinity;
      };
      return {
        at() {
          let at = who < 0 ? null : where(who);
          if (far(at) < Infinity) return at;
          let least = Infinity;
          at = null;
          for (let n = 0; n < (desk.plan?.count ?? 0); n++) {
            const other = where(n);
            if (far(other) < least) [who, at, least] = [n, other, far(other)];
          }
          return at;
        },
      };
    },
  };
}
