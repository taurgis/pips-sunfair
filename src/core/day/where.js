/** @file Where a body is between two ticks, read from the packed day into a given object, so that it makes no garbage. */
import { RIDES, specOf, turnHeading } from '../../shared/catalog/index.js';
import { xOf, yOf } from './cells.js';
import { BODY, KEY, KINDS, LEG, MOODS, WHYS } from './words.js';

/** How high a platform is, in tiles. */
const DECK = 0.12;

/** 0 to 1 round: 0 looks to +x, 0.25 to +y. Even enough for looking, and the same everywhere. */
function turnOf(dx, dy) {
  const sum = Math.abs(dx) + Math.abs(dy);
  if (dy >= 0) return (dx >= 0 ? dy / sum : 1 - dx / sum) / 4 % 1;
  return (dx < 0 ? 2 - dy / sum : 3 + dx / sum) / 4;
}

export function createReader(data) {
  const { table, legs, keys, cells, walked, steps, moods } = data;
  /** The middle of each ride, for who stands to look at one. */
  const middles = new Map(data.input.rides.map((ride) => {
    const lies = RIDES[ride.kind] && specOf(ride);
    return [ride.id, [ride.x + (lies?.cx ?? 0), ride.y + (lies?.cy ?? 0)]];
  }));
  /** The way each stall looks, for who stands at one. */
  const faces = new Map(data.input.things.map((thing) => [thing.id, thing.face]));

  /** Does somebody who walks stand a moment just now, to look or to sweep? */
  function pause(row, t, out) {
    let code = -1;
    for (let s = legs[row + 11]; s < legs[row + 11] + legs[row + 12] && steps[s * 2] <= t; s++) code = steps[s * 2 + 1];
    if (code === -1) return;
    out.doing = code === -2 ? 'sweep' : code === -3 ? 'play' : 'look';
    const mid = middles.get(code);
    if (mid) out.turn = turnOf(mid[0] - out.x, mid[1] - out.y);
  }

  /** The row of the leg that body n is in at tick t, or -1. */
  function legAt(n, t) {
    const first = table[n * BODY + 4];
    let low = first;
    let high = first + table[n * BODY + 5] - 1;
    if (high < low || t < legs[low * LEG + 1] || t > legs[high * LEG + 2]) return -1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (legs[middle * LEG + 1] <= t) low = middle;
      else high = middle - 1;
    }
    return low * LEG;
  }

  function onPath(row, t, out) {
    const start = legs[row + 9];
    const last = start + legs[row + 10] - 1;
    const i = Math.min(last, start + Math.floor(t) - legs[row + 1]);
    const j = Math.min(last, i + 1);
    const k = t - Math.floor(t);
    const ax = xOf(cells[i]);
    const ay = yOf(cells[i]);
    const dx = xOf(cells[j]) - ax;
    const dy = yOf(cells[j]) - ay;
    out.x = ax + dx * k;
    out.y = ay + dy * k;
    out.far = (walked[i] + (walked[j] - walked[i]) * k) / 2;
    if (dx || dy) {
      out.turn = turnOf(dx, dy);
      return;
    }
    for (let m = i - 1; m >= start; m--) {
      if (cells[m] !== cells[i]) {
        out.turn = turnOf(ax - xOf(cells[m]), ay - yOf(cells[m]));
        return;
      }
    }
  }

  function offPath(row, t, out) {
    const first = legs[row + 7];
    const count = legs[row + 8];
    let low = first;
    let high = first + count - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (keys[middle * KEY] <= t) low = middle;
      else high = middle - 1;
    }
    const a = low * KEY;
    const b = low + 1 < first + count ? a + KEY : a;
    const span = keys[b] - keys[a];
    const k = span > 0 ? Math.max(0, Math.min(1, (t - keys[a]) / span)) : 0;
    const dx = keys[b + 1] - keys[a + 1];
    const dy = keys[b + 2] - keys[a + 2];
    out.x = keys[a + 1] + dx * k;
    out.y = keys[a + 2] + dy * k;
    out.far = keys[a + 3] + (keys[b + 3] - keys[a + 3]) * k;
    if (dx * dx + dy * dy > 0.000001) {
      out.turn = turnOf(dx, dy);
      return true;
    }
    for (let m = a - KEY; m >= first * KEY; m -= KEY) {
      const bx = keys[a + 1] - keys[m + 1];
      const by = keys[a + 2] - keys[m + 2];
      if (bx * bx + by * by > 0.000001) {
        out.turn = turnOf(bx, by);
        break;
      }
    }
    return false;
  }

  function moodAt(n, t) {
    const first = table[n * BODY + 6];
    let found = null;
    for (let i = first; i < first + table[n * BODY + 7]; i++) {
      if (moods[i * 3] <= t && t < moods[i * 3 + 1]) {
        const mood = MOODS[moods[i * 3 + 2]];
        if (!found || mood !== 'glad') found = mood;
      }
    }
    return found;
  }

  /** @param {import('../../contracts.js').Whereabouts} out */
  return function where(n, t, out) {
    const row = legAt(n, t);
    if (row < 0) return null;
    const kind = KINDS[legs[row]];
    const from = legs[row + 1];
    const to = legs[row + 2];
    out.doing = /** @type {import('../../contracts.js').LegKind} */ (kind);
    out.k = to > from ? Math.min(1, (t - from) / (to - from)) : 1;
    out.why = legs[row + 3] < 0 ? null : /** @type {import('../../contracts.js').Why} */ (WHYS[legs[row + 3]]);
    out.mood = /** @type {import('../../contracts.js').Whereabouts['mood']} */ (moodAt(n, t));
    out.ride = kind === 'ride' || kind === 'train' ? legs[row + 4] : -1;
    out.seat = kind === 'ride' || kind === 'train' ? legs[row + 6] : -1;
    out.round = kind === 'ride' ? legs[row + 5] : -1;
    out.turn = 0;
    out.height = kind === 'platform' ? DECK : 0;
    if (legs[row + 10] && t >= legs[row + 13]) onPath(row, t, out);
    else {
      const moving = offPath(row, t, out);
      if (!moving && kind === 'stall') out.turn = turnHeading(0.75, faces.get(legs[row + 4]));
      else if (!moving && kind === 'sit') out.turn = (out.turn + 0.5) % 1;
    }
    if (kind === 'walk' && legs[row + 12]) pause(row, t, out);
    return out;
  };
}
