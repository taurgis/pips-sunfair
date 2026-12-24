/**
 * @file The animals of the hours that walk and hop, each as the real one does (art/models/rides/hours/ draws their
 * parts round the joints named here). Steps follow the way gone, so no foot slides: a rooster holds its head still and
 * throws it forward, a duck rolls from foot to foot, a lizard trots on two feet of opposite corners and bends its back,
 * a tortoise lifts one foot at a time, a squirrel bounds with its tail after it, a rabbit kicks off with both hind legs
 * and a hedgehog shuffles with its nose to the ground.
 */

const TAU = Math.PI * 2;
const wave = (x) => Math.sin(TAU * x);
const part = (x) => x - Math.floor(x);
const smooth = (a, b, x) => {
  const s = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return s * s * (3 - 2 * s);
};

/** Steps gone, for a stride of `long` tiles. */
const steps = (me, long) => me.pose.gone / long;
/** A beat while it shows itself, `every` seconds, 0 when calm. */
const beat = (me, every) => (me.calm ? 0 : me.pose.show * wave(me.seconds / every));
/** How much it moves its legs: less when calm. */
const gait = (me) => me.pose.moving * (me.calm ? 0.6 : 1);

/** A foot's swing at phase `p` of its step: forward through the air in the first part, back on the ground. */
function stride(p, air = 0.4) {
  const u = part(p);
  if (u < air) return { swing: -1 + 2 * smooth(0, air, u), lift: Math.sin((Math.PI * u) / air) };
  return { swing: 1 - (2 * (u - air)) / (1 - air), lift: 0 };
}

/* The lowest points of what stands on the floor, [side, up, forward] of its joint, a little rounder than the shape. */
const SOLES = {
  rooster: [[0, -0.16, -0.02], [0.05, -0.158, 0.065], [-0.05, -0.158, 0.065]],
  duck: [[0, -0.082, -0.02], [0.06, -0.082, 0.085], [-0.06, -0.082, 0.085]],
  tortoise: [[0, -0.115, 0], [0.035, -0.11, 0.055], [-0.035, -0.11, 0.055]],
  hedgehogHead: [[0, -0.064, 0], [0, -0.035, 0.135], [0, -0.05, 0.08]],
  hedgehogFoot: [[0, -0.038, -0.03], [0, -0.038, 0.055]],
  squirrelHind: [[0, -0.088, 0], [0, -0.13, -0.02], [0, -0.13, 0.072]],
  squirrelFore: [[0, -0.15, 0.03], [0, -0.146, 0.07]],
  rabbitHind: [[0, -0.07, 0], [0, -0.085, -0.055], [0, -0.122, 0.02], [0, -0.127, 0.105]],
  rabbitFore: [[0, -0.145, 0.012], [0, -0.135, 0.062]],
};

