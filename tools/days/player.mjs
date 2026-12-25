/**
 * @file The patient player of `tools/days`: what a child who helps does. It looks at the largest balloon, puts the
 * right thing near it, and keeps it when that helps.
 */
import { planDay } from '../../src/core/day/index.js';

/** What helps against what somebody misses. */
export const FIX = {
  hungry: ['icecream', 'chips'], thirsty: ['drinks'], toilet: ['toilet'], paper: ['bin'], hot: ['tree'], wet: ['shelter'], waiting: ['bench'],
};
export const TRIES = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [3, 3]];

export function dayOf(park, kind, day) {
  const plan = planDay({ ...park.dayInput(), day, kind }).result();
  const sad = new Set(plan.troubles.map((trouble) => trouble.visitor));
  const missed = (need) => plan.troubles.filter((trouble) => trouble.need === need).length;
  return { plan, glad: plan.count ? 1 - sad.size / plan.count : 0, missed };
}

/** Who missed the same thing near each other: already two are worth a try, as the reference's player has it. */
export function heaps(plan) {
  const found = [];
  for (const { need, tile } of plan.troubles) {
    const x = (tile % 64) + 0.5;
    const y = Math.floor(tile / 64) + 0.5;
    let heap = found.find((h) => h.need === need && (h.x / h.count - x) * (h.x / h.count - x) + (h.y / h.count - y) * (h.y / h.count - y) <= 42);
    if (!heap) found.push((heap = { need, x: 0, y: 0, count: 0 }));
    heap.x += x;
    heap.y += y;
    heap.count++;
  }
  for (const heap of found) {
    heap.x /= heap.count;
    heap.y /= heap.count;
  }
  return found.filter((heap) => heap.count > 1).sort((a, b) => b.count - a.count);
}

/** At most `most` things, each kept only when the day gets better by it. */
export function play(park, kind, day, most) {
  let now = dayOf(park, kind, day);
  const no = new Set();
  const spot = (balloon) => `${balloon.need} ${Math.round(balloon.x / 4)} ${Math.round(balloon.y / 4)}`;
  let put = 0;
  for (let looked = 0; put < most && looked < most * 3; looked++) {
    const balloon = heaps(now.plan).find((b) => FIX[b.need] && !no.has(spot(b)));
    if (!balloon) break;
    const thing = FIX[balloon.need][looked % FIX[balloon.need].length];
    let kept = false;
    for (const [dx, dy] of TRIES) {
      if (!park.ask({ do: 'thing', kind: thing, x: Math.floor(balloon.x) + dx, y: Math.floor(balloon.y) + dy }, 0).ok) continue;
      const then = dayOf(park, kind, day);
      /* While much is still missing, one thing put right brings other wants with it (a drink, then a toilet). */
      if (then.glad >= now.glad - 0.03 && then.missed(balloon.need) < now.missed(balloon.need) - 1) {
        now = then;
        put++;
        kept = true;
        break;
      }
      park.undo();
    }
    if (kept) no.clear();
    else no.add(spot(balloon));
  }
  return { ...now, put };
}
