/** @file Changing what stands there: moving, taking away, paths, paint and themes, and opening an area. */
import { AREAS, RIDES, VERSION_AREAS } from '../../shared/catalog/index.js';
import { makeField } from '../coaster/field.js';
import { pullSteps } from '../coaster/pull.js';
import { nextPiece, pullPieces } from '../coaster/refit.js';
import { siteOf } from '../coaster/site.js';
import { readSteps } from '../coaster/track.js';
import { tallOf } from '../coaster/tall.js';
import { N, TILES, inIsland } from '../../shared/iso.js';
import { openArea } from './areas.js';
import { inTheWay } from './blocked.js';
import { bridgesOf } from './bridges.js';
import { here, no } from './build.js';
import { balance } from './friends.js';
import { gridOf } from './grid.js';
import { layPath, liftPath } from './paths.js';
import { gapsUnder } from './pour.js';
import { builtOn, hindering, rideAt, rideNear, thingNear, whyNot } from './place.js';
import { railsOver } from './room.js';
import { areaOf, beside, liveRides, liveThings, lotOf, nextId, rideTiles, turnOnSpot } from './stays.js';
import { standingWild } from './wild.js';
import { clearsTrains } from './train.js';
import { wayTo } from './ways.js';
import { drain, pour } from './water.js';

const done = (more = {}) => ({ ok: /** @type {const} */ (true), made: /** @type {number[]} */ ([]), ways: /** @type {number[]} */ ([]), ...more });

/** The ride or thing with this number that is there now, and the list that it is in. */
function find(draft, id) {
  for (const list of [draft.rides, draft.things, draft.trains ?? []]) {
    const i = list.findIndex((stay) => stay.id === id && stay.until === undefined);
    if (i >= 0) return { list, i, stay: list[i] };
  }
  return null;
}

/** The same track, `dx` and `dy` tiles further. */
function shift(track, dx, dy) {
  return {
    ...track,
    points: track.points.map((value, i) => value + 16 * [dx, dy, 0][i % 3]),
    low: track.low.map((tile) => tile + dy * N + dx),
  };
}

/**
 * A coaster in a new place, as far as its rails are concerned: nothing that stands there reaches into them, and they
 * keep clear of the rails of another. What grows there makes way, its tile counting as low. Null when it cannot be.
 */
function laidAt(state, world, ride, track) {
  const over = railsOver({ ...state, rides: [{ ...ride, track }] });
  const clear = (kind, tiles) => tiles.every((tile) => over.clears(tile, tallOf(kind)));
  const fits = liveRides(state).every((other) => other.id === ride.id || (clear(other.kind, builtOn(other))
    && (!other.track || over.apart(other))))
    && liveThings(state).every((thing) => clear(thing.kind, [thing.tile]));
  if (!fits) return null;
  const felled = standingWild(world, state).filter((grows) => !clear(grows.kind, [grows.tile])).map((grows) => grows.tile);
  return felled.length ? { ...track, low: [...new Set([...track.low, ...felled])].sort((a, b) => a - b) } : track;
}

/** The nearest place for a coaster as a whole: its track moves along with its station. */
function coasterNear(state, world, grid, net, ride, px, py, reach = 5) {
  const { w, h } = RIDES[ride.kind];
  const offsets = [];
  for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) offsets.push([a, b]);
  offsets.sort((p, q) => p[0] * p[0] + p[1] * p[1] - (q[0] * q[0] + q[1] * q[1]));
  for (const [a, b] of offsets) {
    const [x, y] = [Math.round(px - w / 2) + a, Math.round(py - h / 2) + b];
    const [dx, dy] = [x - ride.x, y - ride.y];
    const inside = ride.track.low.every((tile) => inIsland((tile % N) + dx, Math.floor(tile / N) + dy));
    const moved = inside ? shift(ride.track, dx, dy) : null;
    const track = moved && clearsTrains(state, moved) ? laidAt(state, world, ride, moved) : null;
    const found = track && rideAt(grid, net, ride.kind, x, y, track.low);
    if (found) return { ...found, track };
  }
  return null;
}

/** A turn where something stands looks no further than this, in tiles. */
const NEAR_BY = 2;

/** Whether this asks for another way to look, at the place where it stands. */
function onTheSpot(stay, x, y, face) {
  if (face === undefined || face === (stay.face ?? 0) || face < 0 || face > 3) return false;
  const [px, py] = turnOnSpot(stay, face);
  return px === x && py === y;
}