export const WALKERS = {
  rooster(me) {
    const n = steps(me, 0.17);
    const move = gait(me);
    // the head stays where it is while the body walks on, then darts ahead
    const u = part(n * 2);
    const bob = move * 0.05 * (u < 0.65 ? 0.5 - u / 0.65 : -0.5 + smooth(0.65, 1, u));
    const crow = me.pose.show * smooth(0.05, 0.4, part(me.seconds / 2.4)) * (1 - smooth(0.65, 0.95, part(me.seconds / 2.4)));
    const flap = me.pose.show && !me.calm ? crow * Math.max(0, wave(me.seconds / 0.8)) * 0.14 : 0;
    me.stand(0.004 * move * Math.abs(wave(n)));
    me.bone('body', 0, 0.23, 0);
    me.bone('head', 0, 0.3 + 0.03 * crow, 0.1 + bob, -0.09 * crow);
    me.bone('tail', 0, 0.3, -0.12, 0.012 * wave(n * 2) * move);
    me.bone('wingL', 0.11, 0.28, 0.02, 0, flap);
    me.bone('wingR', -0.11, 0.28, 0.02, 0, -flap);
    for (const s of [-1, 1]) {
      const f = stride(n / 2 + (s > 0 ? 0 : 0.5));
      me.bone('leg', s * 0.065, 0.15 + 0.03 * f.lift * move, 0, -0.07 * f.swing * move, 0, 0, SOLES.rooster);
    }
  },

  duck(me) {
    const n = steps(me, 0.13);
    const move = gait(me);
    const dip = me.pose.show * Math.max(0, wave(me.seconds / 1.5));
    // it rolls over the foot that it stands on, and turns a little with each step
    const roll = 0.045 * move * wave(n / 2);
    const yaw = 0.035 * move * wave(n / 2 + 0.25);
    me.stand(0.006 * move * Math.abs(wave(n / 2)), 0.02 * dip, roll, yaw);
    me.bone('body', 0, 0.19, 0);
    me.bone('head', 0, 0.245 - 0.05 * dip, 0.1 - 0.02 * me.pose.show + 0.015 * move * wave(n), 0.09 * dip);
    me.bone('tail', 0, 0.23, -0.17, 0, 0, me.calm ? 0 : beat(me, 0.5) * 0.06 + 0.03 * move * wave(n));
    me.bone('wingL', 0.12, 0.22, -0.01);
    me.bone('wingR', -0.12, 0.22, -0.01);
    for (const s of [-1, 1]) {
      const f = stride(n / 2 + (s > 0 ? 0 : 0.5));
      me.bone('foot', s * 0.07, 0.085 + 0.035 * f.lift * move, -0.01 + 0.045 * f.swing * move, 0, 0, 0, SOLES.duck);
    }
  },

  lizard(me) {
    const n = steps(me, 0.15);
    const move = gait(me);
    // straighter in the doorways, so that its tail gets through
    const bend = 0.045 * move * wave(n / 2) * (0.3 + 0.7 * smooth(0.6, 0.85, me.pose.front));
    // push-ups: a lizard's way to say look at me
    const push = me.pose.show * (me.calm ? 0.5 : Math.max(0, wave(me.seconds / 0.9)));
    const up = 0.075 + 0.05 * push;
    me.stand(0);
    me.bone('chest', 0, up, 0.07, -0.03 * push, 0, bend);
    me.bone('hips', 0, 0.072, -0.07, 0, 0, -bend);
    me.bone('head', 0, up + 0.015 + 0.02 * push, 0.19, -0.04 * push, 0, bend * 1.6);
    me.bone('tail', 0, 0.065, -0.17, 0, 0, -bend * 2.2);
    me.bone('tip', -0.035 * wave(n / 2), 0.045, -0.31, 0, 0, -bend * 4 + (me.calm ? 0 : 0.05 * beat(me, 1.7)));
    for (const [s, along, phase] of [[1, 0.1, 0], [-1, 0.1, 0.5], [1, -0.08, 0.5], [-1, -0.08, 0]]) {
      const f = stride(n / 2 + phase);
      const high = along > 0 ? up : 0.072;
      me.bone(s > 0 ? 'legL' : 'legR', s * 0.055, high, along + 0.035 * f.swing * move, 0, s * 0.03 * f.lift * move,
        -s * 0.05 * f.swing * move);
    }
  },

  tortoise(me) {
    const n = steps(me, 0.22);
    const move = gait(me);
    // the head comes far out to look, draws right in, and comes out again
    const look = me.pose.show * (smooth(0.1, 0.5, part(me.seconds / 4)) - smooth(0.6, 0.85, part(me.seconds / 4)));
    const hide = me.pose.show * smooth(0.55, 0.85, part(me.seconds / 4)) * (1 - smooth(0.9, 1, part(me.seconds / 4)));
    me.stand(0, 0, 0.012 * move * wave(n));
    me.bone('shell', 0, 0.1, 0);
    me.bone('head', 0, 0.12 + 0.03 * look, 0.15 + 0.05 * look - 0.09 * hide, -0.04 * look + 0.015 * move * wave(n * 2));
    me.bone('tail', 0, 0.09, -0.19);
    // one foot after the other: left hind, left fore, right hind, right fore
    for (const [s, along, phase] of [[1, -0.11, 0], [1, 0.11, 0.25], [-1, -0.11, 0.5], [-1, 0.11, 0.75]]) {
      const f = stride(n - phase, 0.25);
      me.bone('leg', s * 0.13, 0.11 + 0.035 * f.lift * move, along + 0.045 * f.swing * move, 0, 0, 0, SOLES.tortoise);
    }
  },

  hedgehog(me) {
    const n = steps(me, 0.09);
    const move = gait(me);
    const sniff = me.calm ? 0 : 0.035 * wave(me.seconds / 0.45) * (0.4 + 0.6 * (1 - move));
    // curled up in the middle, then peeking out again
    const curl = me.pose.show * (smooth(0.05, 0.3, part(me.seconds / 3.6)) - smooth(0.65, 0.9, part(me.seconds / 3.6)));
    me.stand(0.005 * move * Math.abs(wave(n)), 0.02 * curl, 0.012 * move * wave(n / 2), 0.02 * move * wave(n / 2));
    me.bone('coat', 0, 0.13 + 0.02 * curl, 0, 0.06 * curl);
    me.bone('head', 0, 0.1 - 0.035 * curl, 0.14 - 0.11 * curl, 0.1 * curl + sniff, 0, 0, SOLES.hedgehogHead);
    for (const [s, along, phase] of [[1, 0.08, 0], [-1, 0.08, 0.5], [1, -0.09, 0.5], [-1, -0.09, 0]]) {
      const f = stride(n / 2 + phase);
      me.bone('foot', s * 0.085, 0.035 + 0.02 * f.lift * move + 0.04 * curl, (along + 0.028 * f.swing * move) * (1 - 0.6 * curl), 0, 0, 0,
        SOLES.hedgehogFoot);
    }
  },

  squirrel(me) {
    const n = steps(me, 0.36);
    const u = part(n);
    const move = gait(me);
    // a bound: the hind legs push, it flies, the fore legs take it, the hind feet swing past them
    const air = u > 0.3 && u < 0.85 ? Math.sin((Math.PI * (u - 0.3)) / 0.55) : 0;
    const up = (me.calm ? 0.07 : 0.13) * air * move;
    const tilt = move * 0.075 * (u < 0.55 ? -smooth(0.15, 0.4, u) * (1 - smooth(0.4, 0.55, u)) : smooth(0.55, 0.8, u) * (1 - smooth(0.85, 1, u)));
    const sit = me.pose.show;
    const flick = me.calm ? 0 : sit * Math.max(0, wave(me.seconds / 0.7)) ** 4 * 0.06;
    me.stand(up, tilt - 0.11 * sit);
    me.bone('body', 0, 0.17, 0);
    me.bone('head', 0, 0.27 + 0.01 * sit, 0.13, -tilt * 0.6 + 0.09 * sit + (me.calm ? 0 : 0.015 * beat(me, 0.3)));
    me.bone('tail', 0, 0.18, -0.13, -tilt * 1.4 + 0.11 * sit + flick + 0.04 * air * move);
    const push = smooth(0.2, 0.4, u) * (1 - smooth(0.6, 0.85, u));
    for (const s of [-1, 1]) {
      me.bone('hind', s * 0.075, 0.12, -0.07, move * (0.2 * push - 0.08 * (1 - push)) - 0.02 * sit, 0, 0, SOLES.squirrelHind);
      me.bone('fore', s * 0.055, 0.14, 0.1, -move * 0.17 * air - 0.17 * sit, 0, 0, SOLES.squirrelFore);
    }
  },

  rabbit(me) {
    const n = steps(me, 0.34);
    const u = part(n);
    const move = gait(me);
    const air = u > 0.28 && u < 0.8 ? Math.sin((Math.PI * (u - 0.28)) / 0.52) : 0;
    const up = (me.calm ? 0.06 : 0.12) * air * move;
    const tilt = move * 0.07 * (u < 0.54 ? -smooth(0.1, 0.35, u) * (1 - smooth(0.4, 0.54, u)) : smooth(0.54, 0.75, u) * (1 - smooth(0.82, 1, u)));
    // its bow: ears forward and down, and up again
    const bow = me.pose.show * smooth(0.1, 0.45, part(me.seconds / 2.8)) * (1 - smooth(0.55, 0.9, part(me.seconds / 2.8)));
    // the ears lag behind the leap
    const lag = move * 0.09 * Math.sin((Math.PI * Math.max(0, Math.min(1, (u - 0.35) / 0.6))));
    const nose = me.calm || move > 0.5 ? 0 : 0.012 * wave(me.seconds / 0.3);
    me.stand(up, tilt - 0.03 * me.pose.show * (1 - bow));
    me.bone('body', 0, 0.17, -0.02);
    me.bone('head', 0, 0.29 - 0.03 * bow, 0.11, 0.08 * bow + nose - tilt * 0.5);
    me.bone('ears', 0, 0.37 - 0.035 * bow, 0.085, -lag + 0.2 * bow);
    me.bone('tail', 0, 0.18, -0.19);
    const push = smooth(0.18, 0.38, u) * (1 - smooth(0.55, 0.8, u));
    for (const s of [-1, 1]) {
      me.bone('hind', s * 0.095, 0.11, -0.09, move * (0.19 * push - 0.07 * (1 - push)), 0, 0, SOLES.rabbitHind);
      // the fore feet come down one just after the other
      const late = s > 0 ? 0 : 0.06 * smooth(0.6, 0.8, u) * (1 - smooth(0.85, 1, u));
      me.bone('fore', s * 0.05, 0.13, 0.1, -move * (0.12 * air + late), 0, 0, SOLES.rabbitFore);
    }
  },
};
