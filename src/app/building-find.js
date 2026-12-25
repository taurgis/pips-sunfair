/** @file What there is to build and what a finger means: the strip, what lies under the finger, and the bench. */
import { trainsCome } from '../core/park/index.js';
import { lotOf } from '../core/park/stays.js';
import { t } from '../i18n/index.js';
import { RIDES, THINGS, turnSize } from '../shared/catalog/index.js';
import { inIsland, tileOf, xyOf } from '../shared/iso.js';
import { nameKey } from '../ui/names/index.js';
import { TRAIN_CARD } from './rails-card.js';

/** @typedef {import('./game.js').Desk} Desk */
/** A ride or thing that stands there, or one path tile. */
/** @typedef {{ id: number, kind: string, ride: boolean, tile?: undefined } | { tile: number, id?: undefined }} Found */

/** A small thing is caught when the finger is this near to it, in screen pixels: small fingers do not aim. */
const NEAR = 30;
/** A finger this near to the middle of an animal is on it, as a part of the width of a tile on the screen. */
const ON_ANIMAL = 0.4;

/**
 * The tiles that a kind takes, the way it looks: a ride its lot, a stall itself and the place in front, anything else one.
 * @param {string} kind @param {number} [face]
 */
export const sizeOf = (kind, face) => turnSize(RIDES[kind]?.w ?? 1, RIDES[kind]?.h ?? (THINGS[kind]?.friend ? 2 : 1), face);

/** @param {Desk} desk */
export function createFind(desk) {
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
    // Among the rails there is something to choose once the train has come.
    if (tab === 'track' && trainsCome(state)) {
      return [
        { kind: 'coaster', name: t(nameKey('coaster')), picture: '', ready: true },
        { kind: 'train', name: t(nameKey('train')), picture: TRAIN_CARD, ready: true },
      ];
    }
    if (tab === 'rides') {
      const stands = new Set(rides().map((ride) => ride.kind));
      const known = state.known.filter((kind) => kind !== 'coaster' && RIDES[kind]);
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
    return Object.values(THINGS).filter((spec) => Boolean(spec.friend) === (tab === 'stalls')).map((spec) => ({
      kind: spec.kind, name: t(nameKey(spec.kind)), picture: '', ready: !spec.friend || friend,
    }));
  }

  return {
    items,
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
