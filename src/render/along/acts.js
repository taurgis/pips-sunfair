/**
 * @file The little things Pip does in the car (docs/rides/pip-in-the-car.md) and when: he comes up into the wind at the biggest
 * drop only, the other drops get something else, and on the calm stretches between them he does one thing at a time, none of
 * them twice in a ride. All of it follows from the track. Pure numbers: seconds, radians, 0 to 1.
 */

/** So long before a drop he sees it coming, and so long after it he is still busy with it. */
export const BEFORE = 0.7;
export const AFTER = 0.35;
/** Seconds between two acts, at least, so that there is time to look about. */
const GAP = 1.5;
/** So long it takes him into an act and out of it again, and longer into those that ask for his whole body. */
const IN = 0.35;
const SLOWER = { wind: 0.6, greet: 0.45 };
/** His head turns first; his body follows this much later. */
const FOLLOWS = 0.12;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ramp = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const wave = (t, a) => Math.sin(t * a);

/**
 * What an act asks for at `t` seconds into it, at full strength. `child`: the head turns round to the child, who sits on
 * his right; `side`: with it the body. `nod`: the nose down. `tilt`: the head on one side. `low`: forward over the bar.
 * `up`: off the seat, in tiles. `pat`: the paw on the child's side off the bar. `back`: ears flat; `out`: ears to the
 * sides, as a fox has them when it greets or plays; `mouth` open. `shut`: eyes closed.
 * @typedef {{ child?: number, side?: number, nod?: number, tilt?: number, low?: number, up?: number, pat?: number,
 *   back?: number, out?: number, mouth?: number, shut?: boolean }} Pose
 */

/** The eyes of the child are behind him: what is in his face is only seen when he turns this far round to them. */
const ROUND = Object.freeze({ child: 1.4, side: 0.5 });

/** For a drop. @type {Record<string, (t: number) => Pose>} */
export const DROPS = {
  /** Up on his front legs, nose in the wind like a dog at a car window, and then laughing over his shoulder. */
  wind: (t) => {
    const round = ramp((t - 1) / 0.6);
    return {
      child: 0.35 + 1.1 * round, side: 0.1 + 0.45 * round, up: 0.05 + 0.008 * wave(t, 13), low: 0.12 - 0.1 * round,
      nod: -0.38 + 0.26 * round + 0.03 * wave(t, 17), back: 0.7, mouth: 0.45 + 0.4 * round,
    };
  },
  /** Eyes squeezed shut, nose in the air, shouting. */
  squeal: (t) => ({ ...ROUND, nod: -0.42 + 0.03 * wave(t, 23), mouth: 1, back: 1, shut: true, low: -0.1 }),
  /** Down behind the nose of the car, ears flat, peeping over it. */
  duck: () => ({ child: 0.9, side: 0.2, low: 0.28, nod: 0.05, back: 1, up: -0.015 }),
  /** Holding on, he looks round to see whether the child is laughing too. */
  grin: (t) => ({ ...ROUND, mouth: 0.8, nod: 0.07 * wave(t, 17), tilt: 0.14 }),
};

/** For a calm stretch: how long it takes, and what it is. @type {Record<string, [number, (t: number) => Pose]>} */
export const CALMS = {
  /** He greets as a fox does: ears to the sides, mouth open, his whole body wriggling, and he pats the bar twice. */
  greet: [1.9, (t) => {
    const much = ramp((t - 0.2) / 0.3) * ramp((1.7 - t) / 0.3);
    return {
      child: 1.35, side: 0.45 + 0.09 * much * wave(t, 12), tilt: 0.2 * much * wave(t - 0.08, 6), nod: 0.1 + 0.1 * much * wave(t, 12),
      out: 1, mouth: 0.7, pat: Math.max(0, wave(clamp(t - 0.45, 0, 1), Math.PI * 4)),
    };
  }],
  /** Nose up into the wind, eyes closed, a few quick sniffs. */
  sniff: [1.8, (t) => ({ child: 1.15, side: 0.35, nod: -0.5 + 0.09 * Math.max(0, wave(t, 27)), shut: true })],
  /** His head on one side, looking at the child, as a fox does at what it wonders about. */
  tilt: [1.7, () => ({ child: 1.6, side: 0.65, tilt: -0.65, nod: 0.08 })],
  /** Two happy hops on the seat. */
  hop: [1.5, (t) => ({ child: 1.3, side: 0.45, up: 0.06 * Math.abs(wave(Math.min(t, 1.2), (Math.PI * 2) / 1.2)), mouth: 0.7 })],
  /** He shakes the wind out of his fur, head first. */
  shake: [1.3, (t) => {
    const much = Math.max(0, 1 - t / 1.1);
    return { child: 1, side: 0.3, tilt: 0.65 * wave(t, 31) * much, shut: t < 1, back: 0.4 + 0.4 * wave(t, 31), nod: 0.14 };
  }],
};

