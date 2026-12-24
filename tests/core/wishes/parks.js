/**
 * @file Parks as a child might have them, and a program that tries to grant a wish in one of them by putting
 * things down, one change after the other. A change is one ride, one thing, one line of path or a letter for
 * the weather.
 */
import { RIDES, THINGS } from '../../../src/shared/catalog/index.js';
import { N } from '../../../src/shared/iso.js';
import { rnd } from '../../../src/core/day/rnd.js';
import { planDay } from '../../../src/core/day/index.js';
import { createAround, rainOf } from '../../../src/core/day/around.js';
import { openSky } from '../../../src/core/wishes/places.js';
import { worldOf } from '../../../src/core/world/index.js';
import { puddleTile } from '../../../src/core/wishes/puddles.js';
import { guestIn, wishDone } from '../../../src/core/wishes/index.js';
import { makePark } from '../../../tools/clip/parks.mjs';

const world = worldOf('home');
const GATE = [32, 58];

/** Park number `seed`: a few rides and whatever else it happened to get. */
export function childPark(seed) {
  const some = (n, most) => Math.floor(rnd(seed, n, 71) * (most + 1));
  const rides = ['carousel', 'caterpillar-train', 'teacups', 'coaster', 'sunflower-wheel', 'swan-pond', 'giraffe-slide'];
  const kind = ['plain', 'warm', 'rain'][some(1, 2)];
  const things = {
    icecream: some(2, 2), drinks: 1 + some(3, 1), toilet: 1, bin: some(4, 2), bench: some(5, 3), tree: some(6, 4), pond: some(7, 1),
    parasol: some(8, 2), lamp: some(9, 3), chips: some(10, 1),
  };
  const input = makePark({ rides: 2 + some(11, 3), things, seed, day: 9 + seed, kind });
  /* The rides of a child are not always the first ones of the list, and none of them has a track drawn here. */
  input.rides = input.rides.map((ride, i) => {
    const other = rides[some(20 + i, rides.length - 1)];
    const fits = RIDES[other].w <= RIDES[ride.kind].w && RIDES[other].h <= RIDES[ride.kind].h;
    if (!fits) return ride;
    /* Its front stays on the row of its path. */
    const row = ride.y + RIDES[ride.kind].h;
    return { ...ride, kind: other, y: row - RIDES[other].h, gate: tile(ride.x + RIDES[other].w - 1, row), out: tile(ride.x, row) };
  });
  return input;
}

const tile = (x, y) => y * N + x;
const xy = (t) => [t % N, Math.floor(t / N)];

/** All that can be walked from the gate. */
function reached(walk) {
  const start = tile(GATE[0], 63);
  const found = new Set([start]);
  for (const t of found) for (const next of [t + 1, t - 1, t + N, t - N]) if (walk(next)) found.add(next);
  return found;
}

