/**
 * @file A ride that has no show of its own yet: the whole-round pictures of the sketch, with the seats that the bake
 * wrote for each of them. It goes when packages R1 to R6 have added all their lines to render/rides/.
 */
import { BESIDE } from '../../shared/seats.js';
import { rideShow } from '../rides/form.js';

/** @typedef {import('../../contracts.js').RideSpec} RideSpec */
/** @typedef {import('../../contracts/picture.js').BakedModel} BakedModel */

/** Pictures a tick, as in the sketch. */
const RATE = {
  carousel: 2.2, 'caterpillar-train': 2.4, teacups: 2.6, 'sunflower-wheel': 1.6, 'swan-pond': 1.5, 'giraffe-slide': 2.2,
  elephant: 1.6,
};
/** These are walked round; to the others one walks straight. */
const ROUND = new Set(['carousel', 'teacups', 'sunflower-wheel']);
const EASE = 0.14;
const TAU = Math.PI * 2;

/** The way gone by a soft start and a soft stop. */
function eased(k) {
  if (k <= 0) return 0;
  if (k >= 1) return 1;
  const whole = 1 - EASE;
  if (k < EASE) return (k * k) / (2 * EASE * whole);
  if (k > 1 - EASE) return 1 - ((1 - k) * (1 - k)) / (2 * EASE * whole);
  return (k - EASE / 2) / whole;
}

/** A straight way from the gate to a seat, with a little hop onto it. */
function straight(gate, seat) {
  const length = Math.hypot(seat[0] - gate[0], seat[1] - gate[1]) + seat[2];
  return {
    length,
    at(u, out) {
      const k = Math.max(0, Math.min(1, u));
      const hop = Math.max(0, (k - 0.75) * 4);
      out[0] = gate[0] + (seat[0] - gate[0]) * k;
      out[1] = gate[1] + (seat[1] - gate[1]) * k;
      out[2] = seat[2] * hop + Math.sin(hop * Math.PI) * 0.08;
      out[3] = hop > 0.6 ? seat[3] : (Math.atan2(seat[0] - gate[0], seat[1] - gate[1]) / TAU + 1) % 1;
      return out;
    },
  };
}

/** @param {string} kind @param {RideSpec} spec @param {BakedModel} model */
export function sketchShow(kind, spec, model) {
  const names = Object.keys(model.frames).filter((frame) => /^\d+$/.test(frame));
  const count = names.length || 1;
  const moving = Math.max(1, spec.round - 20);
  const total = count * Math.max(1, Math.round((moving * (RATE[kind] ?? 2)) / count));
  const frameAt = (k) => Math.floor(eased(k) * total + 1e-6) % count;
  const beside = [0, 0, 0, 0];
  const none = [0, 0, 0.3, 0];

  /**
   * Where seat `n` is in the picture of the moment. More riders than the picture has seats for sit side by side.
   * @returns {number[]}
   */
  function seat(n, k) {
    const list = model.seats?.[String(frameAt(k))];
    if (!list?.length) return none;
    const all = list.length;
    if (all >= spec.seats) return /** @type {any} */ (list[n % all]);
    const base = list[n % all];
    const side = ((n / all) | 0) % 2 ? -1 : 1;
    beside[0] = base[0] + Math.cos(base[3] * TAU) * (BESIDE / 2) * side;
    beside[1] = base[1] - Math.sin(base[3] * TAU) * (BESIDE / 2) * side;
    beside[2] = base[2];
    beside[3] = base[3];
    return beside;
  }

  let reach = 0;
  for (const at of model.seats?.['0'] ?? []) reach = Math.max(reach, Math.hypot(at[0], at[1]));
  const way = ROUND.has(kind)
    ? { spec, ring: reach + 0.22, floor: 0.1 }
    : { spec, path: (side, to) => straight([(side === 'in' ? spec.door : spec.exit)[0] - spec.cx, (side === 'in' ? spec.door : spec.exit)[1] - spec.cy], to) };
  const show = rideShow({ kind, speed: () => 1, parts: () => [], seat, way });
  return {
    ...show,
    parts: undefined,
    extras: undefined,
    frame: (k) => (k < 0 || !names.length ? 'e' : names[frameAt(k)]),
  };
}