/** The order the calm acts and the other drops come in; a track starts somewhere else in it than the next one. */
const CALM_ORDER = ['shake', 'sniff', 'tilt', 'hop'];
const DROP_ORDER = ['squeal', 'duck', 'grin'];

/**
 * @typedef {{ name: string, from: number, to: number }} Act
 * @param {[number, number][]} drops from and to of each, in seconds
 * @param {number[]} falls how far each goes down
 * @param {number} open when the station lies behind him @param {number} shut when it comes again
 * @returns {Act[]} in the order of time
 */
export function planActs(drops, falls, open, shut) {
  const first = (order, n) => order[(n + Math.round(shut * 10)) % order.length];
  const biggest = falls.indexOf(Math.max(...falls));
  let other = 0;
  const acts = drops.map(([a, b], i) => ({ name: i === biggest ? 'wind' : first(DROP_ORDER, other++), from: a - BEFORE, to: b + AFTER }));

  // The greeting comes first and once, when the station's posts are behind him.
  const waiting = ['greet', ...CALM_ORDER.map((_, n) => first(CALM_ORDER, n))];
  const busy = [...acts];
  let at = Math.max(0.8, open);
  for (let i = 0; waiting.length && i <= busy.length; i++) {
    const until = Math.min(i < busy.length ? busy[i].from - 0.2 : shut, shut);
    while (waiting.length && at + CALMS[waiting[0]][0] <= until) {
      const name = waiting.shift();
      acts.push({ name, from: at, to: at + CALMS[name][0] });
      at += CALMS[name][0] + GAP;
    }
    if (i < busy.length) at = Math.max(at, busy[i].to + 0.4);
  }
  return acts.sort((p, q) => p.from - q.from);
}

/** How far into an act he is at `sec`, 0 to 1; what comes `late` seconds after his head is as far a little later. */
export const strength = (act, sec, late = 0) => Math.min(ramp((sec - act.from - late) / (SLOWER[act.name] ?? IN)), ramp((act.to - sec) / IN));

/** What an act asks for at `sec`. */
export const poseOfAct = (act, sec) => (CALMS[act.name] ? CALMS[act.name][1] : DROPS[act.name])(sec - act.from);

/**
 * All that the acts ask for together at `sec`: where one goes out while the next comes in, both count. `taken` 0 to 1 is how
 * much of him they have, the rest is free to look about; `shut` eyes closed.
 * @param {Act[]} acts @param {number} sec
 */
export function mixActs(acts, sec) {
  const sum = { child: 0, side: 0, nod: 0, tilt: 0, low: 0, up: 0, pat: 0, back: 0, out: 0, mouth: 0 };
  let taken = 0;
  let shut = false;
  for (const act of acts) {
    if (sec < act.from || sec > act.to) continue;
    const k = strength(act, sec);
    const pose = poseOfAct(act, sec);
    for (const key of /** @type {(keyof typeof sum)[]} */ (Object.keys(sum))) {
      sum[key] += (pose[key] ?? 0) * (key === 'side' || key === 'up' || key === 'low' ? strength(act, sec, FOLLOWS) : k);
    }
    taken = Math.min(1, taken + k);
    shut ||= Boolean(pose.shut) && k > 0.5;
  }
  return { sum, taken, shut };
}
