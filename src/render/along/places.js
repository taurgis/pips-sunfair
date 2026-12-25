/**
 * @file Which round of the day a child rides in and which seat they take: the next round with somebody in it, and a
 * free seat beside one of them. Pure.
 */
import { SEATS as LEAVES } from '../rides/moonflower-walk.js';
import { OUT, outFrom } from '../rides/sun-clock-hours.js';
import { movingIn } from './carried.js';

/** So many ticks a round is waited for so that an animal of the hour comes by in it. */
const WAIT = 300;
/**
 * The seat of the Sun Clock from which the animal of the hour shows best: the left cabin, out to the front, from where
 * one sees round the corner of the house. The child always gets it; whoever sits there in the park is not seen meanwhile.
 */
const CORNER_SEAT = 4;

const riders = (round) => round.seats.reduce((n, who) => n + (who >= 0 ? 1 : 0), 0);

/**
 * Whether an animal is on the balcony while the cabins of this round are up there, in the part of its way that the
 * child can see past the door on their side (gazes.js).
 */
function passes(show, round) {
  const [start, end] = movingIn(show, round);
  const from = start + (end - start) * 0.2;
  const to = start + (end - start) * 0.75;
  for (let h = 0; h <= 12; h++) if (Math.min(to, outFrom(h) + OUT - 1) - Math.max(from, outFrom(h) + 9) >= 7) return true;
  return false;
}

/**
 * @param {import('../../contracts.js').Round[]} rounds in the order of the day
 * @param {import('../../contracts.js').RideShow} show @param {number} t now
 * @returns {{ nth: number }|null} the round that begins next with somebody in it; late in the day the last one
 */
export function pickRound(rounds, show, t) {
  const taken = rounds.map((round, nth) => ({ round, nth })).filter(({ round }) => riders(round) > 0);
  if (!taken.length) return null;
  const coming = taken.filter(({ round }) => movingIn(show, round)[0] >= t - 2);
  if (!coming.length) return taken[taken.length - 1];
  if (show.kind !== 'sun-clock') return coming[0];
  const hour = coming.filter(({ round }) => round.from - t <= WAIT && passes(show, round));
  return hour.find(({ round }) => round.seats[CORNER_SEAT] < 0) ?? hour[0] ?? coming[0];
}

/** How good a seat of the Moonflower is: the leaf with the most others on it. */
const onLeaf = (n, seats) => 10 * seats.filter((who, i) => who >= 0 && LEAVES[i].leaf === LEAVES[n].leaf).length - n / 100;

/**
 * The seat of the child: on the Sun Clock always the same one; else a free seat beside somebody, and on a full ride the
 * best seat of all.
 * @param {string} kind @param {ArrayLike<number>} seats who sits where, -1 for nobody
 */
export function pickSeat(kind, seats) {
  if (kind === 'sun-clock') return CORNER_SEAT;
  const all = Array.from(seats);
  const full = all.every((who) => who >= 0);
  let best = 0;
  let most = -Infinity;
  for (let n = 0; n < all.length; n++) {
    if (!full && all[n] >= 0) continue;
    const others = full ? all.map((who, i) => (i === n ? -1 : who)) : all;
    // Of a ride without its own rule: beside somebody. In a lily boat in the back row, away from the bud on the bow.
    const behind = kind === 'lily-boats' ? (n & 2) / 4 : 0;
    const worth = kind === 'moonflower' ? onLeaf(n, others) : Number(others[n ^ 1] >= 0) + behind - n / 100;
    if (worth > most) {
      most = worth;
      best = n;
    }
  }
  return best;
}

/**
 * Who sits on the same leaf of the Moonflower as the child and is looked at now and then, or -1.
 * @param {string} kind @param {ArrayLike<number>} seats @param {number} seat the child's
 */
export function mateOf(kind, seats, seat) {
  if (kind !== 'moonflower') return -1;
  return Array.from(seats).findIndex((who, i) => i !== seat && who >= 0 && LEAVES[i].leaf === LEAVES[seat].leaf);
}
