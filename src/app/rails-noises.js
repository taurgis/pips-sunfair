/**
 * @file What is heard of the trains at a moment (audio/noises/train.js), in the form of the voices of `around.js`: the
 * kettle's whistle before a crossing, the rattle while it rolls over planks, and the bell as it leaves a stop. Each is
 * a kind of its own, so that of several trains only the nearest one whistles.
 */
import { LENGTH, passes, pointAt, readTrain, timetable, trainAt } from '../core/train/index.js';
import { DAY_TICKS } from '../shared/clock.js';
import { inIsland, tileOf } from '../shared/iso.js';

/** Ticks before a crossing in which the kettle whistles, as its lid hops (render/trains/). */
const WHISTLE = 2.4;
/** Ticks after it leaves in which the bell is still to be heard. */
const RING = 1;
/** Points along a train that may be on planks: from its front to its end. */
const ALONG = [0.2, LENGTH / 3, (LENGTH * 2) / 3, LENGTH - 0.2];

/** What is worked out once for a train in a day. */
function learn(park, plan, train) {
  const rails = readTrain(train, park.state.paths);
  // A plan that knows no trains yet: it drives all day.
  const day = plan?.train ? plan.train(train.id) : timetable(rails, 0, DAY_TICKS);
  const planks = new Set(rails.crossings.flatMap((crossing) => crossing.tiles));
  for (const tile of rails.tiles) if (park.world.ground[tile] === 0) planks.add(tile);
  return { rails, day, planks, times: day ? rails.crossings.map((crossing) => passes(rails, day, crossing)) : [] };
}

export function createRailVoices() {
  /** plan → train → what was learnt */
  const known = new WeakMap();

  /**
   * @param {import('../contracts.js').Park} park
   * @param {import('../contracts.js').DayPlan|null} plan
   * @param {number} t
   * @returns {{ kind: string, spots: number[][], on: boolean }[]}
   */
  return function voices(park, plan, t) {
    const trains = park.state.trains ?? [];
    if (!plan || !trains.length) return [];
    let learnt = known.get(plan);
    if (!learnt) known.set(plan, learnt = new Map());
    const heard = [];
    for (const train of trains) {
      let entry = learnt.get(train);
      if (!entry) learnt.set(train, entry = learn(park, plan, train));
      const { rails, day, planks, times } = entry;
      const at = day ? trainAt(rails, day, t, {}) : null;
      if (!at) continue;
      const places = ALONG.map((back) => {
        const { x, y } = pointAt(rails.line, at.head - back, { x: 0, y: 0 });
        return [x, y];
      });
      const rolls = at.speed > 0.05 && places.some(([x, y]) => inIsland(x, y) && planks.has(tileOf(x, y)));
      const whistles = times.some((list) => list.some(([enter]) => t >= enter - WHISTLE && t < enter));
      const rings = day.visits.some((visit) => t >= visit.to && t < visit.to + RING);
      heard.push(
        { kind: 'train', spots: places, on: rolls },
        { kind: 'train-whistle', spots: [places[0]], on: whistles },
        { kind: 'train-bell', spots: [places[0]], on: rings },
      );
    }
    return heard;
  };
}
