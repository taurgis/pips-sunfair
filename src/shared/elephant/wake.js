/**
 * @file The elephant asleep and waking, as postures for rig.js. Asleep she breathes slowly and an ear
 * twitches. Waking takes its time, as a real one does: an ear, then an eye, a yawn that opens slowly, is held and
 * snaps shut (Rossman and others 2017), her head, her front legs and then her hind legs (Schiffmann and others
 * 2018), and then she looks at the child. Last the basket comes down on her back and bounces: she dips and her ears
 * swing, so that it is play.
 */
import { rising, through } from './rig.js';

/** How much lower than her chest her head lies asleep. */
const HEAD_DOWN = 0.99;
const BREATHS = [0.3, 0.65, 1.0, 0.65];
/** Seconds of the whole waking, from the moment the clouds begin to blow away. */
export const WAKING = 18.8;
/** When the basket begins to come down and when it lands. */
const FALL = 15.3;
export const LANDS = 17.1;

const bump = (u) => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI));

const lying = (breath, ear) => ({
  up: 0, breath, drop: rising(0).chest + HEAD_DOWN, droop: 0.12, lid: 1, limp: 1, flapLeft: ear, trunk: ['floor', 'floor', 0],
});

/**
 * Picture `i` of her four asleep, breathing in and out. Each step moves less than two pixels; an ear that twitches
 * would jump between pictures, so that is only seen when she is drawn live (`sleeping`).
 */
export const asleep = (i) => lying(BREATHS[i], 0);

/** How she sleeps `s` seconds into her sleep, drawn live: slow breaths, and every so often an ear that twitches. */
export const sleeping = (s, calm = false) => lying(0.65 - 0.35 * Math.cos((s * Math.PI * 2) / 4.8), calm ? 0 : bump((s % 9) / 0.9) * 0.22);

/**
 * How she is `s` seconds after the clouds began to blow, or null when she is awake and a ride like any other.
 * `calm`: no flicks and no waving, a smaller yawn; she still gets up, without any sudden move.
 */
export function waking(s, calm = false) {
  if (s >= WAKING) return null;
  const up = through([[9, 0], [11.8, 0.56], [14.4, 1]], s);
  const extra = through([[3.6, HEAD_DOWN], [5.2, 0.05], [7.8, 0.05], [9.4, 0]], s);
  const yawn = through([[4.6, 0], [6.1, 1], [7.3, 1], [7.7, 0]], s);
  const looks = through([[14.2, 0], [15.2, 1], [16.4, 1], [17.4, 0]], s);
  const smell = calm ? 0 : bump((s - 14.3) / 2.8);
  const flick = calm ? 0 : bump((s - 14.3) / 0.9) * 0.45 + bump((s - 15.3) / 0.9) * 0.4;
  /* One ear first, then the other. */
  const first = calm ? 0 : bump((s - 2.6) / 0.8) * 0.35;
  const second = calm ? 0 : bump((s - 3.1) / 0.8) * 0.3;
  const limp = through([[3.4, 1], [9.4, 0]], s);
  /* The basket falls faster and faster, hops once and lies still. Her ears and trunk swing and die away. */
  const after = Math.max(0, s - LANDS);
  const swing = calm ? 0 : Math.sin((after * Math.PI * 2) / 0.72) * Math.exp(-after * 2.4) * Math.min(1, (WAKING - s) * 2);
  const fall = Math.min(1, (s - FALL) / (LANDS - FALL));
  const hop = (calm ? 0.5 : 1) * (0.22 * bump(after / 0.5) + 0.06 * bump((after - 0.5) / 0.35));
  /* Yawning she lifts her trunk out of the way, so that the open mouth is seen; then it comes down again. */
  const lifted = through([[3.2, 0], [7, 1]], s);
  const lowered = through([[7.4, 0], [11.2, 1]], s);
  return {
    up,
    breath: 0.6 + 0.35 * Math.sin((s * Math.PI * 2) / 4.8) * (1 - up) + 0.35 * yawn,
    drop: rising(up).chest + extra,
    droop: through([[3.6, 0.12], [5.6, -0.36], [7.4, -0.36], [9.4, 0.06], [12, 0.12], [14.6, -0.04]], s),
    lid: yawn > 0.25 ? 1 : through([[3.4, 1], [3.9, 0.5], [4.4, 0]], s) + (!calm && s > LANDS && s < LANDS + 0.2 ? 1 : 0),
    jaw: yawn * (calm ? 0.5 : 1),
    limp,
    flapLeft: first + flick + 0.26 * swing,
    flapRight: second + flick + 0.26 * swing,
    sag: (calm ? 0.04 : 0.11) * bump(after / 0.6),
    look: 0.42 * looks + 0.22 * through([[16.4, 0], [17.4, 1]], s),
    trunk: smell > 0 ? ['hang', 'sniff', smell] : s < 7.4 ? ['floor', 'high', lifted] : ['high', 'hang', lowered],
    curl: 0.25 * swing,
    saddle: s < FALL ? null : s < LANDS ? 3.2 * (1 - fall * fall) : hop,
  };
}
