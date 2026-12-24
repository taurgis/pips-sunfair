/**
 * @file Where the station comes: near the drawn line, along x, with a lot that is free, room behind it for the
 * brakes and room in front of it for a straight lift.
 */
import { PI, cos, length, nearest, sin } from './maths.js';
import { liftAt, liftLength } from './profile.js';
import { BEND_HIGH, BEND_LOW, HIGH, LEVEL_IN, RAIL, STATION, TOP_MIN, WALK } from './rules.js';

/** Where the rail of a station starts, and the way it goes. */
export const stationStart = ({ x, y, dir }) => ({ x: dir > 0 ? x : x + STATION, y: y + 1 });

/** The highest top that a straight lift from this station can reach, or 0. */
function fits(lot, field, wanted) {
  const from = stationStart(lot);
  const at = (s) => from.x + lot.dir * s;
  // the last straight tile and the station itself lie at the height of the station
  for (let s = -1; s <= STATION; s += 0.5) if (!field.clear(at(s), from.y, RAIL)) return 0;
  for (let top = wanted; top >= TOP_MIN - 1e-9; top -= 0.5) {
    let ok = true;
    const end = STATION + liftLength(top) + 1;
    for (let s = STATION; ok && s <= end; s += 0.25) ok = field.clear(at(s), from.y, liftAt(s, top) - 0.1);
    if (ok) return top;
  }
  return 0;
}

/**
 * How much is in the way of the bends at both ends of the straight: behind the station, where the ride comes
 * home, and beyond the top of the lift, where it turns. 0 is open ground.
 */
function cramped(lot, field) {
  const from = stationStart(lot);
  const beyond = STATION + liftLength(lot.top) + 1;
  let blocked = 0;
  for (let out = 1; out <= 7; out += 2) {
    for (let side = -4; side <= 4; side += 2) {
      if (!field.passable(from.x - lot.dir * (out + 1), from.y + side, 3)) blocked++;
      if (!field.passable(from.x + lot.dir * (beyond + out), from.y + side, 3)) blocked++;
    }
  }
  return blocked;
}

/** True when the track can turn right round behind the station and beyond the top of the lift, to one side each. */
function turns(lot, field) {
  const from = stationStart(lot);
  const r = lot.top > HIGH - 0.05 ? BEND_HIGH : BEND_LOW;
  const room = (u0, way, height, level) => [1, -1].some((side) => {
    for (let k = 1; k <= 6; k++) {
      const a = PI * k / 6;
      const x = from.x + lot.dir * (u0 + way * r * sin(a));
      const y = from.y + side * r * (1 - cos(a));
      // the first tiles behind the station are where the train comes home, level with it
      if (!(r * a <= level ? field.clear(x, y, RAIL) : field.passable(x, y, height))) return false;
    }
    return true;
  });
  return room(-1, -1, WALK, LEVEL_IN - 1) && room(STATION + liftLength(lot.top) + 0.75, 1, lot.top, 0);
}

/** The free lot nearest to (x, y) for one way of driving, searched in rings. */
function lotNear(x, y, dir, field, wanted, most) {
  const x0 = nearest(x - STATION / 2);
  const y0 = nearest(y - 1);
  for (let r = 0; r <= most; r++) {
    for (let v = -r; v <= r; v++) {
      for (let u = -r; u <= r; u++) {
        if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue;
        const lot = { x: x0 + u, y: y0 + v, dir };
        if (!field.site.lot(lot.x, lot.y)) continue;
        const top = fits(lot, field, wanted);
        if (top && turns({ ...lot, top }, field)) return { ...lot, top, off: length(u, v) };
      }
    }
  }
  return null;
}

/**
 * The best places for a station along the line, best first. `from` is the place in the line where the ride starts.
 * `reach`: how many tiles beside the line a lot may be.
 */
export function stationsFor(line, field, wanted, reach, most = 6) {
  const n = line.length;
  const found = [];
  for (let i = 0; i < n; i += 4) {
    const a = line[(i + n - 3) % n];
    const b = line[(i + 3) % n];
    const tx = (b[0] - a[0]) / (length(b[0] - a[0], b[1] - a[1]) || 1);
    const along = Math.abs(tx);
    const dirs = along < 0.4 ? [1, -1] : [tx > 0 ? 1 : -1];
    // parts that go along x first: a station across the drawn line turns the whole track
    for (const dir of dirs) found.push({ i, dir, turn: (1 - along) * 7 });
  }
  found.sort((p, q) => p.turn - q.turn || p.i - q.i || p.dir - q.dir);
  const out = [];
  for (const c of found) {
    if (out.length >= most * 4) break;
    const lot = lotNear(line[c.i][0], line[c.i][1], c.dir, field, wanted, reach);
    if (!lot || out.some((o) => o.dir === lot.dir && Math.abs(o.x - lot.x) + Math.abs(o.y - lot.y) < 4)) continue;
    out.push({ ...lot, from: c.i, score: c.turn + lot.off + (wanted - lot.top) * 2 + cramped(lot, field) * 0.5 });
  }
  out.sort((p, q) => p.score - q.score || p.from - q.from);
  return out.slice(0, most);
}
