/**
 * @file Ducklings that cross a path in a row, one of the small secrets (docs/lasting.md section 1). A duck and
 * four young live on the grass beside a pond that has a bench near it, and go over the path to peck and back.
 * They walk in the day like everybody: the quarters of the path tile are theirs for the whole crossing, and who
 * wants to pass stands and waits, so nobody ever walks through them.
 *
 * All of it is one closed loop: along the line from their home over the path to the grass beyond and round, on a
 * second line back. Everybody goes the same way round, so they never meet head on.
 */
import { N, inIsland, tileOf, xyOf } from '../../shared/iso.js';
import { RIDES, THINGS, WILD } from '../../shared/catalog/index.js';
import { PIP_HOME } from '../world/index.js';
import { readTrack } from '../coaster/index.js';
import { tilesOf } from '../train/way.js';
import { CHANGES, DECIDES, LAST, T } from './constants.js';
import { createLanes } from './lanes.js';
import { begin, key, newBody } from './trail.js';

/** They come from this day of the park on: not on the first days, when everything else is new. */
export const DUCK_DAY = 4;
/**
 * In a young park the wild animals are shy: each secret comes every third day, each on a turn of its own, so that two
 * new ones seldom show up on one day. From GROWN on they come every day.
 */
export const GROWN = 20;
export const comesOn = (turn, day) => day >= GROWN || day % 3 === turn;
export const DUCK_TURN = 2;
/** So far from the pond a bench may stand, and a path to cross. */
const NEAR_BENCH = 5;
const NEAR_PATH = 4;
/** The duck and her young, this far apart along the loop, in tiles. */
export const FAMILY = 5;
export const APART = 0.36;
/** Half the width between the two lines of the loop, and tiles they waddle in a tick. */
const BEND = 0.22;
export const PACE = 0.14;
/** When they set off, and how long they peck on the other side. */
export const TRIPS = [240, 480, 720, 960];
export const PECK = 24;
/** A path that stays busy this long is tried again at the next trip. */
const PATIENCE = 40;
/** Their numbers among those who decide: after everybody and Pip. */
const NUMBER = 200000;
/**
 * How far the loop reaches behind the middle of home and past the middle of the far tile. With the bend they stay 0.18
 * inside those tiles: a line may wait 0.15 inside the lot next door (measured, `npm run clip`).
 */
const BACK = 0.1;
/**
 * How far along from the middle of home the head of the row rests. The tail comes to rest as far along, on the other
 * line, so that the whole family stays well off the path.
 */
const REST = 0.3;

/** Half a circle in six steps, without a sine. */
const ROUND = [[0.866, 0.5], [0.5, 0.866], [0, 1], [-0.5, 0.866], [-0.866, 0.5], [-1, 0]];
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/**
 * The loop of a route as points, with how far along each lies. `home`: the home tile; `dir` the way to the path, one
 * of the four. It starts a little behind the middle of home and goes out on the line to its left.
 */
export function loopOf(home, dir) {
  const [hx, hy] = xyOf(home);
  const [dx, dy] = dir;
  const [px, py] = [-dy * BEND, dx * BEND];
  const at = (along, side) => [hx + 0.5 + dx * along + px * side, hy + 0.5 + dy * along + py * side];
  const points = [at(-BACK, 1), at(2 + BACK, 1)];
  for (const [c, s] of ROUND) points.push([hx + 0.5 + dx * (2 + BACK + BEND * s) + px * c, hy + 0.5 + dy * (2 + BACK + BEND * s) + py * c]);
  points.push(at(-BACK, -1));
  for (const [c, s] of ROUND) points.push([hx + 0.5 - dx * (BACK + BEND * s) - px * c, hy + 0.5 - dy * (BACK + BEND * s) - py * c]);
  const along = [0];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    along.push(along[i - 1] + Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])));
  }
  return { points, along, long: along[along.length - 1] };
}

