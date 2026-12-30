/**
 * @file The friends of Pip at their stalls, and everything of a stall that moves: the gate that lets a friend through,
 * the shutter, the lamps, steam and bubbles, the turning cone, the doors of the toilet, and what is handed over. The
 * stalls themselves stand still and are put by whoever draws the things (their frame `e`). The friends who have no
 * stall that day walk about with a broom. All of it follows from the day and the tick, so it is right with the sun
 * going back too. A stall that looks another way is worked out as one that looks south, and then turned.
 */
import { THINGS, turnDir } from '../../shared/catalog/index.js';
import { N, xyOf } from '../../shared/iso.js';
import { firstDay } from '../../core/day/needs.js';
import { FIRST_DAY_SERVE, SERVE } from '../../core/day/rules.js';
import { WALK } from './looks.js';

/** A day, in ticks (core/day/constants.js). */
const T = 1200;
/** What a friend hands over, by the kind of stall: a frame of `carried`. */
export const HANDED = Object.freeze({ icecream: 'cone', chips: 'chips', drinks: 'cup' });
/** The places at a counter in the order of `Leg.place` (core/day/stalls.js): which side, and where from the middle. */
const PLACES = [['l', -0.35], ['r', 0.35], ['m', 0]];
/** What is heard when somebody gets what they came for. */
const SOUNDS = { icecream: 'icecream', chips: 'chips', drinks: 'drink', toilet: 'flush' };
/** How far a friend turns to each side (art/models/friends/friends.js). */
const SIDE_TURN = { l: -0.097, m: 0, r: 0.097 };
/** Where the paws are in each step of serving: height, and how far ahead of the friend (art/models/friends/poses.js). */
export const PAWS = Object.freeze({
  r: [0.315, 0.15], rd: [0.278, 0.14], d: [0.24, 0.13], s: [0.265, 0.135], ro: [0.333, 0.183], o: [0.35, 0.215],
});
/**
 * A friend at the counter is drawn this much further back than the day has them: a head that bends down would
 * otherwise reach through the counter. It grows as they come up to their place, so that nothing jumps.
 */
export const STAND_BACK = 0.07;
/** The short ones step up behind the counter, or their nose lies on its edge: with this all six look over it alike. */
export const STEP_UP = Object.freeze({ rabbit: 0, hedgehog: 0.03, penguin: 0, mouse: 0.035, mole: 0.06, duck: 0 });
/** Below the paws stands the bottom of what they hold. */
const GRIP = 0.085;
/** Where who buys holds what they got: how high, to the right of them as the viewer sees it, and a little ahead. */
const BUYER = { up: 0.17, aside: 0.15, ahead: 0.03 };
/** Where the tip of the turning cone stands. */
const CONE_TIP = 1.47;
/** So many ticks one stroke of the broom lasts, and so many with less movement. */
const STROKE = 2;
const CALM_STROKE = 8;
/** So long without anybody, and a friend yawns: it tells that this friend may move (docs/behaviour.md section 7). */
const BORED = 100;

/** Where a point lies that a stall which looks south has at (dx, dy) from its middle. @returns {[number, number]} */
function turnedTo(stall, dx, dy) {
  const [x, y] = turnDir([dx, dy], stall.face);
  return [stall.x + x, stall.y + y];
}

const smooth = (k) => {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
};

/** The frame of the bench for the side that its path is on: `gate` as `Thing.gate`, below when it says nothing. */
export function benchFrame(thing) {
  const d = (thing.gate ?? thing.tile + N) - thing.tile;
  return d === 1 ? 'w1' : d === -N ? 'w2' : d === -1 ? 'w3' : 'e';
}

/** What a bin does when it takes something, a quarter of a second each. */
const BITE = ['open', 'bite', 'chew0', 'chew1', 'chew0', 'chew1'];

/** The picture of a bin at a moment: now and then it opens, takes a bite, chews twice and blinks. */
export function binFrame(seconds, calm, tile = 0) {
  if (calm) return 'e';
  const k = (seconds + (tile % 17) * 0.9) % 14;
  if (k < 1.5) return BITE[Math.floor(k * 4)];
  return k % 4.7 > 4.5 ? 'blink' : 'e';
}

/** The drops that the edge of a shelter sheds, in rain. */
export const shelterDrips = (seconds, calm) => `drip${calm ? 0 : Math.floor(seconds * 6) % 4}`;