/** A park that can be changed, counting the changes. */
export function editor(input) {
  const park = structuredClone(input);
  const paths = new Set(park.paths.map(([t]) => t));
  const used = new Set();
  for (const ride of park.rides) {
    for (let v = 0; v < RIDES[ride.kind].h; v++) for (let u = 0; u < RIDES[ride.kind].w; u++) used.add(tile(ride.x + u, ride.y + v));
  }
  for (const thing of park.things) used.add(thing.tile).add(thing.front ?? -1);
  const free = (x, y) => x > 0 && y > 0 && x < N - 1 && y < N - 1 && Boolean(world.ground[tile(x, y)]) && !world.road[tile(x, y)]
    && !used.has(tile(x, y)) && !paths.has(tile(x, y));
  const walk = (t) => paths.has(t) || Boolean(world.road[t]);
  let id = 900;
  const edit = {
    park,
    changes: 0,
    free,
    /** One line of path, the shortest one, from (x, y) to the paths there are. */
    path(x, y) {
      const from = new Map([[tile(x, y), -1]]);
      const queue = [tile(x, y)];
      /* What is joined to the gate: a new piece that only touches another loose one leads nowhere. */
      const joined = reached(walk);
      for (let i = 0; i < queue.length; i++) {
        const t = queue[i];
        if (joined.has(t)) {
          let laid = false;
          for (let at = t; at >= 0; at = from.get(at)) {
            if (walk(at)) continue;
            paths.add(at);
            park.paths.push([at, 0, 1200]);
            laid = true;
          }
          if (laid) edit.changes++;
          return;
        }
        for (const next of [t + 1, t - 1, t + N, t - N]) {
          if (from.has(next) || !world.ground[next] || used.has(next)) continue;
          from.set(next, t);
          queue.push(next);
        }
      }
    },
    /** A thing as near to (x, y) as it goes where `fits` says so; on the grass, or beside a path. */
    put(kind, x, y, fits = () => true) {
      const spec = THINGS[kind];
      const found = [];
      for (let v = y - 7; v <= y + 7; v++) {
        for (let u = x - 7; u <= x + 7; u++) {
          if (!free(u, v) || !fits(u, v)) continue;
          /* Who is served stands on a tile of their own, between the stall and the path. */
          if (spec.serves && !free(u, v + 1)) continue;
          /* As the game places it (core/park/place.js): a stall's path is beyond who is served, the rest lies beside. */
          const beside = spec.serves ? [[u, v + 2]] : [[u, v + 1], [u - 1, v], [u + 1, v], [u, v - 1]];
          const gate = beside.map(([a, b]) => tile(a, b)).find(walk);
          if (gate === undefined && spec.on !== 'grass') continue;
          found.push({ u, v, gate, far: Math.abs(u - x) + Math.abs(v - y) });
        }
      }
      found.sort((a, b) => a.far - b.far || a.v - b.v || a.u - b.u);
      if (!found.length) return null;
      const { u, v, gate } = found[0];
      const thing = { id: id++, kind, tile: tile(u, v), opens: 0, ...(gate === undefined ? {} : { gate }) };
      if (spec.serves) thing.front = tile(u, v + 1);
      used.add(thing.tile).add(thing.front ?? -1);
      park.things.push(thing);
      edit.changes++;
      return thing;
    },
    /** A ride with its lot as near to (x, y) as it goes, with a path along its front. */
    ride(kind, x, y) {
      const { w, h } = RIDES[kind];
      const found = [];
      for (let v = y - 8; v <= y + 8; v++) {
        for (let u = x - 8; u <= x + 8; u++) {
          let ok = true;
          for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) ok &&= free(u + i, v + j);
          for (let i = 0; i < w; i++) ok &&= v + h < N && (walk(tile(u + i, v + h)) || free(u + i, v + h));
          if (ok) found.push({ u, v, far: Math.abs(u - x) + Math.abs(v - y) });
        }
      }
      found.sort((a, b) => a.far - b.far || a.v - b.v || a.u - b.u);
      if (!found.length) return null;
      const { u, v } = found[0];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add(tile(u + i, v + j));
      const ride = { id: id++, kind, x: u, y: v, opens: 0, gate: tile(u + w - 1, v + h), out: tile(u, v + h) };
      park.rides.push(ride);
      edit.changes++;
      const front = Array.from({ length: w }, (_, i) => tile(u + i, v + h));
      if (front.some((t) => !walk(t))) {
        for (const t of front) if (!walk(t)) {
          paths.add(t);
          park.paths.push([t, 0, 1200]);
        }
        edit.changes++;
      }
      if (!reached(walk).has(front[0])) edit.path(u, v + h);
      return ride;
    },
    letter(kind) {
      if (park.kind === kind) return;
      park.kind = kind;
      edit.changes++;
    },
  };
  return edit;
}

const has = (park, kind) => park.rides.find((ride) => ride.kind === kind);

/** A ride of this kind that is there already, or a new one near (x, y). */
const ride = (edit, kind, x = GATE[0] - 9, y = GATE[1] - 8) => has(edit.park, kind) ?? edit.ride(kind, x, y);

/** A bench beside a carousel. */
function benchByCarousel(edit, attempt) {
  const carousel = ride(edit, 'carousel');
  if (carousel) edit.put('bench', carousel.x + [-1, 3, 1, -2][attempt], carousel.y + [3, 3, 4, 1][attempt]);
}

/**
 * For each wish, what the program puts down. `attempt` 0 to 3: a second and third try, a little elsewhere,
 * as a child moves a thing that did not do it.
 */
