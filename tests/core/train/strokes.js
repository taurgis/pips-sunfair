/** @file For the rail tests: parks thrown together, the strokes of a program child, and every rule of a railway. */
import { createPark, standingWild } from '../../../src/core/park/index.js';
import { gridOf } from '../../../src/core/park/grid.js';
import { rideTiles, thingTiles } from '../../../src/core/park/stays.js';
import { railGround } from '../../../src/core/park/train.js';
import { RIDES } from '../../../src/shared/catalog/index.js';
import { N } from '../../../src/shared/iso.js';
import { DIR, LEAST_STOPS, MOST_STOPS } from '../../../src/core/train/constants.js';
import { design } from '../../../src/core/train/design.js';
import { LIE, PATH, SEA, crossable, markCrossings } from '../../../src/core/train/ground.js';
import { haltOf, tilesOf } from '../../../src/core/train/way.js';
import { chance, richState } from '../park/parks.js';

const KINDS = ['carousel', 'teacups', 'sunflower-wheel', 'turtle-mill', 'swan-pond', 'frog-tower', 'giraffe-slide', 'octopus-mill',
  'swing-boat', 'caterpillar-train'].filter((kind) => RIDES[kind]);

/** A park with about so many rides and a stall by most of them. */
export function parkWith(seed, rides) {
  const park = createPark(richState());
  const pick = chance(seed);
  for (let i = 0; i < rides * 3 && park.state.rides.length < rides; i++) {
    const [x, y] = [18 + pick(30), 24 + pick(36)];
    const made = park.ask({ do: 'ride', kind: KINDS[pick(KINDS.length)], x, y }, 0);
    if (made.ok && pick(3)) park.ask({ do: 'thing', kind: ['chips', 'drinks', 'icecream', 'bin'][pick(4)], x: x + 3, y: y + 8 }, 0);
  }
  return park;
}

const world = createPark().world;
/** Land that is not under clouds, as a child sees it in the first version of the game. */
const seen = (x, y) => {
  const tile = Math.floor(y) * N + Math.floor(x);
  return world.ground[tile] > 0 && world.area[tile] < 2;
};

