/**
 * @file What a worked-out day is held against (docs/architecture.md section 3): nobody closer to anybody
 * than a body, nobody inside anything, nobody further than a step from a tick before, nobody overtaking in
 * a line, and nothing different before a change. Every count here has to be zero.
 *
 * Rides and stalls are held by their footprint, not yet by their real outlines.
 */
import { RIDES, THINGS, WILD, turnPoint } from '../../src/shared/catalog/index.js';
import { DEEP } from '../../src/shared/animals.js';
import { N } from '../../src/shared/iso.js';
import { CAR, ENGINE, readTrain, trainAt } from '../../src/core/train/index.js';
import { lotOf } from '../../src/core/park/stays.js';
import { standingWild } from '../../src/core/park/wild.js';
import { worldOf } from '../../src/core/world/index.js';

/**
 * Two bodies nearer than this touch (a body is 0.30). Two who stand one behind the other, in a line or at a
 * counter, are held to how deep their animals are.
 */
const NEAR = 0.295;
const SLACK = 0.005;
const DAY = 1200;
const ROOM = N * 2;

/** Between which ticks each visitor is there at all, so that nobody is asked for who is not, and how deep it is. */
function stays(plan) {
  return Array.from({ length: plan.count }, (_, n) => {
    const { legs, animal } = plan.visitor(n);
    return legs.length ? [legs[0].from, legs[legs.length - 1].to, DEEP[animal]] : [1, 0, 0];
  });
}

/**
 * Whether visitor n stands in a line or at a counter, where one is behind the other: behind along y at a stall that looks
 * south or north, along x (`stall-x`) at one that looks east or west.
 */
function order(plan, n, t, at, later) {
  if (at.doing === 'queue') return 'queue';
  if (at.doing !== 'stall' || !plan.where(n, t + 0.25, later)) return null;
  if (later.x !== at.x || later.y !== at.y) return null;
  return Math.round(at.turn * 4) & 1 ? 'stall' : 'stall-x';
}

/** Everybody who is there at tick t and not on a ride, as [x, y, number, friend's thing]. */
function bodiesAt(plan, there, t, out, list, later) {
  list.length = 0;
  for (let n = 0; n < plan.count; n++) {
    const [from, to, deep] = there[n];
    if (t < from || t > to || !plan.where(n, t, out) || out.doing === 'ride' || out.doing === 'train') continue;
    list.push({ x: out.x, y: out.y, n, at: -1, order: order(plan, n, t, out, later), deep, doing: out.doing });
  }
  plan.friends.forEach((friend, n) => {
    if (plan.friendAt(n, t, out)) list.push({ x: out.x, y: out.y, n: plan.count + n, at: friend.at });
  });
  /* The ducklings that cross a path walk in the day like everybody (core/day/passers.js). */
  for (let n = 0; n < (plan.passers ?? 0); n++) {
    if (plan.passerAt(n, t, out)) list.push({ x: out.x, y: out.y, n: plan.count + plan.friends.length + 1 + n, at: -1 });
  }
  /* Pip is the last. He sees to the bins, so he may stand on a bin's tile. */
  if (plan.pip?.(t, out)) list.push({ x: out.x, y: out.y, n: plan.count + plan.friends.length, at: 'bins' });
  return list;
}

/** Somebody so near beside the middle of a train, or ahead of its end, touches it: half a body, beside also half its width. */
const BESIDE = 0.5;
const AHEAD = 0.14;

/** Each train of the day, with where it is at tick t written into `at`. */
function trainsOf(plan) {
  const paths = new Set(plan.input.paths.map(([tile]) => tile));
  const { road } = worldOf(plan.input.island);
  return (plan.input.trains ?? []).flatMap((train) => {
    const day = plan.train(train.id);
    return day ? [{ rails: readTrain(train, { has: (tile) => paths.has(tile) || Boolean(road[tile]) }), day, at: {} }] : [];
  });
}

/** Whether a body is in the engine or a basket. Beside a train that stands, people get on and off. */
function struck(trains, body, t) {
  return trains.some(({ rails, day, at }) => {
    const found = trainAt(rails, day, t, at);
    if (!found || (found.stop >= 0 && body.doing === 'platform')) return false;
    return found.parts.some(({ x, y, dx, dy }, p) => {
      const half = (p ? CAR : ENGINE) / 2;
      return Math.abs((body.x - x) * dx + (body.y - y) * dy) < half + AHEAD && Math.abs((body.y - y) * dx - (body.x - x) * dy) < BESIDE;
    });
  });
}

