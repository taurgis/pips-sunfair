/**
 * @file The peacock on the screen. In the morning he stands with his train behind him and pecks. In the afternoon he
 * raises it in one go, shivers it so that it rustles, and turns slowly to show the front, as peacocks do.
 */
import { N } from '../../shared/iso.js';
import { createPartList, ease, onBody } from './place.js';
import { duckTiles, freeGrass, inSight } from './ground.js';
import { peacockOf } from './when.js';

/** The afternoon, in ticks: when he shows himself. */
const SHOW = [600, 1000];
/** One showing, in seconds. */
const TURN = 24;
/** The ways he looks: across, so that his long train shows, away from the child and towards it. */
const SIDE = 0.375;
const AWAY = 0.625;
const FRONT = 0.125;
/** The long feathers, and the short ones before them, between. */
const LONG = 9;
const SHORT = 6;

/** How high the train is, how wide it is spread and where he looks, `at` seconds into a showing. */
function showing(at) {
  return {
    raise: ease(at / 0.7) - ease((at - 19) / 1.4),
    spread: ease((at - 0.35) / 0.8) - ease((at - 18.4) / 1),
    /* He raises it with his back to the child, turns slowly to show the front, and turns on to walk. */
    heading: SIDE + (AWAY - SIDE) * ease(at / 1.4) + (FRONT - AWAY) * ease((at - 6) / 5.5) + (SIDE - FRONT) * ease((at - 20.8) / 2.4),
    turning: at < 1.4 || (at > 6 && at < 11.5) || (at > 20.8 && at < 23.2),
    shiver: (at > 1.8 && at < 5) || (at > 12 && at < 14.6) || (at > 16 && at < 17.2),
  };
}

function peacock(parts, at, seconds, pose, calm) {
  const { heading } = pose;
  onBody(parts, 'secret-peacock', 'e', at, heading, 0, 0, 0);
  for (const side of [1, -1]) {
    /* Turning, he sets down one foot after the other. */
    const lift = pose.turning && !calm ? Math.max(0, Math.sin(seconds * 7 + (side > 0 ? 0 : Math.PI))) * 0.025 : 0;
    onBody(parts, 'secret-peacock-leg', 'e', at, heading, side * 0.035, 0, lift);
  }
  /* Down, his head goes to the grass and back; up, he holds it high. */
  const peck = !calm && pose.raise < 0.05 ? Math.max(0, Math.sin(seconds * 1.1) - 0.55) * 2.2 : 0;
  const head = onBody(parts, 'secret-peacock-head', 'e', at, heading, 0, 0.09 + peck * 0.03, 0.2 + pose.raise * 0.04 - peck * 0.05);
  head.pitch = peck * 0.28;
  head.on = 0;
  const feather = (frame, k, of, ahead) => {
    /* From -1 on one side to 1 on the other. */
    const place = (k / (of - 1)) * 2 - 1;
    const part = onBody(parts, 'secret-peacock-feather', frame, at, heading, place * 0.035, ahead, 0.13 + 0.07 * pose.raise);
    const shiver = pose.shiver && !calm ? Math.sin(seconds * 46 + k * 1.7) * 0.008 : 0;
    part.roll = place * (0.028 + (0.262 - 0.028) * pose.spread) + shiver;
    part.pitch = -0.236 + 0.205 * pose.raise + Math.abs(place) * 0.004 + shiver * 0.6;
    part.on = 0;
  };
  /* Down, the train is one long mass that drags behind him; it opens into its feathers as it rises. */
  if (pose.raise < 0.3) {
    const down = onBody(parts, 'secret-peacock-train', 'e', at, heading, 0, -0.07, 0.14 + 0.07 * pose.raise);
    down.pitch = -0.236 + 0.205 * pose.raise;
    down.on = 0;
    return;
  }
  for (let k = 0; k < LONG; k++) feather('e', k, LONG, -0.085);
  if (pose.spread > 0.15) for (let k = 0; k < SHORT; k++) feather('short', k, SHORT, -0.07);
}

/** @param {import('../../contracts.js').Painter} painter */
export function createPeacock(painter) {
  const parts = createPartList();
  const at = { x: 0, y: 0, height: 0 };
  /** Where he stands, worked out once for each park, plan and tick. */
  let known = { park: null, plan: null, tick: -1, tile: /** @type {number|null} */ (null) };
  let ducks = { plan: null, tiles: new Set() };
  /** Seconds at which this afternoon's first showing began. */
  let began = null;

  function spot(park, plan, tick) {
    if (known.park !== park || known.plan !== plan || known.tick !== tick) {
      if (ducks.plan !== plan) ducks = { plan, tiles: duckTiles(plan) };
      const free = freeGrass(park, plan.input.open, ducks.tiles, tick);
      known = { park, plan, tick, tile: peacockOf(park, plan.input.day, free, inSight(park, tick)) };
    }
    return known.tile;
  }

  return {
    /** @returns {boolean} whether he is there */
    put(park, plan, t, seconds, calm, how) {
      const tile = spot(park, plan, Math.floor(t));
      if (tile === null) return false;
      at.x = (tile % N) + 0.5;
      at.y = Math.floor(tile / N) + 0.5;
      let pose = { raise: 0, spread: 0, heading: SIDE, turning: false, shiver: false };
      if (t >= SHOW[0] && t < SHOW[1]) {
        began ??= seconds - 1;
        const into = (((seconds - began) % TURN) + TURN) % TURN;
        /* Calm: the train opens slowly towards the child, and stays. */
        const still = ease((seconds - began) / 3);
        pose = calm ? { raise: still, spread: still, heading: SIDE + (FRONT - SIDE) * still, turning: false, shiver: false } : showing(into);
      } else {
        began = null;
      }
      parts.start(at.x, at.y);
      peacock(parts, at, seconds, pose, calm);
      painter.live?.(parts.x, parts.y, how, 0, parts.list, parts.count);
      return true;
    },
  };
}