/** An oval or a bow that a child drew round a part of the park, on what it can see, with a shaking hand. */
export function strokeOf(seed) {
  const pick = chance(seed + 7000);
  const [cx, cy] = [28 + pick(9), 40 + pick(9)];
  const [rx, ry] = [7 + pick(8), 8 + pick(10)];
  const start = pick(628) / 100;
  const round = pick(3) ? 6.0 : 3.4;
  return Array.from({ length: 70 }, (_, i) => {
    const a = start + (i / 69) * round;
    let r = 1 + 0.1 * Math.sin(a * 3 + seed) + (pick(100) - 50) / 1500;
    while (r > 0.1 && !seen(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r)) r -= 0.05;
    return /** @type {[number, number]} */ ([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  });
}

/** Runs a design to its end; `steps` counts the breaths. */
export function finish(it) {
  let steps = 0;
  for (;;) {
    const next = it.next();
    steps++;
    if (next.done) return { made: next.value, steps };
  }
}

export function designOn(park, line, pins) {
  const input = { ...railGround(park.state, park.world), line, pins };
  markCrossings(input.ground, input.barred);
  return { input, ...finish(design(input)) };
}

/** What `broken` needs for a train that lies in a park: the ground with its own rails taken up. */
export function railsOf(park, train) {
  const input = railGround(park.state, park.world, train.id);
  markCrossings(input.ground, input.barred);
  return input;
}

/** The first rule of the sheet that a railway breaks, or null. */
export function broken(input, made) {
  const ground = input.ground.slice();
  for (const tile of made.ways ?? []) ground[tile] = PATH;
  for (let i = 0; i < ground.length; i++) ground[i] &= ~12;
  markCrossings(ground, [...input.barred, ...made.stops.map((stop) => stop.gate)]);
  const { way, stops } = made;
  const closed = Boolean(made.closed);
  const n = way.length;
  const tiles = way.map((value) => Math.floor(value / 8));
  const dirs = way.map((value) => value % 8);
  if (stops.length < LEAST_STOPS || stops.length > MOST_STOPS) return `${stops.length} stops`;
  if (new Set(tiles).size !== n) return 'rails twice on a tile';
  const rails = new Set(tiles);
  const platforms = new Set();
  for (const stop of stops) {
    const { dir, rails: six, platform } = haltOf(made, stop);
    if (dir % 2) return 'a slanted stop';
    for (let k = 0; k < 7; k++) {
      const at = stop.at + k;
      if ((closed || at < n) && dirs[at % n] !== dir) return 'a stop that turns';
    }
    if (!six.every((tile) => ground[tile] & LIE)) return 'a stop not on grass';
    for (const tile of platform) {
      if (!(ground[tile] & LIE) || rails.has(tile) || platforms.has(tile)) return 'a platform not on free grass';
      platforms.add(tile);
    }
    const [a, b] = DIR[dir];
    const step = a + b * N;
    if (stop.gate !== platform[0] - step && stop.gate !== platform[3] + step) return 'a gate away from its platform';
    if (!(ground[stop.gate] & PATH) || rails.has(stop.gate)) return 'a gate that is no path, or on the rails';
  }
  const { corners } = tilesOf(made);
  if (corners.some((tile) => rails.has(tile) || platforms.has(tile) || !(ground[tile] & (LIE | SEA)))) return 'a bend that cuts something';
  for (let k = closed ? 0 : 1; k < n; k++) {
    const before = (k + n - 1) % n;
    const [a, b] = DIR[dirs[k]];
    if (tiles[before] + a + b * N !== tiles[k]) return 'a gap in the rails';
    const turn = (dirs[k] - dirs[before] + 8) % 8;
    if (turn > 1 && turn < 7) return 'a sharp corner';
  }
  for (let k = 0; k < n; k++) {
    if (ground[tiles[k]] & (LIE | SEA)) continue;
    const next = k + 1 < n ? dirs[k + 1] : closed ? dirs[0] : dirs[k];
    if (next !== dirs[k] || !crossable(ground, tiles[k], dirs[k])) return `a crossing that turns or is not allowed at ${tiles[k]}`;
  }
  return tiles.some((tile) => input.barred.includes(tile)) ? 'rails over a gate' : null;
}

/** What stands, grows or runs where the rails of a park and their platforms are, or null. */
export function inTheWay(park) {
  const live = (park.state.trains ?? []).filter((train) => train.until === undefined);
  const covered = new Set(live.flatMap((train) => Object.values(tilesOf(train)).flat()));
  for (const ride of park.state.rides.filter((stay) => stay.until === undefined)) {
    const { lot, gate, out } = rideTiles(ride.kind, ride.x, ride.y);
    for (const tile of [...lot, gate, out]) if (covered.has(tile)) return `a ride on the rails at ${tile}`;
  }
  for (const thing of park.state.things.filter((stay) => stay.until === undefined)) {
    for (const tile of thingTiles(thing.kind, thing.tile)) if (covered.has(tile)) return `a thing on the rails at ${tile}`;
  }
  // What grows where a train comes later in the day makes way at that tick.
  for (const grows of standingWild(park.world, park.state)) if (covered.has(grows.tile) && grows.until === undefined) return `something grows at ${grows.tile}`;
  const grid = gridOf(park.state, park.world);
  for (let tile = 0; tile < N * N; tile++) {
    if (!grid.rail[tile] || !grid.path[tile]) continue;
    const step = grid.rail[tile] === 1 ? 1 : N;
    let n = 1;
    for (const way of [-step, step]) for (let k = 1; grid.rail[tile + way * k] === grid.rail[tile] && grid.path[tile + way * k]; k++) n++;
    if (n > 3) return `a path along the rails at ${tile}`;
  }
  return null;
}