/** What nobody may be inside of: boxes and rounds, each with the ticks for which it is there. */
function obstacles(plan) {
  const { input } = plan;
  const boxes = [];
  const rounds = [];
  const box = (x0, y0, x1, y1, [from, to], own, what) => boxes.push({ x0, y0, x1, y1, from, to, own, what });
  /** A box of a lot of w by h as it looks south, turned the way that what stands there looks. */
  const turned = ([x0, y0, x1, y1], w, h, stay, corner) => {
    const [ax, ay] = turnPoint([x0, y0], w, h, stay.face);
    const [bx, by] = turnPoint([x1, y1], w, h, stay.face);
    return /** @type {const} */ ([corner.x + Math.min(ax, bx), corner.y + Math.min(ay, by), corner.x + Math.max(ax, bx), corner.y + Math.max(ay, by)]);
  };
  for (const ride of input.rides) {
    const { w, h, front } = RIDES[ride.kind];
    box(...turned([0, 0, w, front - 0.01], w, h, ride, ride), plan.stands(ride.id), -2, ride.kind);
  }
  for (const thing of input.things) {
    if (thing.kind === 'bench') continue;
    const stall = Boolean(THINGS[thing.kind]?.serves);
    const own = thing.kind === 'bin' ? 'bins' : stall ? thing.id : -2;
    const deep = THINGS[thing.kind]?.friend ? 2 : 1;
    box(...turned([0.01, 0.01, 0.99, stall ? 0.9 : 0.99], 1, deep, thing, lotOf(thing)), plan.stands(thing.id), own, thing.kind);
  }
  for (const tree of standingWild(worldOf(input.island), input)) {
    rounds.push({ x: tree.x, y: tree.y, r: WILD[tree.kind].wide + 0.1, to: tree.until ?? DAY + 1, what: `wild ${tree.kind}` });
  }
  return { boxes, rounds };
}

/** Adds a finding, keeping the first few as examples. */
const note = (found, key, example) => {
  found[key]++;
  if (found.examples.length < 8) found.examples.push(`${key}: ${example}`);
};

/**
 * From tick `first` on: what came before a change is the same as before it, and was measured then.
 * @returns {{ looks: number, near: number, inside: number, step: number, line: number, closest: number, examples: string[] }}
 */
export function measure(plan, first = 0, last = DAY) {
  const found = { looks: 0, near: 0, inside: 0, step: 0, line: 0, closest: 9, examples: /** @type {string[]} */ ([]) };
  const out = /** @type {any} */ ({});
  const later = /** @type {any} */ ({});
  const { boxes, rounds } = obstacles(plan);
  const head = new Int32Array(ROOM * ROOM).fill(-1);
  const next = new Int32Array(plan.count + plan.friends.length + 1 + (plan.passers ?? 0));
  const used = [];
  const list = [];
  const was = new Map();
  const there = stays(plan);
  const trains = trainsOf(plan);
  for (let q = first * 4; q <= last * 4; q++) {
    const t = q / 4;
    bodiesAt(plan, there, t, out, list, later);
    found.looks += list.length;
    list.forEach((body, i) => {
      const cx = Math.floor(body.x * 2);
      const cy = Math.floor(body.y * 2);
      for (let v = cy - 1; v <= cy + 1; v++) {
        for (let u = cx - 1; u <= cx + 1; u++) {
          for (let j = head[v * ROOM + u]; j >= 0; j = next[j]) {
            const other = list[j];
            const dx = body.x - other.x;
            const dy = body.y - other.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < found.closest) found.closest = d;
            const behind = body.order && body.order === other.order && (body.order === 'queue' || Math.abs(body.order === 'stall-x' ? dy : dx) < 0.3);
            const least = behind ? (body.deep + other.deep) / 2 - SLACK : NEAR;
            if (d < least) note(found, 'near', `${body.n} and ${other.n} at ${t}, ${d.toFixed(3)} apart at ${body.x.toFixed(2)},${body.y.toFixed(2)}`);
          }
        }
      }
      const at = cy * ROOM + cx;
      next[i] = head[at];
      head[at] = i;
      used.push(at);
    });
    for (const at of used) head[at] = -1;
    used.length = 0;
    for (const body of list) if (struck(trains, body, t)) note(found, 'inside', `${body.n} at ${t} in a train at ${body.x.toFixed(2)},${body.y.toFixed(2)}`);
    if (q % 4) continue;
    for (const body of list) {
      for (const b of boxes) {
        if (body.x > b.x0 && body.x < b.x1 && body.y > b.y0 && body.y < b.y1 && t >= b.from && t <= b.to && body.at !== b.own) {
          note(found, 'inside', `${body.n} at ${t} in ${b.what} at ${body.x.toFixed(2)},${body.y.toFixed(2)}`);
        }
      }
      for (const r of rounds) {
        if ((body.x - r.x) * (body.x - r.x) + (body.y - r.y) * (body.y - r.y) < r.r * r.r && t < r.to) note(found, 'inside', `${body.n} at ${t} in ${r.what}`);
      }
      const before = was.get(body.n);
      if (before && before.t === t - 1) {
        const far = Math.sqrt((body.x - before.x) * (body.x - before.x) + (body.y - before.y) * (body.y - before.y));
        if (far > 0.501) note(found, 'step', `${body.n} at ${t}, ${far.toFixed(2)}`);
      }
      was.set(body.n, { t, x: body.x, y: body.y });
    }
  }
  overtaking(plan, found);
  return found;
}