/**
 * Who is served when. One friend serves one at a time, in the order in which the visitors are done; the hand over
 * ends with the visitor's leg, so that they walk off with it.
 */
function serving(plan, things) {
  /* So many ticks at the end of a stall's leg is somebody served. */
  const ticks = firstDay(plan.input) ? FIRST_DAY_SERVE : SERVE;
  const at = new Map(things.map((thing) => [thing.id, []]));
  for (let n = 0; n < plan.count; n++) {
    for (const leg of plan.visitor(n).legs) {
      if (leg.kind === 'stall') at.get(leg.at)?.push({ n, place: leg.place, from: leg.from, to: leg.to });
    }
  }
  for (const list of at.values()) {
    list.sort((a, b) => a.to - b.to);
    let free = 0;
    for (const serve of list) {
      serve.start = Math.min(serve.to - 4, Math.max(serve.from, serve.to - ticks, free));
      free = serve.to;
    }
  }
  return at;
}

/** The step of the friend's serving, `k` 0 to 1 through it, `ticks` long. */
export function stepOf(k, ticks) {
  if (k < 0.06) return 'h';
  if (k < 0.12) return 'r';
  if (k < 0.2) return 'rd';
  if (k < 0.48) return k < 0.28 || Math.floor((k * ticks) / 0.9) % 2 ? 'd' : 's';
  if (k < 0.55) return 'rd';
  if (k < 0.62) return 'r';
  if (k < 0.68) return 'ro';
  if (k < 0.86) return 'o';
  if (k < 0.91) return 'ro';
  return k < 0.96 ? 'r' : 'h';
}

/** A friend who waits: looks about now and then, and yawns when nobody has come for a long while. */
function idle(t, since, calm, seed) {
  const bored = t - since - BORED;
  if (bored >= 0) {
    const k = bored % 40;
    if (k < 5) return k < 1 || k >= 4 ? 'yawn.0' : 'yawn.1';
  }
  const k = (t + seed * 11) % 37;
  if (!calm && k < 6) return k < 3 ? 'look.0' : 'look.1';
  return 'stand.1';
}

const DOING = /** @type {import('../../contracts.js').LegKind} */ ('walk');
const spot = { x: 0, y: 0, turn: 0, far: 0, doing: DOING, k: 0, why: null, mood: null, ride: -1, seat: -1, round: -1 };
const before = { ...spot };

/**
 * @param {import('../../contracts.js').DayPlan} plan
 * @param {(thing: import('../../contracts.js').Thing) => number} [paintOf] the row of colours of a thing
 */
