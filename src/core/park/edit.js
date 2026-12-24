/** @file Changing what stands there: moving, taking away, paths, paint and themes, and opening an area. */
import { AREAS, RIDES, VERSION_AREAS } from '../../shared/catalog/index.js';
import { tallOf } from '../coaster/tall.js';
import { N, TILES, inIsland } from '../../shared/iso.js';
import { openArea } from './areas.js';
import { lotOf, no } from './build.js';
import { balance } from './friends.js';
import { gridOf } from './grid.js';
import { layPath, liftPath } from './paths.js';
import { builtOn, hindering, rideAt, rideNear, thingNear, whyNot } from './place.js';
import { railsOver } from './room.js';
import { areaOf, beside, liveRides, liveThings, nextId, rideTiles } from './stays.js';
import { standingWild } from './wild.js';
import { clearsTrains } from './train.js';
import { wayTo } from './ways.js';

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
function coasterNear(state, world, grid, net, ride, px, py) {
  const { w, h } = RIDES[ride.kind];
  const offsets = [];
  for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) offsets.push([a, b]);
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

export function move({ draft, world }, { id, x, y, face }, at) {
  const found = find(draft, id);
  // A train is not picked up: its rails are drawn anew.
  if (!found || found.list === draft.trains || RIDES[found.stay.kind]?.giant) return no('no-room');
  const { list, i, stay } = found;
  const isRide = list === draft.rides;
  const lifted = { ...draft, paths: new Map(draft.paths) };
  liftGrown(lifted, world, stay, at);
  const grid = gridOf(lifted, world, id);
  const net = grid.network();
  let place;
  if (!isRide) place = thingNear(grid, net, stay.kind, x, y, face, stay.face ?? 0);
  else place = stay.track ? coasterNear(lifted, world, grid, net, stay, x, y) : rideNear(grid, net, stay.kind, x, y, face, stay.face ?? 0);
  if (!place) return { ...no(whyNot(grid, stay.kind, x, y)), ...hindering(grid, stay.kind, x, y) };
  const { ways, ...where } = place;
  const { face: _face, grew: _grew, ...rest } = stay;
  const moved = { ...rest, ...where, ...(ways.length ? { grew: ways } : {}) };
  const lot = lotOf(moved);
  if (String(Object.values(lot)) === String(Object.values(lotOf(stay)))) return done({ made: [stay.id], lot, same: true });
  draft.paths = lifted.paths;
  if (stay.opens >= at) list[i] = moved;
  else {
    moved.id = nextId(draft);
    moved.opens = at;
    list[i] = { ...stay, until: at };
    list.push(moved);
  }
  for (const tile of ways) layPath(draft.paths, tile, at);
  return done({ made: [moved.id], ways, lot });
}

/** What needs a path: the row in front of every ride, and the gate of every stall and of what stands beside a path. */
const needs = (state, but) => [
  ...liveRides(state).filter((ride) => ride !== but).flatMap((ride) => rideTiles(ride).row),
  ...liveThings(state).filter((thing) => thing !== but && thing.gate !== undefined).map((thing) => thing.gate),
];

/**
 * The bits of path that grew for something go with it: from their loose ends on, as long as nothing else needs them. What
 * the child drew a path on to is no loose end.
 */
export function liftGrown(draft, world, stay, at) {
  // Somebody may have to walk back over it still: then it waits for the morning (time.js).
  if (stay.opens < at) return;
  const mine = new Set((stay.grew ?? []).filter((tile) => draft.paths.get(tile)?.until === undefined && draft.paths.has(tile)));
  if (!mine.size) return;
  const needed = new Set(needs(draft, stay));
  const { path } = gridOf(draft, world);
  let gone;
  do {
    gone = [...mine].filter((tile) => !needed.has(tile) && beside(tile).filter((next) => path[next]).length < 2);
    for (const tile of gone) {
      path[tile] = 0;
      mine.delete(tile);
      liftPath(draft.paths, tile, at);
    }
  } while (gone.length);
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
  return done({ ways: grown });
}

export function unpath({ draft, world }, { tiles }, at) {
  const own = [...new Set(tiles)].filter((tile) => draft.paths.has(tile) && draft.paths.get(tile).until === undefined);
  if (!own.length) return no(tiles.some((tile) => world.road[tile]) ? 'last-road' : 'no-room');
  const needed = needs(draft);
  if (own.some((tile) => needed.includes(tile) && !world.road[tile])) return no('last-road');
  for (const tile of own) liftPath(draft.paths, tile, at);
  const net = gridOf(draft, world).network();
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
