/** @file What there is to build and what a finger means: the strip, what lies under the finger, and the bench. */
import { trainsCome } from '../core/park/index.js';
import { lotOf } from '../core/park/stays.js';
import { t } from '../i18n/index.js';
import { RIDES, THINGS, turnSize } from '../shared/catalog/index.js';
import { inIsland, tileOf, xyOf } from '../shared/iso.js';
import { waterOn } from '../shared/first-days.js';
import { nameKey } from '../ui/names/index.js';
import { hangs } from './hanging.js';
import { TRAIN_CARD } from './rails-card.js';
import { GRASS_CARD, WATER_CARD } from './water-card.js';

/** @typedef {import('./game.js').Desk} Desk */
/** A ride or thing that stands there, or one path tile. */
/** @typedef {{ id: number, kind: string, ride: boolean, tile?: undefined } | { tile: number, id?: undefined }} Found */

/** A small thing is caught when the finger is this near to it, in screen pixels: small fingers do not aim. */
const NEAR = 30;
/** A finger this near to the middle of an animal is on it, as a part of the width of a tile on the screen. */
const ON_ANIMAL = 0.4;
/** So many of the things that were planted last stand in front of the green ones. */
const RECENT = 4;
const TREES = new Set(['tree', 'tree2', 'spruce', 'pine', 'stonepine', 'palm', 'willow', 'bush', 'topiary', 'hedge']);
const FLOWERS = new Set(['daisies', 'tulip', 'rose', 'lavender', 'foxglove', 'hydrangea', 'pink', 'sun', 'planter']);

/**
 * The tiles that a kind takes, the way it looks: a ride its lot, a stall itself and the place in front, anything else one.
 * @param {string} kind @param {number} [face]
 */
export const sizeOf = (kind, face) => turnSize(RIDES[kind]?.w ?? 1, RIDES[kind]?.h ?? (THINGS[kind]?.friend ? 2 : 1), face);

/**
 * The question that a finger asks at this point of the ground: to move what is held, or to put down what is chosen.
 * It means that very place (`exact`): what does not fit there shows red there, and jumps nowhere else.
 * @param {{ held: { id: number }|null, chosen: string|null, face: import('../contracts.js').Face|undefined }} hand
 * @returns {import('../contracts.js').Ask}
 */
export function questionFor({ held, chosen, face }, x, y) {
  const how = { x, y, exact: /** @type {const} */ (true), ...(face === undefined ? {} : { face }) };
  if (held) return { do: 'move', id: held.id, ...how };
  if (RIDES[chosen]) return { do: 'ride', kind: chosen, ...how };
  return { do: 'thing', kind: chosen, ...how };
}

