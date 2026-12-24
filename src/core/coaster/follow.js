/**
 * @file Starting from the child's own line: where along it the station can lie, and the way round that follows
 * from it. The station is the only piece that has to be straight; the lift may follow a wide bend.
 */
import { length, nearest } from './maths.js';
import { liftAt } from './profile.js';
import { AFTER, BEFORE, GAP, settle } from './shape.js';
import { stationStart } from './station.js';
import { RAIL, SIZE, STATION } from './rules.js';

export const BAND = 0.5; // tiles between two places of the line
const SPAN = nearest(STATION / BAND); // places of the line under the station
const FROM = -10; // the places before and after the middle of the station that the whole straight takes
const TO = 8;
const REACH = 7; // how far from the line a lot may be
const PLACES = 12; // how many places for a station are tried
const LOOKED = 16; // of how many that are looked at
const WIDE = 4.6; // two pieces running against each other are this far apart, so that a bend fits between
const APART = 4; // tiles along the line before two places count as two pieces
const TURN = 3.5; // tiles across the station that a turn at its end needs
const SIDEWAYS = 24; // places of the line after which the side it goes to is looked at
const AROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
const DRAWS = 24; // how often the line is drawn inland
const INLAND = 0.7; // tiles that the line keeps from the sea, closed land and tall things
const DRY = 3; // height at which a rail passes over paths and low things
const CROWDED = 6; // what a place costs for every piece of the line beside it that has no room
const JOIN = 12; // tiles over which the line leaves the way of the station
const BLEND = 12; // tiles over which the line bends to meet the station
const RUN_IN = 5; // tiles of level ground behind the station, for the train to come home on
const AHEAD = 3; // and of room beyond the straight, for the lift to go on
const SKIP = 1; // tiles of the line left out beside the straight, for the chain to join it

/**
 * Opens what is too narrow to turn in: two pieces that run against each other, as the two sides of a sharp
 * point do, are moved apart until the track can turn round between them.
 */
function widen(ring) {
  const n = ring.length;
  let out = ring;
  for (let pass = 0; pass < 24; pass++) {
    const along = out.map((_, i) => {
      const a = out[(i + n - 2) % n];
      const b = out[(i + 2) % n];
      const l = length(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    });
    const push = out.map(() => [0, 0]);
    let narrow = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (Math.min(Math.abs(i - j), n - Math.abs(i - j)) < APART / BAND || along[i][0] * along[j][0] + along[i][1] * along[j][1] > -0.8) continue;
        const dx = out[i][0] - out[j][0];
        const dy = out[i][1] - out[j][1];
        const d = length(dx, dy);
        if (d >= WIDE) continue;
        narrow++;
        const side = dx * -along[i][1] + dy * along[i][0] >= 0 ? 1 : -1;
        const step = (WIDE - d) * 0.06;
        push[i][0] -= along[i][1] * side * step;
        push[i][1] += along[i][0] * side * step;
      }
    }
    if (!narrow) break;
    // smoothed, so that the pieces move as a whole and no teeth come of it
    out = out.map((p, i) => {
      let x = 0;
      let y = 0;
      for (let d = -4; d <= 4; d++) {
        const q = push[(i + d + n) % n];
        x += q[0] * (5 - Math.abs(d)) / 25;
        y += q[1] * (5 - Math.abs(d)) / 25;
      }
      return [p[0] + Math.max(-0.4, Math.min(0.4, x)), p[1] + Math.max(-0.4, Math.min(0.4, y))];
    });
  }
  return out;
}