export const GRANT = {
  rabbit: [
    benchByCarousel,
    (edit, attempt) => {
      benchByCarousel(edit, attempt);
      const carousel = has(edit.park, 'carousel');
      if (carousel) edit.put('icecream', carousel.x + 4 + attempt, carousel.y + 2);
    },
    (edit, attempt) => {
      const coaster = ride(edit, 'coaster', GATE[0] - 8, GATE[1] - 10);
      if (!coaster) return;
      edit.put('bin', coaster.x + [4, -1, 2, 5][attempt], coaster.y + 3);
      if (attempt > 1) edit.put('bin', coaster.x + 1, coaster.y + 4);
      /* Pip goes from bin to bin: a few by the station keep him there. */
      if (attempt > 2) for (const dx of [-2, 0, 3, 6]) edit.put('bin', coaster.x + dx, coaster.y + 3);
    },
  ],
  mouse: [
    (edit, attempt) => {
      edit.park.rides = edit.park.rides.filter((r) => r.kind !== 'sunflower-wheel');
      edit.ride('sunflower-wheel', [46, 42, 48, 38][attempt], 58);
    },
    (edit, attempt) => {
      edit.letter('rain');
      /* The child sees where she is when the rain begins, and lays paths over the puddles near her. */
      const day = planDay(edit.park).result();
      const n = guestIn(day, 'mouse');
      const rain = rainOf(edit.park);
      const at = day.where(n, rain[0] + 20 * attempt, /** @type {any} */ ({})) ?? { x: GATE[0], y: GATE[1] };
      const near = [];
      for (let y = Math.floor(at.y) - 8; y <= at.y + 8; y++) {
        for (let x = Math.floor(at.x) - 8; x <= at.x + 8; x++) if (puddleTile(x, y) && edit.free(x, y)) near.push([x, y]);
      }
      near.sort((a, b) => Math.abs(a[0] - at.x) + Math.abs(a[1] - at.y) - Math.abs(b[0] - at.x) - Math.abs(b[1] - at.y));
      for (const [x, y] of near.slice(0, 4 + attempt)) edit.path(x, y);
    },
    (edit, attempt) => {
      const wheel = ride(edit, 'sunflower-wheel');
      if (!wheel) return;
      const lit = (at) => {
        edit.put('lamp', at.x - 1, at.y + 2);
        edit.put('lamp', at.x + 4, at.y + 2);
      };
      lit(wheel);
      /* The line of one wheel is too long to get on before dark: a second wheel, further from the gate every time. */
      if (!attempt) return;
      const more = edit.ride('sunflower-wheel', GATE[0] + [6, -18, 12][attempt - 1], GATE[1] - 8 - 3 * attempt);
      if (more) lit(more);
    },
  ],
  mole: [
    (edit, attempt) => {
      const bench = edit.put('bench', GATE[0] - 3 - 2 * attempt, GATE[1] + 1 - attempt);
      if (!bench) return;
      const [x, y] = xy(bench.tile);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [1, -1], [-1, -1], [-1, 1], [1, 1]].slice(0, 4 + attempt)) {
        edit.put('parasol', x + dx, y + dy);
      }
    },
    (edit, attempt) => {
      /* By the gate first; then near where he is late in the morning, when that was too far to walk. */
      let spot = [GATE[0] - 6 - 3 * attempt, GATE[1] - 6];
      if (attempt > 1) {
        const day = planDay(edit.park).result();
        const at = day.where(guestIn(day, 'mole'), attempt > 2 ? 250 : 340, /** @type {any} */ ({}));
        if (at) spot = [Math.floor(at.x), Math.floor(at.y)];
      }
      const bench = edit.put('bench', spot[0], spot[1]);
      if (!bench) return;
      const [x, y] = xy(bench.tile);
      edit.put('tree', x - 1, y);
      edit.put('pond', x + 2, y);
    },
    (edit, attempt) => {
      /* A bench near where he is when the evening comes. */
      const day = planDay(edit.park).result();
      const at = day.where(guestIn(day, 'mole'), 960 - 20 * attempt, /** @type {any} */ ({})) ?? { x: GATE[0], y: GATE[1] };
      const around = createAround(edit.park, world);
      const open = (u, v) => openSky(around, { tile: tile(u, v) });
      /* Others like to sit there too: a bench more every time. */
      for (let i = 0; i <= attempt; i++) edit.put('bench', Math.floor(at.x), Math.floor(at.y), open);
    },
  ],
};

const plan = (input) => planDay(input).result();

/** Does this wish come true in this park as it is? */
export const byItself = (park, name, wish) => wishDone(name, wish, plan({ ...park, guests: [`${name}-${wish}`] })) >= 0;

/** The number of changes with which the program granted the wish, or null. */
export function grant(park, name, wish) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const edit = editor({ ...park, guests: [`${name}-${wish}`] });
    GRANT[name][wish](edit, attempt);
    if (wishDone(name, wish, plan(edit.park)) >= 0) return edit.changes;
  }
  return null;
}