/** @param {Desk} desk */
export function createFind(desk) {
  /** The green cards in their order, each with its group, kept while the row stays. @type {[string, string][]|null} */
  let green = null;
  const rides = () => desk.park.state.rides.filter((ride) => ride.until === undefined);
  const things = () => desk.park.state.things.filter((thing) => thing.until === undefined);
  const found = (stay, ride) => ({ id: stay.id, kind: stay.kind, ride });

  /** @returns {{ stay: any, ride: boolean }|null} */
  function stayOf(id) {
    const ride = rides().find((other) => other.id === id);
    const stay = ride ?? things().find((other) => other.id === id);
    return stay ? { stay, ride: Boolean(ride) } : null;
  }

  /** Whether the tile under a point belongs to this ride or thing. */
  function covers(stay, tx, ty) {
    const { x, y, w, h } = lotOf(stay);
    return tx >= x && tx < x + w && ty >= y && ty < y + h;
  }

  /** The stall that stands under the finger, from its foot to its roof, the nearest to the child first. */
  function stallUnder(sx, sy) {
    let best = null;
    for (const thing of things()) {
      if (!THINGS[thing.kind]?.serves) continue;
      const [x, y] = xyOf(thing.tile);
      const [px, foot] = desk.painter.toScreen(x + 0.5, y + 0.5, 0);
      const [, roof] = desk.painter.toScreen(x + 0.5, y + 0.5, 1.5);
      if (Math.abs(sx - px) < NEAR && sy < foot + 12 && sy > roof - 8 && (!best || foot > best.foot)) best = { thing, foot };
    }
    return best?.thing ?? null;
  }

  /** Whether the finger is on the animal itself: the room that it has round it is wider than it is. */
  function onAnimal(hit, sx, sy) {
    if (hit.x === undefined) return true;
    const [x, y] = desk.painter.toScreen(hit.x, hit.y, 0.3);
    const wide = Math.abs(desk.painter.toScreen(hit.x + 1, hit.y, 0)[0] - desk.painter.toScreen(hit.x, hit.y, 0)[0]);
    return Math.hypot(sx - x, sy - y) <= ON_ANIMAL * wide;
  }

  /**
   * A body, else a ride or thing, a small thing also a little beside it. Only beside an animal, on a stall or a ride,
   * a finger means those: people queue there, and their room would cover them.
   * @returns {{ body: true }|{ train: number, at: [number, number] }|Extract<Found, { id: number }>|null}
   */
  function under(sx, sy) {
    const hit = desk.view.hit(sx, sy);
    // The friend behind a counter belongs to it, and so does its roof: a finger means the stall.
    const animal = hit?.kind === 'visitor' || hit?.kind === 'pip';
    const beside = animal && !onAnimal(hit, sx, sy);
    const stall = animal && !beside ? null : stallUnder(sx, sy);
    if (stall) return found(stall, false);
    if (beside) {
      const [tx, ty] = desk.painter.toTile(sx, sy);
      const ride = rides().find((other) => !RIDES[other.kind]?.giant && covers(other, tx, ty));
      if (ride) return found(ride, true);
    }
    if (hit && ['visitor', 'friend', 'pip', 'cloud'].includes(hit.kind)) return { body: true };
    if (hit?.kind === 'train') return { train: hit.n, at: desk.painter.toTile(sx, sy) };
    if (hit?.n !== undefined && ['ride', 'thing', 'giant'].includes(hit.kind)) {
      const there = stayOf(hit.n);
      if (there) return found(there.stay, there.ride);
    }
    let best = null;
    let least = NEAR;
    for (const thing of things()) {
      const [x, y] = xyOf(thing.tile);
      const [px, py] = desk.painter.toScreen(x + 0.5, y + 0.5, 0.5);
      const far = Math.hypot(px - sx, py - sy);
      if (far < least) [best, least] = [thing, far];
    }
    if (best) return found(best, false);
    const [tx, ty] = desk.painter.toTile(sx, sy);
    const ride = rides().find((other) => covers(other, tx, ty));
    if (ride) return found(ride, true);
    const other = things().find((thing) => covers(thing, tx, ty));
    return other ? found(other, false) : null;
  }

  /** The cards of the strip. @param {import('../contracts.js').Tab} tab */
  function items(tab) {
    const { state } = desk.park;
    const home = state.island === 'home';
    // Among the rails there is something to choose once there is more than the coaster: a ferry, or the train.
    if (tab === 'track') {
      const ferry = state.known.includes('moon-ferry');
      const trains = trainsCome(state);
      if (!ferry && !trains) return [];
      return [
        { kind: 'coaster', name: t(nameKey('coaster')), picture: '', ready: true },
        ...(ferry ? [{ kind: 'moon-ferry', name: t(nameKey('moon-ferry')), picture: '', ready: true }] : []),
        ...(trains ? [{ kind: 'train', name: t(nameKey('train')), picture: TRAIN_CARD, ready: true }] : []),
      ];
    }
    // On the path tab there is something to choose once water has come.
    if (tab === 'path' && waterOn(state.day, state.island)) {
      return [
        { kind: 'path', name: t('play.tab.path'), picture: '', ready: true },
        { kind: 'water', name: t(nameKey('water')), picture: WATER_CARD, ready: true },
        { kind: 'dry', name: t(nameKey('dry')), picture: GRASS_CARD, ready: true },
      ];
    }
    if (tab === 'rides') {
      const stands = new Set(rides().map((ride) => ride.kind));
      const known = state.known.filter((kind) => RIDES[kind] && !RIDES[kind].track);
      // A gift stands in front, costs nothing on the cart, and is gone while it stands in the park.
      const gifts = known.filter((kind) => RIDES[kind].once && !stands.has(kind))
        .map((kind) => ({ kind, name: t(nameKey(kind)), picture: '', gift: /** @type {const} */ (true), ready: true }));
      return [...gifts, ...known.filter((kind) => !RIDES[kind].once).map((kind) => ({
        kind, name: t(nameKey(kind)), picture: '', ...(home ? { left: state.cart } : {}), ready: !home || state.cart > 0,
      }))];
    }
    if (tab !== 'stalls' && tab !== 'green') return [];
    // A stall without a friend can still be chosen: Pip then offers to move one.
    const friend = !home || desk.park.friends().free > 0;
    const cards = Object.values(THINGS).filter((spec) => Boolean(spec.friend) === (tab === 'stalls')).map((spec) => ({
      kind: spec.kind, name: t(nameKey(spec.kind)), picture: '', ready: !spec.friend || friend,
    }));
    return tab === 'green' ? grouped(cards) : cards;
  }

  /**
   * What answers a balloon of today, but for trees and flowers: first one for each thing that is asked for now, so that
   * two balloons both find their answer at the front, then the rest of those. The catalogue says what answers what.
   */
  function helping(kinds) {
    const today = desk.plan?.balloons(Infinity) ?? [];
    const answers = (kind, need) => Boolean(THINGS[kind].helps?.includes(need));
    const helpers = kinds.filter((kind) => !TREES.has(kind) && !FLOWERS.has(kind) && today.some((one) => answers(kind, one.need)));
    // Asked for now: from just before the balloon comes, where the sun is after a tap on it, until something helps.
    const asked = today.filter((one) => !one.help && hangs({ ...one, first: one.lead - 1 }, desk.t));
    return [...new Set([
      ...asked.map((one) => helpers.find((kind) => answers(kind, one.need))),
      ...helpers.filter((kind) => asked.some((one) => answers(kind, one.need))),
      ...helpers,
    ].filter(Boolean))];
  }

  /** The green ones: what helps in front, then what was planted last, trees, flowers and the other things. */
  function order(kinds) {
    const front = helping(kinds);
    const newest = [...things()].sort((a, b) => b.id - a.id).map((thing) => thing.kind);
    const recent = [...new Set(newest)].filter((kind) => kinds.includes(kind) && !front.includes(kind)).slice(0, RECENT);
    const rest = kinds.filter((kind) => !front.includes(kind) && !recent.includes(kind));
    const groups = [
      ['helps', front],
      ['last', recent],
      ['trees', rest.filter((kind) => TREES.has(kind))],
      ['flowers', rest.filter((kind) => FLOWERS.has(kind))],
      ['other', rest.filter((kind) => !TREES.has(kind) && !FLOWERS.has(kind))],
    ];
    return groups.flatMap(([group, list]) => /** @type {string[]} */ (list).map((kind) => /** @type {[string, string]} */ ([kind, group])));
  }

  function grouped(cards) {
    green ??= order(cards.map((card) => card.kind));
    return green.map(([kind, group]) => ({ ...cards.find((card) => card.kind === kind), group }));
  }

  return {
    items,
    /** The row is opened: the green cards are put in order again, and then no card moves under the finger. */
    reorder() {
      green = null;
    },
    stayOf,
    /** What stands there with this number, as `under` gives it. */
    found(id) {
      const there = stayOf(id);
      return there && found(there.stay, there.ride);
    },
    covers,
    under,
    /** Whether the tile under the point is taken by a ride or thing. */
    taken: (tx, ty) => rides().some((ride) => covers(ride, tx, ty)) || things().some((thing) => covers(thing, tx, ty)),
    /** A path tile of the child's own under the point. @returns {Found|null} */
    pathAt(tx, ty) {
      if (!inIsland(tx, ty)) return null;
      const tile = tileOf(tx, ty);
      const stay = desk.park.state.paths.get(tile);
      return stay && stay.until === undefined && !desk.park.world.road[tile] ? { tile } : null;
    },
    /** The middle of what was found, in tiles. @param {Found} what @returns {[number, number]|null} */
    middleOf(what) {
      if (what.tile !== undefined) {
        const [x, y] = xyOf(what.tile);
        return [x + 0.5, y + 0.5];
      }
      const there = stayOf(what.id);
      if (!there) return null;
      const { x, y, w, h } = lotOf(there.stay);
      return [x + w / 2, y + h / 2];
    },
    /** The stall whose friend moves to a new one, when nobody sits on the bench. @returns {number|undefined} */
    lender() {
      if (desk.park.state.island !== 'home' || desk.park.friends().free > 0) return undefined;
      const open = things().filter((thing) => THINGS[thing.kind].friend && !thing.shut);
      const served = new Map(open.map((thing) => [thing.id, 0]));
      for (let n = 0; n < (desk.plan?.count ?? 0); n++) {
        for (const leg of desk.plan.visitor(n).legs) {
          if (leg.kind === 'stall' && served.has(leg.at)) served.set(leg.at, served.get(leg.at) + 1);
        }
      }
      return [...served].sort((a, b) => a[1] - b[1])[0]?.[0];
    },
  };
}