/** Who joined a line first gets on first. */
function overtaking(plan, found) {
  const lines = new Map();
  for (let n = 0; n < plan.count; n++) {
    const { legs } = plan.visitor(n);
    legs.forEach((leg, i) => {
      if (leg.kind !== 'queue' || !leg.steps || legs[i + 1]?.kind !== 'ride') return;
      const list = lines.get(leg.at) ?? [];
      list.push({ n, joined: leg.steps[0][0], boarded: legs[i + 1].round });
      lines.set(leg.at, list);
    });
  }
  for (const list of lines.values()) {
    list.sort((a, b) => a.joined - b.joined);
    for (let i = 1; i < list.length; i++) {
      if (list[i].boarded < list[i - 1].boarded) note(found, 'line', `${list[i].n} got on before ${list[i - 1].n}`);
    }
  }
}

/**
 * How often anybody is somewhere else up to tick `until` in two plans, or does something else before it. At
 * the tick of the change itself somebody may already think again, but stands where they would have stood.
 */
export function changedBefore(then, now, until, examples = []) {
  const a = /** @type {any} */ ({});
  const b = /** @type {any} */ ({});
  let count = 0;
  /* A rider's place is the train's. At the tick of the change one of the two may be standing up already, in the seat. */
  const aboard = (one, two) => one.doing === 'train' || two.doing === 'train';
  const differ = (one, two, t) => Boolean(one) !== Boolean(two) || (one && (((t < until || !aboard(one, two)) && (one.x !== two.x || one.y !== two.y))
    || (t < until && (one.doing !== two.doing || one.why !== two.why || one.mood !== two.mood || one.seat !== two.seat))));
  const bodies = Math.max(then.count, now.count);
  const friends = Math.min(then.friends.length, now.friends.length);
  for (let t = 0; t <= until; t++) {
    for (let n = 0; n < bodies; n++) {
      if (differ(then.where(n, t, a), now.where(n, t, b), t)) {
        count++;
        if (examples.length < 8) examples.push(`changed: visitor ${n} at ${t}`);
      }
    }
    for (let n = 0; n < friends; n++) {
      if (differ(then.friendAt(n, t, a), now.friendAt(n, t, b), t)) count++;
    }
    for (let n = 0; n < Math.max(then.passers ?? 0, now.passers ?? 0); n++) {
      /* At the tick of the change the ducklings may be gone already: it may have been put down on them. */
      if (t < until && differ(then.passerAt?.(n, t, a), now.passerAt?.(n, t, b), t)) count++;
    }
    if (differ(then.pip?.(t, a), now.pip?.(t, b), t)) {
      count++;
      if (examples.length < 8) examples.push(`changed: Pip at ${t}`);
    }
  }
  return count;
}