/** The point `s` tiles along the loop, round and round. */
export function onLoop(loop, s) {
  const { points, along, long } = loop;
  let u = s % long;
  if (u < 0) u += long;
  let i = 1;
  while (i < along.length - 1 && along[i] < u) i++;
  const span = along[i] - along[i - 1];
  const k = span > 0 ? (u - along[i - 1]) / span : 0;
  const [a, b] = [points[i - 1], points[i]];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

/**
 * The tiles with something built on them at tick t: rides, things, rails.
 * @param {{ rides: any[], things: any[], trains?: any[] }} park what a `DayInput` or a `ParkState` holds
 */
function builtAt(park, t) {
  const taken = new Set();
  const there = (stay) => stay.opens <= t && !(stay.until <= t);
  for (const ride of park.rides) {
    const spec = RIDES[ride.kind];
    if (!spec || !there(ride)) continue;
    /* A ride that looks east or west lies with its width and height changed round. */
    const [wide, deep] = (ride.face ?? 0) % 2 ? [spec.h, spec.w] : [spec.w, spec.h];
    for (let v = 0; v < deep; v++) for (let u = 0; u < wide; u++) taken.add((ride.y + v) * N + ride.x + u);
    // Under the rails of a coaster there are posts.
    if (ride.track?.points) for (const tile of readTrack(ride.track).room.keys()) taken.add(tile);
  }
  for (const thing of park.things) {
    if (!THINGS[thing.kind] || !there(thing)) continue;
    taken.add(thing.tile);
    if (thing.front !== undefined) taken.add(thing.front);
  }
  for (const train of park.trains ?? []) {
    if (there(train)) for (const tile of Object.values(tilesOf(train)).flat()) taken.add(tile);
  }
  return taken;
}

/**
 * The tiles of what was taken away before tick t. Those who stood in its line walk out over them for a while yet, so
 * the ducklings leave them alone for the rest of the day.
 */
function leftAt(park, t) {
  const gone = (stays) => stays.filter((stay) => stay.until <= t).map((stay) => ({ ...stay, until: undefined }));
  return builtAt({ rides: gone(park.rides), things: gone(park.things), trains: gone(park.trains ?? []) }, t);
}

/**
 * The tiles that grass dwellers keep off at tick t: everything that stands or is built on, rails, what grows wild,
 * Pip's own tile and the grass beside the gates where the first visitors wait.
 * @param {import('../../contracts.js').World} world
 */
export function takenAt(world, park, t) {
  const taken = builtAt(park, t);
  taken.add(PIP_HOME);
  for (const tile of world.wild.keys()) taken.add(tile);
  for (const gate of world.gates) for (let v = 0; v < 8; v++) for (const side of [-1, 0, 1]) taken.add(gate - v * N + side);
  return taken;
}

/**
 * Whether nothing wild that still stands at tick t reaches over the loop. A wide tree grows over the tiles beside its
 * own, and leans away from paths and yards (core/park/wild.js): it is taken to stand anywhere it could ever lean to,
 * so that what is built later never puts a tree where they walked before.
 */
function clearOfWild(world, loop, gone) {
  /* Mostly nothing wild grows near: then the loop need not be walked along. */
  const xs = loop.points.map((point) => point[0]);
  const ys = loop.points.map((point) => point[1]);
  let near = false;
  for (let v = Math.floor(Math.min(...ys)) - 1; v <= Math.floor(Math.max(...ys)) + 1; v++) {
    for (let u = Math.floor(Math.min(...xs)) - 1; u <= Math.floor(Math.max(...xs)) + 1; u++) {
      if (inIsland(u, v) && !gone(v * N + u) && world.wild.has(v * N + u)) near = true;
    }
  }
  if (!near) return true;
  for (let s = 0; s < loop.long; s += 0.1) {
    const [x, y] = onLoop(loop, s);
    for (let v = Math.floor(y) - 1; v <= Math.floor(y) + 1; v++) {
      for (let u = Math.floor(x) - 1; u <= Math.floor(x) + 1; u++) {
        const tile = v * N + u;
        const wild = inIsland(u, v) && !gone(tile) && world.wild.get(tile);
        if (!wild) continue;
        const reach = WILD[wild.kind].wide + 0.12;
        const xs = [wild.x, Math.max(wild.x, u + reach), Math.min(wild.x, u + 1 - reach)];
        const ys = [wild.y, Math.max(wild.y, v + reach), Math.min(wild.y, v + 1 - reach)];
        if (xs.some((a) => ys.some((b) => (a - x) * (a - x) + (b - y) * (b - y) < reach * reach))) return false;
      }
    }
  }
  return true;
}

/**
 * Where a family would live at tick t, or null: the first pond with a bench near it and a path tile beside, with free
 * grass on both sides of that tile, the home beside the pond. Where there is no such path, three tiles of grass.
 * @param {{ world: import('../../contracts.js').World, park: { rides: any[], things: any[], trains?: any[] },
 *   open: string[], paved: (tile: number) => boolean }} given `paved`: is it a path at t
 */
export function findRoute({ world, park, open, paved }, t) {
  const there = (stay) => stay.opens <= t && !(stay.until <= t);
  const things = park.things.filter(there);
  const ponds = things.filter((thing) => thing.kind === 'pond').sort((a, b) => a.id - b.id);
  const benches = things.filter((thing) => thing.kind === 'bench').sort((a, b) => a.id - b.id);
  if (!ponds.length || !benches.length) return null;
  const taken = takenAt(world, park, t);
  const built = builtAt(park, t);
  const left = leftAt(park, t);
  const gone = (tile) => built.has(tile) || paved(tile);
  const allowed = new Set(open);
  const grass = (x, y) => {
    if (!inIsland(x, y)) return false;
    const tile = tileOf(x, y);
    return Boolean(world.ground[tile]) && !world.road[tile] && !paved(tile) && !taken.has(tile) && !left.has(tile)
      && (!world.area[tile] || allowed.has(world.areas[world.area[tile]]?.name));
  };
  const apart = (a, b) => Math.max(Math.abs((a % N) - (b % N)), Math.abs(Math.floor(a / N) - Math.floor(b / N)));
  /** A way over the path tile (u, v), with its home beside this pond. */
  function over(pond, u, v) {
    for (const dir of DIRS) {
      const [hx, hy] = [u - dir[0], v - dir[1]];
      const home = tileOf(hx, hy);
      if (apart(home, pond.tile) > 2 || !grass(hx, hy) || !grass(u + dir[0], v + dir[1])) continue;
      if (!clearOfWild(world, loopOf(home, dir), gone)) continue;
      return { home, path: tileOf(u, v), far: tileOf(u + dir[0], v + dir[1]), dir };
    }
    return null;
  }
  for (const pond of ponds) {
    const bench = benches.find((each) => apart(each.tile, pond.tile) <= NEAR_BENCH);
    if (!bench) continue;
    const [qx, qy] = xyOf(pond.tile);
    /* The nearest paths first. */
    for (let far = 1; far <= NEAR_PATH; far++) {
      for (let k = 0; k < (2 * far + 1) * (2 * far + 1); k++) {
        const [u, v] = [qx - far + (k % (2 * far + 1)), qy - far + Math.floor(k / (2 * far + 1))];
        const ring = Math.max(Math.abs(u - qx), Math.abs(v - qy)) === far;
        const found = ring && inIsland(u, v) && paved(tileOf(u, v)) && over(pond, u, v);
        if (found) return { pond: pond.id, bench: bench.id, ...found };
      }
    }
  }
  /* No path to cross: they go their round over the grass beside the pond. */
  for (const pond of ponds) {
    const bench = benches.find((each) => apart(each.tile, pond.tile) <= NEAR_BENCH);
    if (!bench) continue;
    const [qx, qy] = xyOf(pond.tile);
    for (let k = 0; k < 25; k++) {
      const [hx, hy] = [qx - 2 + (k % 5), qy - 2 + Math.floor(k / 5)];
      if (!grass(hx, hy)) continue;
      const home = tileOf(hx, hy);
      for (const dir of DIRS) {
        const [u, v] = [hx + dir[0], hy + dir[1]];
        if (!grass(u, v) || !grass(u + dir[0], v + dir[1]) || !clearOfWild(world, loopOf(home, dir), gone)) continue;
        return { pond: pond.id, bench: bench.id, home, path: tileOf(u, v), far: tileOf(u + dir[0], v + dir[1]), dir, grass: true };
      }
    }
  }
  return null;
}

/** The four quarters of a tile are free from tick a to b. */
function free(lanes, tile, a, b) {
  for (let q = 0; q < 4; q++) for (let t = a; t <= b; t++) if (lanes.taken(tile * 4 + q, t)) return false;
  return true;
}

/** Takes or lets go the four quarters of a tile from tick a to b. */
function hold(sim, tile, a, b, on) {
  for (let q = 0; q < 4; q++) {
    for (let t = a; t <= b; t++) {
      if (on) {
        sim.lanes.set(tile * 4 + q, t);
        sim.shut.set(tile * 4 + q, t);
      } else {
        sim.lanes.clear(tile * 4 + q, t);
        sim.shut.clear(tile * 4 + q, t);
      }
    }
  }
}

/** @param {any} sim the day being worked out (sim.js) */
export function createPassers(sim) {
  sim.passers = [];
  const { input, world } = sim;
  if (input.day < DUCK_DAY || !comesOn(DUCK_TURN, input.day) || !input.things.some((thing) => thing.kind === 'pond')) return;
  // Who meets a closed tile stands and waits, as before the rails of a train.
  if (!sim.shut) {
    sim.shut = createLanes();
    sim.walker.crossings(sim.shut.taken);
  }
  let family = null;
  /* Numbers for the looks that are not at a moment of the park, after all of those. */
  let again = 10000;
  const paved = (t) => (tile) => sim.ground.open(tile, t);
  const stillGood = (route, t) => {
    const taken = takenAt(world, input, t);
    const there = (id) => input.things.some((thing) => thing.id === id && thing.opens <= t && !(thing.until <= t));
    const left = leftAt(input, t);
    const free = (tile) => !taken.has(tile) && !left.has(tile) && !sim.ground.open(tile, t);
    return there(route.pond) && there(route.bench) && (route.grass ? free(route.path) : sim.ground.open(route.path, t))
      && free(route.home) && free(route.far);
  };

  /** Where duck i is when the head of the row is at s. */
  const spot = (i, s) => onLoop(family.loop, s - i * APART);

  function come(route, t) {
    const loop = loopOf(route.home, route.dir);
    family = { route, loop, head: BACK + REST, held: [], bodies: [] };
    for (let i = 0; i < FAMILY; i++) {
      const body = newBody();
      const duck = { body, moods: [], gone: true, animal: /** @type {const} */ ('duck'), at: route.pond, party: i };
      rest(duck, i, t);
      family.bodies.push(duck);
      sim.passers.push(duck);
    }
    const own = family;
    const next = TRIPS.find((at) => at >= t + 20);
    if (next !== undefined) sim.push(next, DECIDES, NUMBER, (now) => set(own, now, 'out', now));
    for (const duck of own.bodies) duck.body.legs[duck.body.legs.length - 1].to = T;
  }

  /** They stand where the row is now, looking the way the loop runs: two keys, so that the way shows. */
  function rest(duck, i, t, /** @type {'wait'|'look'} */ kind = 'wait') {
    const leg = begin(duck.body, kind, t, { at: family.route.pond });
    const [x, y] = spot(i, family.head);
    const [bx, by] = spot(i, family.head - 0.002);
    leg.keys.length = 0;
    leg.keys.push(t, bx, by, t + 0.01, x, y);
    return leg;
  }

  function leave(t) {
    if (!family) return;
    for (const [from, to] of family.held) if (to > t) hold(sim, family.route.path, Math.max(from, t + 1), to, false);
    /* Gone from this tick on: something may have been put down right where they are. */
    for (const duck of family.bodies) duck.body.legs[duck.body.legs.length - 1].to = t - 1;
    family = null;
  }

  /** One way of a trip: `out` to the far side or back home. Half the loop for everybody. */
  function set(own, t, way, first) {
    if (family !== own || t >= T) return;
    const far = own.loop.long / 2;
    const ticks = Math.ceil(far / PACE);
    const to = t + ticks + 1;
    if (to >= LAST - 2 || !free(sim.lanes, own.route.path, t - 2, to)) {
      if (t - first < PATIENCE) sim.push(t + 1, DECIDES, NUMBER, (now) => set(own, now, way, first));
      else if (way === 'out') plan(own, t);
      else sim.push(t + 20, DECIDES, NUMBER, (now) => set(own, now, way, now));
      return;
    }
    hold(sim, own.route.path, Math.max(0, t - 2), to, true);
    own.held.push([Math.max(0, t - 2), to]);
    const from = own.head;
    for (let i = 0; i < FAMILY; i++) {
      const duck = own.bodies[i];
      const leg = begin(duck.body, 'walk', t, { at: own.route.pond });
      /* Two keys a tick: between keys they go straight, and more would cut the bends and crowd them. */
      for (let k = 1; k <= ticks * 2; k++) {
        const [x, y] = spot(i, from + Math.min(far, (k * PACE) / 2));
        key(leg, t + k / 2, x, y);
      }
    }
    own.head = from + far;
    sim.push(t + ticks, DECIDES, NUMBER, (now) => {
      if (family !== own) return;
      own.bodies.forEach((duck, i) => (rest(duck, i, now, way === 'out' ? 'look' : 'wait').to = T));
      if (way === 'out') sim.push(now + PECK, DECIDES, NUMBER, (later) => set(own, later, 'back', later));
      else plan(own, now);
    });
  }

  /** The next trip of the day. */
  function plan(own, t) {
    const next = TRIPS.find((at) => at > t + 10);
    if (next !== undefined) sim.push(next, DECIDES, NUMBER, (now) => set(own, now, 'out', now));
  }

  function check(t) {
    if (family && !stillGood(family.route, t)) {
      leave(t);
      /* Another home is looked for a tick later, so that two families are never there at once. */
      sim.push(t + 1, CHANGES, NUMBER + again++, check);
      return;
    }
    if (family) return;
    const route = findRoute({ world, park: input, open: input.open, paved: paved(t) }, t);
    if (route) come(route, t);
  }

  /* Looked at again at every moment at which something comes or goes; only what is there then is read. */
  const moments = new Set([0]);
  for (const stay of [...input.rides, ...input.things, ...(input.trains ?? [])]) {
    moments.add(stay.opens);
    if (stay.until !== undefined) moments.add(stay.until);
  }
  for (const [, opens, until] of input.paths) {
    moments.add(opens);
    moments.add(until);
  }
  let n = 0;
  for (const t of moments) if (t < T) sim.push(t, CHANGES, NUMBER + n++, check);
}