export function move({ draft, world }, { id, x, y, face, exact }, at) {
  const found = find(draft, id);
  // A train is not picked up: its rails are drawn anew.
  if (!found || found.list === draft.trains || RIDES[found.stay.kind]?.giant) return no('no-room');
  const { list, i, stay } = found;
  const isRide = list === draft.rides;
  // What grew for it goes first, so that the place is looked for in the park without it.
  const lifted = { ...draft, paths: new Map(draft.paths) };
  liftGrown(lifted, world, stay, at);
  const grid = gridOf(lifted, world, id);
  const net = grid.network();
  const now = stay.face ?? 0;
  const near = isRide ? rideNear : thingNear;
  // A turn stays where it is when it can, whatever path that takes, and else gives way by a tile or two.
  const places = onTheSpot(stay, x, y, face) && !exact ? [0, NEAR_BY] : [here(exact)?.reach];
  let place;
  if (stay.track) place = coasterNear(lifted, world, grid, net, stay, x, y, here(exact)?.reach);
  else for (const reach of places) place ??= near(grid, net, stay.kind, x, y, face, { now, reach });
  if (!place) {
    const meant = exact ? inTheWay(grid, stay.kind, x, y, face ?? now, stay) : {};
    return { ...no(whyNot(grid, stay.kind, x, y)), ...hindering(grid, stay.kind, x, y), ...meant };
  }
  const { ways, ...where } = place;
  const { face: _face, grew: _grew, ...rest } = stay;
  const moved = { ...rest, ...where, ...(ways.length ? { grew: ways } : {}) };
  const lot = lotOf(moved);
  const stands = isRide ? {} : { stands: { ...moved, opens: 0 } };
  if (JSON.stringify(lot) === JSON.stringify(lotOf(stay))) return done({ made: [stay.id], lot, same: true, ...stands });
  draft.paths = lifted.paths;
  if (stay.opens >= at) list[i] = moved;
  else {
    moved.was = stay.id;
    moved.id = nextId(draft);
    moved.opens = at;
    list[i] = { ...stay, until: at };
    list.push(moved);
  }
  for (const tile of ways) layPath(draft.paths, tile, at);
  return done({ made: [moved.id], ways, lot, ...stands });
}

/** The ground and everything on it, as the track of `ride` sees it: without itself. */
const around = (state, world, ride) => makeField(siteOf({ state: { ...state, rides: state.rides.filter((other) => other !== ride) }, world }));

/** A track with pieces is laid anew as a whole; a plain one is pulled as it always was. */
const pulled = (data, hill, by, field) => (data.pieces?.length ? pullPieces(data, hill, by, field) : pullSteps(data, hill, by, field));

/**
 * What each hill of the coaster `id` can do: the track as a pull of a tile up or down would leave it, or null when the
 * hill cannot move that way.
 * @yields {void}
 */
export function* hillWays({ state, world }, id) {
  const ride = liveRides(state).find((other) => other.id === id);
  if (!ride?.track) return [];
  const field = around(state, world, ride);
  yield;
  const { hills } = yield* readSteps(ride.track);
  const ways = [];
  for (let hill = 0; hill < hills.length; hill++) {
    const up = yield* pulled(ride.track, hill, 1, field);
    const down = yield* pulled(ride.track, hill, -1, field);
    ways.push({ up: up?.track ?? null, down: down?.track ?? null });
  }
  return ways;
}

/**
 * A hill of a coaster higher or lower (core/coaster/pull.js). As with a move, the coaster that rode today until now
 * stays as it was.
 * @yields {void}
 */
export function* pull({ draft, world }, { id, hill, by, next }, at) {
  const found = find(draft, id);
  if (!found?.stay.track) return no('no-room');
  const { list, i, stay } = found;
  // For a splash the grass that its own feet left in a pond counts as water, and is filled when one comes.
  const gaps = next ? gapsUnder(draft, world, stay) : [];
  if (gaps.length) pour(draft, gaps, at);
  const field = around(draft, world, stay);
  yield;
  const made = next ? yield* nextPiece(stay.track, hill, field) : yield* pulled(stay.track, hill, by, field);
  if (gaps.length && !made?.track.pieces?.some((one) => one.kind === 'splash')) drain(draft, gaps, at);
  if (!made) return no('no-room');
  const { round, low, pieces } = made.track.data;
  const { pieces: _pieces, ...rest } = stay.track;
  const moved = { ...stay, track: { ...rest, points: made.points, round, low: [...low], ...(pieces ? { pieces } : {}) } };
  if (stay.opens >= at) list[i] = moved;
  else {
    moved.was = stay.id;
    moved.id = nextId(draft);
    moved.opens = at;
    list[i] = { ...stay, until: at };
    list.push(moved);
  }
  return done({ made: [moved.id], coaster: made.track, ...(made.missed && { missed: made.missed }) });
}

