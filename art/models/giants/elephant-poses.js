/** @file The poses of the giant elephant: asleep, getting up, awake. From the first pixel park (docs/reference/park/bake/). */
export const TRUNK = {
  // how the trunk hangs, from the face to the tip
  up: [
    [0, 0, 0],
    [0, -0.2, 0.22],
    [0, -0.3, 0.42],
    [0, -0.14, 0.62],
    [0, 0.14, 0.68],
    [0, 0.36, 0.6],
  ],
  down: [
    [0, 0, 0],
    [0, -0.26, 0.1],
    [0, -0.62, 0.06],
    [0, -0.95, 0.0],
    [0, -1.12, -0.1],
    [0, -1.08, -0.24],
  ],
  high: [
    [0, 0, 0],
    [0, 0.0, 0.27],
    [0, 0.18, 0.5],
    [0, 0.48, 0.58],
    [0, 0.72, 0.46],
    [0, 0.72, 0.26],
  ],
};
/** breath 0 to 1, droop: the head, ear: how far forward, trunk: [from, to, how far], lid: 0 open to 1 closed, jaw 0 to 1. */
export const POSE = { breath: 0.3, droop: 0, ear: 0.25, earDown: 0, trunk: ['up', 'up', 0], sway: 0, lid: 0, jaw: 0 };
const asleep = (breath) => ({ breath, droop: 1, ear: 0.85, earDown: 0.16, trunk: ['down', 'up', 0], lid: 1 });
export const POSES = {
  s0: asleep(0),
  s1: asleep(0.4),
  s2: asleep(0.8),
  s3: asleep(1.15),
  w0: { ...asleep(0.6), lid: 0.5 },
  w1: { breath: 0.9, droop: 0.55, ear: 0.55, earDown: 0.08, trunk: ['down', 'up', 0.35], lid: 0.5 },
  w2: { breath: 1, droop: 0.15, ear: 0.3, trunk: ['down', 'high', 0.6], lid: 0.5, jaw: 0.15 },
  w3: { breath: 1.2, droop: -0.2, ear: 0.2, trunk: ['down', 'high', 0.85], lid: 0.8, jaw: 0.45, sway: -0.05 },
  w4: { breath: 1.4, droop: -0.4, ear: 0.12, trunk: ['down', 'high', 1], lid: 1, jaw: 0.75, sway: -0.09 },
  w5: { breath: 1.5, droop: -0.5, ear: 0.05, trunk: ['down', 'high', 1.05], lid: 1, jaw: 1, sway: -0.11 },
  w6: { breath: 0.5, droop: -0.1, ear: 0.4, trunk: ['up', 'high', 0.5], lid: 0.4, jaw: 0 },
  b: { lid: 1 },
  i1: { breath: 0.6, ear: 0.5, sway: 0.1 },
  i2: { breath: 0.9, ear: 0.72, sway: 0.2 },
  i3: { breath: 0.6, ear: 0.05, sway: -0.12 },
};
