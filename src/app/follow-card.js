/**
 * @file What the card of a visitor says at this moment: who it is, what it is on its way to as a picture, and its
 * little book. All of it follows from the plan; how visitors choose is known only in core/day/.
 */
import { paintOf } from '../render/crowd/looks.js';
import { RIDES } from '../shared/catalog/index.js';

/** @typedef {import('../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../contracts.js').Visitor} Visitor */

/** So many pages fit on the card. */
const PAGES = 6;

/** The kind of the ride, stall, bench or train with this id. @param {DayPlan} plan */
function kindOf(plan, id) {
  const { rides, things, trains } = plan.input;
  const found = rides.find((ride) => ride.id === id) ?? things.find((thing) => thing.id === id);
  if (found) return found.kind;
  return trains?.some((train) => train.id === id) ? 'train' : null;
}

/**
 * The words for what somebody does, and the picture of where they go. `to` is a kind, or 'gate'.
 * @param {DayPlan} plan @param {Visitor} visitor @param {number} t
 * @returns {{ key: string, to: string|null, at?: number }}
 */
function doing(plan, visitor, t) {
  const { legs } = visitor;
  const i = legs.findIndex((leg) => t >= leg.from && t < leg.to);
  if (i < 0) return { key: legs.length && t < legs[0].from ? 'play.follow.coming' : 'play.follow.left', to: 'gate' };
  const leg = legs[i];
  const at = (key) => ({ key, to: kindOf(plan, leg.at), at: leg.at });
  if (leg.kind === 'queue') return at('play.follow.queue');
  if (leg.kind === 'ride' || leg.kind === 'train' || leg.kind === 'platform') return at('play.follow.on');
  if (leg.kind === 'stall') return at('play.follow.at');
  if (leg.kind === 'sit') return { ...at('play.follow.sit'), to: 'bench' };
  if (leg.kind === 'look') return at('play.follow.look');
  // Walking or waiting: the next place that the day names.
  const next = legs.slice(i).find((other) => other.at !== undefined || other.why === 'home');
  if (!next) return { key: 'play.follow.walk', to: null };
  if (next.why === 'home' && next.at === undefined) return { key: 'play.follow.home', to: 'gate' };
  return { key: 'play.follow.going', to: kindOf(plan, next.at), at: next.at };
}

/** What it rode and fetched before `t`, each kind once, in the order it happened. */
function done(plan, visitor, t) {
  const kinds = new Set();
  for (const leg of visitor.legs) {
    if (leg.to > t) break;
    if (leg.kind !== 'ride' && leg.kind !== 'stall' && leg.kind !== 'train') continue;
    const kind = kindOf(plan, leg.at);
    if (kind) kinds.add(kind);
  }
  return [...kinds];
}

/**
 * The pages: first what it did, then what it still has in mind. A day that does not say what that is shows the one
 * it is on its way to.
 * @param {string[]} did @param {string[]} wants
 */
function book(did, wants) {
  const still = wants.filter((kind, i) => !did.includes(kind) && wants.indexOf(kind) === i);
  const after = still.slice(0, Math.max(1, PAGES - Math.min(did.length, PAGES - 2)));
  const before = did.slice(-Math.max(0, PAGES - after.length));
  return { book: [...before, ...after], done: before.length };
}

/**
 * @param {DayPlan} plan @param {Visitor} visitor @param {number} t
 * @param {string|null} mood what it misses now
 */
export function cardOf(plan, visitor, t, mood) {
  const { n, animal } = visitor;
  const look = visitor.look % 3;
  const now = doing(plan, visitor, t);
  const did = done(plan, visitor, t);
  const wants = visitor.book
    ? visitor.book.map((id) => kindOf(plan, id)).filter(Boolean)
    : ['play.follow.going', 'play.follow.queue'].includes(now.key) && now.to ? [now.to] : [];
  return {
    n, animal, look, paint: paintOf(animal, look, n), to: now.to, now: { key: now.key }, mood,
    ...book(did, /** @type {string[]} */ (wants)),
    sits: now.key === 'play.follow.on' && !!RIDES[now.to ?? '']?.track,
  };
}