export function createStallShow(plan, paintOf = () => 0) {
  const things = plan.input.things.filter((thing) => THINGS[thing.kind]?.serves);
  const serves = serving(plan, things);
  const stalls = things.map((thing) => {
    const [x, y] = xyOf(thing.tile);
    const friend = plan.friends.find((f) => f.at === thing.id) ?? null;
    const list = serves.get(thing.id);
    const [from, to] = plan.stands?.(thing.id) ?? [thing.opens, thing.until ?? T];
    // the shutter comes down when the last one of the day has gone
    const last = list.length ? list[list.length - 1].to : 0;
    const shuts = Math.max(last + 3, T - 14);
    return { thing, face: thing.face ?? 0, x: x + 0.5, y: y + 0.5, friend, list, from, to, shuts, since: null, at: -1, heard: null };
  });

  const round = plan.friends.filter((friend) => friend.at === undefined);

  /**
   * Where the friend of a stall is at `t`, whether they stand behind the counter, and `dx`, `dy`: the same from the
   * middle of the stall as if it looked south.
   */
  function friendAt(stall, t) {
    if (!stall.friend || !plan.friendAt(stall.friend.n, t, spot)) return null;
    const [dx, dy] = turnDir([spot.x - stall.x, spot.y - stall.y], (4 - stall.face) % 4);
    const home = Math.abs(dx) < 0.02 && Math.abs(dy - 0.25) < 0.02;
    return { where: spot, home, dx, dy };
  }

  /** The tick from which the friend has stood at the counter, for the shutter in the morning. */
  function sinceOf(stall) {
    if (stall.since === null) {
      stall.since = Infinity;
      for (const leg of stall.friend?.legs ?? []) {
        if (leg.kind !== 'stall' || leg.at !== stall.thing.id) continue;
        for (let t = leg.from; t <= leg.to && stall.since === Infinity; t++) if (friendAt(stall, t)?.home) stall.since = t;
      }
    }
    return stall.since;
  }

  /** How far the shutter is down: 0, a half or all the way. */
  function shutterAt(stall, t, home) {
    if (!home) return 1;
    const open = t - sinceOf(stall);
    const down = t - stall.shuts;
    if (open < 2 || down >= 3) return 1;
    return open < 4 || down >= 0 ? 0.5 : 0;
  }

  /** The doors and their lamps: whoever buys on a side has that door. */
  function toilet(put, stall, serve, t) {
    const side = serve && (serve.place === 0 ? 'L' : 'R');
    const k = serve ? (t - serve.start) / (serve.to - serve.start) : 0;
    for (const door of ['L', 'R']) {
      const mine = side === door;
      const open = !mine ? 0 : Math.round(2 * Math.min(smooth(k / 0.16), 1 - smooth((k - 0.24) / 0.16)));
      put(`door${door}${open}`);
      put(mine && k > 0.3 ? `taken${door}` : `free${door}`);
    }
  }

  function drawStall(painter, stall, t, seconds, calm, inView, lift) {
    const { thing, x, y, face } = stall;
    const kind = thing.kind;
    const paint = paintOf(thing);
    const put = (frame) => painter.put(painter.id(kind, frame, face), x, 0, y, 0, 0, paint);
    const at = friendAt(stall, t);
    const home = Boolean(at?.home);
    const down = shutterAt(stall, t, home);
    const open = down === 0;
    const serve = home && open ? stall.list.find((s) => t >= s.start && t < s.to) : undefined;
    // Nobody sees it, but what is sold there is still heard.
    if (inView && !inView.foot(x, y) && !(at && inView.foot(at.where.x, at.where.y))) return serve;

    // how far the gate is open follows from how near the friend is to the counter's middle
    const near = at && !home && Math.abs(at.dx) < 0.2 ? at.dy : 0;
    if (kind === 'toilet') toilet(put, stall, serve, t);
    else put(near > 0.27 && near < 0.8 ? 'gate2' : near >= 0.8 && near < 1.05 ? 'gate1' : 'gate0');
    if (down) put(down === 1 ? 'shut2' : 'shut1');
    else {
      put('lit');
      painter.put(painter.id('stall-light', 'e'), stall.x, 0, stall.y, 0, 0, 0);
      const move = calm ? 0 : Math.floor(seconds * 7) % 8;
      if (kind === 'chips' || kind === 'drinks') put(`move${move}`);
    }
    if (kind === 'icecream') {
      const turn = calm || !open ? 0.12 : (seconds / 9) % 1;
      painter.live?.(x, y, 0, paint, [{ model: 'icecream-cone', frame: 'e', x: 0, y: 0, height: CONE_TIP, turn: turn + face / 4, live: true }], 1);
    }
    if (at) drawFriend(painter, stall, at, serve, t, calm, lift);
    return serve;
  }

  /** The sound of what is handed over, once, and only while the day runs: not when the sun is dragged. */
  function listen(stall, serve, t, sfx) {
    const running = t > stall.at && t - stall.at < 1;
    stall.at = t;
    const sound = SOUNDS[stall.thing.kind];
    if (!serve || !sound || (t - serve.start) / (serve.to - serve.start) < 0.66) return;
    if (running && stall.heard !== serve) sfx(sound);
    stall.heard = serve;
  }

  function drawFriend(painter, stall, { where, home, dx, dy }, serve, t, calm, lift) {
    const animal = stall.friend.animal;
    const model = `friend-${animal}`;
    // the minder of the toilet has no counter before them, and a wall behind
    const counter = stall.thing.kind !== 'toilet';
    const inside = Math.abs(dx) < 0.02 ? Math.max(0, Math.min(1, (0.45 - dy) / 0.2)) : 0;
    const back = counter ? STAND_BACK * inside : 0;
    const [px, py] = stall.face ? turnedTo(stall, dx, dy - back) : [where.x, where.y - back];
    // The frames at the counter are those of a stall that looks south; a step on the way already looks where it goes.
    const up = counter ? STEP_UP[animal] * inside : 0;
    const put = (frame, face = stall.face) => painter.put(painter.id(model, frame, face), px, up, py, 0, 0, 0);
    if (!home) {
      // On the way the friend may cross a bridge.
      painter.put(painter.id(model, gait(stall.friend, where, t), 0), px, lift?.(px, py) ?? 0, py, 0, 0, 0);
      return;
    }
    if (!serve) {
      const served = stall.list.reduce((last, s) => (s.to <= t ? Math.max(last, s.to) : last), sinceOf(stall));
      put(idle(t, served, calm, stall.thing.id));
      return;
    }
    const [side, aside] = PLACES[serve.place] ?? PLACES[2];
    const k = (t - serve.start) / (serve.to - serve.start);
    if (stall.thing.kind === 'toilet') {
      put(k > 0.3 && k < 0.7 && side !== 'm' ? `look.${side === 'r' ? 0 : 1}` : 'stand.1');
      return;
    }
    let step = stepOf(k, serve.to - serve.start);
    if (step === 'h' && side === 'm') step = 'r';
    put(`serve.${side}.${step}`);
    handOver(painter, stall, { k, step, side, aside, x: dx, y: dy - back, up });
  }

  /** A step or a stand, on the way somewhere. */
  function gait(friend, { turn, x, y, far }, t) {
    const way = ((Math.round(turn * 4) % 4) + 4) % 4;
    const moving = plan.friendAt(friend.n, t - 0.05, before) && Math.hypot(before.x - x, before.y - y) > 0.001;
    const { stride, frames } = WALK[friend.animal];
    return moving ? `walk.${way}.${Math.floor((far / stride) * frames) % frames}` : `stand.${way}`;
  }

  /** Those who have no stall walk about, and sweep (core/day/sweep.js). */
  function drawRound(painter, t, calm, inView, lift) {
    for (const friend of round) {
      if (!plan.friendAt(friend.n, t, spot) || (inView && !inView.foot(spot.x, spot.y))) continue;
      const frame = spot.doing === 'sweep' ? `sweep.${Math.floor(t / (calm ? CALM_STROKE : STROKE)) % 2}` : gait(friend, spot, t);
      painter.put(painter.id(`friend-${friend.animal}`, frame), spot.x, lift?.(spot.x, spot.y) ?? 0, spot.y, 0, 0, 0);
    }
  }

  /**
   * What is sold: it comes up in the friend's paws and goes over the counter into those of who buys. `x`, `y`: where the
   * friend is, from the middle of a stall that looks south.
   */
  function handOver(painter, stall, { k, step, side, aside, x, y, up }) {
    const what = HANDED[stall.thing.kind];
    if (!what || k < 0.48) return;
    const paws = PAWS[step] ?? PAWS.r;
    const turn = SIDE_TURN[side] * (step === 'h' ? 0.5 : 1) * Math.PI * 2;
    // held by the friend until it is taken, then drawn over to the other paws
    const taken = smooth((k - 0.74) / 0.14);
    const from = k < 0.86 ? paws : PAWS.o;
    const px = x + Math.sin(turn) * from[1];
    const py = y + Math.cos(turn) * from[1];
    const [wx, wy] = turnedTo(stall, px + (aside + BUYER.aside - px) * taken, py + (0.75 - BUYER.ahead - py) * taken);
    painter.put(painter.id('carried', what), wx, from[0] + up - GRIP + (BUYER.up - from[0] - up) * taken, wy, 0, 0, 0);
  }

  return {
    /**
     * Everything of the stalls that stand at tick `t`, over their frame `e`. `seconds`: for what turns and rises.
     * `sfx`: what is heard (audio/sounds/stalls.js). `inView`: says what could be seen; the rest is not drawn.
     */
    draw(painter, t, {
      seconds = 0, calm = false, sfx = /** @type {((name: string) => void)|null} */ (null),
      inView = /** @type {{ foot(x: number, y: number): boolean }|null} */ (null),
      lift = /** @type {((x: number, y: number) => number)|null} */ (null),
    } = {}) {
      for (const stall of stalls) {
        // What stands till the end of the day is still there at its last tick.
      if (t < stall.from || (t >= stall.to && stall.to < T)) continue;
        const serve = drawStall(painter, stall, t, seconds, calm, inView, lift);
        if (sfx) listen(stall, serve, t, sfx);
      }
      // a friend whose stall has gone walks home
      for (const stall of stalls) {
        if (!stall.friend || stall.to >= T || t < stall.to) continue;
        const at = friendAt(stall, t);
        if (at && (!inView || inView.foot(at.where.x, at.where.y))) drawFriend(painter, stall, at, undefined, t, calm, lift);
      }
      drawRound(painter, t, calm, inView, lift);
    },
  };
}