/** A closed line as places `BAND` apart, its wrinkles taken out; `calm` says how thoroughly. */
export function band(line, calm = 3) {
  const sums = [0];
  for (let i = 1; i <= line.length; i++) {
    const [a, b] = [line[i - 1], line[i % line.length]];
    sums.push(sums[i - 1] + length(b[0] - a[0], b[1] - a[1]));
  }
  const count = Math.max(16, nearest(sums[line.length] / BAND));
  let out = [];
  let at = 0;
  for (let k = 0; k < count; k++) {
    const s = sums[line.length] * k / count;
    while (at < line.length - 1 && sums[at + 1] < s) at++;
    const [a, b] = [line[at], line[(at + 1) % line.length]];
    const f = (s - sums[at]) / (sums[at + 1] - sums[at] || 1);
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  for (let pass = 0; pass < calm; pass++) {
    out = out.map((_, i) => {
      let x = 0;
      let y = 0;
      for (let d = -3; d <= 3; d++) {
        const p = out[(i + d + count) % count];
        x += p[0];
        y += p[1];
      }
      return [x / 7, y / 7];
    });
  }
  return widen(out);
}

/** The line with what lies over the sea or closed land brought to the nearest ground where a rail can be. */
function ashore(ring, field, shores) {
  const near = shores(DRY);
  const n = ring.length;
  let out = ring;
  for (let pass = 0; pass < DRAWS; pass++) {
    let moved = 0;
    const push = out.map((p) => {
      // dry ground all round, so that the track keeps clear of the steps of the coast
      if (AROUND.every(([u, v]) => field.clear(p[0] + u * INLAND, p[1] + v * INLAND, DRY))) return [0, 0];
      const t = near[Math.min(SIZE - 1, Math.max(0, Math.floor(p[1]))) * SIZE + Math.min(SIZE - 1, Math.max(0, Math.floor(p[0])))];
      let x = 0;
      let y = 0;
      for (const [u, v] of AROUND) {
        if (field.clear(p[0] + u * INLAND, p[1] + v * INLAND, DRY)) continue;
        x -= u;
        y -= v;
      }
      if (!x && !y && t >= 0) [x, y] = [t % SIZE + 0.5 - p[0], Math.floor(t / SIZE) + 0.5 - p[1]];
      const far = length(x, y) || 1;
      moved++;
      return [x / far * 0.3, y / far * 0.3];
    });
    if (!moved) break;
    // the push is spread along the line, so that it moves as a whole and takes no print of the coast
    out = out.map((p, i) => {
      let x = 0;
      let y = 0;
      for (let d = -6; d <= 6; d++) {
        const q = push[(i + d + n) % n];
        x += q[0] * (7 - Math.abs(d)) / 30;
        y += q[1] * (7 - Math.abs(d)) / 30;
      }
      return [p[0] + x, p[1] + y];
    });
  }
  return out;
}

/**
 * True when the track has room to turn beyond both ends of the straight, to the side the line goes on there.
 * `sides`: the side after the station and before it, 1 or -1 across it; without them any side will do.
 */
function turns(lot, field, sides) {
  const from = stationStart(lot);
  const room = (s, side, height) => field.clear(from.x + lot.dir * s, from.y + side * TURN, height);
  const ahead = (side) => room(AFTER + 2, side, 2.5) && room(AFTER, side * 0.4, 2);
  const behind = (side) => room(-BEFORE - 2, side, 1.5) && room(-BEFORE - 2, side * 0.4, 1.5) && room(-BEFORE, side * 0.4, RAIL);
  if (sides) return ahead(sides[0]) && behind(sides[1]);
  return (ahead(1) || ahead(-1)) && (behind(1) || behind(-1));
}

/** True when station, run-in and the foot of the lift have room. */
function fits(lot, field, top, [behind, ahead]) {
  const from = stationStart(lot);
  field.setHome(lot);
  let ok = true;
  for (let s = -behind; ok && s <= AFTER + ahead; s += 0.5) {
    const height = s <= STATION ? RAIL : liftAt(Math.min(s, AFTER), top) - 0.1;
    for (const side of s <= STATION || !ahead ? [0] : [-0.5, 0, 0.5]) ok &&= field.clear(from.x + lot.dir * s, from.y + side, height);
  }
  field.setHome(null);
  return ok;
}

/** How much of the line just before and after the station has no room for the climb or the way home. */
function crowded(ring, i, turn, lot, field, top) {
  const n = ring.length;
  const at = (k) => ring[((i + turn * k) % n + n) % n];
  const from = stationStart(lot);
  const dx = from.x + lot.dir * STATION / 2 - at(0)[0];
  const dy = from.y - at(0)[1];
  let taken = 0;
  field.setHome(lot);
  for (let k = 10; k <= 28; k += 2) {
    const [ahead, behind] = [at(k), at(-k)];
    if (!field.clear(ahead[0] + dx, ahead[1] + dy, liftAt(k * BAND + STATION / 2, top) - 0.1)) taken++;
    if (!field.clear(behind[0] + dx, behind[1] + dy, RAIL + 0.3 * Math.max(0, k * BAND - 6))) taken++;
  }
  field.setHome(null);
  return taken;
}

/** The free lot nearest to where the station is wanted, searched in rings, or null. */
function lotNear(x, y, dir, field, top, sides, room) {
  const x0 = nearest(x - STATION / 2);
  const y0 = nearest(y - 1);
  for (let r = 0; r <= REACH; r++) {
    for (let v = -r; v <= r; v++) {
      for (let u = -r; u <= r; u++) {
        if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue;
        const lot = { x: x0 + u, y: y0 + v, dir };
        if (field.site.lot(lot.x, lot.y) && fits(lot, field, top, room) && turns(lot, field, sides)) return lot;
      }
    }
  }
  return null;
}

/** The stretches of the line that could hold a station, the best first: along x and straight, with free ground. */
function stretches(ring, field) {
  const n = ring.length;
  const found = [];
  for (let i = 0; i < n; i += 2) {
    // the whole straight, run-in and start of the lift included, lies along this piece of the line
    const at = (k) => ring[(i + k + n) % n];
    const a = at(FROM);
    const b = at(TO);
    const long = length(b[0] - a[0], b[1] - a[1]) || 1;
    const along = Math.abs(b[0] - a[0]) / long;
    if (along < 0.6) continue;
    let off = 0;
    let taken = 0;
    for (let k = FROM; k <= TO; k++) {
      const p = at(k);
      off = Math.max(off, Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / long);
      // the run-in and the station lie on grass, or the line has to move
      if (k % 2 === 0 && k <= SPAN / 2 && !field.clear(p[0], p[1], RAIL)) taken++;
    }
    // a line that doubles back within the piece cannot hold a straight at all
    const folded = (TO - FROM) * BAND > long * 1.5 ? 20 : 0;
    found.push({ i, dir: b[0] > a[0] ? 1 : -1, score: (1 - along) * 12 + off * 2 + taken * 0.5 + folded });
  }
  return found.sort((p, q) => p.score - q.score || p.i - q.i);
}

/**
 * Places for a station along the line: straight stretches with a free lot close by, the best first. Each is
 * looked at both ways: driven the way the line runs (`turn` 1) and against it, with the climb on the other side.
 */
function places(ring, field, top, strict) {
  const n = ring.length;
  const found = [];
  for (const { i, dir, score } of stretches(ring, field)) {
    if (found.length >= LOOKED) break;
    if (found.some((u) => Math.min(Math.abs(u.i - i), n - Math.abs(u.i - i)) < 14)) continue;
    const mid = ring[i % n];
    for (const turn of [1, -1]) {
      // to which side of the station the line goes on, a dozen tiles further, and from which side it comes
      const side = (k) => ring[((i + turn * k) % n + n) % n][1] >= mid[1] ? 1 : -1;
      const sides = strict ? [side(SIDEWAYS), side(-SIDEWAYS)] : null;
      const lot = lotNear(mid[0], mid[1], dir * turn, field, top, sides, strict ? [RUN_IN, AHEAD] : [BEFORE, 0]);
      // a station that lies off the line bends the shape
      if (!lot) continue;
      const off = length(lot.x + STATION / 2 - mid[0], lot.y + 1 - mid[1]);
      found.push({ i, turn, lot, score: score + off * 1.5 + crowded(ring, i, turn, lot, field, top) * CROWDED });
    }
  }
  return found.sort((p, q) => p.score - q.score || p.i - q.i || q.turn - p.turn).slice(0, PLACES);
}

/**
 * The ways round that follow the line, the likeliest first. Each: the station with the height of its first
 * hill, and `way(top)`, the places of the round from the start of the station, or null.
 * @param {number[][]} ring the line, as `band` gives it
 * @yields {{station: {x: number, y: number, dir: 1|-1, top: number}, way: (top: number) => number[][]|null}}
 */
export function* following(drawn, field, top, shores) {
  field.setHome(null);
  const ring = ashore(drawn, field, shores);
  // where no place has all the room that one likes, the straight alone will do
  let found = places(ring, field, top, true);
  if (!found.length) found = places(ring, field, top, false);
  for (const { i, turn, lot } of found) {
    const station = { ...lot, top };
    yield { station, way: (high) => round(ring, i, turn, station, high, field, shores) };
  }
}

/** The line driven from the middle of one stretch, moved onto the station and settled. */
function round(ring, middle, turn, station, top, field, shores) {
  const n = ring.length;
  const from = stationStart(station);
  const at = (k) => ring[((middle + turn * k) % n + n) % n];
  const dx = from.x + station.dir * STATION / 2 - at(0)[0];
  const dy = from.y - at(0)[1];
  const head = [];
  for (let s = -BEFORE; s <= AFTER + 0.001; s += GAP) head.push([from.x + station.dir * s, from.y]);
  const way = [];
  const first = Math.ceil((AFTER - STATION / 2 + SKIP) / BAND);
  const last = n - Math.ceil((BEFORE + STATION / 2 + SKIP) / BAND);
  for (let k = first; k <= last; k++) {
    const gone = Math.min(k, n - k) * BAND;
    const t = Math.max(0, Math.min(1, (BLEND - gone) / (BLEND - 4)));
    const w = t * t * (3 - 2 * t);
    const p = at(k);
    // out of the station the track leaves straight on, and into it it comes straight: the line takes over bit by bit
    const ahead = k < n / 2;
    const beyond = gone - STATION / 2 - (ahead ? AFTER - STATION : BEFORE);
    const own = Math.max(0, Math.min(1, beyond / JOIN));
    const v = own * own * (3 - 2 * own);
    const s = station.dir * (ahead ? STATION / 2 + gone : STATION / 2 - gone);
    way.push([(from.x + s) * (1 - v) + (p[0] + dx * w) * v, from.y * (1 - v) + (p[1] + dy * w) * v]);
  }
  if (way.length < 16) return null;
  field.setHome(station);
  return settle(head, way, top, field, shores);
}