/** What needs a path: the row in front of every ride, and the gate of every stall and of what stands beside a path. */
const needs = (state, but) => new Set([
  ...liveRides(state).filter((ride) => ride !== but).flatMap((ride) => rideTiles(ride).row),
  ...liveThings(state).filter((thing) => thing !== but && thing.gate !== undefined).map((thing) => thing.gate),
]);

/** The path tiles over boats that have no room for their ramps, with the paths as the grid has them. */
function overBoats(grid) {
  const sailed = grid.sailed();
  return sailed.includes(1) ? bridgesOf({ path: grid.path, sailed, held: grid.held() }).bad : [];
}

/**
 * The bits of path that grew for something go with it, as long as nothing else needs them: no ride or thing loses its way
 * to the gate, and no other path does either. Not at once when it stood there before this moment: somebody may still walk
 * back over it, so it waits for the morning (time.js).
 */
export function liftGrown(draft, world, stay, at) {
  if (stay.opens < at) return;
  const mine = new Set((stay.grew ?? []).filter((tile) => draft.paths.has(tile) && draft.paths.get(tile).until === undefined));
  if (!mine.size) return;
  const needed = needs(draft, stay);
  const grid = gridOf(draft, world);
  const before = grid.network();
  const held = [];
  for (let tile = 0; tile < TILES; tile++) if (before[tile] && (!mine.has(tile) || needed.has(tile))) held.push(tile);
  let more;
  do {
    more = false;
    for (const tile of mine) {
      if (needed.has(tile)) continue;
      grid.path[tile] = 0;
      const net = grid.network();
      if (held.every((other) => net[other]) && !overBoats(grid).length) {
        mine.delete(tile);
        liftPath(draft.paths, tile, at);
        more = true;
      } else grid.path[tile] = 1;
    }
  } while (more);
}

/** What the child draws a path over is theirs: it stays when what it grew for goes. */
function claim(draft, tiles) {
  const drawn = new Set(tiles);
  for (const list of [draft.rides, draft.things]) {
    list.forEach((stay, i) => {
      if (stay.until === undefined && stay.grew?.some((tile) => drawn.has(tile))) {
        list[i] = { ...stay, grew: stay.grew.filter((tile) => !drawn.has(tile)) };
      }
    });
  }
}

export function remove({ draft, world }, { id }, at) {
  const found = find(draft, id);
  if (!found || RIDES[found.stay.kind]?.giant) return no('no-room');
  const { list, i, stay } = found;
  liftGrown(draft, world, stay, at);
  if (stay.opens >= at) list.splice(i, 1);
  else list[i] = { ...stay, until: at };
  if (draft.trains && !draft.trains.length) delete draft.trains;
  if (list === draft.rides && draft.island === 'home' && !RIDES[stay.kind]?.once) draft.cart += 1;
  balance(draft, at);
  return done();
}

/** At most so many tiles of a path follow each other in the direction of the rails under them. */
const ACROSS = 3;

function runOnRails(grid, tile) {
  const axis = grid.rail[tile];
  if (!axis) return 0;
  const step = axis === 1 ? 1 : N;
  let n = 1;
  for (const way of [-step, step]) {
    for (let k = 1; k <= ACROSS && grid.rail[tile + way * k] === axis && grid.path[tile + way * k]; k++) n++;
  }
  return n;
}

/** A line that a finger drew. What does not touch the paths grows the last bit by itself. */
export function path({ draft, world }, { tiles }, at) {
  const grid = gridOf(draft, world);
  const wanted = [...new Set(tiles)].filter((tile) => Number.isInteger(tile) && tile >= 0 && tile < TILES);
  let fresh = wanted.filter((tile) => !grid.path[tile] && grid.walk(tile));
  if (!fresh.length) {
    if (wanted.some((tile) => grid.path[tile])) return done({ same: true });
    return no(grid.closed(wanted[0] ?? -1) ?? 'no-room');
  }
  for (const tile of fresh) grid.path[tile] = 1;
  // A path is run across the rails, not along them.
  const along = fresh.filter((tile) => runOnRails(grid, tile) > ACROSS);
  for (const tile of along) grid.path[tile] = 0;
  if (along.length) fresh = fresh.filter((tile) => grid.path[tile]);
  if (!fresh.length) return no('no-room');
  const net = grid.network();
  const grown = [];
  const lost = new Set(fresh.filter((tile) => !net[tile]));
  while (lost.size) {
    // One piece of the line that does not reach the gate.
    const piece = [lost.values().next().value];
    lost.delete(piece[0]);
    for (let i = 0; i < piece.length; i++) {
      for (const next of beside(piece[i])) if (lost.delete(next)) piece.push(next);
    }
    const way = wayTo(grid, net, piece, new Set());
    if (!way) for (const tile of piece) grid.path[tile] = 0;
    else {
      for (const tile of way) if (!grid.path[tile]) grown.push(tile);
      for (const tile of [...way, ...piece]) {
        grid.path[tile] = 1;
        net[tile] = 1;
      }
    }
  }
  const laid = [...fresh.filter((tile) => grid.path[tile]), ...grown];
  if (!laid.length) return no('no-room');
  for (const tile of laid) layPath(draft.paths, tile, at);
  claim(draft, wanted);
  return done({ ways: grown });
}

export function unpath({ draft, world }, { tiles }, at) {
  const own = [...new Set(tiles)].filter((tile) => draft.paths.has(tile) && draft.paths.get(tile).until === undefined);
  if (!own.length) return no(tiles.some((tile) => world.road[tile]) ? 'last-road' : 'no-room');
  const needed = [...needs(draft)];
  if (own.some((tile) => needed.includes(tile) && !world.road[tile])) return no('last-road');
  for (const tile of own) liftPath(draft.paths, tile, at);
  // Whoever takes a ramp away takes the arch with it.
  let grid = gridOf(draft, world);
  for (let bad = overBoats(grid).filter((tile) => draft.paths.has(tile) && !needed.includes(tile)); bad.length;
    bad = overBoats(grid).filter((tile) => draft.paths.has(tile) && !needed.includes(tile))) {
    for (const tile of bad) liftPath(draft.paths, tile, at);
    grid = gridOf(draft, world);
  }
  const net = grid.network();
  if (!needed.every((tile) => net[tile])) return no('last-road');
  // A piece of path that leads nowhere any more becomes grass as well.
  for (const [tile, stay] of [...draft.paths]) if (stay.until === undefined && !net[tile]) liftPath(draft.paths, tile, at);
  return done();
}

export function paint({ draft }, { id, paint: row }) {
  const found = find(draft, id);
  if (!found || !Number.isInteger(row) || row < 0 || row > 255) return no('no-room');
  found.list[found.i] = { ...found.stay, paint: row };
  return done();
}

/** A story corner tells the next of its stories. */
export function tale({ draft }, { id }) {
  const found = find(draft, id);
  const stories = found && RIDES[found.stay.kind]?.tales;
  if (!stories) return no('no-room');
  const { tale: now = 0, ...rest } = found.stay;
  const next = (now + 1) % stories;
  found.list[found.i] = next ? { ...rest, tale: next } : rest;
  return done();
}

/** A ride or thing without a choice of its own. */
function undressed(stay) {
  const { theme: _theme, ...rest } = stay;
  return rest;
}

/**
 * A theme for one thing, one area or the whole park. For an area or the park every choice under it goes too, also of
 * what was there only earlier today: who asks for the whole park expects everything to change.
 */
export function theme({ draft, world }, { id, area, theme: name }) {
  if (id !== undefined) {
    const found = find(draft, id);
    if (!found) return no('no-room');
    found.list[found.i] = name === null ? undressed(found.stay) : { ...found.stay, theme: name };
    return done();
  }
  if (area !== undefined && !AREAS.some((other) => other.name === area)) return no('no-room');
  const under = (stay) => stay.theme !== undefined && (area === undefined || areaOf(world, stay) === area);
  if (draft.trains && area === undefined) draft.trains = draft.trains.map((stay) => (under(stay) ? undressed(stay) : stay));
  draft.rides = draft.rides.map((stay) => (under(stay) ? undressed(stay) : stay));
  draft.things = draft.things.map((stay) => (under(stay) ? undressed(stay) : stay));
  const themes = area === undefined ? {} : { ...draft.themes };
  if (area === undefined) {
    if (name === null) delete draft.theme;
    else draft.theme = name;
  } else if (name === null) delete themes[area];
  else themes[area] = name;
  if (Object.keys(themes).length) draft.themes = themes;
  else delete draft.themes;
  return done();
}

/** The clouds over an area blow away. Only when the hearts are enough, and only on the island of the game. */
export function open({ draft, world }, { area }, at) {
  const facts = AREAS.find((other) => other.name === area);
  if (!facts || !VERSION_AREAS.includes(area) || draft.open.includes(area) || draft.hearts < facts.hearts) return no('clouds');
  const { giant, ways } = openArea(draft, world, area, at, nextId(draft));
  balance(draft, at);
  return done({ made: giant ? [giant.id] : [], ways });
}
